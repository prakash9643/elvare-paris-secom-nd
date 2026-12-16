'use strict';

const crypto = require('node:crypto');

const METAOBJECT_TYPE = 'distributor_enquiry';
const BUSINESS_TYPES = new Set([
  'Perfume / Fragrance Retailer',
  'Wholesaler / Regional Distributor',
  'Beauty & Cosmetics Store',
  'E-commerce / Online Store',
  'Retail Chain / Departmental',
  'Luxury Salon / Spa / Boutique',
  'Other Relevant Business',
]);
const STATUSES = ['New', 'Contacted', 'Under Review', 'Approved', 'Rejected'];
const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_SECONDS = 60;
const RATE_LIMIT_MAX_REQUESTS = 5;
const IDEMPOTENCY_TTL_SECONDS = 24 * 60 * 60;
const SHOPIFY_TOKEN_REFRESH_SKEW_MS = 60 * 1000;
const shopifyTokenCache = new Map();

const DEFINITION_FIELDS = [
  { name: 'Full Name', key: 'full_name', type: 'single_line_text_field', required: true },
  { name: 'Business / Company Name', key: 'company', type: 'single_line_text_field', required: true },
  { name: 'Email Address', key: 'email', type: 'email', required: true },
  { name: 'Phone / WhatsApp Number', key: 'phone', type: 'phone_number', required: true },
  { name: 'City', key: 'city', type: 'single_line_text_field', required: false },
  { name: 'State', key: 'state', type: 'single_line_text_field', required: false },
  { name: 'Country', key: 'country', type: 'single_line_text_field', required: false },
  { name: 'City, State, Country (as submitted)', key: 'location', type: 'single_line_text_field', required: true },
  { name: 'Business Type', key: 'business_type', type: 'single_line_text_field', required: true },
  { name: 'Interested Territory / Region', key: 'territory', type: 'single_line_text_field', required: true },
  { name: 'Website / Social Media Link', key: 'website_social', type: 'single_line_text_field', required: false },
  { name: 'Expected Order Quantity', key: 'order_quantity', type: 'single_line_text_field', required: false },
  { name: 'Message / Business Introduction', key: 'message', type: 'multi_line_text_field', required: false },
  { name: 'Submission Date', key: 'submitted_at', type: 'date_time', required: true },
  {
    name: 'Enquiry Status',
    key: 'status',
    type: 'single_line_text_field',
    required: true,
    validations: [{ name: 'choices', value: JSON.stringify(STATUSES) }],
  },
];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cleanText(value, field, maxLength, required) {
  if (typeof value !== 'string') {
    if (required) throw new HttpError(400, `${field} is required.`);
    return '';
  }
  const cleaned = value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  if (required && !cleaned) throw new HttpError(400, `${field} is required.`);
  if (cleaned.length > maxLength) throw new HttpError(400, `${field} must be ${maxLength} characters or fewer.`);
  return cleaned;
}

function normalizeLocation(location) {
  const parts = location.split(',').map((part) => part.trim());
  return {
    city: parts[0] || '',
    state: parts.length >= 3 ? parts[1] : '',
    country: parts.length >= 3 ? parts.slice(2).join(', ') : parts[1] || '',
  };
}

function validateSubmission(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(400, 'Please submit a valid enquiry form.');
  }

  const fullName = cleanText(input.fullName, 'Full name', 120, true);
  const company = cleanText(input.company, 'Business / company name', 160, true);
  const email = cleanText(input.email, 'Email address', 254, true).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Please enter a valid email address.');
  }

  const phone = cleanText(input.phone, 'Phone / WhatsApp number', 40, true);
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    throw new HttpError(400, 'Please enter a valid phone / WhatsApp number.');
  }

  const location = cleanText(input.location, 'City, state, country', 200, true);
  const businessType = cleanText(input.businessType, 'Business type', 80, true);
  if (!BUSINESS_TYPES.has(businessType)) throw new HttpError(400, 'Please select a valid business type.');
  const territory = cleanText(input.territory, 'Interested territory / region', 200, true);
  const website = cleanText(input.website, 'Website / social media link', 300, false);
  if (website && !/^@[A-Za-z0-9._-]{1,100}$/.test(website)) {
    let parsed;
    try {
      parsed = new URL(website);
    } catch {
      throw new HttpError(400, 'Enter a valid website URL or social media handle beginning with @.');
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) {
      throw new HttpError(400, 'Enter a valid website URL or social media handle beginning with @.');
    }
  }

  const orderQuantity = cleanText(input.orderQuantity, 'Expected order quantity', 200, false);
  const message = cleanText(input.message, 'Message / business introduction', 2000, false);
  const submissionId = cleanText(input.submissionId, 'Submission ID', 36, true);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
    throw new HttpError(400, 'Invalid submission identifier. Refresh the page and try again.');
  }

  return {
    fullName,
    company,
    email,
    phone,
    location,
    ...normalizeLocation(location),
    businessType,
    territory,
    website,
    orderQuantity,
    message,
    submissionId,
    honeypot: cleanText(input.websiteConfirm, 'Website confirmation', 300, false),
  };
}

function serverConfiguration(env) {
  const domain = (env.SHOPIFY_STORE_DOMAIN || '').trim().toLowerCase();
  const legacyToken = (env.SHOPIFY_ADMIN_ACCESS_TOKEN || '').trim();
  const clientId = (env.SHOPIFY_CLIENT_ID || '').trim();
  const clientSecret = (env.SHOPIFY_CLIENT_SECRET || '').trim();
  const apiVersion = (env.SHOPIFY_ADMIN_API_VERSION || '2026-10').trim();
  const redisUrl = (env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const redisToken = (env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  let allowedOrigin;
  try {
    allowedOrigin = new URL(env.DISTRIBUTOR_ALLOWED_ORIGIN || '').origin;
  } catch {
    throw new HttpError(503, 'The distributor enquiry service is not configured.');
  }

  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)
    || !/^\d{4}-(0[1-9]|1[0-2])$/.test(apiVersion)
    || !redisUrl.startsWith('https://')
    || !redisToken
    || !allowedOrigin) {
    throw new HttpError(503, 'The distributor enquiry service is not configured.');
  }
  if (Boolean(clientId) !== Boolean(clientSecret)) {
    throw new HttpError(503, 'Set both SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET to enable Shopify authentication.');
  }
  if (!clientId && !legacyToken) {
    throw new HttpError(503, 'Configure Shopify client credentials or a legacy Admin API access token.');
  }

  return {
    domain,
    authMode: clientId ? 'client_credentials' : 'legacy',
    clientId,
    clientSecret,
    legacyToken,
    apiVersion,
    redisUrl,
    redisToken,
    allowedOrigin,
    adminEndpoint: `https://${domain}/admin/api/${apiVersion}/graphql.json`,
  };
}

function shopifyTokenCacheKey(config) {
  return `${config.domain}:${config.clientId}`;
}

function invalidateShopifyToken(config, rejectedToken) {
  if (config.authMode !== 'client_credentials') return;
  const key = shopifyTokenCacheKey(config);
  const cached = shopifyTokenCache.get(key);
  if (cached?.accessToken === rejectedToken) shopifyTokenCache.delete(key);
}

async function requestShopifyAccessToken(config, fetchImpl) {
  const response = await fetchImpl(`https://${config.domain}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }).toString(),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Shopify returned an invalid client-credentials response.');
  }

  if (!response.ok) {
    if (payload.error === 'shop_not_permitted') {
      throw new Error(
        'Shopify client credentials only work when the app and store are in the same Shopify organization. For an external store, use an installed custom/public app with the authorization-code OAuth flow.',
      );
    }
    if (payload.error === 'app_not_installed') {
      throw new Error('The Shopify app is not installed on this store. Install the app from the Shopify Dev Dashboard.');
    }
    if (payload.error === 'application_cannot_be_found') {
      throw new Error('Shopify could not find this app. Check SHOPIFY_CLIENT_ID in the server environment.');
    }
    throw new Error(`Shopify client-credentials authentication failed${payload.error ? ` (${payload.error})` : ''}.`);
  }

  const expiresIn = Number(payload.expires_in);
  if (typeof payload.access_token !== 'string' || !payload.access_token || !Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error('Shopify returned an incomplete client-credentials token response.');
  }

  const grantedScopes = new Set(
    typeof payload.scope === 'string' ? payload.scope.split(/[,\s]+/).filter(Boolean) : [],
  );
  const missingScopes = ['read_metaobjects', 'write_metaobjects'].filter((scope) => !grantedScopes.has(scope));
  if (missingScopes.length) {
    throw new Error(
      `The installed Shopify app is missing required Admin API scopes: ${missingScopes.join(', ')}. Add the scopes to the app version and reinstall or approve the updated permissions.`,
    );
  }

  return {
    accessToken: payload.access_token,
    expiresAt: Date.now() + expiresIn * 1000,
  };
}

async function getShopifyAccessToken(config, fetchImpl) {
  if (config.authMode === 'legacy') return config.legacyToken;

  const key = shopifyTokenCacheKey(config);
  const cached = shopifyTokenCache.get(key);
  if (cached?.accessToken && cached.expiresAt > Date.now() + SHOPIFY_TOKEN_REFRESH_SKEW_MS) {
    return cached.accessToken;
  }
  if (cached?.pending) return cached.pending;

  const entry = {};
  entry.pending = requestShopifyAccessToken(config, fetchImpl).then((token) => {
    shopifyTokenCache.set(key, token);
    return token.accessToken;
  }).catch((error) => {
    if (shopifyTokenCache.get(key) === entry) shopifyTokenCache.delete(key);
    throw error;
  });
  shopifyTokenCache.set(key, entry);
  return entry.pending;
}

async function redisCommand(config, command, fetchImpl) {
  const response = await fetchImpl(config.redisUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.redisToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Upstash Redis returned invalid JSON.');
  }
  if (!response.ok || payload.error) {
    throw new Error('Upstash Redis request failed.');
  }
  return payload.result;
}

const RESERVE_SCRIPT = [
  'local existing = redis.call("GET", KEYS[1])',
  'if existing then',
  '  if string.sub(existing, 1, 5) == "done:" then return {"duplicate", string.sub(existing, 6)} end',
  '  return {"processing"}',
  'end',
  'local count = redis.call("INCR", KEYS[2])',
  'if count == 1 then redis.call("EXPIRE", KEYS[2], ARGV[1]) end',
  'if count > tonumber(ARGV[2]) then return {"limited"} end',
  'redis.call("SET", KEYS[1], "processing", "EX", ARGV[3])',
  'return {"accepted"}',
].join('\n');

async function reserveSubmission(config, submissionId, ipHash, fetchImpl) {
  const idempotencyHash = crypto.createHash('sha256').update(submissionId).digest('hex');
  const result = await redisCommand(config, [
    'EVAL',
    RESERVE_SCRIPT,
    '2',
    `distributor:idempotency:${idempotencyHash}`,
    `distributor:rate:${ipHash}`,
    String(RATE_LIMIT_WINDOW_SECONDS),
    String(RATE_LIMIT_MAX_REQUESTS),
    String(IDEMPOTENCY_TTL_SECONDS),
  ], fetchImpl);
  if (!Array.isArray(result)) throw new Error('Unexpected rate-limit response.');
  return { state: result[0], metaobjectId: result[1] || '', idempotencyHash };
}

async function updateIdempotency(config, hash, status, fetchImpl) {
  await redisCommand(config, [
    'SET',
    `distributor:idempotency:${hash}`,
    status,
    'EX',
    String(IDEMPOTENCY_TTL_SECONDS),
  ], fetchImpl);
}

async function releaseIdempotency(config, hash, fetchImpl) {
  const script = 'if redis.call("GET", KEYS[1]) == "processing" then return redis.call("DEL", KEYS[1]) end return 0';
  await redisCommand(config, ['EVAL', script, '1', `distributor:idempotency:${hash}`], fetchImpl);
}

async function adminGraphql(config, query, variables, fetchImpl) {
  const send = (accessToken) => fetchImpl(config.adminEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': accessToken,
    },
    body: JSON.stringify({ query, variables }),
  });
  let accessToken = await getShopifyAccessToken(config, fetchImpl);
  let response = await send(accessToken);
  if (response.status === 401 && config.authMode === 'client_credentials') {
    invalidateShopifyToken(config, accessToken);
    accessToken = await getShopifyAccessToken(config, fetchImpl);
    response = await send(accessToken);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Shopify Admin API returned invalid JSON.');
  }
  if (!response.ok || payload.errors?.length) {
    const accessDenied = payload.errors?.some((error) => error.extensions?.code === 'ACCESS_DENIED');
    if (accessDenied) {
      throw new Error(
        'Shopify denied Metaobject access. Verify that the app is installed and has read_metaobjects and write_metaobjects scopes.',
      );
    }
    const message = payload.errors?.map((error) => error.message).filter(Boolean).join('; ');
    throw new Error(message || `Shopify Admin API returned HTTP ${response.status}.`);
  }
  if (!payload.data) throw new Error('Shopify Admin API returned no data.');
  return payload.data;
}

function ensureNoUserErrors(userErrors, operation) {
  if (userErrors?.length) {
    throw new Error(`${operation}: ${userErrors.map((error) => error.message).join('; ')}`);
  }
}

async function ensureMetaobjectDefinition(config, fetchImpl) {
  const query = `query DistributorEnquiryDefinition {
    metaobjectDefinitionByType(type: "${METAOBJECT_TYPE}") {
      id
      fieldDefinitions { key }
    }
  }`;
  const data = await adminGraphql(config, query, {}, fetchImpl);
  if (data.metaobjectDefinitionByType) {
    const existing = new Set(data.metaobjectDefinitionByType.fieldDefinitions.map((field) => field.key));
    const missing = DEFINITION_FIELDS.filter((field) => !existing.has(field.key)).map((field) => field.key);
    if (missing.length) {
      throw new Error(`The existing ${METAOBJECT_TYPE} definition is missing fields: ${missing.join(', ')}.`);
    }
    return data.metaobjectDefinitionByType.id;
  }

  const mutation = `mutation CreateDistributorEnquiryDefinition($definition: MetaobjectDefinitionCreateInput!) {
    metaobjectDefinitionCreate(definition: $definition) {
      metaobjectDefinition { id type }
      userErrors { field message }
    }
  }`;
  const result = await adminGraphql(config, mutation, {
    definition: {
      type: METAOBJECT_TYPE,
      name: 'Distributor Enquiry',
      description: 'Business partner enquiries submitted through the Elvare Paris distributor form.',
      access: { admin: 'MERCHANT_READ_WRITE', storefront: 'NONE' },
      fieldDefinitions: DEFINITION_FIELDS,
    },
  }, fetchImpl);
  const created = result.metaobjectDefinitionCreate;
  ensureNoUserErrors(created?.userErrors, 'Could not create the distributor enquiry definition');
  if (!created?.metaobjectDefinition?.id) throw new Error('Shopify did not return the new metaobject definition.');
  return created.metaobjectDefinition.id;
}

async function createEnquiry(config, enquiry, fetchImpl) {
  await ensureMetaobjectDefinition(config, fetchImpl);
  const mutation = `mutation CreateDistributorEnquiry($metaobject: MetaobjectCreateInput!) {
    metaobjectCreate(metaobject: $metaobject) {
      metaobject { id type }
      userErrors { field message }
    }
  }`;
  const fields = [
    ['full_name', enquiry.fullName],
    ['company', enquiry.company],
    ['email', enquiry.email],
    ['phone', enquiry.phone],
    ['city', enquiry.city],
    ['state', enquiry.state],
    ['country', enquiry.country],
    ['location', enquiry.location],
    ['business_type', enquiry.businessType],
    ['territory', enquiry.territory],
    ['website_social', enquiry.website],
    ['order_quantity', enquiry.orderQuantity],
    ['message', enquiry.message],
    ['submitted_at', new Date().toISOString()],
    ['status', 'New'],
  ].map(([key, value]) => ({ key, value }));

  const data = await adminGraphql(config, mutation, {
    metaobject: { type: METAOBJECT_TYPE, fields },
  }, fetchImpl);
  const created = data.metaobjectCreate;
  ensureNoUserErrors(created?.userErrors, 'Could not save the distributor enquiry');
  if (!created?.metaobject?.id) throw new Error('Shopify did not return the saved distributor enquiry.');
  return created.metaobject.id;
}

function headerValue(headers, name) {
  if (!headers) return '';
  const key = Object.keys(headers).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  const value = key ? headers[key] : '';
  return Array.isArray(value) ? value[0] || '' : String(value || '');
}

function parseBody(body) {
  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) throw new HttpError(413, 'The submitted form is too large.');
    try {
      return JSON.parse(body);
    } catch {
      throw new HttpError(400, 'Please submit a valid enquiry form.');
    }
  }
  if (body && Buffer.byteLength(JSON.stringify(body), 'utf8') > MAX_BODY_BYTES) {
    throw new HttpError(413, 'The submitted form is too large.');
  }
  return body;
}

function response(status, payload) {
  return {
    statusCode: status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
    body: JSON.stringify(payload),
  };
}

async function handleDistributorEnquiry(request, dependencies) {
  const env = dependencies?.env || process.env;
  const fetchImpl = dependencies?.fetch || globalThis.fetch;
  if (request.method !== 'POST') {
    return { ...response(405, { ok: false, message: 'Method not allowed.' }), headers: { ...response(405, {}).headers, Allow: 'POST' } };
  }

  try {
    const config = serverConfiguration(env);
    const origin = headerValue(request.headers, 'origin');
    let requestOrigin;
    try {
      requestOrigin = new URL(origin).origin;
    } catch {
      throw new HttpError(403, 'This form submission is not allowed.');
    }
    if (requestOrigin !== config.allowedOrigin) throw new HttpError(403, 'This form submission is not allowed.');

    const enquiry = validateSubmission(parseBody(request.body));
    if (enquiry.honeypot) return response(200, { ok: true });

    const ip = (request.ip || '').trim();
    if (!ip) throw new HttpError(400, 'Unable to verify this request. Please try again.');
    const ipHash = crypto.createHash('sha256').update(ip).digest('hex');
    const reservation = await reserveSubmission(config, enquiry.submissionId, ipHash, fetchImpl);
    if (reservation.state === 'duplicate') return response(200, { ok: true, duplicate: true });
    if (reservation.state === 'processing') {
      return response(409, { ok: false, message: 'This enquiry is already being processed. Please wait a moment before retrying.' });
    }
    if (reservation.state === 'limited') {
      return response(429, { ok: false, message: 'Too many enquiries were submitted from this connection. Please try again shortly.' });
    }
    if (reservation.state !== 'accepted') throw new Error('Unexpected idempotency response.');

    let metaobjectId;
    try {
      metaobjectId = await createEnquiry(config, enquiry, fetchImpl);
    } catch (error) {
      try {
        await releaseIdempotency(config, reservation.idempotencyHash, fetchImpl);
      } catch (releaseError) {
        console.error('Could not release distributor enquiry idempotency reservation:', releaseError.message);
      }
      throw error;
    }

    try {
      await updateIdempotency(config, reservation.idempotencyHash, `done:${metaobjectId}`, fetchImpl);
    } catch (error) {
      console.error('Shopify saved a distributor enquiry but idempotency confirmation failed:', error.message);
    }
    return response(201, { ok: true, reference: metaobjectId });
  } catch (error) {
    if (!(error instanceof HttpError)) {
      console.error('Distributor enquiry submission failed:', error.message);
    }
    const status = error instanceof HttpError ? error.status : 502;
    const message = error instanceof HttpError
      ? error.message
      : 'We could not save your enquiry right now. Your details have been kept; please try again.';
    return response(status, { ok: false, message });
  }
}

function getClientIp(headers, fallback) {
  const realIp = headerValue(headers, 'x-nf-client-connection-ip')
    || headerValue(headers, 'x-real-ip');
  if (realIp) return realIp.trim();
  const forwardedValues = headerValue(headers, 'x-forwarded-for').split(',').map((value) => value.trim()).filter(Boolean);
  const forwarded = forwardedValues[forwardedValues.length - 1] || '';
  return forwarded || fallback || '';
}

module.exports = {
  DEFINITION_FIELDS,
  handleDistributorEnquiry,
  getClientIp,
  validateSubmission,
};

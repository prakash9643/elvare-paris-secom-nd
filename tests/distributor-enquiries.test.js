'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFINITION_FIELDS,
  handleDistributorEnquiry,
  validateSubmission,
} = require('../server/distributor-enquiries.cjs');

const validSubmission = {
  fullName: '  Asha Mehta ',
  company: 'Maison Retail',
  email: 'ASHA@example.com',
  phone: '+91 98765 43210',
  location: 'Mumbai, Maharashtra, India',
  businessType: 'Perfume / Fragrance Retailer',
  territory: 'West India',
  website: '@maisonretail',
  orderQuantity: '50-100 units',
  message: 'Interested in a retail partnership.',
  submissionId: '2db8f94e-51e6-41bc-9dc8-148908d7c6b8',
  websiteConfirm: '',
};

const env = {
  SHOPIFY_STORE_DOMAIN: 'example.myshopify.com',
  SHOPIFY_ADMIN_ACCESS_TOKEN: 'server-only-token',
  SHOPIFY_ADMIN_API_VERSION: '2026-10',
  DISTRIBUTOR_ALLOWED_ORIGIN: 'https://www.example.com',
  UPSTASH_REDIS_REST_URL: 'https://redis.example.com',
  UPSTASH_REDIS_REST_TOKEN: 'server-only-redis-token',
};

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

function request(body, overrides) {
  return {
    method: 'POST',
    headers: { origin: 'https://www.example.com' },
    body,
    ip: '203.0.113.8',
    ...overrides,
  };
}

test('validation includes every form field and splits location without losing original text', () => {
  const enquiry = validateSubmission(validSubmission);
  assert.equal(enquiry.fullName, 'Asha Mehta');
  assert.equal(enquiry.email, 'asha@example.com');
  assert.deepEqual([enquiry.city, enquiry.state, enquiry.country], ['Mumbai', 'Maharashtra', 'India']);
  assert.equal(enquiry.orderQuantity, '50-100 units');
  assert.equal(enquiry.message, 'Interested in a retail partnership.');
  assert.equal(DEFINITION_FIELDS.some((field) => field.key === 'order_quantity'), true);
  assert.equal(DEFINITION_FIELDS.some((field) => field.key === 'message'), true);
});

test('invalid email, phone, business type, and website are rejected', () => {
  for (const patch of [
    { email: 'not-an-email' },
    { phone: '123' },
    { businessType: 'Unlisted business' },
    { website: 'javascript:alert(1)' },
  ]) {
    assert.throws(() => validateSubmission({ ...validSubmission, ...patch }), { status: 400 });
  }
});

test('honeypot submissions return a generic success without calling third parties', async () => {
  let calls = 0;
  const result = await handleDistributorEnquiry(request({ ...validSubmission, websiteConfirm: 'filled' }), {
    env,
    fetch: async () => { calls += 1; throw new Error('must not fetch'); },
  });
  assert.equal(result.statusCode, 200);
  assert.equal(JSON.parse(result.body).ok, true);
  assert.equal(calls, 0);
});

test('origin mismatch is rejected and Shopify failures preserve an error response', async () => {
  const forbidden = await handleDistributorEnquiry(request(validSubmission, {
    headers: { origin: 'https://attacker.example' },
  }), { env, fetch: async () => { throw new Error('must not fetch'); } });
  assert.equal(forbidden.statusCode, 403);

  let calls = 0;
  const failedShopify = await handleDistributorEnquiry(request(validSubmission), {
    env,
    fetch: async (_url, options) => {
      calls += 1;
      if (options.headers.Authorization) return jsonResponse({ result: ['accepted'] });
      if (options.headers['X-Shopify-Access-Token']) {
        return jsonResponse({ errors: [{ message: 'Shopify unavailable' }] }, 503);
      }
      return jsonResponse({ result: 1 });
    },
  });
  assert.equal(failedShopify.statusCode, 502);
  assert.equal(JSON.parse(failedShopify.body).ok, false);
  assert.ok(calls >= 3);
});

test('a successful submission provisions the definition and stores every form field', async () => {
  const calls = [];
  const fetch = async (url, options) => {
    calls.push({ url, options });
    if (url === env.UPSTASH_REDIS_REST_URL) {
      const command = JSON.parse(options.body);
      if (command[0] === 'EVAL') return jsonResponse({ result: ['accepted'] });
      return jsonResponse({ result: 'OK' });
    }

    const body = JSON.parse(options.body);
    if (body.query.includes('CreateDistributorEnquiryDefinition')) {
      return jsonResponse({
        data: {
          metaobjectDefinitionCreate: {
            metaobjectDefinition: { id: 'gid://shopify/MetaobjectDefinition/1', type: 'distributor_enquiry' },
            userErrors: [],
          },
        },
      });
    }
    if (body.query.includes('DistributorEnquiryDefinition')) {
      return jsonResponse({ data: { metaobjectDefinitionByType: null } });
    }
    return jsonResponse({
      data: {
        metaobjectCreate: {
          metaobject: { id: 'gid://shopify/Metaobject/1', type: 'distributor_enquiry' },
          userErrors: [],
        },
      },
    });
  };

  const result = await handleDistributorEnquiry(request(validSubmission), { env, fetch });
  assert.equal(result.statusCode, 201);
  assert.equal(JSON.parse(result.body).ok, true);
  const shopifyCalls = calls.filter((call) => call.options.headers['X-Shopify-Access-Token']);
  assert.equal(shopifyCalls.length, 3);
  assert.ok(shopifyCalls.every((call) => call.options.headers['X-Shopify-Access-Token'] === env.SHOPIFY_ADMIN_ACCESS_TOKEN));
  const createDefinition = JSON.parse(shopifyCalls[1].options.body);
  assert.equal(createDefinition.variables.definition.type, 'distributor_enquiry');
  const createRecord = JSON.parse(shopifyCalls[2].options.body);
  const submittedFields = Object.fromEntries(createRecord.variables.metaobject.fields.map((field) => [field.key, field.value]));
  for (const key of [
    'full_name', 'company', 'email', 'phone', 'city', 'state', 'country', 'location',
    'business_type', 'territory', 'website_social', 'order_quantity', 'message', 'submitted_at', 'status',
  ]) {
    assert.ok(Object.hasOwn(submittedFields, key), `Missing Shopify field ${key}`);
  }
  assert.equal(submittedFields.status, 'New');
});

test('completed request identifiers return success without creating another Shopify entry', async () => {
  let calls = 0;
  const result = await handleDistributorEnquiry(request(validSubmission), {
    env,
    fetch: async (_url, options) => {
      calls += 1;
      assert.equal(JSON.parse(options.body)[0], 'EVAL');
      return jsonResponse({ result: ['duplicate', 'gid://shopify/Metaobject/1'] });
    },
  });
  assert.equal(result.statusCode, 200);
  assert.equal(JSON.parse(result.body).duplicate, true);
  assert.equal(calls, 1);
});

test('rate limited requests are rejected before reaching Shopify', async () => {
  const result = await handleDistributorEnquiry(request(validSubmission), {
    env,
    fetch: async (_url, options) => {
      assert.equal(JSON.parse(options.body)[0], 'EVAL');
      return jsonResponse({ result: ['limited'] });
    },
  });
  assert.equal(result.statusCode, 429);
});

test('client credentials generate and cache a scoped token without a manual Admin token', async () => {
  const credentialsEnv = {
    ...env,
    SHOPIFY_STORE_DOMAIN: 'client-grant-cache.myshopify.com',
    SHOPIFY_ADMIN_ACCESS_TOKEN: '',
    SHOPIFY_CLIENT_ID: 'dev-dashboard-client-id',
    SHOPIFY_CLIENT_SECRET: 'server-only-client-secret',
  };
  let tokenRequests = 0;
  const adminTokens = [];
  const fetch = async (url, options) => {
    if (url === credentialsEnv.UPSTASH_REDIS_REST_URL) {
      return jsonResponse({ result: JSON.parse(options.body)[0] === 'EVAL' ? ['accepted'] : 'OK' });
    }
    if (url.endsWith('/admin/oauth/access_token')) {
      tokenRequests += 1;
      assert.equal(options.headers['Content-Type'], 'application/x-www-form-urlencoded');
      assert.deepEqual(Object.fromEntries(new URLSearchParams(options.body)), {
        grant_type: 'client_credentials',
        client_id: credentialsEnv.SHOPIFY_CLIENT_ID,
        client_secret: credentialsEnv.SHOPIFY_CLIENT_SECRET,
      });
      return jsonResponse({
        access_token: 'generated-admin-token',
        scope: 'read_metaobjects,write_metaobjects',
        expires_in: 86399,
      });
    }
    adminTokens.push(options.headers['X-Shopify-Access-Token']);
    const body = JSON.parse(options.body);
    if (body.query.includes('CreateDistributorEnquiry')) {
      return jsonResponse({
        data: {
          metaobjectCreate: {
            metaobject: { id: 'gid://shopify/Metaobject/2', type: 'distributor_enquiry' },
            userErrors: [],
          },
        },
      });
    }
    return jsonResponse({
      data: {
        metaobjectDefinitionByType: {
          id: 'gid://shopify/MetaobjectDefinition/1',
          fieldDefinitions: DEFINITION_FIELDS.map(({ key }) => ({ key })),
        },
      },
    });
  };

  const first = await handleDistributorEnquiry(request(validSubmission), { env: credentialsEnv, fetch });
  const second = await handleDistributorEnquiry(request({
    ...validSubmission,
    submissionId: '4bf19023-ae76-4cc4-8aa7-ddcfd82ea4a7',
  }), { env: credentialsEnv, fetch });
  assert.equal(first.statusCode, 201);
  assert.equal(second.statusCode, 201);
  assert.equal(tokenRequests, 1);
  assert.ok(adminTokens.length === 4 && adminTokens.every((token) => token === 'generated-admin-token'));
});

test('an expired client-credentials token is regenerated and the Admin request is retried once', async () => {
  const credentialsEnv = {
    ...env,
    SHOPIFY_STORE_DOMAIN: 'client-grant-retry.myshopify.com',
    SHOPIFY_ADMIN_ACCESS_TOKEN: '',
    SHOPIFY_CLIENT_ID: 'retry-client-id',
    SHOPIFY_CLIENT_SECRET: 'retry-client-secret',
  };
  let tokenRequests = 0;
  const adminTokens = [];
  let adminRequests = 0;
  const fetch = async (url, options) => {
    if (url === credentialsEnv.UPSTASH_REDIS_REST_URL) {
      return jsonResponse({ result: JSON.parse(options.body)[0] === 'EVAL' ? ['accepted'] : 'OK' });
    }
    if (url.endsWith('/admin/oauth/access_token')) {
      tokenRequests += 1;
      return jsonResponse({
        access_token: `generated-token-${tokenRequests}`,
        scope: 'read_metaobjects write_metaobjects',
        expires_in: 86399,
      });
    }
    adminRequests += 1;
    adminTokens.push(options.headers['X-Shopify-Access-Token']);
    if (adminRequests === 1) return jsonResponse({}, 401);
    const body = JSON.parse(options.body);
    if (body.query.includes('CreateDistributorEnquiry')) {
      return jsonResponse({
        data: {
          metaobjectCreate: {
            metaobject: { id: 'gid://shopify/Metaobject/3', type: 'distributor_enquiry' },
            userErrors: [],
          },
        },
      });
    }
    return jsonResponse({
      data: {
        metaobjectDefinitionByType: {
          id: 'gid://shopify/MetaobjectDefinition/1',
          fieldDefinitions: DEFINITION_FIELDS.map(({ key }) => ({ key })),
        },
      },
    });
  };

  const result = await handleDistributorEnquiry(request(validSubmission), { env: credentialsEnv, fetch });
  assert.equal(result.statusCode, 201);
  assert.equal(tokenRequests, 2);
  assert.deepEqual(adminTokens, ['generated-token-1', 'generated-token-2', 'generated-token-2']);
});

test('client credentials reject tokens that lack required Metaobject scopes', async () => {
  const credentialsEnv = {
    ...env,
    SHOPIFY_STORE_DOMAIN: 'client-grant-scopes.myshopify.com',
    SHOPIFY_ADMIN_ACCESS_TOKEN: '',
    SHOPIFY_CLIENT_ID: 'scopes-client-id',
    SHOPIFY_CLIENT_SECRET: 'scopes-client-secret',
  };
  let adminRequests = 0;
  const result = await handleDistributorEnquiry(request(validSubmission), {
    env: credentialsEnv,
    fetch: async (url, options) => {
      if (url === credentialsEnv.UPSTASH_REDIS_REST_URL) {
        return jsonResponse({ result: JSON.parse(options.body)[0] === 'EVAL' ? ['accepted'] : 'OK' });
      }
      if (url.endsWith('/admin/oauth/access_token')) {
        return jsonResponse({ access_token: 'missing-scope-token', scope: 'read_products', expires_in: 86399 });
      }
      adminRequests += 1;
      return jsonResponse({});
    },
  });
  assert.equal(result.statusCode, 502);
  assert.equal(adminRequests, 0);
});

test('unsupported methods are rejected', async () => {
  const result = await handleDistributorEnquiry({ method: 'GET' }, { env, fetch: async () => { throw new Error(); } });
  assert.equal(result.statusCode, 405);
  assert.equal(result.headers.Allow, 'POST');
});

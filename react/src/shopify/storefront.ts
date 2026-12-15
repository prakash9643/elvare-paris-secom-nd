export type Money = {
  amount: string;
  currencyCode: string;
};

export type ProductVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  selectedOptions: Array<{ name: string; value: string }>;
  price: Money;
  compareAtPrice: Money | null;
  image: { url: string; altText: string | null; width: number; height: number } | null;
};

export type StorefrontProduct = {
  id: string;
  handle: string;
  title: string;
  descriptionHtml: string;
  availableForSale: boolean;
  featuredImage: { url: string; altText: string | null; width: number; height: number } | null;
  images: { nodes: Array<{ url: string; altText: string | null; width: number; height: number }> };
  tags: string[];
  productType: string;
  variants: { nodes: ProductVariant[] };
};

export type StorefrontCartLine = {
  id: string;
  quantity: number;
  cost: { totalAmount: Money };
  merchandise: ProductVariant & {
    product: Pick<StorefrontProduct, 'id' | 'handle' | 'title' | 'featuredImage'>;
  };
};

export type StorefrontCart = {
  id: string;
  checkoutUrl: string;
  note: string | null;
  totalQuantity: number;
  cost: { subtotalAmount: Money; totalAmount: Money };
  discountCodes: Array<{ code: string; applicable: boolean }>;
  lines: { nodes: StorefrontCartLine[] };
};

type GraphQLIssue = { message?: unknown; field?: unknown };
type GraphQLResponse<T> = { data?: T; errors?: GraphQLIssue[] };

export class ShopifyStorefrontError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ShopifyStorefrontError';
  }
}

const apiVersion = import.meta.env.VITE_SHOPIFY_STOREFRONT_API_VERSION || '2026-10';

function getConfiguration() {
  const domain = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN?.trim().toLowerCase();
  const token = import.meta.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN?.trim();

  if (!domain || !token) {
    throw new ShopifyStorefrontError(
      'Shopify Storefront is not configured. Set VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN.',
    );
  }
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)) {
    throw new ShopifyStorefrontError('VITE_SHOPIFY_STORE_DOMAIN must be a Shopify .myshopify.com domain.');
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(apiVersion)) {
    throw new ShopifyStorefrontError('VITE_SHOPIFY_STOREFRONT_API_VERSION must use the YYYY-MM format.');
  }

  return {
    endpoint: `https://${domain}/api/${apiVersion}/graphql.json`,
    token,
  };
}

async function request<TData, TVariables extends Record<string, unknown>>(
  query: string,
  variables: TVariables,
): Promise<TData> {
  const { endpoint, token } = getConfiguration();
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token,
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch (error) {
    throw new ShopifyStorefrontError('Could not reach the Shopify Storefront API.', { cause: error });
  }

  if (!response.ok) {
    throw new ShopifyStorefrontError(`Shopify Storefront API returned HTTP ${response.status}.`);
  }

  let payload: GraphQLResponse<TData>;
  try {
    payload = await response.json() as GraphQLResponse<TData>;
  } catch (error) {
    throw new ShopifyStorefrontError('Shopify returned an invalid JSON response.', { cause: error });
  }

  if (payload.errors?.length) {
    const messages = payload.errors.map((issue) =>
      typeof issue.message === 'string' ? issue.message : 'Unknown GraphQL error',
    );
    throw new ShopifyStorefrontError(messages.join('; '));
  }
  if (!payload.data || typeof payload.data !== 'object') {
    throw new ShopifyStorefrontError('Shopify returned a response without GraphQL data.');
  }
  return payload.data;
}

const moneyFields = `
  amount
  currencyCode
`;

const productFields = `
  id
  handle
  title
  descriptionHtml
  availableForSale
  productType
  tags
  featuredImage { url altText width height }
  images(first: 10) {
    nodes { url altText width height }
  }
  variants(first: 100) {
    nodes {
      id
      title
      availableForSale
      selectedOptions { name value }
      price { ${moneyFields} }
      compareAtPrice { ${moneyFields} }
      image { url altText width height }
    }
  }
`;

const cartFields = `
  id
  checkoutUrl
  note
  totalQuantity
  discountCodes { code applicable }
  cost {
    subtotalAmount { ${moneyFields} }
    totalAmount { ${moneyFields} }
  }
  lines(first: 100) {
    nodes {
      id
      quantity
      cost { totalAmount { ${moneyFields} } }
      merchandise {
        ... on ProductVariant {
          id
          title
          availableForSale
          selectedOptions { name value }
          price { ${moneyFields} }
          compareAtPrice { ${moneyFields} }
          image { url altText width height }
          product { id handle title featuredImage { url altText width height } }
        }
      }
    }
  }
`;

function requireValue<T>(value: T | null | undefined, operation: string): T {
  if (value == null) throw new ShopifyStorefrontError(`Shopify did not return data for ${operation}.`);
  return value;
}

export async function getProductByHandle(handle: string): Promise<StorefrontProduct> {
  const data = await request<{ product: StorefrontProduct | null }, { handle: string }>(
    `query ProductByHandle($handle: String!) { product(handle: $handle) { ${productFields} } }`,
    { handle },
  );
  return requireValue(data.product, `product "${handle}"`);
}

export async function getCollectionByHandle(handle: string) {
  const configuredHandle = handle.trim();
  if (!configuredHandle) {
    throw new ShopifyStorefrontError('Set VITE_SHOPIFY_COLLECTION_HANDLE to load the Shopify collection.');
  }

  let normalizedHandle = configuredHandle;
  try {
    const url = new URL(configuredHandle);
    const collectionMatch = url.pathname.match(/\/collections\/([^/?#]+)/i);
    if (collectionMatch?.[1]) normalizedHandle = decodeURIComponent(collectionMatch[1]);
  } catch {
    normalizedHandle = configuredHandle.replace(/^\/+|\/+$/g, '').replace(/^collections\//i, '');
  }
  normalizedHandle = normalizedHandle.trim();
  if (!normalizedHandle) {
    throw new ShopifyStorefrontError('VITE_SHOPIFY_COLLECTION_HANDLE does not contain a collection handle.');
  }

  const data = await request<{
    collection: {
      id: string;
      handle: string;
      title: string;
      products: { nodes: StorefrontProduct[] };
    } | null;
  }, { handle: string }>(
    `query CollectionByHandle($handle: String!) {
      collection(handle: $handle) {
        id handle title
        products(first: 50) { nodes { ${productFields} } }
      }
    }`,
    { handle: normalizedHandle },
  );
  return requireValue(data.collection, `collection "${normalizedHandle}"`);
}

export async function searchProducts(query: string) {
  const data = await request<{
    search: { nodes: StorefrontProduct[] };
  }, { query: string }>(
    `query SearchProducts($query: String!) {
      search(query: $query, first: 20, types: [PRODUCT]) {
        nodes {
          ... on Product { ${productFields} }
        }
      }
    }`,
    { query },
  );
  return data.search.nodes;
}

function requireCartUserErrors(value: { userErrors?: GraphQLIssue[] }, operation: string) {
  const errors = value.userErrors || [];
  if (errors.length) {
    const messages = errors.map((error) =>
      typeof error.message === 'string' ? error.message : 'Unknown cart error',
    );
    throw new ShopifyStorefrontError(`Shopify cart ${operation} failed: ${messages.join('; ')}`);
  }
}

export async function createCart(lines: Array<{ merchandiseId: string; quantity: number }> = []) {
  const data = await request<{
    cartCreate: { cart: StorefrontCart | null; userErrors: GraphQLIssue[] };
  }, { input: { lines: Array<{ merchandiseId: string; quantity: number }> } }>(
    `mutation CartCreate($input: CartInput!) {
      cartCreate(input: $input) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }`,
    { input: { lines } },
  );
  requireCartUserErrors(data.cartCreate, 'creation');
  return requireValue(data.cartCreate.cart, 'cart creation');
}

export async function getCart(cartId: string) {
  const data = await request<{ cart: StorefrontCart | null }, { cartId: string }>(
    `query Cart($cartId: ID!) { cart(id: $cartId) { ${cartFields} } }`,
    { cartId },
  );
  return data.cart;
}

export async function addCartLines(cartId: string, lines: Array<{ merchandiseId: string; quantity: number }>) {
  const data = await request<{
    cartLinesAdd: { cart: StorefrontCart | null; userErrors: GraphQLIssue[] };
  }, { cartId: string; lines: Array<{ merchandiseId: string; quantity: number }> }>(
    `mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }`,
    { cartId, lines },
  );
  requireCartUserErrors(data.cartLinesAdd, 'update');
  return requireValue(data.cartLinesAdd.cart, 'cart update');
}

export async function updateCartLines(cartId: string, lines: Array<{ id: string; quantity: number }>) {
  const data = await request<{
    cartLinesUpdate: { cart: StorefrontCart | null; userErrors: GraphQLIssue[] };
  }, { cartId: string; lines: Array<{ id: string; quantity: number }> }>(
    `mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }`,
    { cartId, lines },
  );
  requireCartUserErrors(data.cartLinesUpdate, 'quantity update');
  return requireValue(data.cartLinesUpdate.cart, 'cart quantity update');
}

export async function removeCartLines(cartId: string, lineIds: string[]) {
  const data = await request<{
    cartLinesRemove: { cart: StorefrontCart | null; userErrors: GraphQLIssue[] };
  }, { cartId: string; lineIds: string[] }>(
    `mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }`,
    { cartId, lineIds },
  );
  requireCartUserErrors(data.cartLinesRemove, 'removal');
  return requireValue(data.cartLinesRemove.cart, 'cart line removal');
}

export async function applyCartDiscountCodes(cartId: string, discountCodes: string[]) {
  const data = await request<{
    cartDiscountCodesUpdate: { cart: StorefrontCart | null; userErrors: GraphQLIssue[] };
  }, { cartId: string; discountCodes: string[] }>(
    `mutation CartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]!) {
      cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }`,
    { cartId, discountCodes },
  );
  requireCartUserErrors(data.cartDiscountCodesUpdate, 'discount update');
  return requireValue(data.cartDiscountCodesUpdate.cart, 'cart discount update');
}

export async function updateCartNote(cartId: string, note: string) {
  const data = await request<{
    cartNoteUpdate: { cart: StorefrontCart | null; userErrors: GraphQLIssue[] };
  }, { cartId: string; note: string }>(
    `mutation CartNoteUpdate($cartId: ID!, $note: String!) {
      cartNoteUpdate(cartId: $cartId, note: $note) {
        cart { ${cartFields} }
        userErrors { field message }
      }
    }`,
    { cartId, note },
  );
  requireCartUserErrors(data.cartNoteUpdate, 'note update');
  return requireValue(data.cartNoteUpdate.cart, 'cart note update');
}

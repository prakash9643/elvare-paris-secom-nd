import {
  addCartLines,
  applyCartDiscountCodes,
  createCart,
  getCart,
  getProductByHandle,
  removeCartLines,
  updateCartLines,
  updateCartNote,
  type StorefrontCart,
} from './storefront';

const CART_ID_KEY = 'elvare_shopify_cart_id_v1';

type ShopifyCartBridge = {
  addByHandle(handle: string, variantTitle?: string, quantity?: number): Promise<StorefrontCart>;
  addVariant(merchandiseId: string, quantity?: number): Promise<StorefrontCart>;
  applyDiscount(code: string): Promise<StorefrontCart>;
  checkout(): Promise<void>;
  getProduct(handle: string): ReturnType<typeof getProductByHandle>;
  getSnapshot(): StorefrontCart | null;
  refresh(): Promise<StorefrontCart | null>;
  removeLine(lineId: string): Promise<StorefrontCart>;
  updateLine(lineId: string, quantity: number): Promise<StorefrontCart>;
  updateNote(note: string): Promise<StorefrontCart>;
};

declare global {
  interface Window {
    elvareShopifyCart: ShopifyCartBridge;
  }
}

let snapshot: StorefrontCart | null = null;
let refreshPromise: Promise<StorefrontCart | null> | null = null;
let cartCreationPromise: Promise<StorefrontCart> | null = null;

function getStoredCartId(): string | null {
  try {
    return window.localStorage.getItem(CART_ID_KEY);
  } catch (error) {
    throw new Error('Shopify cart storage is unavailable in this browser.', { cause: error });
  }
}

function storeCartId(cartId: string | null) {
  try {
    if (cartId) window.localStorage.setItem(CART_ID_KEY, cartId);
    else window.localStorage.removeItem(CART_ID_KEY);
  } catch (error) {
    throw new Error('Shopify cart storage is unavailable in this browser.', { cause: error });
  }
}

function publish(cart: StorefrontCart | null) {
  snapshot = cart;
  window.dispatchEvent(new CustomEvent<StorefrontCart | null>('elvare:shopify-cart-updated', {
    detail: cart,
  }));
}

function publishError(error: unknown) {
  const message = error instanceof Error ? error.message : 'An unexpected Shopify cart error occurred.';
  window.dispatchEvent(new CustomEvent<string>('elvare:shopify-cart-error', { detail: message }));
}

async function loadCart(): Promise<StorefrontCart | null> {
  const cartId = getStoredCartId();
  if (!cartId) {
    publish(null);
    return null;
  }

  const cart = await getCart(cartId);
  if (!cart) {
    storeCartId(null);
    publish(null);
    return null;
  }

  publish(cart);
  return cart;
}

async function getOrCreateCart(): Promise<StorefrontCart> {
  if (snapshot) return snapshot;
  if (cartCreationPromise) return cartCreationPromise;

  cartCreationPromise = (async () => {
    const cart = await refresh();
    if (cart) return cart;

    const created = await createCart();
    storeCartId(created.id);
    publish(created);
    return created;
  })().finally(() => {
    cartCreationPromise = null;
  });
  return cartCreationPromise;
}

async function requireActiveCart(): Promise<StorefrontCart> {
  const cart = snapshot || await (refreshPromise || loadCart());
  if (!cart) throw new Error('Your Shopify cart is empty.');
  return cart;
}

async function refresh(): Promise<StorefrontCart | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = loadCart().catch((error: unknown) => {
    publishError(error);
    throw error;
  }).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

function normalizeVariantTitle(value: string) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveVariant(product: Awaited<ReturnType<typeof getProductByHandle>>, variantTitle?: string) {
  const availableVariants = product.variants.nodes.filter((variant) => variant.availableForSale);
  if (!availableVariants.length) {
    throw new Error(`"${product.title}" is currently unavailable.`);
  }
  if (!variantTitle) return availableVariants[0];

  const requested = normalizeVariantTitle(variantTitle);
  const match = availableVariants.find((variant) => {
    const values = [variant.title, ...variant.selectedOptions.map((option) => option.value)];
    return values.some((value) => {
      const normalized = normalizeVariantTitle(value);
      return normalized === requested || normalized.includes(requested) || requested.includes(normalized);
    });
  });
  if (match) return match;

  throw new Error(`The selected option "${variantTitle}" is not available for "${product.title}".`);
}

async function addByHandle(handle: string, variantTitle?: string, quantity = 1) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Cart quantity must be a positive whole number.');
  }
  const product = await getProductByHandle(handle);
  const variant = resolveVariant(product, variantTitle);
  return addVariant(variant.id, quantity);
}

async function addVariant(merchandiseId: string, quantity = 1) {
  if (!merchandiseId) throw new Error('A Shopify merchandise ID is required.');
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Cart quantity must be a positive whole number.');
  }
  const cart = await getOrCreateCart();
  const updated = await addCartLines(cart.id, [{ merchandiseId, quantity }]);
  storeCartId(updated.id);
  publish(updated);
  return updated;
}

async function updateLine(lineId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Cart quantity must be a positive whole number.');
  }
  const cart = await requireActiveCart();
  const updated = await updateCartLines(cart.id, [{ id: lineId, quantity }]);
  publish(updated);
  return updated;
}

async function removeLine(lineId: string) {
  const cart = await requireActiveCart();
  const updated = await removeCartLines(cart.id, [lineId]);
  publish(updated);
  return updated;
}

async function applyDiscount(code: string) {
  const cart = await requireActiveCart();
  const updated = await applyCartDiscountCodes(cart.id, code ? [code] : []);
  publish(updated);
  return updated;
}

async function updateNote(note: string) {
  const cart = await requireActiveCart();
  const updated = await updateCartNote(cart.id, note);
  publish(updated);
  return updated;
}

async function checkout() {
  const cart = snapshot || await loadCart();
  if (!cart || cart.totalQuantity === 0) {
    throw new Error('Your Shopify cart is empty.');
  }
  window.location.assign(cart.checkoutUrl);
}

const bridge: ShopifyCartBridge = {
  addByHandle,
  addVariant,
  applyDiscount,
  checkout,
  getProduct: getProductByHandle,
  getSnapshot: () => snapshot,
  refresh,
  removeLine,
  updateLine,
  updateNote,
};

if (typeof window !== 'undefined') {
  window.elvareShopifyCart = bridge;
}

export { bridge as elvareShopifyCart };

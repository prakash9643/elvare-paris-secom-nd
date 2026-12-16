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
  addVariant(merchandiseId: string, quantity?: number, context?: CartAddContext): Promise<StorefrontCart>;
  applyDiscount(code: string): Promise<StorefrontCart>;
  checkout(): Promise<void>;
  getProduct(handle: string): ReturnType<typeof getProductByHandle>;
  getSnapshot(): StorefrontCart | null;
  refresh(): Promise<StorefrontCart | null>;
  removeLine(lineId: string): Promise<StorefrontCart>;
  updateLine(lineId: string, quantity: number): Promise<StorefrontCart>;
  updateNote(note: string): Promise<StorefrontCart>;
};

type CartAddContext = {
  productTitle: string;
  productId: string;
  variantTitle: string;
};

declare global {
  interface Window {
    elvareShopifyCart: ShopifyCartBridge;
  }
}

let snapshot: StorefrontCart | null = null;
let refreshPromise: Promise<StorefrontCart | null> | null = null;
let cartCreationPromise: Promise<StorefrontCart> | null = null;
let cartMutationQueue: Promise<void> = Promise.resolve();

function runCartMutation<T>(mutation: () => Promise<T>): Promise<T> {
  const result = cartMutationQueue.then(mutation, mutation);
  cartMutationQueue = result.then(() => undefined, () => undefined);
  return result;
}

function logCartAdd(context: CartAddContext | undefined, merchandiseId: string, quantity: number) {
  if (!import.meta.env.DEV) return;
  console.debug('[Shopify cart] Add variant', {
    productTitle: context?.productTitle || '(resolved by merchandise ID)',
    shopifyProductId: context?.productId || '(not provided)',
    selectedVariantTitle: context?.variantTitle || '(not provided)',
    merchandiseId,
    quantity,
  });
}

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
  return value.normalize('NFKD').toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveVariant(product: Awaited<ReturnType<typeof getProductByHandle>>, variantTitle?: string) {
  const variants = product.variants.nodes;
  if (!variants.length || !variants.some((variant) => variant.availableForSale)) {
    throw new Error(`"${product.title}" is currently unavailable.`);
  }
  if (!variantTitle) {
    const availableVariant = variants.find((variant) => variant.availableForSale);
    if (!availableVariant) throw new Error(`"${product.title}" is currently unavailable.`);
    return availableVariant;
  }

  const requested = normalizeVariantTitle(variantTitle);
  const match = variants.find((variant) => {
    const optionValues = variant.selectedOptions.map((option) => option.value);
    const exactLabels = [variant.title, optionValues.join(' · '), ...optionValues];
    return exactLabels.some((value) => normalizeVariantTitle(value) === requested);
  });
  if (match && !match.availableForSale) {
    throw new Error(`The selected option "${variantTitle}" is sold out for "${product.title}".`);
  }
  if (match) return match;

  throw new Error(`The selected option "${variantTitle}" is not available for "${product.title}".`);
}

async function addByHandle(handle: string, variantTitle?: string, quantity = 1) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Cart quantity must be a positive whole number.');
  }
  const product = await getProductByHandle(handle);
  const variant = resolveVariant(product, variantTitle);
  const selectedVariantTitle = variant.selectedOptions.map((option) => option.value).join(' · ') || variant.title;
  return addVariant(variant.id, quantity, {
    productTitle: product.title,
    productId: product.id,
    variantTitle: selectedVariantTitle,
  });
}

async function addVariant(merchandiseId: string, quantity = 1, context?: CartAddContext) {
  if (!merchandiseId) throw new Error('A Shopify merchandise ID is required.');
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Cart quantity must be a positive whole number.');
  }
  return runCartMutation(async () => {
    const cart = await getOrCreateCart();
    const lines = [{ merchandiseId, quantity }];
    logCartAdd(context, merchandiseId, quantity);
    if (import.meta.env.DEV) {
      console.debug('[Shopify cart] CartLinesAdd request', { cartId: cart.id, lines });
    }
    const updated = await addCartLines(cart.id, lines);
    storeCartId(updated.id);
    publish(updated);
    if (import.meta.env.DEV) {
      console.debug('[Shopify cart] CartLinesAdd response', {
        cartId: updated.id,
        lines: updated.lines.nodes.map((line) => ({
          merchandiseId: line.merchandise.id,
          productId: line.merchandise.product.id,
          productTitle: line.merchandise.product.title,
          variantTitle: line.merchandise.title,
          quantity: line.quantity,
        })),
      });
    }
    return updated;
  });
}

async function updateLine(lineId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Cart quantity must be a positive whole number.');
  }
  return runCartMutation(async () => {
    const cart = await requireActiveCart();
    const updated = await updateCartLines(cart.id, [{ id: lineId, quantity }]);
    publish(updated);
    return updated;
  });
}

async function removeLine(lineId: string) {
  return runCartMutation(async () => {
    const cart = await requireActiveCart();
    const updated = await removeCartLines(cart.id, [lineId]);
    publish(updated);
    return updated;
  });
}

async function applyDiscount(code: string) {
  return runCartMutation(async () => {
    const cart = await requireActiveCart();
    const updated = await applyCartDiscountCodes(cart.id, code ? [code] : []);
    publish(updated);
    return updated;
  });
}

async function updateNote(note: string) {
  return runCartMutation(async () => {
    const cart = await requireActiveCart();
    const updated = await updateCartNote(cart.id, note);
    publish(updated);
    return updated;
  });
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

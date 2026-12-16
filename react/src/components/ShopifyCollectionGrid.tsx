import { useEffect, useMemo, useState } from 'react';
import { elvareShopifyCart } from '../shopify/cartBridge';
import {
  getCollectionByHandle,
  searchProducts,
  type StorefrontProduct,
  type ProductVariant,
} from '../shopify/storefront';

type SortOption = 'featured' | 'bestselling' | 'price-asc' | 'price-desc';

const collectionHandle = import.meta.env.VITE_SHOPIFY_COLLECTION_HANDLE?.trim();

if (typeof window !== 'undefined') {
  window.elvareShopifyCollectionActive = true;
}

function productAudience(product: StorefrontProduct) {
  const audience = product.tags.map((tag) => tag.toLowerCase()).find((tag) =>
    ['gender:men', 'gender:women', 'gender:unisex', 'men', 'women', 'unisex'].includes(tag),
  );
  if (audience === 'gender:men' || audience === 'men') return 'man';
  if (audience === 'gender:women' || audience === 'women') return 'woman';
  if (audience === 'gender:unisex' || audience === 'unisex') return 'unisex';
  return 'all';
}

function popularity(product: StorefrontProduct) {
  const value = product.tags.find((tag) => tag.toLowerCase().startsWith('popularity:'))?.split(':')[1];
  return value && Number.isFinite(Number(value)) ? Number(value) : 0;
}

function availableVariant(product: StorefrontProduct): ProductVariant | undefined {
  return product.variants.nodes.find((variant) => variant.availableForSale);
}

function formatMoney(money: ProductVariant['price']) {
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: money.currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(money.amount));
  return formatted.replace(/^([^\d]+)\s?/, '$1 ');
}

export function ShopifyProductCard({ product }: { product: StorefrontProduct }) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');
  const variant = availableVariant(product);
  const [primaryImage, hoverImage] = product.images.nodes;
  const compareAtPrice = variant?.compareAtPrice;
  const detailUrl = `product-details.html?id=${encodeURIComponent(product.handle)}`;
  const badgeTag = product.tags.find((tag) => tag.toLowerCase().startsWith('badge:'));
  const badge = badgeTag?.slice('badge:'.length).replace(/[-_]/g, ' ');
  const badgeIsGold = product.tags.some((tag) => tag.toLowerCase() === 'badge-style:gold');

  async function addToBag() {
    if (!variant || adding) return;
    setAdding(true);
    setAdded(false);
    setError('');
    try {
      await elvareShopifyCart.addVariant(variant.id, 1, {
        productTitle: product.title,
        productId: product.id,
        variantTitle: variant.selectedOptions.map((option) => option.value).join(' · ') || variant.title,
      });
      setAdded(true);
      window.openCartDrawer?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add this item to your bag.');
    } finally {
      setAdding(false);
    }
  }

  return (
    <article
      className="elvare-prod-card"
      data-product-id={product.handle}
      data-product-url={detailUrl}
      data-category={productAudience(product)}
      data-price={variant ? Number(variant.price.amount) : 0}
      data-popularity={popularity(product)}
      id={`shop-${product.handle}`}
      onClick={(event) => {
        if (!(event.target instanceof Element) || event.target.closest('a, button, input, select')) return;
        window.location.assign(detailUrl);
      }}
    >
      {badge && (
        <span className={`elvare-prod-card__badge${badgeIsGold ? ' elvare-prod-card__badge--gold' : ''}`}>
          {badge.toUpperCase()}
        </span>
      )}
      <a
        href={detailUrl}
        className="elvare-prod-card__media"
        aria-label={`View ${product.title} details`}
      >
        {primaryImage && (
          <img
            src={primaryImage.url}
            alt={primaryImage.altText || product.title}
            width={primaryImage.width || 500}
            height={primaryImage.height || 500}
            className="elvare-prod-card__img elvare-prod-card__img--primary"
            loading="lazy"
          />
        )}
        {hoverImage && (
          <img
            src={hoverImage.url}
            alt={hoverImage.altText || `${product.title} alternate view`}
            width={hoverImage.width || 500}
            height={hoverImage.height || 500}
            className="elvare-prod-card__img elvare-prod-card__img--hover"
            loading="lazy"
          />
        )}
      </a>
      <div className="elvare-prod-card__content">
        <span className="elvare-prod-card__meta">{product.productType.toUpperCase()}</span>
        <h2 className="elvare-prod-card__title">
          <a href={detailUrl} className="elvare-prod-card__title-link">{product.title}</a>
        </h2>
        <div className="elvare-prod-card__bottom">
          <div className="elvare-prod-card__price-wrap">
            {variant && <span className="elvare-prod-card__price">{formatMoney(variant.price)}</span>}
            {compareAtPrice && (
              <span className="elvare-prod-card__price-compare">{formatMoney(compareAtPrice)}</span>
            )}
          </div>
          <span className="elvare-prod-card__vol">
            {variant?.title === 'Default Title' ? '' : variant?.title}
          </span>
        </div>
        <button
          type="button"
          className="elvare-prod-card__btn"
          disabled={!variant || adding}
          aria-label={`Add ${product.title} to Cart`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void addToBag();
          }}
        >
          <span>{adding ? 'ADDING...' : added ? 'ADDED TO BAG ✓' : variant ? 'ADD TO BAG' : 'SOLD OUT'}</span>
          <span>{adding ? '✦' : added ? '→' : '+'}</span>
        </button>
        {error && <p className="elvare-form-status is-error" role="alert">{error}</p>}
      </div>
    </article>
  );
}

export function ShopifyRelatedProducts({ excludeHandle }: { excludeHandle: string }) {
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!collectionHandle) {
      setError('Set VITE_SHOPIFY_COLLECTION_HANDLE to display related Shopify products.');
      setLoading(false);
      return;
    }

    let active = true;
    getCollectionByHandle(collectionHandle).then((collection) => {
      if (active) {
        setProducts(collection.products.nodes.filter((product) => product.handle !== excludeHandle).slice(0, 4));
      }
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load related Shopify products.');
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [excludeHandle]);

  return (
    <div className="elvare-collection-grid" id="pdpRelatedGrid" aria-busy={loading}>
      {loading && <p className="elvare-form-status" role="status">Loading related creations…</p>}
      {!loading && error && <p className="elvare-form-status is-error" role="alert">{error}</p>}
      {!loading && !error && products.length === 0 && (
        <p className="elvare-form-status" role="status">No related creations are available.</p>
      )}
      {!loading && !error && products.map((product) => (
        <ShopifyProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function ShopifySearchResults({ query }: { query: string }) {
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(Boolean(query.trim()));
  const [error, setError] = useState('');
  const searchTerm = query.trim();

  useEffect(() => {
    if (!searchTerm) {
      setProducts([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');
    searchProducts(searchTerm).then((results) => {
      if (active) setProducts(results);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not search Shopify products.');
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [searchTerm]);

  return (
    <div className="elvare-collection-grid" id="collectionGrid" aria-busy={loading}>
      {!searchTerm && <p className="elvare-form-status" role="status">Enter a fragrance name or note to begin searching.</p>}
      {loading && <p className="elvare-form-status" role="status">Searching Shopify products…</p>}
      {!loading && error && <p className="elvare-form-status is-error" role="alert">{error}</p>}
      {!loading && !error && searchTerm && products.length === 0 && (
        <p className="elvare-form-status" role="status">No fragrances match “{searchTerm}”.</p>
      )}
      {!loading && !error && products.map((product) => (
        <ShopifyProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function ShopifyCollectionGrid() {
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState<SortOption>('featured');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!collectionHandle) {
      setError('Set VITE_SHOPIFY_COLLECTION_HANDLE to display the Shopify collection.');
      setLoading(false);
      return;
    }

    let active = true;
    getCollectionByHandle(collectionHandle).then((collection) => {
      if (active) setProducts(collection.products.nodes);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load this Shopify collection.');
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const filterButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.elvare-filter-btn[data-filter]'));
    const sortSelect = document.getElementById('collectionSortSelect') as HTMLSelectElement | null;
    const cleanups = filterButtons.map((button) => {
      const handleClick = () => {
        setFilter(button.dataset.filter || 'all');
        filterButtons.forEach((filterButton) => {
          filterButton.classList.toggle('is-active', filterButton === button);
        });
      };
      button.addEventListener('click', handleClick);
      return () => button.removeEventListener('click', handleClick);
    });
    const handleSort = () => setSort((sortSelect?.value as SortOption) || 'featured');
    sortSelect?.addEventListener('change', handleSort);
    return () => {
      cleanups.forEach((cleanup) => cleanup());
      sortSelect?.removeEventListener('change', handleSort);
    };
  }, []);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => filter === 'all' || productAudience(product) === filter);
    if (sort === 'bestselling') {
      return [...filtered].sort((a, b) => popularity(b) - popularity(a));
    }
    if (sort === 'price-asc' || sort === 'price-desc') {
      const direction = sort === 'price-asc' ? 1 : -1;
      return [...filtered].sort((a, b) => {
        const priceA = Number(availableVariant(a)?.price.amount || 0);
        const priceB = Number(availableVariant(b)?.price.amount || 0);
        return (priceA - priceB) * direction;
      });
    }
    return filtered;
  }, [filter, products, sort]);

  useEffect(() => {
    const count = document.getElementById('productCountLabel');
    if (count) {
      count.textContent = loading
        ? 'Loading…'
        : error
          ? 'Unavailable'
          : `${visibleProducts.length} ${visibleProducts.length === 1 ? 'Creation' : 'Creations'}`;
    }
  }, [error, loading, visibleProducts.length]);

  return (
    <div className="elvare-collection-grid" id="collectionGrid" aria-busy={loading}>
      {loading && <p className="elvare-form-status" role="status">Loading Shopify products…</p>}
      {!loading && error && <p className="elvare-form-status is-error" role="alert">{error}</p>}
      {!loading && !error && visibleProducts.length === 0 && (
        <p className="elvare-form-status" role="status">No creations match this selection.</p>
      )}
      {!loading && !error && visibleProducts.map((product) => (
        <ShopifyProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

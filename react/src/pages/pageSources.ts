type PageModule = { default: string };
type PageLoader = () => Promise<PageModule>;

export const pageLoaders: Record<string, PageLoader> = {
  '/': () => import('../../../index.html?raw'),
  '/index.html': () => import('../../../index.html?raw'),
  '/shop.html': () => import('../../../shop.html?raw'),
  '/search.html': () => import('../../../shop.html?raw'),
  '/product-details.html': () => import('../../../product-details.html?raw'),
  '/cart.html': () => import('../../../cart.html?raw'),
  '/about.html': () => import('../../../about.html?raw'),
  '/contact.html': () => import('../../../contact.html?raw'),
  '/become-a-distributor.html': () => import('../../../become-a-distributor.html?raw'),
  '/privacy-policy.html': () => import('../../../privacy-policy.html?raw'),
  '/terms.html': () => import('../../../terms.html?raw'),
};

export const notFoundLoader: PageLoader = () => import('../../../404.html?raw');

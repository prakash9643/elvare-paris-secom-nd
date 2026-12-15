/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SHOPIFY_STORE_DOMAIN?: string;
  readonly VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN?: string;
  readonly VITE_SHOPIFY_STOREFRONT_API_VERSION?: string;
  readonly VITE_SHOPIFY_CUSTOMER_ACCOUNT_URL?: string;
  readonly VITE_SHOPIFY_COLLECTION_HANDLE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  openCartDrawer?: () => void;
  elvareShopifyCollectionActive?: boolean;
}

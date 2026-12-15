# Elvare Paris — React + Shopify migration

The project is moving from a static HTML/CSS/JavaScript storefront to React + TypeScript with Shopify Storefront API services. The existing page markup and stylesheet are retained as the visual source during the migration so the current design is not recreated from memory.

## Current implementation status

- Vite + React + TypeScript application and route resolution for the ten existing HTML pages plus the new Shopify-backed search route.
- Existing page markup is parsed into React-rendered DOM; the original stylesheet, assets, fonts, and interaction script are served unchanged.
- Centralized Storefront API client includes product, collection, search, and cart operations. The shop grid, product details, variants, prices, availability, and related products now load from Shopify; the cart drawer/page use Shopify cart lines for add, quantity changes, removal, discounts, cart notes, totals, and checkout URL redirection.
- The Shopify cart ID is the only cart value saved in browser storage; product data and cart contents are fetched from Shopify. This client-side storage is transitional and must move to a server-managed session for Hydrogen/Oxygen.
- Product-detail olfactory notes and metrics are optional Shopify product tags; campaign/showcase imagery and non-commerce content still use the original site assets/markup. Newsletter, contact, and distributor forms remain simulated.
- No Hydrogen/Oxygen runtime or customer-account flow is configured yet.
- The live cart flow has not been tested against a real store because no Shopify domain/token or catalog has been configured.

The migration checklist records page-level functionality and remaining work in [`SHOPIFY_MIGRATION_CHECKLIST.md`](./SHOPIFY_MIGRATION_CHECKLIST.md).

## Requirements and local development

Requires Node.js 18 or newer.

```powershell
npm install
Copy-Item .env.example .env.local
# Set the Storefront values in .env.local, then:
npm run dev
```

Vite runs at `http://localhost:5173`. Existing routes such as `/shop.html`, `/cart.html`, and `/product-details.html?id=wild-soul` are served by the React application.

### Shopify environment

Set these values in `.env.local`:

- `VITE_SHOPIFY_STORE_DOMAIN`: the store's `*.myshopify.com` domain.
- `VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN`: a public Storefront API token.
- `VITE_SHOPIFY_STOREFRONT_API_VERSION`: the pinned Storefront API version.
- `VITE_SHOPIFY_CUSTOMER_ACCOUNT_URL`: the customer-account URL configured in Shopify Admin.

Only public Storefront API credentials belong in `VITE_` variables. Never add Shopify Admin API access tokens or client secrets to this project or expose them to the browser. Missing configuration and Shopify/API errors are surfaced; the application does not create mock catalog, cart, order, or checkout success.

## Build, verify, and preview

```powershell
npm run verify
npm run typecheck
npm run build
npm run preview
```

The production build outputs `dist/`. The Vite asset adapter serves the restored media in `assets/` under the original `/images/` URLs, and copies the original fonts, stylesheet, script, favicon, robots file, and sitemap without changing their design values. `npm run build:static` is retained only for verifying/building the legacy static output.

Netlify and Vercel rewrites send page routes to the React entry point. The current app is a conventional React/Vite deployment; Oxygen deployment requires the later Hydrogen migration and is not yet available.

## Shopify setup and remaining migration

Create a Shopify custom/headless storefront and a public Storefront API token, then configure the environment variables above. Set `VITE_SHOPIFY_COLLECTION_HANDLE` to the collection used by the shop grid and product recommendations. Product-detail URLs use Shopify product handles; variant IDs, prices, availability, descriptions, and product images are read directly from Shopify. Optional product tags `note-top:`, `note-heart:`, `note-base:`, `metric:longevity:`, `metric:sillage:`, `metric:concentration:`, `metric:occasion:`, and `origin:` populate the matching product-detail fields. Confirm handles, collection membership, currency, and checkout settings against the real catalog before enabling production checkout. Customer accounts, form destinations, Hydrogen, and Oxygen remain migration work.

The API client currently lives at [`react/src/shopify/storefront.ts`](./react/src/shopify/storefront.ts), with the cart bridge in [`react/src/shopify/cartBridge.ts`](./react/src/shopify/cartBridge.ts). Customer sign-in, profile and order management must use Shopify's Customer Account API/hosted account experience; payment and shipping configuration remain in Shopify Admin. See the migration checklist for integration and visual-QA status.

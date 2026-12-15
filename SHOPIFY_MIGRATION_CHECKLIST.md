# React + Shopify migration checklist — Elvare Paris

## Verified source audit

- [x] Ten existing HTML routes: home, shop, product details, cart, about, contact, distributor, privacy, terms, and custom 404.
- [x] Shared header/navigation drawer, cart drawer, footer, product cards, product detail gallery/variant controls, filters/sort, accordions, film/audio controls, scroll effects, forms, and responsive styling inventoried.
- [x] Original `styles.css`, `script.js`, local fonts, and 70 unique referenced media filenames identified. Media is currently supplied under `assets/` and mapped to the original `/images/` URL prefix.
- [x] Existing project has no React, TypeScript, Shopify API client, server routes, or customer account integration before this migration.
- [x] Before the React migration, commerce was client-side only: a hardcoded product registry, localStorage cart/promo/gift note, simulated checkout, and simulated newsletter/contact/distributor success.
- [x] No login, registration, profile, order-history, search, or wishlist page currently exists. These must be added/integrated, not treated as already implemented.
- [x] There is no `shopify-theme/` directory in this workspace. Prior checklist statements claiming a complete Online Store theme were stale and have been removed.

## Existing page conversion

| Existing route | Existing UI/behavior | React status | Shopify status |
| --- | --- | --- | --- |
| `index.html` | Hero carousel, product features, video/audio, signup, FAQ, footer | Routed; original markup rendered through React | Product, cart, and signup data not connected |
| `shop.html` | Collection cards, category filters, sort, signup | Routed; original markup rendered through React; Shopify-backed collection grid replaces static cards | Products, filters, sorting, availability, and add-to-cart use Shopify; signup remains static |
| `product-details.html?id=...` | Product gallery, variant/quantity selection, accordions, related products | Routed; query string preserved; original layout and styles retained | Product, variant, price, availability, image, and description data use Shopify; related products use the configured collection |
| `search.html?q=...` | New search page using the existing shop-page shell | Added as a React route | Storefront product search with loading, empty, and error states |
| `cart.html` | Cart rows, quantity/removal, promo, gift note, checkout modal | Routed; original markup rendered through React | Uses Storefront cart lines, discount/note mutations, and Shopify checkout URL; real-store validation pending |
| `about.html` | Brand story, founders, metrics, film | Routed; original markup rendered through React | Static content |
| `contact.html` | Concierge form and FAQ | Routed; original markup rendered through React | Form still simulates success |
| `become-a-distributor.html` | Partner information, navigation, FAQ, enquiry form | Routed; original markup rendered through React | Form still simulates success |
| `privacy-policy.html` | Legal content, section navigation | Routed; original markup rendered through React | Static content |
| `terms.html` | Legal content, section navigation | Routed; original markup rendered through React | Static content |
| `404.html` | Bespoke not-found design | Used for unknown React routes | Static not-found HTTP status needs deployment-specific verification |

The React route layer is an intentional design-preservation bridge, not a completed component-by-component rewrite. The current vanilla script still owns page interactions. Its React storefront path now delegates cart operations to the Storefront API, while the original standalone HTML fallback code and simulated non-commerce forms remain. Extracting reusable React components and retiring the DOM-bound script must happen incrementally with visual comparison.

## New routes and Shopify behavior to implement

- [x] Search page backed by Storefront API product search.
- [ ] Customer account entry, login, registration, profile, order list, and order detail using Shopify Customer Account API/hosted account pages.
- [x] Shopify product and collection queries wired into the shop collection grid and product detail page; search route and SEO metadata remain.
- [x] Shopify cart lifecycle wired into the existing drawer and cart page: create/load, add, update, remove, discount codes, cart note, and checkout URL redirect.
- [ ] Move cart ID persistence from browser storage into a server-managed session during Hydrogen adoption.
- [x] Replace React product-card/product-detail commerce data with Shopify products, variants, prices, availability, and media.
- [ ] Move remaining PDP product-specific copy/metadata and all informational forms to configured Shopify content or secure submission services.
- [ ] Replace simulated newsletter, contact, and distributor form outcomes with configured secure submission destinations.
- [x] Shopify cart mutations use merchandise/line IDs and check availability when resolving a selected variant.
- [ ] Add robust loading, empty, and error states that match the existing visual system.
- [ ] Add structured product data, canonical URLs, and accessible status announcements without altering the layout.

## Integration and deployment

- [x] React/TypeScript/Vite scaffold and environment-variable example.
- [x] Centralized Storefront API client for products, collections, search, cart creation, cart updates, and line removal.
- [x] API client validates configuration, HTTP/GraphQL errors, missing response data, and cart user errors.
- [x] Existing React storefront cart calls the Storefront API for cart lifecycle and checkout redirection; no mock cart or fake order confirmation is used by this React entry point.
- [x] Deployment configuration sends page routes to the React entry point.
- [ ] Configure the real Shopify store domain, public Storefront API token, API version, account URLs, products, collections, and customer account mode.
- [ ] Implement server-side operations only if required; Admin API tokens must remain server-side and must never be shipped in Vite `VITE_` variables.
- [ ] Migrate the Vite app to Hydrogen/React Router server rendering and adapt its data layer to Oxygen runtime/cache conventions.
- [ ] Configure payment providers, shipping rates, taxes, and discounts in Shopify Admin.
- [ ] Validate production deploy and Shopify-hosted account/checkout behavior.

## Verification still required

- [x] Production build, source verification, and TypeScript check pass after the Storefront cart integration.
- [ ] Run every existing route and exercise menus, filters, sliders, variants, cart, forms, and accordions at desktop and mobile breakpoints.
- [ ] Compare screenshots to the original at matched viewport sizes; retain exact typography, spacing, layout, transitions, and image crops.
- [x] Browser check confirms missing Storefront configuration is surfaced and does not create a fake cart or order.
- [x] Mocked browser check confirms Shopify product rendering, variant/price selection, quantity selection, merchandise-ID cart addition, and cart-drawer update; this does not verify a live Shopify store.
- [x] Mocked browser check confirms the search route renders Storefront search results and retains the query in the route.
- [x] Mocked missing-product response shows an explicit error and suppresses stale local product details.
- [ ] With a real store configured, verify unavailable variants, cart mutations, Shopify checkout redirect, and customer-account redirects.
- [ ] Verify no Admin credentials are present in client bundles, source maps, or browser requests.
- [ ] Run accessibility, SEO, console, and failed-network-request checks.

# AVENZA — Premium Fashion E-Commerce (Frontend)

React + Vite + Tailwind CSS v4 + React Router + Framer Motion + Lucide + Axios.

The storefront talks to the AVENZA API in `../backend` (see its README).

## Run

Start the backend first (`cd backend && npm run dev`), then:

```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the production build
npm run lint       # oxlint
```

## Structure

```
src/
  components/
    layout/   AnnouncementBar, Navbar (mega menu), MobileMenu, SearchOverlay, Footer, Layout
    home/     HeroSection, CategorySection, PromoBanner, PromoSplit, Marquee, Newsletter
    product/  ProductCard, ProductGrid, ProductSection, ProductGallery, ReviewsSection
    shop/     ProductListing, FilterPanel, FilterDrawer, ActiveFilters, PriceRangeSlider
    ui/       Button, Price, StarRating, QuantitySelector, Reveal, SectionHeading,
              PageHeader, Logo, SocialIcons, Toast
  api/        Axios client (JWT header, error mapping), endpoint wrappers, API → UI normalisers
  context/    CatalogProvider (products from the API), AuthProvider (JWT session),
              StoreProvider (bag & wishlist — localStorage for guests, API when signed in)
  data/       catalog.js (selectors), products.js (offline sample catalogue), reviews.js, site.js, images.js
  hooks/      useProductFilters (URL-synced filters), useProductReviews (API reviews)
  pages/      Home, Shop, SearchResults, ProductDetail, Collections, InfoPage,
              Bag, Wishlist, Account, OrderDetail, NotFound
  utils/      productFilters (filter / sort / facet logic), format, ScrollToTop, useLockBodyScroll
```

## Routes

| Path | Page |
| --- | --- |
| `/` | Homepage — personalised greeting, services, collections, brand story, lookbook, client notes |
| `/welcome` | Old entrance URL — redirects to `/login`. **Every storefront page requires sign-in**: guests always land on `/login` first (except `/pages/:slug` legal & help pages) |
| `/login`, `/register` | Customer sign-in (email or username, remember me, show/hide password) and registration |
| `/forgot-password`, `/reset-password/:token` | Password reset |
| `/shop/:category` | `all`, `women`, `men`, `unisex`, `new`, `trending`, `sale`, `bestsellers`, `accessories` |
| `/search?q=` | Search results |
| `/product/:slug` | Product detail |
| `/collections` | Featured collections |
| `/pages/:slug` | About, Contact, Shipping, Returns, Size Guide, FAQ, … |
| `/bag` | Bag + checkout (signed in) |
| `/wishlist` | Wishlist |
| `/account` | Customer dashboard — welcome, orders, wishlist, bag, addresses, settings, logout (guests → `/login`) |
| `/account/orders/:id` | Order confirmation & details |
| `/account/profile` | Account settings — details, username, password |
| `/account/addresses` | Saved delivery address |

## Filters (shareable URLs)

Every listing supports these query params, combined freely:

| Param | Example | Meaning |
| --- | --- | --- |
| `q` | `q=leather` | Search by product name (also matches category and colour) |
| `dept` | `dept=men,unisex` | Department |
| `type` | `type=dresses` | Category |
| `size` | `size=S,M` | In stock in any chosen size |
| `color` | `color=Black` | Colour |
| `min` / `max` | `min=50&max=200` | Price range |
| `sort` | `price-asc`, `price-desc`, `newest`, `rating` | Sort order |

Theme tokens (colours, fonts, easing) live in `src/index.css` under `@theme`.
Product images come from the Unsplash CDN; currency formatting is in `src/utils/format.js`.

## How the API is used

- **Catalogue** — loaded once from `GET /api/products` and normalised to the same shape the components already used. Filtering, sorting and facet counts run client-side on that data (instant, URL-synced).
- **Offline fallback** — if the API can't be reached, the built-in sample catalogue is used so browsing keeps working; sign-in and checkout show an "unavailable" message.
- **Auth** — JWT from `/api/auth/login`, `/api/auth/admin/login` or `/api/auth/register`; kept in localStorage with "Remember me", otherwise sessionStorage; verified with `/api/auth/me` on load. Any 401 signs the user out. No secrets or admin credentials live in the frontend — only `VITE_API_URL`.
- **Bag & wishlist** — guests: localStorage. Signed in: `/api/cart` and `/api/wishlist`; the guest bag/wishlist is merged into the account on sign-in.
- **Checkout** — `POST /api/orders` with a shipping address; the server prices the order and reserves stock. No payment yet.
- **Reviews** — `/api/products/:slug/reviews` (server-side sort, star filter, paging); posting requires sign-in.

## Admin dashboard

`/admin` — a separate, code-split app shell (sidebar, top bar with alerts) for staff. The **Admin Portal** is not linked anywhere on the public site — open `/admin/login` directly and sign in with the administrator created by `npm run seed:admin` in the backend (from `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`). Customers are refused at sign-in and see a "No admin access" screen if they open an admin URL; the API rejects them too.

| Route | What it does |
| --- | --- |
| `/admin/dashboard` (`/admin` redirects here) | Overview: revenue, orders, products, customers, pending orders, low/out-of-stock, revenue chart, orders by status, top products, revenue by category, recent orders |
| `/admin/orders`, `/admin/orders/:id` | Search & filter orders; details, timeline, status updates, cancel |
| `/admin/products`, `/admin/products/new`, `/admin/products/:id` | Catalogue table; create/edit with image upload, prices & discounts, sizes, colours, stock, category, merchandising flags; delete |
| `/admin/inventory` | Edit stock per size inline; low-stock and out-of-stock filters |
| `/admin/categories` | Create, edit, hide, delete categories |
| `/admin/customers`, `/admin/customers/:id` | Search customers; order history (contact details masked) |
| `/admin/profile` | Administrator profile and password |

Charts are hand-built SVG (no chart library) using the validated accent `--color-bronze` (#9c5f26), with hover tooltips and a table view.

# AVENZA API (Phase 3)

REST API for the AVENZA store — **Node.js · Express 5 · MongoDB · Mongoose · JWT · bcrypt · express-validator**.

## Setup

Requires **Node 20+** and **MongoDB** (local install or Atlas).

```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
# edit .env — set MONGO_URI, a long random JWT_SECRET and the ADMIN_* values
npm run seed:admin          # create the administrator from ADMIN_* (only if missing)
npm run seed                # categories, 32 products, sample reviews (+ admin check)
npm run dev                 # http://localhost:5000  (auto-restarts on changes)
```

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with file watching |
| `npm start` | Start (production style) |
| `npm run seed:admin` | Create the admin account from `ADMIN_*` if it doesn't exist (bcrypt-hashed; never overwrites an existing password, never promotes a shopper account) |
| `npm run seed` | Replace categories, products & reviews; runs the same admin check |
| `npm run seed:destroy` | Remove categories, products & reviews |
| `npm test` | Run the 158 API tests against `MONGO_URI_TEST` (wiped before and after) |

If `ADMIN_USERNAME`, `ADMIN_EMAIL` or `ADMIN_PASSWORD` is missing, still a placeholder, or the password is weaker than 12 characters with letters and numbers, `seed:admin` creates nothing and prints what to set in `.env`. There are no default credentials.

`npm run seed` never touches users, carts, wishlists or orders, and refuses to run with `NODE_ENV=production` unless you pass `--force`.

## Environment variables

| Variable | Required | Example |
| --- | --- | --- |
| `PORT` | no (5000) | `5000` |
| `MONGO_URI` | **yes** | `mongodb://127.0.0.1:27017/vogue` |
| `JWT_SECRET` | **yes** (≥ 32 chars) | random string |
| `JWT_EXPIRES_IN` | no (1d) | session sign-in lifetime |
| `JWT_REMEMBER_EXPIRES_IN` | no (30d) | "Remember me" sign-in lifetime |
| `CLIENT_URL` | no | `http://localhost:5173` (comma-separate several; also used for password-reset links) |
| `ADMIN_NAME` / `ADMIN_USERNAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | for `seed:admin` | — |
| `MONGO_URI_TEST` | for tests | `mongodb://127.0.0.1:27017/vogue_test` |

## Structure

```
src/
  config/       env.js (validated config), db.js (connection)
  models/       User, Product, Category, Cart, Wishlist, Order, Review, Coupon
  services/     coupon (validation), order (stock, cancel, expiry), razorpay (orders, signatures)
  controllers/  auth, product, category, cart, wishlist, order, review, payment, admin
  routes/       one router per resource, mounted in routes/index.js
  middleware/   auth (protect, adminOnly, optionalAuth), validate, security, error, upload
  validators/   express-validator rules for every endpoint
  utils/        ApiError, helpers (JWT, slugs, responses), pricing
  seed/         seed.js, admin.js (admin seeding + role migration), products.json
  app.js        Express app (no listener — used by tests)
  server.js     starts the HTTP server
tests/          api, auth, shopping, admin (node:test + supertest)
uploads/        uploaded product images (git-ignored)
```

## Response format

```jsonc
// success
{ "success": true, "data": { ... }, "meta": { "page": 1, "limit": 24, "total": 32, "pages": 2 } }
// error
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "A valid email is required" }] }
```

| Status | Meaning |
| --- | --- |
| 400 | Validation failed / malformed JSON / invalid id |
| 401 | Missing, invalid or expired token; wrong credentials |
| 403 | Signed in but not allowed (admin only, CORS origin) |
| 404 | Not found (also used for other users' orders) |
| 409 | Duplicate (email, category, review) or stock conflict at checkout |
| 429 | Too many sign-in attempts |

## Endpoints

🔓 public · 🔐 signed-in (`Authorization: Bearer <token>`) · 👑 admin

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| GET | `/api/health` | 🔓 | API + database status |
| POST | `/api/auth/register` | 🔓 | `{ name, email, username, password }` → `{ user, token, expiresIn }`; role is always `user` (a `role` field is rejected) |
| POST | `/api/auth/login` | 🔓 | `{ identifier, password, remember? }` — email **or** username; admin accounts get 403 and must use the Admin Portal |
| POST | `/api/auth/admin/login` | 🔓 | `{ identifier, password, remember? }` — admins only (401 for anyone else); 10 attempts / 15 min |
| POST | `/api/auth/forgot-password` | 🔓 | `{ email }` — always the same response; reset link valid 30 min (printed to the server console until email is configured) |
| POST | `/api/auth/reset-password` | 🔓 | `{ token, password }` — single use; signs out older sessions |
| GET | `/api/auth/me` | 🔐 | Current user |
| GET | `/api/products` | 🔓 | Filters below |
| GET | `/api/products/:id` | 🔓 | Id **or** slug |
| POST | `/api/products` | 👑 | Create |
| PUT | `/api/products/:id` | 👑 | Partial update |
| DELETE | `/api/products/:id` | 👑 | Also removes it from carts, wishlists and its reviews |
| GET | `/api/products/:id/reviews` | 🔓 | `?sort=newest\|highest\|lowest\|helpful&rating=1-5&page&limit` + rating summary |
| POST | `/api/products/:id/reviews` | 🔐 | One per customer; "verified purchase" if they ordered it |
| DELETE | `/api/reviews/:id` | 🔐 | Author or admin |
| GET | `/api/categories` | 🔓 | With product counts |
| POST | `/api/categories` | 👑 | `{ name, description?, image?, sortOrder? }` |
| GET | `/api/cart` | 🔐 | Items with live prices, stock and totals |
| POST | `/api/cart` | 🔐 | `{ productId, size, color, quantity? }` |
| PUT | `/api/cart/:itemId` | 🔐 | `{ quantity }` |
| DELETE | `/api/cart/:itemId` | 🔐 | Remove a line |
| DELETE | `/api/cart` | 🔐 | Empty the cart |
| POST | `/api/cart/merge` | 🔐 | `{ items: [...] }` — merges a guest bag after sign-in |
| GET | `/api/wishlist` | 🔐 | |
| POST | `/api/wishlist` | 🔐 | `{ productId }` |
| DELETE | `/api/wishlist/:productId` | 🔐 | |
| GET | `/api/orders` | 🔐 | Your orders (admins: `?all=true`) |
| POST | `/api/orders` | 🔐 | `{ shippingAddress, notes? }` — places an order from your cart |
| GET | `/api/orders/:id` | 🔐 | Owner or admin |
| POST | `/api/orders/:id/cancel` | 🔐 | Customer: while `pending`/`confirmed` — restocks items, releases the code |
| PATCH | `/api/orders/:id/status` | 👑 | `{ status, note? }` — follows the workflow below |
| GET/PUT | `/api/auth/profile` | 🔐 | `{ name?, email?, username?, phone?, address? }` — `role` cannot be changed |
| PUT | `/api/auth/change-password` | 🔐 | `{ currentPassword, newPassword }` → new token; older tokens stop working |
| GET | `/api/cart?shippingMethod=standard\|express` | 🔐 | Adds `subtotal`, `saleDiscount`, `couponDiscount`, `shippingOptions`, `issues`, `canCheckout` |
| POST / DELETE | `/api/cart/coupon` | 🔐 | `{ code }` — apply / remove a discount code |
| POST | `/api/wishlist/:productId/move-to-cart` | 🔐 | `{ size, color, quantity? }` |
| GET | `/api/payments/config` | 🔓 | Available payment methods (public key id only) |
| POST | `/api/payments/razorpay/order` | 🔐 | `{ orderId }` → Razorpay order for Checkout |
| POST | `/api/payments/razorpay/verify` | 🔐 | Signed Checkout response → order marked paid **only** if the HMAC matches |
| POST | `/api/payments/razorpay/webhook` | signed | Raw body, `X-Razorpay-Signature` checked with `RAZORPAY_WEBHOOK_SECRET` |

### Admin API (Phase 5)

Every `/api/admin/*` route runs `protect` + `adminOnly` (guests → 401, customers → 403). Product, category and order *mutations* reuse the endpoints above, which are admin-guarded individually.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/admin/stats?days=7..365` | Totals, period comparison, orders by status, daily sales series, top products, revenue by category, low-stock list, recent orders |
| GET | `/api/admin/products` | `q`, `category`, `stock=in\|low\|out`, `sort` (`newest`, `name`, `price-*`, `stock-*`), `page`, `limit` |
| PATCH | `/api/admin/products/:id/stock` | `{ stock: [{ size, quantity }] }` — absolute quantities, sizes must exist |
| POST | `/api/admin/uploads` | `multipart/form-data`, field `images` (≤ 8 files, ≤ 5 MB each, JPEG/PNG/WebP/AVIF verified by file signature) → public URLs |
| GET | `/api/admin/categories` | All categories incl. hidden, with product counts |
| PUT / DELETE | `/api/categories/:id` | Edit (slug follows name) / delete — refused (409) while products use it |
| GET | `/api/admin/orders` | `q` (order no., customer name/email), `status`, `paymentStatus`, `paymentMethod`, `from`/`to` (YYYY-MM-DD), `sort`, paging |
| GET | `/api/admin/orders/:id` | Order with customer name & email |
| GET | `/api/admin/customers` | `q`, `sort` (`newest`, `name`, `spent`, `orders`), paging — name, email, city/country and order stats only |
| GET | `/api/admin/customers/:id` | Masked phone (`•••• 0100`), city/country (no street address), order history |

Uploaded images are stored in `backend/uploads/products/` with random names and served from `/uploads` as static files (`Content-Security-Policy: default-src 'none'`). Deleting a product removes uploaded images no other product uses. Set `PUBLIC_URL` when the API runs behind a proxy/domain so image links are correct. `LOW_STOCK_THRESHOLD` (default 3) controls low-stock alerts.

### Orders, discounts & payments (Phase 4)

**Status workflow:** `pending → confirmed → processing → shipped → delivered`; `pending/confirmed/processing → cancelled`. Every change is recorded in `statusHistory` (used for tracking on the storefront).

- **Cash on delivery** orders are `confirmed` straight away and stay `unpaid` until delivered (the admin marking them `delivered` records the cash as collected).
- **Razorpay** orders start `pending/unpaid` and hold their stock for `PAYMENT_WINDOW_MINUTES` (default 30). They become `paid` + `confirmed` **only** after server-side signature verification (`/verify`) or a signed `payment.captured` webhook. Unpaid orders past the window are cancelled and restocked automatically every 5 minutes. Admins cannot progress an unpaid online order.
- **Discount codes** (`Coupon` model): percent or fixed, minimum spend, cap, expiry, total and per-customer limits, first-order-only. Seeded: `WELCOME10` (10% off first order), `AVENZA20` (20% off over $250, max $100), `SAVE15` ($15 off over $100). Codes are re-validated at checkout and redemptions are counted atomically.
- **Money is never taken from the client.** Prices, sale savings, code discounts, shipping (standard: free over $150 after discounts, otherwise $8; express: $18) and totals are computed by `utils/pricing.js`. Requests that include `totalPrice`, `items`, etc. are rejected.

**Enabling Razorpay:** set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in `.env` (test keys first), restart, and point a Razorpay webhook at `https://<your-domain>/api/payments/razorpay/webhook` for `payment.captured` and `payment.failed`. `STORE_CURRENCY` (default `USD`) must be a currency your Razorpay account accepts — Razorpay accounts take INR by default; USD and other currencies need international payments enabled on the account.

**Product filters** — `q` (search), `category` (slugs, comma-separated), `type`, `size` (in stock), `color`, `minPrice`, `maxPrice`, `featured`, `isNew`, `onSale`, `trending`, `bestseller`, `inStock`, `sort` (`featured`, `newest`, `price-asc`, `price-desc`, `rating`), `page`, `limit` (≤ 100).

**Orders** are priced on the server from current product data, stock is reserved atomically (and released if any line fails), and the cart is emptied. Payment is a later phase, so orders start as `status: "pending"`, `paymentStatus: "unpaid"`.

## Testing the API by hand

The examples use `curl` in Git Bash / macOS / Linux. (In PowerShell, use `curl.exe` and put the JSON in a file with `--data @body.json`.)

```bash
API=http://localhost:5000/api

# Health
curl $API/health

# Register → copy the token from the response
curl -X POST $API/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","username":"ada","password":"Secret123"}'

# Log in (email or username) and keep the token in a variable
TOKEN=$(curl -s -X POST $API/auth/login -H "Content-Type: application/json" \
  -d '{"identifier":"ada","password":"Secret123"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).data.token")

curl $API/auth/me -H "Authorization: Bearer $TOKEN"

# Products
curl "$API/products?category=women&type=dresses&sort=price-asc"
curl "$API/products?q=leather&size=M"
curl $API/products/burgundy-wool-coat

# Cart (use a real product id from the list above)
curl -X POST $API/cart -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"productId":"<id>","size":"M","color":"Black","quantity":1}'
curl $API/cart -H "Authorization: Bearer $TOKEN"

# Order
curl -X POST $API/orders -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"shippingAddress":{"fullName":"Ada Lovelace","line1":"12 Analytical Row","city":"London","postalCode":"EC1A 1BB","country":"United Kingdom","phone":"+44 20 7946 0000"}}'
curl $API/orders -H "Authorization: Bearer $TOKEN"

# Error responses
curl $API/cart                                   # 401 — no token
curl -X POST $API/products -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{}'   # 403 — not admin
curl -X POST $API/auth/register -H "Content-Type: application/json" -d '{"email":"bad"}'                    # 400 — field errors
```

Admin requests: sign in at `POST /api/auth/admin/login` with `ADMIN_USERNAME` (or `ADMIN_EMAIL`) and `ADMIN_PASSWORD` from your `.env`, and use that token.

## Security notes

- Passwords hashed with bcrypt (cost 12) and never returned (`select: false` + JSON transform).
- JWTs carry only the user id; `protect` re-loads the user on every request, so deleted accounts lose access immediately.
- Two roles: `user` (default) and `admin`. Roles can't be set through registration or profile updates — the only admin is created by `npm run seed:admin` from backend environment variables. Old `customer` roles are migrated to `user` on startup.
- Password-reset tokens are stored only as SHA-256 hashes, expire after 30 minutes and work once.
- Changing or resetting a password invalidates every token issued before it.
- All input is validated with express-validator; `$`-prefixed keys are stripped from bodies and query strings are never parsed into objects (NoSQL-injection protection).
- CORS limited to `CLIENT_URL`; 100 kb body limit; basic security headers; sign-in rate limiting (20 per 15 min per IP).
- Unexpected errors return a generic message (no stack traces).
- The frontend keeps the JWT in `localStorage` with "Remember me" (30 days) and in `sessionStorage` otherwise (1 day). Moving it to an httpOnly cookie is a recommended hardening step before launch.

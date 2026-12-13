# MStore — Store Inventory & Orders

**Milestone 4 · Option C.** A full-stack MERN-style system for a small multi-product store: an editorial storefront where approved staff browse and order, and an admin suite for products, stock, orders and team access.

| | |
|---|---|
| **Frontend** | Next.js 16 (App Router) · Tailwind CSS v4 · Framer Motion · Recharts |
| **Backend** | Node.js · Express 5 · Mongoose 9 · Zod validation |
| **Database** | MongoDB Atlas |
| **Auth** | bcrypt password hashing · JWT access + refresh tokens · role-based access |
| **Hosting** | Frontend on **Vercel** · API on **Render** (`render.yaml` blueprint) · DB on **MongoDB Atlas** |

**Live links**

- Frontend (Vercel): `https://<your-project>.vercel.app` ← fill in after deploying
- API (Render): https://mstore-api.onrender.com/api · health check: https://mstore-api.onrender.com/api/health
- GitHub: https://github.com/SanjibDeyFrontendWeb/MStore
- Postman: [`postman/MStore.postman_collection.json`](postman/MStore.postman_collection.json)

**Test credentials** (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Super admin | `super@mstore.dev` | `Super@123` |
| Admin | `admin@mstore.dev` | `Admin@123` |
| Staff (user) | `staff@mstore.dev` | `Staff@123` |
| Staff (user, 2nd account) | `rahul@mstore.dev` | `Staff@123` |
| Pending staff (can't log in until approved) | `neha@mstore.dev` · `vikram@mstore.dev` | `Staff@123` |
| Blocked staff (login refused with 403) | `karan@mstore.dev` | `Staff@123` |

**Shopper (customer) accounts**: sign in at `/signin`, not the staff `/login`. Created by `npm run seed`, or added to an existing DB with `npm run seed:customers`.

| Customer | Email | Password |
|---|---|---|
| Aarav Shah (Mumbai) | `customer@mstore.dev` | `Customer@123` |
| Meera Nair (Bengaluru) | `meera.nair@example.com` | `Customer@123` |
| Rohan Gupta (New Delhi) | `rohan.gupta@example.com` | `Customer@123` |

Demo card for checkout (no money moves): `4111 1111 1111 1111`, any future expiry, any CVV. `4000 0000 0000 0002` is always declined.

---

## Features

### Storefront (everyone)
- **Home** — full-screen hero slideshow (auto-play, progress bars, Ken Burns zoom), shop-by-category carousel, tabbed product carousels (new / featured / on sale / ready to ship), deal of the week with a live countdown, editorial section, animated stats, reviews carousel, lookbook.
- **Header** — rotating announcement bar, Shop mega-menu (categories with counts + featured products), New In, Sale, About, Help menu, search overlay, account menu, mobile menu.
- **Footer** — service promises, newsletter sign-up (saved through the API), Shop / Company / Help / Legal menus, Admin menu for admins only.
- **Product page** — image slider with swipe, arrows, dots, thumbnails, hover zoom and a full-screen lightbox (arrow keys + Esc); every product has 2–4 images. Live stock meter, savings badge, delivery estimate, Buy now, accordions (details, specifications, shipping), related-products carousel, recently viewed, sticky add-to-cart bar, "Edit" shortcut for admins.
- **Content pages** — About, Contact (form saved through the API), FAQ (search + topics), Privacy Policy, Terms & Conditions, Shipping Policy, Returns & Refunds (sticky contents list with scroll-spy).

### Shoppers (customer accounts)
- Shoppers live in a separate **`customers`** collection, apart from staff `users`. Tokens carry `kind: customer`: a customer token gets 403 on every staff/admin route, and a staff token gets 403 on shopper routes.
- **Sign up / sign in** at `/signup` and `/signin`, with a +91 mobile that must have exactly 10 digits. Accounts are active immediately.
- **Checkout** (`/checkout`): contact details, a shipping address, and a billing address (same as shipping, or different).
  - Typing an **Indian PIN code fills the state** (and the city via India Post). The server rejects a state that does not match the PIN.
  - Payment is **Cash on Delivery** or a **demo card**: the card is Luhn- and expiry-checked, the CVV is never sent, and only the brand and last 4 digits are stored.
  - Delivery is free over ₹2,999, ₹99 otherwise.
- **Thank-you page** with a **PDF invoice download**, payment and estimated delivery.
- **My account dashboard** (`/account`) shows stats, a live order tracker (placed → packed → shipped → delivered), and the orders list with search, filters and an **invoice download on every order**.
  - Order detail page: Buy again, and cancel while pending (a card payment is marked refunded).
  - Profile and password change.

### Staff (user)
- Register → account is **pending** until the super admin approves it; pending/blocked users get a clear 403 message at login.
- Browse products: search, category filter, price range, in-stock/featured toggles, sort, pagination.
- Cart → **create an order with several products and quantities**; stock decreases automatically.
- Order history with totals and status timeline; cancel an order while it's still pending (stock is returned).
- Profile: edit name/phone, change password (revokes other sessions).

### Admin
- **Dashboard** — stat cards computed with MongoDB aggregations: today's revenue, total revenue, orders, inventory value, low/out-of-stock counts, pending approvals; 14-day revenue chart, orders by status, top sellers, value by category.
- **Products** — create / edit / delete (name, SKU, category, price, compare-at price, stock, low-stock threshold, images, tags, status, featured).
- **Inventory** — low-stock dashboard (products at or below their threshold highlighted, emptiest first), restock / adjust stock, full stock-movement audit log.
- **Categories** — create / edit / delete / hide (deletion refused with 409 while products still use it).
- **Orders** — online-store and staff orders with a **channel filter**, a **date filter** (presets + custom from/to), status filter, search, sort and a **daily revenue totals** chart. Mark processing / shipped / delivered / cancel: cancelling restores stock, and the payment status follows the order. Customer, addresses and payment are shown for each order, with a PDF invoice.
- **Customers** — shoppers with order count, lifetime spend and last order; detail view; block / reactivate.
- **Team & Access** — block / edit / delete staff accounts and create staff; only the **super admin** can approve accounts, and super admin accounts are read-only here (no edit, block, delete, email or password change).
- **Messages** — contact-form inbox (new / read / archived, search, reply by email, delete) and newsletter subscribers.

### Super admin
Everything an admin can do, plus creating admins and changing roles. Nobody can modify the super admin, and nobody can block or delete themselves.

---

## The hard part: stock math

`backend/src/controllers/order.controller.js → createOrder`

1. Duplicate lines are merged; every product is loaded from the DB. **Prices come from the DB, never from the client.**
2. Pre-check: if any line wants more than is in stock → `400` listing every short item.
3. Reserve stock **atomically** per product:
   ```js
   Product.updateOne({ _id, status: 'active', stock: { $gte: qty } }, { $inc: { stock: -qty } })
   ```
   The filter and the `$inc` run as one atomic operation on the document. If two staff race for the last unit, only one update matches; the other gets `modifiedCount === 0`.
4. If any reservation fails, the units already taken are **rolled back** and the API returns `409`.
5. Only then is the `Order` written, with a price snapshot per line. If that write fails, stock is rolled back too.
6. Every change is logged as a `StockMovement` (sale / return / restock / adjustment).

Cancelling uses `findOneAndUpdate({ _id, status: <current> }, …)`, so an order can only be cancelled (and restocked) **once**, even with two clicks at the same moment. Admin stock adjustments use the same `$gte` guard, so stock can never go below zero.

---

## Schema diagram

```mermaid
erDiagram
    USER ||--o{ ORDER : places
    USER ||--o{ PRODUCT : "createdBy"
    USER ||--o{ USER : "approvedBy"
    CATEGORY ||--o{ PRODUCT : contains
    ORDER ||--|{ ORDER_ITEM : "items[] (embedded)"
    ORDER_ITEM }o--|| PRODUCT : "ref product"
    PRODUCT ||--o{ STOCK_MOVEMENT : "history"
    ORDER ||--o{ STOCK_MOVEMENT : "caused"
    USER ||--o{ STOCK_MOVEMENT : "by"
    USER ||--o{ MESSAGE : "handledBy"

    USER {
      ObjectId _id
      string name
      string email "unique"
      string password "bcrypt hash, select:false"
      enum role "staff | admin | superadmin"
      enum status "pending | approved | blocked"
      ObjectId approvedBy "ref User"
      number tokenVersion "revokes refresh tokens"
      date createdAt
      date updatedAt
    }
    CATEGORY {
      ObjectId _id
      string name "unique"
      string slug "unique"
      string description
      string image
      bool isActive
    }
    PRODUCT {
      ObjectId _id
      string name
      string sku "unique"
      ObjectId category "ref Category"
      number price "min 0"
      number compareAtPrice
      int stock "min 0"
      int lowStockThreshold
      string[] images
      enum status "active | draft | archived"
      bool isFeatured
      ObjectId createdBy "ref User"
    }
    ORDER {
      ObjectId _id
      string orderNumber "unique"
      ObjectId user "ref User"
      number totalItems
      number subtotal
      number total
      enum status "pending | processing | completed | cancelled"
      array statusHistory
    }
    ORDER_ITEM {
      ObjectId product "ref Product"
      string name "snapshot"
      number price "snapshot"
      int quantity "min 1"
      number subtotal
    }
    MESSAGE {
      string name
      string email
      string subject
      string message "10-2000 chars"
      enum status "new | read | archived"
      ObjectId handledBy "ref User"
    }
    SUBSCRIBER {
      string email "unique"
      enum source "footer | home | other"
    }
    STOCK_MOVEMENT {
      ObjectId product "ref Product"
      enum type "initial | restock | adjustment | sale | return"
      int quantity "signed"
      int stockAfter
      ObjectId order "ref Order"
      ObjectId by "ref User"
    }
```

**Why this shape?** Order lines are embedded because they never exist without their order, but each keeps a `ref` to `Product` (for `populate`) **and** a snapshot of name/price, so editing or deleting a product never rewrites past orders. Stock history lives in its own collection because it grows without limit. All models have `timestamps: true`.

---

## API endpoints

Base URL: `/api` (live: `https://mstore-api.onrender.com/api`) · Errors always look like `{ "success": false, "message": "...", "details": [{ "field", "message" }] }`

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public · rate-limited | Creates a **pending** staff account (201) |
| POST | `/auth/login` | Public · rate-limited | Returns `accessToken` + `refreshToken` |
| POST | `/auth/refresh` | Public · rate-limited | Rotates the token pair |
| POST | `/auth/logout` | Logged in | Revokes refresh tokens |
| GET | `/auth/me` | Logged in | Current user |
| PATCH | `/auth/me` | Logged in | Update name / phone |
| PATCH | `/auth/change-password` | Logged in | Returns new tokens |
| GET | `/categories` | Public | Includes `productCount` |
| GET | `/categories/:idOrSlug` | Public | |
| POST | `/categories` | Admin | |
| PATCH | `/categories/:id` | Admin | |
| DELETE | `/categories/:id` | Admin | 409 if products use it |
| GET | `/products` | Public | `?page&limit&search&category&sort&minPrice&maxPrice&inStock&lowStock&onSale&featured&status` |
| GET | `/products/:idOrSlug` | Public | Includes related products |
| POST | `/products` | Admin | Logs opening stock |
| PATCH | `/products/:id` | Admin | Stock edits logged as adjustments |
| DELETE | `/products/:id` | Admin | |
| POST | `/products/:id/stock` | Admin | `{ type: restock \| adjustment, quantity, note }` |
| GET | `/products/:id/stock-movements` | Admin | Paginated audit trail |
| GET | `/stock-movements` | Admin | All movements, `?type=&page=&limit=` |
| POST | `/orders` | Approved user | Multi-product order, atomic stock reservation |
| GET | `/orders` | Approved user | Staff: own orders. Admin: all. `?page&limit&search&status&from&to&sort` + revenue `summary` |
| GET | `/orders/revenue/daily` | Admin | `?from&to` or `?days=14` — daily revenue totals |
| GET | `/orders/:id` | Owner or admin | 403 for other users' orders |
| PATCH | `/orders/:id/status` | Admin | Valid transitions only; cancel restores stock |
| PATCH | `/orders/:id/cancel` | Owner (pending) or admin | Restores stock |
| GET | `/orders/:id/invoice` | Owner or admin | PDF invoice (`?channel=online\|staff` filter on `GET /orders`) |
| GET | `/pincode/:pin` | Public | PIN → state (+ city/area from India Post when reachable) |
| POST | `/customer/register` | Public · rate-limited | Shopper sign-up, returns tokens (201) |
| POST | `/customer/login` | Public · rate-limited | |
| POST | `/customer/refresh` | Public · rate-limited | |
| POST | `/customer/logout` | Customer | |
| GET / PATCH | `/customer/me` | Customer | Profile |
| PATCH | `/customer/change-password` | Customer | |
| GET | `/customer/summary` | Customer | Dashboard stats, recent orders, last addresses |
| POST | `/customer/orders` | Customer | Checkout: items, shipping/billing address, `payment: { method: cod }` or `{ method: card, card }`; 402 on a declined demo card |
| GET | `/customer/orders` | Customer | Own orders, `?status=active\|completed\|cancelled&search&page&limit` |
| GET | `/customer/orders/:id` | Customer | 404 for other shoppers' orders |
| PATCH | `/customer/orders/:id/cancel` | Customer | Pending orders only |
| GET | `/customer/orders/:id/invoice` | Customer | PDF invoice |
| GET | `/customers` | Admin | Shoppers + orders / spent + `statusCounts` |
| GET | `/customers/:id` | Admin | Profile, stats, recent orders |
| PATCH | `/customers/:id/status` | Admin | `{ status: active \| blocked }` (blocking signs them out) |
| GET | `/users` | Admin | `?page&limit&search&role&status&sort` + `statusCounts` |
| POST | `/users` | Admin (staff) · Super admin (admin) | Super admin: approved at once · Admin: pending until the super admin approves |
| GET | `/users/:id` | Admin | Includes order stats |
| PATCH | `/users/:id` | Admin | Role changes: super admin only |
| PATCH | `/users/:id/status` | Admin | Block / pending · **approving (or un-blocking) is super admin only** |
| DELETE | `/users/:id` | Admin | 409 if the user has orders (block instead) |
| GET | `/dashboard/stats` | Admin | Stat cards via aggregation pipelines |
| GET | `/dashboard/low-stock` | Admin | Products at/below threshold |
| POST | `/contact` | Public · rate-limited | Contact form → saved message (201) |
| GET | `/contact` | Admin | `?status&search&page&limit` + `statusCounts` |
| PATCH | `/contact/:id` | Admin | `{ status: new \| read \| archived }` |
| DELETE | `/contact/:id` | Admin | |
| POST | `/newsletter` | Public · rate-limited | Subscribe (201; 200 if already subscribed) |
| GET | `/newsletter` | Admin | `?search&page&limit` |
| DELETE | `/newsletter/:id` | Admin | Unsubscribe |

**Status codes used:** 200, 201, 400 (validation / bad state), 401 (no/invalid/expired token), 402 (demo card declined), 403 (wrong role, pending/blocked, customer vs staff token), 404, 409 (conflicts: duplicate, race lost, in use), 413, 429 (rate limit), 500 (generic message in production).

### Live API: full URLs

Every endpoint above is served from **`https://mstore-api.onrender.com/api`**. Put that in front of any path in the table, e.g. `GET /products` → `https://mstore-api.onrender.com/api/products`.

**Public: open these in a browser**

| What | Full URL |
|---|---|
| Health check | https://mstore-api.onrender.com/api/health |
| All categories (with product counts) | https://mstore-api.onrender.com/api/categories |
| One category by slug | https://mstore-api.onrender.com/api/categories/electronics |
| Products (paginated) | https://mstore-api.onrender.com/api/products?page=1&limit=12 |
| Search + sort | https://mstore-api.onrender.com/api/products?search=head&sort=-price&page=1&limit=5 |
| Filter by category, price, stock | https://mstore-api.onrender.com/api/products?category=footwear&minPrice=1000&maxPrice=7000&inStock=true |
| Products on sale | https://mstore-api.onrender.com/api/products?onSale=true |
| Featured products | https://mstore-api.onrender.com/api/products?featured=true |
| PIN code → state / city | https://mstore-api.onrender.com/api/pincode/560038 |

**Protected calls: send `Authorization: Bearer <accessToken>`**

Get the token from `POST https://mstore-api.onrender.com/api/auth/login` (staff/admin) or `POST https://mstore-api.onrender.com/api/customer/login` (shopper).

| Who | Example full URL |
|---|---|
| Staff / admin | `GET https://mstore-api.onrender.com/api/auth/me` |
| Staff / admin | `GET https://mstore-api.onrender.com/api/orders?page=1&limit=10&status=all&sort=-createdAt` |
| Admin | `GET https://mstore-api.onrender.com/api/orders?from=2026-12-01&to=2026-12-31&channel=online` |
| Admin | `GET https://mstore-api.onrender.com/api/orders/revenue/daily?days=14` |
| Admin | `GET https://mstore-api.onrender.com/api/dashboard/stats` |
| Admin | `GET https://mstore-api.onrender.com/api/dashboard/low-stock?page=1&limit=20` |
| Admin | `GET https://mstore-api.onrender.com/api/products?status=all&lowStock=true` |
| Admin | `GET https://mstore-api.onrender.com/api/stock-movements?type=sale&page=1&limit=10` |
| Admin | `GET https://mstore-api.onrender.com/api/users?status=pending&page=1&limit=10` |
| Admin | `GET https://mstore-api.onrender.com/api/customers?status=all&page=1&limit=10` |
| Admin | `GET https://mstore-api.onrender.com/api/contact?status=all&page=1&limit=10` |
| Admin | `GET https://mstore-api.onrender.com/api/newsletter?page=1&limit=10` |
| Customer | `GET https://mstore-api.onrender.com/api/customer/summary` |
| Customer | `GET https://mstore-api.onrender.com/api/customer/orders?status=active&page=1&limit=10` |
| Customer | `POST https://mstore-api.onrender.com/api/customer/orders` (checkout) |
| Owner / admin | `GET https://mstore-api.onrender.com/api/orders/:id/invoice` · customer: `GET https://mstore-api.onrender.com/api/customer/orders/:id/invoice` (PDF) |

**Postman:** set the collection variable `baseUrl` to `https://mstore-api.onrender.com/api` and run the collection. It logs in, stores the tokens and ids, and calls every endpoint.


---

## Security checklist

- Passwords hashed with **bcrypt** (12 rounds) in a `pre('save')` hook; the field is `select: false` and stripped from every JSON response.
- **JWT** access token (15 min, payload: `sub`, `role`, `name`) + refresh token (7 days, payload: `sub`, `tv`). Bumping `tokenVersion` on logout / block / password change revokes all refresh tokens.
- `protect` middleware → **401**; `authorize('admin','superadmin')` → **403**. The user is re-loaded from the DB on every request, so blocking takes effect immediately.
- CORS **allow-list** from `CLIENT_URL` (never `*` with credentials). `helmet` headers. Rate limit: 30 requests / 15 min on auth routes, 1000 / 15 min globally.
- Request validation with **Zod** on every body/params; schema-level validation in Mongoose (`required`, `min`, `enum`, `match`).
- Central error handler: no stack traces reach the client.
- Secrets only in `.env` (git-ignored); `.env.example` files document every variable.
- Frontend: token in `localStorage`, attached as `Authorization: Bearer`, silent refresh on `TOKEN_EXPIRED`, protected pages redirect to `/login?next=…`, admin links rendered only for admins.

---

## Run locally

**Prerequisites:** Node 20+.

```bash
# 1) API
cd backend
cp .env.example .env          # put your Atlas URI + two long random JWT secrets in it
npm install
npm run seed                  # wipes & fills the DB with demo data
npm run seed:customers        # (optional) only adds the demo shopper accounts; deletes nothing
npm run dev                   # http://localhost:5000/api

# No Atlas yet? Run against a throwaway in-memory MongoDB (auto-seeded):
npm run dev:memory

# 2) Web
cd ../frontend
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm install
npm run dev                   # http://localhost:3000
```

Generate JWT secrets with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Deploy

Full step-by-step guide: **[DEPLOYMENT.md](DEPLOYMENT.md)**.

1. **MongoDB Atlas**: free cluster → Database Access: add a user → Network Access: allow `0.0.0.0/0` (Render IPs change) → Connect → Drivers → copy the URI and add `/mstore` as the database name.
2. **Render (API)**: New → **Blueprint** → pick the repo. `render.yaml` creates `mstore-api`. Set `MONGODB_URI`, and set `CLIENT_URL` to your Vercel URL once you have it. Check `https://<api>.onrender.com/api/health`.
3. **Vercel (frontend)**: Add New → Project → import the repo. Set **Root Directory = `frontend`** and add `NEXT_PUBLIC_API_URL = https://<api>.onrender.com/api`, then deploy.
4. Put the Vercel URL into the API's `CLIENT_URL` on Render (this allows CORS), and let Render redeploy.
5. Seed once from your machine with `MONGODB_URI` in `backend/.env`: `npm run seed` wipes the database and fills it, or `npm run seed:customers` only adds the demo shoppers.

> `NEXT_PUBLIC_*` variables are baked in at build time, so redeploy on Vercel after changing one. Free Render services sleep when idle, so the first request can take ~30–50 s. Open the API health URL a minute before a demo.

---

## Project structure

```
MStore/
├── backend/                   Express API (Node + Express + Mongoose)
│   └── src/
│       ├── config/            env + DB connection
│       ├── models/            User, Category, Product, Order, StockMovement, Message, Subscriber
│       ├── controllers/       auth, product, category, order, user, dashboard, inbox
│       ├── routes/            all routers, with middleware per route
│       ├── middleware/        auth (protect/authorize), validate, rateLimit, error
│       ├── validators/        Zod schemas
│       ├── utils/             ApiError, tokens, pagination/sort helpers
│       └── seed/              demo data
├── frontend/                  Next.js + Tailwind frontend
│   └── src/
│       ├── app/(store)/       home, shop, categories, product, cart, orders, profile,
│       │                      about, contact, faq, privacy-policy, terms, shipping-policy, returns
│       ├── app/(auth)/        login, register
│       ├── app/admin/         dashboard, products, inventory, categories, orders, users, messages
│       ├── components/        UI kit, motion helpers, store + admin components
│       ├── context/           AuthContext, CartContext
│       └── lib/               api client (token refresh), formatters, useFetch
├── postman/                   Postman collection (95 requests)
└── render.yaml                Render blueprint
```

## Presentation cheat sheet

- **Where is the password stored?** In `users.password` as a bcrypt hash (`$2b$12$…`). It is never returned by the API.
- **What's inside the JWT?** Access: `{ sub: userId, role, name, iat, exp }`. Paste one into jwt.io to show it.
- **What stops a user calling admin APIs from Postman?** The server checks the role on every admin route (`authorize`), and loads the user fresh from the DB. Hiding links in the UI is only cosmetic.
- **Two staff order the last unit at the same moment?** Both pass the pre-check, but the atomic `updateOne({ stock: { $gte: qty } })` matches for only one. The other gets 409, and any units it already reserved are rolled back.
- **Why 403 and not 401?** 401 means "we don't know who you are" (no/invalid token). 403 means "we know who you are, but you're not allowed".

Image credits: product photos from [Unsplash](https://unsplash.com) (free to use).

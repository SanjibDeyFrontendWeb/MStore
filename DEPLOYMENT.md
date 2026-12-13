# MStore: GitHub, Render & Vercel deployment guide

This guide covers four things, in order:
1. Push the project to a **public GitHub repo**, with 10+ meaningful commits.
2. Deploy the **API on Render**.
3. Deploy the **frontend on Vercel** and connect the two.
4. Create the **2nd branch and the merged PR**, then fill in the submission form.

Run every command from the project root (the `MStore` folder) in **PowerShell**, unless a step says otherwise.

---

## 0. What the brief asks you to submit (and where it is)

| Brief requirement | Where it is in this project |
|---|---|
| Live frontend URL | Vercel (step 4) |
| Live API URL | Render (step 3) |
| Public GitHub repo | step 2 |
| README: endpoint table, schema diagram, live links, test credentials | `README.md` (add the live links in step 5) |
| Postman collection covering every endpoint | `postman/MStore.postman_collection.json` (95 requests) |
| Minimum 10 meaningful commits | step 2.4 makes 14 |
| 2 branches + 1 merged PR | step 5 |
| Secrets only in `.env`, never committed | `.gitignore` blocks `.env` / `.env.*`; only `.env.example` files are committed |

### Technical checklist, mapped to the code (handy for Q&A)

| Requirement | Implementation |
|---|---|
| Correct REST methods and status codes | `backend/src/routes/index.js`, controllers (200/201/400/401/402/403/404/409/429) |
| routes / controllers / models / middleware folders | `backend/src/*` |
| Central error middleware, no stack traces | `backend/src/middleware/error.js` |
| Request validation with clear messages | Zod schemas in `backend/src/validators/schemas.js`, run by `middleware/validate.js` |
| Pagination + search + sort | `GET /products`, `/orders`, `/users`, `/customers` (`?page=&limit=&search=&sort=`) |
| 2+ related schemas with `ref` | Order → User / Customer / Product · Product → Category · StockMovement → Product / Order / User |
| `populate` | `order.controller.js` (`.populate('user')`, `.populate('customer')`) |
| Schema validation (required, min/max, enum) | `backend/src/models/*.js` (e.g. `ORDER_STATUS` enum, `min: 0` on stock) |
| Timestamps on all models | `{ timestamps: true }` in all 8 models |
| bcrypt | `pre('save')` hook in `models/User.js` and `models/Customer.js` (12 rounds) |
| JWT and auth middleware | `utils/tokens.js`, `middleware/auth.js` (`protect`, `protectCustomer`, `authorize`) |
| 403 for non-admins | `authorize('admin', 'superadmin')` on admin routes |
| CORS allow-list (not `*`) + auth rate limit | `app.js` (CORS from `CLIENT_URL`), `middleware/rateLimit.js` (auth: 30 req / 15 min) |
| Frontend: token stored, attached, redirects | `frontend/src/lib/api.js`, `context/AuthContext.js`, `components/RequireAuth.js` |
| Stretch goals | Refresh tokens (`/auth/refresh`, `/customer/refresh`), `?sort=`, aggregation stat cards (`dashboard.controller.js`) |
| Hard part: stock math | `placeOrder()` in `order.controller.js`: atomic `updateOne({ stock: { $gte: qty } }, { $inc: { stock: -qty } })` per line, plus rollback |

**What's inside a JWT** (decode one at jwt.io in the Q&A):
- Access token: `{ sub: <user id>, kind: "staff" | "customer", role, name, iat, exp }`.
- Refresh token: `{ sub, tv: <tokenVersion>, kind }`. Bumping `tokenVersion` revokes every refresh token for that account.

---

## 1. Before you start

Create or check these accounts. Sign in to Vercel and Render **with GitHub**, since that makes importing the repo one click.

- **Git for Windows**: check with `git --version`. If it's missing, install it from git-scm.com.
- **GitHub** account.
- **Render** account: render.com → *Get Started* → *GitHub*.
- **Vercel** account: vercel.com → *Sign Up* → *Continue with GitHub*.
- **MongoDB Atlas**: you already have the cluster and the data. Only check this setting:
  - **Network Access** → the IP list must contain `0.0.0.0/0` (Allow access from anywhere). Render's outgoing IPs change, so without it the API can't reach the database.

Set your Git name and email (one time only):

```powershell
git config --global user.name "Your Name"
```

```powershell
git config --global user.email "you@example.com"
```

---

## 2. Push the project to GitHub

### 2.1 Create the repo on GitHub

1. github.com → **+** (top right) → **New repository**.
2. Name: `mstore`. Visibility: **Public**, because the brief requires it.
3. Do **not** tick "Add a README", ".gitignore" or "license", because the project already has them.
4. Click **Create repository** and keep the page open. You need its URL, `https://github.com/<your-username>/mstore.git`.

### 2.2 Start the local repo

> **Already done:** the repo is initialised and the commits in 2.4 are already made. If so, skip to **2.5 Push**.

**If Git says "detected dubious ownership":** the D: drive doesn't record file owners, so Git asks you to trust the folder once. Run this from the project folder:

```powershell
git config --global --add safe.directory "$((Get-Location).Path -replace '\\','/')"
```


```powershell
git init -b main
```

### 2.3 Safety check: secrets must NOT be listed

```powershell
git status --short --untracked-files=all | Select-String "\.env"
```

The only lines you should see are `backend/.env.example` and `frontend/.env.example`. If `backend/.env` or `frontend/.env.local` shows up, **stop**: the `.gitignore` is not being applied. To double-check:

```powershell
git check-ignore -v backend/.env frontend/.env.local
```

Both files should be printed as ignored, by the `.gitignore` rule `.env` / `.env.*`.

### 2.4 Make 14 meaningful commits

Run each pair of commands one after the other. The quotes matter for folder names like `(store)`.

```powershell
git add .gitignore backend/package.json backend/package-lock.json backend/.env.example
git commit -m "chore: project setup, gitignore and backend env example"
```

```powershell
git add backend/src/app.js backend/src/server.js backend/src/config backend/src/middleware/error.js backend/src/middleware/rateLimit.js backend/src/utils/ApiError.js
git commit -m "feat(api): Express app with CORS allow-list, helmet, rate limiting and central error handler"
```

```powershell
git add backend/src/models
git commit -m "feat(api): Mongoose models with refs, enums, validation and timestamps"
```

```powershell
git add backend/src/middleware/auth.js backend/src/middleware/validate.js backend/src/utils/tokens.js backend/src/utils/uniqueness.js backend/src/validators backend/src/controllers/auth.controller.js backend/src/controllers/user.controller.js
git commit -m "feat(api): bcrypt + JWT auth, refresh tokens, roles and super-admin approval"
```

```powershell
git add backend/src/controllers/product.controller.js backend/src/controllers/category.controller.js backend/src/utils/query.js backend/src/utils/slugify.js
git commit -m "feat(api): products and categories CRUD with pagination, search, sort and stock movements"
```

```powershell
git add backend/src/controllers/order.controller.js backend/src/controllers/dashboard.controller.js backend/src/controllers/inbox.controller.js backend/src/routes
git commit -m "feat(api): orders with atomic stock reservation, daily revenue and aggregation dashboard"
```

```powershell
git add backend/src/controllers/customer.controller.js backend/src/utils/india.js backend/src/utils/invoice.js
git commit -m "feat(api): customer accounts, checkout (COD + demo card), PIN-to-state lookup and PDF invoices"
```

```powershell
git add backend/src/seed backend/src/dev-memory.js
git commit -m "chore(api): seed data and in-memory dev server"
```

```powershell
git add frontend/package.json frontend/package-lock.json frontend/next.config.mjs frontend/jsconfig.json frontend/eslint.config.mjs frontend/.gitignore frontend/.env.example frontend/README.md frontend/AGENTS.md frontend/src/lib frontend/src/context frontend/src/app/layout.js frontend/src/app/providers.js frontend/src/app/globals.css frontend/src/app/not-found.js frontend/src/app/favicon.ico frontend/src/components/ui.js frontend/src/components/motion.js frontend/src/components/RequireAuth.js
git commit -m "feat(web): Next.js setup, API client with token refresh, auth and cart context"
```

```powershell
git add "frontend/src/app/(store)" frontend/src/components/store
git commit -m "feat(web): storefront, product pages, cart, checkout and order confirmation"
```

```powershell
git add "frontend/src/app/(auth)"
git commit -m "feat(web): staff and customer sign-in / sign-up with API error messages"
```

```powershell
git add frontend/src/app/admin frontend/src/components/admin frontend/src/components/OrderDetail.js
git commit -m "feat(web): admin panel (dashboard, products, inventory, orders, customers, team)"
```

```powershell
git add frontend/src/app/account
git commit -m "feat(web): customer account dashboard with order tracking and invoice downloads"
```

```powershell
git add README.md DEPLOYMENT.md postman render.yaml
git commit -m "docs: README, deployment guide, Postman collection and Render blueprint"
```

Then check that nothing was left out:

```powershell
git status
```

It should say *nothing to commit, working tree clean*. If any file is still listed, add it with one more commit, `git add -A; git commit -m "chore: remaining files"`, after checking it's not a `.env` file.

```powershell
git log --oneline
```

You should see 14 commits.

### 2.5 Push

```powershell
git remote add origin https://github.com/<your-username>/mstore.git
```

```powershell
git push -u origin main
```

The first push opens a browser window to sign in to GitHub (Git Credential Manager). Approve it there, and never paste a password or token into a file. Refresh the GitHub page to see your code.

**Final check:** on GitHub, open the `backend` folder. You must see `.env.example` and **no `.env`**.

---

## 3. Deploy the API on Render

### Option A: Blueprint (uses `render.yaml`, recommended)

1. Render dashboard → **New +** → **Blueprint**.
2. Connect GitHub if asked, then pick the `mstore` repo.
3. Render reads `render.yaml` and shows the **mstore-api** service. It asks for the values marked `sync: false`:
   - `MONGODB_URI`: your Atlas connection string, the same one as in `backend/.env`. Copy it from that file; don't retype it.
   - `CLIENT_URL`: for now, enter `http://localhost:3000`. You replace it with the Vercel URL in step 4.
   - `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`: Render **generates** these automatically.
4. Click **Apply**. The first build takes about 3–5 minutes.

### Option B: Manual web service (if you prefer)

Render → **New +** → **Web Service** → pick the repo, then set:

| Setting | Value |
|---|---|
| Name | `mstore-api` |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm ci --omit=dev` |
| Start Command | `npm start` |
| Instance type | Free |
| Health Check Path (Advanced) | `/api/health` |

Environment variables:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | your Atlas URI |
| `JWT_ACCESS_SECRET` | a long random string (see below) |
| `JWT_REFRESH_SECRET` | a **different** long random string |
| `JWT_ACCESS_EXPIRES` | `15m` |
| `JWT_REFRESH_EXPIRES` | `7d` |
| `CLIENT_URL` | `http://localhost:3000` for now; the Vercel URL in step 4 |

Generate each secret with this command (run it twice, once per secret):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Check the API

When the service shows **Live**, open:

```
https://mstore-api.onrender.com/api/health
```

Use your actual service URL, shown at the top of the Render page. You should get `{"success":true,"status":"ok",...}`. Also try `https://<api>/api/products?limit=2`: you should see products from Atlas.

> **Data:** your Atlas database already holds the demo data and the 3 demo shoppers, so **do not** run `npm run seed` again unless you want to wipe everything and start fresh.

---

## 4. Deploy the frontend on Vercel

1. vercel.com → **Add New…** → **Project** → **Import** the `mstore` repo.
2. **Root Directory** → click **Edit** → choose `frontend`. This is the most common mistake: without it the build fails.
3. Framework Preset: **Next.js**, detected automatically. Leave the build and output settings as they are.
4. **Environment Variables** → add:
   - Key: `NEXT_PUBLIC_API_URL`
   - Value: `https://mstore-api.onrender.com/api` (your Render URL **with `/api`**, no trailing slash)
5. Click **Deploy**. It takes about 2–3 minutes. You get a URL like `https://mstore-xyz.vercel.app`.

### Connect the two (CORS)

1. Copy the production domain from Vercel: Project → **Domains**, e.g. `https://mstore-xyz.vercel.app`.
2. Render → `mstore-api` → **Environment** → edit `CLIENT_URL`. Set it to that exact URL, with `https://` and **without a trailing slash**.
   - To keep local development working too, use a comma-separated list: `https://mstore-xyz.vercel.app,http://localhost:3000`
3. **Save Changes**. Render redeploys automatically (about 1–2 minutes).

### Smoke test on the live site

- [ ] Home page loads products.
- [ ] `/login` → `admin@mstore.dev` / `Admin@123` → admin dashboard shows the stat cards.
- [ ] `/signin` → `customer@mstore.dev` / `Customer@123` → add 2 products → checkout (PIN `400050` fills Maharashtra) → Cash on Delivery → thank-you page → **Download invoice**.
- [ ] As admin: Orders → the new order shows as *Online* → mark Shipped. As the customer: the tracker shows Shipped.
- [ ] Postman: set the collection variable `baseUrl` to `https://<api>.onrender.com/api` and run the collection.

---

## 5. Second branch + merged PR (required: 2 branches, 1 merged PR)

You need to put the live links into the README anyway, so do it on a branch and merge it through a PR:

```powershell
git checkout -b docs/live-links
```

Edit `README.md`, under **Live links**:
- Replace the frontend placeholder with your Vercel URL.
- Replace the API placeholder with your Render URL.
- Replace the GitHub placeholder with your repo URL.

Save the file, then:

```powershell
git add README.md
git commit -m "docs: add live Vercel, Render and GitHub links"
```

```powershell
git push -u origin docs/live-links
```

On GitHub, a yellow banner appears: **Compare & pull request**.
1. Click it. Base: `main` ← compare: `docs/live-links`.
2. Title: `Add live deployment links`. Click **Create pull request**.
3. Click **Merge pull request** → **Confirm merge**. **Do not delete the branch**, so the repo still shows 2 branches.

Back on your machine:

```powershell
git checkout main
```

```powershell
git pull
```

Vercel and Render redeploy automatically on every push to `main`.

Want more history? Repeat the same flow for any later change: `git checkout -b fix/<name>` → commit → push → PR → merge.

---

## 6. Submission form (from the brief)

```
Name: <your name>
Batch: <your batch>
Option chosen: C — Store Inventory & Orders
Frontend URL: https://<your-project>.vercel.app
API URL: https://<your-api>.onrender.com/api
GitHub URL: https://github.com/<your-username>/mstore
Test credentials (user + admin):
  Super admin: super@mstore.dev / Super@123
  Admin:       admin@mstore.dev / Admin@123
  Staff user:  staff@mstore.dev / Staff@123   (staff login at /login)
  Customer:    customer@mstore.dev / Customer@123   (shopper login at /signin)
  Demo card:   4111 1111 1111 1111, any future expiry, any CVV
```

---

## 7. Presentation run-sheet (7 min)

1. **30 s**: "MStore, Option C: an inventory and orders system with an online storefront; Next.js on Vercel, Express on Render, MongoDB Atlas."
2. **1 min**: the schema diagram (README): Order → User / Customer / Product, Product → Category, StockMovement as the audit trail. Explain why stock movements make stock auditable.
3. **3 min**, as two people:
   - Staff registers → shows *pending* → super admin approves → staff logs in and places a multi-product order → stock drops.
   - Try ordering more than the stock → 400 rejected (the hard part).
   - Admin: low-stock dashboard, date filter + daily revenue, mark an order shipped.
4. **1.5 min**, Postman:
   - `Security proofs → No token → 401`
   - `Security proofs → Staff on admin route → 403`
   - `Customer store → Customer token on staff route → 403`
5. **1 min**, code:
   - `middleware/auth.js` (`protect` → `authorize`).
   - `placeOrder()` in `order.controller.js`: atomic `updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })` and the rollback when a later line fails.

**Before the demo:** open the API `/api/health` URL about a minute early. The free Render plan sleeps after 15 minutes idle, and the first request takes 30–50 s.

---

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| Browser console: *Origin … is not allowed by CORS* | `CLIENT_URL` on Render must match the Vercel URL exactly (`https://`, no trailing `/`). Save, then wait for the redeploy. |
| Site loads but every request fails or hangs ~40 s | Render is waking up; wait. If it never works, check that `NEXT_PUBLIC_API_URL` ends in `/api`. |
| Changed `NEXT_PUBLIC_API_URL` but nothing changed | It is baked in at build time: Vercel → Deployments → ⋯ → **Redeploy**. |
| Render log: `MongoServerSelectionError` / IP not allowed | Atlas → Network Access → add `0.0.0.0/0`. |
| Render log: `bad auth` | The `MONGODB_URI` user/password is wrong. A password with `@ : / ?` must be URL-encoded. |
| Vercel build: *No Next.js version detected* / missing `package.json` | Root Directory isn't `frontend`: Settings → General → Root Directory. |
| Logged out right after deploying | Expected, because new JWT secrets invalidate old tokens. Just sign in again. |
| `fatal: detected dubious ownership in repository` | See step 2.2: add the folder once with `git config --global --add safe.directory`. |
| `git push` rejected (*fetch first*) | The GitHub repo was created with a README. Run `git pull origin main --allow-unrelated-histories`, then push again. |

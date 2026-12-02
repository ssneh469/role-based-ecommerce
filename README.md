# Role-Based E-Commerce Platform

A full-stack e-commerce demo with a React and TypeScript storefront and a Node.js/Express REST API. It supports customer, sales, and admin roles, with MongoDB persistence, Cloudinary product images, and Razorpay **test-mode** checkout.

> **Demo project:** Do not use the seeded demo accounts or test credentials for production. Never commit `.env` files or publish API secrets.

## Contents

- [Technology](#technology)
- [Prerequisites](#prerequisites)
- [Run locally](#run-locally)
- [Environment variables and credentials](#environment-variables-and-credentials)
- [Seeded demo data](#seeded-demo-data)
- [Features and roles](#features-and-roles)
- [API overview](#api-overview)
- [Test checkout](#test-checkout)
- [Deploy](#deploy)
- [Git workflow](#git-workflow)
- [Screenshots and submission status](#screenshots-and-submission-status)
- [Feature completion summary](#feature-completion-summary)

## Technology

| Area | Stack |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router, Lucide icons |
| Backend | Node.js 20+, Express 4 |
| Database | MongoDB with Mongoose |
| Authentication | bcryptjs password hashing, JWT bearer tokens |
| Product images | Multer memory storage and Cloudinary upload streams |
| Checkout | Razorpay Node SDK and Checkout.js (test mode) |
| Hosting plan | Render for the API; Vercel for the static frontend |

## Prerequisites

- Node.js 20 or newer and npm.
- MongoDB locally or a MongoDB Atlas database.
- Cloudinary credentials to use product image uploads.
- Razorpay **test-mode** API keys to create checkout orders and test payments.

The catalog and most local API features can be explored without payment or image credentials. Those integrations need their corresponding credentials to be configured.

## Run locally

The backend and frontend run in separate terminals. Commands below use PowerShell; in Git Bash, use `cp .env.example .env` in place of `Copy-Item .env.example .env`.

### 1. Configure and start the backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Edit `backend/.env`. Set `DATABASE_URL` to a reachable MongoDB URL and replace `JWT_SECRET` with a long random value. Add Cloudinary and Razorpay **test** credentials if you will exercise uploads and checkout.

Seed the demo accounts and sample products, then run the API:

```powershell
npm run seed
npm run dev
```

The API defaults to `http://localhost:5000`. Check `http://localhost:5000/health` for `{"status":"ok"}`.

### 2. Configure and start the frontend

In a second terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`. `VITE_API_URL` should point to the backend origin, normally `http://localhost:5000`.

Create a production build with:

```powershell
cd frontend
npm run build
npm run preview
```

## Environment variables and credentials

The backend loads `backend/.env`; Vite loads `frontend/.env`. The example files contain variable names and safe local defaults/placeholders. **Put real credentials only in `.env` or the hosting provider's secret environment settings.** The root `.gitignore` and backend `.gitignore` exclude `.env` files and dependency/build output. Keep `.env.example` free of real API secrets.

### Backend (`backend/.env`)

| Variable | Required | Purpose |
|---|---:|---|
| `PORT` | No | API port; defaults to `5000`. Render supplies its own `PORT`. |
| `NODE_ENV` | No | Runtime mode, e.g. `development` or `production`. |
| `DATABASE_URL` | Yes | MongoDB connection string. `MONGO_URI` is accepted as an alias. |
| `JWT_SECRET` | Yes | Long, random signing secret. Keep private. |
| `JWT_EXPIRES_IN` | No | Token lifetime; defaults to `7d`. |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For uploads | Private Cloudinary API secret. |
| `RAZORPAY_KEY_ID` | For checkout | Razorpay **test-mode** Key ID (`rzp_test_...`). |
| `RAZORPAY_KEY_SECRET` | For checkout | Private Razorpay **test-mode** secret. |
| `CLIENT_URL` | Recommended | Allowed frontend origin for CORS; multiple comma-separated origins are supported. |
| `SEED_ADMIN_PASSWORD` | No | Optional seeded admin password; default `Admin123!`. |
| `SEED_SALES_PASSWORD` | No | Optional seeded sales password; default `Sales123!`. |
| `SEED_USER_PASSWORD` | No | Optional seeded customer password; default `User123!`. |

Example local values are in [`backend/.env.example`](backend/.env.example). Cloudinary and Razorpay secrets must never be added to frontend variables or committed to Git. If a secret was committed or shared outside a trusted environment, rotate it with its provider.

### Frontend (`frontend/.env`)

| Variable | Required | Purpose |
|---|---:|---|
| `VITE_API_URL` | Yes | Public backend origin, e.g. `http://localhost:5000`. This value is bundled into the browser app and must not contain secrets. |

Example: [`frontend/.env.example`](frontend/.env.example).

### Demo login credentials

After `npm run seed`, the default non-production accounts are:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin123!` |
| Sales Person | `sales@example.com` | `Sales123!` |
| User | `user@example.com` | `User123!` |

The login page has quick-fill buttons for these accounts. The seed script resets these accounts to the configured seed passwords each time it runs. Override the `SEED_*_PASSWORD` values before seeding if needed.

## Seeded demo data

`npm run seed` creates or updates the three demo accounts and adds these sample products if they do not already exist:

- Everyday Backpack — Accessories — ₹49.99
- Desk Lamp — Home — ₹34.50
- Wireless Headphones — Electronics — ₹89.00

Run the seed command from `backend/` and point `DATABASE_URL` at the database you want populated. The command is idempotent for these demo records.

## Features and roles

- **User:** browse/search/filter products; manage wishlist and cart; pay in test mode; see own orders.
- **Sales Person:** customer capabilities plus add products and manage only products they own; see orders containing their products.
- **Admin:** manage any product; list users and orders; change user roles; view total revenue and order count.
- **Authentication:** registration always creates a `user`; JWT is kept in browser `sessionStorage`; backend middleware checks role permissions and returns `401` or `403` as appropriate.
- **Product images:** multipart field `image`, max 5 MB; Multer holds the upload in memory and the backend streams it to Cloudinary. Only Cloudinary URL and public ID are stored with the product.
- **Search:** `keyword`, `category`, `minPrice`, and `maxPrice` query parameters on the public catalog endpoint.
- **Orders:** prices are stored in rupees; checkout totals are recomputed from current server-side product data and sent to Razorpay in paise.

## API overview

The backend README has the complete route table and request notes: [`backend/README.md`](backend/README.md).

| Method | Endpoint | Access / behavior |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/api/auth/register`, `/api/auth/login` | Public registration and login |
| `GET` | `/api/products?keyword=&category=&minPrice=&maxPrice=` | Public searchable catalog |
| `GET` | `/api/products/:id` | Public product detail |
| `POST`, `PUT`, `DELETE` | `/api/products` and `/api/products/:id` | Sales/admin; sales ownership enforced by backend |
| `GET`, `POST`, `DELETE` | `/api/wishlist`, `/api/wishlist/:productId` | Authenticated wishlist |
| `GET`, `POST`, `PATCH`, `DELETE` | `/api/cart` and `/api/cart/items...` | Authenticated cart |
| `POST` | `/api/payments/create-order` | Creates Razorpay order from current cart total |
| `POST` | `/api/payments/verify` | Checks HMAC signature and captured payment; then persists order and clears cart |
| `GET` | `/api/orders` | Own orders by role scope |
| `GET` | `/api/admin/users`, `/api/admin/orders`, `/api/admin/stats` | Admin only |
| `PATCH` | `/api/admin/users/:id/role` | Admin only; changes `user`, `sales`, or `admin` role |

Send authenticated requests with `Authorization: Bearer <JWT>`.

## Test checkout

1. Use only Razorpay **Test Mode** keys from the Razorpay Dashboard. Do not use Live Mode keys for this project demo.
2. Put the Key ID and Key Secret in `backend/.env` locally or in the Render backend environment. The frontend asks the backend to create an order and receives the public Key ID; it never receives the secret.
3. Sign in, add a product to the cart, and click **Secure checkout**. Razorpay Checkout opens in test mode.
4. Use a Razorpay test payment method from the official test instructions. A test payment is simulated; no real money should be moved.
5. After a successful checkout, confirm the API verifies the signature/payment, an order appears in the appropriate order view, and the cart is cleared. Also try a failure case and confirm no order is created.

Official references: [Razorpay API keys and modes](https://axisbank-docs.razorpay.com/smart-collect/api/index-tpv/) and [Razorpay test payment instructions](https://hdfcbank-collectnow-docs.razorpay.com/payments/server-integration/python/integration-steps/).

## Deploy

### Backend on Render

1. Create a Render **Web Service** connected to this repository.
2. Set **Root Directory** to `backend`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Add the backend environment variables listed above. Use MongoDB Atlas for `DATABASE_URL`; configure Cloudinary and Razorpay **test** keys; set `CLIENT_URL` to the exact deployed Vercel origin.
5. Deploy, then open `<render-backend-url>/health` and confirm the health response.
6. Run `npm run seed` once against the hosted database if the demo accounts/products are needed. Use Render Shell or another secure machine with the same `DATABASE_URL`; do not put credentials in a commit.

### Frontend on Vercel

1. Import the same repository as a Vercel project.
2. Set **Root Directory** to `frontend`.
3. Set the build command to `npm run build` and output directory to `dist` (Vite preset).
4. Add `VITE_API_URL` set to the Render backend origin, without a trailing slash.
5. Deploy and ensure the Render `CLIENT_URL` matches the Vercel origin. Redeploy the backend if its CORS variable changes.

### Production flow checklist

- Confirm frontend and backend live URLs load and backend `/health` returns `200`.
- Confirm CORS allows the Vercel domain and frontend API requests reach Render.
- Sign in with a seeded role, browse a product, add it to cart, and use a Razorpay test method.
- Confirm successful test payment creates an order and clears the cart; confirm failure does not create an order.
- Verify role-specific order visibility and admin statistics.
- Keep Razorpay in Test Mode until you intentionally prepare a separate production launch and have the correct live credentials and operational safeguards.

## Git workflow

Use a feature branch for each meaningful piece of work, commit changes as they are made, then open a Pull Request into `main` and merge it after review. For a class submission that requires 8–10 descriptive commits, make real commits across setup, data models, auth/RBAC, product management, shopping flows, checkout, dashboards, deployment, and documentation; do not create empty or misleading commits.

Example:

```bash
git switch -c docs/submission-readme
git add README.md
git commit -m "docs: document setup and deployment"
git push -u origin docs/submission-readme
```

Open a Pull Request from that branch to `main` on GitHub and merge it there.

## Screenshots and submission status

Add 2–3 genuine screenshots before final submission, for example:

1. Storefront catalog with search/filter controls and product cards.
2. Cart with order summary and Razorpay test checkout button.
3. Admin dashboard with sales metrics and role controls.

Save them under `docs/screenshots/` and embed them here with Markdown, for example `![Storefront](docs/screenshots/storefront.png)`. Do not use screenshots containing API secrets or personal credentials.

**Live URLs:** pending deployment. Add the Vercel frontend URL and Render backend URL here after deployment.

## Feature completion summary

### Implemented

- MongoDB/Mongoose entities for users, products, wishlist, cart, checkout snapshots, and orders.
- JWT authentication, password hashing, and backend role/ownership checks.
- Searchable catalog, Cloudinary image streaming, wishlist/cart, admin role controls, order views, and sales statistics.
- Razorpay test-order creation, server-side amount calculation, timing-safe signature verification, captured-payment checking, and paid-order persistence.
- Responsive React/TypeScript storefront and role-aware dashboards.

### Verified locally

- Frontend production build completed successfully.
- Local backend health, seeded role logins, product listing, CORS, role denial, wishlist/cart routes, and order routes passed smoke checks.
- Cloudinary ping and a temporary image upload through the product API succeeded; the temporary product was removed.
- Razorpay test-order creation succeeded, and an invalid payment signature was rejected.

### Still to verify before final submission

- Complete a successful Razorpay Checkout test payment and confirm the resulting order/cart state. No payment was submitted during local smoke checks.
- Deploy Render and Vercel and repeat the successful test checkout against the deployed application.
- Add the 2–3 screenshots, live URLs, and merge a feature branch through a Pull Request.

### Assumptions and limitations

- New registrations always receive the `user` role; an admin promotes accounts to `sales` or `admin`.
- Payments are INR and must use Razorpay test credentials for the demo. Shipping, tax, inventory reservation, refunds, and address management are not implemented.
- Orders are persisted after a captured payment is verified. The supported order status is `paid`; an admin status-update flow is not implemented.
- JWTs and the current user profile are stored in `sessionStorage`, so signing out or closing the tab ends the browser session.
- Demo account passwords are public test credentials and must never be reused in production.

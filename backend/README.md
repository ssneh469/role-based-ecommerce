# Role Based E-Commerce API

Node.js and Express REST API using MongoDB/Mongoose, JWT authentication, Cloudinary image uploads, and Razorpay checkout.

## Setup

1. Install Node.js 20 or newer and MongoDB (local or hosted).
2. Copy `.env.example` to `.env` and set `DATABASE_URL` (or `MONGO_URI`), `JWT_SECRET`, Cloudinary credentials, Razorpay test credentials, and `CLIENT_URL`.
3. Run `npm install`.
4. Run `npm run seed` for demo accounts and products, or `npm run dev` to start the API.

Seed accounts are `admin@example.com`, `sales@example.com`, and `user@example.com`. Their default passwords are `Admin123!`, `Sales123!`, and `User123!`; set `SEED_ADMIN_PASSWORD`, `SEED_SALES_PASSWORD`, and `SEED_USER_PASSWORD` before seeding to override them. Seed re-applies these passwords each time it runs.

For Render, create a Node web service with root directory `backend`, build command `npm install`, start command `npm start`, and set the variables in `.env.example` in the service environment. Run `npm run seed` once against the same database when demo data is wanted.

## API

All routes return JSON. Send JWTs as `Authorization: Bearer <token>`. Product image uploads use multipart form field `image` (max 5 MB, memory only).

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Register user (role is always `user`) |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Authenticated | Current account |
| GET | `/api/products?keyword=&category=&minPrice=&maxPrice=` | Public | Search/filter products |
| GET | `/api/products/:id` | Public | Product detail |
| POST | `/api/products` | Sales, admin | Create product; optional multipart `image` |
| PUT/DELETE | `/api/products/:id` | Sales owner, admin | Edit/delete product |
| GET/POST/DELETE | `/api/wishlist`, `/api/wishlist/:productId` | Authenticated | Read, add, remove wishlist item |
| GET/DELETE | `/api/cart` | Authenticated | Read/clear cart |
| POST | `/api/cart/items` | Authenticated | Add quantity to product in cart |
| PATCH/DELETE | `/api/cart/items/:productId` | Authenticated | Set quantity/remove item |
| POST | `/api/payments/create-order` | Authenticated | Create Razorpay order from current cart total |
| POST | `/api/payments/verify` | Authenticated | Verify captured payment, save order, clear cart |
| GET | `/api/orders` | Authenticated | Own orders; sales sees orders containing their items; admin sees all |
| GET | `/api/orders/admin/stats` | Admin | Revenue and order count |
| GET | `/api/admin/users` | Admin | List users |
| PATCH | `/api/admin/users/:id/role` | Admin | Update role |
| GET | `/api/admin/orders` | Admin | List all orders |
| GET | `/api/admin/stats` | Admin | Revenue and order count |

Prices are stored in major currency units (INR rupees); Razorpay amounts are computed in paise. Payment verification checks the HMAC using a timing safe comparison, then confirms the payment is captured and matches the Razorpay order amount before persisting an order. Never expose the Razorpay secret or JWT secret to the client.

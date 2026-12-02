# Market frontend

React + TypeScript storefront for the Role Based E-Commerce API.

## Run locally

1. Run the backend and seed demo accounts (`cd ../backend`, `npm install`, configure `.env`, then `npm run seed` and `npm run dev`).
2. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` to the backend origin (default `http://localhost:5000`).
3. Run `npm install` and `npm run dev` in `frontend/`.

Use `npm run build` for the production build and `npm run preview` to preview it locally. On Render, deploy as a Static Site with root directory `frontend`, build command `npm install && npm run build`, publish directory `dist`, and `VITE_API_URL` set to the deployed backend URL. Configure the backend `CLIENT_URL` to the frontend origin.

The sign-in page includes quick fill for the seeded non-production accounts: `admin@example.com` / `Admin123!`, `sales@example.com` / `Sales123!`, and `user@example.com` / `User123!`. Seed accounts with `npm run seed` from the backend. Never use these demo credentials in production.

The UI uses backend JWT role checks as the security authority. Tokens and the current profile are kept in `sessionStorage`; protected pages provide a friendly access-denied view and the API client presents backend 401/403 messages.

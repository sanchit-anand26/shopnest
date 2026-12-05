# ShopNest 🛍️

A responsive e-commerce front end built with **React 19, Vite, Tailwind CSS 4, React Router and the Context API**. All data lives in the browser (localStorage), so it runs with no backend.

## Features

**Shopping**
- Home with hero, category cards, trending, best sellers and new arrivals
- Shop page: search with suggestions and recent searches, category / price / rating / brand / in-stock filters, sorting, grid and list view, pagination, removable filter chips
- Product page: image zoom, badges, stock status, quantity selector, reviews and ratings, related and recently viewed products
- Quick view, product compare (up to 3), wishlist with "move to cart"
- Shopping assistant chat: finds products by budget or category, tracks orders, explains coupons, delivery and returns (rule-based, works offline)
- Dark mode, mobile menu drawer, back-to-top button, per-page browser tab titles, lazy-loaded pages for a lighter first load

**Cart and checkout**
- Cart with stock-aware quantities, free-shipping progress bar, coupons and save for later
- Four-step checkout: address book, PIN-code based delivery options (standard / express), Cash on Delivery rules, payment, review
- PIN code check on every product page; courier and tracking ID with shipment history on orders
- Razorpay online payments when the API server has keys (see `server/README.md`)
- Orders with status timeline, cancellation, return requests (7 days) and invoice download

**Accounts**
- Signup / login with password strength meter, forgot-password flow (emailed reset link with the server), protected routes
- Profile editing and saved addresses

**Admin dashboard** (`admin@shopnest.com` / `admin123`)
- Overview with 7-day sales chart and best sellers
- Add, edit and delete products with stock
- Order status updates (stock stays in sync), return approvals, CSV export
- Customers list and coupon management (create, disable, expiry)

## Run locally
```bash
npm install
npm run dev
```

## Backend (optional)
A zero-dependency API lives in [`server/`](server/README.md) (auth, products, orders, returns, coupons).

- Default: the storefront runs fully in the browser with localStorage.
- With the API: start it (`cd server && npm start`), then set `VITE_API_URL=http://localhost:4000` in a `.env` file (see `.env.example`) and restart `npm run dev`. Login, products, orders, returns, coupons and customers then come from the server, which also enforces stock, prices and admin access.
- Still browser-only in both modes: wishlist, cart, reviews, addresses, compare. Order and password-reset emails are sent by the server when an email provider is configured.

## Deploy
See [DEPLOY.md](DEPLOY.md): Vercel for the frontend, Render for the API (`vercel.json`, `render.yaml` and a GitHub Actions workflow are included).

## Tests
```bash
npm test
```
Unit tests (Vitest) cover pricing, coupons, stock, search, analytics, CSV, returns, invoices and delivery helpers.

## Project structure
```
src/
  components/   reusable UI (ProductCard, Navbar, MobileMenu, ...)
  context/      state providers (Auth, Product, Cart, Order, Coupon, ...)
  hooks/        useLocalStorage, useDebounce, ...
  pages/        route screens (Home, Shop, Cart, Checkout, Admin, ...)
  utils/        pure helpers, easy to unit test
  tests/        Vitest specs
```

> Auth, orders and the forgot-password code are demo-only and stored in the browser. Replace the contexts with a real API (and server-side auth) before using this with real customers.

# ShopNest API

A small, **zero-dependency** Node.js (18+) server: no `npm install` needed.

```bash
cd server
cp .env.example .env     # optional in development
npm start                # http://localhost:4000
npm test                 # node:test, 59 tests
```

Dev admin: `admin@shopnest.com` / `admin123` (override with `ADMIN_PASSWORD`).
Data is stored in `server/data/db.json` (git-ignored), seeded from `server/seed/`.

## Endpoints
| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/signup`, `/api/auth/login` | public, rate limited |
| POST | `/api/auth/forgot`, `/api/auth/reset` | public, rate limited (emailed single-use link) |
| GET | `/api/auth/me` | logged in |
| GET | `/api/products`, `/api/products/:id` (`?category=`, `?q=`) | public |
| POST / PUT / DELETE | `/api/products`, `/api/products/:id` | admin |
| GET | `/api/coupons` | public |
| POST | `/api/orders` | logged in |
| GET | `/api/orders`, `/api/orders/:id` | owner (admin sees all) |
| POST | `/api/orders/:id/cancel` | owner (refunds paid orders) |
| POST | `/api/orders/:id/return`, PATCH `/api/orders/:id/return` | owner / admin |
| PATCH | `/api/orders/:id/shipment` | admin (courier + tracking ID) |
| GET | `/api/payments/config` | public |
| POST | `/api/orders/:id/pay`, `/api/orders/:id/pay/verify` | owner |
| POST | `/api/payments/razorpay/webhook` | Razorpay (signed) |
| GET | `/api/users`, `/api/coupons/all`, POST/PATCH/DELETE `/api/coupons` | admin |
| PATCH | `/api/orders/:id/status` | admin |

Send `Authorization: Bearer <token>`.

## Security notes
- Passwords: scrypt with a random salt per user. Tokens: HS256 JWT (7 days), algorithm pinned.
- Order prices, coupons, shipping and totals are always recomputed on the server; stock is checked and decremented atomically.
- Rate limits on signup, login and order placement; 1 MB body limit; CORS allow-list; security headers; generic 500 errors.
- In production (`NODE_ENV=production`) `JWT_SECRET` (32+ characters) and `ADMIN_PASSWORD` (8+) are required, and the server refuses to start without them.
- In production the server sends `Strict-Transport-Security`, logs one line per request (method, path, status, time: no query string or headers; disable with `ACCESS_LOG=false`) and exits on uncaught errors so the host restarts it cleanly.
- Behind a proxy (Render, Railway, Nginx) set `TRUST_PROXY=true` so rate limits use the real client IP.
- Delivery rules (enforced on the server): PIN code must be serviceable, express is unavailable in remote zones, Cash on Delivery is limited to remote-free zones and orders up to ₹10,000. Zones come from PIN prefixes in `src/lib/pincode.js`: demo data, replace with your courier's serviceability API.
- Not included yet: SMS, a database server. The JSON file store suits a demo or a single instance, not heavy traffic.

## Online payments (Razorpay)
Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` (use **test** keys first). Without keys, UPI and Card stay demo-only.

Flow: the order is saved as `Pending` (stock reserved) -> the browser opens Razorpay checkout -> the server verifies the HMAC signature before marking it `Paid`. The webhook (`/api/payments/razorpay/webhook`, event `payment.captured`) covers customers who close the tab after paying. Unpaid orders are cancelled and restocked after 30 minutes (`PAYMENT_EXPIRY_MINUTES`). Cancelling or approving a return on a paid order starts a full refund; if Razorpay rejects it, the order shows "Refund failed" so you can refund manually from the dashboard.

In the Razorpay dashboard, add a webhook pointing at your deployed `/api/payments/razorpay/webhook` and paste the same secret into `RAZORPAY_WEBHOOK_SECRET`.
Tests use a fake Razorpay (no network); real calls have not been exercised.

## Email
Customers get emails for: order placed (online orders after payment), shipped, out for delivery, delivered, cancelled, tracking added, refund started and return decisions. Password reset sends a single-use link that expires in 30 minutes; only its hash is stored, and resetting logs out older sessions.

Set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` and `EMAIL_FROM`. Without them emails are printed to the server console (dev) and nothing is sent. A failing email provider never fails a customer's request. Resend's test sender (`onboarding@resend.dev`) only delivers to your own account email: verify a domain before going live. Tests use a fake provider; real sending has not been exercised.

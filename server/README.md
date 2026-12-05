# ShopNest API

A small, **zero-dependency** Node.js (18+) server: no `npm install` needed.

```bash
cd server
cp .env.example .env     # optional in development
npm start                # http://localhost:4000
npm test                 # node:test, 24 tests
```

Dev admin: `admin@shopnest.com` / `admin123` (override with `ADMIN_PASSWORD`).
Data is stored in `server/data/db.json` (git-ignored), seeded from `server/seed/`.

## Endpoints
| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/signup`, `/api/auth/login` | public, rate limited |
| GET | `/api/auth/me` | logged in |
| GET | `/api/products`, `/api/products/:id` (`?category=`, `?q=`) | public |
| POST / PUT / DELETE | `/api/products`, `/api/products/:id` | admin |
| GET | `/api/coupons` | public |
| POST | `/api/orders` | logged in |
| GET | `/api/orders`, `/api/orders/:id` | owner (admin sees all) |
| POST | `/api/orders/:id/cancel` | owner |
| PATCH | `/api/orders/:id/status` | admin |

Send `Authorization: Bearer <token>`.

## Security notes
- Passwords: scrypt with a random salt per user. Tokens: HS256 JWT (7 days), algorithm pinned.
- Order prices, coupons, shipping and totals are always recomputed on the server; stock is checked and decremented atomically.
- Rate limits on signup, login and order placement; 1 MB body limit; CORS allow-list; security headers; generic 500 errors.
- In production (`NODE_ENV=production`) `JWT_SECRET` and `ADMIN_PASSWORD` are required, and the server refuses to start without them.
- Behind a proxy (Render, Railway, Nginx) set `TRUST_PROXY=true` so rate limits use the real client IP.
- Not included yet: real payments (Razorpay), password reset emails, a database server. The JSON file store suits a demo or a single instance, not heavy traffic.

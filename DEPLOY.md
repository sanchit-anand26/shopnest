# Deploying ShopNest

Frontend on **Vercel**, API on **Render**. Do the API first, because the frontend needs its URL.

## 1. API on Render
1. Push the repo to GitHub (already done).
2. Render dashboard: **New > Blueprint**, pick this repo. It reads `render.yaml`.
3. Fill in the prompted variables:
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`: your real admin login (8+ characters, not `admin123`).
   - `CORS_ORIGINS`: your Vercel URL, e.g. `https://shopnest.vercel.app` (you can set it after step 2, then redeploy).
   - `RAZORPAY_*`: leave empty until you are ready for payments.
   - `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM`, `FRONTEND_URL`: for order and password-reset emails (optional).
   - `JWT_SECRET` is generated for you.
4. Open `https://<your-api>.onrender.com/api/health`. You should see `{"ok":true}`.

**Data persistence:** users, orders and products live in one JSON file. The blueprint attaches a 1 GB disk at `/var/data` (needs a paid instance). On the free plan there is no disk, so everything resets on each restart: fine for a demo, not for real customers. For real traffic move to a managed database (Postgres) first.

## 2. Frontend on Vercel
1. **Add New > Project**, import the repo. Framework preset: Vite (build `npm run build`, output `dist`).
2. Environment variable: `VITE_API_URL=https://<your-api>.onrender.com` (no trailing slash).
3. Deploy. `vercel.json` makes page refreshes on `/shop`, `/orders` etc. work.
4. Copy the Vercel URL into Render's `CORS_ORIGINS` and redeploy the API.

`VITE_API_URL` is baked in at build time: after changing it, redeploy the frontend.

## 3. Payments (when ready)
1. Razorpay dashboard in **Test mode**: copy the Key Id and Key Secret into Render (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
2. Settings > Webhooks > add `https://<your-api>.onrender.com/api/payments/razorpay/webhook`, event `payment.captured`, and choose a secret. Put the same secret in `RAZORPAY_WEBHOOK_SECRET`.
3. Place a test order with UPI/Card, then check the order shows **Paid** in My orders.
4. Cancel a paid test order and confirm a refund appears in the Razorpay dashboard.
5. Only then switch to live keys. Never commit keys; they belong in Render's environment settings.

## 4. After deploying: quick checklist
- [ ] Sign up a new customer, add to cart, place a Cash on Delivery order
- [ ] Log in as admin, change the order status, add a tracking ID
- [ ] Customer sees the tracking history
- [ ] Default `admin@shopnest.com / admin123` does **not** work on the live site
- [ ] Browser console shows no CORS errors
- [ ] "Forgot password" delivers an email and the link lets you set a new password

## Continuous integration
`.github/workflows/ci.yml` runs the API tests, web tests and a production build on every push and pull request.

## Known limits
- Render's free plan sleeps after inactivity, so the first request can take about a minute.
- Wishlist, cart, reviews and addresses are stored in each browser, not on the server.
- Emails need a Resend account and a verified sending domain; there is no SMS yet.

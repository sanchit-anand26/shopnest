import { HttpError, created } from "../lib/http.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { signToken, verifyToken } from "../lib/jwt.js";
import { rateLimit } from "../lib/rateLimit.js";
import { checkPassword, isEmail } from "../lib/validate.js";

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

// Guard: requires a valid Bearer token and loads the user (role comes from the DB, not the token).
export function requireAuth(ctx) {
  const header = ctx.req.headers.authorization || "";
  const payload = header.startsWith("Bearer ") ? verifyToken(header.slice(7), ctx.config.jwtSecret) : null;
  const user = payload && ctx.db.data.users.find((u) => u.id === payload.sub);
  if (!user) throw new HttpError(401, "Please log in.");
  ctx.user = user;
}

export function requireAdmin(ctx) {
  requireAuth(ctx);
  if (ctx.user.role !== "admin") throw new HttpError(403, "Admins only.");
}

// Verified against a throwaway hash when the email is unknown, so timing doesn't reveal which emails exist.
let dummyHash;

export function authRoutes(router) {
  const signupLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, name: "signup" });
  const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, name: "login" });

  const session = (ctx, user) => ({
    token: signToken({ sub: user.id, role: user.role }, ctx.config.jwtSecret, ctx.config.tokenTtlSeconds),
    user: publicUser(user),
  });

  router.post("/api/auth/signup", signupLimit, async (ctx) => {
    const { name, email, password } = ctx.body;
    if (typeof name !== "string" || name.trim().length < 2 || name.length > 80) throw new HttpError(400, "Enter your name.");
    if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
    const pwError = checkPassword(password);
    if (pwError) throw new HttpError(400, pwError);

    const key = email.trim().toLowerCase();
    if (ctx.db.data.users.some((u) => u.email === key)) throw new HttpError(409, "An account with this email already exists.");

    const passwordHash = await hashPassword(password);
    // Re-check after the await: another signup may have won the race.
    if (ctx.db.data.users.some((u) => u.email === key)) throw new HttpError(409, "An account with this email already exists.");
    const user = { id: ctx.db.nextId("users"), name: name.trim(), email: key, passwordHash, role: "user", createdAt: new Date().toISOString() };
    ctx.db.data.users.push(user);
    ctx.db.save();
    return created(session(ctx, user));
  });

  router.post("/api/auth/login", loginLimit, async (ctx) => {
    const { email, password } = ctx.body;
    if (typeof email !== "string" || typeof password !== "string" || password.length > 128) throw new HttpError(400, "Email and password are required.");
    const user = ctx.db.data.users.find((u) => u.email === email.trim().toLowerCase());
    dummyHash ??= await hashPassword("not-a-real-password");
    const ok = await verifyPassword(password, user ? user.passwordHash : dummyHash);
    if (!user || !ok) throw new HttpError(401, "Invalid email or password.");
    return session(ctx, user);
  });

  router.get("/api/auth/me", requireAuth, (ctx) => ({ user: publicUser(ctx.user) }));
}

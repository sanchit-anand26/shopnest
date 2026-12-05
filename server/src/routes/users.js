import { requireAdmin } from "./auth.js";

export function userRoutes(router) {
  // Admin customer list. Never includes password hashes.
  router.get("/api/users", requireAdmin, (ctx) => ({
    users: ctx.db.data.users.map(({ id, name, email, role, createdAt }) => ({ id, name, email, role, createdAt })),
  }));
}

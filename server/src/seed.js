import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { hashPassword } from "./lib/password.js";

const read = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../seed/${name}.json`, import.meta.url)), "utf8"));

// Fills an empty database: sample products, coupons and the admin account.
export async function ensureSeed(db, config) {
  let changed = false;
  if (db.data.products.length === 0) { db.data.products = read("products"); changed = true; }
  if (db.data.coupons.length === 0) { db.data.coupons = read("coupons"); changed = true; }
  if (!db.data.users.some((u) => u.email === config.adminEmail)) {
    db.data.users.push({
      id: db.nextId("users"), name: "Admin", email: config.adminEmail,
      passwordHash: await hashPassword(config.adminPassword), role: "admin", createdAt: new Date().toISOString(),
    });
    changed = true;
  }
  if (changed) db.save();
}

import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Minimal .env loader (no dependency). Real environment variables win.
const envFile = path.join(root, ".env");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (m && !line.trim().startsWith("#") && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === "production";
  const need = (name) => {
    if (!env[name]) throw new Error(`${name} must be set when NODE_ENV=production`);
    return env[name];
  };
  if (production) {
    if (need("JWT_SECRET").length < 32) throw new Error("JWT_SECRET must be at least 32 characters in production");
    if (need("ADMIN_PASSWORD").length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters in production");
  }
  return {
    root,
    production,
    port: Number(env.PORT) || 4000,
    // Dev fallback is random per start, so dev tokens simply expire on restart.
    jwtSecret: production ? need("JWT_SECRET") : env.JWT_SECRET || randomBytes(32).toString("hex"),
    tokenTtlSeconds: 60 * 60 * 24 * 7,
    corsOrigins: (env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174").split(",").map((s) => s.trim()).filter(Boolean),
    adminEmail: (env.ADMIN_EMAIL || "admin@shopnest.com").toLowerCase(),
    adminPassword: production ? need("ADMIN_PASSWORD") : env.ADMIN_PASSWORD || "admin123",
    dataFile: env.DATA_FILE === "memory" ? null : env.DATA_FILE || path.join(root, "data", "db.json"),
    trustProxy: env.TRUST_PROXY === "true",
    // Online payments are enabled only when both Razorpay keys are set.
    razorpay: {
      keyId: env.RAZORPAY_KEY_ID || "",
      keySecret: env.RAZORPAY_KEY_SECRET || "",
      webhookSecret: env.RAZORPAY_WEBHOOK_SECRET || "",
      baseUrl: env.RAZORPAY_BASE_URL || "https://api.razorpay.com/v1",
    },
    email: {
      provider: env.EMAIL_PROVIDER || "", // "resend" to send real email; empty = log only
      apiKey: env.RESEND_API_KEY || "",
      from: env.EMAIL_FROM || "ShopNest <onboarding@resend.dev>",
    },
    // Used to build links in emails, e.g. password reset.
    frontendUrl: (env.FRONTEND_URL || (env.CORS_ORIGINS || "http://localhost:5173").split(",")[0].trim()).replace(/\/$/, ""),
    resetTokenMinutes: 30,
    accessLog: production && env.ACCESS_LOG !== "false",
    logEmails: !production && env.NODE_ENV !== "test",
    paymentExpiryMinutes: Number(env.PAYMENT_EXPIRY_MINUTES) || 30,
  };
}

import { loadConfig } from "./config.js";
import { createApp } from "./app.js";

const config = loadConfig();
const { server } = await createApp(config);
server.listen(config.port, () => {
  console.log(`ShopNest API listening on http://localhost:${config.port}`);
  console.log(`Data file: ${config.dataFile ?? "memory (not saved)"}`);
  if (!config.production && config.adminPassword === "admin123") console.log("Dev admin: admin@shopnest.com / admin123 (set ADMIN_PASSWORD to change)");
  if (config.production && config.corsOrigins.every((o) => o.includes("localhost"))) console.warn("CORS_ORIGINS only lists localhost: set it to your deployed frontend URL.");
});

process.on("unhandledRejection", (e) => console.error("Unhandled rejection", e));
process.on("uncaughtException", (e) => {
  console.error("Uncaught exception", e);
  process.exit(1); // let the host restart a clean process
});

// Hosts send SIGTERM on deploy/restart: stop accepting requests and exit cleanly.
// Data is written synchronously after every change, so nothing is lost.
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}

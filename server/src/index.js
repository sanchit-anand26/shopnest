import { loadConfig } from "./config.js";
import { createApp } from "./app.js";

const config = loadConfig();
const { server } = await createApp(config);
server.listen(config.port, () => {
  console.log(`ShopNest API listening on http://localhost:${config.port}`);
  if (!config.production && config.adminPassword === "admin123") console.log("Dev admin: admin@shopnest.com / admin123 (set ADMIN_PASSWORD to change)");
});

import { loadConfig } from "../src/config.js";
import { createApp } from "../src/app.js";

// Starts an in-memory API on a random port. Returns a tiny fetch wrapper.
export async function startApp(extraEnv = {}, appOptions = {}) {
  const config = loadConfig({ NODE_ENV: "test", DATA_FILE: "memory", JWT_SECRET: "test-secret", ...extraEnv });
  const { server, db, mailer } = await createApp(config, appOptions);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, { token, body, headers } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
  };
  return { call, db, mailer, config, base, close: () => new Promise((r) => server.close(r)) };
}

export const address = { name: "Rahul Kumar", phone: "9876543210", line: "12 MG Road", city: "Pune", pin: "411001" };

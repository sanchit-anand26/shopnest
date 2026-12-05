import { HttpError } from "./http.js";

// Fixed-window limiter per client key. Use as a route guard.
export function rateLimit({ windowMs, max, name = "rl" }) {
  const hits = new Map();
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }, windowMs);
  sweep.unref();

  return (ctx) => {
    const now = Date.now();
    const key = `${name}:${ctx.ip}`;
    let h = hits.get(key);
    if (!h || h.reset <= now) {
      h = { count: 0, reset: now + windowMs };
      hits.set(key, h);
    }
    h.count++;
    if (h.count > max) {
      throw new HttpError(429, "Too many requests. Please try again later.", {
        "Retry-After": String(Math.ceil((h.reset - now) / 1000)),
      });
    }
  };
}

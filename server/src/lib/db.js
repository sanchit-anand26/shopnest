import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

const EMPTY = () => ({ users: [], products: [], orders: [], coupons: [] });

// Tiny JSON-file store. Pass file=null for an in-memory store (tests).
// Handlers mutate `data` synchronously and then call save(), so a
// check-then-update (like stock) can never interleave with another request.
export function createDb(file) {
  let data = EMPTY();
  if (file) {
    try {
      data = { ...EMPTY(), ...JSON.parse(readFileSync(file, "utf8")) };
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  }
  const save = () => {
    if (!file) return;
    mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2));
    renameSync(tmp, file); // atomic replace: a crash never leaves a half-written file
  };
  const nextId = (col) => Math.max(0, ...data[col].map((r) => r.id)) + 1;
  return { data, save, nextId };
}

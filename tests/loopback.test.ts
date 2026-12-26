import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");

test("server/index.ts binds 127.0.0.1 by default", () => {
  const src = fs.readFileSync(path.join(ROOT, "server/index.ts"), "utf8");
  assert.match(src, /const HOST = process\.env\.HOST \|\| "127\.0\.0\.1"/);
  assert.match(src, /app\.listen\(PORT,\s*HOST,/);
});

test("db:reset is idempotent when run twice in a row", () => {
  execFileSync("npm", ["run", "db:reset"], { cwd: ROOT, stdio: "pipe" });
  execFileSync("npm", ["run", "db:reset"], { cwd: ROOT, stdio: "pipe" });
});

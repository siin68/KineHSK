import "dotenv/config";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
const url = process.env.TEST_DATABASE_URL;
if (
  !url ||
  !new URL(url).pathname.endsWith("_test") ||
  new URL(url).pathname === new URL(process.env.DATABASE_URL!).pathname
)
  throw Error("Cần TEST_DATABASE_URL với database riêng có đuôi _test.");
process.env.DATABASE_URL = url;
process.env.AUTH_URL = "http://localhost:3100";
process.env.AUTH_SECRET = crypto.randomUUID() + crypto.randomUUID();
function run(script: string, ...args: string[]) {
  const r = spawnSync(
    process.execPath,
    [resolve("node_modules", script), ...args],
    { stdio: "inherit", env: process.env },
  );
  if (r.status !== 0) process.exit(r.status ?? 1);
}
run("prisma/build/index.js", "migrate", "deploy");
run("tsx/dist/cli.mjs", "prisma/seed.ts");
if (process.argv[2] === "integration")
  run("vitest/vitest.mjs", "run", "tests/integration");
else run("@playwright/test/cli.js", "test", ...process.argv.slice(3));

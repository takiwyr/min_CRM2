import { vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

vi.mock("server-only", () => ({}));

const envTestPath = resolve(process.cwd(), ".env.test");
if (existsSync(envTestPath)) {
  const text = readFileSync(envTestPath, "utf8");
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

if (!process.env.NEXTAUTH_SECRET) {
  process.env.NEXTAUTH_SECRET = "test-secret-do-not-use-in-prod";
}
if (!process.env.AUTH_SECRET) {
  process.env.AUTH_SECRET = "test-secret-do-not-use-in-prod";
}

// Runs db/schema.sql on database A or B: `node scripts/db-schema.mjs a|b` (URLs from .env.local). Prints host and database only.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const which = process.argv[2];
if (which !== "a" && which !== "b") {
  console.error("usage: node scripts/db-schema.mjs a|b");
  process.exit(1);
}

const env = {};
for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const url = which === "a" ? env.DATABASE_URL_A || env.DATABASE_URL : env.DATABASE_URL_B;
if (!url) {
  console.error(`No URL for database ${which.toUpperCase()} in .env.local`);
  process.exit(1);
}
const { host, pathname } = new URL(url);
console.log(`Database ${which.toUpperCase()}: ${host}${pathname}`);

// ponytail: splits on ";" so it cannot hold a ";" inside a string or a function body; schema.sql has none.
const statements = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

const sql = neon(url);
for (const [i, statement] of statements.entries()) {
  await sql.query(statement);
  console.log(`ok ${i + 1}/${statements.length}: ${statement.split("\n")[0].slice(0, 70)}`);
}

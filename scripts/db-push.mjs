#!/usr/bin/env node
/**
 * Applies every migration in prisma/migrations to the Turso database.
 * Tracks applied migrations in a _leadpilot_migrations table so it is safe
 * to run repeatedly. Usage: npm run db:push:turso
 */
import { createClient } from "@libsql/client";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const url = process.env.TURSO_DATABASE_URL;
const token = process.env.TURSO_AUTH_TOKEN;

if (!url || !token) {
  console.error("Missing TURSO_DATABASE_URL / TURSO_AUTH_TOKEN — load your .env first.");
  process.exit(1);
}

const db = createClient({ url, authToken: token });

await db.execute(
  `CREATE TABLE IF NOT EXISTS _leadpilot_migrations (
     name TEXT PRIMARY KEY,
     applied_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`
);

const migrationsDir = join(process.cwd(), "prisma", "migrations");
const dirs = readdirSync(migrationsDir)
  .filter((d) => !d.startsWith("_") && !d.includes("."))
  .sort();

for (const dir of dirs) {
  const done = await db.execute({
    sql: "SELECT 1 FROM _leadpilot_migrations WHERE name = ?",
    args: [dir],
  });
  if (done.rows.length > 0) {
    console.log(`= ${dir} (already applied)`);
    continue;
  }
  const sql = readFileSync(join(migrationsDir, dir, "migration.sql"), "utf8");
  await db.executeMultiple(sql);
  await db.execute({
    sql: "INSERT INTO _leadpilot_migrations (name) VALUES (?)",
    args: [dir],
  });
  console.log(`+ ${dir} applied`);
}

console.log("Turso schema is up to date.");

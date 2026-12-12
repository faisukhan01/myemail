#!/usr/bin/env node
/**
 * Deletes ALL rows from every LeadPilot table in the Turso database.
 * Dangerous — intended for resetting a fresh install back to a clean,
 * empty state (the first-run /setup flow will be unlocked again).
 * Usage: node scripts/db-wipe.mjs
 */
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
const token = process.env.TURSO_AUTH_TOKEN;

if (!url || !token) {
  console.error("Missing TURSO_DATABASE_URL / TURSO_AUTH_TOKEN — load your .env first.");
  process.exit(1);
}

const db = createClient({ url, authToken: token });

const tables = [
  "lp_activity",
  "lp_email_log",
  "lp_campaign_enrollment",
  "lp_sequence_step",
  "lp_campaign",
  "lp_lead",
  "lp_setting",
  "lp_user",
];

for (const table of tables) {
  const result = await db.execute(`DELETE FROM "${table}"`);
  console.log(`${table}: deleted ${result.rowsWritten} rows`);
}

// keep the migration tracker; the schema itself stays in place
console.log("Database wiped. Schema remains, all data deleted.");

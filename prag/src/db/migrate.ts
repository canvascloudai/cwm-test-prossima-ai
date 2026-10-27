import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { Pool } from "pg";

/**
 * Ordered plain-SQL migration runner. Each file under migrations/ applies
 * fully inside one transaction, recorded in schema_migrations; re-running is a
 * no-op.
 */

function defaultMigrationsDir(): string {
  // Works from src/db (tsx, vitest) and from dist/db (tsc build) alike: both
  // are one level below the app root.
  return join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "migrations"
  );
}

export async function runMigrations(
  pool: Pool,
  migrationsDir = defaultMigrationsDir()
): Promise<string[]> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const applied = await client.query<{ name: string }>(
      "SELECT name FROM schema_migrations"
    );
    const appliedNames = new Set(applied.rows.map((row) => row.name));

    const files = (await readdir(migrationsDir))
      .filter((name) => name.endsWith(".sql"))
      .sort();

    const newlyApplied: string[] = [];
    for (const name of files) {
      if (appliedNames.has(name)) {
        continue;
      }
      const sql = await readFile(join(migrationsDir, name), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
          name,
        ]);
        await client.query("COMMIT");
        newlyApplied.push(name);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }
    return newlyApplied;
  } finally {
    client.release();
  }
}

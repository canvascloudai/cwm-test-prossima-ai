import { randomUUID } from "node:crypto";

import pg from "pg";

import { runMigrations } from "../../src/db/migrate.js";

/**
 * Test database harness: provisions a THROWAWAY database per run on the prag
 * Postgres server, migrates it, and drops it on close — tests never share
 * state and never touch the dev database (`prag`).
 *
 * The admin URL points at the same server as the dev DATABASE_URL default
 * (postgres://prag:prag@127.0.0.1:5434 — the container user is a superuser,
 * so it can create/drop databases). Pass an explicit adminUrl to point tests
 * elsewhere.
 */

const DEFAULT_ADMIN_URL = "postgres://prag:prag@127.0.0.1:5434/postgres";

export type TestDb = {
  pool: pg.Pool;
  databaseName: string;
  close(): Promise<void>;
};

export async function createTestDb(
  adminUrl = DEFAULT_ADMIN_URL
): Promise<TestDb> {
  const databaseName = `prag_test_${randomUUID().replaceAll("-", "").slice(0, 16)}`;
  const admin = new pg.Pool({ connectionString: adminUrl });
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
  } finally {
    await admin.end();
  }

  const dbUrl = new URL(adminUrl);
  dbUrl.pathname = `/${databaseName}`;
  const pool = new pg.Pool({ connectionString: dbUrl.toString() });
  await runMigrations(pool);

  return {
    pool,
    databaseName,
    close: async () => {
      await pool.end();
      const adminForDrop = new pg.Pool({ connectionString: adminUrl });
      try {
        await adminForDrop.query(`DROP DATABASE "${databaseName}"`);
      } finally {
        await adminForDrop.end();
      }
    },
  };
}

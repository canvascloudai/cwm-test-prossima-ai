import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TestDb } from "../support/db.js";
import { createTestDb } from "../support/db.js";
import { runMigrations } from "../../src/db/migrate.js";

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
});

afterAll(async () => {
  await db.close();
});

async function tableExists(name: string): Promise<boolean> {
  const res = await db.pool.query<{ exists: boolean }>(
    "SELECT to_regclass($1) IS NOT NULL AS exists",
    [`public.${name}`]
  );
  return res.rows[0]?.exists === true;
}

describe("runMigrations", () => {
  it("applies the schema to a fresh throwaway database", async () => {
    for (const table of [
      "consignees",
      "inspection_agencies",
      "machine_categories",
      "departments",
      "document_types",
      "projects",
      "lots",
      "documents",
      "pending_actions",
      "changes",
      "lot_document_requirements",
      "category_default_documents",
      "templates",
      "template_placeholder_maps",
      "events",
      "schema_migrations",
    ]) {
      expect(await tableExists(table), table).toBe(true);
    }
  });

  it("is a no-op on a second run", async () => {
    const second = await runMigrations(db.pool);
    expect(second).toEqual([]);
  });

  it("seeds the three fixed RMPU categories", async () => {
    const res = await db.pool.query<{ name: string }>(
      "SELECT name FROM machine_categories ORDER BY name"
    );
    expect(res.rows.map((row) => row.name)).toEqual([
      "Flat AC RMPU",
      "LHB Bellow Duct",
      "Reverse Cycle RMPU",
    ]);
  });

  it("enforces unique per-project change serials", async () => {
    const res = await db.pool.query<{ count: string }>(
      `SELECT count(*) AS count FROM pg_constraint
       WHERE conrelid = 'public.changes'::regclass
         AND contype = 'u'
         AND conkey @> ARRAY[
           (SELECT attnum::smallint FROM pg_attribute
            WHERE attrelid = 'public.changes'::regclass AND attname = 'project_id'),
           (SELECT attnum::smallint FROM pg_attribute
            WHERE attrelid = 'public.changes'::regclass AND attname = 'sr_no')
         ]`
    );
    expect(Number(res.rows[0]?.count)).toBeGreaterThanOrEqual(1);
  });

  it("constrains pending_action statuses", async () => {
    await expect(
      db.pool.query(
        `INSERT INTO pending_actions (action_type, payload, rendering, status)
         VALUES ('create_lot', '{}', '{}', 'vanished')`
      )
    ).rejects.toThrow();
  });

  it("requires an email on every department", async () => {
    await expect(
      db.pool.query("INSERT INTO departments (name) VALUES ('stores')")
    ).rejects.toThrow();
  });
});

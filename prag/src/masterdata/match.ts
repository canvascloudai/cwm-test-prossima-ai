import type { Pool } from "pg";

import { normalizeText } from "./normalize.js";
import type { ActionError } from "../actions/types.js";
import { MASTER_KIND_META } from "../actions/registry.js";
import type { MasterKind } from "../actions/types.js";
import { Ok, Err, type Result } from "../shared/result.js";

/**
 * Master-data matching (ticket #345): an extracted value resolves against the
 * master table in three tiers — exact on the normalized name, substring
 * candidates (ambiguous: the operator picks), or missing (propose-create via
 * an approved create_master_value action).
 *
 * Master tables are small (< a few hundred rows), so candidates are ranked in
 * the query and scored in-process; no trigram extension needed.
 */

export type MasterMatch = {
  id: number;
  name: string;
};

export type MatchOutcome =
  | { outcome: "matched"; match: MasterMatch }
  | { outcome: "ambiguous"; matches: MasterMatch[] }
  | { outcome: "missing" };

export type MatchableKind = Exclude<MasterKind, "department">;

export const MATCHABLE_KINDS = [
  "consignee",
  "inspection_agency",
  "machine_category",
  "document_type",
] as const;

export function isMatchableKind(kind: string): kind is MatchableKind {
  return (MATCHABLE_KINDS as readonly string[]).includes(kind);
}

/** Bounded Damerau-Levenshtein-ish similarity for candidate ranking: 0..1. */
function similarity(a: string, b: string): number {
  const distance = boundedLevenshtein(a, b, 8);
  if (distance === null) {
    return 0;
  }
  return 1 - distance / Math.max(a.length, b.length);
}

/** Levenshtein with an early exit once the distance exceeds max; two-row DP,
 * O(len(a) × len(b)) worst case, both strings < 200 chars in practice. */
function boundedLevenshtein(a: string, b: string, max: number): number | null {
  if (Math.abs(a.length - b.length) > max) {
    return null;
  }
  let previous: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
      const value = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + substitutionCost
      );
      current[j] = value;
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) {
      return null;
    }
    previous = current;
  }
  const distance = previous[b.length] ?? a.length;
  return distance <= max ? distance : null;
}

export async function matchMasterValue(
  pool: Pool,
  kind: MatchableKind,
  name: string
): Promise<Result<MatchOutcome, ActionError>> {
  if (!isMatchableKind(kind)) {
    return new Err({
      type: "validation",
      message: `unknown master kind: ${String(kind)}`,
    });
  }
  const meta = MASTER_KIND_META[kind];
  const normalized = normalizeText(name);
  if (normalized === "") {
    return new Err({
      type: "validation",
      message: "name is required",
    });
  }

  // Tier 1: exact on the normalized name (the unique index's grain).
  const exact = await pool.query<{ id: number; name: string }>(
    `SELECT id, name FROM ${meta.table}
     WHERE lower(btrim(name)) = $1 LIMIT 1`,
    [normalized]
  );
  const exactRow = exact.rows[0];
  if (exactRow !== undefined) {
    return new Ok({
      outcome: "matched",
      match: { id: exactRow.id, name: exactRow.name },
    });
  }

  // Tier 2: candidates — normalized containment either way (position(), so
  // % and _ in names can't break the match), ranked by edit similarity to the
  // query. O(n) over a bounded master table (< 1000 rows).
  const candidates = await pool.query<{ id: number; name: string }>(
    `SELECT id, name FROM ${meta.table}
     WHERE position($1 IN lower(btrim(name))) > 0
        OR position(lower(btrim(name)) IN $1) > 0
     ORDER BY id LIMIT 50`,
    [normalized]
  );
  // Every containment hit is a genuine candidate (a long name containing a
  // short query scores low on edit distance, so no similarity cut here) —
  // similarity only ranks the operator's pick list.
  const ranked = candidates.rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      score: similarity(normalized, normalizeText(row.name)),
    }))
    .sort((a, b) => b.score - a.score)
    .map(({ id, name }) => ({ id, name }));
  if (ranked.length > 0) {
    return new Ok({ outcome: "ambiguous", matches: ranked });
  }

  return new Ok({ outcome: "missing" });
}

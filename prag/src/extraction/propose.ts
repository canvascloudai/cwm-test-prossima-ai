import type { Pool } from "pg";
import { z } from "zod";

import {
  getAction,
  proposeAction,
  type ProposedActionRow,
} from "../actions/service.js";
import type { ActionError, PartyRef } from "../actions/types.js";
import { planFromPhases } from "../lots/planner.js";
import { matchMasterValue } from "../masterdata/match.js";
import { Ok, Err, type Result } from "../shared/result.js";
import type { PoExtraction } from "./po.js";

/**
 * Proposal builder (ticket #348): turns a PO extraction into the ordered
 * pending-action set — master-value creations FIRST (one approval per value,
 * per the business rule), then the create_project action referencing them.
 *
 * Party policy: a matched master value is referenced as existing; ambiguous
 * and missing values become create_master_value proposals the operator can
 * reject (the match candidates surface in the operator's own search).
 *
 * Idempotency keys derive from the source document, so re-running the
 * extraction replays the same proposals instead of duplicating them.
 */

export const ProposeFromPoInputSchema = z.object({
  documentId: z.number().int().positive(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "expected an ISO date (YYYY-MM-DD)"),
  proposedBy: z.string().min(1).default("agent"),
});
export type ProposeFromPoInput = z.infer<typeof ProposeFromPoInputSchema>;

type MasterPartyKind = "consignee" | "inspection_agency" | "machine_category";

type PartyPlan = {
  ref: PartyRef;
  /** Set when this call proposed a create_master_value action. */
  createdActionId?: number;
};

async function planParty(
  pool: Pool,
  kind: MasterPartyKind,
  extractedName: string,
  idempotencyPrefix: string,
  proposedBy: string
): Promise<Result<PartyPlan, ActionError>> {
  const match = await matchMasterValue(pool, kind, extractedName);
  if (match.isErr()) {
    return new Err(match.error);
  }
  if (match.value.outcome === "matched") {
    return new Ok({
      ref: { mode: "existing", masterRowId: match.value.match.id },
    });
  }
  const created = await proposeAction(pool, {
    actionType: "create_master_value",
    payload: { kind, name: extractedName },
    idempotencyKey: `${idempotencyPrefix}:master:${kind}:${extractedName}`,
    proposedBy,
  });
  if (created.isErr()) {
    return new Err(created.error);
  }
  return new Ok({
    ref: { mode: "new", pendingActionId: created.value.id },
    createdActionId: created.value.id,
  });
}

export async function proposeProjectFromPo(
  pool: Pool,
  input: ProposeFromPoInput,
  extraction: PoExtraction
): Promise<Result<ProposedActionRow[], ActionError>> {
  const prefix = `po-doc-${input.documentId}`;
  const proposedBy = input.proposedBy;

  const categoryName =
    extraction.machineCategory.value === "OTHER"
      ? (extraction.otherCategoryName ?? "Unnamed category")
      : extraction.machineCategory.value;

  const parties: [MasterPartyKind, string][] = [
    ["consignee", extraction.consignee.value],
    ["inspection_agency", extraction.inspectionAgency.value],
    ["machine_category", categoryName],
  ];

  const partyRefs: PartyRef[] = [];
  const createdMasterActionIds: number[] = [];
  for (const [kind, name] of parties) {
    const plan = await planParty(pool, kind, name, prefix, proposedBy);
    if (plan.isErr()) {
      return new Err(plan.error);
    }
    partyRefs.push(plan.value.ref);
    if (plan.value.createdActionId !== undefined) {
      createdMasterActionIds.push(plan.value.createdActionId);
    }
  }

  const initialLotsPlan = planFromPhases(
    extraction.totalQuantityRmpu.value,
    extraction.deliveryPhases.map((phase) => ({
      quantityRmpu: phase.quantityRmpu,
      startDate: phase.startDate,
      endDate: phase.endDate,
    }))
  );
  if (initialLotsPlan.isErr()) {
    return new Err({
      type: "validation",
      message: `delivery schedule rejected by the lot planner: ${initialLotsPlan.error.message}`,
    });
  }

  const project = await proposeAction(pool, {
    actionType: "create_project",
    payload: {
      name: extraction.name.value,
      poNumber: extraction.poNumber.value,
      consignee: partyRefs[0],
      inspectionAgency: partyRefs[1],
      machineCategory: partyRefs[2],
      rmpuType: extraction.rmpuType.value,
      startDate: input.startDate,
      poEndDate: extraction.poEndDate?.value,
      totalValuePaise: extraction.totalValuePaise?.value,
      gstRate: extraction.gstRate?.value,
      hsnCode: extraction.hsnCode?.value,
      description: extraction.description?.value,
      initialLots: initialLotsPlan.value.lots.map((lot) => ({
        quantityRmpu: lot.quantityRmpu,
        startDate: lot.startDate,
        endDate: lot.endDate,
      })),
    },
    idempotencyKey: `${prefix}:create_project`,
    proposedBy,
  });
  if (project.isErr()) {
    return new Err(project.error);
  }

  // Ordered response: master-value creations first, project last — the
  // approval queue works dependencies-first.
  const rows: ProposedActionRow[] = [];
  for (const id of [...createdMasterActionIds, project.value.id]) {
    const row = await getAction(pool, id);
    if (row === null) {
      return new Err({
        type: "storage",
        message: `proposed action ${String(id)} not found after insert`,
      });
    }
    rows.push(row);
  }
  return new Ok(rows);
}

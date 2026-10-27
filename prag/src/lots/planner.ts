import { z } from "zod";

/**
 * The lot planner (ticket #347): pure functions, no IO, no LLM.
 *
 * Quantities are always in RMPU units. A project's rmpuType fixes how many
 * RMPUs one set contains (Type 1 = 2 RMPUs/set, Type 2 = 1 RMPU/set) — set
 * conversions exist for display and for PO quantities stated in sets.
 *
 * Conservation invariant: a lot plan must sum to the PO quantity AS AMENDED.
 * Violations return a structured error, never a plan.
 */

export const RMPU_TYPE = z.union([z.literal(1), z.literal(2)]);
export type RmpuType = z.infer<typeof RMPU_TYPE>;

export const RMPUS_PER_SET: Record<RmpuType, number> = { 1: 2, 2: 1 };

export type LotSpec = {
  seq: number;
  quantityRmpu: number;
  startDate?: string;
  endDate?: string;
};

export type Phase = {
  quantityRmpu: number;
  startDate?: string;
  endDate?: string;
};

export type PlannerError = {
  code: "empty_phases" | "non_positive_quantity" | "conservation_violation";
  message: string;
  detail?: Record<string, unknown>;
};

export type Plan = {
  lots: LotSpec[];
  totalQuantityRmpu: number;
};

/** Type 1 = 2 RMPUs per set, Type 2 = 1. */
export function rmpusPerSet(rmpuType: RmpuType): number {
  return RMPUS_PER_SET[rmpuType];
}

export function setsToRmpu(sets: number, rmpuType: RmpuType): number {
  return sets * rmpusPerSet(rmpuType);
}

export function rmpuToSets(
  quantityRmpu: number,
  rmpuType: RmpuType
): number | null {
  const perSet = rmpusPerSet(rmpuType);
  return quantityRmpu % perSet === 0 ? quantityRmpu / perSet : null;
}

function validatePhaseQuantities(phases: Phase[]): PlannerError | null {
  if (phases.length === 0) {
    return {
      code: "empty_phases",
      message: "a delivery schedule needs at least one phase",
    };
  }
  for (const phase of phases) {
    if (!Number.isInteger(phase.quantityRmpu) || phase.quantityRmpu <= 0) {
      return {
        code: "non_positive_quantity",
        message: `phase quantity must be a positive integer, got ${String(phase.quantityRmpu)}`,
      };
    }
  }
  return null;
}

/** Builds the initial lot plan from a PO's delivery phases: seq 1..n in
 * phase order. The schedule must conserve the PO quantity. */
export function planFromPhases(
  totalQuantityRmpu: number,
  phases: Phase[]
): { plan: Plan } | { error: PlannerError } {
  const phaseError = validatePhaseQuantities(phases);
  if (phaseError !== null) {
    return { error: phaseError };
  }
  const phaseTotal = phases.reduce((sum, phase) => sum + phase.quantityRmpu, 0);
  if (phaseTotal !== totalQuantityRmpu) {
    return {
      error: {
        code: "conservation_violation",
        message: `phases sum to ${String(phaseTotal)} RMPUs but the PO quantity is ${String(totalQuantityRmpu)}`,
        detail: { phaseTotal, totalQuantityRmpu },
      },
    };
  }
  return {
    plan: {
      totalQuantityRmpu,
      lots: phases.map((phase, index) => ({
        seq: index + 1,
        quantityRmpu: phase.quantityRmpu,
        startDate: phase.startDate,
        endDate: phase.endDate,
      })),
    },
  };
}

export type CurrentLot = LotSpec & { lotId: number };

export type PlanEdit =
  | {
      op: "update";
      lotId: number;
      seq: number;
      changes: {
        quantityRmpu?: number;
        startDate?: string | null;
        endDate?: string | null;
      };
    }
  | { op: "create"; spec: LotSpec }
  | { op: "cancel"; lotId: number; seq: number };

export type ReplanResult =
  | { editScript: PlanEdit[]; targetTotalQuantityRmpu: number }
  | { error: PlannerError };

/**
 * Diffs current lots against the MA-implied target phases and produces the
 * minimal edit script the Executor proposes (create_lot / update_lot /
 * cancel). Target phases align to current lots by seq order; leftover target
 * phases create new lots; leftover current lots cancel (only when the target
 * schedule is deliberately smaller — conservation is checked against the
 * amended PO quantity by the caller's proposal, not here).
 */
export function rePlan(
  currentLots: CurrentLot[],
  targetPhases: Phase[],
  amendedTotalQuantityRmpu: number
): ReplanResult {
  const phaseError = validatePhaseQuantities(targetPhases);
  if (phaseError !== null) {
    return { error: phaseError };
  }
  const targetTotal = targetPhases.reduce(
    (sum, phase) => sum + phase.quantityRmpu,
    0
  );
  if (targetTotal !== amendedTotalQuantityRmpu) {
    return {
      error: {
        code: "conservation_violation",
        message: `MA phases sum to ${String(targetTotal)} RMPUs but the amended PO quantity is ${String(amendedTotalQuantityRmpu)}`,
        detail: { targetTotal, amendedTotalQuantityRmpu },
      },
    };
  }

  const sortedCurrent = [...currentLots].sort((a, b) => a.seq - b.seq);

  const editScript: PlanEdit[] = [];
  const pairCount = Math.min(sortedCurrent.length, targetPhases.length);

  for (let i = 0; i < pairCount; i++) {
    const current = sortedCurrent[i];
    const target = targetPhases[i];
    if (current === undefined || target === undefined) {
      continue;
    }
    const changes: {
      quantityRmpu?: number;
      startDate?: string | null;
      endDate?: string | null;
    } = {};
    if (current.quantityRmpu !== target.quantityRmpu) {
      changes.quantityRmpu = target.quantityRmpu;
    }
    if (current.startDate !== target.startDate) {
      changes.startDate = target.startDate ?? null;
    }
    if (current.endDate !== target.endDate) {
      changes.endDate = target.endDate ?? null;
    }
    if (Object.keys(changes).length > 0) {
      editScript.push({
        op: "update",
        lotId: current.lotId,
        seq: current.seq,
        changes,
      });
    }
  }

  for (let i = pairCount; i < targetPhases.length; i++) {
    const target = targetPhases[i];
    if (target === undefined) {
      continue;
    }
    editScript.push({
      op: "create",
      spec: {
        seq: i + 1,
        quantityRmpu: target.quantityRmpu,
        startDate: target.startDate,
        endDate: target.endDate,
      },
    });
  }

  // Current lots beyond the target schedule are cancelled — the MA reduced
  // the delivery to fewer phases.
  for (let i = pairCount; i < sortedCurrent.length; i++) {
    const current = sortedCurrent[i];
    if (current !== undefined) {
      editScript.push({ op: "cancel", lotId: current.lotId, seq: current.seq });
    }
  }

  return { editScript, targetTotalQuantityRmpu: targetTotal };
}

export const CurrentLotSchema = z.object({
  lotId: z.number().int().positive(),
  seq: z.number().int().positive(),
  quantityRmpu: z.number().int().positive(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

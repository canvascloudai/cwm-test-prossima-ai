import { describe, expect, it } from "vitest";

import {
  planFromPhases,
  rmpuToSets,
  rePlan,
  setsToRmpu,
  type CurrentLot,
} from "../../src/lots/planner.js";

describe("unit normalization", () => {
  it("Type 1 sets carry 2 RMPUs, Type 2 sets carry 1", () => {
    expect(setsToRmpu(5, 1)).toBe(10);
    expect(setsToRmpu(5, 2)).toBe(5);
    expect(rmpuToSets(10, 1)).toBe(5);
    expect(rmpuToSets(10, 2)).toBe(10);
  });

  it("returns null for quantities that do not divide into sets", () => {
    expect(rmpuToSets(7, 1)).toBeNull();
  });
});

describe("planFromPhases", () => {
  it("builds seq-ordered lots from a phased schedule", () => {
    const result = planFromPhases(100, [
      { quantityRmpu: 10, endDate: "2026-12-31" },
      { quantityRmpu: 90 },
    ]);
    expect("plan" in result).toBe(true);
    if ("plan" in result) {
      expect(result.plan.lots).toEqual([
        {
          seq: 1,
          quantityRmpu: 10,
          startDate: undefined,
          endDate: "2026-12-31",
        },
        { seq: 2, quantityRmpu: 90, startDate: undefined, endDate: undefined },
      ]);
      expect(result.plan.totalQuantityRmpu).toBe(100);
    }
  });

  it("rejects a schedule that does not conserve the PO quantity", () => {
    const result = planFromPhases(100, [
      { quantityRmpu: 10 },
      { quantityRmpu: 80 },
    ]);
    expect("error" in result).toBe(true);
    if ("error" in result) {
      expect(result.error.code).toBe("conservation_violation");
    }
  });

  it("rejects empty schedules and non-positive quantities", () => {
    expect("error" in planFromPhases(10, [])).toBe(true);
    expect("error" in planFromPhases(10, [{ quantityRmpu: 0 }])).toBe(true);
    expect("error" in planFromPhases(10, [{ quantityRmpu: 2.5 }])).toBe(true);
  });
});

describe("rePlan — the MA amendment scenario", () => {
  // The operator's golden example: PO for 100. MA1 splits delivery
  // 10 by Dec + 90 later. MA2 then revises to 10 by Dec, 10 next, 80 after.
  const afterMa1: CurrentLot[] = [
    { lotId: 1, seq: 1, quantityRmpu: 10, endDate: "2026-12-31" },
    { lotId: 2, seq: 2, quantityRmpu: 90 },
  ];

  it("MA1: 100 → Lot1:10 + Lot2:90", () => {
    const result = planFromPhases(100, [
      { quantityRmpu: 10, endDate: "2026-12-31" },
      { quantityRmpu: 90 },
    ]);
    if (!("plan" in result)) {
      throw new Error("planning failed");
    }
    expect(result.plan.lots.map((l) => [l.seq, l.quantityRmpu])).toEqual([
      [1, 10],
      [2, 90],
    ]);
  });

  it("MA2: updates Lot2 90→10 and creates Lot3:80", () => {
    const result = rePlan(
      afterMa1,
      [
        { quantityRmpu: 10, endDate: "2026-12-31" },
        { quantityRmpu: 10 },
        { quantityRmpu: 80 },
      ],
      100
    );
    expect("editScript" in result).toBe(true);
    if ("editScript" in result) {
      expect(result.editScript).toEqual([
        {
          op: "update",
          lotId: 2,
          seq: 2,
          changes: { quantityRmpu: 10 },
        },
        {
          op: "create",
          spec: {
            seq: 3,
            quantityRmpu: 80,
            startDate: undefined,
            endDate: undefined,
          },
        },
      ]);
    }
  });

  it("cancels leftover lots when the MA reduces to fewer phases", () => {
    const result = rePlan(
      [
        { lotId: 1, seq: 1, quantityRmpu: 10 },
        { lotId: 2, seq: 2, quantityRmpu: 90 },
      ],
      [{ quantityRmpu: 100, endDate: "2027-03-31" }],
      100
    );
    expect("editScript" in result).toBe(true);
    if ("editScript" in result) {
      expect(result.editScript).toEqual([
        {
          op: "update",
          lotId: 1,
          seq: 1,
          changes: { quantityRmpu: 100, endDate: "2027-03-31" },
        },
        { op: "cancel", lotId: 2, seq: 2 },
      ]);
    }
  });

  it("returns an empty script when the MA changes nothing", () => {
    const result = rePlan(
      afterMa1,
      [{ quantityRmpu: 10, endDate: "2026-12-31" }, { quantityRmpu: 90 }],
      100
    );
    expect("editScript" in result).toBe(true);
    if ("editScript" in result) {
      expect(result.editScript).toEqual([]);
    }
  });

  it("enforces conservation against the amended PO quantity", () => {
    const result = rePlan(
      afterMa1,
      [{ quantityRmpu: 10 }, { quantityRmpu: 10 }, { quantityRmpu: 70 }],
      100
    );
    expect("error" in result).toBe(true);
    if ("error" in result) {
      expect(result.error.code).toBe("conservation_violation");
    }
  });

  it("accepts a reduced amended total when the MA amends the quantity", () => {
    // The MA amended the PO quantity itself to 20: phases 10+10 conserve, so
    // Lot2 shrinks 90→10 and nothing cancels (2 phases, 2 lots).
    const result = rePlan(
      afterMa1,
      [{ quantityRmpu: 10, endDate: "2026-12-31" }, { quantityRmpu: 10 }],
      20
    );
    expect("editScript" in result).toBe(true);
    if ("editScript" in result) {
      expect(result.editScript).toEqual([
        { op: "update", lotId: 2, seq: 2, changes: { quantityRmpu: 10 } },
      ]);
    }
  });
});

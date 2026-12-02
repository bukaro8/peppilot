import { expect, it } from "vitest";
import { massInScaledMicrograms } from "@/lib/approved-protocol/decimal";
import { calculateAdministration } from "@/lib/approved-protocol/calculations";
import { convertMassUnit } from "@/lib/protocol-titration/timeline";
import { validateMemberProtocolContent } from "@/lib/protocol-template/validation";

it("keeps IU separate from fixed point mass conversion and volume", () => {
  expect(massInScaledMicrograms("250.125", "IU")).toBeNull();
  expect(convertMassUnit("250.125", "IU", "mg")).toBe("250.125");
  expect(convertMassUnit("1.25", "mg", "mcg")).toBe("1250");
  expect(() => calculateAdministration("250", "IU", "10")).toThrow();
});

it("validates decimal IU stages and rejects mixed-unit blend totals", () => {
  const schedule = { catalogueEntryId: "hcg", daysOfWeek: [], doseAmount: "250.125", doseUnit: "IU", endDay: null, frequency: "daily" as const, intervalDays: null, startDay: 1, timeOfDay: null };
  const input = { name: "Private hCG", description: null, durationDays: null, schedules: [schedule] };
  expect(validateMemberProtocolContent(input).success).toBe(true);
  expect(validateMemberProtocolContent({ ...input, schedules: [{ ...schedule, doseBasis: "combined_blend_mass", ingredientDoses: [{ name: "hCG", dose_amount: "250.125", dose_unit: "mg" }] }] }).success).toBe(false);
});

it.each(["daily", "weekly"] as const)("preserves IU in fixed and ongoing %s titration", (frequency) => {
  for (const durationDays of [14, null]) {
    const base = { catalogueEntryId: "hcg", daysOfWeek: frequency === "weekly" ? [1, 4] : [], doseUnit: "IU", frequency, intervalDays: null, timeOfDay: null };
    const input = { name: "hCG titration", description: null, durationDays, schedules: [
      { ...base, doseAmount: "125.125", startDay: 1, endDay: 7 },
      { ...base, doseAmount: "250.125", startDay: 8, endDay: durationDays },
    ] };
    const result = validateMemberProtocolContent(input);
    expect(result.success).toBe(true);
    if (result.success) expect(result.value.schedules).toEqual(input.schedules);
  }
});

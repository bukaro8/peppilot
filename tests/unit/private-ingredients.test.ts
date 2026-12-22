import { describe, expect, it } from "vitest";

import { parsePrivateIngredient, parsePrivateIngredients, privateBlendTotal, storedPrivateIngredient } from "@/lib/catalogue/private-ingredients";
import { validateMemberProtocolContent } from "@/lib/protocol-template/validation";

const pasted = `- L-Arginine: 11 mg
- L-Ornithine: 11 mg
- L-Citrulline: 12 mg
- L-Lysine: 7 mg
- L-Glutamine: 4 mg
- L-Proline: 6 mg
- L-Taurine: 6 mg
- L-Carnitine: 22 mg
- NAC: 7.5 mg`;

describe("private blend ingredient paste", () => {
  it("preserves all nine supplied quantities and validates the unchanged as-needed protocol", () => {
    const ingredients = parsePrivateIngredients(pasted);
    expect(ingredients.map(item => [item.name, item.dose_amount, item.dose_unit])).toEqual([
      ["L-Arginine", "11", "mg"], ["L-Ornithine", "11", "mg"], ["L-Citrulline", "12", "mg"],
      ["L-Lysine", "7", "mg"], ["L-Glutamine", "4", "mg"], ["L-Proline", "6", "mg"],
      ["L-Taurine", "6", "mg"], ["L-Carnitine", "22", "mg"], ["NAC", "7.5", "mg"],
    ]);
    const total = privateBlendTotal(ingredients);
    expect(total).toEqual({ doseAmount: "86.5", doseUnit: "mg" });
    const validation = validateMemberProtocolContent({
      name: "Super Human Blend", description: "Pre-workout", durationDays: null,
      schedules: [{ ...total!, catalogueEntryId: "private-compound", doseBasis: "combined_blend_mass",
        ingredientDoses: ingredients, frequency: "as_needed", daysOfWeek: [], intervalDays: null,
        startDay: 1, endDay: null, timeOfDay: null }],
    });
    expect(validation.success).toBe(true);
    if (validation.success) {
      expect(validation.value.schedules[0].ingredientDoses).toEqual(ingredients);
      expect(validation.value.schedules[0].frequency).toBe("as_needed");
      expect(validation.value.description).toBe("Pre-workout");
    }
  });

  it("reads quantities from the composition field and legacy ingredient names without editing the source", () => {
    expect(storedPrivateIngredient("NAC", "7.5 mg")).toEqual({ name: "NAC", dose_amount: "7.5", dose_unit: "mg" });
    expect(storedPrivateIngredient("- NAC: 7.5 mg", null)).toEqual({ name: "NAC", dose_amount: "7.5", dose_unit: "mg" });
    expect(parsePrivateIngredients("First ingredient\nSecond ingredient").map(item => item.dose_amount)).toEqual(["", ""]);
    expect(privateBlendTotal(parsePrivateIngredients("First ingredient\nSecond ingredient"))).toBeNull();
  });

  it("handles bullets, CRLF, decimal values and mixed mass units without rounding", () => {
    const parsed = parsePrivateIngredients("• First: 0.1 mg\r\n* Second: 0.2 mg\r\n3. Third: 0.3 mg");
    expect(privateBlendTotal(parsed)).toEqual({ doseAmount: "0.6", doseUnit: "mg" });
    expect(privateBlendTotal(parsePrivateIngredients("First: 1 mg\nSecond: 0.0001 mcg"))).toEqual({ doseAmount: "1000.0001", doseUnit: "mcg" });
    expect(parsePrivateIngredient("Ingredient: 11 µg").dose_unit).toBe("mcg");
    expect(privateBlendTotal(parsePrivateIngredients("First: 10 IU\nSecond: 1 mg"))).toBeNull();
  });

  it.each(["NAC: 0 mg", "NAC: -7.5 mg", "NAC: 7.5", "NAC: 0.00001 mg"])("requests correction for %s instead of discarding its amount", text => {
    expect(() => parsePrivateIngredients(text)).toThrow();
  });
});

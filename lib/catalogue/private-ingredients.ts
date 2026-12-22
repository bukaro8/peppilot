import { massInScaledMicrograms, parseApprovedDecimal } from "@/lib/approved-protocol/decimal";

export type PrivateIngredient = {
  name: string;
  dose_amount: string;
  dose_unit: "mg" | "mcg" | "IU";
};

/** Accept ingredient names alone or pasted names with explicit quantities. */
export function parsePrivateIngredient(line: string): PrivateIngredient {
  const cleaned = line.trim().replace(/^(?:[-*•]\s+|\d+[.)]\s+)/u, "");
  const match = cleaned.match(/^(.+?):\s*(\d+(?:\.\d+)?)\s*(mg|mcg|[µμ]g|IU)$/iu);
  if (!match) {
    if (cleaned.includes(":")) throw new Error('Use an ingredient name followed by an amount and unit, for example "NAC: 7.5 mg".');
    return { name: cleaned, dose_amount: "", dose_unit: "mg" };
  }
  const amount = match[2];
  const parsed = parseApprovedDecimal(amount);
  if (parsed === null || parsed <= BigInt(0)) throw new Error(`Enter a positive amount with up to four decimal places for ${match[1].trim()}.`);
  const unit = match[3].toLowerCase();
  return {
    name: match[1].trim(),
    dose_amount: amount,
    dose_unit: unit === "mg" ? "mg" : unit === "iu" ? "IU" : "mcg",
  };
}

export function parsePrivateIngredients(text: string) {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((line, index) => {
    try { return parsePrivateIngredient(line); }
    catch (error) { throw new Error(`Ingredient ${index + 1}: ${error instanceof Error ? error.message : "Check the amount and unit."}`); }
  });
}

export function storedPrivateIngredient(name: string, composition: string | null) {
  try {
    return parsePrivateIngredient(composition ? `${name}: ${composition}` : name);
  } catch {
    // Keep legacy names editable when their saved text has no usable quantity.
    return { name, dose_amount: "", dose_unit: "mg" } satisfies PrivateIngredient;
  }
}

export function privateBlendTotal(ingredients: PrivateIngredient[]) {
  if (!ingredients.length) return null;
  const unit = ingredients.some(item => item.dose_unit === "IU")
    ? "IU"
    : ingredients.some(item => item.dose_unit === "mcg") ? "mcg" : "mg";
  let total = BigInt(0);
  for (const ingredient of ingredients) {
    if (unit === "IU" && ingredient.dose_unit !== "IU") return null;
    const value = unit === "mcg"
      ? massInScaledMicrograms(ingredient.dose_amount, ingredient.dose_unit)
      : parseApprovedDecimal(ingredient.dose_amount);
    if (value === null || value <= BigInt(0)) return null;
    total += value;
  }
  const scale = BigInt(10_000);
  const fraction = String(total % scale).padStart(4, "0").replace(/0+$/, "");
  const amount = `${total / scale}${fraction ? "." + fraction : ""}`;
  if (parseApprovedDecimal(amount) === null) return null;
  return { doseAmount: amount, doseUnit: unit };
}

export type PrivateCompoundDefaults = {
  displayName: string;
  kind: string;
  ingredients: PrivateIngredient[];
  doseAmount: string;
  doseUnit: string;
};

import {
  massInScaledMicrograms,
  parseApprovedDecimal,
} from "@/lib/approved-protocol/decimal";

export type StageDuration = { duration: number | null; unit: "days" | "weeks" };

export function calculateTimelineRanges(
  stages: StageDuration[],
  finalOngoing = false,
) {
  let startDay = 1;
  return stages.map((stage, index) => {
    if (finalOngoing && index === stages.length - 1) return { startDay, endDay: null };
    if (stage.duration === null) throw new Error("Only the final stage can be ongoing.");
    const days = stage.duration * (stage.unit === "weeks" ? 7 : 1);
    if (!Number.isInteger(days) || days < 1)
      throw new Error("Stage durations must resolve to whole positive days.");
    const endDay = startDay + days - 1;
    const range = { endDay, startDay };
    startDay += days;
    return range;
  });
}

export function previewTimelineRanges(stages: StageDuration[], finalOngoing = false) {
  try {
    return calculateTimelineRanges(stages, finalOngoing);
  } catch {
    return null;
  }
}

export function formatTimelineRange(
  startDay: number,
  endDay: number | null,
  unit: "days" | "weeks",
) {
  if (unit === "days")
    return endDay === null
      ? `Day ${startDay} onward`
      : startDay === endDay
        ? `Day ${startDay}`
        : `Days ${startDay}–${endDay}`;
  const startWeek = Math.floor((startDay - 1) / 7) + 1;
  if (endDay === null) return `Week ${startWeek} onward`;
  const endWeek = Math.ceil(endDay / 7);
  return startWeek === endWeek
    ? `Week ${startWeek}`
    : `Weeks ${startWeek}–${endWeek}`;
}

export function moveTimelineStage<T>(items: T[], from: number, to: number) {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  )
    return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function convertMassUnit(
  value: string,
  from: string,
  to: string,
) {
  if (from === to || !["mg", "mcg"].includes(from) || !["mg", "mcg"].includes(to)) return value;
  const mass = massInScaledMicrograms(value, from);
  return mass === null ? value : scaledMassToUnit(mass, to);
}

function scaledMassToUnit(value: bigint, unit: string) {
  const scaled = unit === "mg" ? (value + BigInt(500)) / BigInt(1_000) : value;
  const factor = BigInt(10_000);
  return `${scaled / factor}.${String(scaled % factor).padStart(4, "0")}`.replace(
    /\.?0+$/,
    "",
  );
}

export function scaleBlendIngredients<T extends string>(
  combinedDose: string,
  combinedUnit: string,
  ingredients: Array<{
    doseAmount: string;
    doseUnit: T;
    name: string;
  }>,
) {
  const target = massInScaledMicrograms(combinedDose, combinedUnit);
  const sourceMasses = ingredients.map((ingredient) =>
    massInScaledMicrograms(ingredient.doseAmount, ingredient.doseUnit),
  );
  if (
    target === null ||
    parseApprovedDecimal(combinedDose) === null ||
    sourceMasses.some((mass) => mass === null)
  )
    return null;
  const masses = sourceMasses as bigint[];
  const total = masses.reduce((sum, mass) => sum + mass, BigInt(0));
  if (total <= 0) return null;
  let allocated = BigInt(0);
  return ingredients.map((ingredient, index) => {
    const mass =
      index === ingredients.length - 1
        ? target - allocated
        : (target * masses[index] + total / BigInt(2)) / total;
    allocated += mass;
    return {
      ...ingredient,
      doseAmount: scaledMassToUnit(mass, ingredient.doseUnit),
    };
  });
}

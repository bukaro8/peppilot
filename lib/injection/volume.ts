import { calculateAdministration, divideDecimal, multiplyDecimal } from "@/lib/approved-protocol/calculations";
import { massInScaledMicrograms, parseApprovedDecimal } from "@/lib/approved-protocol/decimal";
import type { InjectionRecordRow } from "./service";
import type { ScheduledProtocolEvent } from "@/lib/protocol-calendar/service";

export function syringeUnitsToMl(value: string) {
  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(value) || Number(value) <= 0) {
    throw new Error("Enter a positive U-100 syringe volume with up to two decimal places.");
  }
  return divideDecimal(value, "100");
}

export function mlToSyringeUnits(value: string) {
  if (!/^\d{1,4}(?:\.\d{1,4})?$/.test(value) || Number(value) <= 0) {
    throw new Error("Enter a positive volume in mL with up to four decimal places.");
  }
  return multiplyDecimal(value, "100");
}

export function formatSyringeVolume(volumeMl?: string | null) {
  if (!volumeMl) return null;
  try { return `${mlToSyringeUnits(volumeMl)} U-100 units`; }
  catch { return null; }
}

export function sameMedicationDose(left: string, leftUnit: string, right: string, rightUnit: string) {
  const leftMass = massInScaledMicrograms(left, leftUnit);
  const rightMass = massInScaledMicrograms(right, rightUnit);
  if (leftMass !== null && rightMass !== null) return leftMass === rightMass;
  const leftValue = parseApprovedDecimal(left);
  return leftUnit === rightUnit && leftValue !== null && leftValue === parseApprovedDecimal(right);
}

export type InjectionVolumeDefault = {
  volumeMl: string | null;
  source: "previous" | "preparation" | null;
  doseChanged: boolean;
};
type PreviousVolume = Pick<InjectionRecordRow, "cycleId" | "catalogueEntryId" | "scheduleRevisionId" | "scheduledDoseAmount" | "scheduledDoseUnit" | "actualDoseAmount" | "actualDoseUnit" | "actualVolumeMl">;

export function injectionVolumeDefault(
  event: ScheduledProtocolEvent,
  previous: PreviousVolume | undefined,
  concentrationMgPerMl?: string | null,
): InjectionVolumeDefault {
  const changed = Boolean(previous && (
    previous.catalogueEntryId !== event.catalogueEntryId ||
    previous.scheduleRevisionId !== event.revisionId ||
    !sameMedicationDose(previous.scheduledDoseAmount, previous.scheduledDoseUnit, event.doseAmount, event.doseUnit) ||
    !sameMedicationDose(previous.actualDoseAmount ?? "", previous.actualDoseUnit ?? "", event.doseAmount, event.doseUnit)
  ));
  if (changed) return { volumeMl: null, source: null, doseChanged: true };
  if (previous?.actualVolumeMl && previous.cycleId === event.cycleId && formatSyringeVolume(previous.actualVolumeMl)) {
    return { volumeMl: previous.actualVolumeMl, source: "previous", doseChanged: false };
  }
  // A saved mg/mL concentration applies only to a single-compound cycle.
  if (concentrationMgPerMl && (event.doseUnit === "mg" || event.doseUnit === "mcg")) {
    try {
      const { volumeMl } = calculateAdministration(event.doseAmount, event.doseUnit, concentrationMgPerMl);
      if (formatSyringeVolume(volumeMl)) return { volumeMl, source: "preparation", doseChanged: false };
    } catch {
      // Missing or incompatible preparation data leaves the optional field empty.
    }
  }
  return { volumeMl: null, source: null, doseChanged: false };
}

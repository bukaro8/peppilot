import { describe, expect, it } from "vitest";

import { formatSyringeVolume, injectionVolumeDefault, mlToSyringeUnits, sameMedicationDose, syringeUnitsToMl } from "@/lib/injection/volume";
import type { ScheduledProtocolEvent } from "@/lib/protocol-calendar/service";

const event: ScheduledProtocolEvent = { id: "event", catalogueEntryId: "glow", cycleId: "cycle", cycleName: "GLOW", date: "2026-12-20", doseAmount: "2.8", doseUnit: "mg", peptideName: "GLOW", revisionId: "revision", scheduleStepId: "step", timeOfDay: null };
const previous = { cycleId: "cycle", catalogueEntryId: "glow", scheduleRevisionId: "revision", scheduledDoseAmount: "2.8000", scheduledDoseUnit: "mg", actualDoseAmount: "2800", actualDoseUnit: "mcg", actualVolumeMl: "0.2000" };

describe("U-100 volume", () => {
  it.each([["10", "0.1"], ["20.5", "0.205"], ["0.01", "0.0001"], ["80", "0.8"], ["80.01", "0.8001"]])("converts %s syringe units exactly to %s mL and back", (units, ml) => {
    expect(syringeUnitsToMl(units)).toBe(ml);
    expect(mlToSyringeUnits(ml)).toBe(units);
  });
  it("rejects values that would be rounded by storage", () => {
    expect(() => syringeUnitsToMl("10.001")).toThrow();
    expect(() => mlToSyringeUnits("0.10001")).toThrow();
    expect(() => syringeUnitsToMl("0")).toThrow();
    expect(() => syringeUnitsToMl("-10")).toThrow();
    expect(formatSyringeVolume(null)).toBeNull();
    expect(formatSyringeVolume("0.1000")).toBe("10 U-100 units");
  });
  it("uses a same-cycle volume when medication dose and revision match", () => {
    expect(injectionVolumeDefault(event, previous)).toEqual({ volumeMl: "0.2000", source: "previous", doseChanged: false });
    expect(injectionVolumeDefault(event, { ...previous, cycleId: "other" }).volumeMl).toBeNull();
  });
  it("leaves volume empty after titration, revision, compound or actual-dose changes", () => {
    for (const changed of [
      { ...event, doseAmount: "3" }, { ...event, revisionId: "new-revision" }, { ...event, catalogueEntryId: "other" },
    ]) expect(injectionVolumeDefault(changed, previous, "14")).toEqual({ volumeMl: null, source: null, doseChanged: true });
    expect(injectionVolumeDefault(event, { ...previous, actualDoseAmount: "2500" }).volumeMl).toBeNull();
  });
  it("uses only a compatible saved concentration for a first volume, leaving missing data empty", () => {
    expect(injectionVolumeDefault(event, undefined)).toEqual({ volumeMl: null, source: null, doseChanged: false });
    expect(injectionVolumeDefault(event, undefined, "14")).toEqual({ volumeMl: "0.2", source: "preparation", doseChanged: false });
    expect(injectionVolumeDefault({ ...event, doseUnit: "IU" }, undefined, "14").volumeMl).toBeNull();
    expect(sameMedicationDose("1", "mg", "1000", "mcg")).toBe(true);
    expect(sameMedicationDose("1", "mg", "1", "IU")).toBe(false);
    expect(sameMedicationDose("400.5", "IU", "400.5000", "IU")).toBe(true);
  });
});

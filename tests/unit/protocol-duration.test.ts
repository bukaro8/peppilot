import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DoseDuration } from "@/components/protocol-titration/dose-duration";
import { calculateTimelineRanges, previewTimelineRanges } from "@/lib/protocol-titration/timeline";
import { getProtocolDraftAction } from "@/lib/member-protocol/draft-action";
import { validateMemberProtocolContent } from "@/lib/protocol-template/validation";

const step = { catalogueEntryId: "test", daysOfWeek: [1, 4], doseAmount: "62", doseUnit: "mg", frequency: "weekly" as const, intervalDays: null, startDay: 1, endDay: null, timeOfDay: null };

describe("dose duration", () => {
  it("allows an ongoing dose with no numeric duration", () => {
    expect(calculateTimelineRanges([{ duration: null, unit: "days" }], true)).toEqual([{ startDay: 1, endDay: null }]);
    expect(validateMemberProtocolContent({ name: "Ongoing TRT", description: null, durationDays: null, schedules: [step] }).success).toBe(true);
  });
  it("uses exact fixed days before an ongoing final dose", () => {
    const ranges = calculateTimelineRanges([{ duration: 10, unit: "days" }, { duration: null, unit: "days" }], true);
    expect(ranges).toEqual([{ startDay: 1, endDay: 10 }, { startDay: 11, endDay: null }]);
    expect(validateMemberProtocolContent({ name: "Titration test", description: null, durationDays: null, schedules: [{ ...step, endDay: 10 }, { ...step, startDay: 11 }] }).success).toBe(true);
  });
  it("never replaces a blank or invalid fixed duration with one day", () => {
    for (const duration of [Number(""), NaN, -1, 1.5, null]) {
      expect(previewTimelineRanges([{ duration, unit: "days" }])).toBeNull();
      expect(previewTimelineRanges([{ duration, unit: "days" }, { duration: null, unit: "days" }], true)).toBeNull();
    }
    expect(validateMemberProtocolContent({ name: "Invalid fixed", description: null, durationDays: 0, schedules: [step] }).success).toBe(false);
    expect(validateMemberProtocolContent({ name: "Invalid fixed", description: null, durationDays: 10, schedules: [step] }).success).toBe(false);
    expect(validateMemberProtocolContent({ name: "Invalid ongoing", description: null, durationDays: null, schedules: [step, { ...step, startDay: 2 }] }).success).toBe(false);
  });
  it("shows shared fixed/ongoing controls and requires days only for fixed doses", () => {
    const render = (ongoing: boolean, isFinal = true) => renderToStaticMarkup(createElement(DoseDuration, { days: ongoing ? "" : "1000", ongoing, isFinal, onDaysChange: vi.fn(), onOngoingChange: vi.fn() }));
    expect(render(true)).toContain("Duration of this dose");
    expect(render(true)).not.toContain('type="number"');
    expect(render(false)).toContain('value="1000"');
    expect(render(false)).toContain("required");
    expect(render(false, false)).not.toContain('value="ongoing"');
  });
  it("recalculates totals when switching back from ongoing to fixed", () => {
    const stages = [{ duration: 10, unit: "days" as const }, { duration: 15, unit: "days" as const }];
    expect(calculateTimelineRanges(stages).at(-1)?.endDay).toBe(25);
    expect(calculateTimelineRanges(stages, true).at(-1)?.endDay).toBeNull();
    expect(calculateTimelineRanges(stages).at(-1)?.endDay).toBe(25);
  });
});

describe("protocol draft primary action", () => {
  it("starts a first cycle and ignores unrelated cycles", () => {
    expect(getProtocolDraftAction("draft", [{ id: "other", sourceProtocolId: "other", status: "active" }])).toMatchObject({ label: "Start cycle", href: "/cycles/new?protocolId=draft", hasCycles: false });
  });
  it.each(["active", "paused"])("opens the %s cycle even when there are completed cycles", (status) => {
    expect(getProtocolDraftAction("draft", [{ id: "old", sourceProtocolId: "draft", status: "completed" }, { id: "live", sourceProtocolId: "draft", status }])).toMatchObject({ label: "View active cycle", href: "/cycles/live", hasCycles: true });
  });
  it.each(["completed", "cancelled"])("views the protocol after %s cycles", (status) => {
    expect(getProtocolDraftAction("draft", [{ id: "old", sourceProtocolId: "draft", status }])).toMatchObject({ label: "View protocol", href: "/protocols/draft", hasCycles: true });
  });
});

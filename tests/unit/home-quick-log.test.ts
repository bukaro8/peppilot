import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireActor: vi.fn().mockResolvedValue({ userId: "owner", role: "member" }),
  create: vi.fn(),
  createAsNeeded: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ requireActor: mocks.requireActor }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error("Redirect " + url); } }));
vi.mock("@/lib/injection/service", async importOriginal => ({ ...await importOriginal<typeof import("@/lib/injection/service")>(), createInjectionRecord: mocks.create, createAsNeededInjectionRecord: mocks.createAsNeeded }));

import { createInjectionRecordAction, createQuickInjectionRecordAction } from "@/app/injections/actions";
import { QuickInjectionForm } from "@/components/injection/quick-injection-form";
import { calculateInjectionSiteRotation } from "@/lib/injection/rotation";

beforeEach(() => { vi.clearAllMocks(); mocks.create.mockResolvedValue({ recordId: "new-record" }); mocks.createAsNeeded.mockResolvedValue({ recordId: "on-demand-record" }); });
const option = { id: "correct-occurrence", catalogueEntryId: "glow", cycleId: "correct-cycle", cycleName: "GLOW independent cycle", peptideName: "GLOW", date: "2026-12-20", doseAmount: "2.8", doseUnit: "mg", timeOfDay: "08:00", revisionId: "rev", scheduleStepId: "step" };
const rotation = { ...calculateInjectionSiteRotation({ asOfDate: "2026-12-20", candidateSiteIds: [], history: [] }), disabledSiteIds: [] };

describe("Quick Log from Home", () => {

  it("shows scheduled and as-needed options together and preserves the selected site", () => {
    const demand = { ...option, id: "as-needed:cycle:step", kind: "as_needed" as const, cycleId: "demand-cycle", cycleName: "Super Human Blend", doseAmount: "86.5" };
    const html = renderToStaticMarkup(createElement(QuickInjectionForm, {
      dashboardDate: "2026-12-20", initialOccurrenceId: demand.id, initialSiteId: "abdomen_left_upper",
      options: [option, demand], rotation, requestId: "00000000-0000-4000-8000-000000000001",
    }));
    expect(html).toContain("Scheduled for this day");
    expect(html).toContain("As needed · active cycles");
    expect(html).toContain("Super Human Blend");
    expect(html).toContain('name="occurrenceId" value=""');
    expect(html).toContain('name="asNeededCycleId" value="demand-cycle"');
    expect(html).toContain('name="asNeededStepId" value="step"');
    expect(html).toContain('name="injectionSiteId" value="abdomen_left_upper"');
    expect(html).toContain('name="actualDoseAmount" value="86.5"');
  });

  it("records the selected as-needed step through the existing service and returns to Injection Sites", async () => {
    const form = new FormData();
    form.set("asNeededCycleId", "demand-cycle");
    form.set("asNeededStepId", "selected-step");
    form.set("asNeededRequestId", "00000000-0000-4000-8000-000000000001");
    form.set("dashboardDate", "2026-12-20");
    form.set("peptideName", "Super Human Blend");
    form.set("injectionSiteId", "abdomen_left_upper");
    form.set("volumeUnit", "u100");
    form.set("syringeUnits", "10");
    await expect(createQuickInjectionRecordAction({ status: "idle" }, form)).rejects.toThrow("Redirect /injections?date=2026-12-20&recorded=Super%20Human%20Blend&celebration=injection%3Aon-demand-record#site-dashboard");
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.createAsNeeded).toHaveBeenCalledWith(
      { userId: "owner", role: "member" }, "demand-cycle",
      expect.objectContaining({ injectionSiteId: "abdomen_left_upper", actualVolumeMl: "0.1" }),
      { scheduleStepId: "selected-step", requestId: "00000000-0000-4000-8000-000000000001" },
    );
  });

  it("preselects the exact administration and preserves the scheduled dose and Home return context", () => {
    const html = renderToStaticMarkup(createElement(QuickInjectionForm, { dashboardDate: "2026-12-20", initialOccurrenceId: option.id, initialSiteId: null, options: [option, { ...option, id: "second", cycleId: "another-cycle" }], rotation, returnTo: "dashboard" }));
    expect(html).toContain('name="occurrenceId" value="correct-occurrence"');
    expect(html).toContain('name="actualDoseAmount" value="2.8"');
    expect(html).toContain('name="returnTo" value="dashboard"');
    expect(html).toContain("GLOW independent cycle");
  });

  it("prefills a known cycle volume and retains the shared map and grouped cards", () => {
    const html = renderToStaticMarkup(createElement(QuickInjectionForm, {
      dashboardDate: "2026-12-20", initialOccurrenceId: option.id, initialSiteId: "abdomen_left_upper",
      options: [option], rotation, volumeDefaults: { [option.id]: { volumeMl: "0.1", source: "previous", doseChanged: false } },
    }));
    expect(html).toContain('name="syringeUnits" value="10"');
    expect(html).toContain("Same as last injection");
    expect(html).toContain('href="#injection-group-chest"');
    expect(html).toContain('id="injection-group-back-arms"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).not.toContain("/injections/new?site=");
  });

  it("revalidates Home after the server saves and returns there only for the explicit Home context", async () => {
    const form = new FormData();
    form.set("occurrenceId", option.id);
    form.set("dashboardDate", "2026-12-20");
    form.set("returnTo", "dashboard");
    form.set("peptideName", "GLOW");
    await expect(createQuickInjectionRecordAction({ status: "idle" }, form)).rejects.toThrow("Redirect /dashboard?date=2026-12-20&recorded=GLOW");
    expect(mocks.create).toHaveBeenCalledWith({ userId: "owner", role: "member" }, option.id, expect.any(Object));
    expect(mocks.revalidate).toHaveBeenCalledWith("/dashboard");
    form.set("returnTo", "https://attacker.example");
    await expect(createQuickInjectionRecordAction({ status: "idle" }, form)).rejects.toThrow("Redirect /injections?date=2026-12-20&recorded=GLOW&celebration=injection%3Anew-record#site-dashboard");
  });

  it("stores U-100 volume in mL while keeping medication IU separate", async () => {
    const form = new FormData();
    form.set("occurrenceId", option.id);
    form.set("volumeUnit", "u100");
    form.set("syringeUnits", "10");
    form.set("actualDoseUnit", "IU");
    form.set("actualDoseAmount", "400");
    await expect(createQuickInjectionRecordAction({ status: "idle" }, form)).rejects.toThrow("Redirect");
    expect(mocks.create).toHaveBeenLastCalledWith(expect.any(Object), option.id,
      expect.objectContaining({ actualVolumeMl: "0.1", actualDoseUnit: "IU", actualDoseAmount: "400" }));
    form.set("syringeUnits", "10.001");
    mocks.create.mockClear();
    expect(await createQuickInjectionRecordAction({ status: "idle" }, form)).toMatchObject({ status: "error" });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("returns a saved skipped status to Home and gives no success on failure", async () => {
    const form = new FormData();
    form.set("dashboardDate", "2026-12-20");
    form.set("returnTo", "dashboard");
    form.set("status", "skipped");
    await expect(createInjectionRecordAction(option.id, { status: "idle" }, form)).rejects.toThrow("Redirect /dashboard?date=2026-12-20");
    const { InjectionRecordError } = await import("@/lib/injection/service");
    mocks.create.mockRejectedValueOnce(new InjectionRecordError("Already recorded", "conflict"));
    mocks.revalidate.mockClear();
    expect(await createQuickInjectionRecordAction({ status: "idle" }, form)).toEqual({ status: "error", message: "Already recorded" });
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});

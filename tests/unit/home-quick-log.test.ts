import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireActor: vi.fn().mockResolvedValue({ userId: "owner", role: "member" }),
  create: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ requireActor: mocks.requireActor }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error("Redirect " + url); } }));
vi.mock("@/lib/injection/service", async importOriginal => ({ ...await importOriginal<typeof import("@/lib/injection/service")>(), createInjectionRecord: mocks.create }));

import { createInjectionRecordAction, createQuickInjectionRecordAction } from "@/app/injections/actions";
import { QuickInjectionForm } from "@/components/injection/quick-injection-form";
import { calculateInjectionSiteRotation } from "@/lib/injection/rotation";

beforeEach(() => { vi.clearAllMocks(); mocks.create.mockResolvedValue({ recordId: "new-record" }); });
const option = { id: "correct-occurrence", catalogueEntryId: "glow", cycleId: "correct-cycle", cycleName: "GLOW independent cycle", peptideName: "GLOW", date: "2026-12-20", doseAmount: "2.8", doseUnit: "mg", timeOfDay: "08:00", revisionId: "rev", scheduleStepId: "step" };
const rotation = { ...calculateInjectionSiteRotation({ asOfDate: "2026-12-20", candidateSiteIds: [], history: [] }), disabledSiteIds: [] };

describe("Quick Log from Home", () => {
  it("preselects the exact administration and preserves the scheduled dose and Home return context", () => {
    const html = renderToStaticMarkup(createElement(QuickInjectionForm, { dashboardDate: "2026-12-20", initialOccurrenceId: option.id, initialSiteId: null, options: [option, { ...option, id: "second", cycleId: "another-cycle" }], rotation, returnTo: "dashboard" }));
    expect(html).toContain('name="occurrenceId" value="correct-occurrence"');
    expect(html).toContain('name="actualDoseAmount" value="2.8"');
    expect(html).toContain('name="returnTo" value="dashboard"');
    expect(html).toContain("GLOW independent cycle");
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
    await expect(createQuickInjectionRecordAction({ status: "idle" }, form)).rejects.toThrow("Redirect /injections?date=2026-12-20&recorded=GLOW#site-dashboard");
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

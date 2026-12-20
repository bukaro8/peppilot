import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { HomeDashboard } from "@/components/dashboard/home-dashboard";
import type { HomeDashboardData } from "@/lib/dashboard/service";
import { dashboardDate } from "@/lib/dashboard/service";
import type { DashboardInjectionAction, InjectionRecordRow } from "@/lib/injection/service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

function action(id: string, state: DashboardInjectionAction["state"] = "pending"): DashboardInjectionAction {
  return {
    event: { catalogueEntryId: "glow", cycleId: "cycle", cycleName: "GLOW cycle", date: "2026-12-20", doseAmount: "2.8000", doseUnit: "mg", id, peptideName: "GLOW", revisionId: "revision", scheduleStepId: "step", timeOfDay: "08:00" },
    record: state === "completed" || state === "skipped" || state === "missed" ? { id: "record-" + id, status: state } as InjectionRecordRow : null,
    state,
  };
}
function data(today = [action("first"), action("second", "completed")]): HomeDashboardData {
  return { volumeDefaults: {}, actions: { todayActions: today, overdueActions: [action("late", "overdue")], hasPendingActions: true, pendingCount: 2 }, activeCycles: [], upcomingDays: [{ date: "2026-12-21", events: [{ ...action("upcoming").event, date: "2026-12-21", doseUnit: "IU", doseAmount: "400.5" }] }] };
}
function render(value: HomeDashboardData) {
  return renderToStaticMarkup(createElement(HomeDashboard, { data: value, date: "2026-12-20", timezone: "Europe/London" }));
}

describe("Home dashboard", () => {
  it("puts today, actions, upcoming and cycles in priority order", () => {
    const html = render(data());
    const positions = ["Today&#x27;s injections", 'id="actions-heading"', 'id="upcoming-heading"', 'id="active-cycles-heading"'].map(text => html.indexOf(text));
    expect(positions.every(index => index >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(html).toContain("2.8");
    expect(html).toContain("400.5");
    expect(html).toContain("IU");
    expect(html).toContain("08:00");
    expect(html).toContain("GLOW cycle");
  });

  it("keeps completed and pending same-day administrations distinct and overdue items separate", () => {
    const html = render(data());
    expect(html).toContain("/injections/record-second");
    expect(html.match(/occurrence=first&amp;date=2026-12-20&amp;returnTo=dashboard"/g)).toHaveLength(1);
    expect(html).not.toContain("occurrence=second");
    expect(html).toContain("1 overdue");
    expect(html.match(/occurrence=late&amp;date=2026-12-20&amp;returnTo=dashboard"/g)).toHaveLength(1);
    expect(html).not.toContain("All today");
  });

  it("shows completion only when every administration is completed and keeps skipped records visible", () => {
    expect(render(data([action("one", "completed"), action("two", "completed")]))).toContain("injections are completed");
    const skipped = render(data([action("one", "completed"), action("two", "skipped")]));
    expect(skipped).not.toContain("injections are completed");
    expect(skipped).toContain("Skipped".toLowerCase());
    expect(skipped).toContain("/injections/record-two");
  });

  it("renders useful empty states and links without inventing actions", () => {
    const html = render({ volumeDefaults: {}, actions: { todayActions: [], overdueActions: [], pendingCount: 0, hasPendingActions: false }, activeCycles: [], upcomingDays: [] });
    expect(html).toContain("Nothing scheduled today");
    expect(html).toContain("No outstanding injection actions");
    expect(html).toContain("No injections scheduled in the next seven days");
    expect(html).toContain("Ready for your first cycle?");
    expect(html).not.toContain("Log injection");
    expect(html).toContain("/onboarding");
  });

  it("uses saved timezone at midnight and BST boundaries with the existing UTC server fallback", () => {
    expect(dashboardDate(new Date("2026-06-20T23:30:00Z"), "Europe/London")).toBe("2026-06-21");
    expect(dashboardDate(new Date("2026-12-20T00:30:00Z"), "America/Los_Angeles")).toBe("2026-12-19");
    expect(dashboardDate(new Date("2026-03-29T23:30:00Z"), "Europe/London")).toBe("2026-03-30");
    expect(dashboardDate(new Date("2026-10-25T23:30:00Z"), "Europe/London")).toBe("2026-10-25");
    expect(dashboardDate(new Date("2026-12-20T00:30:00Z"), null, "bad")).toBe("2026-12-20");
  });
});

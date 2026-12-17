import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { injectionSites, injectionSiteGroups, injectionSiteGroupFor, resolveDisabledInjectionSites, siteGroupSectionId } from "@/lib/injection/sites";
import { mapNavigationRegions, mapRegionGroup, revealSiteGroup } from "@/lib/injection/map-navigation";
import { calculateInjectionSiteRotation } from "@/lib/injection/rotation";
import { InjectionSiteGroups } from "@/components/injection/site-groups";
import { BodyMap } from "@/components/injection/body-map";

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe("optional chest and body groups", () => {
  it("keeps chest off without explicit opt-in, including existing disabled preferences", () => {
    expect(resolveDisabledInjectionSites([])).toEqual(["chest_left", "chest_right"]);
    expect(resolveDisabledInjectionSites([{ injectionSiteId: "upper_arm_left", isEnabled: false }, { injectionSiteId: "chest_left", isEnabled: true }])).toEqual(["upper_arm_left", "chest_right"]);
  });
  it("renders both chest preferences unchecked until explicitly enabled", async () => {
    const { InjectionSitePreferencesForm } = await import("@/components/injection/site-preferences-form");
    const html = renderToStaticMarkup(createElement(InjectionSitePreferencesForm, { disabledSiteIds: ["chest_left", "chest_right"] }));
    for (const id of ["chest_left", "chest_right"]) {
      const input = html.match(new RegExp(`<input[^>]*value="${id}"[^>]*>`))?.[0];
      expect(input).toBeDefined();
      expect(input).not.toContain("checked");
    }
  });
  it("partitions all sixteen sites once into five anatomical groups, retaining lower thighs", () => {
    expect(injectionSiteGroups.map(g => g.label)).toEqual(["Chest", "Abdomen", "Flanks", "Legs", "Back & Arms"]);
    const ids = injectionSiteGroups.flatMap(g => [...g.siteIds]);
    expect(ids).toHaveLength(16);
    expect(new Set(ids)).toEqual(new Set(injectionSites.map(s => s.id)));
    expect(injectionSiteGroups[1].siteIds).toEqual(["abdomen_left_upper", "abdomen_right_upper", "abdomen_left_lower", "abdomen_right_lower"]);
    expect(injectionSiteGroups[3].siteIds).toEqual(["thigh_left_upper", "thigh_right_upper", "thigh_left_lower", "thigh_right_lower"]);
    for (const region of mapNavigationRegions) expect(mapRegionGroup(region.siteId)).toBe(injectionSiteGroupFor(region.siteId));
  });
  it("shows only enabled site cards, with a settings route for empty groups", () => {
    const rotation = { ...calculateInjectionSiteRotation({ asOfDate: "2026-12-17", candidateSiteIds: ["chest_left"], history: [] }), disabledSiteIds: injectionSites.filter(s => s.id !== "chest_left").map(s => s.id) };
    const html = renderToStaticMarkup(createElement(InjectionSiteGroups, { date: "2026-12-17", rotation }));
    expect(html).toContain('/injections/new?site=chest_left&amp;date=2026-12-17');
    expect(html).not.toContain('/injections/new?site=chest_right');
    expect(html).toContain("1 enabled");
    expect(html).toContain('/account#injection-sites');
    expect(html).toContain(`id="${siteGroupSectionId("chest")}"`);
  });
  it("provides group navigation, including disabled regions, without a logging link", () => {
    const rotation = { ...calculateInjectionSiteRotation({ asOfDate: "2026-12-17", candidateSiteIds: [], history: [] }), disabledSiteIds: injectionSites.map(s => s.id) };
    const html = renderToStaticMarkup(createElement(BodyMap, { rotation, readOnly: true, navigation: true, value: null, onChange: () => undefined }));
    expect(html).toContain('href="#injection-group-chest"');
    expect(html).toContain('href="#injection-group-back-arms"');
    expect(html).toContain('Left chest: disabled');
    expect(html).not.toContain('/injections/new');
    expect(html).not.toContain('name="injectionSiteId"');
    expect(html).toContain('min-h-11 min-w-11');
  });
  it.each([false, true])("opens and focuses the group before scrolling (reduced motion: %s)", reduced => {
    vi.useFakeTimers();
    const focus = vi.fn(), scrollIntoView = vi.fn(), add = vi.fn(), remove = vi.fn();
    class Details { open = false; querySelector() { return { focus }; } scrollIntoView = scrollIntoView; classList = { add, remove }; }
    const section = new Details();
    vi.stubGlobal("HTMLDetailsElement", Details);
    vi.stubGlobal("document", { getElementById: vi.fn(() => section) });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: reduced }) });
    expect(revealSiteGroup("chest")).toBe(true);
    expect(section.open).toBe(true);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: reduced ? "instant" : "smooth", block: "start" });
    expect(add).toHaveBeenCalledWith("site-group-target");
    vi.advanceTimersByTime(1600);
    expect(remove).toHaveBeenCalledWith("site-group-target");
  });
});

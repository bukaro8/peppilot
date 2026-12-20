import { regionBounds } from "./body-map-layout";
import { injectionSiteGroups, injectionSiteGroupFor, siteGroupSectionId, type InjectionSiteGroupId, type InjectionSiteId } from "./sites";

const [chest, abdomen, , legs] = injectionSiteGroups;
const regions = [
  { label: "Chest", view: "front", sites: chest.siteIds },
  { label: "Abdomen", view: "front", sites: abdomen.siteIds },
  { label: "Left flank", view: "front", sites: ["love_handle_left"] },
  { label: "Right flank", view: "front", sites: ["love_handle_right"] },
  { label: "Legs", view: "front", sites: legs.siteIds },
  { label: "Left upper arm", view: "rear", sites: ["upper_arm_left"] },
  { label: "Right upper arm", view: "rear", sites: ["upper_arm_right"] },
  { label: "Buttocks", view: "rear", sites: ["upper_buttock_left", "upper_buttock_right"] },
] satisfies { label: string; view: "front" | "rear"; sites: readonly [InjectionSiteId, ...InjectionSiteId[]] }[];
export const mapNavigationRegions = regions.map(({ label, view, sites }) => ({
  label,
  view,
  siteId: sites[0],
  bounds: regionBounds(sites),
}));

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
export function revealSiteGroup(groupId: InjectionSiteGroupId) {
  const section = document.getElementById(siteGroupSectionId(groupId));
  if (!section) return false;
  if (section instanceof HTMLDetailsElement) section.open = true;
  let parent = section.parentElement;
  while (parent) {
    if (parent instanceof HTMLDetailsElement) parent.open = true;
    parent = parent.parentElement;
  }
  section.querySelector("summary")?.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  clearTimeout(timers.get(section));
  section.classList.add("site-group-target");
  timers.set(section, setTimeout(() => section.classList.remove("site-group-target"), 1600));
  return true;
}
export function mapRegionGroup(siteId: InjectionSiteId) { return injectionSiteGroupFor(siteId); }

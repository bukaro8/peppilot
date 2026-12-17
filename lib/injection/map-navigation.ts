import { injectionSiteGroupFor, siteGroupSectionId, type InjectionSiteGroupId, type InjectionSiteId } from "./sites";

export const mapNavigationRegions = [
  { siteId: "chest_left", label: "Chest", view: "front", left: "50%", top: "23%", width: "36%", height: "10%" },
  { siteId: "abdomen_left_upper", label: "Abdomen", view: "front", left: "50%", top: "38%", width: "32%", height: "18%" },
  { siteId: "love_handle_left", label: "Left flank", view: "front", left: "26%", top: "39%", width: "12%", height: "12%" },
  { siteId: "love_handle_right", label: "Right flank", view: "front", left: "74%", top: "39%", width: "12%", height: "12%" },
  { siteId: "thigh_left_upper", label: "Legs", view: "front", left: "50%", top: "67%", width: "40%", height: "22%" },
  { siteId: "upper_arm_left", label: "Left upper arm", view: "rear", left: "25%", top: "28%", width: "16%", height: "12%" },
  { siteId: "upper_arm_right", label: "Right upper arm", view: "rear", left: "75%", top: "28%", width: "16%", height: "12%" },
  { siteId: "upper_buttock_left", label: "Buttocks", view: "rear", left: "50%", top: "47%", width: "34%", height: "11%" },
] as const satisfies readonly { siteId: InjectionSiteId; label: string; view: "front" | "rear"; left: string; top: string; width: string; height: string }[];

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
export function revealSiteGroup(groupId: InjectionSiteGroupId) {
  const section = document.getElementById(siteGroupSectionId(groupId));
  if (!section) return false;
  if (section instanceof HTMLDetailsElement) section.open = true;
  section.querySelector("summary")?.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  clearTimeout(timers.get(section));
  section.classList.add("site-group-target");
  timers.set(section, setTimeout(() => section.classList.remove("site-group-target"), 1600));
  return true;
}
export function mapRegionGroup(siteId: InjectionSiteId) { return injectionSiteGroupFor(siteId); }

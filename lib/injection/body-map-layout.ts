import type { InjectionSiteId } from "./sites";

type MapBounds = { left: number; top: number; width: number; height: number };

// Percentages measured against each half of the mannequin artwork.
export const bodyMapMarkers = {
  chest_left: { left: 42.5, top: 23.5, width: 14, height: 6, short: "6L" },
  chest_right: { left: 62.5, top: 23.5, width: 14, height: 6, short: "6R" },
  abdomen_left_upper: { left: 45, top: 32.5, width: 11, height: 5.5, short: "1LU" },
  abdomen_right_upper: { left: 60, top: 32.5, width: 11, height: 5.5, short: "1RU" },
  abdomen_left_lower: { left: 45, top: 40, width: 11, height: 5.5, short: "1LL" },
  abdomen_right_lower: { left: 60, top: 40, width: 11, height: 5.5, short: "1RL" },
  love_handle_left: { left: 37, top: 36.8, width: 5.5, height: 6.5, short: "2L" },
  love_handle_right: { left: 68, top: 36.8, width: 5.5, height: 6.5, short: "2R" },
  thigh_left_upper: { left: 41, top: 52.5, width: 12, height: 6, short: "3LU" },
  thigh_right_upper: { left: 63, top: 52.5, width: 12, height: 6, short: "3RU" },
  thigh_left_lower: { left: 39.5, top: 60.5, width: 11, height: 5.5, short: "3LL" },
  thigh_right_lower: { left: 65, top: 60.5, width: 11, height: 5.5, short: "3RL" },
  upper_arm_left: { left: 22.5, top: 28.5, width: 8, height: 6.5, short: "4L" },
  upper_arm_right: { left: 73, top: 28.5, width: 8, height: 6.5, short: "4R" },
  upper_buttock_left: { left: 39, top: 46, width: 14, height: 6.5, short: "5L" },
  upper_buttock_right: { left: 56.5, top: 46, width: 14, height: 6.5, short: "5R" },
} satisfies Record<InjectionSiteId, MapBounds & { short: string }>;

export function regionBounds(siteIds: readonly InjectionSiteId[]) {
  const markers = siteIds.map(id => bodyMapMarkers[id]);
  const left = Math.min(...markers.map(marker => marker.left - marker.width / 2));
  const right = Math.max(...markers.map(marker => marker.left + marker.width / 2));
  const top = Math.min(...markers.map(marker => marker.top - marker.height / 2));
  const bottom = Math.max(...markers.map(marker => marker.top + marker.height / 2));
  return {
    left: (left + right) / 2,
    top: (top + bottom) / 2,
    width: right - left,
    height: bottom - top,
  };
}

export function boundsStyle({ left, top, width, height }: MapBounds) {
  return { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` };
}

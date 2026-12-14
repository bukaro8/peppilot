import { validTimezone } from "@/lib/profile/timezone";

type LabelBox = { left: number; top: number; width: number; rotate: number };
type Pose = { file: string; width: number; height: number; description: string; labelBox: LabelBox | null };
export const vialyPoses = {
  welcome: { file: "Cheerful Vialy Mascot Waving-1.png", width: 1193, height: 1318, description: "Vialy, a friendly purple-capped vial, waving hello", labelBox: { left: 49, top: 60.7, width: 31, rotate: -3 } },
  wave: { file: "Cheerful Purple Medicine Vial Mascot-1.png", width: 1254, height: 1254, description: "Vialy smiling and waving", labelBox: { left: 50, top: 60, width: 30, rotate: -4 } },
  confident: { file: "Cheerful Purple-Capped Medicine Vial Mascot-2.png", width: 1178, height: 1335, description: "Vialy smiling with both thumbs raised", labelBox: { left: 50, top: 62, width: 32, rotate: 0 } },
  thumbsUp: { file: "Cheerful Vialy Giving Two Thumbs Up-3.png", width: 1199, height: 1312, description: "Vialy giving two cheerful thumbs up", labelBox: { left: 51, top: 62, width: 32, rotate: -3 } },
  celebrate: { file: "Cheerful Jumping Medicine Vial Mascot-4.png", width: 1208, height: 1302, description: "Vialy jumping with joy", labelBox: { left: 49, top: 57, width: 30, rotate: -6 } },
  peek: { file: "Cheeky Vialy Peeking Out-4.png", width: 1199, height: 1312, description: "Vialy playfully peeking around a corner", labelBox: null },
  heart: { file: "Heartwarming Medicine Vial Mascot-6.png", width: 1136, height: 1385, description: "Vialy making a heart with both hands", labelBox: null },
  playful: { file: "Playful Winking Medicine Vial Mascot-5.png", width: 1199, height: 1312, description: "Vialy leaning playfully with a wink", labelBox: null },
  wink: { file: "Winking Glass Medicine Vial Mascot-3.png", width: 1254, height: 1254, description: "Vialy sitting with a friendly wink", labelBox: null },
  relaxed: { file: "Zen Vial Character in Meditation-2.png", width: 1247, height: 1261, description: "Vialy sitting peacefully with eyes closed", labelBox: null },
} satisfies Record<string, Pose>;
export type VialyPose = keyof typeof vialyPoses;

export function vialyLabel(label?: string) {
  const value = label?.normalize("NFKC").replace(/\s+/g, " ").trim();
  return value && !/trt[\s_-]*clinic/i.test(value) ? value : undefined;
}
export function vialyImagePath(pose: VialyPose) {
  return `/images/mascot/${encodeURIComponent(vialyPoses[pose].file)}`;
}
export type GreetingPeriod = "morning" | "afternoon" | "evening";
export function vialyGreetingPeriod(now: Date, timezone?: string | null): GreetingPeriod {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: validTimezone(timezone) ? timezone : "UTC", hour: "numeric", hourCycle: "h23" }).format(now));
  return hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 18 ? "afternoon" : "evening";
}

export const vialyContexts = {
  welcome: "welcome", success: "thumbsUp", celebration: "celebrate",
  empty: "wink", journal: "relaxed", protocols: "confident", cycles: "peek",
  encouragement: "playful",
} as const satisfies Record<string, VialyPose>;
export type VialyContext = keyof typeof vialyContexts;
export function resolveVialyPose(pose: unknown): VialyPose {
  return typeof pose === "string" && Object.hasOwn(vialyPoses, pose) ? pose as VialyPose : "welcome";
}
export function calendarVialyState(states: string[], date: string, today: string) {
  if (!states.length) return "empty";
  return date <= today && states.every(state => state === "completed") ? "complete" : null;
}
// Browser-local acknowledgement only; eligibility is supplied from owner-scoped server records.
export function claimFirstInjection(storage: Pick<Storage, "getItem" | "setItem">, userId: string, completedCount: number) {
  if (completedCount !== 1) return false;
  const key = `peppilot:vialy:first-injection:${userId}`;
  try { if (storage.getItem(key)) return false; storage.setItem(key, "seen"); return true; }
  catch { return false; }
}

// Prefer the compound portion of an approved/private protocol title, without rewriting names.
export function shortVialyLabel(value?: string) {
  return vialyLabel(value)?.split(/\s+[—–]\s+/)[0].trim();
}

export type VialyCardContext = "cycle" | "calendar" | "injection" | "library" | "draft";
const cardPoses = { cycle: "confident", calendar: "wave", injection: "welcome", library: "welcome", draft: "wave" } as const satisfies Record<VialyCardContext, VialyPose>;
// Stable pseudo-random selection avoids changing images on rerenders or hydration.
export function vialyVariantPose(key: string): VialyPose {
  let hash = 2166136261;
  for (const character of key) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619) >>> 0;
  const poses = Object.keys(vialyPoses) as VialyPose[];
  return poses[hash % poses.length];
}
export function cardVialyPose(context: VialyCardContext, status?: string, variantKey?: string): VialyPose {
  if (status === "completed") return "thumbsUp";
  if (["missed", "overdue", "skipped", "cancelled", "paused"].includes(status ?? "")) return "relaxed";
  if (variantKey && ["library", "draft", "cycle"].includes(context)) return vialyVariantPose(variantKey);
  return cardPoses[context];
}
export function cardVialyLabel(label?: string, dense = false) {
  const short = shortVialyLabel(label);
  // Keep labels readable at card size by displaying the first four characters.
  return !dense && short ? Array.from(short).slice(0, 4).join("") : undefined;
}

// Distribute visible protocol cards evenly: each run of ten uses all ten images.
export function vialyRotatingPose(index: number): VialyPose {
  const poses = Object.keys(vialyPoses) as VialyPose[];
  return poses[((index % poses.length) + poses.length) % poses.length];
}

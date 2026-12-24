import { resolveVialyPose, vialyPoses, type VialyPose } from "./vialy";

const seen = new Set<string>();

export function withSuccessCelebration(href: string, eventId: string = crypto.randomUUID()) {
  const [path, hash] = href.split("#", 2);
  return `${path}${path.includes("?") ? "&" : "?"}celebration=${encodeURIComponent(eventId)}${hash ? `#${hash}` : ""}`;
}

export function claimSuccessCelebration(storage: Pick<Storage, "getItem" | "setItem"> | null, eventId: string) {
  if (!/^[\w:-]{1,180}$/.test(eventId) || seen.has(eventId)) return false;
  const key = `peppilot:vialy:success:${eventId}`;
  seen.add(eventId);
  try {
    if (storage?.getItem(key)) return false;
    storage?.setItem(key, "seen");
  } catch {
    // The in-memory claim and consumed URL still prevent duplicate effects.
  }
  return true;
}


let previousPose: VialyPose | undefined;

export function randomSuccessPose(fallback: VialyPose) {
  const choices = (Object.keys(vialyPoses) as VialyPose[]).filter(pose => pose !== previousPose);
  const selected = choices[Math.floor(Math.random() * choices.length)] ?? resolveVialyPose(fallback);
  previousPose = selected;
  return selected;
}

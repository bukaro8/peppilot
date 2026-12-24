import Image from "next/image";
import { vialyImagePath, vialyLabel, vialyPoses, resolveVialyPose, type VialyPose } from "@/lib/mascot/vialy";

const sizes = { celebration: { className: "w-48 min-[360px]:w-56 sm:w-64", sizes: "(min-width: 640px) 256px, (min-width: 360px) 224px, 192px" }, card: { className: "w-18", sizes: "72px" }, small: { className: "w-16", sizes: "64px" }, medium: { className: "w-24 sm:w-28", sizes: "(min-width: 640px) 112px, 96px" }, hero: { className: "w-40 min-[360px]:w-48 sm:w-64 lg:w-80", sizes: "(min-width: 1024px) 320px, (min-width: 640px) 256px, (min-width: 360px) 192px, 160px" }, large: { className: "w-32 sm:w-40", sizes: "(min-width: 640px) 160px, 128px" } };
export function Vialy({ pose = "welcome", size = "medium", label, description, decorative = false, priority = false, animated = false, animation = "entrance", onLoad, onError }: {
  onLoad?: () => void; onError?: () => void;
  pose?: VialyPose; size?: keyof typeof sizes; label?: string; description?: string; decorative?: boolean; priority?: boolean; animated?: boolean; animation?: "entrance" | "bounce";
}) {
  const resolvedPose = resolveVialyPose(pose);
  const art = vialyPoses[resolvedPose];
  const safeLabel = art.labelBox ? vialyLabel(label) : undefined;
  return <figure className={`pointer-events-none relative m-0 shrink-0 [container-type:inline-size] ${sizes[size].className} ${animated ? (animation === "bounce" ? "vialy-bounce" : "vialy-greet") : ""}`} style={{ aspectRatio: `${art.width} / ${art.height}` }}>
    <Image onLoad={onLoad} onError={onError} preload={priority} src={vialyImagePath(resolvedPose)} alt={decorative ? "" : `${description ?? art.description}${safeLabel ? `, labelled ${safeLabel}` : ""}.`} fill sizes={sizes[size].sizes} className="object-contain" />
    {safeLabel && art.labelBox && <span aria-hidden="true" title={safeLabel} className="absolute block -translate-x-1/2 -translate-y-1/2 truncate text-center font-extrabold leading-tight text-[#392359]" style={{ left: `${art.labelBox.left}%`, top: `${art.labelBox.top}%`, width: `${art.labelBox.width}%`, rotate: `${art.labelBox.rotate}deg`, fontSize: "clamp(6px, 7cqw, 12px)" }}>{safeLabel}</span>}
  </figure>;
}

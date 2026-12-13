import Image from "next/image";
import { vialyImagePath, vialyLabel, vialyPoses, type VialyPose } from "@/lib/mascot/vialy";

const sizes = { small: { className: "w-16", sizes: "64px" }, medium: { className: "w-24 sm:w-28", sizes: "(min-width: 640px) 112px, 96px" }, large: { className: "w-32 sm:w-40", sizes: "(min-width: 640px) 160px, 128px" } };
export function Vialy({ pose = "welcome", size = "medium", label, animated = false }: {
  pose?: VialyPose; size?: keyof typeof sizes; label?: string; animated?: boolean;
}) {
  const art = vialyPoses[pose];
  const safeLabel = art.labelBox ? vialyLabel(label) : undefined;
  return <figure className={`pointer-events-none relative m-0 shrink-0 [container-type:inline-size] ${sizes[size].className} ${animated ? "vialy-greet" : ""}`} style={{ aspectRatio: `${art.width} / ${art.height}` }}>
    <Image src={vialyImagePath(pose)} alt={`${art.description}${safeLabel ? `, labelled ${safeLabel}` : ""}.`} fill sizes={sizes[size].sizes} className="object-contain" />
    {safeLabel && art.labelBox && <span aria-hidden="true" title={safeLabel} className="absolute block -translate-x-1/2 -translate-y-1/2 truncate text-center font-extrabold leading-tight text-[#392359]" style={{ left: `${art.labelBox.left}%`, top: `${art.labelBox.top}%`, width: `${art.labelBox.width}%`, rotate: `${art.labelBox.rotate}deg`, fontSize: "clamp(6px, 7cqw, 12px)" }}>{safeLabel}</span>}
  </figure>;
}

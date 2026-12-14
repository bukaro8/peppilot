import type { ReactNode } from "react";
import { Vialy } from "./vialy";
import { shortVialyLabel, vialyContexts, vialyVariantPose } from "@/lib/mascot/vialy";

/** One mascot per summary, outside schedules, editors and safety notices. */
export function VialyProtocolHeading({ children, label, showMascot = true }: { children: ReactNode; label?: string; showMascot?: boolean }) {
  return <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0 flex-1 basis-44 break-words">{children}</div>{showMascot && <Vialy pose={label ? vialyVariantPose(shortVialyLabel(label) ?? label) : vialyContexts.protocols} size="medium" label={shortVialyLabel(label)} />}</div>;
}

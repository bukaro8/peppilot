import type { ReactNode } from "react";
import { Vialy } from "./vialy";
import { vialyContexts, shortVialyLabel, type VialyPose } from "@/lib/mascot/vialy";

export function VialySuccess({ children, label, pose = vialyContexts.success }: { children: ReactNode; label?: string; pose?: VialyPose }) {
  return <div role="status" className="flex items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2 text-sm leading-6 text-secondary-foreground">
    <Vialy pose={pose} size={label ? "medium" : "small"} label={shortVialyLabel(label)} animated animation={pose === vialyContexts.celebration ? "bounce" : "entrance"} />
    <p className="min-w-0 flex-1 break-words">{children}</p>
  </div>;
}

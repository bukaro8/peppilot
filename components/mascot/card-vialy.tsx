import type { ReactNode } from "react";
import { Vialy } from "./vialy";
import { cardVialyPose, vialyRotatingPose, cardVialyLabel, shortVialyLabel, type VialyCardContext } from "@/lib/mascot/vialy";

/** An in-flow, non-interactive slot: never covers titles, badges or controls. */
export function CardVialy({ context, status, label, variantKey, variantIndex, dense = false }: {
  context: VialyCardContext; status?: string; label?: string; variantKey?: string; variantIndex?: number; dense?: boolean;
}) {
  return <div aria-hidden="true" className={`pointer-events-none block shrink-0 self-center ${dense ? "w-8 [&>figure]:w-8" : "w-18"}`}>
    <Vialy pose={variantIndex !== undefined ? vialyRotatingPose(variantIndex) : cardVialyPose(context, status, variantKey ?? shortVialyLabel(label))} size="card" label={cardVialyLabel(label, dense)} decorative />
  </div>;
}

export function CardVialyRow({ children, ...props }: Parameters<typeof CardVialy>[0] & { children: ReactNode }) {
  return <div className="flex min-w-0 items-center justify-between gap-3"><div className="min-w-0 flex-1 break-words">{children}</div><CardVialy {...props} /></div>;
}

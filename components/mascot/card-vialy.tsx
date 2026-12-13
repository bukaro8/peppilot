import type { ReactNode } from "react";
import { Vialy } from "./vialy";
import { cardVialyPose, cardVialyLabel, type VialyCardContext } from "@/lib/mascot/vialy";

/** An in-flow, non-interactive slot: never covers titles, badges or controls. */
export function CardVialy({ context, status, label, dense = false }: {
  context: VialyCardContext; status?: string; label?: string; dense?: boolean;
}) {
  return <div aria-hidden="true" className={`pointer-events-none block shrink-0 self-center ${dense ? "w-8 [&>figure]:w-8" : "w-18"}`}>
    <Vialy pose={cardVialyPose(context, status)} size="card" label={cardVialyLabel(label, dense)} decorative />
  </div>;
}

export function CardVialyRow({ children, ...props }: Parameters<typeof CardVialy>[0] & { children: ReactNode }) {
  return <div className="flex min-w-0 items-center justify-between gap-3"><div className="min-w-0 flex-1 break-words">{children}</div><CardVialy {...props} /></div>;
}

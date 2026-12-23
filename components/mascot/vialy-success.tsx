"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Vialy } from "./vialy";
import { vialyContexts, shortVialyLabel, type VialyPose } from "@/lib/mascot/vialy";
import { claimSuccessCelebration } from "@/lib/mascot/success-celebration";

const confetti = [
  [-28, -22, -70], [-14, -32, 35], [12, -30, -35], [28, -18, 75],
  [-31, 5, 65], [-19, 20, -40], [20, 19, 45], [31, 3, -65],
];

export function VialySuccess({ children, label, pose = vialyContexts.success, celebrationId }: {
  children: ReactNode; label?: string; pose?: VialyPose; celebrationId?: string;
}) {
  const notification = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = notification.current;
    if (!element || !celebrationId) return;
    let frame = 0;
    function play() {
      frame = requestAnimationFrame(() => {
        let storage: Storage | null = null;
        try { storage = sessionStorage; } catch { /* Optional browser storage. */ }
        if (!claimSuccessCelebration(storage, celebrationId!)) return;
        const url = new URL(window.location.href);
        if (url.searchParams.get("celebration") === celebrationId) {
          url.searchParams.delete("celebration");
          // Preserve Next's history state and the destination's other flags/hash.
          try { window.history.replaceState(window.history.state, "", url); } catch { /* The stored claim still prevents replays. */ }
        }
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          element!.classList.add("vialy-success-celebrate");
        }
      });
    }
    const image = element.querySelector("img");
    if (image?.complete && image.naturalWidth > 0) play();
    else image?.addEventListener("load", play, { once: true });
    function finish(event: AnimationEvent) {
      if (event.animationName === "vialy-success-float") element!.classList.remove("vialy-success-celebrate");
    }
    element.addEventListener("animationend", finish);
    return () => {
      cancelAnimationFrame(frame);
      image?.removeEventListener("load", play);
      element.removeEventListener("animationend", finish);
      element.classList.remove("vialy-success-celebrate");
    };
  }, [celebrationId]);

  return <div ref={notification} role="status" className="flex min-w-0 items-center gap-3 rounded-xl bg-secondary/70 px-3 py-2 text-sm leading-6 text-secondary-foreground">
    <div aria-hidden="true" className="pointer-events-none relative shrink-0">
      <div className="vialy-success-mascot"><Vialy pose={pose} size="small" label={shortVialyLabel(label)} decorative /></div>
      {confetti.map(([x, y, turn], index) => <span key={index} className="vialy-success-confetti" style={{ "--confetti-x": `${x}px`, "--confetti-y": `${y}px`, "--confetti-turn": `${turn}deg` } as CSSProperties} />)}
    </div>
    <Check aria-hidden="true" className="size-5 shrink-0 text-[color:var(--positive-ink)]" />
    <p className="min-w-0 flex-1 break-words">{children}</p>
  </div>;
}

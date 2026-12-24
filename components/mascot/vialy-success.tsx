"use client";

import { Check } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Vialy } from "./vialy";
import { vialyContexts, shortVialyLabel, resolveVialyPose, type VialyPose } from "@/lib/mascot/vialy";
import { claimSuccessCelebration, randomSuccessPose } from "@/lib/mascot/success-celebration";

const confetti = [
  [-112, -58, -75], [-78, -112, 45], [-25, -136, -35], [42, -128, 65],
  [99, -85, -55], [116, -10, 80], [-104, 35, 55], [-63, 91, -45],
  [29, 110, 75], [95, 62, -65],
];
type Celebration = { id: string; pose: VialyPose; ready: boolean; imageFailed: boolean };

export function VialySuccess({ children, label, pose = vialyContexts.success, celebrationId }: {
  children: ReactNode; label?: string; pose?: VialyPose; celebrationId?: string;
}) {
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const fallbackPose = resolveVialyPose(pose);

  useEffect(() => {
    if (!celebrationId) return;
    const frame = requestAnimationFrame(() => {
      let storage: Storage | null = null;
      try { storage = sessionStorage; } catch { /* Optional browser storage. */ }
      if (!claimSuccessCelebration(storage, celebrationId)) return;
      const url = new URL(window.location.href);
      if (url.searchParams.get("celebration") === celebrationId) {
        url.searchParams.delete("celebration");
        try { window.history.replaceState(window.history.state, "", url); } catch { /* The stored claim still prevents replays. */ }
      }
      setCelebration({ id: celebrationId, pose: randomSuccessPose(fallbackPose), ready: false, imageFailed: false });
    });
    return () => cancelAnimationFrame(frame);
  }, [celebrationId, fallbackPose]);

  const eventId = celebration?.id;
  const ready = celebration?.ready;
  useEffect(() => {
    if (!eventId || !ready) return;
    // Also dismiss the static reduced-motion confirmation if no animation runs.
    const timer = setTimeout(() => setCelebration(current => current?.id === eventId ? null : current), 1000);
    return () => clearTimeout(timer);
  }, [eventId, ready]);

  if (!celebration) return null;
  const currentId = celebration.id;
  function imageLoaded() {
    setCelebration(current => current?.id === currentId ? { ...current, ready: true } : current);
  }
  function imageError() {
    setCelebration(current => {
      if (current?.id !== currentId) return current;
      if (current.pose !== fallbackPose) return { ...current, pose: fallbackPose };
      return { ...current, imageFailed: true, ready: true };
    });
  }

  return createPortal(
    <div key={currentId} role="status" aria-live="polite" aria-atomic="true"
      className={`vialy-success-overlay ${celebration.ready ? "vialy-success-ready" : ""}`}
      onAnimationEnd={event => {
        if (event.target === event.currentTarget && event.animationName === "vialy-success-overlay") {
          setCelebration(current => current?.id === currentId ? null : current);
        }
      }}>
      <div className="vialy-success-stage">
        {!celebration.imageFailed ? <div aria-hidden="true" className="vialy-success-art">
          <div className="vialy-success-mascot">
            <Vialy pose={celebration.pose} size="celebration" label={shortVialyLabel(label)} decorative priority onLoad={imageLoaded} onError={imageError} />
          </div>
          {confetti.map(([x, y, turn], index) => <span key={index} className="vialy-success-confetti" style={{ "--confetti-x": `${x}px`, "--confetti-y": `${y}px`, "--confetti-turn": `${turn}deg` } as CSSProperties} />)}
        </div> : null}
        <div className="flex max-w-full items-center gap-3 rounded-2xl border border-primary/15 bg-background/95 px-5 py-4 text-left text-sm font-semibold leading-6 text-foreground shadow-xl sm:text-base">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full status-positive text-[color:var(--positive-ink)]"><Check className="size-5" /></span>
          <p className="min-w-0 break-words">{children}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

"use client";
import { useEffect, useState } from "react";
import { claimFirstInjection } from "@/lib/mascot/vialy";
import { VialySuccess } from "./vialy-success";

export function VialyMilestone({ userId, completedCount }: { userId: string; completedCount: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // Defer claiming until mount has survived React's effect replay.
    const frame = requestAnimationFrame(() => {
      try { if (claimFirstInjection(localStorage, userId, completedCount)) setVisible(true); } catch { /* Storage unavailable: omit decoration. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [userId, completedCount]);
  return visible ? <div className="mb-4"><VialySuccess>First injection recorded. Your tracking history has begun.</VialySuccess></div> : null;
}

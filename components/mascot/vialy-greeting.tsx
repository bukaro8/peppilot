"use client";

import { useSyncExternalStore } from "react";
import { detectTimezone } from "@/lib/profile/timezone";
import { vialyGreetingPeriod, type GreetingPeriod } from "@/lib/mascot/vialy";
import { Vialy } from "./vialy";

function subscribe(callback: () => void) {
  const timer = setInterval(callback, 60_000);
  window.addEventListener("focus", callback);
  return () => { clearInterval(timer); window.removeEventListener("focus", callback); };
}
const poses = { morning: "welcome", afternoon: "playful", evening: "relaxed" } as const;
export function VialyGreeting({ timezone, initialPeriod, dateLabel }: { timezone: string | null; initialPeriod: GreetingPeriod; dateLabel: string }) {
  const period = useSyncExternalStore(subscribe, () => vialyGreetingPeriod(new Date(), timezone ?? detectTimezone()), () => initialPeriod);
  return <div className="flex items-center justify-between gap-2">
    <div className="min-w-0"><p className="text-sm font-semibold text-primary">Good {period}</p><h1 className="mt-1 text-2xl font-bold tracking-[-0.045em] sm:text-3xl">Today&apos;s injections</h1><p className="mt-1 text-sm text-muted-foreground sm:text-base">{dateLabel}</p></div>
    <Vialy pose={poses[period]} size="medium" animated />
  </div>;
}

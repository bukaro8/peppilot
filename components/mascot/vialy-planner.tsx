import { CalendarDays, Check, Route } from "lucide-react";
import { Vialy } from "./vialy";
import { vialyContexts } from "@/lib/mascot/vialy";

/** Decorative planning illustration: deliberately contains no dosing or schedule prescription. */
export function VialyPlanner() {
  return <div className="relative isolate mx-auto aspect-[1.35] min-[360px]:aspect-[1.55] w-full max-w-[28rem]" aria-label="Vialy beside a planning illustration">
    <div className="absolute inset-x-6 bottom-0 h-10 rounded-full bg-primary/15 blur-xl" aria-hidden="true" />
    <div aria-hidden="true" className="absolute right-1 top-[8%] w-[65%] rotate-3 rounded-2xl border border-primary/30 bg-card/95 p-3 shadow-[0_12px_36px_-12px_var(--primary)] sm:p-5">
      <div className="flex items-center gap-2 border-b pb-2 text-sm font-bold text-primary"><CalendarDays className="size-4" />Your plan<span className="ml-auto tracking-widest">···</span></div>
      <div className="mt-3 grid grid-cols-7 gap-1">{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={index} className="text-center text-[9px] text-muted-foreground">{day}</span>)}{Array.from({ length: 14 }, (_, index) => <span key={`cell-${index}`} className={`flex aspect-square items-center justify-center rounded ${[1, 4, 9].includes(index) ? "bg-primary/20 text-primary" : "bg-secondary"}`}>{[1, 4, 9].includes(index) && <Check className="size-3 sm:size-4" />}</span>)}</div>
      <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-secondary px-2 py-2 text-[10px] font-semibold text-secondary-foreground sm:text-xs"><Route className="size-3 shrink-0" />Plan · Log · Review</p>
      <p className="mt-2 text-[9px] text-muted-foreground">Illustration · your schedule stays yours</p>
    </div>
    <div className="absolute bottom-0 left-0 z-10 w-[49%] [&>figure]:w-full"><Vialy pose={vialyContexts.welcome} size="hero" label="PepPilot" priority description="Vialy welcoming you to your personal planning space" /></div>
  </div>;
}

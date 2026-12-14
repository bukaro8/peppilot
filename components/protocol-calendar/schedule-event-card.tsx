
import { CardVialy } from "@/components/mascot/card-vialy";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { CalendarItem } from "@/lib/protocol-calendar/view-model";
import { formatDoseAmount } from "@/lib/protocol-template/presentation";

const statusStyles = {
  completed: "status-positive text-[color:var(--positive-ink)]",
  missed: "status-rest text-[color:var(--rest-ink)]",
  overdue: "status-rest text-[color:var(--rest-ink)]",
  pending: "status-caution text-[color:var(--caution-ink)]",
  skipped: "bg-muted text-muted-foreground",
};
export function ScheduleEventCard({ item, variantIndex }: { item: CalendarItem; variantIndex?: number }) {
  const { event, state, record } = item;
  const href = record ? `/injections/${record.id}` : `/injections/new?occurrence=${encodeURIComponent(event.id)}`;
  return <details className="group rounded-xl border bg-background">
    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
      <CardVialy variantIndex={variantIndex} context="calendar" status={state} dense />
      <div className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{event.peptideName}</span><span className="text-xs text-muted-foreground">{formatDoseAmount(event.doseAmount)} {event.doseUnit} · {event.timeOfDay ?? "Any time"}</span></div>
      <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold capitalize ${statusStyles[state]}`}>{state}</span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="space-y-3 border-t px-3 pb-3 pt-2 text-sm">
      <p className="text-muted-foreground">{event.cycleName}{event.route ? ` · ${event.route}` : ""}</p>
      {record?.status === "completed" && <p>Actual dose {formatDoseAmount(record.actualDoseAmount ?? event.doseAmount)} {record.actualDoseUnit ?? event.doseUnit}<span className="block text-xs text-muted-foreground">{record.actualDate} {record.actualTime}</span></p>}
      <div className="flex flex-wrap gap-2"><Link href={href} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground">{record ? "View / correct injection" : "Log injection"}</Link><Link href={`/cycles/${event.cycleId}`} className="inline-flex min-h-11 items-center rounded-lg border px-3 text-xs font-semibold">View cycle</Link></div>
    </div>
  </details>;
}

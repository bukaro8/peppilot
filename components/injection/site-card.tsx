import Link from "next/link";
import type { BodyMapRotation } from "./body-map";
import { formatAnatomicalInjectionSite, type InjectionSiteId } from "@/lib/injection/sites";

const groupDetails = {
  green: {
    heading: "Available",
    description: "Ready for selection",
    card: "border-emerald-200 status-positive",
    dot: "bg-emerald-500",
    text: "text-[color:var(--positive-ink)]",
  },
  yellow: {
    heading: "Caution",
    description: "Recently used — review cooldown",
    card: "border-amber-200 status-caution",
    dot: "bg-amber-400",
    text: "text-[color:var(--caution-ink)]",
  },
  red: {
    heading: "Resting",
    description: "Cooling down after recent use",
    card: "border-rose-200 status-rest",
    dot: "bg-rose-500",
    text: "text-[color:var(--rest-ink)]",
  },
} as const;

function availability(rotation: BodyMapRotation, siteId: InjectionSiteId) {
  const activity = rotation.activity[siteId];
  return activity === "red"
    ? "red"
    : activity === "yellow"
      ? "yellow"
      : "green";
}

export function SiteCard({
  date,
  rotation,
  siteId,
  selected = false,
  onSelect,
}: {
  date: string;
  rotation: BodyMapRotation;
  siteId: InjectionSiteId;
  selected?: boolean;
  onSelect?: (siteId: InjectionSiteId) => void;
}) {
  const state = availability(rotation, siteId);
  const details = groupDetails[state];
  const lastUsed = rotation.lastUsed[siteId];
  const lastLabel = lastUsed ? `${rotation.lastCompound[siteId] ?? "Injection"} — ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${lastUsed}T12:00:00Z`))}` : "Not used yet";
  const className = `group flex min-h-24 min-w-0 flex-col justify-between rounded-2xl border p-3 text-left shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 ${details.card} ${selected ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`;
  const content = <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-foreground">
            {formatAnatomicalInjectionSite(siteId)}
          </h4>
          <p className={`mt-1 text-xs font-semibold ${details.text}`}>
            {details.heading}
          </p>
        </div>
        <span
          className={`mt-1 size-3 shrink-0 rounded-full ring-4 ring-background/80 ${details.dot}`}
        />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {lastLabel}
      </p>
  </>;
  return onSelect
    ? <button type="button" aria-pressed={selected} onClick={() => onSelect(siteId)} className={className}>{content}</button>
    : <Link href={`/injections/new?site=${siteId}&date=${date}`} className={className}>{content}</Link>;
}


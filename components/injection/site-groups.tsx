"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { injectionSiteGroups, siteGroupSectionId, type InjectionSiteId } from "@/lib/injection/sites";
import type { BodyMapRotation } from "./body-map";
import { SiteCard } from "./site-card";

export function InjectionSiteGroups({ date, rotation, selectedSiteId, onSelect }: { date: string; rotation: BodyMapRotation; selectedSiteId?: InjectionSiteId | null; onSelect?: (siteId: InjectionSiteId) => void }) {
  const disabled = new Set(rotation.disabledSiteIds);
  return <div className="mt-4 space-y-3">{injectionSiteGroups.map(group => {
    const enabled = group.siteIds.filter(id => !disabled.has(id));
    return <details key={group.id} id={siteGroupSectionId(group.id)} open={enabled.length > 0} className="group/site scroll-mt-6 rounded-2xl border bg-background p-3 sm:p-4">
      <summary aria-label={`${group.label}, ${enabled.length} enabled sites`} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span>{group.label}</span><span className="inline-flex items-center gap-2 text-xs font-normal text-muted-foreground">{enabled.length} enabled<ChevronDown className="size-4 group-open/site:rotate-180" aria-hidden="true" /></span></summary>
      {enabled.length ? <div className="mt-3 grid grid-cols-2 gap-2">{enabled.map(siteId => <SiteCard key={siteId} siteId={siteId} date={date} rotation={rotation} selected={selectedSiteId === siteId} onSelect={onSelect} />)}</div> : <p className="py-3 text-sm text-muted-foreground">No sites enabled in this group. <Link href="/account#injection-sites" className="font-semibold text-primary underline">Manage sites in Settings</Link></p>}
    </details>;
  })}</div>;
}

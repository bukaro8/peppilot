"use client";

import { MapPin, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  formatAnatomicalInjectionSite,
  formatInjectionSite,
  injectionSiteGroupFor,
  injectionSites,
  type InjectionSiteId,
  siteGroupSectionId,
} from "@/lib/injection/sites";
import { bodyMapMarkers, boundsStyle } from "@/lib/injection/body-map-layout";
import { mapNavigationRegions, mapRegionGroup, revealSiteGroup } from "@/lib/injection/map-navigation";
import type { InjectionSiteRotation } from "@/lib/injection/rotation";

export type BodyMapRotation = InjectionSiteRotation & {
  disabledSiteIds: InjectionSiteId[];
};

function BodySilhouette({ view }: { view: "front" | "rear" }) {
  return (
    <svg viewBox={view === "front" ? "0 0 627 1254" : "627 0 627 1254"} className="h-auto w-full" aria-hidden="true">
      <image href="/injection-body.webp" width="1254" height="1254" />
    </svg>
  );
}

function MapView({
  onChange,
  navigation,
  readOnly,
  rotation,
  selected,
  view,
}: {
  onChange: (site: InjectionSiteId) => void;
  readOnly: boolean;
  navigation: boolean;
  rotation: BodyMapRotation;
  selected: InjectionSiteId | null;
  view: "front" | "rear";
}) {
  const sites = injectionSites.filter((site) => site.view === view && (navigation || !rotation.disabledSiteIds.includes(site.id) || (!readOnly && selected === site.id)));
  return (
    <section
      className={`rounded-2xl border bg-muted/20 ${readOnly ? "p-2 sm:p-4" : "p-4"}`}
      aria-label={`${view === "front" ? "Front" : "Rear"} body map`}
    >
      <h3 className="text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {view === "front" ? "Front · mirror view" : "Rear view"}
      </h3>
      <div className="relative mx-auto mt-3 w-full max-w-72">
        <BodySilhouette view={view} />
        {navigation && mapNavigationRegions.filter(region => region.view === view).map(region => {
          const group = mapRegionGroup(region.siteId);
          return <a key={region.siteId} href={`#${siteGroupSectionId(group.id)}`} aria-label={`${region.label} — show ${group.label} sites`} title={`Show ${group.label} sites`} onClick={event => { if (revealSiteGroup(group.id)) event.preventDefault(); }} style={boundsStyle(region.bounds)} className="absolute z-10 block min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-xl hover:ring-2 hover:ring-primary active:ring-2 active:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />;
        })}
        {sites.map((site) => {
          const marker = bodyMapMarkers[site.id];
          const active = selected === site.id;
          const disabled = rotation.disabledSiteIds.includes(site.id);
          const label = readOnly
            ? formatAnatomicalInjectionSite(site.id)
            : formatInjectionSite(site.id);
          const activity = rotation.activity[site.id];
          const activityClass = disabled
            ? "border-slate-300/75 bg-slate-500/75 text-white"
            : activity === "suggested"
              ? "border-background bg-green-600 text-white hover:bg-green-700"
              : activity === "red"
                ? "border-background bg-red-600 text-white hover:bg-red-700"
                : activity === "yellow"
                  ? "border-background bg-amber-400 text-amber-950 hover:bg-amber-500"
                  : activity === "green"
                    ? "border-background bg-green-600 text-white hover:bg-green-700"
                    : "border-background bg-green-600 text-white hover:bg-green-700";
          if (readOnly) {
            const markerLabel = `${label}: ${disabled ? "disabled" : activity === "red" ? "resting" : activity === "yellow" ? "caution" : "available"}`;
            const markerStyle = `absolute -translate-x-1/2 -translate-y-1/2 rounded-[28%] border shadow-sm ${activityClass} ${active ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`;
            if (navigation) {
              const group = injectionSiteGroupFor(site.id);
              // The exact marker wins if two larger touch areas meet.
              return <a
                key={site.id}
                href={`#${siteGroupSectionId(group.id)}`}
                tabIndex={-1}
                aria-label={`${markerLabel} — show ${group.label} sites`}
                title={markerLabel}
                onClick={event => { if (revealSiteGroup(group.id)) event.preventDefault(); }}
                style={boundsStyle(marker)}
                className={`${markerStyle} z-20 cursor-pointer hover:ring-2 hover:ring-primary active:ring-2 active:ring-primary`}
              />;
            }
            return <span
              key={site.id}
              role="img"
              aria-label={markerLabel}
              title={label}
              style={boundsStyle(marker)}
              className={`pointer-events-none ${markerStyle}`}
            />;
          }
          return (
            <button
              key={site.id}
              type="button"
              name="body-map-site"
              aria-label={`${disabled ? "Disabled" : "Select"} ${label}`}
              aria-pressed={active}
              disabled={disabled && !active}
              title={`${label}${disabled ? " — disabled" : ""}`}
              onClick={() => onChange(site.id)}
              style={boundsStyle(marker)}
              className={`absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 px-1 text-[10px] font-bold shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 ${activityClass} ${active ? "z-10 scale-110 ring-4 ring-primary/45" : ""}`}
            >
              {marker.short}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function BodyMap({
  onChange,
  readOnly = false,
  navigation = false,
  rotation,
  value,
}: {
  onChange: (value: InjectionSiteId | null) => void;
  readOnly?: boolean;
  navigation?: boolean;
  rotation: BodyMapRotation;
  value: InjectionSiteId | null;
}) {
  return (
    <div className="space-y-4">
      {!readOnly ? (
        <input type="hidden" name="injectionSiteId" value={value ?? ""} />
      ) : null}
      {!readOnly ? (
        <div className="rounded-2xl border border-primary/25 bg-secondary/55 p-4">
          <p className="text-sm font-semibold text-primary">
            {rotation.suggestionLabel
              ? `Suggested: ${rotation.suggestionLabel}`
              : "No site suggestion available"}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {rotation.reason} This is a rotation-history reference, not a
            guarantee that the site is suitable.
          </p>
          {rotation.suggestedSiteId && value !== rotation.suggestedSiteId ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 bg-background"
              onClick={() => onChange(rotation.suggestedSiteId)}
            >
              Use suggestion
            </Button>
          ) : null}
        </div>
      ) : null}
      <div
        className={
          readOnly && !navigation
            ? "grid grid-cols-2 gap-2 sm:gap-4"
            : "grid gap-4 sm:grid-cols-2"
        }
      >
        <MapView
          view="front"
          selected={value}
          onChange={onChange}
          rotation={rotation}
          readOnly={readOnly}
          navigation={navigation}
        />
        <MapView
          view="rear"
          selected={value}
          onChange={onChange}
          rotation={rotation}
          readOnly={readOnly}
          navigation={navigation}
        />
      </div>
      <div className={`grid grid-cols-2 gap-2 text-xs text-muted-foreground ${readOnly ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-red-600" />
          Resting
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-amber-400" />
          Caution
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-green-600" />
          Available
        </span>
        {!readOnly || navigation ? <span className="inline-flex items-center gap-2">
          <span className="size-3 rounded-full bg-slate-500/75 ring-1 ring-slate-300/75" />
          Disabled
        </span> : null}
      </div>
      {!readOnly ? (
        <div className="flex flex-col gap-3 rounded-2xl border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-2 text-sm font-semibold">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            {formatInjectionSite(value)}
          </p>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(null)}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Clear site
            </Button>
          ) : null}
        </div>
      ) : null}
      <p className="text-xs leading-5 text-muted-foreground">
        Your left appears on the left of the screen in both views. The front
        is mirrored. The illustration is a
        {navigation ? "navigation map; tap an area to expand its site group, then choose an enabled site card. Grey regions are disabled sites." : "read-only rotation overview; use the site cards to choose a location."}
      </p>
    </div>
  );
}

"use client";

export function DoseDuration({ days, ongoing, isFinal, onDaysChange, onOngoingChange }: {
  days: string;
  ongoing: boolean;
  isFinal: boolean;
  onDaysChange: (days: string) => void;
  onOngoingChange: (ongoing: boolean) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="block space-y-2">
        <span className="text-sm font-medium">Duration of this dose</span>
        <select className="h-11 w-full rounded-xl border bg-background px-3" value={ongoing ? "ongoing" : "fixed"} onChange={(event) => onOngoingChange(event.target.value === "ongoing")}>
          <option value="fixed">Fixed duration</option>
          {isFinal ? <option value="ongoing">Ongoing</option> : null}
        </select>
      </label>
      {!ongoing ? (
        <label className="relative block">
          <span className="sr-only">Duration in days</span>
          <input aria-label="Duration in days" type="number" min={1} max={3650} step={1} required value={days} onChange={(event) => onDaysChange(event.target.value)} className="h-11 w-full rounded-xl border bg-background px-3 pr-14" />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">days</span>
        </label>
      ) : null}
      {!isFinal ? <p className="text-xs text-muted-foreground">Only the final dose can be ongoing.</p> : null}
    </div>
  );
}

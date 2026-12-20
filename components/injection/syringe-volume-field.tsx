"use client";

import { mlToSyringeUnits, syringeUnitsToMl } from "@/lib/injection/volume";

export type SyringeVolumeEntry = { unit: "u100" | "ml"; amount: string };

export function enteredVolumeMl(value: SyringeVolumeEntry) {
  if (!value.amount.trim()) return "";
  try {
    if (value.unit === "u100") return syringeUnitsToMl(value.amount);
    mlToSyringeUnits(value.amount);
    return value.amount;
  } catch { return ""; }
}

export function SyringeVolumeField({ value, onChange, previous, preparation, doseChanged }: {
  value: SyringeVolumeEntry;
  onChange: (value: SyringeVolumeEntry) => void;
  previous: boolean;
  preparation: boolean;
  doseChanged: boolean;
}) {
  const volumeMl = enteredVolumeMl(value);
  const units = value.unit === "u100" ? value.amount : volumeMl ? mlToSyringeUnits(volumeMl) : "";
  function switchUnit(useMl: boolean) {
    onChange({ unit: useMl ? "ml" : "u100", amount: useMl ? volumeMl : units });
  }
  return <section className="space-y-3 rounded-2xl border bg-background p-4" aria-label="Injection volume">
    <input type="hidden" name="volumeUnit" value={value.unit} />
    <label className="block space-y-2">
      <span className="text-sm font-semibold">Syringe units (U-100) <span className="font-normal text-muted-foreground">(optional)</span></span>
      <input name="syringeUnits" type="number" inputMode="decimal" min="0.01" max="999999.99" step="0.01" disabled={value.unit === "ml"} value={units} onChange={event => onChange({ unit: "u100", amount: event.target.value })} className="h-11 w-full rounded-xl border bg-background px-3 disabled:opacity-60" />
    </label>
    <p className="text-xs leading-5 text-muted-foreground">10 U-100 syringe units = 0.10 mL. Medication dose is recorded separately in mg, mcg or IU.</p>
    {previous ? <p className="text-xs font-semibold text-primary">Same as last injection</p> : null}
    {preparation ? <p className="text-xs text-muted-foreground">From this cycle&apos;s saved preparation.</p> : null}
    {doseChanged ? <p className="text-xs text-muted-foreground">The dose or schedule has changed. Enter the volume for this injection.</p> : null}
    {volumeMl ? <p className="text-xs text-muted-foreground">Volume to record {volumeMl} mL</p> : null}
    <details className="rounded-xl border">
      <summary className="min-h-11 cursor-pointer px-3 py-3 text-sm font-semibold">Advanced</summary>
      <div className="space-y-3 border-t p-3">
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={value.unit === "ml"} onChange={event => switchUnit(event.target.checked)} />Use mL for this injection</label>
        <label className="block space-y-2"><span className="text-sm font-semibold">Injection volume (mL)</span>
          <input name="actualVolumeMl" type="number" inputMode="decimal" min="0.0001" max="9999.9999" step="0.0001" disabled={value.unit !== "ml"} value={value.unit === "ml" ? value.amount : volumeMl} onChange={event => onChange({ unit: "ml", amount: event.target.value })} className="h-11 w-full rounded-xl border bg-background px-3 disabled:opacity-60" />
        </label>
      </div>
    </details>
  </section>;
}

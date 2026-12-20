import Link from "next/link";
import { AlertTriangle, CalendarDays, CheckCircle2, CircleDashed, Clock3, SkipForward, Syringe, XCircle } from "lucide-react";

import { CardVialy } from "@/components/mascot/card-vialy";
import { VialyGreeting } from "@/components/mascot/vialy-greeting";
import { Button } from "@/components/ui/button";
import type { HomeDashboardData } from "@/lib/dashboard/service";
import { formatSyringeVolume, type InjectionVolumeDefault } from "@/lib/injection/volume";
import type { DashboardInjectionAction } from "@/lib/injection/service";
import { vialyGreetingPeriod } from "@/lib/mascot/vialy";
import { formatCalendarDate } from "@/lib/protocol-calendar/presentation";
import { formatDoseAmount } from "@/lib/protocol-template/presentation";

const statusStyles = {
  completed: "status-positive text-[color:var(--positive-ink)]",
  missed: "status-rest text-[color:var(--rest-ink)]",
  overdue: "status-rest text-[color:var(--rest-ink)]",
  pending: "status-caution text-[color:var(--caution-ink)]",
  skipped: "bg-muted text-muted-foreground",
} as const;
const statusIcons = { completed: CheckCircle2, missed: XCircle, overdue: AlertTriangle, pending: CircleDashed, skipped: SkipForward };

function InjectionRow({ action, date, index, volume }: { action: DashboardInjectionAction; date: string; index: number; volume?: InjectionVolumeDefault }) {
  const { event, record, state } = action;
  const Icon = statusIcons[state];
  const resolved = Boolean(record);
  const params = new URLSearchParams({ occurrence: event.id, date, returnTo: "dashboard" });
  return (
    <article className={`rounded-2xl border bg-background shadow-sm ${resolved ? "p-3" : "p-4"}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h3 className="min-w-0 break-words font-bold">{event.peptideName}</h3>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold capitalize ${statusStyles[state]}`}><Icon className="size-3.5" aria-hidden="true" />{state}</span>
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-bold text-primary">{formatDoseAmount(event.doseAmount)} {event.doseUnit}</span>
            <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock3 className="size-3.5" aria-hidden="true" />{event.timeOfDay ?? "Any time"}</span>
          </p>
          {record?.actualVolumeMl ? <p className="mt-1 text-xs text-muted-foreground">Recorded {formatDoseAmount(record.actualDoseAmount ?? "")} {record.actualDoseUnit} · {formatSyringeVolume(record.actualVolumeMl)}</p> : !record && volume?.volumeMl ? <p className="mt-1 text-xs text-muted-foreground">{formatSyringeVolume(volume.volumeMl)} · {volume.source === "previous" ? "Last recorded volume" : "From saved preparation"}</p> : null}
          <Link href={`/cycles/${event.cycleId}`} className="mt-1.5 block w-fit max-w-full break-words text-xs text-muted-foreground underline-offset-4 hover:underline">{event.cycleName}</Link>
          {state === "overdue" ? <p className="mt-1 text-xs text-muted-foreground">Scheduled {formatCalendarDate(event.date, { day: "numeric", month: "short" })}</p> : null}
        </div>
        <CardVialy dense={resolved} context="injection" variantIndex={index} status={state} label={event.peptideName} />
      </div>
      {record ? (
        <Link href={`/injections/${record.id}`} className="mt-2 inline-flex min-h-9 items-center text-xs font-semibold text-primary underline-offset-4 hover:underline">View or correct record</Link>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button asChild className="min-h-11 flex-1"><Link href={`/injections/new?${params}`} aria-label={`Log injection for ${event.peptideName}`}><Syringe className="size-4" aria-hidden="true" />Log injection</Link></Button>
          <Button variant="ghost" asChild className="min-h-11"><Link href={`/injections/new?${params}&status=skipped`} aria-label={`Skip ${event.peptideName} injection`}>Skip</Link></Button>
        </div>
      )}
    </article>
  );
}

export function HomeDashboard({ data, date, timezone }: { data: HomeDashboardData; date: string; timezone: string | null }) {
  const { actions, activeCycles, upcomingDays, volumeDefaults } = data;
  const completedToday = actions.todayActions.length > 0 && actions.todayActions.every(action => action.state === "completed");
  return (
    <div className="space-y-7 sm:space-y-9">
      <section aria-label="Today's injections">
        <VialyGreeting timezone={timezone} initialPeriod={vialyGreetingPeriod(new Date(), timezone)} dateLabel={formatCalendarDate(date, { weekday: "long", day: "numeric", month: "long" })} />
        {completedToday ? <p role="status" className="mb-3 mt-2 flex items-center gap-2 text-sm font-semibold text-[color:var(--positive-ink)]"><CheckCircle2 className="size-4" aria-hidden="true" />All today&apos;s injections are completed.</p> : null}
        {actions.todayActions.length ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">{actions.todayActions.map((action, index) => <InjectionRow key={action.event.id} action={action} date={date} index={index} volume={volumeDefaults[action.event.id]} />)}</div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed bg-background p-5">
            <p className="font-semibold">Nothing scheduled today</p>
            <p className="mt-1 text-sm text-muted-foreground">Your next scheduled injections will appear below.</p>
            <Link href={`/calendar/week?date=${date}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary">View calendar</Link>
          </div>
        )}
      </section>

      <section id="pending-actions" aria-labelledby="actions-heading" className="scroll-mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="actions-heading" className="text-lg font-bold sm:text-xl">Actions needed</h2>
          {actions.overdueActions.length ? <span className="rounded-full status-rest px-2.5 py-1 text-xs font-semibold text-[color:var(--rest-ink)]">{actions.overdueActions.length} overdue</span> : null}
        </div>
        {actions.overdueActions.length ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">{actions.overdueActions.map((action, index) => <InjectionRow key={action.event.id} action={action} date={date} index={index} volume={volumeDefaults[action.event.id]} />)}</div>
        ) : (
          <p className="mt-3 rounded-2xl border bg-background p-4 text-sm text-muted-foreground">{actions.todayActions.some(action => action.state === "pending") ? "No overdue injections. Log today's pending injections above when ready." : "No outstanding injection actions."}</p>
        )}
      </section>

      <section aria-labelledby="upcoming-heading">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div><h2 id="upcoming-heading" className="text-lg font-bold sm:text-xl">Upcoming injections</h2><p className="mt-1 text-xs text-muted-foreground">The next seven days</p></div>
          <Button variant="ghost" asChild className="min-h-11 px-2"><Link href={`/calendar/week?date=${date}`}><CalendarDays className="size-4" aria-hidden="true" />View calendar</Link></Button>
        </div>
        {upcomingDays.length ? (
          <div className="mt-3 space-y-4">{upcomingDays.map(day => (
            <div key={day.date}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground"><time dateTime={day.date}>{formatCalendarDate(day.date, { weekday: "long", day: "numeric", month: "short" })}</time></h3>
              <div className="divide-y rounded-2xl border bg-background">{day.events.map((event, index) => (
                <Link key={event.id} href={`/calendar/week?date=${event.date}`} className="flex min-h-20 items-center gap-3 rounded-xl p-3 transition hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-bold">{event.peptideName} <span className="ml-1 whitespace-nowrap font-semibold text-primary">{formatDoseAmount(event.doseAmount)} {event.doseUnit}</span></p>
                    {volumeDefaults[event.id]?.volumeMl ? <p className="mt-1 text-xs text-muted-foreground">{formatSyringeVolume(volumeDefaults[event.id].volumeMl)} · {volumeDefaults[event.id].source === "previous" ? "Last recorded volume" : "From saved preparation"}</p> : null}
                    <p className="mt-1 text-xs text-muted-foreground">{event.timeOfDay ?? "Any time"}</p>
                    <p className="mt-1 break-words text-xs text-muted-foreground">{event.cycleName}</p>
                  </div>
                  <CardVialy context="calendar" variantIndex={index} label={event.peptideName} />
                </Link>
              ))}</div>
            </div>
          ))}</div>
        ) : <p className="mt-3 rounded-2xl border border-dashed bg-background p-5 text-sm text-muted-foreground">No injections scheduled in the next seven days. Your calendar is ready whenever you need it.</p>}
      </section>

      <section aria-labelledby="active-cycles-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="active-cycles-heading" className="text-lg font-bold sm:text-xl">My active cycles</h2>
          <Button variant="ghost" asChild className="min-h-11 px-2"><Link href="/cycles">View all cycles</Link></Button>
        </div>
        {activeCycles.length ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">{activeCycles.map((cycle, index) => (
            <Link key={cycle.id} href={`/cycles/${cycle.id}`} className="flex items-center gap-3 rounded-2xl border bg-background p-4 transition hover:border-primary/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
              <div className="min-w-0 flex-1">
                <h3 className="break-words text-sm font-bold">{cycle.name}</h3>
                <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${cycle.status === "paused" ? "bg-muted text-muted-foreground" : "status-positive text-[color:var(--positive-ink)]"}`}>{cycle.status}</span>
                <p className="mt-2 text-xs text-muted-foreground">Started {formatCalendarDate(cycle.startDate, { day: "numeric", month: "short", year: "numeric" })}</p>
                <p className="mt-1 text-xs text-muted-foreground">{cycle.plannedEndDate ? `Ends ${formatCalendarDate(cycle.plannedEndDate, { day: "numeric", month: "short", year: "numeric" })}` : "Ongoing"}</p>
              </div>
              <CardVialy context="cycle" variantIndex={index} status={cycle.status} label={cycle.name} />
            </Link>
          ))}</div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed bg-background p-5">
            <p className="font-semibold">Ready for your first cycle?</p>
            <p className="mt-1 text-sm text-muted-foreground">Choose a protocol and start a cycle to see your schedule here.</p>
            <Button asChild className="mt-4 min-h-11"><Link href="/onboarding">Continue guided setup</Link></Button>
          </div>
        )}
      </section>
    </div>
  );
}

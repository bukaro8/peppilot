"use client";

import { VialyState } from "@/components/mascot/vialy-state";
import { calendarVialyState } from "@/lib/mascot/vialy";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DateNavigation } from "./date-navigation";
import { ScheduleEventCard } from "./schedule-event-card";
import { formatCalendarDate } from "@/lib/protocol-calendar/presentation";
import { monthGridDates, indicatorStates, swipePeriod, type CalendarItem } from "@/lib/protocol-calendar/view-model";

const dotStyles = { completed: "bg-emerald-500", pending: "bg-amber-400", missed: "bg-red-500", skipped: "bg-slate-400" };
export function CalendarView({ view, selected, dates, items, today, previous, next }: {
  view: "week" | "month"; selected: string; dates: string[]; items: CalendarItem[]; today: string; previous: string; next: string;
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState(selected);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const mascotPositions = new Map(items.map((item, index) => [item.event.id, index]));
  const grouped = new Map<string, CalendarItem[]>();
  for (const item of items) grouped.set(item.event.date, [...grouped.get(item.event.date) ?? [], item]);
  const mood = calendarVialyState((grouped.get(chosen) ?? []).map(item => item.state), chosen, today);
  const reverseDates = [...dates].reverse();
  const yesterday = new Date(new Date(today + "T00:00:00Z").valueOf() - 86400000).toISOString().slice(0, 10);
  function choose(date: string) {
    setChosen(date);
    if (view === "week") document.getElementById(`agenda-${date}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function agenda(date: string) {
    const entries = grouped.get(date) ?? [];
    return <section key={date} id={`agenda-${date}`} className="scroll-mt-64 space-y-2" aria-label={formatCalendarDate(date, { dateStyle: "full" })}>
      <h2 className="flex items-center justify-between gap-2 px-1 text-sm font-semibold"><span>{date === today ? "Today" : date === yesterday ? "Yesterday" : formatCalendarDate(date, { weekday: "long" })}<span className="ml-2 font-normal text-muted-foreground">{formatCalendarDate(date, { day: "numeric", month: "short" })}</span></span><span className="text-xs font-normal text-muted-foreground">{entries.length} scheduled</span></h2>
      {entries.length ? entries.map(item => <ScheduleEventCard key={item.event.id} item={item} variantIndex={mascotPositions.get(item.event.id)} />) : <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">No scheduled injections.</p>}
    </section>;
  }
  return <div className="mx-auto max-w-5xl px-3 pb-8 sm:px-6">
    <header className="sticky top-0 z-40 -mx-3 space-y-3 border-b bg-background/95 px-3 py-3 backdrop-blur sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold tracking-tight">{view === "month" ? formatCalendarDate(dates[0], { month: "long", year: "numeric" }) : `${formatCalendarDate(dates[0], { day: "numeric", month: "short" })} – ${formatCalendarDate(dates[dates.length - 1], { day: "numeric", month: "short" })}`}</h1>
        <nav aria-label="Calendar view" className="flex rounded-xl border p-1">{(["week", "month"] as const).map(mode => <Link key={mode} href={`/calendar/${mode}?date=${chosen}`} aria-current={view === mode ? "page" : undefined} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${view === mode ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{mode}</Link>)}</nav>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DateNavigation view={view} selected={chosen} previous={previous} next={next} onToday={() => dates.includes(today) ? choose(today) : router.push(`/calendar/${view}?date=${today}`)} />
        {view === "week" && <button type="button" onClick={() => dates.includes(yesterday) ? choose(yesterday) : router.push(`/calendar/week?date=${yesterday}`)} className="min-h-10 rounded-lg px-2 text-xs font-semibold text-primary">Yesterday</button>}
      </div>
      {view === "week" && <nav aria-label="Select day" className="grid grid-cols-7 gap-1">
        {reverseDates.map(date => <button type="button" key={date} onClick={() => choose(date)} aria-pressed={chosen === date} aria-current={date === today ? "date" : undefined} aria-label={formatCalendarDate(date, { dateStyle: "full" })} className={`flex min-h-14 flex-col items-center justify-center rounded-xl border text-xs ${chosen === date ? "border-primary bg-primary text-primary-foreground" : date === today ? "border-primary bg-primary/10" : "border-transparent bg-muted/40"}`}><span className="text-[10px]">{formatCalendarDate(date, { weekday: "short" })}</span><span className="mt-0.5 text-base font-bold">{Number(date.slice(-2))}</span></button>)}
      </nav>}
    </header>
    <div className="touch-pan-y py-4" onTouchStart={e => {
      if ((e.target as HTMLElement).closest("input,select,a")) { touch.current = null; return; }
      touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }} onTouchEnd={e => {
      if (!touch.current || !e.changedTouches.length) return;
      const direction = swipePeriod(e.changedTouches[0].clientX - touch.current.x, e.changedTouches[0].clientY - touch.current.y);
      touch.current = null;
      if (direction) { e.preventDefault(); router.push(`/calendar/${view}?date=${direction === "next" ? next : previous}`); }
    }} onTouchCancel={() => { touch.current = null; }}>
      {mood && <div className="mb-4"><VialyState context={mood === "complete" ? "success" : "empty"} title={mood === "complete" ? "You’re all caught up." : "No scheduled administrations"} href={mood === "empty" ? "/cycles" : undefined} action="View cycles">{formatCalendarDate(chosen, { dateStyle: "long" })}</VialyState></div>}
      {view === "week" ? <div className="space-y-5">{reverseDates.map(agenda)}</div> : <>
        <div className="overflow-hidden rounded-2xl border bg-background" aria-label="Month dates">
          <div className="grid grid-cols-7 border-b bg-muted/40">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => <span key={day} className="py-2 text-center text-[10px] font-semibold text-muted-foreground sm:text-xs">{day}</span>)}</div>
          <div className="grid grid-cols-7">{monthGridDates(dates).map((date, index) => date ? <button type="button" key={date} onClick={() => choose(date)} aria-pressed={chosen === date} aria-current={date === today ? "date" : undefined} aria-label={`${formatCalendarDate(date, { dateStyle: "full" })}, ${(grouped.get(date) ?? []).length} injections, ${indicatorStates(grouped.get(date) ?? []).join(", ")}`} className={`flex min-h-16 flex-col items-center justify-center gap-2 border-b border-r text-sm sm:min-h-20 ${chosen === date ? "bg-primary text-primary-foreground" : date === today ? "bg-primary/10 font-bold text-primary ring-1 ring-inset ring-primary" : "hover:bg-muted/40"}`}><span>{Number(date.slice(-2))}</span><span className="flex h-2 gap-1" aria-hidden="true">{indicatorStates(grouped.get(date) ?? []).map(state => <span key={state} className={`size-1.5 rounded-full ${dotStyles[state]}`} />)}</span></button> : <span key={`blank-${index}`} className="border-b border-r bg-muted/20" aria-hidden="true" />)}</div>
        </div>
        <div className="my-3 flex flex-wrap gap-3 text-[11px] text-muted-foreground">{Object.entries(dotStyles).map(([state, style]) => <span key={state} className="flex items-center gap-1.5 capitalize"><span className={`size-1.5 rounded-full ${style}`} />{state}</span>)}</div>
        <div aria-live="polite">{agenda(chosen)}</div>
      </>}
    </div>
  </div>;
}

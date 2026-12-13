import type { Metadata } from "next";
import { CalendarHeader } from "@/components/protocol-calendar/calendar-header";
import { CalendarView } from "@/components/protocol-calendar/calendar-view";
import { LocalDateRedirect } from "@/components/protocol-calendar/local-date-redirect";
import { requireActor } from "@/lib/auth/session";
import { getCalendarInjectionActions } from "@/lib/injection/service";
import { calendarItems } from "@/lib/protocol-calendar/view-model";
import { addCalendarDays, enumerateCalendarDates, parseCalendarDate, startOfCalendarWeek } from "@/lib/protocol-calendar/service";

export const metadata: Metadata = { title: "Weekly calendar" };
export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const actor = await requireActor();
  const query = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  let selected = query.date ?? today;
  try { parseCalendarDate(selected); } catch { selected = today; }
  const start = startOfCalendarWeek(selected);
  const end = addCalendarDays(start, 6);
  const previous = addCalendarDays(start, -7);
  const next = addCalendarDays(start, 7);
  const dates = enumerateCalendarDates(start, end);
  const actions = await getCalendarInjectionActions(actor, start, end, today);
  return <main className="min-h-screen bg-secondary/20">
    {!query.date && <LocalDateRedirect path="/calendar/week" />}
    <CalendarHeader />
    <CalendarView key={selected} view="week" selected={selected} dates={dates} today={today} previous={previous} next={next} items={calendarItems(actions)} />
  </main>;
}

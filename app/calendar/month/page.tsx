import type { Metadata } from "next";
import { CalendarHeader } from "@/components/protocol-calendar/calendar-header";
import { CalendarView } from "@/components/protocol-calendar/calendar-view";
import { LocalDateRedirect } from "@/components/protocol-calendar/local-date-redirect";
import { requireActor } from "@/lib/auth/session";
import { getCalendarInjectionActions } from "@/lib/injection/service";
import { calendarItems } from "@/lib/protocol-calendar/view-model";
import { addCalendarDays, calendarMonthRange, enumerateCalendarDates, parseCalendarDate } from "@/lib/protocol-calendar/service";

export const metadata: Metadata = { title: "Monthly calendar" };
export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const actor = await requireActor();
  const query = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  let selected = query.date ?? today;
  try { parseCalendarDate(selected); } catch { selected = today; }
  const { start, end } = calendarMonthRange(selected);
  const previous = addCalendarDays(start, -1);
  const next = addCalendarDays(end, 1);
  const dates = enumerateCalendarDates(start, end);
  const actions = await getCalendarInjectionActions(actor, start, end, today);
  return <main className="min-h-screen bg-secondary/20">
    {!query.date && <LocalDateRedirect path="/calendar/month" />}
    <CalendarHeader />
    <CalendarView key={selected} view="month" selected={selected} dates={dates} today={today} previous={previous} next={next} items={calendarItems(actions)} />
  </main>;
}

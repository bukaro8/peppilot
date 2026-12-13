import type { DashboardInjectionAction } from "@/lib/injection/service";

export function calendarItems(actions: DashboardInjectionAction[]) {
  return actions.map(({ event, state, record }) => ({
    event, state,
    record: record ? {
      id: record.id, status: record.status,
      actualDoseAmount: record.actualDoseAmount, actualDoseUnit: record.actualDoseUnit,
      actualDate: record.actualDate, actualTime: record.actualTime,
    } : null,
  }));
}
export type CalendarItem = ReturnType<typeof calendarItems>[number];

export function monthGridDates(dates: string[]) {
  if (!dates.length) return [];
  const leading = (new Date(dates[0] + "T00:00:00Z").getUTCDay() + 6) % 7;
  const trailing = (7 - (leading + dates.length) % 7) % 7;
  return [...Array<string | null>(leading).fill(null), ...dates, ...Array<string | null>(trailing).fill(null)];
}
export function swipePeriod(dx: number, dy: number): "previous" | "next" | null {
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return null;
  return dx < 0 ? "next" : "previous";
}
export function indicatorStates(items: CalendarItem[]) {
  return [...new Set(items.map(item => item.state === "overdue" ? "missed" : item.state))];
}

import "server-only";

import type { AuthenticatedActor } from "@/lib/auth/policy";
import { getDashboardInjectionActions, getInjectionVolumeDefaults } from "@/lib/injection/service";
import { validTimezone } from "@/lib/profile/timezone";
import { groupEventsByDate } from "@/lib/protocol-calendar/presentation";
import { addCalendarDays, getScheduledEvents, parseCalendarDate } from "@/lib/protocol-calendar/service";
import { getProtocolCycles } from "@/lib/protocol-cycle/service";

export function dashboardDate(now: Date, timezone: string | null | undefined, requestedDate?: string) {
  if (requestedDate) {
    try {
      parseCalendarDate(requestedDate);
      return requestedDate;
    } catch {
      // Use the current account date for an invalid date parameter.
    }
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: validTimezone(timezone) ? timezone : "UTC",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

export async function getHomeDashboard(actor: AuthenticatedActor, date: string) {
  const [actions, cycles, upcoming] = await Promise.all([
    getDashboardInjectionActions(actor, date),
    getProtocolCycles(actor),
    getScheduledEvents(actor, addCalendarDays(date, 1), addCalendarDays(date, 7)),
  ]);
  const volumeDefaults = await getInjectionVolumeDefaults(actor, [...actions.todayActions.map(action => action.event), ...upcoming]);
  return {
    actions,
    volumeDefaults,
    activeCycles: cycles.filter(cycle => cycle.status === "active" || cycle.status === "paused"),
    upcomingDays: [...groupEventsByDate(upcoming)].map(([date, events]) => ({ date, events })),
  };
}

export type HomeDashboardData = Awaited<ReturnType<typeof getHomeDashboard>>;

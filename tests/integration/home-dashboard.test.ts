import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { AuthenticatedActor } from "@/lib/auth/policy";

const prefix = `home-test-${Date.now()}`;
const owner = { userId: prefix + "-owner", role: "member" } as AuthenticatedActor;
const other = { userId: prefix + "-other", role: "member" } as AuthenticatedActor;
const date = "2026-12-20";
let sql: ReturnType<(typeof import("@/lib/db"))["getPostgresClient"]>;
let dashboard: typeof import("@/lib/dashboard/service");
let injections: typeof import("@/lib/injection/service");

beforeAll(async () => {
  sql = (await import("@/lib/db")).getPostgresClient();
  dashboard = await import("@/lib/dashboard/service");
  injections = await import("@/lib/injection/service");
  for (const actor of [owner, other]) {
    await sql`insert into "user" (id, name, email, email_verified, role)
      values (${actor.userId}, 'Home test', ${actor.userId + "@example.test"}, true, 'member')`;
  }
  const fixtures = [
    { key: "daily", actor: owner, frequency: "daily", status: "active", unit: "mg", times: ["08:00", "18:00"] },
    { key: "weekly", actor: owner, frequency: "weekly", status: "active", unit: "IU", times: ["10:00"] },
    { key: "asneeded", actor: owner, frequency: "as_needed", status: "active", unit: "mcg", times: [] },
    { key: "cancelled", actor: owner, frequency: "daily", status: "cancelled", unit: "mg", times: ["08:00"] },
    { key: "private", actor: other, frequency: "daily", status: "active", unit: "mg", times: ["08:00"] },
  ];
  for (const fixture of fixtures) {
    const id = prefix + "-" + fixture.key;
    await sql`insert into protocol_cycle (id, owner_user_id, name, start_date, planned_end_date, duration_type, status, ended_on)
      values (${id}, ${fixture.actor.userId}, ${fixture.key + " cycle"}, '2026-12-19', null, 'open_ended', ${fixture.status}, ${fixture.status === 'cancelled' ? '2026-12-19' : null})`;
    await sql`insert into protocol_cycle_schedule_revision (id, cycle_id, revision_number, effective_from, template_schedule_matches)
      values (${id + "-revision"}, ${id}, 1, '2026-12-19', false)`;
    await sql`insert into protocol_cycle_schedule_entry (id, revision_id, catalogue_entry_id, position)
      values (${id + "-entry"}, ${id + "-revision"}, 'catalogue-semax', 1)`;
    await sql`insert into protocol_cycle_schedule_step (id, revision_entry_id, dose_amount, dose_unit, frequency, days_of_week, start_day, end_day, position, administrations_per_day, times_of_day)
      values (${id + "-step"}, ${id + "-entry"}, 1.25, ${fixture.unit}, ${fixture.frequency}, ${fixture.frequency === "weekly" ? [2, 4] : []}::integer[], 1, null, 1, ${Math.max(1, fixture.times.length)}, ${fixture.times}::text[])`;
  }
});

afterAll(async () => {
  if (sql) {
    await sql`delete from protocol_cycle where owner_user_id in (${owner.userId}, ${other.userId})`;
    await sql`delete from "user" where id in (${owner.userId}, ${other.userId})`;
    await sql.end();
  }
});

describe("Home schedule integration", () => {
  it("includes multiple daily administrations and overdue history without cancelled or as-needed occurrences", async () => {
    const data = await dashboard.getHomeDashboard(owner, date);
    expect(data.actions.todayActions).toHaveLength(2);
    expect(data.actions.todayActions.map(action => action.event.timeOfDay)).toEqual(["08:00", "18:00"]);
    expect(data.actions.overdueActions).toHaveLength(2);
    expect(data.actions.pendingCount).toBe(4);
    expect(data.activeCycles).toHaveLength(3);
    expect(data.activeCycles.every(cycle => cycle.plannedEndDate === null)).toBe(true);
    const upcoming = data.upcomingDays.flatMap(day => day.events);
    expect(data.upcomingDays.map(day => day.date)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(upcoming).toHaveLength(16);
    expect(upcoming.filter(event => event.doseUnit === "IU")).toHaveLength(2);
    expect(upcoming.every(event => event.cycleId === prefix + "-daily" || event.cycleId === prefix + "-weekly")).toBe(true);
  });

  it("reflects logged and corrected states immediately and rejects duplicate logging", async () => {
    const before = await dashboard.getHomeDashboard(owner, date);
    const first = before.actions.todayActions[0].event;
    const input = { actualDate: date, actualTime: "08:10", actualDoseAmount: "1.1", actualDoseUnit: "mg", status: "completed" as const };
    const saved = await injections.createInjectionRecord(owner, first.id, input);
    await expect(injections.createInjectionRecord(owner, first.id, input)).rejects.toMatchObject({ code: "conflict" });
    const after = await dashboard.getHomeDashboard(owner, date);
    expect(after.actions.todayActions[0]).toMatchObject({ state: "completed", record: { id: saved.recordId, actualDoseAmount: "1.1000", scheduledDoseAmount: "1.2500" } });
    expect(after.actions.todayActions[1].state).toBe("pending");
    expect(after.actions.pendingCount).toBe(3);
    await injections.updateInjectionRecord(owner, saved.recordId, { status: "skipped" });
    expect((await dashboard.getHomeDashboard(owner, date)).actions.todayActions[0].state).toBe("skipped");
  });

  it("strictly isolates accounts and returns empty states for a date before any cycle starts", async () => {
    const isolated = await dashboard.getHomeDashboard(other, date);
    expect(isolated.actions.todayActions).toHaveLength(1);
    expect(isolated.actions.todayActions[0].event.cycleId).toBe(prefix + "-private");
    expect(isolated.upcomingDays.flatMap(day => day.events).every(event => event.cycleId === prefix + "-private")).toBe(true);
    const empty = await dashboard.getHomeDashboard(owner, "2026-12-01");
    expect(empty.actions.todayActions).toEqual([]);
    expect(empty.actions.overdueActions).toEqual([]);
    expect(empty.upcomingDays).toEqual([]);
  });
  it("offers only the owner's active as-needed cycles, with no automatic calendar dates", async () => {
    const options = await injections.getAsNeededInjectionOptions(owner, date);
    expect(options).toHaveLength(1);
    expect(options[0]).toMatchObject({ kind: "as_needed", cycleId: prefix + "-asneeded", scheduleStepId: prefix + "-asneeded-step", doseAmount: "1.2500" });
    expect(await injections.getAsNeededInjectionOptions(other, date)).toEqual([]);
    expect(await injections.getAsNeededInjectionOptions(owner, "2026-12-18")).toEqual([]);
    const calendar = await import("@/lib/protocol-calendar/service");
    expect((await calendar.getDailySchedule(owner, date)).some(event => event.cycleId === options[0].cycleId)).toBe(false);
    await sql`update protocol_cycle set status = 'paused' where id = ${options[0].cycleId}`;
    expect(await injections.getAsNeededInjectionOptions(owner, date)).toEqual([]);
    await sql`update protocol_cycle set status = 'active' where id = ${options[0].cycleId}`;
  });

  it("keeps as-needed logs private, supports repeated administrations and handles a retried submit once", async () => {
    const cycleId = prefix + "-asneeded";
    const step = { scheduleStepId: prefix + "-asneeded-step", requestId: crypto.randomUUID() };
    const input = { actualDate: date, actualTime: "12:00", actualDoseAmount: "1.25", actualDoseUnit: "mcg", actualVolumeMl: "0.1", injectionSiteId: "abdomen_left_upper" as const, status: "completed" as const };
    await expect(injections.createAsNeededInjectionRecord(other, cycleId, input, step)).rejects.toMatchObject({ code: "not_found" });
    const [first, retried] = await Promise.all([
      injections.createAsNeededInjectionRecord(owner, cycleId, input, step),
      injections.createAsNeededInjectionRecord(owner, cycleId, input, step),
    ]);
    expect(first).toEqual(retried);
    expect(await injections.getInjectionRecordsForCycle(owner, cycleId)).toHaveLength(1);
    const second = await injections.createAsNeededInjectionRecord(owner, cycleId, input, { ...step, requestId: crypto.randomUUID() });
    expect(second.recordId).not.toBe(first.recordId);
    expect(await injections.getInjectionRecordsForCycle(owner, cycleId)).toHaveLength(2);
    expect((await injections.getAsNeededInjectionOptions(owner, date))).toHaveLength(1);
  });

});

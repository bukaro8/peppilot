import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AuthenticatedActor } from "@/lib/auth/policy";

const prefix = `chest-test-${Date.now()}`;
const owner = { userId: `${prefix}-owner`, role: "member" } as AuthenticatedActor;
const other = { userId: `${prefix}-other`, role: "member" } as AuthenticatedActor;
let sql: ReturnType<(typeof import("@/lib/db"))["getPostgresClient"]>;
let rotation: typeof import("@/lib/injection/rotation-service");
let injections: typeof import("@/lib/injection/service");
let events: Awaited<ReturnType<(typeof import("@/lib/protocol-calendar/service"))["getScheduledEvents"]>>;
let leftId: string;
beforeAll(async () => {
  const db = await import("@/lib/db"); sql = db.getPostgresClient();
  rotation = await import("@/lib/injection/rotation-service"); injections = await import("@/lib/injection/service");
  await sql`insert into "user" (id,name,email,email_verified) values (${owner.userId},'Chest owner',${`${prefix}-owner@example.test`},true),(${other.userId},'Chest other',${`${prefix}-other@example.test`},true)`;
  // Legacy writes omit is_enabled; their disabled meaning must survive.
  await sql`insert into member_injection_site_preference (owner_user_id,injection_site_id) values (${owner.userId},'upper_arm_right')`;
  const { createMemberProtocol } = await import("@/lib/member-protocol/service");
  const { startProtocolCycle } = await import("@/lib/protocol-cycle/service");
  const { getScheduledEvents } = await import("@/lib/protocol-calendar/service");
  const draft = await createMemberProtocol(owner, { name: "Chest fixture", description: null, durationDays: 7, schedules: [{ catalogueEntryId: "catalogue-semax", doseAmount: "0.5", doseUnit: "mg", frequency: "daily", daysOfWeek: [], intervalDays: null, timeOfDay: "09:00", startDay: 1, endDay: 7 }] });
  await startProtocolCycle(owner, { protocolId: draft.protocolId, startDate: "2026-12-17" });
  events = await getScheduledEvents(owner, "2026-12-17", "2026-12-23");
});
afterAll(async () => {
  if (!sql) return;
  await sql`delete from protocol_cycle where owner_user_id = ${owner.userId}`;
  await sql`delete from "user" where id in (${owner.userId}, ${other.userId})`;
  await sql.end();
});
const input = (site: "chest_left" | "chest_right", date: string, volume: string | null = null) => ({ status: "completed" as const, actualDate: date, actualTime: "09:00", actualDoseAmount: "0.5", actualDoseUnit: "mg", actualVolumeMl: volume, injectionSiteId: site });
describe("private optional chest sites", () => {
  it("defaults chest off while preserving legacy preferences and history", async () => {
    expect(await rotation.getDisabledInjectionSiteIds(owner)).toEqual(expect.arrayContaining(["upper_arm_right", "chest_left", "chest_right"]));
    expect(await rotation.getDisabledInjectionSiteIds(other)).toEqual(["chest_left", "chest_right"]);
    const initial = await rotation.getInjectionSiteRotation(owner, "2026-12-17");
    expect(initial.suggestedSiteId).not.toMatch(/^chest_/);
    await expect(injections.createInjectionRecord(owner, events[0].id, input("chest_left", "2026-12-17"))).rejects.toMatchObject({ code: "invalid" });
    const [count] = await sql`select count(*)::int as count from injection_record where owner_user_id = ${owner.userId}`;
    expect(count.count).toBe(0);
  });
  it("enables left chest only for its owner, records it and applies standard cooldown", async () => {
    await rotation.updateDisabledInjectionSiteIds(owner, ["chest_right", "upper_arm_right"]);
    expect(await rotation.getDisabledInjectionSiteIds(owner)).not.toContain("chest_left");
    expect(await rotation.getDisabledInjectionSiteIds(other)).toContain("chest_left");
    leftId = (await injections.createInjectionRecord(owner, events[0].id, input("chest_left", "2026-12-17"))).recordId;
    expect((await injections.getInjectionRecord(owner, leftId))?.injectionSiteId).toBe("chest_left");
    for (const [date, colour] of [["2026-12-17", "red"], ["2026-12-18", "yellow"], ["2026-12-19", "green"]]) expect((await rotation.getInjectionSiteRotation(owner, date)).activity.chest_left).toBe(colour);
    await expect(injections.getInjectionRecord(other, leftId)).rejects.toMatchObject({ status: 403 });
  });
  it("records right chest and applies the unchanged larger-volume cooldown", async () => {
    await rotation.updateDisabledInjectionSiteIds(owner, ["upper_arm_right"]);
    const right = await injections.createInjectionRecord(owner, events[1].id, input("chest_right", "2026-12-18", "1"));
    expect((await injections.getInjectionRecord(owner, right.recordId))?.injectionSiteId).toBe("chest_right");
    for (const [date, colour] of [["2026-12-18", "red"], ["2026-12-19", "red"], ["2026-12-20", "yellow"], ["2026-12-21", "green"]]) expect((await rotation.getInjectionSiteRotation(owner, date)).activity.chest_right).toBe(colour);
  });
  it("keeps recorded sites and correction history after disabling chest again", async () => {
    await rotation.updateDisabledInjectionSiteIds(owner, ["chest_left", "chest_right", "upper_arm_right"]);
    await injections.updateInjectionRecord(owner, leftId, { ...input("chest_left", "2026-12-17"), actualDoseAmount: "0.75" });
    const [previous] = await sql`select previous_injection_site_id as site, previous_actual_dose_amount::text as dose from injection_record_history where injection_record_id = ${leftId}`;
    expect(previous).toMatchObject({ site: "chest_left", dose: "0.5000" });
    expect((await injections.getInjectionRecord(owner, leftId))?.injectionSiteId).toBe("chest_left");
    await expect(injections.updateInjectionRecord(owner, leftId, input("chest_right", "2026-12-17"))).rejects.toMatchObject({ code: "invalid" });
    await expect(injections.createInjectionRecord(owner, events[2].id, input("chest_left", "2026-12-19"))).rejects.toMatchObject({ code: "invalid" });
    await expect(injections.updateInjectionRecord(other, leftId, input("chest_left", "2026-12-17"))).rejects.toMatchObject({ status: 403 });
  });
  it("limits recommendations to explicitly enabled chest when all other sites are disabled", async () => {
    const { injectionSites } = await import("@/lib/injection/sites");
    await rotation.updateDisabledInjectionSiteIds(owner, injectionSites.filter(site => site.id !== "chest_right").map(site => site.id));
    const result = await rotation.getInjectionSiteRotation(owner, "2026-12-23");
    expect(result.suggestedSiteId).toBe("chest_right");
    expect(result.disabledSiteIds).toHaveLength(15);
    expect((await rotation.getInjectionSiteRotation(other, "2026-12-23")).disabledSiteIds).toEqual(["chest_left", "chest_right"]);
  });
  it("enforces chest opt-in for as-needed logging too", async () => {
    const { createMemberProtocol } = await import("@/lib/member-protocol/service");
    const { startProtocolCycle } = await import("@/lib/protocol-cycle/service");
    const draft = await createMemberProtocol(owner, { name: "As-needed chest fixture", description: null, durationDays: null, schedules: [{ catalogueEntryId: "catalogue-semax", doseAmount: "0.5", doseUnit: "mg", frequency: "as_needed", daysOfWeek: [], intervalDays: null, timeOfDay: null, startDay: 1, endDay: null }] });
    const cycle = await startProtocolCycle(owner, { protocolId: draft.protocolId, startDate: "2026-12-17" });
    await expect(injections.createAsNeededInjectionRecord(owner, cycle.cycleId, input("chest_left", "2026-12-17"))).rejects.toMatchObject({ code: "invalid" });
    const result = await injections.createAsNeededInjectionRecord(owner, cycle.cycleId, input("chest_right", "2026-12-17"));
    expect((await injections.getInjectionRecord(owner, result.recordId))?.injectionSiteId).toBe("chest_right");
  });

});

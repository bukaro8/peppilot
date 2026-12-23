import { describe, expect, it, vi } from "vitest";
import { claimSuccessCelebration, withSuccessCelebration } from "@/lib/mascot/success-celebration";

describe("confirmed Vialy successes", () => {
  it("preserves redirect parameters and fragment with one stable event ID", () => {
    const href = withSuccessCelebration("/injections?date=2026-12-22&recorded=GLOW#site-dashboard", "injection:record-one");
    const url = new URL(href, "https://protocols.weightpilot.uk");
    expect(url.searchParams.get("recorded")).toBe("GLOW");
    expect(url.searchParams.get("date")).toBe("2026-12-22");
    expect(url.searchParams.get("celebration")).toBe("injection:record-one");
    expect(url.hash).toBe("#site-dashboard");
    expect(withSuccessCelebration("/dashboard", "injection:record-one")).toBe("/dashboard?celebration=injection%3Arecord-one");
  });

  it("deduplicates multiple confirmations for the same action and permits the next action", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    expect(claimSuccessCelebration(storage, "cycle:dedupe")).toBe(true);
    expect(claimSuccessCelebration(storage, "cycle:dedupe")).toBe(false);
    expect(claimSuccessCelebration(storage, "cycle:next")).toBe(true);
  });

  it("uses the stored claim on reload and still deduplicates when storage is blocked", () => {
    expect(claimSuccessCelebration({ getItem: () => "seen", setItem: vi.fn() }, "protocol:reload")).toBe(false);
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: vi.fn() };
    expect(claimSuccessCelebration(blocked, "measurement:blocked")).toBe(true);
    expect(claimSuccessCelebration(blocked, "measurement:blocked")).toBe(false);
    expect(claimSuccessCelebration(null, "")).toBe(false);
  });

  it("identifies each successful save on the same check-in as a separate event", () => {
    const first = new URL(withSuccessCelebration("/journal/check-ins/2026-12-22?saved=1"), "https://example.test");
    const second = new URL(withSuccessCelebration("/journal/check-ins/2026-12-22?saved=1"), "https://example.test");
    expect(first.searchParams.get("celebration")).not.toBe(second.searchParams.get("celebration"));
  });
});

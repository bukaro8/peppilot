import { afterEach, expect, it, vi } from "vitest";
import { detectTimezone, validTimezone } from "@/lib/profile/timezone";

afterEach(() => vi.restoreAllMocks());

it("detects the timezone reported by the browser", () => {
  const options = Intl.DateTimeFormat().resolvedOptions();
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    ...options, timeZone: "Europe/London",
  });
  expect(detectTimezone()).toBe("Europe/London");
});

it("leaves the preference unset when detection fails", () => {
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockImplementation(() => {
    throw new Error("Timezone unavailable");
  });
  expect(detectTimezone()).toBeNull();
});

it("accepts named zones and rejects offsets and unknown identifiers", () => {
  expect(validTimezone("UTC")).toBe(true);
  expect(validTimezone("Asia/Kathmandu")).toBe(true);
  for (const input of ["+01:00", "Planet/Moon", "", null]) expect(validTimezone(input)).toBe(false);
});

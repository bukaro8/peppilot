import { expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CalendarView } from "@/components/protocol-calendar/calendar-view";
import { monthGridDates, indicatorStates, swipePeriod, calendarItems, type CalendarItem } from "@/lib/protocol-calendar/view-model";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const dates = ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13"];
const event = { catalogueEntryId: "glow", cycleId: "cycle", cycleName: "GLOW cycle", date: dates[6], doseAmount: "2.8000", doseUnit: "mg", id: "occurrence", peptideName: "GLOW", revisionId: "revision", scheduleStepId: "step", timeOfDay: "08:00" };
const items: CalendarItem[] = [{ event, state: "pending", record: null }, { event: { ...event, id: "second" }, state: "completed", record: { id: "record", status: "completed", actualDoseAmount: "2.5", actualDoseUnit: "mg", actualDate: dates[6], actualTime: "08:10" } }];
it("aligns month dates Monday–Sunday including leap years and complete final rows", () => {
  const feb = Array.from({ length: 29 }, (_, i) => `2028-02-${String(i + 1).padStart(2, "0")}`);
  const grid = monthGridDates(feb);
  expect(grid[0]).toBeNull();
  expect(grid[1]).toBe("2028-02-01");
  expect(grid).toHaveLength(35);
  expect(grid.filter(Boolean)).toEqual(feb);
});
it("distinguishes horizontal period swipes from taps and vertical scrolling", () => {
  expect(swipePeriod(-90, 10)).toBe("next");
  expect(swipePeriod(90, -10)).toBe("previous");
  expect(swipePeriod(50, 0)).toBeNull();
  expect(swipePeriod(90, 100)).toBeNull();
});
it("keeps multiple daily injections and groups overdue with missed indicators", () => {
  expect(indicatorStates([...items, { ...items[0], state: "overdue" }, { ...items[0], state: "missed" }])).toEqual(["pending", "completed", "missed"]);
  expect(calendarItems([{ event, state: "pending", record: null }])).toHaveLength(1);
});
it("renders descending weekly days, compact expandable rows and correction links", () => {
  const html = renderToStaticMarkup(createElement(CalendarView, { view: "week", selected: dates[6], dates, items, today: dates[6], previous: "2026-11-30", next: "2026-12-14" }));
  expect(html.indexOf('id="agenda-2026-12-13"')).toBeLessThan(html.indexOf('id="agenda-2026-12-12"'));
  expect(html.match(/<details/g)).toHaveLength(2);
  expect(html).toContain("/injections/record");
  expect(html).toContain("/injections/new?occurrence=occurrence");
  expect(html).toContain("2.8");
  expect(html).toContain("08:00");
  expect(html).toContain("Yesterday");
  expect(html).toContain("sticky top-0");
});
it("renders a seven-column month grid and only the selected date agenda", () => {
  const html = renderToStaticMarkup(createElement(CalendarView, { view: "month", selected: dates[6], dates, items, today: dates[6], previous: "2026-11-30", next: "2027-01-01" }));
  expect(html).toContain("Month dates");
  expect(html).toContain('aria-current="date"');
  expect(html).toContain("bg-emerald-500");
  expect(html).toContain("bg-amber-400");
  expect(html).toContain('id="agenda-2026-12-13"');
  expect(html).not.toContain('id="agenda-2026-12-12"');
});

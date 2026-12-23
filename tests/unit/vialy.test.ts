import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Vialy } from "@/components/mascot/vialy";
import { VialySuccess } from "@/components/mascot/vialy-success";
import { vialyGreetingPeriod, vialyImagePath, vialyLabel, vialyPoses, type VialyPose } from "@/lib/mascot/vialy";

describe("approved Vialy artwork", () => {
  it("references exactly ten existing PNGs with correct intrinsic dimensions", () => {
    expect(Object.keys(vialyPoses)).toHaveLength(10);
    const filenames = new Set<string>();
    for (const [pose, art] of Object.entries(vialyPoses)) {
      const bytes = readFileSync(path.join(process.cwd(), "public/images/mascot", art.file));
      expect(bytes.subarray(1, 4).toString()).toBe("PNG");
      expect(bytes.readUInt32BE(16)).toBe(art.width);
      expect(bytes.readUInt32BE(20)).toBe(art.height);
      expect(vialyImagePath(pose as VialyPose)).toContain(encodeURIComponent(art.file));
      filenames.add(art.file);
    }
    expect(filenames.size).toBe(10);
  });
  it("renders optimised images with reserved space and an accessible compound description", () => {
    const html = renderToStaticMarkup(createElement(Vialy, { pose: "thumbsUp", label: "GLOW", size: "large" }));
    expect(html).toContain("aspect-ratio:");
    expect(html).toContain("labelled GLOW");
    expect(html).toContain("/_next/image");
    expect(html).toContain('loading="lazy"');
    expect(html).toContain("truncate");
    expect(html).not.toContain("vialy-greet");
  });
  it("omits labels on occluded or unsuitable poses", () => {
    for (const [pose, art] of Object.entries(vialyPoses)) {
      if (art.labelBox) continue;
      const html = renderToStaticMarkup(createElement(Vialy, { pose: pose as VialyPose, label: "GLOW" }));
      expect(html).not.toContain("GLOW");
    }
  });
  it("never renders the prohibited belly label, including whitespace and case variants", () => {
    for (const label of ["TRT Clinic", "trt   CLINIC", "TRT-Clinic", "TRT_Clinic"]) {
      expect(vialyLabel(label)).toBeUndefined();
      const html = renderToStaticMarkup(createElement(Vialy, { label }));
      expect(html.toLowerCase()).not.toContain("clinic");
    }
    expect(vialyLabel("  hCG ")).toBe("hCG");
  });
  it("keeps optional animation gated by reduced-motion preference", () => {
    const html = renderToStaticMarkup(createElement(Vialy, { animated: true }));
    expect(html).toContain("vialy-greet");
    const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
    expect(css).toContain("@media (prefers-reduced-motion: no-preference)");
  });
  it("uses saved timezone and DST when choosing a greeting", () => {
    expect(vialyGreetingPeriod(new Date("2026-03-29T11:00:00Z"), "Europe/London")).toBe("afternoon");
    expect(vialyGreetingPeriod(new Date("2026-03-29T11:00:00Z"), "UTC")).toBe("morning");
    expect(vialyGreetingPeriod(new Date("2026-12-13T17:00:00Z"), "Asia/Tokyo")).toBe("evening");
    expect(vialyGreetingPeriod(new Date("2026-12-13T23:00:00Z"), "Europe/London")).toBe("evening");
    expect(vialyGreetingPeriod(new Date("2026-12-13T09:00:00Z"), null)).toBe("morning");
  });
  it("keeps success confirmation inline and accessible", () => {
    const confirmation = { label: "GLOW", children: "Injection record saved." };
    const html = renderToStaticMarkup(createElement(VialySuccess, confirmation));
    expect(html).toContain('role="status"');
    expect(html).toContain("Injection record saved.");
    expect(html).toContain("lucide-check");
    expect(html).not.toContain("vialy-bounce");
  });
});

describe("Vialy Phase 2 contexts", () => {
  it("resolves contexts and safely falls back for unsupported poses", async () => {
    const { resolveVialyPose, vialyContexts } = await import("@/lib/mascot/vialy");
    for (const pose of Object.values(vialyContexts)) expect(resolveVialyPose(pose)).toBe(pose);
    for (const pose of [null, undefined, "missing", "toString", "__proto__"]) expect(resolveVialyPose(pose)).toBe("welcome");
  });
  it("provides responsive sizes, accessible text and prioritised hero loading", () => {
    for (const size of ["small", "medium", "large", "hero"] as const) {
      const html = renderToStaticMarkup(createElement(Vialy, { size, description: "Your companion" }));
      expect(html).toContain('alt="Your companion."');
      expect(html).toContain("aspect-ratio:");
    }
    const html = renderToStaticMarkup(createElement(Vialy, { size: "hero", priority: true }));
    expect(html).toContain("w-80");
    expect(html).not.toContain('loading="lazy"');
  });
  it("contains long labels without changing the name or artwork", () => {
    const label = "A very long private compound and ingredient name";
    const html = renderToStaticMarkup(createElement(Vialy, { label }));
    expect(html).toContain(label);
    expect(html).toContain("truncate");
    expect(html).toContain("width:31%");
  });
  it("celebrates only a fully completed non-future calendar day", async () => {
    const { calendarVialyState } = await import("@/lib/mascot/vialy");
    expect(calendarVialyState([], "2026-12-13", "2026-12-13")).toBe("empty");
    expect(calendarVialyState(["completed", "completed"], "2026-12-13", "2026-12-13")).toBe("complete");
    for (const unresolved of ["pending", "missed", "overdue", "skipped"]) expect(calendarVialyState(["completed", unresolved], "2026-12-13", "2026-12-13")).toBeNull();
    expect(calendarVialyState(["completed"], "2026-12-14", "2026-12-13")).toBeNull();
  });
  it("acknowledges only a verified first injection once per account and browser", async () => {
    const { claimFirstInjection } = await import("@/lib/mascot/vialy");
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    expect(claimFirstInjection(storage, "owner", 0)).toBe(false);
    expect(claimFirstInjection(storage, "owner", 2)).toBe(false);
    expect(claimFirstInjection(storage, "owner", 1)).toBe(true);
    expect(claimFirstInjection(storage, "owner", 1)).toBe(false);
    expect(claimFirstInjection(storage, "another", 1)).toBe(true);
    expect(claimFirstInjection({ getItem: () => { throw Error("blocked"); }, setItem: () => {} }, "owner", 1)).toBe(false);
  });
  it("renders a useful empty state without requiring the artwork", async () => {
    const { VialyState } = await import("@/components/mascot/vialy-state");
    const html = renderToStaticMarkup(VialyState({ context: "journal", title: "No entries", href: "/journal/measurements/new", action: "Add a measurement" }));
    expect(html).toContain("No entries");
    expect(html).toContain('href="/journal/measurements/new"');
    expect(html).toContain("Add a measurement");
  });
});

describe("protocol-aware Vialy compositions", () => {
  it("uses meaningful short labels and suppresses prohibited names before shortening", async () => {
    const { shortVialyLabel } = await import("@/lib/mascot/vialy");
    expect(shortVialyLabel("GLOW — Most Used")).toBe("GLOW");
    expect(shortVialyLabel("hCG")).toBe("hCG");
    expect(shortVialyLabel("Retatrutide – Conservative")).toBe("Retatrutide");
    expect(shortVialyLabel("TRT Clinic — Private")).toBeUndefined();
    expect(shortVialyLabel(undefined)).toBeUndefined();
  });
  it("keeps the planner illustrative without inventing doses", async () => {
    const { VialyPlanner } = await import("@/components/mascot/vialy-planner");
    const html = renderToStaticMarkup(createElement(VialyPlanner));
    expect(html).toContain("Your plan");
    expect(html).toContain("your schedule stays yours");
    expect(html).toContain("labelled PepPilot");
    expect(html).not.toMatch(/\b(mg|mcg|IU)\b/);
    expect(html).toContain("aspect-[1.55]");
  });
  it("keeps summary text independent of the labelled artwork", async () => {
    const { VialyProtocolHeading } = await import("@/components/mascot/vialy-protocol-heading");
    const html = renderToStaticMarkup(VialyProtocolHeading({ label: "GLOW — Most Used", children: createElement("h1", null, "GLOW — Most Used") }));
    expect(html).toContain("<h1>GLOW — Most Used</h1>");
    expect(html).toContain("labelled GLOW");
    expect(html).toContain("min-w-0");
  });
});

describe("compact card mascot", () => {
  it("uses deterministic contexts without celebratory missed/skipped poses", async () => {
    const { cardVialyPose } = await import("@/lib/mascot/vialy");
    expect(cardVialyPose("cycle", "active")).toBe("confident");
    expect(cardVialyPose("calendar", "pending")).toBe("wave");
    expect(cardVialyPose("library")).toBe("welcome");
    expect(cardVialyPose("draft")).toBe("wave");
    expect(cardVialyPose("injection", "completed")).toBe("thumbsUp");
    for (const status of ["missed", "skipped", "overdue", "cancelled", "paused"]) expect(cardVialyPose("calendar", status)).toBe("relaxed");
  });
  it("only shows labels readable at card size", async () => {
    const { cardVialyLabel } = await import("@/lib/mascot/vialy");
    expect(cardVialyLabel("GLOW — Most Used")).toBe("GLOW");
    expect(cardVialyLabel("hCG")).toBe("hCG");
    expect(cardVialyLabel("TRT")).toBe("TRT");
    expect(cardVialyLabel("Retatrutide")).toBe("Reta");
    expect(cardVialyLabel("NAD+ with wolverine")).toBe("NAD+");
    expect(cardVialyLabel("TRT Clinic")).toBeUndefined();
    expect(cardVialyLabel("GLOW", true)).toBeUndefined();
  });
  it("keeps decorative slots silent, non-interactive, lazy and still", async () => {
    const { CardVialy } = await import("@/components/mascot/card-vialy");
    const html = renderToStaticMarkup(createElement(CardVialy, { context: "draft", label: "GLOW" }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('alt=""');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain("GLOW");
    expect(html).toContain("pointer-events-none");
    expect(html).not.toContain("vialy-greet");
    expect(html).not.toContain("vialy-bounce");
    const dense = renderToStaticMarkup(createElement(CardVialy, { context: "calendar", dense: true, label: "GLOW" }));
    expect(dense).toContain("w-8");
    expect(dense).not.toContain("GLOW");
  });
  it("reserves card space and keeps card text separate from artwork", async () => {
    const { CardVialyRow } = await import("@/components/mascot/card-vialy");
    const html = renderToStaticMarkup(CardVialyRow({ context: "library", label: "GLOW", children: createElement("h2", null, "GLOW") }));
    expect(html).toContain("min-w-0 flex-1");
    expect(html).toContain("aspect-ratio:");
    expect(html).toContain("<h2>GLOW</h2>");
    expect(html).toContain("w-18");
  });
});

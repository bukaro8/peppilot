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
    const html = renderToStaticMarkup(VialySuccess({ label: "GLOW", children: "Injection record saved." }));
    expect(html).toContain('role="status"');
    expect(html).toContain("Injection record saved.");
    expect(html).toContain("thumbs up");
  });
});

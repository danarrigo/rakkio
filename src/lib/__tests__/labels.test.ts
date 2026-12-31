import { describe, expect, it } from "vitest";
import { BADGE_INK, LABEL_META, LABEL_ORDER } from "@/lib/labels";

const PANEL_SURFACES = {
  panel: "#13161b",
  activeRow: "#222833",
  activeCell: "#2e3643",
};

function linearRgb(hex: string): [number, number, number] {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return [channel(1), channel(3), channel(5)];
}

function luminance(hex: string): number {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function lab(hex: string): [number, number, number] {
  const [r, g, b] = linearRgb(hex);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(luminance(hex));
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

function colorDistance(a: string, b: string): number {
  const [first, second] = [lab(a), lab(b)];
  return Math.hypot(...first.map((value, i) => value - second[i]));
}

describe("move label styling", () => {
  it("covers all seven labels in severity order", () => {
    expect(LABEL_ORDER).toEqual([
      "book",
      "best",
      "great",
      "good",
      "meh",
      "bad",
      "blunder",
    ]);
    expect(Object.keys(LABEL_META).sort()).toEqual([...LABEL_ORDER].sort());
  });

  it.each(LABEL_ORDER)("%s badge text meets 4.5:1 on its fill", (label) => {
    expect(contrast(BADGE_INK, LABEL_META[label].color)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(LABEL_ORDER)("%s text meets 4.5:1 on every panel surface", (label) => {
    for (const surface of Object.values(PANEL_SURFACES)) {
      expect(contrast(LABEL_META[label].color, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives every label a clearly different tone and name", () => {
    expect(new Set(LABEL_ORDER.map((l) => LABEL_META[l].display)).size).toBe(7);
    for (const [i, a] of LABEL_ORDER.entries()) {
      for (const b of LABEL_ORDER.slice(i + 1)) {
        expect(
          colorDistance(LABEL_META[a].color, LABEL_META[b].color),
          `${a} vs ${b}`
        ).toBeGreaterThan(20);
      }
    }
  });
});

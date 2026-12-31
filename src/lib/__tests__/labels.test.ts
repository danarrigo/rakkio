import { describe, expect, it } from "vitest";
import { LABEL_META, LABEL_ORDER } from "../labels";

function hexFrom(className: string): string {
  const match = className.match(/#([0-9a-f]{6})/i);
  if (!match) throw new Error(`No solid hex color in "${className}"`);
  return match[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("move label badges", () => {
  it.each(LABEL_ORDER)("%s text has at least 4.5:1 contrast on its badge", (label) => {
    const meta = LABEL_META[label];
    expect(
      contrast(hexFrom(meta.textClass), hexFrom(meta.bgClass))
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("gives every label its own badge color", () => {
    const backgrounds = LABEL_ORDER.map((label) => LABEL_META[label].bgClass);
    expect(new Set(backgrounds).size).toBe(LABEL_ORDER.length);
  });
});

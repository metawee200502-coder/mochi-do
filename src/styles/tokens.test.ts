import { describe, expect, it } from "vitest";
import { categoryColors, colors, statusColors } from "./tokens";

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe("design tokens meet WCAG AA (4.5:1) for text", () => {
  it.each(Object.entries(categoryColors))("category %s", (_, pair) => {
    expect(contrast(pair.bg, pair.ink)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(statusColors))("status %s", (_, pair) => {
    expect(contrast(pair.bg, pair.ink)).toBeGreaterThanOrEqual(4.5);
  });

  it("body text on the app background", () => {
    expect(contrast(colors.app, colors.ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.app, colors.inkMuted)).toBeGreaterThanOrEqual(4.5);
  });

  it("ink on the primary button", () => {
    expect(contrast(colors.primary, colors.ink)).toBeGreaterThanOrEqual(4.5);
  });
});

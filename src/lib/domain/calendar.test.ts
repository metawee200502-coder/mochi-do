import { describe, expect, it } from "vitest";
import { addMonths, monthGrid, parseMonth } from "./calendar";

describe("calendar", () => {
  it("parses a month key and falls back on bad input", () => {
    const fallback = { year: 2026, month: 12 };
    expect(parseMonth("2027-01", fallback)).toEqual({ year: 2027, month: 1 });
    expect(parseMonth("2027-13", fallback)).toEqual(fallback);
    expect(parseMonth(undefined, fallback)).toEqual(fallback);
  });

  it("adds months across year boundaries", () => {
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it("builds a 6-week grid starting on Sunday", () => {
    const grid = monthGrid({ year: 2026, month: 12 }); // 1 Dec 2026 is a Tuesday
    expect(grid).toHaveLength(42);
    expect(grid[0]).toEqual({ key: "2026-11-29", day: 29, inMonth: false });
    expect(grid[2]).toEqual({ key: "2026-12-01", day: 1, inMonth: true });
    expect(grid.filter((d) => d.inMonth)).toHaveLength(31);
  });
});

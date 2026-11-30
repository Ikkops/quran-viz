import { describe, expect, it } from "vitest";
import type { Verse } from "../types/quran";
import { railIndexAt, railStops } from "./ayahRail";

const v = (l: number) => ({ l }) as Verse;

describe("ayah rail", () => {
  it("gives each ayah a share by its letters and finds it back", () => {
    const stops = railStops([v(10), v(30), v(60)]);
    expect([...stops]).toEqual([0, 0.1, 0.4, 1]);
    expect(railIndexAt(stops, 0)).toBe(0);
    expect(railIndexAt(stops, 0.09)).toBe(0);
    expect(railIndexAt(stops, 0.1)).toBe(1);
    expect(railIndexAt(stops, 0.99)).toBe(2);
    // Past either end (a drag off the rail) clamps.
    expect(railIndexAt(stops, -0.5)).toBe(0);
    expect(railIndexAt(stops, 1.5)).toBe(2);
  });
});

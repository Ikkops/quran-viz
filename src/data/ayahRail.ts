import type { Verse } from "../types/quran";

/** Where each ayah starts on the rail, as a share of its height (by letters),
 *  plus 1 at the end. */
export function railStops(verses: Verse[]): Float64Array {
  const out = new Float64Array(verses.length + 1);
  const total = verses.reduce((n, v) => n + Math.max(1, v.l), 0) || 1;
  let at = 0;
  verses.forEach((v, i) => {
    out[i] = at / total;
    at += Math.max(1, v.l);
  });
  out[verses.length] = 1;
  return out;
}

/** The index of the ayah at share `y` (0–1) of the rail. */
export function railIndexAt(stops: Float64Array, y: number): number {
  let lo = 0;
  let hi = stops.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (stops[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return Math.max(0, lo);
}

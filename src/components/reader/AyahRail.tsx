import { useEffect, useMemo, useRef, type PointerEvent } from "react";
import type { Surah, Verse } from "../../types/quran";
import { ayahPlace } from "../../data/selectors";
import { tokens } from "../../theme/tokens";
import { railIndexAt, railStops } from "../../data/ayahRail";

const W = 10;

/**
 * The reader's scrollbar: the scope from top to bottom, one band per ayah (as
 * tall as its letters, in its place colour, a paper gap between ayahs where
 * there is room), the ayahs on screen at full strength with an ink bar beside
 * them, the rest faded. Press or drag to go to an ayah. It redraws on the
 * list's own change events (scroll, measure), so a scroll re-renders nothing.
 * Decorative for assistive tech: the list scrolls as before.
 */
export function AyahRail({
  verses,
  surahMap,
  dark,
  top,
  visible,
  subscribe,
  onPick,
}: {
  verses: Verse[];
  surahMap: Map<number, Surah>;
  dark: boolean;
  /** Room for the reader's head above it, px. */
  top: number;
  /** The first and last ayah id on screen. */
  visible: () => [number, number] | null;
  subscribe: (f: () => void) => () => void;
  onPick: (id: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stops = useMemo(() => railStops(verses), [verses]);
  const first = verses[0]?.id ?? 0;

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const h = cv.offsetHeight;
      if (h <= 0) return;
      const zoom = cv.getBoundingClientRect().height / h || 1;
      const scale = (window.devicePixelRatio || 1) * zoom;
      if (cv.width !== Math.round(W * scale)) cv.width = Math.round(W * scale);
      if (cv.height !== Math.round(h * scale)) cv.height = Math.round(h * scale);
      const g = cv.getContext("2d");
      if (!g) return;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.clearRect(0, 0, W, h);
      const tk = tokens(dark);
      const colour = { Meccan: tk.makki, Medinan: tk.madani, Hijra: tk.hijra };
      const [from, to] = visible() ?? [0, -1];
      verses.forEach((v, i) => {
        const y = stops[i] * h;
        const tall = (stops[i + 1] - stops[i]) * h;
        // A surah's first ayah after another surah: a wider gap.
        const gap = i > 0 && v.a === 1 ? 2 : tall >= 3 ? 1 : 0;
        g.globalAlpha = v.id >= from && v.id <= to ? 1 : 0.45;
        g.fillStyle = colour[ayahPlace(v, surahMap)];
        g.fillRect(3, y + gap, W - 3, Math.max(0.5, tall - gap));
      });
      g.globalAlpha = 1;
      if (to >= from && verses.length) {
        const a = Math.max(0, from - first);
        const b = Math.min(verses.length - 1, to - first);
        const y0 = stops[a] * h;
        const y1 = Math.max(y0 + 6, stops[b + 1] * h);
        g.fillStyle = tk.ink;
        g.fillRect(0, Math.min(y0, h - 6), 2, y1 - y0);
      }
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    draw();
    const off = subscribe(later);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    ro?.observe(cv);
    return () => {
      off();
      ro?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [verses, stops, surahMap, dark, first, visible, subscribe]);

  const last = useRef(-1);
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = railIndexAt(stops, (e.clientY - r.top) / (r.height || 1));
    const id = verses[i]?.id;
    if (id === undefined || id === last.current) return;
    last.current = id;
    onPick(id);
  };

  if (!verses.length) return null;
  return (
    <div
      aria-hidden
      data-no-swipe
      className="absolute bottom-2 right-0 flex w-5 cursor-pointer touch-none justify-center transition-[top] duration-200 touch:w-7"
      style={{ top: top + 4 }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        last.current = -1;
        pick(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) pick(e);
      }}
    >
      <canvas ref={canvas} className="block h-full" style={{ width: W }} />
    </div>
  );
}

import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  READING_LOG_KEY,
  readingLog,
  resetReadingStore,
  setListening,
  useReadingTimer,
} from "./readingStore";

describe("reading time when the app goes into the background", () => {
  let visibility: DocumentVisibilityState;
  const changeVisibility = (state: DocumentVisibilityState) => {
    visibility = state;
    document.dispatchEvent(new Event("visibilitychange"));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 8, 12));
    visibility = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
    resetReadingStore();
  });

  it("saves the last partial tick on leaving and skips time away", () => {
    const { unmount } = renderHook(() => useReadingTimer(true));
    vi.advanceTimersByTime(9000);
    changeVisibility("hidden");
    expect(localStorage.getItem(READING_LOG_KEY)).toBe('{"2026-03-08":9}');
    vi.advanceTimersByTime(18000);
    changeVisibility("visible");
    vi.advanceTimersByTime(4000);
    unmount();
    expect(readingLog()).toEqual({ "2026-03-08": 13 });
  });

  it("counts uninterrupted listening across both visibility changes exactly once", () => {
    setListening(true);
    const { unmount } = renderHook(() => useReadingTimer(true));
    vi.advanceTimersByTime(9000);
    changeVisibility("hidden");
    vi.advanceTimersByTime(4000);
    changeVisibility("visible");
    vi.advanceTimersByTime(2000);
    unmount();
    expect(readingLog()).toEqual({ "2026-03-08": 15 });
  });

  it("only counts the part spent listening while hidden", () => {
    visibility = "hidden";
    const { unmount } = renderHook(() => useReadingTimer(true));
    vi.advanceTimersByTime(4000);
    setListening(true);
    vi.advanceTimersByTime(8000);
    setListening(false);
    vi.advanceTimersByTime(3000);
    changeVisibility("visible");
    unmount();
    expect(readingLog()).toEqual({ "2026-03-08": 8 });
  });
});

import { fireEvent, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useListVirtualizer } from "./useListVirtualizer";

it("starts a new surah at its first row before the next scroll event", () => {
  // Give the real virtualizer a viewport, as jsdom does not lay out elements.
  const list = document.createElement("div");
  Object.defineProperty(list, "offsetHeight", { value: 600 });
  const { result, rerender } = renderHook(
    (surah: number) => {
      const options = {
        scopeKey: `surah:${surah}`,
        count: surah === 2 ? 286 : 200,
        getScrollElement: () => list,
        estimateSize: () => 170,
        getItemKey: (i: number) => (surah === 2 ? 8 : 294) + i,
      };
      return useListVirtualizer(options);
    },
    { initialProps: 2 },
  );
  const first = () => result.current.virtualizer.getVirtualItems()[0];
  list.scrollTop = 17500;
  fireEvent.scroll(list);
  expect(first().index).toBeGreaterThan(90);
  rerender(2);
  expect(first().index).toBeGreaterThan(90);

  // Resetting the DOM scroll alone used to leave the new list far down the
  // page, rendering empty space before the first mounted row.
  list.scrollTop = 0;
  rerender(3);
  expect(first()).toMatchObject({ index: 0, key: 294, start: 0 });
});

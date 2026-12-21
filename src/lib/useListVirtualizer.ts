import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import {
  Virtualizer,
  elementScroll,
  observeElementOffset,
  observeElementRect,
  type VirtualizerOptions,
} from "@tanstack/react-virtual";

type Options = Omit<
  VirtualizerOptions<HTMLDivElement, Element>,
  "observeElementRect" | "observeElementOffset" | "scrollToFn" | "onChange"
>;

/**
 * `useVirtualizer` (same instance, same options), except that a scroll does
 * not re-render the component that owns it: the rows subscribe and re-render
 * alone, and the owner hears only when scrolling starts and stops
 * (`scrolling`). The reader is a big component; re-rendering all of it each
 * time a row crossed the screen's edge made those scroll frames long.
 */
export function useListVirtualizer({
  scopeKey,
  ...options
}: Options & { scopeKey: string }) {
  // One set for the hook's life (state, not a ref: it is read while rendering).
  const [subs] = useState(() => new Set<() => void>());
  const [scrolling, setScrolling] = useState(false);
  const resolved: VirtualizerOptions<HTMLDivElement, Element> = {
    observeElementRect,
    observeElementOffset,
    scrollToFn: elementScroll,
    ...options,
    onChange: (v, sync) => {
      const notify = () => subs.forEach((f) => f());
      if (sync) flushSync(notify);
      else notify();
      setScrolling(v.isScrolling);
    },
  };
  // Each reader window starts at the top. Reusing the old scroll offset
  // mounts distant rows first, and measuring them can scroll the new list
  // back down even after its scrollTop was cleared. Keep the subscriptions.
  // Options change on every render and are applied below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const virtualizer = useMemo(() => new Virtualizer(resolved), [scopeKey]);
  virtualizer.setOptions(resolved);
  useLayoutEffect(() => virtualizer._didMount(), [virtualizer]);
  useLayoutEffect(() => virtualizer._willUpdate());
  const subscribe = useCallback(
    (f: () => void) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    [subs],
  );
  return { virtualizer, scrolling, subscribe };
}

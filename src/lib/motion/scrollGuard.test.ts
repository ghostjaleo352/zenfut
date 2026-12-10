import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCROLLING_CLASS, SETTLE_MS, initScrollGuard, type ScrollDoc } from './scrollGuard';

/** A stand-in document: one scroll listener and the root's class list (no DOM library needed). */
function fakeDoc() {
  const classes = new Set<string>();
  let listener: (() => void) | null = null;
  const doc = {
    documentElement: { classList: { add: (c: string) => { classes.add(c); }, remove: (c: string) => { classes.delete(c); } } },
    addEventListener: (_type: string, fn: () => void) => { listener = fn; },
    removeEventListener: () => { listener = null; },
  } as unknown as ScrollDoc;
  return { doc, scroll: () => listener?.(), marked: () => classes.has(SCROLLING_CLASS) };
}

describe('initScrollGuard', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('marks the page while it scrolls and clears the mark once the scrolling settles', () => {
    vi.useFakeTimers();
    const { doc, scroll, marked } = fakeDoc();
    const stop = initScrollGuard(doc);

    scroll();
    expect(marked()).toBe(true);
    vi.advanceTimersByTime(SETTLE_MS - 10);
    scroll();
    vi.advanceTimersByTime(SETTLE_MS - 10);
    expect(marked()).toBe(true);
    vi.advanceTimersByTime(20);
    expect(marked()).toBe(false);

    stop();
    scroll();
    expect(marked()).toBe(false);
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCROLLING_CLASS, SETTLE_MS, initScrollGuard } from './scrollGuard';

describe('initScrollGuard', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('marks the page while it scrolls and clears the mark once the scrolling settles', () => {
    vi.useFakeTimers();
    const stop = initScrollGuard(document);
    const box = document.createElement('div');
    document.body.appendChild(box);

    box.dispatchEvent(new Event('scroll'));
    expect(document.documentElement.classList.contains(SCROLLING_CLASS)).toBe(true);
    vi.advanceTimersByTime(SETTLE_MS - 10);
    box.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(SETTLE_MS - 10);
    expect(document.documentElement.classList.contains(SCROLLING_CLASS)).toBe(true);
    vi.advanceTimersByTime(20);
    expect(document.documentElement.classList.contains(SCROLLING_CLASS)).toBe(false);

    stop();
    box.dispatchEvent(new Event('scroll'));
    expect(document.documentElement.classList.contains(SCROLLING_CLASS)).toBe(false);
  });
});

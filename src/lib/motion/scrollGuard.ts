/**
 * Smooth wheel scrolling (user, 08-12-2026: "cuando bajo con la ruedita del ratón va con un poco de lag").
 * While any container scrolls, `html.is-scrolling` is set (styles/boxMotion.css): the boxes and rows stop reacting to the
 * pointer (no hover light / rim / halo repaint as they slide under a still cursor) and the moving rims pause. It is
 * cleared SETTLE_MS after the last scroll event, so a hover comes back as soon as the wheel stops.
 */
export const SCROLLING_CLASS = 'is-scrolling';
export const SETTLE_MS = 160;

/** What the guard needs of the document (the real one in the app; a stand-in in tests). */
export type ScrollDoc = Pick<Document, 'addEventListener' | 'removeEventListener'> & { documentElement: { classList: Pick<DOMTokenList, 'add' | 'remove'> } };

export function initScrollGuard(doc: ScrollDoc = document): () => void {
  const root = doc.documentElement;
  let timer = 0;
  const settle = () => { timer = 0; root.classList.remove(SCROLLING_CLASS); };
  const onScroll = () => {
    if (!timer) root.classList.add(SCROLLING_CLASS);
    else globalThis.clearTimeout(timer);
    timer = globalThis.setTimeout(settle, SETTLE_MS) as unknown as number;
  };
  // Scroll does not bubble: listen in the capture phase to catch every scroll container.
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  return () => {
    doc.removeEventListener('scroll', onScroll, { capture: true });
    if (timer) globalThis.clearTimeout(timer);
    root.classList.remove(SCROLLING_CLASS);
  };
}

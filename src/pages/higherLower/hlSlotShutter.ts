import gsap from 'gsap';
import { buildShutter } from '../../lib/motion/shutterLayers';
import '../../styles/shutter.css';

/**
 * Higher/Lower win, right side: the generator's storage shutter (same artwork and motion as the tile -> detail transition,
 * lib/motion/shutterLayers.ts + auroraTimeline.ts) closes the empty slot while the next card flies to the table, and
 * rolls up once the round has moved on, revealing the new "?" card. Its own fixed layer over the slot; transform /
 * opacity only. Removed when it has opened (or after SAFETY_MS whatever happens).
 */

const HOUSING_S = 0.36;
const HOUSING_REST = -36;
const DROP_AT = 0.28;
const DROP_S = 0.5;
const OPEN_S = 0.6;
/** Closed and still for at least this long before it may open. */
const MIN_CLOSED_S = 0.2;
const SAFETY_MS = 6000;
/** Margin of the shutter around the card, as a share of its width / height (each side). */
const PAD_X = 0.14;
const PAD_Y = 0.07;

export interface SlotShutter {
  /** Rolls the shutter up (once) and removes it at the end. */
  open(): void;
}

const div = (className: string): HTMLElement => {
  const node = document.createElement('div');
  node.className = className;
  return node;
};

export function closeSlotShutter(card: HTMLElement): SlotShutter {
  const c = card.getBoundingClientRect();
  // Wider and taller than the card, so the rails and the curtain's edges never cut into the card (its glow included).
  const padX = c.width * PAD_X;
  const padY = c.height * PAD_Y;
  const r = { left: c.left - padX, top: c.top - padY, width: c.width + padX * 2, height: c.height + padY * 2 };
  const box = div('hl-shutter');
  box.setAttribute('aria-hidden', 'true');
  Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const clip = div('hl-shutter-clip');
  const s = buildShutter(r.width, r.height);
  // No dark room: what is under the curtain is the slot itself (empty, then the new card).
  clip.append(...s.clipChildren.filter((n) => n !== s.room));
  box.append(clip, s.housing);
  document.body.append(box);

  let opened = false;
  let openTl: gsap.core.Timeline | null = null;
  const remove = (): void => {
    window.clearTimeout(safety);
    closeTl.kill();
    openTl?.kill();
    box.remove();
  };
  const safety = window.setTimeout(remove, SAFETY_MS);

  gsap.set(s.housing, { yPercent: -290, opacity: 0 });
  gsap.set(s.rails, { opacity: 0, scaleY: 0.9 });
  gsap.set(s.curtain, { yPercent: -100 });
  gsap.set(s.glint, { xPercent: -55, opacity: 0 });

  const land = DROP_AT + DROP_S;
  const closeTl = gsap.timeline()
    .to(s.housing, { opacity: 1, duration: 0.12, ease: 'none' }, 0)
    .to(s.housing, { yPercent: HOUSING_REST, duration: HOUSING_S, ease: 'back.out(1.5)' }, 0)
    .to(s.rails, { opacity: 1, scaleY: 1, duration: 0.3, ease: 'power2.out' }, 0.12)
    .to(s.shade, { opacity: 1, duration: 0.3, ease: 'sine.out' }, 0.2)
    // The curtain falls with real acceleration and bounces once on the floor; the ring of the logo lights up.
    .to(s.curtain, { yPercent: 0, duration: DROP_S, ease: 'power2.in' }, DROP_AT)
    .to(s.curtain, { y: -6, duration: 0.07, ease: 'power2.out' }, land)
    .to(s.curtain, { y: 0, duration: 0.11, ease: 'power2.in' }, land + 0.07)
    .to(s.glow, { opacity: 1, duration: 0.08, ease: 'none' }, land)
    .to(s.glow, { opacity: 0.55, duration: 0.3, ease: 'sine.out' }, land + 0.08)
    .set(s.glint, { xPercent: -55 }, land)
    .to(s.glint, { opacity: 1, duration: 0.14, ease: 'none' }, land)
    .to(s.glint, { xPercent: 55, duration: 0.6, ease: 'power2.inOut' }, land)
    .to(s.glint, { opacity: 0, duration: 0.25, ease: 'sine.in' }, land + 0.35);

  return {
    open() {
      if (opened) return;
      opened = true;
      const wait = Math.max(0, land + MIN_CLOSED_S - closeTl.time());
      openTl = gsap.timeline({ delay: wait, onComplete: remove })
        // Rolls up into the housing, accelerating, the slats compress; then the housing and rails leave.
        .to(s.curtain, { yPercent: -100, scaleY: 0.72, duration: OPEN_S, ease: 'power2.in' }, 0)
        .to(s.glow, { opacity: 0, duration: OPEN_S * 0.5, ease: 'sine.in' }, 0)
        .to(s.housingGlint, { opacity: 1, duration: 0.2, ease: 'sine.out' }, 0)
        .to(s.housingGlint, { opacity: 0, duration: 0.4, ease: 'sine.in' }, 0.3)
        .to(s.rails, { opacity: 0, duration: 0.25, ease: 'sine.in' }, OPEN_S - 0.1)
        .to(s.housing, { yPercent: -290, opacity: 0, duration: 0.32, ease: 'power2.in' }, OPEN_S);
    },
  };
}

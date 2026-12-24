import gsap from 'gsap';
import { buildFlightLayers } from '../../lib/motion/cardFlightLayers';

/**
 * Higher/Lower win: the next card (right) takes off, whirls in 3D like the player sheet's "card flight" tornado while it
 * travels, and is slammed onto the known card (left), which is crushed under it. Same layers and look as the card flight
 * (lib/motion/cardFlightLayers.ts: front = the whole card, back = its rarity design, shadow, glow, flash, shockwave);
 * a shorter timeline of its own. Transform / opacity only. Calls `done` once (also if it is skipped or fails).
 */

const LIFT = 0.22;
const TRAVEL = 0.72;
const SLAM = 0.16;
const SETTLE = 0.34;
/** Whole turns of the tornado: it brakes to rest face up. */
const TURNS = 4;
const SAFETY_MS = 3000;

export function playHlTransfer(nextCard: HTMLElement, knownCard: HTMLElement, table: HTMLElement | null, done: () => void): void {
  let finished = false;
  const from = nextCard.getBoundingClientRect();
  const to = knownCard.getBoundingClientRect();
  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.clearTimeout(safety);
    tl.kill();
    // The page commits the next round first (synchronously): the new card is already on the table under the flying
    // copy, so removing the copy afterwards never shows the old card for a frame (the "mini cut" at the end).
    try {
      done();
    } finally {
      // Only what this animation set: the cards' own inline style (width, colour variables) belongs to React.
      gsap.set([nextCard, knownCard], { clearProps: 'opacity,transform,transformOrigin' });
      if (table) gsap.set(table, { clearProps: 'transform' });
      layers.stage.remove();
    }
  };
  const layers = buildFlightLayers(nextCard, { left: to.left, top: to.top, width: to.width, height: to.height }, 0);
  const { stage, hold, spin, shadow, glow, flash, shock } = layers;
  document.body.append(stage);
  stage.addEventListener('click', finish, { once: true });
  const safety = window.setTimeout(finish, SAFETY_MS);

  // The flying copy starts exactly on the next card; every transform is relative to the landing place (the known card).
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  const scale0 = from.width / to.width;
  gsap.set(nextCard, { opacity: 0 });
  gsap.set(hold, { x: dx, y: dy, scale: scale0 });
  gsap.set(spin, { rotateY: 0, rotateX: 0 });
  gsap.set([shadow, glow], { opacity: 0 });

  const impact = LIFT + TRAVEL + SLAM;
  const tl = gsap.timeline({ onComplete: finish });
  // Lift: up and towards the viewer, tilted.
  tl.to(hold, { y: dy - 46, scale: scale0 * 1.16, duration: LIFT, ease: 'power3.out' }, 0)
    .to(spin, { rotateX: 12, duration: LIFT, ease: 'power2.out' }, 0)
    .to(shadow, { opacity: 0.8, duration: LIFT }, 0)
    // Tornado while it travels: the spin speeds up, the gold glow rises.
    .to(hold, { x: dx * 0.15, y: -38, scale: 1.12, duration: TRAVEL, ease: 'power2.inOut' }, LIFT)
    .to(spin, { rotateY: 360 * (TURNS - 0.5), rotateX: 4, duration: TRAVEL, ease: 'power2.in' }, LIFT)
    .to(glow, { opacity: 0.9, duration: TRAVEL, ease: 'power1.in' }, LIFT)
    // Slam onto the known card; the spin brakes to rest on a whole turn.
    .to(hold, { x: 0, y: 0, scale: 1, duration: SLAM, ease: 'power3.in' }, LIFT + TRAVEL)
    .to(spin, { rotateY: 360 * TURNS, rotateX: 0, duration: SLAM, ease: 'power2.out' }, LIFT + TRAVEL)
    // Impact: the known card is crushed, gold flash and shockwave, the table shakes, the card settles with a squash.
    .to(knownCard, { scaleY: 0.12, scaleX: 1.12, opacity: 0, transformOrigin: '50% 100%', duration: 0.12, ease: 'power2.in' }, impact - 0.05)
    .fromTo(flash, { opacity: 0.95, scale: 0.4 }, { opacity: 0, scale: 1.5, duration: 0.42, ease: 'power2.out' }, impact)
    .fromTo(shock, { opacity: 0.9, scale: 0.5 }, { opacity: 0, scale: 1.9, duration: 0.5, ease: 'power2.out' }, impact)
    .to([shadow, glow], { opacity: 0, duration: 0.3 }, impact)
    .fromTo(hold, { scaleX: 1.08, scaleY: 0.92 }, { scaleX: 1, scaleY: 1, duration: SETTLE, ease: 'back.out(3)' }, impact);
  if (table) {
    tl.to(table, { x: 3, duration: 0.04, yoyo: true, repeat: 3, ease: 'none' }, impact);
  }
}

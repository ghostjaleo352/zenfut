import type { Box } from './auroraGeometry';
import { buildShutter, type ShutterLayers } from './shutterLayers';
import '../../styles/shutter.css';

/**
 * DOM of the "lifted card" transition (flow and timing: auroraTransition.ts + auroraTimeline.ts, look: styles/aurora.css).
 *
 *   backdrop (blurred + dimmed page, only its opacity animates)
 *   stage (perspective) > card (moves / scales / tilts) > shadow
 *                                                       > clip (rounded, overflow hidden) > sharp copy, sheen, then the shutter's
 *                                                         room / rails / curtain (see shutterLayers.ts)
 *                                                       > housing of the shutter (top box, outside the clip)
 *                                                       > rim (rotating gold ring)
 *   veil (above everything, plain black) — the camera goes through the opening, the screen goes black and the detail
 *   fades in from it (user, 08-12-2026: no rings or streaks, "fondo negro y se vaya difuminando").
 * The copy is made once; nothing here animates a blur value.
 */

export interface Layers {
  backdrop: HTMLElement;
  stage: HTMLElement;
  card: HTMLElement;
  sharp: HTMLElement;
  shadow: HTMLElement;
  sheen: HTMLElement;
  shutter: ShutterLayers;
  rim: HTMLElement;
  tunnel: TunnelLayers;
}

/** The black veil at the end of the run: `root` is fixed and full screen. */
export interface TunnelLayers { root: HTMLElement }

function buildTunnel(): TunnelLayers {
  const root = el('div', 'aurora-tunnel');
  root.setAttribute('aria-hidden', 'true');
  return { root };
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  node.className = className;
  return node;
};

/**
 * The copy lives under <body>, outside the containers whose variables, container queries and scoped rules size the original
 * (e.g. the Fatal preview inside `.fpn`): without this it would lay out differently (pitch cut, columns shifted). Copies the
 * inherited custom properties and pins every grid's tracks and every max-width to what the original uses right now (px).
 */
function freezeLayout(source: HTMLElement, copy: HTMLElement): void {
  const rootStyle = getComputedStyle(source);
  for (let i = 0; i < rootStyle.length; i += 1) {
    const name = rootStyle.item(i);
    if (name.startsWith('--')) copy.style.setProperty(name, rootStyle.getPropertyValue(name));
  }
  const from = [source, ...Array.from(source.querySelectorAll<HTMLElement>('*'))];
  const to = [copy, ...Array.from(copy.querySelectorAll<HTMLElement>('*'))];
  if (from.length !== to.length) return;
  from.forEach((node, i) => {
    const cs = getComputedStyle(node);
    const target = to[i].style;
    if (cs.display === 'grid' || cs.display === 'inline-grid') {
      target.gridTemplateColumns = cs.gridTemplateColumns;
      target.gridTemplateRows = cs.gridTemplateRows;
    }
    // Always, 'none' included: a scoped rule may lift a default cap (Sim / My Club pitch: 380px unless inside `.fpn`).
    target.maxWidth = cs.maxWidth;
    target.maxHeight = cs.maxHeight;
  });
}

/** Copy of the pressed element that can neither be focused nor clicked, with no ids and none of its entrance/motion helpers. */
function copyOf(source: HTMLElement): HTMLElement {
  const copy = source.cloneNode(true) as HTMLElement;
  freezeLayout(source, copy);
  copy.removeAttribute('id');
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  copy.querySelectorAll('.box-rim').forEach((n) => n.remove());
  [copy, ...Array.from(copy.querySelectorAll<HTMLElement>('*'))].forEach((n) => {
    n.removeAttribute('data-aurora-src');
    n.removeAttribute('tabindex');
    n.removeAttribute('aria-label');
    n.classList.remove('reveal', 'selected');
  });
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('inert', '');
  const s = copy.style;
  s.position = 'absolute';
  s.inset = '0';
  s.margin = '0';
  s.width = '100%';
  s.height = '100%';
  s.transform = 'none';
  s.opacity = '1';
  s.visibility = 'visible';
  s.animation = 'none';
  s.transition = 'none';
  s.pointerEvents = 'none';
  return copy;
}

/** Builds (without attaching) every layer for a card at `from`; `top` = height of the title bar (kept out of the blur). */
export function buildLayers(source: HTMLElement, from: Box, top: number): Layers {
  const backdrop = el('div', 'aurora-backdrop');
  backdrop.style.top = `${top}px`;
  backdrop.setAttribute('aria-hidden', 'true');

  const stage = el('div', 'aurora-stage');
  stage.setAttribute('aria-hidden', 'true');
  const card = el('div', 'aurora-card');
  const radius = getComputedStyle(source).borderRadius;
  const cs = card.style;
  cs.left = `${from.left}px`;
  cs.top = `${from.top}px`;
  cs.width = `${from.width}px`;
  cs.height = `${from.height}px`;
  if (radius) cs.borderRadius = radius;

  const clip = el('div', 'aurora-clip');
  const sharp = copyOf(source);
  const sheen = el('span', 'aurora-sheen');
  sheen.style.opacity = '0';
  const shadow = el('span', 'aurora-shadow');
  shadow.style.opacity = '0';
  const shutter = buildShutter(from.width, from.height);
  clip.append(sharp, sheen, ...shutter.clipChildren);

  const rim = el('span', 'aurora-rim');
  rim.style.opacity = '0';
  rim.appendChild(document.createElement('i'));
  card.append(shadow, clip, shutter.housing, rim);
  stage.appendChild(card);
  return { backdrop, stage, card, sharp, shadow, sheen, shutter, rim, tunnel: buildTunnel() };
}

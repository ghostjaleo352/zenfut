import { describe, expect, it } from 'vitest';
import { BRAND } from '../brand';
import type { Bundle } from './buildUpdate';
import { neutralBadges } from './runner';
import { neutralizeGameName } from './safeInput';

const gameId = BRAND.gameId ?? '';
const real = `${BRAND.cdnBase}/sbc/${gameId}IconHybrid.png`;
const bundle = (badge: string) => ({
  sbcs: { groups: [{ id: 35, name: 'Nani', badge: `${BRAND.cdnBase}/sbc/naniGroup.png`, sbcs: [{ id: 10710, badge }] }], standalone: [] },
}) as unknown as Bundle;

describe('SBC badges named after the game', () => {
  // With the example brand the game id is the neutral word itself: nothing to rename.
  it.skipIf(!gameId || gameId.toLowerCase() === 'game')('get a neutral file name and keep the real address to download it', () => {
    const { bundle: out, realUrls } = neutralBadges(bundle(real));
    const badge = out.sbcs.groups[0].sbcs[0].badge;
    expect(badge).toBe('__CDN_BASE__/sbc/gameIconHybrid.png');
    expect(realUrls.get(`${BRAND.cdnBase}/sbc/gameIconHybrid.png`)).toBe(real);
    // The neutral name survives the bundle-wide neutralization (no placeholder in a file name).
    expect(neutralizeGameName(out).sbcs.groups[0].sbcs[0].badge).toBe(badge);
  });

  it('leaves every other badge as it was', () => {
    const plain = `${BRAND.cdnBase}/sbc/naniHybrid.png`;
    const { bundle: out, realUrls } = neutralBadges(bundle(plain));
    expect(out.sbcs.groups[0].sbcs[0].badge).toBe(plain);
    expect(out.sbcs.groups[0].badge).toBe(`${BRAND.cdnBase}/sbc/naniGroup.png`);
    expect(realUrls.size).toBe(0);
  });
});

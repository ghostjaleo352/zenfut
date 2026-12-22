import { describe, expect, it } from 'vitest';
import { BRAND } from '../brand';
import { assertAllowedUrl, cleanText, GAME_PLACEHOLDER, isAllowedUrl, isSafeId, neutralizeGameName, resolveCdnUrl, showGameName } from './safeInput';

const cdnHost = new URL(BRAND.cdnBase).host;

describe('assertAllowedUrl', () => {
  it('allows https on the CDN host and on Firestore', () => {
    expect(isAllowedUrl(`${BRAND.cdnBase}/faces/x.png`)).toBe(true);
    expect(isAllowedUrl('https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents/a/b')).toBe(true);
  });

  it('refuses other hosts, look-alike hosts, http, credentials, ports and junk', () => {
    const bad = [
      'https://evil.test/a.png', `https://${cdnHost}.evil.test/a.png`, `https://evil.test/${cdnHost}`, `http://${cdnHost}/a.png`,
      `https://user@${cdnHost}/a.png`, `https://${cdnHost}:8443/a.png`, 'file:///C:/x', 'javascript:alert(1)', 'not a url', '', '//firestore.googleapis.com/x',
    ];
    for (const url of bad) expect(() => assertAllowedUrl(url), url).toThrow();
    expect(isAllowedUrl(undefined)).toBe(false);
    expect(isAllowedUrl(5)).toBe(false);
  });
});

describe('isSafeId', () => {
  it('accepts plain names up to 64 characters only', () => {
    for (const ok of ['heritage', '27_14', 'a-b_C9', 'x'.repeat(64)]) expect(isSafeId(ok)).toBe(true);
    for (const bad of ['', '../x', 'a/b', 'a\b', 'a.b', 'a b', 'x'.repeat(65), 'a\nb', 5, null]) expect(isSafeId(bad)).toBe(false);
  });
});

describe('resolveCdnUrl', () => {
  it('turns the placeholder into the CDN base and leaves absolute URLs alone', () => {
    expect(resolveCdnUrl('__CDN_BASE__/sbc/a.png')).toBe(`${BRAND.cdnBase}/sbc/a.png`);
    expect(resolveCdnUrl('https://old.test/27/sbc/a.png')).toBe('https://old.test/27/sbc/a.png');
    expect(resolveCdnUrl('__CDN_BASE__x')).toBe('__CDN_BASE__x');
  });
});

describe('cleanText', () => {
  it('removes control characters and newlines and cuts long text', () => {
    expect(cleanText('a\r\nb\u0000c\u001b[31m')).toBe('a  b c [31m');
    expect(cleanText('x'.repeat(300), 10)).toBe('xxxxxxxxxx...');
    expect(cleanText(undefined)).toBe('');
  });
});

describe('neutralizeGameName (published data carries no game name)', () => {
  const id = BRAND.gameId;
  it('turns <gameId>_ ids into game_ and the name in texts into the placeholder; the app shows it back', () => {
    const raw = { color: `${id}_icon`, reward: `inc_${id}_icon_30`, name: `${id[0].toUpperCase()}${id.slice(1)} Icon`, other: 'rare_gold' };
    const out = neutralizeGameName(raw);
    expect(out).toEqual({ color: 'game_icon', reward: 'inc_game_icon_30', name: `${GAME_PLACEHOLDER} Icon`, other: 'rare_gold' });
    expect(JSON.stringify(out).toLowerCase()).not.toContain(id.toLowerCase());
    expect(showGameName(out.name)).toBe(`${BRAND.gameName ?? 'Game'} Icon`);
  });
});

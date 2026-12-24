import { BRAND } from '../brand';

/**
 * Checks for everything that comes from the game's server before it is fetched, used as a file name or logged.
 * The server is not trusted: a document id, an image name or a URL could try to leave the update folder or send the
 * app to another host.
 */
const FIRESTORE_HOST = 'firestore.googleapis.com';
/** Ids and file names taken from remote data: letters, digits, "_" and "-" only. */
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
/** Placeholder the committed data files use for the CDN base (resolved with BRAND.cdnBase where it is read). */
export const CDN_PLACEHOLDER = '__CDN_BASE__';
/** Stands for the game's name in published texts (e.g. a card type named after the game); the app shows BRAND.gameName. */
export const GAME_PLACEHOLDER = '__GAME__';

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Server data made neutral (the published packages must not carry the game's name): ids such as `<gameId>_icon` (card
 * types, reward types `inc_<gameId>_icon_30`) become `game_icon`, and the name left in texts becomes GAME_PLACEHOLDER.
 * Works on the JSON text of a whole bundle, so every file uses the same ids.
 */
export function neutralizeGameName<T>(data: T): T {
  if (!BRAND.gameId) return data;
  const id = escapeRe(BRAND.gameId);
  const text = JSON.stringify(data)
    .replace(new RegExp(`${id}_`, 'gi'), 'game_')
    .replace(new RegExp(id, 'gi'), GAME_PLACEHOLDER);
  return JSON.parse(text) as T;
}

/** A file name taken from the server with the game's name made neutral (madeupIconBadge -> gameIconBadge). */
export const neutralFileName = (name: string): string =>
  (BRAND.gameId ? name.replace(new RegExp(escapeRe(BRAND.gameId), 'gi'), 'game') : name);

/** GAME_PLACEHOLDER back to the game's name for display (data loaded by the app). */
export const showGameName = (text: string): string => text.split(GAME_PLACEHOLDER).join(BRAND.gameName ?? 'Game');

export const isSafeId = (id: unknown): id is string => typeof id === 'string' && SAFE_ID.test(id);

/** The hosts the updater may talk to: the image CDN of this brand and Firestore. */
export const allowedHosts = (): string[] => [new URL(BRAND.cdnBase).hostname, FIRESTORE_HOST];

/** Throws unless `url` is plain https (no credentials, default port) on an allowed host. Returns the parsed URL. */
export function assertAllowedUrl(url: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('dirección no válida');
  }
  if (parsed.protocol !== 'https:') throw new Error('solo se permiten direcciones https');
  if (parsed.username || parsed.password || parsed.port) throw new Error('dirección con datos de acceso o puerto');
  if (!allowedHosts().includes(parsed.hostname)) throw new Error('servidor no permitido');
  return parsed;
}

export function isAllowedUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    assertAllowedUrl(url);
    return true;
  } catch {
    return false;
  }
}

/** A URL stored in the data files: the `__CDN_BASE__` placeholder becomes the CDN base; anything else is unchanged. */
export const resolveCdnUrl = (url: string): string =>
  url.startsWith(`${CDN_PLACEHOLDER}/`) ? BRAND.cdnBase + url.slice(CDN_PLACEHOLDER.length) : url;

/** Remote text for a message or the log: control characters (newlines too) become spaces, and it is cut to `max`. */
export function cleanText(value: unknown, max = 120): string {
  const text = String(value ?? '').replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ').trim();
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

/** The form stored in the data files: a URL under the CDN base keeps only the part after it (see resolveCdnUrl). */
export const neutralCdnUrl = (url: string): string =>
  url.startsWith(`${BRAND.cdnBase}/`) ? CDN_PLACEHOLDER + url.slice(BRAND.cdnBase.length) : url;

/** Category stored for the game's own legends SBC groups (the real value is the brand's gameId, see sbcSections). */
export const LEGENDS_CATEGORY = 'legends';

/** `category` as stored in the data files: the brand's own value is written as the neutral LEGENDS_CATEGORY. */
export const neutralCategory = <T extends string | null>(category: T): T | typeof LEGENDS_CATEGORY =>
  (category === BRAND.gameId ? LEGENDS_CATEGORY : category);

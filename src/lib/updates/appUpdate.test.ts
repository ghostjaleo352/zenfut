import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

interface Info { version: string; file: string; sha256: string; size: number; tag: string }
interface Updater {
  check(): Promise<Info | null>;
  download(info: Info, onProgress?: (p: number) => void): Promise<string>;
  install(info: Info, o: { relaunch: boolean }): Promise<void>;
}
type FetchImpl = (url: string, init: object) => Promise<Response>;
const require = createRequire(import.meta.url);
const { createAppUpdater } = require('../../../electron/appUpdate.cjs') as {
  createAppUpdater(o: { fetchImpl: FetchImpl; userAgent: string; appVersion: string; dir: string; spawnImpl: unknown; repo?: string; publicKeyPem?: string; retry?: object }): Updater;
};

const pair = generateKeyPairSync('ed25519');
const other = generateKeyPairSync('ed25519');
const publicKeyPem = pair.publicKey.export({ type: 'spki', format: 'pem' }) as string;
const REPO = 'owner/repo';
const INSTALLER = Buffer.from('fake installer bytes '.repeat(1000));

function manifestFor(version: string, body = INSTALLER, extra: object = {}) {
  return Buffer.from(JSON.stringify({
    kind: 'app-installer', version, file: `ZENFUT-Setup-${version}.exe`, sha256: createHash('sha256').update(body).digest('hex'), size: body.length,
    publishedAt: '2026-12-25T00:00:00.000Z', ...extra,
  }));
}

/** A fake GitHub with the releases list and the assets of each `app-v` release. */
function github(o: { releases: { tag: string; draft?: boolean }[]; manifest?: Buffer; key?: typeof pair.privateKey; installer?: Buffer; finalHost?: string }) {
  const requested: string[] = [];
  const fetchImpl: FetchImpl = async (url) => {
    requested.push(url);
    let body: Buffer | string | null = null;
    const top = o.releases.filter((r) => !r.draft && r.tag.startsWith('app-v')).map((r) => r.tag).sort().at(-1);
    const base = `https://github.com/${REPO}/releases/download/${top}`;
    if (url === `https://api.github.com/repos/${REPO}/releases?per_page=30`) body = JSON.stringify(o.releases.map((r) => ({ tag_name: r.tag, draft: !!r.draft, prerelease: false })));
    else if (o.manifest && url === `${base}/app-update.json`) body = o.manifest;
    else if (o.manifest && url === `${base}/app-update.sig`) body = sign(null, o.manifest, o.key ?? pair.privateKey).toString('base64');
    else if (url.startsWith(`${base}/ZENFUT-Setup-`)) body = o.installer ?? INSTALLER;
    const res = body === null ? new Response('not found', { status: 404 }) : new Response(body, { status: 200 });
    Object.defineProperty(res, 'url', { value: o.finalHost ? url.replace('github.com', o.finalHost) : url });
    return res;
  };
  const spawned: unknown[][] = [];
  const spawnImpl = (...args: unknown[]) => { spawned.push(args); return { unref: () => undefined }; };
  const dir = mkdtempSync(join(tmpdir(), 'appupd-'));
  const updater = createAppUpdater({ fetchImpl, userAgent: 'test', appVersion: '1.36.6', dir, spawnImpl, repo: REPO, publicKeyPem, retry: { attempts: 1, sleep: async () => undefined } });
  return { updater, requested, spawned, dir };
}

describe('updates of the app itself', () => {
  it('finds the newest signed app release, ignoring data releases, drafts and older versions', async () => {
    const { updater } = github({
      releases: [{ tag: 'datos-20261225-0700' }, { tag: 'app-v1.36.5' }, { tag: 'app-v1.36.7' }, { tag: 'app-v1.37.0', draft: true }],
      manifest: manifestFor('1.36.7'),
    });
    const info = await updater.check();
    expect(info).toMatchObject({ version: '1.36.7', file: 'ZENFUT-Setup-1.36.7.exe', tag: 'app-v1.36.7', size: INSTALLER.length });
  });

  it('nothing to do when no newer version is published', async () => {
    const { updater, requested } = github({ releases: [{ tag: 'app-v1.36.6' }, { tag: 'app-v1.20.0' }] });
    expect(await updater.check()).toBeNull();
    expect(requested).toHaveLength(1);
  });

  it('refuses a manifest signed with another key, or one whose version is not the tag', async () => {
    await expect(github({ releases: [{ tag: 'app-v1.36.7' }], manifest: manifestFor('1.36.7'), key: other.privateKey }).updater.check())
      .rejects.toThrow(/firma/);
    await expect(github({ releases: [{ tag: 'app-v1.36.7' }], manifest: manifestFor('1.36.8') }).updater.check()).rejects.toThrow(/ficha/);
  });

  it('downloads the installer, keeps it only when hash and size match, and runs it silently', async () => {
    const { updater, spawned, dir } = github({ releases: [{ tag: 'app-v1.36.7' }], manifest: manifestFor('1.36.7') });
    writeFileSync(join(dir, 'ZENFUT-Setup-1.36.5.exe'), 'old');
    const info = (await updater.check())!;
    const file = await updater.download(info);
    expect(readFileSync(file).equals(INSTALLER)).toBe(true);
    expect(existsSync(join(dir, 'ZENFUT-Setup-1.36.5.exe'))).toBe(false);
    await updater.install(info, { relaunch: true });
    expect(spawned[0][0]).toBe(file);
    expect(spawned[0][1]).toEqual(['/S', '--force-run']);
  });

  it('a tampered installer is thrown away and never run', async () => {
    const { updater, spawned, dir } = github({ releases: [{ tag: 'app-v1.36.7' }], manifest: manifestFor('1.36.7'), installer: Buffer.from('x'.repeat(INSTALLER.length)) });
    const info = (await updater.check())!;
    await expect(updater.download(info)).rejects.toThrow(/no coincide/);
    expect(existsSync(join(dir, info.file))).toBe(false);
    await expect(updater.install(info, { relaunch: false })).rejects.toThrow(/no está listo/);
    expect(spawned).toHaveLength(0);
  });

  it('a download that ends up on a host outside GitHub is refused', async () => {
    const { updater } = github({ releases: [{ tag: 'app-v1.36.7' }], manifest: manifestFor('1.36.7'), finalHost: 'evil.example.com' });
    await expect(updater.check()).rejects.toThrow(/no permitido/);
  });
});

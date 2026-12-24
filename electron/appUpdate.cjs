const crypto = require('node:crypto');
const nodeFs = require('node:fs');
const path = require('node:path');
const { verifySignature, appVersionAtLeast } = require('./packageVerify.cjs');
const { readBodyCapped, MAX_JSON_BYTES } = require('./netLimits.cjs');
const { HttpError, withRetry } = require('./netRetry.cjs');
const { PACKAGE_REPO, PUBLIC_KEY_PEM } = require('./packageSource.cjs');

/**
 * Updates of the app itself, from the GitHub releases `app-v<version>` of the public repository (made by
 * .github/workflows/app-release.yml). Each release carries the installer, app-update.json (version, file name, SHA-256,
 * size) and app-update.sig (Ed25519 signature of those exact bytes, same key as the daily data packages). Nothing is
 * trusted before the signature checks out, and the downloaded installer must match the signed hash and size before it
 * may run. Only https on the GitHub hosts; redirects are followed but must stay on them.
 */
const HOSTS = new Set(['api.github.com', 'github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com']);
const TAG_RX = /^app-v(\d{1,4}\.\d{1,4}\.\d{1,4})$/;
const FILE_RX = /^ZENFUT-Setup-(\d{1,4}\.\d{1,4}\.\d{1,4})\.exe$/;
const SHA_RX = /^[0-9a-f]{64}$/;
const MANIFEST_MAX_BYTES = 4096;
const SIGNATURE_MAX_BYTES = 4096;
const INSTALLER_MAX_BYTES = 600 * 1024 * 1024;
const TIMEOUT_MS = 60_000;
const DOWNLOAD_TIMEOUT_MS = 30 * 60_000;
const KIND = 'app-installer';

function assertGithubUrl(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port || !HOSTS.has(parsed.hostname)) {
    throw new Error('servidor de actualizaciones no permitido');
  }
}

const isNewer = (candidate, current) => candidate !== current && appVersionAtLeast(candidate, current);

/** The signed manifest checked field by field; throws when anything is off. */
function parseAppManifest(bytes, tagVersion) {
  let m;
  try {
    m = JSON.parse(Buffer.from(bytes).toString('utf-8'));
  } catch {
    throw new Error('ficha de actualización no válida');
  }
  const file = FILE_RX.exec(String(m?.file ?? ''));
  const ok = m && m.kind === KIND && typeof m.version === 'string' && m.version === tagVersion && file && file[1] === m.version
    && typeof m.sha256 === 'string' && SHA_RX.test(m.sha256) && Number.isInteger(m.size) && m.size > 0 && m.size <= INSTALLER_MAX_BYTES;
  if (!ok) throw new Error('ficha de actualización no válida');
  return { version: m.version, file: m.file, sha256: m.sha256, size: m.size };
}

/**
 * `fetchImpl` is a fetch (net.fetch in the app); `dir` the folder for downloaded installers (inside userData);
 * `spawnImpl` child_process.spawn. `repo`, `publicKeyPem`, `fs` and `retry` are for the tests.
 */
function createAppUpdater({ fetchImpl, userAgent, appVersion, dir, spawnImpl, repo = PACKAGE_REPO, publicKeyPem = PUBLIC_KEY_PEM, fs = nodeFs, retry = {} }) {
  const get = (url, max, accept) => withRetry(async () => {
    assertGithubUrl(url);
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'follow', headers: { 'User-Agent': userAgent, Accept: accept } });
    if (res.url) assertGithubUrl(res.url);
    if (res.status === 404) {
      await res.body?.cancel().catch(() => undefined);
      return null;
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      throw new HttpError(res.status);
    }
    return readBodyCapped(res, max);
  }, retry);

  /** The newest published app version above the running one, verified: { version, file, sha256, size, tag } or null. */
  async function check() {
    const body = await get(`https://api.github.com/repos/${repo}/releases?per_page=30`, MAX_JSON_BYTES, 'application/vnd.github+json');
    if (!body) return null;
    const list = JSON.parse(Buffer.from(body).toString('utf-8'));
    if (!Array.isArray(list)) return null;
    let best = null;
    for (const r of list) {
      const m = TAG_RX.exec(String(r?.tag_name ?? ''));
      if (!m || r.draft || r.prerelease) continue;
      if (isNewer(m[1], appVersion) && (!best || isNewer(m[1], best.version))) best = { version: m[1], tag: r.tag_name };
    }
    if (!best) return null;
    const base = `https://github.com/${repo}/releases/download/${best.tag}`;
    const manifestBytes = await get(`${base}/app-update.json`, MANIFEST_MAX_BYTES, 'application/octet-stream');
    const signature = await get(`${base}/app-update.sig`, SIGNATURE_MAX_BYTES, 'application/octet-stream');
    if (!manifestBytes || !signature) throw new Error('a la versión publicada le faltan archivos');
    if (!verifySignature(Buffer.from(manifestBytes), Buffer.from(signature).toString('utf-8'), publicKeyPem)) {
      throw new Error('la firma de la actualización no es válida');
    }
    return { ...parseAppManifest(manifestBytes, best.version), tag: best.tag };
  }

  const target = (info) => path.join(dir, info.file);

  /** SHA-256 (hex) and size of a file, or null when it cannot be read. */
  async function fileDigest(file) {
    try {
      const hash = crypto.createHash('sha256');
      let size = 0;
      for await (const chunk of fs.createReadStream(file)) {
        hash.update(chunk);
        size += chunk.length;
      }
      return { sha256: hash.digest('hex'), size };
    } catch {
      return null;
    }
  }

  /** Path of the installer of `info`, downloaded (or already there) and matching the signed hash and size. */
  async function download(info, onProgress = () => undefined) {
    fs.mkdirSync(dir, { recursive: true });
    // Older installers are of no use any more.
    for (const name of fs.readdirSync(dir)) if (name !== info.file) fs.rmSync(path.join(dir, name), { force: true });
    const file = target(info);
    const have = await fileDigest(file);
    if (have && have.sha256 === info.sha256 && have.size === info.size) return file;

    const url = `https://github.com/${repo}/releases/download/${info.tag}/${info.file}`;
    assertGithubUrl(url);
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS), redirect: 'follow', headers: { 'User-Agent': userAgent, Accept: 'application/octet-stream' } });
    if (res.url) assertGithubUrl(res.url);
    if (!res.ok || !res.body) {
      await res.body?.cancel().catch(() => undefined);
      throw new HttpError(res.status);
    }
    const part = `${file}.part`;
    const out = fs.createWriteStream(part);
    const hash = crypto.createHash('sha256');
    let size = 0;
    try {
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > info.size) {
          await reader.cancel().catch(() => undefined);
          throw new Error('el instalador descargado es más grande de lo esperado');
        }
        hash.update(value);
        if (!out.write(value)) await new Promise((r) => out.once('drain', r));
        onProgress(size / info.size);
      }
    } finally {
      await new Promise((r) => out.end(r));
    }
    if (size !== info.size || hash.digest('hex') !== info.sha256) {
      fs.rmSync(part, { force: true });
      throw new Error('el instalador descargado no coincide con la versión firmada');
    }
    fs.renameSync(part, file);
    return file;
  }

  /**
   * Runs the downloaded installer silently, on its own (the app quits right after). `relaunch` opens the app again when
   * it is done. The file is checked against the signed hash once more just before.
   */
  async function install(info, { relaunch }) {
    const file = target(info);
    const have = await fileDigest(file);
    if (!have || have.sha256 !== info.sha256 || have.size !== info.size) throw new Error('el instalador no está listo');
    const child = spawnImpl(file, relaunch ? ['/S', '--force-run'] : ['/S'], { detached: true, stdio: 'ignore', windowsHide: true });
    child.unref();
  }

  return { check, download, install };
}

module.exports = { createAppUpdater, parseAppManifest, KIND, TAG_RX, FILE_RX };

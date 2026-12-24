/**
 * node tools/app_release/manifest.cjs <installer.exe> <out dir> [--pub keys/package-ed25519.pub.pem]
 *
 * Writes app-update.json (kind, version, file, sha256, size, publishedAt) and app-update.sig (Ed25519 signature of its
 * exact bytes, base64) for an app installer, signed with PACKAGE_SIGNING_KEY (env, PEM; never printed). Checks its own
 * output with the public key and with the same parser the app uses (electron/appUpdate.cjs). Used by
 * .github/workflows/app-release.yml.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { parseAppManifest, KIND, FILE_RX } = require('../../electron/appUpdate.cjs');
const { verifySignature } = require('../../electron/packageVerify.cjs');

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function main() {
  const [installer, outDir] = process.argv.slice(2);
  const pubArg = process.argv.indexOf('--pub');
  const pubFile = pubArg > 0 ? process.argv[pubArg + 1] : path.join(__dirname, '..', '..', 'keys', 'package-ed25519.pub.pem');
  if (!installer || !outDir) throw new Error('uso: manifest.cjs <instalador.exe> <carpeta> [--pub <pem>]');
  const key = (process.env.PACKAGE_SIGNING_KEY ?? '').replace(/\\n/g, '\n');
  if (!key.trim()) throw new Error('falta PACKAGE_SIGNING_KEY');
  const file = path.basename(installer);
  const match = FILE_RX.exec(file);
  if (!match) throw new Error(`nombre de instalador no válido: ${file}`);
  const version = match[1];
  const appVersion = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf-8')).version;
  if (version !== appVersion) throw new Error(`el instalador es ${version} pero package.json dice ${appVersion}`);

  const manifest = { kind: KIND, version, file, sha256: sha256File(installer), size: fs.statSync(installer).size, publishedAt: new Date().toISOString() };
  const bytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
  const signature = crypto.sign(null, bytes, crypto.createPrivateKey(key)).toString('base64');
  if (!verifySignature(bytes, signature, fs.readFileSync(pubFile, 'utf-8'))) throw new Error('la firma no se verifica con la clave pública');
  parseAppManifest(bytes, version);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'app-update.json'), bytes);
  fs.writeFileSync(path.join(outDir, 'app-update.sig'), `${signature}\n`);
  console.log(`app-update.json firmado: ${file} (${manifest.size} bytes)`);
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

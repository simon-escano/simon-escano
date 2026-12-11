/**
 * npm run sync-vault
 * Builds the career-vault's public export and copies it into this site:
 *   <vault>/dist/public/vault.json  → src/data/vault.json
 *   <vault>/dist/public/images/     → public/vault/images/  (served at /vault/images/...)
 * The vault is ../career-vault, or $VAULT_DIR. Commit the copied files: Cloudflare Pages builds
 * from this repo alone and can't reach the vault (a private repo).
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const site = path.resolve(import.meta.dirname, '..');
const vault = path.resolve(process.env.VAULT_DIR ?? path.join(site, '..', 'career-vault'));
if (!fs.existsSync(path.join(vault, 'scripts', 'build-public.ts'))) {
  console.error(`✗ No career-vault at ${vault}. Clone it next to this repo or set VAULT_DIR.`);
  process.exit(1);
}

// build-public runs the vault's leak check and exits non-zero (leaving no output) if anything private would leak.
execSync('npm run build-public', { cwd: vault, stdio: 'inherit' });

const out = path.join(vault, 'dist', 'public');
fs.copyFileSync(path.join(out, 'vault.json'), path.join(site, 'src', 'data', 'vault.json'));
const images = path.join(site, 'public', 'vault', 'images');
fs.rmSync(images, { recursive: true, force: true });
fs.mkdirSync(path.dirname(images), { recursive: true });
fs.cpSync(path.join(out, 'images'), images, { recursive: true });

const { schemaVersion } = JSON.parse(fs.readFileSync(path.join(site, 'src', 'data', 'vault.json'), 'utf8'));
const count = fs.readdirSync(images, { recursive: true }).filter((f) => /\.\w+$/.test(String(f))).length;
console.log(`\n✓ Synced vault.json (schemaVersion ${schemaVersion}) and ${count} images from ${vault}`);

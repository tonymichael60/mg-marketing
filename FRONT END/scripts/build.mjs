// The build: checks new-site/, then makes dist/ (what the host serves) an exact copy of it. Netlify runs this on every
// deploy (netlify.toml), so dist/ is never edited by hand.
//   npm run build
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
try { execFileSync(process.execPath, [path.join(here, 'check.mjs')], {stdio: 'inherit'}); } catch { console.error('dist/ was not changed.'); process.exit(1); }
const from = path.join(root, 'new-site'), to = path.join(root, 'dist');
const list = dir => fs.existsSync(dir) ? fs.readdirSync(dir, {recursive: true}).map(String).filter(f => fs.statSync(path.join(dir, f)).isFile()) : [];
const want = new Set(list(from)), gone = list(to).filter(f => !want.has(f));
fs.cpSync(from, to, {recursive: true});
for (const f of gone) fs.rmSync(path.join(to, f));
console.log(`dist/ now matches new-site/: ${want.size} files${gone.length ? `, removed ${gone.length}` : ''}.`);

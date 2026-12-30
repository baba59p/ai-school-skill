#!/usr/bin/env node
// AI school, last step: put the page together in <out>/site/ and print the file to open.
// Usage: node scripts/build.mjs [--out ~/ai-school] [--sample [--force]] [--open]
//   --sample  build with template/sample-content.js (to test the page before writing content);
//             refuses when a real content.js exists, unless --force
// A real build records today's date in <out>/school.json (lastUpdate), the --since for the next update.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import { spawn } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = (k) => process.argv.includes('--' + k);
const H = os.homedir();
const OUT = path.resolve(arg('out', path.join(H, 'ai-school')).replace(/^~(?=$|[\\/])/, H));
const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(OUT, 'site');
fs.mkdirSync(SITE, { recursive: true });
for (const f of ['index.html', 'sync.js', 'icon.svg']) fs.copyFileSync(path.join(KIT, 'template', f), path.join(SITE, f));
if (has('sample') && fs.existsSync(path.join(SITE, 'content.js')) && !has('force')) { console.error(`${path.join(SITE, 'content.js')} already exists; --sample would overwrite it. Add --force to replace it, or use another --out.`); process.exit(1); }
if (has('sample')) fs.copyFileSync(path.join(KIT, 'template', 'sample-content.js'), path.join(SITE, 'content.js'));
if (!fs.existsSync(path.join(SITE, 'content.js'))) { console.error(`No ${path.join(SITE, 'content.js')} yet. Write it first (see SKILL.md), or run with --sample.`); process.exit(1); }
// Use the school's own title (SCHOOL.ui.title) in the browser tab and the sidebar; unset keeps "Working with AI".
let title = null;
try { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(SITE, 'content.js'), 'utf8'), ctx, { timeout: 2000 }); const t = ctx.window.SCHOOL?.ui?.title; if (typeof t === 'string' && t.trim()) title = t.trim().slice(0, 60).replace(/[<>&"]/g, ''); } catch (e) { console.error('content.js does not run: ' + e.message + ' (run validate.mjs)'); process.exit(1); }
if (title) { const p = path.join(SITE, 'index.html'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`).replace(/(<a class="brand"[^>]*>(?:<img[^>]*>)?)Working with AI<\/a>/, (_, a) => `${a}${title}</a>`)); }
if (!has('sample')) { const st = path.join(OUT, 'school.json'); let o = {}; try { o = JSON.parse(fs.readFileSync(st, 'utf8')); } catch {} const d = new Date(); o.lastUpdate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; fs.writeFileSync(st, JSON.stringify(o, null, 1)); }
const url = pathToFileURL(path.join(SITE, 'index.html')).href;
console.log(JSON.stringify({ site: SITE, open: url }));
if (has('open')) {
  const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref();
}

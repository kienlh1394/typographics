// node kinetic.mjs reel.json out.mp4|out.png [--fps 30] [--at seconds]
// Builds one self-contained page from a kinetic spec and hands it to render.mjs, which is left unchanged.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const [input, output, ...rest] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url));
if (!output) { console.error('usage: kinetic.mjs reel.json out.mp4|out.png [--fps 30] [--at 2.5]'); process.exit(2); }
const at = rest.includes('--at') ? +rest[rest.indexOf('--at') + 1] : null, spec = JSON.parse(fs.readFileSync(input, 'utf8')), fonts = {};
const allow = { type: 'text pill marquee text-on-path elongation bulge morph text-rotator shape', animateIn: 'pop slide-up slide-down scale-y stretch wipe', transition: 'cut wipe-left wipe-up iris diagonal-wipe barn-door zoom-through' };
const check = (k, v) => { if (v !== undefined && !allow[k].split(' ').includes(v)) { console.error(`Unknown ${k} "${v}". Use one of: ${allow[k].split(' ').join(', ')}`); process.exit(2); } };
if (!spec.scenes?.every(s => Array.isArray(s.layers) && s.duration > 0)) { console.error('Each scene needs "layers" and "duration". See examples/kinetic-en.json'); process.exit(2); }
for (const s of spec.scenes) { check('transition', s.transition); for (const e of s.layers) { check('type', e.type); check('animateIn', e.animateIn); if (e.type === 'morph' && !(e.text && e.to)) { console.error('A morph layer needs "text" and "to".'); process.exit(2); } if (e.type === 'text-rotator' && !e.words?.length) { console.error('A text-rotator layer needs "words".'); process.exit(2); } } }
for (const s of spec.scenes) for (const e of s.layers) if (e.font) { const [n, w = '400'] = e.font.split(':'); (fonts[n] ||= new Set()).add(w); }
const list = Object.entries(fonts).map(([n, w]) => [n, ...w].join(':')).join(','), safe = s => s.replace(/<\//g, '<\\/');
const page = `<!doctype html><meta charset="utf-8"><body data-w="${spec.width || 1920}" data-h="${spec.height || 1080}" data-fonts="${list}" style="margin:0;background:#000;overflow:hidden"><script>window.KINETIC=${safe(JSON.stringify(spec))}</script><script>${safe(fs.readFileSync(path.join(here, '..', 'assets', 'kinetic', 'kinetic.js'), 'utf8'))}${at === null ? '' : `;{const f=window.fit;window.fit=()=>{f();window.seek(${at})}}`}</script></body>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kinetic-')), html = path.join(dir, 'page.html');
try { fs.writeFileSync(html, page); fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true }); execFileSync(process.execPath, [path.join(here, 'render.mjs'), html, output, ...rest.filter((a, i) => a !== '--at' && rest[i - 1] !== '--at')], { stdio: 'inherit' }); } catch (e) { process.exitCode = e.status || 1; } finally { fs.rmSync(dir, { recursive: true, force: true }); }

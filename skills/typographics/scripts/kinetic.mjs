// node kinetic.mjs reel.json out.mp4|out.png [--fps 30] [--at seconds]
// Builds one self-contained page from a kinetic spec and hands it to render.mjs, which is left unchanged.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const [input, output, ...rest] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url));
if (!output) { console.error('usage: kinetic.mjs reel.json out.mp4|out.png [--fps 30] [--at 2.5]'); process.exit(2); }
const at = rest.includes('--at') ? +rest[rest.indexOf('--at') + 1] : null, spec = JSON.parse(fs.readFileSync(input, 'utf8')), fonts = {};
for (const s of spec.scenes) for (const e of s.els) if (e.font) { const [n, w = '400'] = e.font.split(':'); (fonts[n] ||= new Set()).add(w); }
const list = Object.entries(fonts).map(([n, w]) => [n, ...w].join(':')).join(','), safe = s => s.replace(/<\//g, '<\\/');
const page = `<!doctype html><meta charset="utf-8"><body data-w="${spec.w || 1920}" data-h="${spec.h || 1080}" data-fonts="${list}" style="margin:0;background:#000;overflow:hidden"><script>window.KINETIC=${safe(JSON.stringify(spec))}</script><script>${safe(fs.readFileSync(path.join(here, '..', 'assets', 'kinetic', 'kinetic.js'), 'utf8'))}${at === null ? '' : `;{const f=window.fit;window.fit=()=>{f();window.seek(${at})}}`}</script></body>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kinetic-')), html = path.join(dir, 'page.html');
try { fs.writeFileSync(html, page); fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true }); execFileSync(process.execPath, [path.join(here, 'render.mjs'), html, output, ...rest.filter((a, i) => a !== '--at' && rest[i - 1] !== '--at')], { stdio: 'inherit' }); } catch (e) { process.exitCode = e.status || 1; } finally { fs.rmSync(dir, { recursive: true, force: true }); }

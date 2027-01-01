// node render.mjs input.html|cum.json out.png|out.mp4|out.lop.json --fonts anton,be-vietnam-pro:400:800 [--fps 30]
// Chạy trên Windows, macOS, Linux. Cần: playwright và một trình duyệt nhân Chromium (bản của playwright, Edge hoặc Chrome); ffmpeg cho mp4.
// Font, bộ đọc font lưu ở ~/.cache/typographics, đổi bằng biến TYPOGRAPHICS_CACHE. Trình duyệt riêng: TYPOGRAPHICS_BROWSER. ffmpeg riêng: FFMPEG.
import { createRequire } from 'module';
import { execSync, spawn, spawnSync } from 'child_process';
import fs from 'fs'; import path from 'path'; import os from 'os';
import { pathToFileURL, fileURLToPath } from 'url';

let [input, output, ...rest] = process.argv.slice(2);
if (!output) { console.error('usage: render.mjs in.html out.png|out.mp4 --fonts a,b'); process.exit(2); }
const opt = k => { const i = rest.indexOf(k); return i < 0 ? null : rest[i + 1]; };
const require = createRequire(import.meta.url), cache = process.env.TYPOGRAPHICS_CACHE || path.join(os.homedir(), '.cache', 'typographics');
// Khoá: nhiều lệnh render chạy song song thì chỉ một lệnh được cài, các lệnh khác chờ rồi dùng lại
const khoa = path.join(cache, '.dang-cai'), ngu = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const caiGoi = (n, xong = () => false) => { fs.mkdirSync(cache, { recursive: true }); for (const t0 = Date.now(); ;) { try { fs.mkdirSync(khoa); break; } catch { if (Date.now() - t0 > 180000) throw new Error('timed out waiting for a package install; if no other render is running, delete the folder ' + khoa); ngu(300); } } try { if (xong()) return; execSync(`npm i --no-audit --no-fund --prefix "${cache}" ${n}`, { stdio: 'ignore', env: { ...process.env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1' } }); } finally { fs.rmdirSync(khoa); } };
// tìm gói ở: cạnh skill, thư mục đang đứng, kho cache, gói toàn cục; không có thì cài vào cache
// Only require what is already on disk: Node remembers a failed lookup, so requiring first would still fail after installing.
const coGoi = (dir, n) => { for (let d = dir; ; d = path.dirname(d)) { if (fs.existsSync(path.join(d, 'node_modules', n, 'package.json'))) return true; if (d === path.dirname(d)) return false; } };
const goi = n => {
  for (const d of [path.dirname(fileURLToPath(import.meta.url)), process.cwd(), cache]) if (coGoi(d, n)) try { return createRequire(path.join(d, 'x.js'))(n); } catch {}
  try { const g = path.join(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), n); if (fs.existsSync(path.join(g, 'package.json'))) return require(g); } catch {}
  caiGoi(n); return createRequire(path.join(cache, 'x.js'))(n);
};
const pw = goi('playwright');
async function moTrinhDuyet() { // thử lần lượt cho tới khi mở được
  const loi = [], thu = [process.env.TYPOGRAPHICS_BROWSER && { executablePath: process.env.TYPOGRAPHICS_BROWSER }, {}, { channel: 'msedge' }, { channel: 'chrome' }, ...['/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].filter(f => fs.existsSync(f)).map(executablePath => ({ executablePath, args: ['--no-sandbox'] }))].filter(Boolean);
  for (const o of thu) try { return await pw.chromium.launch(o); } catch (e) { loi.push(JSON.stringify(o) + ': ' + e.message.split('\n')[0]); }
  throw new Error('No browser could be opened. Install Edge or Chrome, or run "npx playwright install chromium".\n' + loi.join('\n'));
}
// ffmpeg mỗi máy có bộ mã hoá khác nhau: thử nén vài khung thật rồi mới chọn
function chonMaHoa() {
  const ff = process.env.FFMPEG || 'ffmpeg'; if (spawnSync(ff, ['-version']).error) throw new Error('ffmpeg not found. Install it, or point the FFMPEG variable at it.');
  for (const [c, ...a] of [['libx264', '-crf', '18'], ['h264_nvenc', '-cq', '19', '-b:v', '0'], ['h264_videotoolbox', '-b:v', '14M'], ['h264_mf', '-b:v', '14M'], ['libopenh264', '-b:v', '14M'], ['mpeg4', '-q:v', '2']]) if (spawnSync(ff, ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=red:s=640x640:r=30', '-frames:v', '5', '-c:v', c, ...a, '-pix_fmt', 'yuv420p', '-f', 'null', '-']).status === 0) return { ff, ma: ['-c:v', c, ...a], ten: c };
  throw new Error('this ffmpeg can encode neither H.264 nor MPEG-4');
}

// A .json spec is laid out by assets/cum-chu/khung.html
let spec = null;
if (input.endsWith('.json')) {
  spec = JSON.parse(fs.readFileSync(input, 'utf8'));
  if (spec.anh && !/^(data|https?):/.test(spec.anh)) {
    const f = path.resolve(path.dirname(input), spec.anh);
    spec.anh = `data:image/${path.extname(f).slice(1).replace('jpg', 'jpeg')};base64,${fs.readFileSync(f).toString('base64')}`;
  }
  input = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'cum-chu', 'khung.html');
}
const specFonts = () => { const by = {}; for (const s of spec.bo || [spec]) for (const v of Object.values(s.fonts).flat()) { const [n, w] = v.split(':'); (by[n] ||= new Set()).add(w || '400'); } return Object.entries(by).map(([n, w]) => [n, ...w].join(':')).join(','); };
let css = '';
const family = {};
const declared = (fs.readFileSync(input, 'utf8').match(/data-fonts="([^"]+)"/) || [])[1];
const missing = [];
for (const one of (spec ? specFonts() : opt('--fonts') || declared || '').split(',').filter(Boolean)) {
  const [name, ...weights] = one.split(':');
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error('bad font name: ' + name);
  const dir = path.join(cache, 'node_modules', '@fontsource', name);
  if (!fs.existsSync(path.join(dir, 'package.json')) || fs.existsSync(khoa)) {
    caiGoi('@fontsource/' + name, () => fs.existsSync(path.join(dir, 'package.json')));
  }
  for (const w of weights.length ? weights : ['400']) {
    if (!fs.existsSync(path.join(dir, `${w}.css`))) { missing.push(`font ${name} has no weight ${w}`); continue; }
    family[name] = (fs.readFileSync(path.join(dir, `${w}.css`), 'utf8').match(/font-family: '([^']+)'/) || [])[1];
    // inline as data: URLs so the page can load them from any origin
    css += fs.readFileSync(path.join(dir, `${w}.css`), 'utf8').replace(
      /url\(\.\/files\/([^)]+\.woff2)\)[^;]*;/g,
      (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'files', f)).toString('base64')}) format('woff2');`);
  }
}

// đường viền font cho bộ dàn: giải nén woff2 một lần rồi giữ trong cache
const TTF = {};
if (spec) { let giai; for (const one of specFonts().split(',')) { const [n, ...ws] = one.split(':'); for (const w of ws) { TTF[`${n}:${w}`] = []; for (const bo of ['latin', 'vietnamese']) { const src = path.join(cache, 'node_modules', '@fontsource', n, 'files', `${n}-${bo}-${w}-normal.woff2`), dst = path.join(cache, 'ttf', `${n}-${bo}-${w}.ttf`); if (!fs.existsSync(src)) continue; if (!fs.existsSync(dst)) { giai ||= goi('wawoff2'); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, await giai.decompress(fs.readFileSync(src))); } TTF[`${n}:${w}`].push(fs.readFileSync(dst).toString('base64')); } } } }
const browser = await moTrinhDuyet();
const page = await browser.newPage();
await page.goto(pathToFileURL(path.resolve(input)).href);
if (spec) await page.evaluate(([s, f, v]) => { window.SPEC = s; window.VIDEO = v; document.body.dataset.w = s.w; document.body.dataset.h = s.h; for (const k in f) document.body.setAttribute('data-f_' + k, f[k]); }, [spec, family, output.endsWith('.mp4')]);
const size = await page.evaluate(() => ({ width: +document.body.dataset.w || 1080, height: +document.body.dataset.h || 1350 }));
await page.setViewportSize(size);
if (css) await page.addStyleTag({ content: css });
if (spec) { goi('opentype.js'); let f; for (const d of [import.meta.url, path.join(process.cwd(), 'x.js'), path.join(cache, 'x.js')]) try { f = path.join(path.dirname(createRequire(d).resolve('opentype.js')), 'opentype.min.js'); if (fs.existsSync(f)) break; } catch {} await page.addScriptTag({ path: f }); await page.evaluate(t => { window.TTF = t; }, TTF); }
const bad = await page.evaluate(async () => {
  const out = [];
  await Promise.all([...document.fonts].map(f => f.load().catch(() => 0)));
  for (const el of document.querySelectorAll('[data-level]')) {
    const s = getComputedStyle(el);
    const font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const got = await document.fonts.load(font, (el.dataset.chu || el.textContent).normalize('NFC'));
    if (!got.length) out.push('font not loaded: ' + s.fontFamily);
  }
  await document.fonts.ready;
  return out;
});
await page.evaluate(() => window.fit && window.fit());

const check = () => page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('[data-level]')) {
    const s = getComputedStyle(el);
    const name = (el.dataset.chu || el.textContent).trim().slice(0, 30);
    if (!name || +s.opacity === 0) continue;
    const lh = parseFloat(s.lineHeight) / parseFloat(s.fontSize);
    if (!el.ownerSVGElement && !(lh >= 1.14)) out.push(`line-height ${isNaN(lh) ? 'normal (set a number)' : lh.toFixed(2)} too tight for Vietnamese: "${name}"`);
    if (!el.ownerSVGElement && parseFloat(s.fontSize) < 24) out.push(`text under 24px: "${name}"`);
  }
  return out;
});

// Pixel check: draw each text block alone, then look for ink that touches another block.
const inkCheck = async () => {
  const n = await page.evaluate(() => {
    window.__els = [...document.querySelectorAll('[data-level]')].filter(e => {
      const s = getComputedStyle(e); return s.visibility !== 'hidden' && +s.opacity > 0.05 && (e.dataset.chu || e.textContent).trim();
    });
    const st = document.createElement('style'); st.id = '__ink';
    st.textContent = 'html,body{background:transparent!important}body.__ink [data-nen]{display:none!important}body.__ink *{visibility:hidden!important}body.__ink .__on,body.__ink .__on *{visibility:visible!important}';
    document.head.append(st); document.body.classList.add('__ink');
    window.__masks = []; return window.__els.length;
  });
  for (let i = 0; i < n; i++) {
    await page.evaluate(i => window.__els.forEach((e, j) => e.classList.toggle('__on', i === j)), i);
    const b64 = (await page.screenshot({ omitBackground: true })).toString('base64');
    await page.evaluate(async b => {
      const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(d.length / 4);
      for (let k = 0; k < m.length; k++) m[k] = d[k * 4 + 3] > 128 ? 1 : 0;
      m.w = c.width; window.__masks.push(m);
    }, b64);
  }
  return page.evaluate(() => {
    const out = [], E = window.__els, M = window.__masks, nm = e => (e.dataset.chu || e.textContent).trim().slice(0, 24);
    E.forEach((e, i) => {
      if (e.hasAttribute('data-bleed')) return;
      const m = M[i], w = m.w, h = m.length / w; let hit = 0;
      for (let x = 0; x < w; x++) hit += m[x] + m[(h - 1) * w + x];
      for (let y = 0; y < h; y++) hit += m[y * w] + m[y * w + w - 1];
      if (hit) out.push(`cut off at canvas edge: "${nm(e)}"`);
    });
    for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) {
      if (E[a].hasAttribute('data-overlap') || E[b].hasAttribute('data-overlap')) continue;
      let c = 0; for (let k = 0; k < M[a].length; k++) c += M[a][k] & M[b][k];
      if (c > 12) out.push(`ink collision (${c}px): "${nm(E[a])}" x "${nm(E[b])}"`);
    }
    E.forEach(e => e.classList.remove('__on')); document.body.classList.remove('__ink'); document.getElementById('__ink').remove();
    return out;
  });
};

const warnings = new Set([...bad, ...missing]);
if (output.endsWith('.lop.json')) {
  // Xuất từng lớp trong suốt để ghép vào Remotion hay phần mềm dựng: mỗi từ, mỗi đuôi, mỗi vật một ảnh, kèm chỗ đặt và lúc vào
  if (!spec || spec.bo) throw new Error('.lop.json works only with a single-lockup JSON spec');
  const goc = output.slice(0, -9), ten = path.basename(goc), L = await page.evaluate(() => window.LOP());
  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true }); for (const c of fs.readdirSync(path.dirname(path.resolve(output)))) if (c.startsWith(ten + '-lop') && c.endsWith('.webp')) fs.unlinkSync(path.join(path.dirname(output), c));
  await page.addStyleTag({ content: 'html,body{background:transparent!important}body.__lop [data-nen]{display:none!important}body.__lop svg *{visibility:hidden!important}body.__lop svg defs *,body.__lop svg .__on,body.__lop svg .__on *{visibility:visible!important}' });
  await page.evaluate(() => document.body.classList.add('__lop')); const ra = [];
  for (let i = 0; i < L.length; i++) {
    await page.evaluate(i => document.querySelectorAll('svg [data-lop]').forEach(e => e.classList.toggle('__on', +e.dataset.lop === i)), i);
    const b = (await page.screenshot({ omitBackground: true })).toString('base64');
    const k = await page.evaluate(async b => { const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data; let x0 = W, x1 = -1, y0 = H, y1 = -1; for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) if (d[(y * W + q) * 4 + 3] > 3) { if (q < x0) x0 = q; if (q > x1) x1 = q; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return null; const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(im, -x0, -y0); return { x: x0, y: y0, w: o.width, h: o.height, d: o.toDataURL('image/webp', .94).split(',')[1] }; }, b);
    if (!k) continue; const tep = `${ten}-lop${String(ra.length).padStart(2, '0')}.webp`; fs.writeFileSync(path.join(path.dirname(output), tep), Buffer.from(k.d, 'base64')); ra.push({ tep, x: k.x, y: k.y, w: k.w, h: k.h, ...L[i] });
  }
  await page.evaluate(() => { document.body.classList.remove('__lop'); document.querySelectorAll('.__on').forEach(e => e.classList.remove('__on')); });
  const X0 = Math.min(...ra.map(k => k.x)), Y0 = Math.min(...ra.map(k => k.y)), X1 = Math.max(...ra.map(k => k.x + k.w)), Y1 = Math.max(...ra.map(k => k.y + k.h));
  fs.writeFileSync(output, JSON.stringify({ w: X1 - X0, h: Y1 - Y0, dai: await page.evaluate(() => window.DURATION), lop: ra.map(k => ({ ...k, x: k.x - X0, y: k.y - Y0 })) }, null, 1));
  (await check()).forEach(w => warnings.add(w)); (await inkCheck()).forEach(w => warnings.add(w));
} else if (output.endsWith('.mp4')) {
  const fps = +(opt('--fps') || 30);
  const dur = await page.evaluate(() => window.DURATION);
  if (!dur) throw new Error('motion HTML must set window.DURATION and window.seek(t)');
  const mh = chonMaHoa(), ff = spawn(mh.ff, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    ...mh.ma, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => ff.on('close', c => c ? no(new Error('ffmpeg failed')) : ok()));
  const n = Math.round(dur * fps), samples = [0.2, 0.5, 0.85].map(p => Math.floor(n * p));
  let truoc = null, png = null, chup = 0;
  for (let i = 0; i < n; i++) {
    // trang không đổi so với khung trước thì dùng lại ảnh cũ (có canvas hay video thì không biết chắc, luôn chụp)
    const nay = await page.evaluate(t => { window.seek(t); return document.querySelector('canvas,video,img') ? null : document.body.outerHTML; }, i / fps);
    if (nay === null || nay !== truoc) { png = await page.screenshot(); chup++; } truoc = nay;
    if (samples.includes(i)) {
      fs.writeFileSync(`${output}.frame${samples.indexOf(i) + 1}.png`, png);
      (await check()).forEach(w => warnings.add(w));
      (await inkCheck()).forEach(w => warnings.add(w));
    }
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done; console.log(`encoded with ${mh.ten}, ${n} frames (${chup} captured)`);
} else {
  await page.screenshot({ path: output });
  (await check()).forEach(w => warnings.add(w));
  (await inkCheck()).forEach(w => warnings.add(w));
}
(await page.evaluate(() => window.WARN || [])).forEach(w => warnings.add(w));
const notes = await page.evaluate(() => window.NOTE || []);
await browser.close();
console.log('wrote ' + output);
notes.forEach(n => console.log('· ' + n));
console.log(warnings.size ? 'WARNINGS:\n- ' + [...warnings].join('\n- ') : 'checks passed (still look at the image)');

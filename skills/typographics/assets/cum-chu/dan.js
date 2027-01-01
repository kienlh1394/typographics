// Bộ dàn cụm chữ. Nhận window.SPEC, tự đo mực, cài dòng, tìm khe, gắn đuôi, rồi co cả cụm vào vùng an toàn.
const NS = 'http://www.w3.org/2000/svg', KH = globalThis.KHO, Q = 4, OFF = 1200, N = 1100; // lưới đo: 1 ô = 4 đơn vị
const NOTE = window.NOTE = [], WARN = window.WARN = [], ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const fam = id => { const [n, w] = id.split(':'); return { f: document.body.getAttribute('data-f_' + n) || n, w: w || 400, id }; };
let svg, defs, uid = 0, IDX = 0, PAD = 0; // PAD = phần effect lấn ra ngoài mực
const el = (tag, a = {}, p = svg) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); p.append(e); return e; };
const khongDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const setFont = (F, s, ls) => { ctx.font = `${F.w} ${s}px "${F.f}"`; ctx.letterSpacing = (ls || 0) + 'px'; ctx.wordSpacing = ws(F, s, ls) + 'px'; };
// Chữ to: đưa khoảng cách từ về cùng 0.2 cỡ chữ, vì mỗi font để dấu cách một kiểu
const _sp = {}, ws = (F, s, ls) => { if (ls > 0) return 0; if (!(F.id in _sp)) { ctx.font = `${F.w} 100px "${F.f}"`; ctx.letterSpacing = ctx.wordSpacing = '0px'; _sp[F.id] = ctx.measureText(' ').width / 100; ctx.font = `${F.w} ${s}px "${F.f}"`; ctx.letterSpacing = (ls || 0) + 'px'; } return (.2 - _sp[F.id]) * s; };
const ink = (t, F, s, ls) => { setFont(F, s, ls); const m = ctx.measureText(t); return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, adv: m.width }; };

// Một khối chữ. x = mép mực trái, y = baseline.
function T(t, id, o = {}) {
  const F = fam(id), it = { k: 't', t: t.normalize('NFC'), F, s: o.s || 200, ls: o.ls || 0, sx: 1, sy: 1, x: 0, y: 0, c: o.c || 'c1', vai: o.vai || 'to', i: IDX++ };
  let m = ink(it.t, F, it.s, it.ls);
  if (o.fit) { const k = o.fit / (m.l + m.r); if (o.s) it.sx = k; else { it.s *= k; it.ls *= k; m = ink(it.t, F, it.s, it.ls); } }
  if (o.h) it.sy = o.h / (m.a + m.d);
  it.m = m; it.cap = ink('H', F, it.s).a * it.sy;
  Object.defineProperties(it, { w: { get: () => (m.l + m.r) * it.sx }, x1: { get: () => it.x + it.w }, y0: { get: () => it.y - m.a * it.sy - it.w * it.doc }, y1: { get: () => it.y + m.d * it.sy } });
  it.doc = o.doc || 0; it.mx = () => [it.sx, -it.sx * it.doc, 0, it.sy, it.x + m.l * it.sx, it.y];
  return it;
}
// Mặt nạ mực của một nhóm item
function mask(items) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  for (const it of items) {
    if (it.k === 't') { const m = it.mx(); g.setTransform(m[0] / Q, m[1] / Q, 0, m[3] / Q, (m[4] + OFF) / Q, (m[5] + OFF) / Q); g.font = `${it.F.w} ${it.s}px "${it.F.f}"`; g.letterSpacing = it.ls + 'px'; g.wordSpacing = ws(it.F, it.s, it.ls) + 'px'; if (it.d0) g.fill(new Path2D(it.d0)); else g.fillText(it.t, 0, 0); }
    else { g.setTransform(1 / Q, 0, 0, 1 / Q, OFF / Q, OFF / Q); g.fill(new Path2D(it.d)); }
  }
  const d = g.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 90 ? 1 : 0; return m;
}
const integral = m => { const S = new Int32Array((N + 1) * (N + 1)); for (let y = 0; y < N; y++) { let r = 0; for (let x = 0; x < N; x++) { r += m[y * N + x]; S[(y + 1) * (N + 1) + x + 1] = S[y * (N + 1) + x + 1] + r; } } return S; };
const sum = (S, x, y, w, h) => { const c = v => Math.max(0, Math.min(N, Math.round((v + OFF) / Q))), a = c(x), b = c(y), e = c(x + w), f = c(y + h), M = N + 1; return S[f * M + e] - S[b * M + e] - S[f * M + a] + S[b * M + a]; };
const box = its => { const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; for (const i of its) { b.x0 = Math.min(b.x0, i.x0 ?? i.x); b.x1 = Math.max(b.x1, i.x1); b.y0 = Math.min(b.y0, i.y0); b.y1 = Math.max(b.y1, i.y1); } b.w = b.x1 - b.x0; b.h = b.y1 - b.y0; return b; };
const move = (its, dx, dy) => { for (const i of its) { i.x += dx; i.y += dy; } };
// Biên trên / dưới theo cột, đã nới ngang g
const prof = (m, top, g) => { const r = Math.ceil(g / Q), p = new Float32Array(N).fill(top ? 1e9 : -1e9); for (let x = 0; x < N; x++) { let v = -1; if (top) { for (let y = 0; y < N; y++) if (m[y * N + x]) { v = y; break; } } else for (let y = N - 1; y >= 0; y--) if (m[y * N + x]) { v = y; break; } if (v >= 0) for (let k = Math.max(0, x - r); k <= Math.min(N - 1, x + r); k++) p[k] = top ? Math.min(p[k], v) : Math.max(p[k], v); } return p; };
// Đặt nhóm `row` dưới nhóm `on`, sát tới khi mực cách nhau đúng gap. xs = các vị trí x cho phép, chọn chỗ cài sâu nhất.
function pack(on, row, gap, xs, prefer) {
  if (!on.length) { const b = box(row); move(row, xs[0] - b.x0, -b.y0); return; }
  const P = prof(mask(on), false, gap), b = box(row); move(row, -b.x0, 300 - b.y0);
  const R = prof(mask(row), true, 0); let best = null;
  for (const x of xs) { const k = Math.round(x / Q); let dy = -1e9; for (let i = 0; i < N; i++) { const j = i + k; if (R[i] < 1e8 && j >= 0 && j < N && P[j] > -1e8) dy = Math.max(dy, P[j] - R[i]); } if (dy < -1e8) continue; const cost = dy * Q + (prefer ? Math.abs(x - prefer) * .35 : 0); if (!best || cost < best.cost) best = { cost, x: k * Q, dy: dy * Q + gap + Q }; }
  move(row, best ? best.x : xs[0], best ? best.dy : box(on).y1 - 300 + gap);
}
const range = (a, b, n = 14) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));

// Nét đuôi bút sắt: dày khi đi xuống, mảnh khi đi ngang
function swash(d, o) {
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); const n = p.getTotalLength(), K = Math.max(50, n / 5 | 0), A = [], B = [];
  for (let i = 0; i <= K; i++) { const u = i / K, q = p.getPointAtLength(u * n), a = p.getPointAtLength(Math.max(0, u * n - 1)), b = p.getPointAtLength(Math.min(n, u * n + 1)), L = Math.hypot(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / L, ty = (b.y - a.y) / L, e = Math.min(1, (o.t0 ?? .5) + u * 6, .3 + (1 - u) * 6), W = o.co ? o.co(u) / 2 : (o.thin + (o.thick - o.thin) * Math.pow(Math.abs(ty), o.pow || 1.6)) * e / 2; A.push([q.x - ty * W, q.y + tx * W]); B.push([q.x + ty * W, q.y - tx * W]); }
  const dd = u => { const n = Math.max(2, Math.ceil(A.length * u)); const f = v => v[0].toFixed(1) + ' ' + v[1].toFixed(1); return 'M' + [...A.slice(0, n), ...B.slice(0, n).reverse()].map(f).join('L') + 'Z'; };
  let s = ''; const c = p.getPointAtLength(n); if (o.ball) s = `M${c.x - o.ball} ${c.y}a${o.ball} ${o.ball} 0 1 0 ${2 * o.ball} 0a${o.ball} ${o.ball} 0 1 0 ${-2 * o.ball} 0Z`;
  const all = [...A, ...B], xs = all.map(v => v[0]), ys = all.map(v => v[1]);
  return { k: 'p', d: dd(1) + s, du: u => dd(u) + (u > .97 ? s : ''), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), c: o.c || 'c1', vai: 'duoi', i: IDX++ };
}
// Độ dày nét thật (đơn vị cục bộ): trung bình và nét mảnh
function net(it) {
  const c = document.createElement('canvas'), W = c.width = Math.ceil(it.w / it.sx) + 20, H = c.height = Math.ceil(it.m.a + it.m.d) + 20, g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${it.F.w} ${it.s}px "${it.F.f}"`; g.letterSpacing = it.ls + 'px'; g.wordSpacing = ws(it.F, it.s, it.ls) + 'px'; if (it.d0) { g.translate(10 + it.m.l, 10 + it.m.a); g.fill(new Path2D(it.d0)); } else g.fillText(it.t, 10 + it.m.l, 10 + it.m.a);
  const d = g.getImageData(0, 0, W, H).data, on = i => d[i * 4 + 3] > 128; let a = 0, p = 0, th = [];
  for (let y = 1; y < H - 1; y++) { let run = 0; for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (on(i)) { a++; run++; if (!on(i - 1) || !on(i + 1) || !on(i - W) || !on(i + W)) p++; } else if (run) { if (run > 1) th.push(run); run = 0; } } }
  return { tb: 2 * a / p * .95, day: th.sort((a, b) => a - b)[th.length * .6 | 0] || 1 };
}
// Gắn đuôi vào chữ đầu / chữ cuối, thử từng dáng, lấy dáng đầu tiên không chạm chữ khác
function duoi(all, it, kinds, o = {}) {
  const m = mask([it]), u = it.cap, n = net(it), sty = { thin: Math.max(3, n.day * .2), thick: Math.max(6, n.day * (o.dam || .9)), ball: Math.max(4, n.day * .42), c: it.c }, others = integral(mask(all.filter(a => a !== it)));
  const find = (y0, y1, left) => { let best = null; for (let y = Math.round((y0 + OFF) / Q); y <= (y1 + OFF) / Q; y++) for (let x = 0; x < N; x++) if (m[y * N + (left ? x : N - 1 - x)]) { const X = (left ? x : N - 1 - x) * Q - OFF; if (!best || (left ? X < best[0] : X > best[0])) best = [X, y * Q - OFF]; break; } return best; };
  const first = it.t[0], last = khongDau(it.t.at(-1)), up = first === first.toUpperCase(), B = box(all), W = B.x1 - it.x;
  const chan = () => find(it.y - u * .1, it.y + 4, 1), chanP = () => !'gpqyj'.includes(last) && find(it.y - u * .14, it.y + 4, 0), dinh = () => { const k = [...it.t].findIndex((c, i) => i < it.t.length - 1 && 'hklbd'.includes(khongDau(c)) && c !== 'đ'); if (k < 0) return null; const m1 = it.d0 ? mask([{ k: 't', F: it.F, s: it.s, ls: it.ls, t: it.t[k], d0: it.ky(k, it.t[k]), mx: it.mx }]) : mask([{ ...it, t: it.t[k], mx: () => { const q = it.mx(); return [q[0], q[1], 0, q[3], q[4] + ink([...it.t].slice(0, k).join(''), it.F, it.s, it.ls).adv * q[0], q[5]]; } }]); for (let y = 0; y < N; y++) for (let x = N - 1; x >= 0; x--) if (m1[y * N + x]) return [x * Q - OFF, y * Q - OFF]; };
  const D = {
    'om-trai': () => [chan(), (x, y) => DUOI['om-trai'](x, y, u, B)], 'om-phai': () => [chanP(), (x, y) => DUOI['om-phai'](x, y, u, B)], 'vat-tren': () => [dinh(), (x, y) => DUOI['vat-tren'](x, y, u, B)], 'gach-luon': () => [chanP(), (x, y) => DUOI['gach-luon'](x, y, u, B)],
    'cuon-trai': () => up && [find(it.y - u, it.y - u * .82, 1), (x, y) => `M${x + 6} ${y + 3}c${-.3 * u} ${-.2 * u} ${-.82 * u} ${-.06 * u} ${-.8 * u} ${.32 * u}c${.02 * u} ${.28 * u} ${.4 * u} ${.32 * u} ${.45 * u} ${.07 * u}c${.03 * u} ${-.17 * u} ${-.18 * u} ${-.23 * u} ${-.25 * u} ${-.1 * u}`],
    'vuon-len': () => up && [find(it.y - u, it.y - u * .82, 1), (x, y) => `M${x + 8} ${y + 5}c${-.2 * u} ${-.22 * u} ${-.55 * u} ${-.72 * u} ${-1 * u} ${-.66 * u}c${-.34 * u} ${.05 * u} ${-.36 * u} ${.38 * u} ${-.12 * u} ${.4 * u}c${.15 * u} ${.01 * u} ${.17 * u} ${-.18 * u} ${.03 * u} ${-.2 * u}`],
    'quet-day': () => [find(it.y - u * .1, it.y + 4, 1), (x, y) => `M${x + 8} ${y - 3}c${-.3 * u} ${-.01 * u} ${-.56 * u} ${.03 * u} ${-.56 * u} ${.27 * u}c0 ${.3 * u} ${.45 * u} ${.31 * u} ${.95 * u} ${.22 * u}C${x + W * .5} ${y + .4 * u} ${x + W * .75} ${y + .3 * u} ${x + W * .92} ${y + .46 * u}c${.17 * u} ${.12 * u} ${.12 * u} ${.38 * u} ${-.06 * u} ${.35 * u}c${-.14 * u} ${-.03 * u} ${-.1 * u} ${-.2 * u} ${.02 * u} ${-.18 * u}`],
    'hat-phai': () => !'gpqyj'.includes(last) && [find(it.y - u * .14, it.y + 4, 0), (x, y) => `M${x - 6} ${y - 2}c${.3 * u} ${.12 * u} ${.8 * u} ${0} ${.78 * u} ${-.36 * u}c${-.02 * u} ${-.24 * u} ${-.36 * u} ${-.24 * u} ${-.37 * u} ${-.03 * u}c0 ${.13 * u} ${.17 * u} ${.15 * u} ${.2 * u} ${.04 * u}`],
    'gach-chan': () => [[B.x0 + B.w * .06, B.y1 + u * .2], (x, y) => `M${x} ${y + .07 * u}C${x + B.w * .25} ${y - .1 * u} ${x + B.w * .62} ${y - .1 * u} ${x + B.w * .9} ${y + .03 * u}`],
  };
  for (const kd of kinds) {
    const r = D[kd] && D[kd](); if (!r || !r[0]) continue; const st = kd === 'gach-chan' ? { ...sty, ball: 0, co: u => n.day * .62 * Math.min(1, .35 + u * 7) * (1 - u) ** .45 } : kd === 'gach-luon' ? { ...sty, ball: 0, co: u => n.day * (u < .22 ? .55 + u * 2 : .99 * ((1 - u) / .78) ** .7) } : /^om|^vat/.test(kd) ? { ...sty, ball: sty.ball * .9 } : sty;
    const s = swash(r[1](...r[0]), st), sm = mask([s]); let hit = 0; for (let i = 0; i < sm.length; i++) if (sm[i] && sum(others, (i % N) * Q - OFF - 10, (i / N | 0) * Q - OFF - 10, 24, 24)) hit++;
    if (!hit) { s.dang = kd; all.push(s); return s; }
  }
}
// Ngắt chữ nhỏ thành 1..n dòng cân nhau
const ngat = (t, n) => { const w = t.split(' '), tot = t.length, out = []; let cur = ''; for (const x of w) { if (cur && out.length < n - 1 && (cur + ' ' + x).length > tot / n * 1.12) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; } out.push(cur); return out; };
// Tìm khe trong cụm để nhét chữ nhỏ; không có khe đủ lớn thì đặt dưới chân
function khe(all, t, id, o = {}) {
  const B = box(all.filter(i => i.k === 't')), S = integral(mask(all)), min = o.min || 26, max = o.max || 46; let best = null;
  for (let n = 1; n <= Math.min(5, t.split(' ').length); n++) {
    const L = ngat(t, n); if (L.length < n) continue;
    for (let s = max; s >= min; s -= 2) {
      const lh = s * 1.3, w = Math.max(...L.map(l => { const m = ink(l, fam(id), s, s * .04); return m.l + m.r; })), h = lh * n, p = s * .5; let hit = null;
      for (let y = B.y0; y + h <= B.y1; y += 8) for (let x = B.x0; x + w <= B.x1; x += 8) {
        if (sum(S, x - p, y - p, w + 2 * p, h + 2 * p)) continue; const R = 70, near = [sum(S, x - R - p, y, R, h) > 0, sum(S, x + w + p, y, R, h) > 0, sum(S, x, y - R - p, w, R) > 0, sum(S, x, y + h + p, w, R) > 0], k = near.reduce((a, b) => a + b, 0);
        if (k >= 2 && (!hit || k > hit.k)) hit = { x, y, k, near };
      }
      if (hit) { const sc = s + hit.k * 5; if (!best || sc > best.sc) best = { sc, s, L, lh, w, ...hit }; break; }
    }
  }
  const put = (L, s, lh, x, y, al, w) => L.map((l, i) => { const it = T(l, id, { s, ls: s * .04, vai: 'nho', c: o.c || 'c2' }); it.x = al === 'r' ? x + w - it.w : al === 'c' ? x + (w - it.w) / 2 : x; it.y = y + s * .98 + i * lh; all.push(it); return it; });
  if (best) return put(best.L, best.s, best.lh, best.x, best.y, best.near[1] && !best.near[0] ? 'r' : 'l', best.w);
  const A = box(all), n = t.length > 34 ? 2 : 1, s = Math.min(max * .9, Math.max(min, A.w * .8 / (t.length / n) * 1.7)); return put(ngat(t, n), s, s * 1.4, B.x0, A.y1 + s * .9, 'c', B.w);
}
const rong = (t, id, all, o = {}) => { const B = o.b || box(all), s = o.s || 34, mk = (l, k) => T(l.toLocaleUpperCase('vi'), id, { s: s * k, ls: s * k * .12, vai: 'nho', c: o.c || 'c2' }), W = B.w * 1.05, n = t.split(' ').length > 5 ? Math.min(5, Math.ceil(mk(t, 1).w / (W * 1.3))) : 1, L = ngat(t, n), k = Math.min(1, W / Math.max(...L.map(l => mk(l, 1).w))); let it; L.forEach((l, i) => { it = mk(l, k); it.x = B.x0 + (B.w - it.w) / 2; it.y = B.y1 + s * 2 + PAD + i * s * k * 1.55; all.push(it); }); return it; };
// Đồ trang trí: item dạng path
const P = (d, b, c, vai = 'trang') => ({ k: 'p', d, ...b, c, vai, i: IDX++ });
const sao = (x, y, r, c = 'c1') => { const p = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .15 : i % 4 ? r * .6 : r; p.push((x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1)); } return P('M' + p.join('L') + 'Z', { x0: x - r * .6, x1: x + r * .6, y0: y - r, y1: y + r }, c); };
const gach = (x, y, w, h, c) => P(`M${x} ${y}h${w}v${h}h${-w}Z`, { x0: x, x1: x + w, y0: y, y1: y + h }, c);
const soi = (x, y, w, c) => { let d = ''; const n = Math.round(w / 34), s = w / n; for (let r = 0; r < 3; r++) { const Y = y + r * 11; d += `M${x} ${Y}` + Array.from({ length: n }, (_, i) => `q${s / 4} ${-8} ${s / 2} 0t${s / 2} 0`).join('') + `v4` + Array.from({ length: n }, () => `q${-s / 4} 8 ${-s / 2} 0t${-s / 2} 0`).join('') + 'Z'; } return P(d, { x0: x, x1: x + w, y0: y - 6, y1: y + 32 }, c); };
const la = (x, y, len, dir, c) => { let d = `M${x} ${y - 2}h${dir * len}v4h${-dir * len}Z`; for (let i = 0; i < 6; i++) { const X = x + dir * len * (.12 + .15 * i), q = len * .3 * (1 - i * .09); for (const s of [1, -1]) d += `M${X} ${y}q${dir * q * .3} ${-s * q * .65} ${dir * q} ${-s * q * .7}q${-dir * q * .15} ${s * q * .6} ${-dir * q} ${s * q * .7}Z`; } return P(d, { x0: Math.min(x, x + dir * len), x1: Math.max(x, x + dir * len), y0: y - len * .22, y1: y + len * .22 }, c); };

// Ép một hàng vào bề ngang W mà không làm méo chữ: từ ngắn lấy font rộng, từ dài lấy font hẹp; kéo giãn tối đa 15%.
function ep(S, r, id, W, lo, hi, them = []) {
  let b = null; for (const f of [id, ...them.filter(x => x !== id)]) { const t = hoa(S, r, f, 'to', 1), it = T(t, f, { fit: W }), H = it.y1 - it.y0, muon = Math.max(lo, Math.min(hi, H)), vien = t === t.toLocaleUpperCase('vi') && fontV(it.F).length > 0, h = muon > H ? H + Math.min((muon - H) / it.cap, (vien ? KH.nguong.cao : 1 / KH.nguong.hep) - 1) * it.cap : Math.max(H / KH.nguong.rong, muon), cost = Math.abs(Math.log(h / H)) * (vien && h > H ? .35 : 1) + Math.abs(Math.log(h / muon)) * 3 + (f === id ? 0 : .22); if (!b || cost < b.cost) b = { cost, f, h, H, it, vien }; }
  const t = hoa(S, r, b.f); let k = b.it; if (b.h > b.H + 2 && b.vien) { const he = 1 + (b.h - b.H) / k.cap; cao(k, he); if (!S.o) NOTE.push(`"${t}": stretched ${he.toFixed(2)}x taller, horizontal strokes keep their weight`); } else if (Math.abs(b.h - b.H) >= 2) k = T(t, b.f, { s: 200, fit: W, h: b.h });
  if (b.f !== id && !S.o) NOTE.push(`"${t}": switched to ${b.f.split(':')[0]} because ${id.split(':')[0]} would distort at this width`); return k;
}
// Bản đồ vùng nhận dạng của khối dưới: ô nào thuộc chữ nào, ô nào là dấu, ô nào ở nửa trên.
// Dấu = mực của "Ứ" trừ mực của "U", nên tính đúng cả móc ư/ơ và gạch đ.
function vung(base) {
  const id = new Int16Array(N * N).fill(-1), loai = new Uint8Array(N * N), G = [];
  for (const it of base) {
    const ch = [...it.t]; ch.forEach((c, i) => { if (c === ' ') return; const adv = it.d0 ? 0 : ink(ch.slice(0, i).join(''), it.F, it.s, it.ls).adv, mk = x => it.d0 ? mask([{ k: 't', F: it.F, s: it.s, ls: it.ls, t: x, d0: it.ky(i, x), mx: it.mx }]) : mask([{ ...it, k: 't', t: x, mx: () => { const m = it.mx(); return [m[0], m[1], 0, m[3], m[4] + adv * m[0], m[5]]; } }]); const a = mk(c), tr = khongDau(c), b = tr === c ? a : mk(tr), g = { c, n: 0, dau: 0 }, k = G.push(g) - 1, mid = (it.y - it.cap * .5 + OFF) / Q; for (let j = 0; j < a.length; j++) if (a[j]) { id[j] = k; g.n++; if (!b[j]) { loai[j] = 2; g.dau++; } else if ((j / N | 0) < mid) loai[j] = 1; } });
  }
  return { id, loai, G };
}
// Đè chữ viết tay lên khối: thử nhiều cỡ, độ dốc, vị trí. Loại mọi chỗ che dấu, che quá 1/4 một chữ cái, hoặc che hai chữ liền nhau quá nặng.
function deChu(base, t, id, truoc) {
  const V = vung(base), B = box(base), tot = V.G.reduce((a, g) => a + g.n, 0), HAO = 9; let best = null;
  for (const wr of [.98, .84, .7, .56]) for (const doc of [.1, .05, .16]) {
    let sc = T(t, id, { fit: Math.min(B.w * wr, 170 * t.length), doc, c: 'c2', vai: 'de' }); if (sc.cap > B.h * .75) sc = T(t, id, { s: sc.s * B.h * .75 / sc.cap, doc, c: 'c2', vai: 'de' }); sc.x = 0; sc.y = 0; const m = mask([sc]), r = Math.ceil(HAO / Q), cell = []; const S = integral(m);
    for (let y = r; y < N - r; y++) for (let x = r; x < N - r; x++) { const M = N + 1; if (S[(y + r + 1) * M + x + r + 1] - S[(y - r) * M + x + r + 1] - S[(y + r + 1) * M + x - r] + S[(y - r) * M + x - r]) cell.push(y * N + x); }
    for (let dy = Math.round((B.y0 - 40) / Q); dy < (B.y1 + sc.cap * 1.1) / Q; dy += 3) for (let dx = Math.round((B.x0 - sc.w * .22) / Q); dx < (B.x1 - sc.w * .78) / Q; dx += 4) {
      const c = new Int32Array(V.G.length), o = dy * N + dx; let dau = 0, tren = 0, all = 0; for (const j of cell) { const k = V.id[j + o]; if (k >= 0) { c[k]++; all++; if (V.loai[j + o] === 2) { if (++dau > 3) break; } else if (V.loai[j + o]) tren++; } }
      if (dau > 3 || all < tot * .025) continue; let mx = 0, wc = '', ke = 0; c.forEach((v, i) => { const s = v / V.G[i].n; if (s > mx) { mx = s; wc = V.G[i].c; } if (i && s + c[i - 1] / V.G[i - 1].n > ke) ke = s + c[i - 1] / V.G[i - 1].n; }); if (mx > KH.nguong.che || ke > KH.nguong.ke) continue;
      if ((truoc ? 1 : -1) * (dy * Q + (sc.y0 + sc.y1) / 2 - (B.y0 + B.y1) / 2) > 0) continue; const Y0 = dy * Q + sc.y0, thua = Math.max(0, B.y0 - Y0) + Math.max(0, dy * Q + sc.y1 - B.y1), cost = Math.abs(all / tot - .07) * 9 + mx * 2 + tren / all * .8 + thua / B.h * .5 + (1 - sc.w / B.w) * 2.2 + Math.abs(dx * Q + sc.w / 2 - B.x0 - B.w / 2) / B.w * .6; if (!best || cost < best.cost) best = { cost, sc, x: dx * Q, y: dy * Q, mx, wc, dau, p: all / tot };
    }
  }
  if (!best) { const sc = T(t, id, { fit: B.w * .8, doc: .06, c: 'c2', vai: 'de' }); sc.x = B.x0 + B.w * .1; sc.y = truoc ? B.y0 - 24 : B.y1 + sc.cap + 24; NOTE.push(`no safe overlap spot for "${t}", placed just ${truoc ? 'above' : 'below'} the block`); return sc; }
  best.sc.x = best.x; best.sc.y = best.y; NOTE.push(`"${t}" overlaps the block: covers ${(best.p * 100).toFixed(0)}% of the ink, most covered letter is "${best.wc}" (${(best.mx * 100).toFixed(0)}%), ${best.dau ? 'touches ' + best.dau + ' diacritic cells' : 'diacritics untouched'}`); return best.sc;
}
// Một hàng gồm nhiều vai: "to" đứng, "noi" viết tay nhỏ đi kèm
function hang(toks, S, s, o = {}) {
  const out = []; let x = 0; const gop = []; for (const k of toks) { const l = gop.at(-1); if (l && l.v === k.v) l.k.push(k); else gop.push({ v: k.v, k: [k] }); }
  gop.forEach(k => k.t = hoa(S, k.k, k.v === 'noi' ? S.fonts.phu || S.fonts.to : S.fonts.to, k.v));
  gop.forEach((k, i) => { const it = k.v === 'noi' ? T(k.t, S.fonts.phu || S.fonts.to, { s: s * (o.noi || .62), c: 'c2', vai: 'noi' }) : T(k.t, S.fonts.to, { s, c: 'c1' }); it.x = x; it.y = k.v === 'noi' && gop.length > 1 ? -it.cap * .04 : 0; x = it.x1 + s * (k.v === 'noi' || gop[i + 1]?.v === 'noi' ? .1 : .22); out.push(it); });
  return out;
}
// Chữ hoa/thường: k.h do người viết đặt thì giữ, không thì hỏi bảng
function hoa(S, toks, id, vai = 'to', im) {
  const t = toks.map(k => k.t).join(' '), ri = S.rows.findIndex(r => toks.some(k => r.includes(k))), first = ri <= 0 && S.rows[0]?.[0] === toks[0], rieng = toks[0].t[0] !== toks[0].t[0].toLowerCase();
  const kh = vai + id, nhoLai = S._h?.[kh]; const r = toks[0].h ? { h: toks[0].h, vi: 'set by hand' } : nhoLai ? (['HOA', 'Tung'].includes(nhoLai) ? { h: nhoLai, vi: 'same case as the matching group (same role and font)' } : { h: rieng || first ? 'Dau' : 'thuong', vi: 'same case as the matching group (same role and font)' }) : KH.chonHoa({ t, font: id, vai, layout: S.layout, dau: first, rieng, y: S.y, len: S.rows.length }), out = KH.doiHoa(t, r.h);
  if (!im) (S._h ||= {})[kh] = r.h; if (!S.o && !im) NOTE.push(`"${out}": ${r.vi}`); return out;
}
const chu = r => r.map(k => k.t).join(' '), laNoi = r => r.every(k => k.v === 'noi');

const BO = {
  don(S, gap) { const all = []; S.rows.forEach((r, i) => { const h = hang(r, S, 260); pack(all, h, gap, i ? range(0, 200) : [0]); all.push(...h); }); const t = all.filter(i => i.vai === 'to'), dam = ['but-long', 'co'].includes(KH.nhomFont(S.fonts.to)); if (S.duoi !== false) { if (dam) { duoi(all, t.at(-1), ['gach-luon', 'gach-chan']); } else { const u = duoi(all, t[0], t.length > 1 ? ['vuon-len', 'cuon-trai'] : ['cuon-trai', 'vuon-len']); duoi(all, t.at(-1), ['om-phai', 'hat-phai']); duoi(all, t.at(-1), t.length < 2 ? ['quet-day', 'gach-chan'] : ['quet-day', 'gach-chan']); if (!u) duoi(all, t[0], ['vat-tren']); } } S.nho.forEach((n, i) => i ? rong(n, S.fonts.nho, all) : rong(n, S.fonts.nho, all, { b: box(all) })); return all; },
  bay(S, gap) {
    const all = [], n = S.rows.length; S.rows.forEach((r, i) => { const h = hang(r, S, i === n - 1 ? 300 : 240), W = all.length ? box(all).w : 0, w = box(h).w; pack(all, h, gap, i ? range(i % 2 ? W * .12 : -w * .15, i % 2 ? Math.max(W * .55, W - w * .6) : W * .3) : [0]); all.push(...h); });
    const t = all.filter(i => i.vai === 'to'); duoi(all, t[0], ['vuon-len', 'cuon-trai', 'vat-tren']); const om = t.length > 1 && duoi(all, t[0], ['om-trai']); if (t.length > 1 && !om) duoi(all, t.at(-1), ['quet-day', 'gach-chan']); duoi(all, t.at(-1), ['om-phai', 'hat-phai']);
    S.nho.forEach(x => khe(all, x, S.fonts.nho)); const B = box(all), m = integral(mask(all)); let k = 0; for (const [fx, fy, r] of [[.86, .1, 34], [.1, .62, 24], [.94, .5, 20]]) { const x = B.x0 + B.w * fx, y = B.y0 + B.h * fy; if (!sum(m, x - r * 1.5, y - r * 1.5, r * 3, r * 3) && k++ < 3) all.push(sao(x, y, r)); } return all;
  },
  de(S, gap) {
    // Hàng từ nối (hoặc hàng đầu) viết tay, đè lên khối đứng yên
    let tay = S.rows.filter(laNoi), kh = S.rows.filter(r => !laNoi(r)); if (!tay.length) tay = [kh.shift()]; if (!kh.length) kh = [tay.pop()]; const vt = S.rows.indexOf(tay[0]); if (vt > 0 && vt < S.rows.length - 1) WARN.push('the overlapping line sits mid-sentence and will be read out of order: move it first or last, or change layout');
    const W = 640, base = []; kh.forEach(r => { const k = ep(S, r, S.fonts.to, W, 130, 300, S.fonts.nhom); pack(base, [k], gap, [0]); base.push(k); });
    const id = S.fonts.phu || S.fonts.to, t = tay.map(r => hoa(S, r, id)).join(' '), sc = deChu(base, t, id, S.rows.indexOf(tay[0]) === 0), all = [...base, sc], B = box(base);
    S.nho.forEach(n => rong(n, S.fonts.nho, all, { b: { ...B, y0: box(all).y0, y1: box(all).y1 } })); return all;
  },
  trien(S, gap) {
    const W = 560, all = []; S.rows.forEach((r, i) => { const k = ep(S, r, S.fonts.to, W, 90, 330, S.fonts.nhom); if (laNoi(r)) k.c = 'c2'; pack(all, [k], gap, [0]); all.push(k); });
    const B = box(all), n = S.nho[0]; if (n) { const L = n.length <= 6 ? [...n.toUpperCase()] : n.toUpperCase().split(' '), w = n.length <= 6 ? 84 : 0; if (w) { const x = B.x1 + 26; all.push({ ...P(`M${x + 12} ${B.y0}h${w - 24}q12 0 12 12v${B.h - 24}q0 12 -12 12h${-w + 24}q-12 0 -12 -12v${-B.h + 24}q0 -12 12 -12Z`, { x0: x, x1: x + w, y0: B.y0, y1: B.y1 }, 'c3') }); L.forEach((c, i) => { const it = T(c, S.fonts.to, { s: 64, c: 'c2', vai: 'nho' }); it.x = x + (w - it.w) / 2; it.y = B.y0 + B.h * (i + .5) / L.length + it.cap / 2; all.push(it); }); } else rong(n, S.fonts.nho, all, { b: B }); } S.nho.slice(1).forEach(x => rong(x, S.fonts.nho, all, { b: { ...B, y1: box(all).y1 } })); return all;
  },
  kep(S, gap) { S.xoay ??= -6; const all = []; S.rows.forEach((r, i) => { const h = hang(r, S, 230, { noi: .8 }), W = all.length ? box(all).w : 0; pack(all, h, gap, i ? range(-30, Math.max(60, W - box(h).w * .8)) : [0]); all.push(...h); }); { const B = box(all); uon(all, x => -Math.sin(Math.max(0, Math.min(1, (x - B.x0) / B.w)) * Math.PI) * B.w * (S.cong ?? .035)); } duoi(all, all.at(-1), ['gach-luon', 'gach-chan']); S.kep = S.nho.slice(0, 2); S.nho.slice(2).forEach(x => S.kep.push(x)); return all; },
  'so-le'(S, gap) { const all = [], n = S.rows.length; S.rows.forEach((r, i) => { const h = hang(r, S, laNoi(r) ? 300 : 210 + (i % 2 ? 24 : 0)), W = all.length ? box(all).w : 0, w = box(h).w; pack(all, h, gap, i ? range(i % 2 ? W * .1 : -w * .12, i % 2 ? Math.max(W * .2, W - w * .75) : Math.max(W * .15, W - w)) : [0]); all.push(...h); }); const t = all.filter(i => i.vai === 'to'); if (S.duoi !== false) { if (!duoi(all, t.at(-1), ['hat-phai'])) duoi(all, t.at(-1), ['gach-chan']); if (S.rows.length <= 4) duoi(all, t[0], ['cuon-trai', 'vuon-len']); } S.nho.forEach(x => khe(all, x, S.fonts.nho)); return all; },
  'bang-hieu'(S, gap) {
    const all = [], W = 720; let big = 0; const R = S.rows, coRuy = S.nho.length > 0;
    const put = its => { const w = box(its).w; pack(all, its, gap, [-w / 2]); all.push(...its); };
    R.forEach((r, i) => {
      const t = 0;
      if (laNoi(r) || (i === 0 && R.length > 2)) { const t = hoa(S, r, S.fonts.phu || S.fonts.to), it = T(t, S.fonts.phu || S.fonts.to, { s: 200, c: 'c2', vai: 'noi' }), k = Math.min(1, W * .82 / it.w); const h = T(t, S.fonts.phu || S.fonts.to, { s: 200 * k, c: 'c2', vai: 'noi' }); put([h]); }
      else {
        const id = big++ % 2 && S.fonts.to2 ? S.fonts.to2 : S.fonts.to, U = hoa(S, r, id), one = T(U, id, { fit: W }), H = Math.max(150, Math.min(260, one.y1 - one.y0));
        if (big === 1 && U.length > 3 && U === U.toLocaleUpperCase('vi')) { // vòm: chữ giữa cao hơn, từng ký tự một
          const s = 200, g = [...U], F = fam(id), ks = W / g.reduce((a, c) => a + (c === ' ' ? .2 * s : ink(c, F, s, 6).adv), 0); let x = 0; const its = [];
          g.forEach((c, j) => { const adv = c === ' ' ? .2 * s * ks : ink(c, F, s, 6).adv * ks; if (c !== ' ') { const u = (j - (g.length - 1) / 2) / ((g.length - 1) / 2), sy = H / (one.y1 - one.y0) * ks * (1.25 - .38 * u * u), it = T(c, id, { s }); it.sx = ks; it.sy = sy; it.x = x + (ink(c, F, s, 0).l * -1) * ks; it.y = 0; it.lien = 1; its.push(it); } x += adv; }); its.forEach(i => i.nhom = its[0].i); its[0].ca = U; put(its);
        } else put([ep(S, r, id, W, 120, 270, S.fonts.nhom)]);
      }
      if (i === (R.length > 2 ? 1 : 0) && coRuy) { // ruy băng chứa dòng nhỏ
        const n = S.nho[0].toUpperCase(), it = T(n, S.fonts.nho, { s: 38, ls: 5, vai: 'nho', c: 'nen' }), w = it.w + 80, B = box(all), y = B.y1 + gap + 18, h = 78; it.x = -it.w / 2; it.y = y + h / 2 + it.cap / 2;
        const f = P(`M${-w / 2 - 50} ${y + 16}h70v${h}h-70l26 ${-h / 2}ZM${w / 2 + 50} ${y + 16}h-70v${h}h70l-26 ${-h / 2}Z`, { x0: -w / 2 - 50, x1: w / 2 + 50, y0: y, y1: y + h + 16 }, 'c3'), b = P(`M${-w / 2} ${y}h${w}v${h}h${-w}Z`, { x0: -w / 2, x1: w / 2, y0: y, y1: y + h }, 'c3'); f.mo = .6; all.push(f, b, it); const room = (W - w - 130) / 2; if (room > 60) all.push(la(-w / 2 - 60, y + h / 2, Math.min(130, room), -1, 'c3'), la(w / 2 + 60, y + h / 2, Math.min(130, room), 1, 'c3'));
      }
    });
    const last = all.filter(i => i.k === 't' && i.vai !== 'nho').at(-1); if (last.vai === 'noi') duoi(all, last, ['gach-chan']); S.nho.slice(1).forEach(x => rong(x, S.fonts.nho, all)); return all;
  },
  khoi(S, gap, W = 700, Hmax = 270) {
    const all = [], set = S.fonts.bo || [S.fonts.to, S.fonts.to2 || S.fonts.to], cs = S.mau.them || ['c1', 'c2']; let y = 0, k = 0;
    S.rows.forEach((r, i) => {
      if (laNoi(r) && chu(r).length <= 9) { const t = hoa(S, r, S.fonts.phu || S.fonts.to), it = T(t, S.fonts.phu || S.fonts.to, { s: 105, c: 'c2', vai: 'noi' }); it.x = (W - it.w) / 2; it.y = 0; pack(all, [it], gap, [it.x]); const w = (W - it.w) / 2 - 24, Y = it.y - it.cap * .4; all.push(it); if (w > 30) all.push(gach(0, Y, w, 7, 'c2'), gach(W - w, Y, w, 7, 'c2')); return; }
      const it = ep(S, r, set[k % set.length], W, 95, Hmax, S.fonts.nhom); it.c = cs[k++ % cs.length]; pack(all, [it], gap, [0]); all.push(it);
    });
    if (!S.trongCot) { const B = box(all); S.nho.forEach(n => rong(n, S.fonts.nho, all, { b: { ...B, y1: box(all).y1 } })); } return all;
  },
  'don-dong'(S, gap) { S.xoay ??= -8; const all = []; S.rows.forEach((r, i) => { const its = []; let x = 0; const gop = []; for (const k of r) { const l = gop.at(-1); if (l && l.v === k.v) l.k.push(k); else gop.push({ v: k.v, k: [k] }); } gop.forEach(k => { k.t = hoa(S, k.k, k.v === 'noi' ? S.fonts.phu || S.fonts.to : S.fonts.to, k.v); const it = k.v === 'noi' ? T(k.t, S.fonts.phu || S.fonts.to, { s: 112, c: 'c2', vai: 'noi' }) : T(k.t, S.fonts.to, { s: 205 }); it.x = x; it.y = k.v === 'noi' ? -22 : 0; x = it.x1 + 26; its.push(it); }); const W = all.length ? box(all).w : 0, w = box(its).w; pack(all, its, gap, i ? range(Math.min(-60, (W - w) * .5 - 60), Math.max(80, (W - w) * .5 + 110), 24) : [0], i ? (W - w) / 2 : 0); all.push(...its); }); { const B = box(all); uon(all, x => Math.sin((x - B.x0) / B.w * Math.PI * 2) * B.w * (S.cong ?? .028)); } duoi(all, all.at(-1), ['gach-luon', 'gach-chan']); S.nho.forEach(n => S.kep = [null, n]); return all; },
  cot(S, gap) {
    const nC = S.cot || Math.max(2, Math.min(4, Math.round(S.rows.length / 5))), per = Math.ceil(S.rows.length / nC), cols = []; const F = S.fonts.bo;
    for (let c = 0; c < nC; c++) { const rows = S.rows.slice(c * per, (c + 1) * per); if (rows.length) cols.push(BO.khoi({ ...S, rows, nho: [], trongCot: 1, fonts: { ...S.fonts, bo: F.map((_, i) => F[(i + c * 3) % F.length]) }, mau: { ...S.mau, them: S.mau.them.map((_, i) => S.mau.them[(i + c) % S.mau.them.length]) } }, 20, 300, 190)); }
    const Hm = Math.max(...cols.map(c => box(c).h)); const all = []; cols.forEach((c, i) => { const B = box(c), du = Hm - B.h; if (du > 45 && c.length > 1) { const cut = c[Math.floor(c.length / 2)], Y = cut.y0; if (du < 170) { c.filter(k => k.y0 >= Y).forEach(k => k.k === 't' ? k.y += du : 0); const p = soi(0, Y + du / 2 - 14, 300, S.mau.them[i % 5]); c.push(p); } else { const f = Hm / B.h; c.forEach(k => { k.y = (k.y - B.y0) * f + B.y0; k.sy *= f; }); } } const dy = -box(c).y0, dx = i * 356; c.forEach(k => { if (k.k === 't') { k.x += dx; k.y += dy; } else Object.assign(k, k.y1 - k.y0 < 10 ? gach(k.x0 + dx, k.y0 + dy, k.x1 - k.x0, k.y1 - k.y0, k.c) : soi(k.x0 + dx, k.y0 + 6 + dy, k.x1 - k.x0, k.c)); }); all.push(...c); });
    S.nho.forEach(n => rong(n, S.fonts.nho, all, { s: 30 })); return all;
  },
  trich(S, gap) {
    const all = []; S.rows.forEach((r, i) => { const h = hang(r, S, 190); pack(all, h, gap, i ? range(0, 120) : [0]); all.push(...h); }); const B = box(all), t = S.nho.join(' '), n = Math.max(2, Math.ceil(t.length / Math.max(26, B.w / 17))), L = ngat(t, n), s = 32, lh = s * 1.5, y = B.y1 + 56, X = B.x1; let w = 0;
    L.forEach((l, i) => { const it = T(l, S.fonts.nho, { s, vai: 'nho', c: 'c2' }); it.x = X - it.w; it.y = y + s + i * lh; w = Math.max(w, it.w); all.push(it); }); const H = L.length * lh; all.push(gach(X + 26, y - 20, 4, H + 74, 'c3'), gach(X - w * .72, y + H + 26, w * .72 + 60, 4, 'c3')); return all;
  },
};

// ---------- effect ----------
const mauCua = (S, c) => c === 'bongChu' ? ['#1b1a17', '#fffaf0', S.mau.nen[1]].sort((a, b) => tp(b, S.mau.c1) - tp(a, S.mau.c1))[0] : c === 'nen' ? ['#fffaf0', '#1b1a17', S.mau.nen[1]].sort((a, b) => tp(b, S.mau.c3) - tp(a, S.mau.c3))[0] : S.mau[c] || c; // 'nen' = chữ nằm trên mảng c3
function ve(S, its, g, o = {}) {
  for (const it of its) {
    const a = { fill: o.fill || mauCua(S, it.c), 'data-i': it.i, 'data-k': it.vai, opacity: it.mo }; if (o.st) Object.assign(a, { stroke: o.st, 'stroke-width': o.sw / (it.k === 't' ? (it.sx + it.sy) / 2 : 1), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    if (it.k === 't' && it.d0) { const e = el('path', { ...a, d: it.d0, transform: `matrix(${it.mx().map(v => +v.toFixed(3)).join(' ')})`, 'data-chu': it.t, 'data-font': it.F.f }, g); if (o.chinh) { e.dataset.level = it.vai === 'nho' ? 3 : it.vai === 'noi' ? 2 : 1; if (it.vai === 'de' || (S.coDe && it.vai !== 'nho') || it.lien) e.dataset.overlap = ''; } }
    else if (it.k === 't') { const e = el('text', { ...a, transform: `matrix(${it.mx().map(v => +v.toFixed(3)).join(' ')})`, 'font-family': it.F.f, 'font-weight': it.F.w, 'font-size': it.s, 'letter-spacing': it.ls, 'word-spacing': ws(it.F, it.s, it.ls) }, g); e.textContent = it.t; if (o.chinh) { e.dataset.level = it.vai === 'nho' ? 3 : it.vai === 'noi' ? 2 : 1; if (it.vai === 'de' || (S.coDe && it.vai !== 'nho') || it.lien) e.dataset.overlap = ''; } }
    else { const e = el('path', { ...a, d: it.d }, g); if (it.du) e._du = it.du; }
  }
}
const FX = {
  tron: (S, a, g) => ve(S, a, g, { chinh: 1 }),
  'vien-kep': (S, a, g, n) => { const v = [S.mau.c3, S.mau.nen[1], '#1b1a17'].find(x => tp(x, S.mau.c1) >= 4.5 && tp(x, S.mau.c2) >= 2) || '#1b1a17'; [[v, 78], [S.mau.c1, 60], [v, 26]].forEach(([c, w]) => ve(S, a, g, { fill: c, st: c, sw: w })); ve(S, a, g, { chinh: 1 }); },
  dun: (S, a, g, n) => { const k = Math.min(34, n * .85); for (let i = Math.round(k); i > 0; i -= 2) ve(S, a, el('g', { transform: `translate(${i} ${i})` }, g), { fill: S.mau.c3, st: S.mau.c3, sw: 8 }); ve(S, a, g, { fill: S.mau.c3, st: S.mau.c3, sw: 8 }); ve(S, a, g, { chinh: 1 }); },
  'gach-bong': (S, a, g, n) => { const id = 'h' + uid++, p = el('pattern', { id, width: 7, height: 7, patternUnits: 'userSpaceOnUse' }, defs); el('rect', { width: 7, height: 3, fill: S.mau.c1 }, p); const k = Math.max(9, Math.min(16, n * .45)), ck = 'k' + uid++, m = el('mask', { id: ck, maskUnits: 'userSpaceOnUse', x: -OFF, y: -OFF, width: 4400, height: 4400 }, defs); el('rect', { x: -OFF, y: -OFF, width: 4400, height: 4400, fill: '#fff' }, m); ve(S, a, m, { fill: '#000', st: '#000', sw: 7 }); ve(S, a, el('g', { transform: `translate(${k} ${k})` }, el('g', { mask: `url(#${ck})` }, g)), { fill: `url(#${id})` }); ve(S, a, g, { chinh: 1 }); },
  mon: (S, a, g, n) => { const id = grain(.6, .05, 3.1, 1.9); ve(S, a, el('g', { filter: `url(#${id})` }, g), { chinh: 1 }); },
  phan: (S, a, g, n) => { const id = grain(.9, .22, 4.2, 1.5, '.35 .9'); ve(S, a, el('g', { filter: `url(#${id})` }, g), { chinh: 1 }); },
  'nhu-vang': (S, a, g, n) => { const B = box(a), id = 'v' + uid++, l = el('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: B.x0, y1: B.y0, x2: B.x1, y2: B.y0 + B.w * .55 }, defs); [[0, '#c98d3a'], [.18, '#fbe6a6'], [.34, '#d9a24a'], [.52, '#fff4cf'], [.68, '#c88a35'], [.84, '#f8dc92'], [1, '#b97a2b']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, l)); ve(S, a, el('g', { transform: 'translate(3 5)', opacity: .45 }, g), { fill: '#2a0505' }); for (const it of a) if (it.k === 't') { const inv = el('linearGradient', { id: id + it.i, href: '#' + id, gradientTransform: `matrix(${1 / it.sx} 0 0 ${1 / it.sy} ${-it.mx()[4] / it.sx} ${-it.mx()[5] / it.sy})`, gradientUnits: 'userSpaceOnUse' }, defs); } a.forEach(it => ve(S, [it], g, { chinh: 1, fill: it.c === 'c3' || it.c === 'nen' ? undefined : it.k === 't' ? `url(#${id + it.i})` : `url(#${id})` })); },
  sang: (S, a, g, n) => { const qc = lum(S.mau.c3) > lum(S.mau.c2) * .4 && lum(S.mau.c3) > .15 ? S.mau.c3 : S.mau.c2; [[46, .5], [16, .55], [5, .5]].forEach(([b, o]) => { const id = 'b' + uid++, f = el('filter', { id, x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs); el('feGaussianBlur', { stdDeviation: b }, f); ve(S, a, el('g', { filter: `url(#${id})`, opacity: o }, g), { fill: qc, st: qc, sw: 5 }); }); ve(S, a, g, { chinh: 1 }); },
  // Mờ dần ở chân chữ, không xoá hẳn: xoá 20% chiều cao là máy chỉ còn đọc đúng 1/3 (T5)
  suong: (S, a, g, n) => { for (const it of a) { const id = 's' + uid++, x = (it.x0 ?? it.x) - 60, w = it.x1 - x + 60, chuKy = it.k === 't', yb = chuKy ? it.y - it.cap * KH.nguong.tan : it.y0, f = el('filter', { id: id + 'f', x: 0, y: 0, width: 1, height: 1 }, defs); el('feTurbulence', { type: 'fractalNoise', baseFrequency: '.006 .016', numOctaves: 4, seed: 5 + it.i }, f); el('feColorMatrix', { values: '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 5 0 0 0 -2.35' }, f); const l = el('linearGradient', { id: id + 'l', x2: 0, y2: 1 }, defs); el('stop', { offset: 0, 'stop-color': '#fff' }, l); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': chuKy ? KH.nguong.mo : .3 }, l); const m = el('mask', { id, maskUnits: 'userSpaceOnUse', x, y: it.y0 - 60, width: w, height: it.y1 - it.y0 + 120 }, defs); el('rect', { x, y: it.y0 - 60, width: w, height: yb - it.y0 + 61, fill: '#fff' }, m); el('rect', { x, y: yb, width: w, height: it.y1 - yb + 60, fill: `url(#${id}l)` }, m); el('rect', { x, y: yb, width: w, height: it.y1 - yb + 60, filter: `url(#${id}f)` }, m); ve(S, [it], el('g', { mask: `url(#${id})` }, g), { chinh: 1 }); } },
  // Gợn tăng dần xuống chân, biên độ tối đa theo KHO.nguong.song (T4)
  song: (S, a, g, n) => { for (const it of a) bang(S, it, g, 6, y => { const u = Math.max(0, Math.min(1, (y - (it.y - it.cap * .6)) / (it.cap * .6))); return Math.sin(y / 13) * n * KH.nguong.song * u; }); },
  // Cắt hai nhát qua chỗ toàn nét đứng (hàng ít mực nhất), né nét ngang và dấu; lệch theo KHO.nguong.cat (T3)
  cat: (S, a, g, n) => { for (const it of a) { if (it.k !== 't') { ve(S, [it], g); continue; } const m = mask([it]), run = y => { const r = Math.round((y + OFF) / Q); let c = 0; for (let x = 0; x < N; x++) c += m[r * N + x]; return c; }, tim = (p, q) => { let b = [1e9]; for (let f = p; f <= q; f += .02) { const c = run(it.y - it.cap * f); if (c < b[0]) b = [c, it.y - it.cap * f]; } return b[1]; }, y1 = tim(.58, .78), y2 = tim(.2, .42), k = n * KH.nguong.cat * (it.i % 2 ? -1 : 1); bang(S, it, g, 0, 0, [[it.y0 - 20, y1, 0], [y1, y2, k], [y2, it.y1 + 20, 0]]); } },
};
function grain(f1, f2, gain, bias, big) { const id = 'g' + uid++, f = el('filter', { id, x: '-2%', y: '-2%', width: '104%', height: '104%' }, defs); el('feTurbulence', { type: 'fractalNoise', baseFrequency: big || f1, numOctaves: 2, seed: 4, result: 'a' }, f); el('feTurbulence', { type: 'fractalNoise', baseFrequency: f2, numOctaves: 3, seed: 9, result: 'b' }, f); el('feComposite', { in: 'a', in2: 'b', operator: 'arithmetic', k2: .5, k3: .5, result: 'c' }, f); el('feColorMatrix', { in: 'c', values: `0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${-gain * 4} ${gain * 2 + bias}` }, f); el('feComposite', { in: 'SourceGraphic', operator: 'in' }, f); return id; }
function bang(S, it, g, step, fn, cuts) { const L = cuts || []; if (!cuts) for (let y = it.y0 - 5; y < it.y1 + 5; y += step) L.push([y, y + step, fn(y)]); for (const [y0, y1, dx] of L) { const id = 'c' + uid++, c = el('clipPath', { id }, defs); el('rect', { x: (it.x0 ?? it.x) - 300, y: y0, width: it.x1 - (it.x0 ?? it.x) + 600, height: y1 - y0 + .6 }, c); ve(S, [it], el('g', { transform: `translate(${dx.toFixed(1)} 0)` }, el('g', { 'clip-path': `url(#${id})` }, g)), { }); } }

// ---------- nền ----------
function nen(S) {
  const [k, c, c2] = S.mau.nen, W = S.w, H = S.h, R = (a, p) => el('rect', { width: W, height: H, ...a }, p); R({ fill: c });
  if (S.anh) { const im = el('image', { href: S.anh, width: W, height: H, preserveAspectRatio: 'xMidYMid slice' }); R({ fill: '#000', opacity: S.toi ?? .35 }); return; }
  if (k === 'quang') { const g = el('radialGradient', { id: 'q', cx: .68, cy: .24, r: .75 }, defs); el('stop', { offset: 0, 'stop-color': c2 }, g); el('stop', { offset: 1, 'stop-color': c2, 'stop-opacity': 0 }, g); R({ fill: 'url(#q)' }); }
  if (k === 'tia') for (let i = 0; i < 24; i += 2) { const a = i * Math.PI / 12, b = a + Math.PI / 12, r = W + H; el('path', { d: `M${W / 2} ${H / 2}L${W / 2 + Math.cos(a) * r} ${H / 2 + Math.sin(a) * r}L${W / 2 + Math.cos(b) * r} ${H / 2 + Math.sin(b) * r}Z`, fill: c2 }); }
  if (k === 'vay') { const p = el('pattern', { id: 'v', width: 64, height: 32, patternUnits: 'userSpaceOnUse' }, defs), g = el('g', { fill: c, stroke: c2, 'stroke-width': 1.6 }, p); for (const [x, y] of [[0, 0], [64, 0], [32, 16], [0, 32], [64, 32], [32, 48]]) for (const r of [31, 22, 13, 5]) el('circle', { cx: x, cy: y + 16, r }, g); R({ fill: 'url(#v)' }); const g2 = el('radialGradient', { id: 'q', r: .8 }, defs); el('stop', { offset: .1, 'stop-color': c, 'stop-opacity': .75 }, g2); el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, g2); R({ fill: 'url(#q)' }); }
  if (k === 'giay') { if (c2 !== c) { R({ fill: c2 }); el('rect', { x: W * .024, y: W * .024, width: W * .952, height: H - W * .048, fill: c }); } const f = el('filter', { id: 'pp', x: 0, y: 0, width: 1, height: 1 }, defs); el('feTurbulence', { type: 'fractalNoise', baseFrequency: .013, numOctaves: 5, seed: 8 }, f); const l = el('feDiffuseLighting', { 'lighting-color': '#fff', surfaceScale: 3 }, f); el('feDistantLight', { azimuth: 50, elevation: 62 }, l); S.sau = () => R({ 'data-nen': '', filter: 'url(#pp)', style: 'mix-blend-mode:multiply', opacity: .7 }); }
  const f = el('filter', { id: 'gr', x: 0, y: 0, width: 1, height: 1 }, defs); el('feTurbulence', { type: 'fractalNoise', baseFrequency: .8, numOctaves: 2 }, f); el('feColorMatrix', { values: '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .16 -.04' }, f); R({ filter: 'url(#gr)', opacity: .5 });
}

// Tương phản sáng tối giữa chữ và nền
const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, tp = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
function chinhMau(S) {
  if (S.anh || S.effect === 'vien-kep' || S.effect === 'dun') return; const nenC = S.mau.nen[1], M = S.mau = { ...S.mau };
  for (const c of ['c1', 'c2']) if (tp(M[c], nenC) < 3) { const cu = M[c], moi = [M.c3, '#1b1a17', '#fffaf0'].filter(x => x !== M[c === 'c1' ? 'c2' : 'c1']).find(x => tp(x, nenC) >= 3); if (moi) { M[c] = moi; NOTE.push(`colour ${cu} disappears into the background, using ${moi}`); } }
}
// Dàn một cụm vào ô (x,y,w,h)
function cum(S, X, Y, Wc, Hc) {
  const E = KH.effect[S.effect], pad = { 'vien-kep': 14, dun: 16, 'gach-bong': 12 }[S.effect] || 0, gap = (S.gap || { 'don-dong': 9, kep: 12, 'bang-hieu': 24, khoi: 22, trien: 18, cot: 20 }[S.layout] || 16) + pad;
  PAD = { dun: 30, 'vien-kep': 34, 'gach-bong': 12 }[S.effect] || 0; chinhMau(S); S.coDe = S.layout === 'de'; if (['bay', 'trien'].includes(S.layout) && S.rows.length === 1) { const r = S.rows[0].flatMap(k => k.t.split(' ').map(t => ({ ...k, t }))); if (r.length > 1) S.rows = r.map(k => [k]); } const TG = S.trang || []; S.nho = [...S.nho]; const thoai = TG.includes('bong') && S.nho.length ? S.nho.pop() : null; const all = BO[S.layout](S, gap); for (const v of TG) if (v.startsWith('vat:')) datVat(all, v.slice(4), S.vat || {}); if (thoai) bong(all, thoai, S.fonts.tay || S.fonts.nho); if (TG.includes('tia')) tia(all); S.mau.bong = S.mau.c1; const chinh = all.filter(i => i.vai !== 'nho' && !i.vat && i.c !== 'bong' && !(i.vai === 'trang' && i.c === 'c3')), phu = all.filter(i => !chinh.includes(i)), t = chinh.filter(i => i.k === 't' && i.vai === 'to');
  const nets = t.map(i => net(i).tb * Math.min(i.sx, i.sy)), n = nets.sort((a, b) => a - b)[nets.length >> 1] || 20, rad = (S.xoay || 0) * Math.PI / 180;
  // khung thật sau khi xoay
  const pts = all.flatMap(i => { const x0 = i.x0 ?? i.x; return [[x0, i.y0], [i.x1, i.y0], [x0, i.y1], [i.x1, i.y1]]; }).map(([x, y]) => [x * Math.cos(rad) - y * Math.sin(rad), x * Math.sin(rad) + y * Math.cos(rad)]);
  const e = pad * (S.effect === 'vien-kep' ? 2.8 : 1.2), b = { x0: Math.min(...pts.map(p => p[0])) - e, x1: Math.max(...pts.map(p => p[0])) + e, y0: Math.min(...pts.map(p => p[1])) - e, y1: Math.max(...pts.map(p => p[1])) + e };
  const kepH = S.kep ? (S.kep[0] ? 95 : 0) + (S.kep[1] ? 95 : 0) : 0, k = Math.min(Wc / (b.x1 - b.x0), Hc / (b.y1 - b.y0 + kepH), S.kMax || 1.9), gx = X + Wc / 2 - (b.x0 + b.x1) / 2 * k, gy = Y + Hc / 2 - (b.y0 + b.y1) / 2 * k + ((S.kep?.[0] ? 95 : 0) - (S.kep?.[1] ? 95 : 0)) / 2 * k;
  const G = el('g', { transform: `translate(${gx} ${gy}) scale(${k}) rotate(${S.xoay || 0})` });
  if (S.coDe) { // khoét khối dưới nét chữ viết để đọc rõ cả hai lớp
    const sc = chinh.find(i => i.vai === 'de'), base = chinh.filter(i => i !== sc), id = 'd' + uid++, m = el('mask', { id, maskUnits: 'userSpaceOnUse', x: -OFF, y: -OFF, width: 4400, height: 4400 }, defs); el('rect', { x: -OFF, y: -OFF, width: 4400, height: 4400, fill: '#fff' }, m); ve(S, [sc], m, { fill: '#000', st: '#000', sw: KH.nguong.khe });
    FX[S.effect](S, base, el('g', { mask: `url(#${id})` }, G), n); FX[S.effect === 'nhu-vang' ? 'tron' : S.effect === 'sang' ? 'sang' : 'tron'](S, [sc], G, n);
  } else FX[S.effect](S, chinh, G, n);
  // chữ nhỏ không nhận effect: phải đọc được
  ve(S, phu.filter(i => i.k === 'p' && !i.vat), G); phu.filter(i => i.vat).forEach(i => i.vat(G)); ve(S, phu.filter(i => i.k === 't'), G, { chinh: 1 });
  if (S.kep) { const ww = b.x1 - b.x0; S.kep.forEach((x, j) => { if (!x) return; const it = T(x.toUpperCase(), S.fonts.nho, { s: 40, ls: 5, vai: 'nho', c: 'c2' }); const kk = Math.min(1, ww * .96 / it.w); const q = T(x.toUpperCase(), S.fonts.nho, { s: 40 * kk, ls: 5 * kk, vai: 'nho', c: 'c2' }); q.x = (b.x0 + b.x1) / 2 - q.w / 2; q.y = j === 0 ? b.y0 - 50 : b.y1 + 50 + q.cap + (j - 1) * 60; ve(S, [q], el('g', { transform: `translate(${gx} ${gy}) scale(${k})` }), { chinh: 1 }); all.push(q); }); }
  // cảnh báo: effect so với nét thật, chữ nhỏ so với khổ
  const px = n * k * 1080 / Math.min(S.w, S.h) * (S.o ? 2 : 1); if (px < E.net) WARN.push(`effect "${S.effect}" needs strokes of at least ${E.net}px, these are ${px.toFixed(0)}px: use a heavier font or a lighter effect (${S.ten || S.layout})`);
  if (!S.o) for (const i of all) if (i.vai === 'nho' && i.s * k < 22) WARN.push(`small text is only ${(i.s * k).toFixed(0)}px: "${i.t}"`);
  S.net = px; return all;
}
window.fit = () => {
  const S = window.SPEC; svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', S.w); svg.setAttribute('height', S.h); svg.setAttribute('viewBox', `0 0 ${S.w} ${S.h}`); svg.style.display = 'block'; document.body.append(svg); defs = el('defs'); nen(S); for (const e of svg.children) if (e !== defs) e.dataset.nen = '';
  if (S.bo) { const c = S.cotBo || Math.ceil(Math.sqrt(S.bo.length)), r = Math.ceil(S.bo.length / c), m = S.w * .045, w = (S.w - 2 * m) / c, h = (S.h - 2 * m) / r; S.bo.forEach((s, i) => cum({ ...s, w: S.w, h: S.h, mau: S.mau, o: 1 }, m + (i % c) * w + w * .09, m + (i / c | 0) * h + h * .12, w * .82, h * .76)); }
  else { const m = S.le || .1; cum(S, S.w * m, S.h * m, S.w * (1 - 2 * m), S.h * (1 - 2 * m)); }
  S.sau?.(); window.__S = S;
  chuyen(S);
};
// Mỗi giọng một kiểu vào. v: kiểu, L: giây mỗi phần tử, so: tổng giây so le
const NHIP = { nho: { v: 'tan', L: 1.1, so: 2.2 }, yeu: { v: 'no', L: .8, so: 1.7 }, vui: { v: 'nay', L: .5, so: 1.3 }, tet: { v: 'dau', L: .32, so: 1.4 }, 'hoai-co': { v: 'may', L: .5, so: 1.8 }, manh: { v: 'dap', L: .2, so: .9 }, tho: { v: 'troi', L: 1, so: 2 } };
function chuyen(S) {
  const E = [...svg.querySelectorAll('[data-i]')], ids = [...new Set(E.map(e => +e.dataset.i))].sort((a, b) => a - b), kd = i => E.find(e => +e.dataset.i === i).dataset.k, seq = [...ids.filter(i => !['duoi', 'nho', 'trang'].includes(kd(i))), ...ids.filter(i => kd(i) === 'duoi'), ...ids.filter(i => ['trang', 'nho'].includes(kd(i)))], NH = NHIP[S.y || S.bo?.[0]?.y] || NHIP.yeu, d = Math.min(.45, NH.so / seq.length);
  const tu = E.filter(e => e.dataset.level).reduce((s, e) => { s[e.dataset.i] = (e.dataset.chu || e.textContent).trim().split(/\s+/).length; return s; }, {}), soTu = Object.values(tu).reduce((a, b) => a + b, 0), vao = .15 + seq.length * d + Math.max(NH.L, .85); window.DURATION = S.giay || +(vao + .8 + .25 * soTu).toFixed(1); // giữ để đọc: 0,8 s + 0,25 s mỗi từ
  const out = x => 1 - Math.pow(1 - x, 3), back = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }, script = /Lobster|Pacifico|Pattaya|Style|Alex|Great|Water|Comforter|Birthstone|Sansita|Grechen/; let cid = 0;
  const A = E.map(e => { const o = seq.indexOf(+e.dataset.i) * d + .15, chu = e.dataset.chu || e.tagName === 'text', viet = chu && script.test(e.dataset.font || e.getAttribute('font-family')), b = e.getBBox(), tf = e.getAttribute('transform') || ''; let r; if (viet && window.VIDEO) { const id = 'w' + cid++, c = el('clipPath', { id }, defs); r = el('rect', { x: b.x - 60, y: b.y - 200, height: b.height + 400, width: 0 }, c); e.setAttribute('clip-path', `url(#${id})`); } return { e, o, viet, b, r, tf, le: seq.indexOf(+e.dataset.i) % 2 ? 1 : -1, op: +(e.getAttribute('opacity') || 1) }; });
  const KIEU = { tan: (u, a) => [`translate(0 ${16 * (1 - out(u))})`, u * u * (3 - 2 * u)], no: (u, a, cx, cy) => [`translate(${cx} ${cy}) scale(${.9 + .1 * out(u)}) translate(${-cx} ${-cy})`, Math.min(1, u * 2)], nay: (u, a, cx, cy) => [`translate(${cx} ${cy}) rotate(${a.le * 9 * (1 - back(u))}) scale(${.55 + .45 * back(u)}) translate(${-cx} ${-cy})`, Math.min(1, u * 5)], dau: (u, a, cx, cy) => [`translate(${cx} ${cy}) scale(${1.28 - .28 * out(u)}) translate(${-cx} ${-cy})`, Math.min(1, u * 3)], may: (u, a) => { const k = Math.floor(u * 4) / 4; return [`translate(${k < 1 ? a.le * 3 * (1 - k) : 0} ${k < 1 ? 2 * (1 - k) : 0})`, u >= 1 ? 1 : k * .9]; }, dap: (u, a, cx, cy) => [`translate(${cx} ${cy}) scale(${1.7 - .7 * out(u)}) translate(${-cx} ${-cy})`, Math.min(1, u * 4)], troi: (u, a) => [`translate(${a.le * 46 * (1 - out(u))} ${Math.sin(u * Math.PI) * -7})`, out(u)] };
  // chia lớp để ghép vào video khác: cùng một từ thì các lượt vẽ liền nhau cùng màu gộp làm một; lượt dưới của mọi từ nằm dưới lượt trên
  window.LOP = () => { const dem = {}, L = []; for (const a of A) { if (a.e.closest('defs')) continue; const i = +a.e.dataset.i, mau = a.e.getAttribute('fill') || 'vat', q = dem[i] ||= { luot: -1, mau: null }; if (mau !== q.mau) { q.luot++; q.mau = mau; q.lop = { z: 0, i, luot: q.luot, vai: a.e.dataset.k, chu: null, viet: !!(a.viet || a.e._du), luc: +a.o.toFixed(2), L: a.viet || a.e._du ? Math.max(.7, NH.L) : NH.L, kieu: ['nho', 'trang'].includes(a.e.dataset.k) ? 'mo' : NH.v, le: a.le, e: [] }; L.push(q.lop); } q.lop.e.push(a.e); q.lop.chu ||= a.e.dataset.chu || (a.e.tagName === 'text' ? a.e.textContent : null); }
    const vt = new Map([...svg.querySelectorAll('[data-i]')].map((e, n) => [e, n])); L.sort((a, b) => vt.get(a.e[0]) - vt.get(b.e[0])); return L.map(({ e, z, luot, ...k }, n) => { e.forEach(x => x.dataset.lop = n); return k; }); };
  window.seek = t => { for (const a of A) { const L = a.viet || a.e._du ? Math.max(.7, NH.L) : NH.L, u = Math.max(0, Math.min(1, (t - a.o) / L)); if (a.e._du) { a.e.setAttribute('d', a.e._du(Math.max(.001, out(u)))); a.e.style.opacity = u > 0 ? a.op : 0; } else if (a.viet && a.r) { a.r.setAttribute('width', (a.b.width + 140) * out(u)); a.e.style.opacity = u > 0 ? a.op : 0; } else if (['nho', 'trang'].includes(a.e.dataset.k)) a.e.style.opacity = a.op * out(u); else { const [tr, op] = KIEU[NH.v](u, a, a.b.x + a.b.width / 2, a.b.y + a.b.height / 2); a.e.setAttribute('transform', a.tf + ' ' + tr); a.e.style.opacity = u > 0 ? a.op * op : 0; } } };
}

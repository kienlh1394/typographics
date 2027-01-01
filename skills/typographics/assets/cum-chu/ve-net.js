// Làm việc trên đường viền chữ thật (opentype.js): kéo cao, uốn dòng, vật thật, bóng thoại, tia.
// Dùng hàm của dan.js (ctx, setFont, fam, T, mask, integral, sum, box, vung, swash, P...), gọi sau khi mọi file đã nạp.
const VF = {}, fontV = F => VF[F.id] ||= (window.TTF?.[F.id.includes(':') ? F.id : F.id + ':400'] || []).map(b => opentype.parse(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer));
const so = v => +v.toFixed(2);

// ---------- đường viền ----------
// Lệnh vẽ của ký tự c, đặt đúng chỗ ký tự thứ i trong khối chữ (toạ độ cục bộ: gốc ở đầu baseline)
function netChu(it, i, c) {
  const ch = [...it.t], f = fontV(it.F).find(f => f.charToGlyphIndex(c) > 0); if (!f) return null;
  setFont(it.F, it.s, it.ls); const off = ctx.measureText(ch.slice(0, i + 1).join('')).width - ctx.measureText(ch[i]).width;
  return f.charToGlyph(c).getPath(off, 0, it.s).commands;
}
// Dựng path của một ký tự sau khi qua hàm biến điểm it.fn; b = khung mực thật
function veO(it, i, c, b) {
  const cm = netChu(it, i, c); if (!cm) return null; const fn = it.fn || ((x, y) => [x, y]), g = (x, y) => fn(x, y, { c, i }), chia = it.s * .1; let d = '', px = 0, py = 0, sx = 0, sy = 0;
  const cham = (x, y) => { if (!b) return; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); };
  const thang = (x, y) => { const n = it.fn ? Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / chia)) : 1; for (let k = 1; k <= n; k++) { const p = g(px + (x - px) * k / n, py + (y - py) * k / n); d += `L${so(p[0])} ${so(p[1])}`; cham(...p); } };
  for (const k of cm) {
    if (k.type === 'M') { const p = g(k.x, k.y); d += `M${so(p[0])} ${so(p[1])}`; cham(...p); sx = k.x; sy = k.y; }
    else if (k.type === 'L') thang(k.x, k.y);
    else if (k.type === 'Z') { if (px !== sx || py !== sy) thang(sx, sy); d += 'Z'; px = sx; py = sy; continue; }
    else { const q = k.type === 'Q', P = [[px, py], [k.x1, k.y1], ...(q ? [] : [[k.x2, k.y2]]), [k.x, k.y]].map(p => g(...p)); d += (q ? 'Q' : 'C') + P.slice(1).map(p => so(p[0]) + ' ' + so(p[1])).join(' '); for (const t of [.25, .5, .75, 1]) { const u = 1 - t, B = q ? [u * u, 2 * u * t, t * t] : [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]; cham(P.reduce((a, p, j) => a + p[0] * B[j], 0), P.reduce((a, p, j) => a + p[1] * B[j], 0)); } }
    px = k.x; py = k.y;
  }
  return d;
}
// Gắn hàm biến điểm vào khối chữ; trả false nếu không lấy được đường viền (khi đó giữ chữ gốc)
function bien(it, fn) {
  if (it.k !== 't' || (it.d0 && !it.fn)) return false; const cu = it.fn, F = it.fn; it.fn = cu ? (x, y, o) => fn(...cu(x, y, o), o) : fn;
  const b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }, D = []; for (const [i, c] of [...it.t].entries()) { if (c === ' ') continue; const d = veO(it, i, c, b); if (d == null) { it.fn = F; return false; } D.push(d); }
  it.d0 = D.join(''); it.ky = (i, c) => veO(it, i, c); Object.assign(it.m, { l: -b.x0, r: b.x1, a: -b.y0, d: b.y1 }); return true;
}
// Kéo chữ HOA cao lên k lần mà nét ngang giữ nguyên độ dày: chỉ giãn hai khúc giữa các nét ngang, dấu được dời nguyên vẹn
const CHEO = /[AVXYKMNWZ]/;
function cao(it, k) {
  const C = it.cap / it.sy, E = (k - 1) * C, z = u => u < .24 ? 0 : u < .4 ? (u - .24) / .32 : u < .6 ? .5 : u < .76 ? .5 + (u - .6) / .32 : 1;
  const ok = bien(it, (x, y, { c }) => { const u = -y / C; if (u <= 0) return [x, y]; if (u >= 1) return [x, y - E]; return [x, y - E * (CHEO.test(khongDau(c)) ? u : z(u))]; }); if (ok) it.cap *= k; return ok;
}
// Uốn cả cụm theo một đường cong chung f(x): các hàng vẫn ôm khít nhau vì cùng dời theo một luật; nét đứng vẫn đứng
function uon(all, f) {
  for (const it of all) {
    if (it.k === 't') { const [sx, , , sy, tx] = it.mx(); bien(it, (x, y) => [x, y + f(tx + x * sx) / sy]); }
    else { const doi = d => d.replace(/([ML])(-?[\d.]+) (-?[\d.]+)/g, (_, o, x, y) => `${o}${x} ${so(+y + f(+x))}`), du = it.du, dy = f((it.x0 + it.x1) / 2); it.d = doi(it.d); if (du) it.du = u => doi(du(u)); it.y0 += dy; it.y1 += dy; }
  }
}

// ---------- đuôi nối hàng ----------
// Các dáng ôm nhiều hàng. B = khung cả cụm, u = cỡ chữ, (x,y) = điểm mọc
const DUOI = {
  // từ chân chữ đầu một hàng, vòng ra trái, ôm các hàng dưới rồi cuộn vào dưới đáy
  'om-trai': (x, y, u, B) => `M${x + 6} ${y - 4}C${x - .5 * u} ${y - .02 * u} ${B.x0 - .62 * u} ${y + (B.y1 - y) * .2} ${B.x0 - .5 * u} ${y + (B.y1 - y) * .72}C${B.x0 - .42 * u} ${B.y1 + .3 * u} ${B.x0 + .15 * B.w} ${B.y1 + .42 * u} ${B.x0 + .36 * B.w} ${B.y1 + .2 * u}c${.1 * u} ${-.12 * u} ${.02 * u} ${-.26 * u} ${-.12 * u} ${-.19 * u}`,
  // từ chân chữ cuối, hất ra phải, vòng ngược lên ôm các hàng trên
  'om-phai': (x, y, u, B) => `M${x - 6} ${y - 2}C${x + .35 * u} ${y + .12 * u} ${B.x1 + .5 * u} ${y - .05 * u} ${B.x1 + .46 * u} ${y - (y - B.y0) * .45}C${B.x1 + .42 * u} ${y - (y - B.y0) * .8} ${B.x1 + .05 * u} ${y - (y - B.y0) * .78} ${B.x1 + .1 * u} ${y - (y - B.y0) * .58}c${.05 * u} ${.12 * u} ${.2 * u} ${.06 * u} ${.17 * u} ${-.05 * u}`,
  // từ đỉnh chữ có nét vươn (h l b k đ), quét qua đầu các chữ sau
  'vat-tren': (x, y, u, B) => `M${x - 4} ${y + 6}C${x + .1 * u} ${y - .42 * u} ${x + (B.x1 - x) * .45} ${y - .62 * u} ${B.x1 - .1 * u} ${y - .38 * u}c${.32 * u} ${.1 * u} ${.42 * u} ${.42 * u} ${.16 * u} ${.46 * u}c${-.16 * u} ${.02 * u} ${-.2 * u} ${-.16 * u} ${-.06 * u} ${-.2 * u}`,
  // đuôi bóng chày: từ chữ cuối vòng xuống, chạy ngược về trái dưới cả hàng, nhọn dần
  'gach-luon': (x, y, u, B) => `M${x - 6} ${y - 4}C${x + .3 * u} ${y - .06 * u} ${x + .42 * u} ${y + .3 * u} ${x + .02 * u} ${y + .4 * u}C${x - (x - B.x0) * .35} ${y + .52 * u} ${x - (x - B.x0) * .7} ${y + .3 * u} ${B.x0 + .02 * B.w} ${y + .56 * u}`,
};

// ---------- vật thật đè lên chữ ----------
// Mỗi vật: viền (đa giác, đơn vị 1) và hàm vẽ có mảng sáng tối
const tron = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));
const VAT = {
  la: { vien: [...Array.from({ length: 13 }, (_, i) => { const v = i / 12; return [Math.sin(v * Math.PI) ** .8 * .46 * (1 - .25 * v) + (i % 3 === 1 ? .025 : 0), v * 2 - 1]; }), ...Array.from({ length: 13 }, (_, i) => { const v = 1 - i / 12; return [-(Math.sin(v * Math.PI) ** .8) * .5 * (1 - .15 * v), v * 2 - 1]; })],
    ve(g, m) { const [a, b, c] = m || ['#e0a552', '#9c5f26', '#5d3414'], L = el('linearGradient', { id: 'la' + ++uid, x1: 0, y1: 0, x2: 1, y2: 1 }, defs); el('stop', { offset: 0, 'stop-color': a }, L); el('stop', { offset: 1, 'stop-color': b }, L); const V = 'M' + this.vien.map(p => p.join(' ')).join('L') + 'Z'; el('path', { d: V, fill: `url(#la${uid})` }, g); el('path', { d: 'M0 -1C.08 -.3 .05 .4 0 1C.55 .3 .5 -.6 0 -1Z', fill: c, opacity: .28 }, g); el('path', { d: 'M0 -.96C.07 -.3 .05 .4 0 1C-.02 1.12 -.06 1.22 -.14 1.32', fill: 'none', stroke: c, 'stroke-width': .045, 'stroke-linecap': 'round' }, g); let q = ''; for (let i = 0; i < 6; i++) { const y = -.66 + i * .25, w = .34 * Math.sin((y + 1) / 2 * Math.PI) ** .7; q += `M.04 ${y + .1}q${w * .5} ${-.05} ${w} ${-.2}M.04 ${y + .1}q${-w * .5} ${-.05} ${-w} ${-.2}`; } el('path', { d: q, fill: 'none', stroke: c, 'stroke-width': .018, opacity: .75 }, g); } },
  hoa: { vien: tron(40, a => { const r = .62 + .36 * Math.abs(Math.cos(a * 2.5)); return [Math.sin(a) * r, -Math.cos(a) * r]; }),
    ve(g, m) { const [a, b, c] = m || ['#ffd9d2', '#e8687a', '#ffe08a'], L = el('radialGradient', { id: 'ho' + ++uid, cx: .5, cy: 1, r: 1 }, defs); el('stop', { offset: 0, 'stop-color': b }, L); el('stop', { offset: .75, 'stop-color': a }, L); for (let i = 0; i < 5; i++) el('path', { d: 'M0 0C-.5 -.22 -.5 -.86 -.12 -.96Q0 -.86 .12 -.96C.5 -.86 .5 -.22 0 0Z', fill: `url(#ho${uid})`, stroke: b, 'stroke-width': .012, transform: `rotate(${i * 72})` }, g); for (let i = 0; i < 9; i++) { const t = i * 40 * Math.PI / 180, r = i % 2 ? .34 : .26; el('path', { d: `M0 0L${Math.sin(t) * r} ${-Math.cos(t) * r}`, stroke: c, 'stroke-width': .02 }, g); el('circle', { cx: Math.sin(t) * r, cy: -Math.cos(t) * r, r: .04, fill: c }, g); } el('circle', { r: .08, fill: b }, g); } },
  buom: { vien: tron(48, a => { const r = Math.exp(Math.cos(a)) - 2 * Math.cos(4 * a) + Math.sin((2 * a - Math.PI) / 24) ** 5; return [Math.sin(a) * r / 4, -Math.cos(a) * r / 4 - .1]; }), ve(g, m) { const [a] = m || ['#ffffff']; el('path', { d: 'M0 0C-.2 -.7 -.95 -1 -1 -.55C-1.02 -.2 -.5 .05 0 .08C.5 .05 1.02 -.2 1 -.55C.95 -1 .2 -.7 0 0ZM0 .08C-.45 .1 -.75 .35 -.6 .65C-.45 .9 -.1 .6 0 .2C.1 .6 .45 .9 .6 .65C.75 .35 .45 .1 0 .08Z', fill: a }, g); el('path', { d: 'M0 -.1V.4M0 -.1Q-.08 -.4 -.22 -.5M0 -.1Q.08 -.4 .22 -.5', fill: 'none', stroke: a, 'stroke-width': .05, 'stroke-linecap': 'round' }, g); } },
  trang: { vien: tron(40, a => [Math.sin(a), -Math.cos(a)]), ve(g, m) { const [a, b] = m || ['#fff3cf', '#e9bd68'], L = el('radialGradient', { id: 'tg' + ++uid, cx: .38, cy: .35, r: .8 }, defs); el('stop', { offset: .3, 'stop-color': a }, L); el('stop', { offset: 1, 'stop-color': b }, L); el('circle', { r: 1, fill: `url(#tg${uid})` }, g); for (const [x, y, r] of [[-.3, .2, .2], [.35, -.25, .14], [.2, .45, .12], [-.45, -.35, .1]]) el('circle', { cx: x, cy: y, r, fill: b, opacity: .35 }, g); } },
  tim: { vien: tron(40, a => [Math.sin(a) ** 3 * .95, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17]), ve(g, m) { const [a, b] = m || ['#ff6b6f', '#c9243f'], L = el('linearGradient', { id: 'tm' + ++uid, x2: 1, y2: 1 }, defs); el('stop', { offset: 0, 'stop-color': a }, L); el('stop', { offset: 1, 'stop-color': b }, L); el('path', { d: 'M' + this.vien.map(p => p.map(so).join(' ')).join('L') + 'Z', fill: `url(#tm${uid})`, 'stroke-linejoin': 'round' }, g); el('path', { d: 'M-.62 -.45Q-.5 -.68 -.28 -.66', fill: 'none', stroke: '#fff', 'stroke-width': .09, 'stroke-linecap': 'round', opacity: .7 }, g); } },
};
// Đặt vật ở chỗ đè lên phần dưới một chữ: không chạm dấu, không quá ngưỡng che, phần lớn vật nằm ở chỗ trống
function datVat(all, kieu, o = {}) {
  const V0 = VAT[kieu]; if (!V0) return; const chu = all.filter(i => i.k === 't' && i.vai === 'to'), V = vung(chu), khac = integral(mask(all.filter(i => !chu.includes(i)))), B = box(chu), cap = Math.max(...chu.map(i => i.cap)), co = V.G.length; let best = null;
  for (const s of (o.s ? [o.s] : [.36, .3, .24]).map(k => k * cap)) for (const xoay of kieu === 'la' ? [-38, -55, 30] : kieu === 'trang' || kieu === 'tim' ? [0, 10] : [0, 18, -14]) {
    const r = xoay * Math.PI / 180, vien = V0.vien.map(([x, y]) => [(x * Math.cos(r) - y * Math.sin(r)) * s, (x * Math.sin(r) + y * Math.cos(r)) * s]), w = { x0: Math.min(...vien.map(p => p[0])), x1: Math.max(...vien.map(p => p[0])), y0: Math.min(...vien.map(p => p[1])), y1: Math.max(...vien.map(p => p[1])) };
    const m = mask([{ k: 'p', d: 'M' + vien.map(p => p.map(so).join(' ')).join('L') + 'Z' }]), cell = []; for (let i = 0; i < m.length; i++) if (m[i]) cell.push(i); const goc = Math.round(OFF / Q);
    for (let y = B.y0 + (o.cao ? -s * .6 : B.h * .3); y < B.y1 + s * .5; y += 10) for (let x = B.x0 - s * .3; x < B.x1 + s * .5; x += 10) {
      if (sum(khac, x + w.x0 - 8, y + w.y0 - 8, w.x1 - w.x0 + 16, w.y1 - w.y0 + 16)) continue; const c = new Int32Array(co), off = Math.round(y / Q) * N + Math.round(x / Q); let dau = 0, tot = 0, tren = 0; for (const j of cell) { const k = V.id[j + off]; if (k >= 0) { c[k]++; tot++; if (V.loai[j + off] === 2) { dau = 1; break; } if (V.loai[j + off] === 1) tren++; } } if (dau || !tot) continue;
      let mx = 0, wc = ''; c.forEach((v, i) => { if (v / V.G[i].n > mx) { mx = v / V.G[i].n; wc = V.G[i].c; } }); if (mx > KH.nguong.che || mx < .05) continue; const p = tot / cell.length, cost = Math.abs(mx - KH.nguong.che * .7) * 2 + p * 2.2 + tren / tot * .8 + Math.abs(x - (B.x0 + B.w * (o.x ?? .72))) / B.w * 1.1 + Math.abs(y - (B.y0 + B.h * (o.y ?? .62))) / B.h * .7 - s / cap * 1.6; if (!best || cost < best.cost) best = { cost, x, y, s, xoay, mx, wc, vien, w };
    }
  }
  if (!best) { NOTE.push(`no place for "${kieu}" that keeps the text readable, dropped`); return; }
  const it = { k: 'p', d: 'M' + best.vien.map(([x, y]) => so(x + best.x) + ' ' + so(y + best.y)).join('L') + 'Z', x0: best.x + best.w.x0, x1: best.x + best.w.x1, y0: best.y + best.w.y0, y1: best.y + best.w.y1, c: 'c3', vai: 'trang', i: IDX++, vat: G => { const f = el('filter', { id: 'bv' + ++uid, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs); el('feDropShadow', { dx: 3, dy: 7, stdDeviation: 5, 'flood-color': '#000', 'flood-opacity': .45 }, f); const g = el('g', { filter: `url(#bv${uid})`, 'data-i': it.i, 'data-k': 'trang' }, G); V0.ve(el('g', { transform: `translate(${best.x} ${best.y}) rotate(${best.xoay}) scale(${best.s})` }, g), o.mau); } };
  all.push(it); NOTE.push(`${kieu} covers "${best.wc}" by ${(best.mx * 100).toFixed(0)}%, no diacritic touched`); return it;
}
// Bóng thoại chứa câu nhỏ, đặt sát cụm ở chỗ trống bên phải hoặc dưới
function bong(all, t, id) {
  const B = box(all), s = Math.max(30, Math.min(44, B.w / 15)), n = Math.min(4, Math.max(1, Math.round(t.length / 13))), L = ngat(t, n), its = L.map(l => T(l, id, { s, vai: 'nho', c: 'bongChu' })), w = Math.max(...its.map(i => i.w)) + s * 1.9, h = L.length * s * 1.28 + s * 1.15, S = integral(mask(all)); let best = null;
  for (let y = B.y0 + B.h * .2; y < B.y1 + 20; y += 12) for (let x = B.x0 + B.w * .35; x < B.x1 + 24; x += 12) { if (sum(S, x - 14, y - 14, w + 28, h + 28)) continue; const c = Math.max(0, x + w - B.x1) * 1.2 + Math.max(0, y + h - B.y1) * 1.2 + Math.abs(y + h / 2 - B.y0 - B.h * .7) * .2; if (!best || c < best.c) best = { c, x, y }; }
  best ||= { x: B.x1 - w, y: B.y1 + 34 }; const { x, y } = best, r = h * .46, X = x + w, Y = y + h, k = r * .5;
  all.push(P(`M${x + r} ${y}C${x + w * .4} ${y - 5} ${x + w * .7} ${y + 4} ${X - r} ${y}Q${X + 3} ${y} ${X} ${y + r}Q${X + 4} ${Y} ${X - r} ${Y}C${x + w * .6} ${Y + 5} ${x + w * .3} ${Y - 4} ${x + r} ${Y}Q${x - 3} ${Y} ${x} ${Y - r}Q${x - 2} ${y + k * 1.6} ${x + r * .42} ${y + r * .3}L${x - s * .2} ${y - s * .75}L${x + r} ${y}Z`, { x0: x, x1: X, y0: y - s * .75, y1: Y }, 'bong'));
  its.forEach((i, j) => { i.x = x + (w - i.w) / 2; i.y = y + s * 1.42 + j * s * 1.28; all.push(i); });
}
// Tia: vệt nhọn toả ra từ hai góc cụm
function tia(all, c = 'c2') {
  const B = box(all), cx = B.x0 + B.w / 2, cy = B.y0 + B.h / 2, S = integral(mask(all)), D = []; for (const [fx, fy, a0] of [[1, 0, -38], [0, 1, 142]]) for (const [da, l, w] of [[-20, 40, 11], [0, 88, 17], [22, 52, 12]]) { const a = (a0 + da) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a); let r = Math.hypot(B.w, B.h) * .3; for (; r < Math.hypot(B.w, B.h) * .62; r += 8) { const x = cx + ux * r, y = cy + uy * r * (B.h / B.w + 1) / 1.7; if (!sum(S, x - 20 + Math.min(0, ux * l), y - 20 + Math.min(0, uy * l), Math.abs(ux * l) + 40, Math.abs(uy * l) + 40)) break; } const x = cx + ux * r, y = cy + uy * r * (B.h / B.w + 1) / 1.7; D.push(P(`M${so(x)} ${so(y)}L${so(x + ux * l - uy * w)} ${so(y + uy * l + ux * w)}L${so(x + ux * l * .92 + uy * w * .5)} ${so(y + uy * l * .92 - ux * w * .5)}Z`, { x0: Math.min(x, x + ux * l), x1: Math.max(x, x + ux * l), y0: Math.min(y, y + uy * l), y1: Math.max(y, y + uy * l) }, c)); } all.push(...D);
}

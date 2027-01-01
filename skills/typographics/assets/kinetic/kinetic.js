// Kinetic typography engine. Idea: every beat is a complete layout, and motion is the path between two layouts.
// A phrase owns a list of poses {t, box:[x,y,w,h], rot, color}; text is fitted to the box by its real ink, accents included.
// Stage units are 1600x900. Everything is a pure function of t, so any frame can be rendered on its own.
(() => {
  const W = 1600, H = 900, BASE = 200, ctx = document.createElement('canvas').getContext('2d');
  const clamp = x => Math.max(0, Math.min(1, x)), out = x => 1 - Math.pow(1 - clamp(x), 4), inOut = x => (x = clamp(x), x * x * x * (x * (6 * x - 15) + 10));
  const spring = (x, k = 1) => x <= 0 ? 0 : x >= 1.6 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(7 * x * k); // small overshoot, settles by itself
  const mix = (a, b, u) => a + (b - a) * u, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mixC = (a, b, u) => a === b ? a : `rgb(${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], u)))})`;
  const split = s => [...new Intl.Segmenter('vi', { granularity: 'grapheme' }).segment(s.normalize('NFC'))].map(x => x.segment); // a mark never leaves its letter
  const div = (p, css) => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;' + css; p.append(e); return e; };
  const warn = window.WARN = [];
  let FAM = {};
  const fontOf = f => { const [n, w = '400'] = f.split(':'); return `${w} ${BASE}px "${FAM[n] || n}"`; };

  function measure(text, font) { ctx.font = fontOf(font); const m = ctx.measureText(text), g = split(text); let s = ''; const x = g.map(c => { s += c; return ctx.measureText(s).width - ctx.measureText(c).width; }); return { g, x, w: g.map(c => ctx.measureText(c).width), l: -m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; }
  // letters are placed by hand: origin of the block is the centre of its ink
  function letters(parent, M, font, color) {
    const cx = (M.l + M.r) / 2, cy = (M.d - M.a) / 2;
    return M.g.map((c, i) => { const e = div(parent, `font:${fontOf(font)};line-height:0;white-space:pre;color:${color};transform-origin:${M.w[i] / 2}px 0`); e.textContent = c; const o = ctx; o.font = fontOf(font); const fm = o.measureText('x'), base = (fm.fontBoundingBoxAscent - fm.fontBoundingBoxDescent) / 2; return { e, x: M.x[i] - cx, y: -cy - base, base, w: M.w[i], blank: !c.trim() }; });
  }
  const put = (L, dx, dy, sx, sy, rot, op) => { L.e.style.transformOrigin = `${L.w / 2}px ${L.base}px`; L.e.style.transform = `translate(${L.x + dx}px,${L.y + dy}px) rotate(${rot}deg) scale(${sx},${sy})`; L.e.style.opacity = op; };
  const ENTER = { // u: progress of one letter
    type: (L, u) => put(L, 0, 0, mix(.3, 1, spring(u)), mix(.3, 1, spring(u)), 0, u > 0 ? 1 : 0),
    rise: (L, u) => put(L, 0, mix(BASE * .9, 0, spring(u)), 1, 1, mix(14, 0, spring(u)), clamp(u * 6)),
    drop: (L, u) => put(L, 0, mix(-BASE, 0, spring(u)), 1, mix(1.5, 1, spring(u)), 0, clamp(u * 6)),
    grow: (L, u) => put(L, 0, 0, 1, Math.max(.001, spring(u)), 0, u > 0 ? 1 : 0),
    stretch: (L, u) => put(L, mix(BASE * 1.2, 0, out(u)), 0, mix(3, 1, out(u)), 1, 0, clamp(u * 5)),
  };

  function pose(P, t) { let i = 0; while (i < P.length - 1 && t >= P[i + 1].t) i++; const b = P[i], a = P[i - 1] || b, u = i ? spring((t - b.t) / .62, .8) : 1; return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), s: mix(a.s, b.s, u), rot: mix(a.rot, b.rot, u), color: mixC(a.color, b.color, clamp(u)) }; }
  function fit(M, p, color, who) {
    const [x, y, w, h] = p.box, rot = p.rot || 0, side = Math.abs(rot % 180) === 90, iw = M.r - M.l, ih = M.a + M.d, s = side ? Math.min(h / iw, w / ih) : Math.min(w / iw, h / ih);
    if (!p.bleed && (x < 0 || y < 0 || x + w > W || y + h > H)) warn.push(`box leaves the canvas: "${who}"`);
    const ax = { left: x + (side ? ih : iw) * s / 2, right: x + w - (side ? ih : iw) * s / 2 }[p.align] ?? x + w / 2;
    return { t: p.t || 0, x: ax, y: y + h / 2, s, rot, color: p.color || color };
  }

  const KIND = {
    text(el, root) {
      const M = measure(el.text, el.font), b = div(root, ''), L = letters(b, M, el.font, el.color), P = []; let color = el.color;
      for (const p of el.poses) { const q = fit(M, p, color, el.text); color = q.color; P.push(q); }
      const at = el.at || 0, gap = el.gap ?? .045, len = el.len || .5;
      return t => { const q = pose(P, t), draw = el.enter === 'draw', leave = el.until ? clamp((t - el.until) / .18) : 0; b.style.transform = `translate(${q.x}px,${q.y}px) rotate(${q.rot}deg) scale(${q.s * (1 - leave)})`; b.style.opacity = t < at ? 0 : 1 - leave;
        if (draw) { const u = inOut((t - at) / (el.len || .7)), iw = M.r - M.l; b.style.clipPath = u >= 1 ? 'none' : `polygon(${-iw}px ${-BASE * 2}px,${mix(-iw / 2, iw / 2 + 60, u)}px ${-BASE * 2}px,${mix(-iw / 2 - 60, iw / 2, u)}px ${BASE * 2}px,${-iw}px ${BASE * 2}px)`; }
        L.forEach((l, i) => { if (q.color !== l.c) l.e.style.color = l.c = q.color; draw ? put(l, 0, 0, 1, 1, 0, 1) : ENTER[el.enter || 'type'](l, (t - at - i * gap) / len); }); };
    },
    pill(el, root) { // a dot that runs and leaves a container behind it
      const [x, y, w, h] = el.box, b = div(root, `height:${h}px;border-radius:${el.round ?? h}px;background:${el.fill};transform:translate(${x}px,${y}px)`), at = el.at || 0, inner = KIND.text({ ...el, at: at + .28, enter: el.enter || 'type', gap: .03, poses: [{ box: [x + h * .5, y + h * .2, w - h, h * .6] }] }, root);
      return t => { b.style.width = mix(h, w, spring((t - at - .12) / .5)) + 'px'; b.style.opacity = t < at ? 0 : 1; b.style.scale = spring((t - at) / .3); inner(t); };
    },
    ribbon(el, root) { // endless strip that shoots in and keeps drifting
      const M = measure(el.text, el.font), h = el.h || 130, b = div(root, `left:${-400}px;top:${el.y}px;width:${W + 800}px;height:${h}px;background:${el.fill};overflow:hidden;rotate:${el.rot}deg`), row = div(b, ''), step = (M.r - M.l) + 110, s = h * .58 / (M.a + M.d), n = Math.ceil((W + 1200) / (step * s)) + 2, dir = el.from === 'right' ? 1 : -1;
      for (let i = 0; i < n; i++) { const c = div(row, `transform:translate(${i * step}px,0)`); letters(c, M, el.font, el.color).forEach(l => put(l, 0, 0, 1, 1, 0, 1)); }
      return t => { b.style.transform = `translate(${dir * (1 - out((t - (el.at || 0)) / .5)) * (W + 900)}px,0)`; row.style.transform = `translate(${-step * s * .5 - dir * 60 * t}px,${h / 2}px) scale(${s})`; };
    },
    arc(el, root) { // text runs along a circle
      const M = measure(el.text, el.font), b = div(root, `transform:translate(${el.x}px,${el.y}px)`), s = el.size / BASE, L = letters(b, M, el.font, el.color), all = (M.r - M.l) * s / el.r;
      return t => { const u = out((t - (el.at || 0)) / .9), turn = mix(-2.4, 0, u) + (el.spin || 0) * t; L.forEach((l, i) => { const a = (M.x[i] + M.w[i] / 2 - (M.l + M.r) / 2) * s / el.r + turn; l.e.style.transformOrigin = `${l.w / 2}px ${l.base}px`; l.e.style.transform = `translate(${Math.sin(a) * el.r - l.w / 2}px,${-Math.cos(a) * el.r - l.base}px) rotate(${a}rad) scale(${s})`; l.e.style.opacity = clamp((t - (el.at || 0) - i * .02) * 8) * (all > 6.1 ? 0 : 1); }); if (all > 6.1) warn.push(`arc text is longer than the circle: "${el.text}"`); };
    },
    march(el, root) { // one syllable held: its last letter walks across the frame
      const g = split(el.text), M = measure(el.text + g.at(-1).repeat(el.times || 9), el.font), b = div(root, ''), L = letters(b, M, el.font, el.color), s = el.h / (M.a + M.d), iw = (M.r - M.l) * s, at = el.at || 0;
      return t => { const x = mix(W + 60, W - iw * .97, inOut((t - at) / (el.len || 1.9))); b.style.transform = `translate(${x + iw / 2}px,${el.y}px) scale(${s}) rotate(${el.rot || 0}deg)`; L.forEach(l => { const u = clamp((W - (x + (l.x + (M.l + M.r) / 2) * s)) / 420); put(l, 0, (1 - spring(u * 1.6)) * BASE * .8 - (el.climb || 0) * (L.indexOf(l) - L.length / 2), 1, 1, 0, t < at ? 0 : 1); }); };
    },
    lens(el, root) { // a bulge travels through the line and pushes the neighbours away
      const M = measure(el.text, el.font), b = div(root, ''), L = letters(b, M, el.font, el.color), p = fit(M, { box: el.box }, el.color, el.text), at = el.at || 0, full = M.w.reduce((a, c) => a + c, 0);
      return t => { b.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.s})`; const c = mix(-3, L.length + 3, (t - at - .5) / (el.len || 1.3)), z = L.map((_, i) => 1 + .95 * Math.exp(-(((i - c) / 1.5) ** 2))), tot = z.reduce((a, k, i) => a + k * M.w[i], 0); let x = -tot / 2; L.forEach((l, i) => { const u = spring((t - at - i * .025) / .45), y = Math.sin(i * .55 + t * 3.2) * 14; l.e.style.transformOrigin = `0px ${l.base}px`; l.e.style.transform = `translate(${x}px,${l.y + y + (z[i] - 1) * BASE * .3 + (1 - u) * 160}px) scale(${z[i]})`; l.e.style.opacity = clamp(u * 4); x += z[i] * M.w[i]; }); };
    },
    shape(el, root) { // disc, ring, bar: supporting cast, always moving with the beat
      const e = div(root, `width:${el.w}px;height:${el.h || el.w}px;border-radius:${el.round ?? 9999}px;${el.line ? `border:${el.line}px solid ${el.fill};box-sizing:border-box` : `background:${el.fill}`}`), P = el.poses.map(p => ({ t: 0, s: 1, rot: 0, color: '#000000', ...p }));
      return t => { const q = pose(P, t), u = spring((t - (el.at || 0)) / .5), pulse = el.pulse ? 1 + .05 * Math.sin(t * 6.28 * el.pulse) : 1; e.style.transform = `translate(${q.x - el.w / 2}px,${q.y - (el.h || el.w) / 2}px) rotate(${q.rot}deg) scale(${q.s * u * pulse})`; e.style.opacity = t < (el.at || 0) ? 0 : 1; };
    },
  };
  // a cut is also a shape: the new scene enters through it
  const CUT = {
    cut: () => 'none', left: u => `inset(0 0 0 ${(1 - u) * 100}%)`, up: u => `inset(${(1 - u) * 100}% 0 0 0)`,
    iris: u => `circle(${u * 62}% at 50% 50%)`, slant: u => `polygon(${mix(100, -20, u)}% 0,120% 0,120% 100%,${mix(120, 0, u)}% 100%)`,
    door: u => `inset(0 ${(1 - u) * 50}% 0 ${(1 - u) * 50}%)`,
  };
  window.fit = () => {
    const S = window.KINETIC, b = document.body; FAM = Object.fromEntries([...document.fonts].map(f => [f.family.replace(/"/g, '').toLowerCase().replace(/ /g, '-'), f.family.replace(/"/g, '')]));
    const stage = div(b, `width:${W}px;height:${H}px;transform-origin:0 0;scale:${+b.dataset.w / W};overflow:hidden`); let t0 = 0;
    const R = S.scenes.map((s, i) => { const layer = div(stage, `width:${W}px;height:${H}px;overflow:hidden;background:${s.bg};z-index:${i}`), cam = div(layer, `width:${W}px;height:${H}px;transform-origin:50% 50%`), run = s.els.map(e => KIND[e.kind || 'text'](e, cam)), r = { s, layer, cam, run, t0, C: (s.cam || [{}]).map(c => ({ t: 0, x: 0, y: 0, s: 1, rot: 0, color: '#000000', ...c })) }; t0 += s.dur; return r; });
    window.DURATION = t0;
    window.seek = t => R.forEach((r, i) => { const k = t - r.t0, on = k >= -1e-6 && k < r.s.dur + (i < R.length - 1 ? .5 : 1); r.layer.style.display = on ? 'block' : 'none'; if (!on) return; const c = pose(r.C, k), d = 1 + (r.s.drift ?? .012) * k; r.cam.style.transform = `translate(${c.x}px,${c.y}px) rotate(${c.rot}deg) scale(${c.s * d})`; const u = i ? inOut(k / .42) : 1; r.layer.style.clipPath = u >= 1 ? 'none' : CUT[r.s.cut || 'left'](u); r.run.forEach(f => f(k)); });
    window.seek(0);
  };
})();

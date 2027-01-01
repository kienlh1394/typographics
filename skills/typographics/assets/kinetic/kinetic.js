// Kinetic typography engine. Idea: every beat is a complete layout, and motion is the path between two layouts.
// A phrase owns a list of keyframes {time, box:[x,y,width,height], rotation, color}; text is fitted to the box by its real ink, accents included.
// The stage is 1600 wide (900 for vertical video) and as tall as the output ratio needs. Everything is a pure function of t, so any frame can be rendered on its own.
(() => {
  const OW = window.KINETIC.width || 1920, OH = window.KINETIC.height || 1080, W = OW >= OH ? 1600 : 900, H = Math.round(W * OH / OW), BASE = 200, ctx = document.createElement('canvas').getContext('2d');
  const clamp = x => Math.max(0, Math.min(1, x)), out = x => 1 - Math.pow(1 - clamp(x), 4), inOut = x => (x = clamp(x), x * x * x * (x * (6 * x - 15) + 10));
  const spring = (x, k = 1) => x <= 0 ? 0 : x >= 1.6 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(7 * x * k); // small overshoot, settles by itself
  const mix = (a, b, u) => a + (b - a) * u, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mixC = (a, b, u) => a === b ? a : `rgb(${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], u)))})`;
  // Inline icons, drawn here so nothing depends on emoji fonts. Write {name} inside any text.
  const star = [...Array(10)].map((_, i) => { const a = i * Math.PI / 5, r = i % 2 ? 21 : 50; return `${(Math.sin(a) * r).toFixed(1)},${(-Math.cos(a) * r).toFixed(1)}`; }).join(' ');
  const ICON = {
    arrow: ['<path d="M-46-11H6V-36L48 0 6 36V11H-46Z"/>', t => `translate(${7 * Math.sin(t * 6)} 0)`],
    star: [`<polygon points="${star}"/>`, t => `rotate(${t * 45})`],
    sparkle: ['<path d="M0-50Q7-7 50 0 7 7 0 50-7 7-50 0-7-7 0-50Z"/>', t => `scale(${1 + .18 * Math.sin(t * 7)})`],
    heart: ['<path d="M0 44C-72 2-48-50-16-39-7-36-2-30 0-23 2-30 7-36 16-39 48-50 72 2 0 44Z"/>', t => `scale(${1 + .14 * Math.max(0, Math.sin(t * 7)) ** 3})`],
    bolt: ['<path d="M8-50L-32 9H-4L-11 50 32-10H4Z"/>', t => `rotate(${7 * Math.sin(t * 11)})`],
    eyes: ['<g fill="#fff" stroke="currentColor" stroke-width="7"><ellipse cx="-25" rx="22" ry="34"/><ellipse cx="25" rx="22" ry="34"/></g><g data-eye><circle cx="-23" cy="7" r="11"/><circle cx="27" cy="7" r="11"/></g>', null],
    dot: ['<circle r="34"/>', t => `translate(0 ${-14 * Math.abs(Math.sin(t * 4.5))})`],
  };
  const TOKEN = new RegExp(`(\\{(?:${Object.keys(ICON).join('|')})\\})`), iconOf = c => c.length > 2 && TOKEN.test(c) ? c.slice(1, -1) : null;
  const graphemes = s => [...new Intl.Segmenter('vi', { granularity: 'grapheme' }).segment(s)].map(x => x.segment); // a mark never leaves its letter
  const split = s => s.normalize('NFC').split(TOKEN).flatMap(p => iconOf(p) ? [p] : graphemes(p));
  const animate = (l, t) => { if (!l.icon) return; const move = ICON[l.icon][1]; if (move) l.g.setAttribute('transform', move(t)); else l.g.querySelector('[data-eye]').setAttribute('transform', `translate(${9 * Math.tanh(4 * Math.sin(t * 2.6))} 0)`); };
  const div = (p, css) => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;' + css; p.append(e); return e; };
  const warn = window.WARN = [];
  let FAM = {};
  const fontOf = f => { const [n, w = '400'] = f.split(':'); return `${w} ${BASE}px "${FAM[n] || n}"`; };

  function measure(text, font) {
    ctx.font = fontOf(font); const g = split(text), str = g.map(c => iconOf(c) ? '\u2003' : c), m = ctx.measureText(str.join('')), cap = ctx.measureText('H').actualBoundingBoxAscent; let s = '';
    const x = str.map(c => { s += c; return ctx.measureText(s).width - ctx.measureText(c).width; }), w = str.map(c => ctx.measureText(c).width);
    let l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
    g.forEach((c, i) => { if (iconOf(c)) { l = Math.min(l, x[i]); r = Math.max(r, x[i] + w[i]); a = Math.max(a, cap); } });
    return { g, x, w, l, r, a, d, cap };
  }
  // letters are placed by hand: origin of the block is the centre of its ink, unless another origin is given
  function letters(parent, M, font, color, cx = (M.l + M.r) / 2, cy = (M.d - M.a) / 2) {
    return M.g.map((c, i) => { const e = div(parent, `font:${fontOf(font)};line-height:0;white-space:pre;color:${color};transform-origin:${M.w[i] / 2}px 0`); ctx.font = fontOf(font); const fm = ctx.measureText('x'), base = (fm.fontBoundingBoxAscent - fm.fontBoundingBoxDescent) / 2, icon = iconOf(c); let shape;
      if (icon) { const size = Math.min(M.w[i] * .96, M.cap * 1.08); e.innerHTML = `<svg viewBox="-50 -50 100 100" fill="currentColor" style="position:absolute;overflow:visible;left:${(M.w[i] - size) / 2}px;top:${base - M.cap / 2 - size / 2}px;width:${size}px;height:${size}px"><g>${ICON[icon][0]}</g></svg>`; shape = e.querySelector('g'); } else e.textContent = c;
      return { e, x: M.x[i] - cx, x0: M.x[i] - cx, y: -cy - base, base, w: M.w[i], icon, g: shape, blank: !c.trim() }; });
  }
  const put = (L, dx, dy, sx, sy, rot, op) => { L.e.style.transformOrigin = `${L.w / 2}px ${L.base}px`; L.e.style.transform = `translate(${L.x + dx}px,${L.y + dy}px) rotate(${rot}deg) scale(${sx},${sy})`; L.e.style.opacity = op; };
  const ENTER = { // u: progress of one letter
    pop: (L, u) => put(L, 0, 0, mix(.3, 1, spring(u)), mix(.3, 1, spring(u)), 0, u > 0 ? 1 : 0),
    'slide-up': (L, u) => put(L, 0, mix(BASE * .9, 0, spring(u)), 1, 1, mix(14, 0, spring(u)), clamp(u * 6)),
    'slide-down': (L, u) => put(L, 0, mix(-BASE, 0, spring(u)), 1, mix(1.5, 1, spring(u)), 0, clamp(u * 6)),
    'scale-y': (L, u) => put(L, 0, 0, 1, Math.max(.001, spring(u)), 0, u > 0 ? 1 : 0),
    stretch: (L, u) => put(L, mix(BASE * 1.2, 0, out(u)), 0, mix(3, 1, out(u)), 1, 0, clamp(u * 5)),
  };

  function pose(P, t) { let i = 0; while (i < P.length - 1 && t >= P[i + 1].t) i++; const b = P[i], a = P[i - 1] || b, u = i ? spring((t - b.t) / .62, .8) : 1; return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), s: mix(a.s, b.s, u), rot: mix(a.rot, b.rot, u), tr: mix(a.tr, b.tr, u), color: mixC(a.color, b.color, clamp(u)) }; }
  const key = k => ({ t: k.time || 0, x: k.x || 0, y: k.y || 0, s: k.scale ?? 1, rot: k.rotation || 0, tr: 0, color: k.color || '#000000' });
  function fit(M, p, color, who) {
    const [x, y, w, h] = p.box, rot = p.rotation || 0, side = Math.abs(rot % 180) === 90, tr = p.tracking || 0, iw = M.r - M.l + (M.g.length - 1) * tr * BASE, ih = M.a + M.d, s = side ? Math.min(h / iw, w / ih) : Math.min(w / iw, h / ih);
    if (!p.bleed && (x < 0 || y < 0 || x + w > W || y + h > H)) warn.push(`box leaves the canvas: "${who}"`);
    const ax = { left: x + (side ? ih : iw) * s / 2, right: x + w - (side ? ih : iw) * s / 2 }[p.align] ?? x + w / 2;
    return { t: p.time || 0, x: ax, y: y + h / 2, s, rot, tr, color: p.color || color };
  }

  const KIND = {
    text(el, root) {
      const M = measure(el.text, el.font), b = div(root, ''), L = letters(b, M, el.font, el.color), P = []; let color = el.color;
      for (const p of el.keyframes) { const q = fit(M, p, color, el.text); color = q.color; P.push(q); }
      const at = el.start || 0, gap = el.stagger ?? .045, len = el.duration || .5;
      return t => { const q = pose(P, t), draw = el.animateIn === 'wipe', leave = el.end ? clamp((t - el.end) / .18) : 0; b.style.transform = `translate(${q.x}px,${q.y}px) rotate(${q.rot}deg) scale(${q.s * (1 - leave)})`; b.style.opacity = t < at ? 0 : 1 - leave;
        if (draw) { const u = inOut((t - at) / (el.duration || .7)), iw = M.r - M.l + (L.length - 1) * q.tr * BASE; b.style.clipPath = u >= 1 ? 'none' : `polygon(${-iw}px ${-BASE * 2}px,${mix(-iw / 2, iw / 2 + 60, u)}px ${-BASE * 2}px,${mix(-iw / 2 - 60, iw / 2, u)}px ${BASE * 2}px,${-iw}px ${BASE * 2}px)`; }
        L.forEach((l, i) => { if (q.color !== l.c) l.e.style.color = l.c = q.color; l.x = l.x0 + (i - (L.length - 1) / 2) * q.tr * BASE; animate(l, t); draw ? put(l, 0, 0, 1, 1, 0, 1) : ENTER[el.animateIn || 'pop'](l, (t - at - i * gap) / len); }); };
    },
    pill(el, root) { // a dot that runs and leaves a container behind it
      const [x, y, w, h] = el.box, b = div(root, `height:${h}px;border-radius:${el.cornerRadius ?? h}px;background:${el.fill};transform:translate(${x}px,${y}px)`), at = el.start || 0, inner = KIND.text({ ...el, start: at + .28, animateIn: el.animateIn || 'pop', stagger: .03, keyframes: [{ box: [x + h * .5, y + h * .2, w - h, h * .6] }] }, root);
      return t => { b.style.width = mix(h, w, spring((t - at - .12) / .5)) + 'px'; b.style.opacity = t < at ? 0 : 1; b.style.scale = spring((t - at) / .3); inner(t); };
    },
    marquee(el, root) { // endless strip that shoots in and keeps drifting
      const M = measure(el.text, el.font), h = el.height || 130, b = div(root, `left:${-400}px;top:${el.y}px;width:${W + 800}px;height:${h}px;background:${el.fill};overflow:hidden;rotate:${el.rotation}deg`), row = div(b, ''), step = (M.r - M.l) + 110, s = h * .58 / (M.a + M.d), n = Math.ceil((W + 1200) / (step * s)) + 2, dir = el.from === 'right' ? 1 : -1;
      for (let i = 0; i < n; i++) { const c = div(row, `transform:translate(${i * step}px,0)`); row.icons = (row.icons || []).concat(letters(c, M, el.font, el.color).map(l => (put(l, 0, 0, 1, 1, 0, 1), l)).filter(l => l.icon)); }
      return t => { row.icons.forEach(l => animate(l, t)); b.style.transform = `translate(${dir * (1 - out((t - (el.start || 0)) / .5)) * (W + 900)}px,0)`; row.style.transform = `translate(${-step * s * .5 - dir * 60 * t}px,${h / 2}px) scale(${s})`; };
    },
    'text-on-path'(el, root) { // text on a circular path
      const M = measure(el.text, el.font), b = div(root, `transform:translate(${el.x}px,${el.y}px)`), s = Math.min(el.fontSize / BASE, (el.maxAngle || 5.6) * el.radius / (M.r - M.l)), L = letters(b, M, el.font, el.color), all = (M.r - M.l) * s / el.radius;
      return t => { const u = out((t - (el.start || 0)) / .9), turn = mix(-2.4, 0, u) + (el.rotationSpeed || 0) * t; L.forEach((l, i) => { const a = (M.x[i] + M.w[i] / 2 - (M.l + M.r) / 2) * s / el.radius + turn; l.e.style.transformOrigin = `${l.w / 2}px ${l.base}px`; l.e.style.transform = `translate(${Math.sin(a) * el.radius - l.w / 2}px,${-Math.cos(a) * el.radius - l.base}px) rotate(${a}rad) scale(${s})`; l.e.style.opacity = clamp((t - (el.start || 0) - i * .02) * 8); animate(l, t); }); };
    },
    elongation(el, root) { // one syllable held: its last letter walks across the frame
      const g = split(el.text), M = measure(el.text + g.at(-1).repeat(el.repeat || 9), el.font), b = div(root, ''), L = letters(b, M, el.font, el.color), s = el.height / (M.a + M.d), iw = (M.r - M.l) * s, at = el.start || 0;
      return t => { const x = mix(W + 60, W - iw * .97, inOut((t - at) / (el.duration || 1.9))); b.style.transform = `translate(${x + iw / 2}px,${el.y}px) scale(${s}) rotate(${el.rotation || 0}deg)`; L.forEach(l => { const u = clamp((W - (x + (l.x + (M.l + M.r) / 2) * s)) / 420); put(l, 0, (1 - spring(u * 1.6)) * BASE * .8 - (el.stepY || 0) * (L.indexOf(l) - L.length / 2), 1, 1, 0, t < at ? 0 : 1); }); };
    },
    bulge(el, root) { // a bulge travels through the line and pushes the neighbours away
      const M = measure(el.text, el.font), b = div(root, ''), L = letters(b, M, el.font, el.color), p = fit(M, { box: el.box }, el.color, el.text), at = el.start || 0;
      return t => { b.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.s})`; const c = mix(-3, L.length + 3, (t - at - .5) / (el.duration || 1.3)), z = L.map((_, i) => 1 + .95 * Math.exp(-(((i - c) / 1.5) ** 2))), tot = z.reduce((a, k, i) => a + k * M.w[i], 0); let x = -tot / 2; L.forEach((l, i) => { const u = spring((t - at - i * .025) / .45), y = Math.sin(i * .55 + t * 3.2) * 14; l.e.style.transformOrigin = `0px ${l.base}px`; l.e.style.transform = `translate(${x}px,${l.y + y + (z[i] - 1) * BASE * .3 + (1 - u) * 160}px) scale(${z[i]})`; l.e.style.opacity = clamp(u * 4); animate(l, t); x += z[i] * M.w[i]; }); };
    },
    morph(el, root) { // shared letters fly to their place in the new word, the others leave or arrive
      const A = measure(el.text, el.font), B = measure(el.to, el.font), p = fit(A, { box: el.box }, el.color, el.text), q = fit(B, { box: el.box }, el.color, el.to), b = div(root, `translate:${p.x}px ${p.y}px;scale:${Math.min(p.s, q.s)}`);
      const a = letters(b, A, el.font, el.color), z = letters(b, B, el.font, el.color), taken = new Set(), pair = A.g.map(c => { const j = B.g.findIndex((d, n) => d === c && c.trim() && !taken.has(n)); if (j >= 0) taken.add(j); return j; });
      const at = el.start || 0, change = el.time ?? at + 1.1, accent = el.accent || el.color;
      return t => {
        a.forEach((l, i) => { const j = pair[i], u = inOut((t - change - i * .035) / .7), enter = spring((t - at - i * .045) / .5); animate(l, t);
          if (j < 0) return put(l, 0, u * BASE * .4, 1 - u, 1 - u, 0, t < at ? 0 : 1 - u);
          const o = z[j]; l.e.style.color = u > .5 ? accent : el.color; put(l, mix(0, o.x - l.x, u), mix(mix(BASE * .9, 0, enter), o.y - l.y, u) - Math.sin(Math.PI * u) * BASE * (i % 2 ? -.55 : .55), 1, 1, 0, clamp((t - at - i * .045) * 12)); });
        z.forEach((l, j) => { const u = spring((t - change - .45 - j * .035) / .5); l.e.style.color = accent; animate(l, t); put(l, 0, 0, u, u, 0, taken.has(j) || t < change + .45 ? 0 : 1); });
      };
    },
    'text-rotator'(el, root) { // one slot in the sentence rolls through a list of words
      const pre = el.text ? measure(el.text, el.font) : null, post = el.after ? measure(el.after, el.font) : null, list = el.words.map(w => measure(w, el.font)), all = [pre, post, ...list].filter(Boolean);
      const a = Math.max(...all.map(m => m.a)), d = Math.max(...all.map(m => m.d)), wide = m => m.r - m.l, slot = Math.max(...list.map(wide)), gap = BASE * .3, total = (pre ? wide(pre) + gap : 0) + slot + (post ? gap + wide(post) : 0);
      const [x, y, w, h] = el.box, s = Math.min(w / total, h / (a + d)), b = div(root, `translate:${x + w / 2}px ${y + h / 2}px;scale:${s}`), cy = (d - a) / 2, left = -total / 2, from = left + (pre ? wide(pre) + gap : 0);
      const place = (M, at, color) => { const g = div(b, ''), L = letters(g, M, el.font, color, M.l, cy); g.style.transform = `translate(${at}px,0)`; return { g, L, at }; };
      const fixed = [pre && place(pre, left, el.color), post && place(post, from + slot + gap, el.color)].filter(Boolean), rows = list.map(m => place(m, from + (slot - wide(m)) / 2, el.accent || el.color)), at = el.start || 0, every = el.interval || .7, row = (a + d) * 1.16;
      return t => {
        fixed.forEach((f, n) => f.L.forEach((l, i) => { animate(l, t); ENTER['slide-up'](l, (t - at - (i + n * 4) * .025) / .45); }));
        let pos = 0; for (let k = 1; k < rows.length; k++) pos += spring((t - at - .35 - k * every) / .45);
        rows.forEach((r, i) => { const off = i - pos; r.g.style.transform = `translate(${r.at}px,${off * row}px)`; r.g.style.opacity = t < at ? 0 : clamp(1 - Math.abs(off) * .78); r.L.forEach(l => { animate(l, t); put(l, 0, 0, 1, 1, 0, 1); }); });
      };
    },
    shape(el, root) { // disc, ring, bar: supporting cast, always moving with the beat
      const e = div(root, `width:${el.width}px;height:${el.height || el.width}px;border-radius:${el.cornerRadius ?? 9999}px;${el.stroke ? `border:${el.stroke}px solid ${el.fill};box-sizing:border-box` : `background:${el.fill}`}`), P = el.keyframes.map(key);
      return t => { const q = pose(P, t), u = spring((t - (el.start || 0)) / .5), pulse = el.pulse ? 1 + .05 * Math.sin(t * 6.28 * el.pulse) : 1; e.style.transform = `translate(${q.x - el.width / 2}px,${q.y - (el.height || el.width) / 2}px) rotate(${q.rot}deg) scale(${q.s * u * pulse})`; e.style.opacity = t < (el.start || 0) ? 0 : 1; };
    },
  };
  // a cut is also a shape: the new scene enters through it
  const CUT = {
    cut: () => 'none', 'wipe-left': u => `inset(0 0 0 ${(1 - u) * 100}%)`, 'wipe-up': u => `inset(${(1 - u) * 100}% 0 0 0)`,
    iris: u => `circle(${u * 62}% at 50% 50%)`, 'diagonal-wipe': u => `polygon(${mix(100, -20, u)}% 0,120% 0,120% 100%,${mix(120, 0, u)}% 100%)`,
    'barn-door': u => `inset(0 ${(1 - u) * 50}% 0 ${(1 - u) * 50}%)`,
    'zoom-through': () => 'none', // handled in seek: the old scene flies past while the new one fades up
  };
  window.fit = () => {
    const S = window.KINETIC, b = document.body; FAM = Object.fromEntries([...document.fonts].map(f => [f.family.replace(/"/g, '').toLowerCase().replace(/ /g, '-'), f.family.replace(/"/g, '')]));
    const stage = div(b, `width:${W}px;height:${H}px;transform-origin:0 0;scale:${+b.dataset.w / W};overflow:hidden`); let t0 = 0;
    const R = S.scenes.map((s, i) => { const layer = div(stage, `width:${W}px;height:${H}px;overflow:hidden;background:${s.background};z-index:${i}`), cam = div(layer, `width:${W}px;height:${H}px;transform-origin:50% 50%`), run = s.layers.map(e => KIND[e.type || 'text'](e, cam)), r = { s, layer, cam, run, t0, C: (s.camera || [{}]).map(key) }; t0 += s.duration; return r; });
    window.DURATION = t0;
    window.seek = t => R.forEach((r, i) => { const k = t - r.t0, on = k >= -1e-6 && k < r.s.duration + (i < R.length - 1 ? .5 : 1); r.layer.style.display = on ? 'block' : 'none'; if (!on) return; const c = pose(r.C, k), d = 1 + (r.s.pushIn ?? .012) * k; const next = R[i + 1], zoomIn = i && r.s.transition === 'zoom-through', leaving = next?.s.transition === 'zoom-through' ? inOut((t - next.t0) / .5) : 0, z = (1 + 6 * leaving ** 2) * (zoomIn ? mix(.6, 1, out(k / .6)) : 1); r.layer.style.opacity = zoomIn ? clamp((k - .18) / .24) : 1; r.cam.style.transform = `translate(${c.x}px,${c.y}px) rotate(${c.rot}deg) scale(${c.s * d * z})`; const u = i ? inOut(k / .42) : 1; r.layer.style.clipPath = u >= 1 ? 'none' : CUT[r.s.transition || 'wipe-left'](u); r.run.forEach(f => f(k)); });
    window.seek(0);
  };
})();

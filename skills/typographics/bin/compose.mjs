// Plain lines -> kinetic spec. One argument is one scene; "|" separates the phrases of a scene.
// Each preset is a finished layout plus the move that leads to it; text is fitted to its box by the engine.
export const PALETTES = { // [background, ink, accent, supporting shape]
  earth: [['#efe4d0', '#12382f', '#a84a26', '#bcd3c6'], ['#43243f', '#e6bf6b', '#bcd3c6', '#c4623a'], ['#12382f', '#efe4d0', '#e6bf6b', '#c4623a'], ['#bcd3c6', '#12382f', '#43243f', '#efe4d0'], ['#c4623a', '#efe4d0', '#43243f', '#a84a26'], ['#e6bf6b', '#43243f', '#12382f', '#c4623a']],
  mono: [['#f4f1ea', '#141414', '#d2341f', '#d9d4c8'], ['#141414', '#f4f1ea', '#ffb000', '#333333'], ['#d2341f', '#fff4e6', '#141414', '#b32a17']],
  pastel: [['#fde9e4', '#3b2a4a', '#b8395a', '#f6cfc4'], ['#e4f1ee', '#16423c', '#a85420', '#c5e0da'], ['#fff3c9', '#2e2a5e', '#a33a6a', '#f8e39b'], ['#3b2a4a', '#fde9e4', '#f2a65a', '#553d69']],
};
const DISPLAY = 'anton', HEAVY = 'phudu:900', NARROW = 'big-shoulders-display:800', SCRIPT = 'style-script';
const TRANSITIONS = ['wipe-left', 'iris', 'diagonal-wipe', 'zoom-through', 'wipe-up', 'barn-door'];
const count = s => s.replace(/\{\w+\}/g, '').split(/[\s[\]/>]+/).filter(Boolean).length;

function tools(width, height) {
  const W = width >= height ? 1600 : 900, H = Math.round(W * height / width), tall = H > W, box = (x, y, w, h) => [x * W, y * H, w * W, h * H].map(Math.round);
  const text = (t, font, color, start, keyframes, extra = {}) => ({ type: 'text', text: t, font, color, start, animateIn: font === SCRIPT ? 'wipe' : 'slide-up', keyframes, ...extra });
  const block = (x, y, w, h, fill, start, dx, dy) => ({ type: 'shape', width: Math.round(w * W), height: Math.round(h * H), cornerRadius: 0, fill, keyframes: [{ x: (x + w / 2 + dx) * W, y: (y + h / 2 + dy) * H }, { time: start, x: (x + w / 2) * W, y: (y + h / 2) * H }] });
  return { W, H, tall, box, text, block };
}

// Greedy wrap into balanced rows, so a long sentence stays readable instead of shrinking into one thin line.
function wrap(s, rows) {
  const words = s.split(/\s+/), target = [...s].length / rows, out = [''];
  for (const w of words) { const cur = out.at(-1); if (cur && out.length < rows && [...cur].length + [...w].length / 2 > target) out.push(w); else out[out.length - 1] = cur ? cur + ' ' + w : w; }
  return out;
}

// p: phrases, c: colours. Each returns { layers, duration }.
const LAYOUTS = {
  paragraph({ p, c, box, text, tall }) {
    const s = p.join(' '), rows = wrap(s, Math.max(2, Math.min(tall ? 7 : 5, Math.round([...s].length / (tall ? 13 : 22))))), h = .8 / rows.length;
    return { duration: +(1.8 + .45 * rows.length).toFixed(1), layers: rows.map((r, i) => text(r, i % 2 ? HEAVY : DISPLAY, i === rows.length - 1 ? c.accent : c.ink, i * .28, [{ box: box(.07, .1 + i * h, .86, h * .84) }], { stagger: .018 })) };
  },
  title({ p, c, box, text, block }) {
    const two = p.length > 1;
    return { duration: 2.4, layers: [
      text(p[0], DISPLAY, c.ink, 0, [{ box: box(.07, two ? .18 : .25, .86, two ? .44 : .48) }]),
      ...(two ? [text(p.slice(1).join(' '), SCRIPT, c.accent, .8, [{ box: box(.1, .66, .8, .22) }], { duration: .8 })] : [block(.38, .82, .24, .045, c.accent, .5, 0, .3)]) ] };
  },
  stack({ p, c, box, text }) {
    const [a, b, ...rest] = p;
    return { duration: rest.length ? 3.4 : 2.9, layers: [
      text(a, DISPLAY, c.ink, 0, [{ box: box(.08, .3, .84, .4) }, { time: 1, box: box(.06, .66, .88, .26), color: c.accent, align: 'left' }]),
      ...(b ? [text(b, SCRIPT, c.ink, 1.1, [{ box: box(.06, .07, .72, .22), align: 'left' }], { duration: .7 })] : []),
      ...(rest.length ? [text(rest.join(' '), HEAVY, c.ink, 1.7, [{ box: box(.06, .34, .88, .27), align: 'left' }], { animateIn: 'scale-y' })] : []) ] };
  },
  'rotate-column'({ p, c, box, text, block, tall }) {
    const [a, b = a, ...rest] = p, side = tall ? .17 : .13;
    return { duration: 3.1, layers: [
      block(0, 0, side + .06, 1, c.shape, 1, -.4, 0),
      text(a, DISPLAY, c.ink, 0, [{ box: box(.1, .28, .8, .44) }, { time: 1, box: box(.03, .07, side, .86), rotation: -90 }]),
      text(b, HEAVY, c.accent, 1.15, [{ box: box(side + .11, .14, .84 - side, rest.length ? .48 : .72), align: 'left' }], { animateIn: 'stretch' }),
      ...(rest.length ? [text(rest.join(' '), SCRIPT, c.ink, 1.7, [{ box: box(side + .11, .68, .84 - side, .2), align: 'left' }])] : []) ] };
  },
  pill({ p, c, box, text, W, H }) {
    const [a, ...rest] = p, label = rest.join(' ') || a, h = Math.round(Math.min(W, H) * .17);
    return { duration: 2.7, layers: [
      text(a, HEAVY, c.ink, 0, [{ box: box(.07, .14, .86, .46) }], { animateIn: 'slide-down' }),
      { type: 'pill', text: label, font: NARROW, color: c.bg, fill: c.accent, start: .8, box: [Math.round(W * .12), Math.round(H * .68), Math.round(W * .76), h] } ] };
  },
  marquee({ p, c, W, H }) {
    const colours = [[c.bg, c.ink], [c.ink, c.bg], [c.accent, c.bg], [c.shape, c.ink]], rows = Math.max(4, Math.min(6, p.length)), h = Math.ceil(H / rows);
    return { duration: 2.6, layers: [...Array(rows)].map((_, i) => ({ type: 'marquee', text: p[i % p.length], font: i % 2 ? HEAVY : DISPLAY, fill: colours[i % 4][0], color: colours[i % 4][1], y: i * h, height: h, rotation: 0, from: i % 2 ? 'right' : 'left', start: .08 + i * .16 })) };
  },
  'text-on-path'({ p, c, box, text, W, H }) {
    const tall = W < H * 1.3, [a, ...rest] = p, cx = W / 2, cy = Math.round(tall ? H * .52 : H * 1.04), radius = Math.round(tall ? W * .3 : H * .58), disc = Math.round(radius * 1.75);
    return { duration: 2.9, layers: [
      { type: 'shape', width: disc, fill: c.shape, keyframes: [{ x: cx, y: cy + H * .6 }, { time: .05, x: cx, y: cy }] },
      { type: 'text-on-path', text: a, font: DISPLAY, color: c.ink, x: cx, y: cy, radius, fontSize: Math.round(Math.min(W, H) * .16), maxAngle: tall ? 5.6 : 2.5, start: .3, rotationSpeed: tall ? .12 : .02 },
      ...(rest.length ? [text(rest.join(' '), SCRIPT, c.accent, 1.2, [{ box: tall ? box(.27, .45, .46, .14) : box(.35, .66, .3, .24) }])] : []) ] };
  },
  tracking({ p, c, box, text }) {
    const a = p[0], spread = Math.min(.45, 2.4 / Math.max(4, [...a].length));
    return { duration: 2.5, layers: [
      text(a, DISPLAY, c.ink, 0, [{ box: box(.24, .34, .52, .26) }, { time: .85, box: box(.05, .34, .9, .26), tracking: spread }], { animateIn: 'pop' }),
      ...(p[1] ? [text(p.slice(1).join(' '), SCRIPT, c.accent, 1.2, [{ box: box(.15, .66, .7, .2) }])] : []) ] };
  },
  bulge({ p, c, box, text, W, H }) {
    const bars = [.18, .3, .23, .38, .27, .34, .2, .31];
    return { duration: 2.8, layers: [
      ...bars.map((h, i) => ({ type: 'shape', width: Math.ceil(W / 8), height: Math.round(H * h), cornerRadius: 0, fill: c.shape, keyframes: [{ x: (i + .5) * W / 8, y: H * (1 + h / 2) }, { time: .1 + i * .1, x: (i + .5) * W / 8, y: H * (1 - h / 2) }] })),
      { type: 'bulge', text: p[0], font: NARROW, color: c.ink, box: box(.08, .3, .84, .22), start: .1, duration: 1.5 },
      ...(p[1] ? [text(p.slice(1).join(' '), SCRIPT, c.accent, 1.1, [{ box: box(.2, .08, .6, .18) }])] : []) ] };
  },
  elongation({ p, c, box, text, H, tall }) {
    return { duration: 2.4, layers: [
      { type: 'elongation', text: p[0], font: HEAVY, color: c.ink, height: Math.round(H * (tall ? .2 : .36)), y: Math.round(H * .5), stepY: 14, start: .05 },
      ...(p[1] ? [text(p.slice(1).join(' '), SCRIPT, c.accent, 1.2, [{ box: box(.08, .74, .5, .2), align: 'left' }])] : []) ] };
  },
  morph({ p, c, box, text }) {
    const [from, to] = p[0].split('>').map(s => s.trim());
    return { duration: 3, layers: [
      { type: 'morph', text: from, to: to || from, font: DISPLAY, color: c.ink, accent: c.accent, box: box(.08, .24, .84, .44), start: 0, time: 1.2 },
      ...(p[1] ? [text(p.slice(1).join(' '), SCRIPT, c.accent, 1.9, [{ box: box(.15, .72, .7, .2) }])] : []) ] };
  },
  'text-rotator'({ p, c, box, tall }) {
    const m = p[0].match(/^(.*?)\[([^\]]+)\](.*)$/), words = (m ? m[2] : p[0]).split('/').map(s => s.trim()).filter(Boolean);
    return { duration: +(1.5 + .7 * words.length).toFixed(1), layers: [
      { type: 'text-rotator', text: m?.[1].trim() || '', words, after: m?.[3].trim() || '', font: HEAVY, color: c.ink, accent: c.accent, box: box(.06, .42, .88, tall ? .09 : .16), start: 0, interval: .7 } ] };
  },
};
export const PRESETS = Object.keys(LAYOUTS);

function choose(p, turn, tall) {
  if (/\[[^\]]*\/[^\]]*\]/.test(p[0])) return 'text-rotator';
  if (/\S\s*>\s*\S/.test(p[0])) return 'morph';
  if (p.length === 1 && [...p[0]].length > (tall ? 24 : 40)) return 'paragraph';
  const n = count(p[0]), pick = (group, list) => list[(turn[group] = (turn[group] ?? -1) + 1) % list.length];
  if (p.length >= 3) return pick('many', ['stack', 'rotate-column', 'marquee']);
  if (p.length === 2) return pick('two', ['stack', 'title', 'pill', 'rotate-column']);
  if (n === 1 && [...p[0]].length <= 10) return pick('word', ['title', 'tracking', 'elongation']);
  if (n <= 4) return pick('short', ['title', 'text-on-path', 'tracking']);
  return pick('long', ['bulge', 'title', 'text-on-path']);
}

export function compose(lines, { palette = 'earth', width = 1920, height = 1080 } = {}) {
  const t = tools(width, height), colours = PALETTES[palette] || PALETTES.earth, turn = {}, named = new RegExp(`^\\s*(${PRESETS.join('|')})\\s*:\\s*`, 'i');
  const scenes = lines.map(s => s.replace(/[*~]/g, '')).map((line, i) => { // lockup marks have no meaning here
    const m = line.normalize('NFC').match(named), p = (m ? line.normalize('NFC').slice(m[0].length) : line.normalize('NFC')).split('|').map(s => s.trim()).filter(Boolean);
    if (!p.length) p.push(' ');
    const preset = m ? m[1].toLowerCase() : choose(p, turn, t.tall), [bg, ink, accent, shape] = colours[i % colours.length];
    const { layers, duration } = LAYOUTS[preset]({ ...t, p, c: { bg, ink, accent, shape } });
    // long lines stay on screen long enough to be read
    return { preset, background: bg, duration: +(duration + .22 * Math.max(0, count(line) - 5)).toFixed(1), transition: preset === 'marquee' ? 'wipe-up' : TRANSITIONS[(i + TRANSITIONS.length - 1) % TRANSITIONS.length], layers };
  });
  return { width, height, scenes };
}

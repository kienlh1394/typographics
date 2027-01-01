// Public vocabulary (standard typography and motion design terms) <-> ids used inside the lockup core.
const flip = m => Object.fromEntries(Object.entries(m).map(([a, b]) => [b, a]));
export const MOOD = { longing: 'nho', love: 'yeu', fun: 'vui', holiday: 'tet', nostalgic: 'hoai-co', bold: 'manh', poetic: 'tho' };
export const LAYOUT = { 'single-line': 'don', stepped: 'bay', overlap: 'de', stamp: 'trien', diagonal: 'kep', staggered: 'so-le', signage: 'bang-hieu', justified: 'khoi', 'stacked-script': 'don-dong', columns: 'cot', 'pull-quote': 'trich' };
export const EFFECT = { flat: 'tron', 'sticker-outline': 'vien-kep', extrude: 'dun', 'hatched-shadow': 'gach-bong', distressed: 'mon', chalk: 'phan', 'gold-foil': 'nhu-vang', glow: 'sang', 'gradient-fade': 'suong', wave: 'song', slice: 'cat' };
export const PALETTE = { night: 'dem', slate: 'lam', rose: 'hong', lemon: 'chanh', orange: 'cam', festive: 'tet', paper: 'giay', moss: 'reu', black: 'den' };

const BACKGROUND = { solid: 'phang', 'radial-gradient': 'quang', sunburst: 'tia', scallop: 'vay', paper: 'giay' };
const ROLE = { key: 'to', connector: 'noi', caption: 'nho', swash: 'duoi', ornament: 'trang', overlap: 'de' };
const CASE = { uppercase: 'HOA', 'title-case': 'Tung', 'sentence-case': 'Dau', lowercase: 'thuong', 'as-typed': 'nguyen' };
const ANIMATION = { 'fade-up': 'tan', 'scale-in': 'no', 'bounce-in': 'nay', 'scale-down': 'dau', 'stop-motion': 'may', slam: 'dap', 'float-in': 'troi', fade: 'mo' };
const SPEC = { width: 'w', height: 'h', title: 'ten', mood: 'y', captions: 'nho', palette: 'mau', image: 'anh', imageOverlay: 'toi', rotation: 'xoay', duration: 'giay', margin: 'le', curve: 'cong', columns: 'cot', swashes: 'duoi', ornaments: 'trang', lockups: 'bo', sheetColumns: 'cotBo' };
const WORD = { text: 't', role: 'v', case: 'h' };
const FONTS = { display: 'to', caption: 'nho', secondary: 'phu', rowFit: 'nhom', script: 'tay' };
const COLORS = { background: 'nen', primary: 'c1', accent: 'c2', shadow: 'c3' };

const keys = (o, m) => Object.fromEntries(Object.entries(o).map(([k, v]) => [m[k] || k, v])), val = (o, k, m) => { if (o[k] !== undefined && m[o[k]]) o[k] = m[o[k]]; };
function convert(spec, dir) { // dir: identity for English -> core, flip for core -> English
  const s = keys(spec, dir(SPEC)), to = dir === flip, n = k => to ? k : SPEC[k] || k;
  val(s, n('mood'), dir(MOOD)); val(s, 'layout', dir(LAYOUT)); val(s, 'effect', dir(EFFECT));
  if (s.rows) s.rows = s.rows.map(r => r.map(w => { if (typeof w !== 'object') return w; const x = keys(w, dir(WORD)); val(x, to ? 'role' : 'v', dir(ROLE)); val(x, to ? 'case' : 'h', dir(CASE)); return x; }));
  if (s.fonts) s.fonts = keys(s.fonts, dir(FONTS));
  const p = n('palette'); if (s[p]) { s[p] = keys(s[p], dir(COLORS)); const b = to ? 'background' : 'nen'; if (s[p][b]) s[p][b] = [dir(BACKGROUND)[s[p][b][0]] || s[p][b][0], ...s[p][b].slice(1)]; }
  const l = n('lockups'); if (s[l]) s[l] = s[l].map(x => convert(x, dir));
  return s;
}
const same = m => m;
export const isEnglish = s => 'width' in s || 'palette' in s || 'lockups' in s;
export const toCore = s => convert(s, same);
export const fromCore = s => { const o = convert(s, flip); if (s.layout) o.title = `${o.layout} + ${o.effect}`; return o; };
// Layer manifest for video editors
export const manifest = m => ({ width: m.w, height: m.h, duration: m.dai, layers: m.lop.map(k => ({ file: k.tep, x: k.x, y: k.y, width: k.w, height: k.h, group: k.i, role: flip(ROLE)[k.vai] || k.vai, text: k.chu, writeOn: k.viet, start: k.luc, duration: k.L, animation: flip(ANIMATION)[k.kieu] || k.kieu, direction: k.le })) });

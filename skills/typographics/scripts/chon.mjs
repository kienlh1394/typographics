// node chon.mjs "<câu chữ>" [--y nho] [--n 3] [--kho 1080x1080] [--ra thu-muc] [--bo-cuc bay] [--effect sang] [--mau dem] [--anh nen.jpg]
// Đánh dấu: "|" xuống hàng, *từ chính*, ~từ nối~, "//" ngăn từng dòng chữ nhỏ. Không đánh dấu thì tự chia.
import fs from 'fs'; import path from 'path'; import '../assets/cum-chu/kho.js';
const K = globalThis.KHO, A = process.argv.slice(2), opt = k => { const i = A.indexOf(k); return i < 0 ? null : A[i + 1]; };
const raw = A[0]; if (!raw || raw.startsWith('--')) { console.error('usage: chon.mjs "your text" [--y ' + Object.keys(K.thongDiep).join('|') + ']'); process.exit(2); }
for (const [f, t] of [['--y', K.thongDiep], ['--bo-cuc', K.boCuc], ['--effect', K.effect], ['--mau', K.mau]]) if (opt(f) && !t[opt(f)]) { console.error(`${f} must be one of: ${Object.keys(t).join(', ')}`); process.exit(2); }
const [than, ...nho] = raw.normalize('NFC').split('//').map(s => s.trim()).filter(Boolean);
const tieng = than.replace(/[|*~]/g, ' ').trim().split(/\s+/).length, dauTay = /[|*~]/.test(than);
const lam = w => w.toLowerCase().replace(/[.,!?…"“”:;]/g, '');
const chuCai = than.replace(/[|*~]/g, ' '), anh = !/[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữự]/i.test(chuCai) && chuCai.split(/\s+/).some(w => K.en.hu.includes(lam(w))), HU = anh ? K.en.hu : K.hu;
// tách hàng
function tach(max) {
  if (dauTay) return than.split('|').map(r => { const out = []; for (const m of r.trim().matchAll(/\*([^*]+)\*|~([^~]+)~|([^*~]+)/g)) { const t = (m[1] || m[2] || m[3]).trim(); if (t) out.push({ t, v: m[2] ? 'noi' : 'to' }); } return out; }).filter(r => r.length);
  const rows = []; for (const cau of than.split(/\n|(?<=[,.;:!?…])\s+/)) { let cur = []; for (const w of cau.split(/\s+/).filter(Boolean)) { const v = HU.includes(lam(w)) ? 'noi' : 'to', n = cur.filter(x => x.v === 'to').length; if (cur.length && ((v === 'to' && n >= max) || (v === 'noi' && n))) { rows.push(cur); cur = []; } cur.push({ t: w, v }); } if (cur.length) rows.push(cur); }
  if (!rows.some(r => r.some(x => x.v === 'to'))) rows.forEach(r => r.forEach(x => x.v = 'to')); return rows;
}
const dai = nho.some(n => n.length > 60), soHang = tach(2).length;
// thông điệp: theo --y, không có thì đếm từ khoá
let y = opt('--y'), doan = false; if (!y) { const W = lam(raw).split(/[\s|*~/]+/); const d = Object.entries(K.thongDiep).map(([k, v]) => [k, W.filter(w => (anh ? K.en.tuKhoa[k] : v.tuKhoa).split(' ').includes(w)).length]).sort((a, b) => b[1] - a[1]); y = d[0][1] ? d[0][0] : 'yeu'; doan = true; }
const M = K.thongDiep[y], hang = (L, v) => { const i = L.indexOf(v); return i < 0 ? 0 : 1 - i / (L.length + 2); }, cand = [];
for (const [b, B] of Object.entries(K.boCuc)) {
  if (opt('--bo-cuc') && b !== opt('--bo-cuc')) continue;
  const [lo, a, z, hi] = B.tieng; if (!opt('--bo-cuc') && (tieng < lo || tieng > hi) && !(b === 'trich' && dai && tieng <= 6)) continue; if (B.canNho && !nho.length && !opt('--bo-cuc')) continue; if (!opt('--bo-cuc') && ((dai && ['kep', 'bay', 'don', 'don-dong', 'trien'].includes(b)) || (b === 'trich' && soHang > 5))) continue;
  if (b === 'de' && !opt('--bo-cuc')) { const R = tach(2), giua = R.slice(1, -1).some(r => r.every(x => x.v === 'noi')); if (giua || !(R[0].every(x => x.v === 'noi') || R.at(-1).every(x => x.v === 'noi') || R.length === 2)) continue; } // chữ đè phải là đầu hoặc cuối câu, không thì sai thứ tự đọc
  const vua = (tieng >= a && tieng <= z) || (b === 'trich' && dai) ? 3 : 1.4;
  for (const f of B.font) for (const [e, E] of Object.entries(K.effect)) {
    if (opt('--effect') && e !== opt('--effect')) continue; if (!E.nhom.includes(K.font[f].net) || (E.chiFont && !E.chiFont.includes(f))) continue; if (E.bo && !E.bo.includes(b)) continue; if (b === 'cot' && e !== 'tron') continue;
    if (!opt('--effect') && !M.fx.includes(e)) continue;
    cand.push({ b, f, e, s: vua + hang(M.bo, b) * 2.4 + hang(M.font, f) * 1.5 + hang(M.fx, e) * 1.3 });
  }
}
cand.sort((p, q) => q.s - p.s); const n = +(opt('--n') || 3), chon = [];
// các phương án phải khác bố cục; sau đó ưu tiên khác effect
while (chon.length < n && cand.length) { const c = cand.filter(c => !chon.some(k => k.b === c.b)).map(c => ({ ...c, s: c.s - chon.filter(k => k.e === c.e).length * .7 - chon.filter(k => k.f === c.f).length * .5 })).sort((p, q) => q.s - p.s)[0] || (opt('--bo-cuc') && cand.find(c => !chon.some(k => k.e === c.e))); if (!c) break; chon.push(c); }
if (!chon.length) { console.error(`No valid combination (${tieng} words, ${y}). Drop a constraint, or shorten the line and move the rest after "//".`); process.exit(1); }
const [w, h] = (opt('--kho') || '1080x1080').split('x').map(Number), dir = opt('--ra') || '.'; fs.mkdirSync(dir, { recursive: true });
const pick = (g, i = 0) => K.font[g].to[i % K.font[g].to.length];
console.log(`${tieng} words · mood: ${M.ten}${doan ? ' (guessed, override with --y)' : ''}`);
chon.forEach((c, i) => {
  const B = K.boCuc[c.b], max = c.b === 'khoi' || c.b === 'don-dong' || c.b === 'cot' ? 2 : c.b === 'trich' ? 3 : tieng <= 3 ? 1 : 2, mk = opt('--mau') || M.mau[(i + (c.e === 'sang' ? 0 : 0)) % M.mau.length], mau = { ...K.mau[mk] }; if (c.b === 'cot' && !mau.them) mau.them = [mau.c1, mau.c2, mau.c1, mau.c3, mau.c2]; if (c.b !== 'cot') delete mau.them;
  const g2 = B.phu?.find(p => M.font.includes(p)) || B.phu?.[0], fonts = { to: pick(c.f, ['serif-thanh', 'khoi-beo', 'khoi-hep'].includes(c.f) && i && c.b !== 'cot' ? i : 0), nho: ['vui', 'yeu'].includes(y) && ['bay', 'so-le'].includes(c.b) ? K.nho.tay : K.nho.sans };
  if (['de', 'trien', 'khoi', 'bang-hieu', 'cot'].includes(c.b)) fonts.nhom = c.e === 'cat' ? K.font['khoi-hep'].to : [...K.font['khoi-hep'].to, ...K.font['khoi-beo'].to, 'yeseva-one'];
  if (g2) fonts.phu = pick(g2, y === 'tet' ? 2 : 0); if (c.b === 'bang-hieu') fonts.to2 = pick(c.f === 'khoi-beo' ? 'co-dien' : 'khoi-beo', 0); if (c.b === 'khoi') fonts.bo = c.e === 'cat' ? [pick(c.f, 2), pick(c.f, 0)] : [pick(c.f), g2 && y !== 'manh' ? pick(g2) : pick(c.f, 1), pick(c.f, 2)]; if (c.b === 'cot') fonts.bo = ['lobster', 'alfa-slab-one', 'big-shoulders-display:300', 'yeseva-one', 'phudu:900', 'style-script', 'big-shoulders-display:800', 'grenze-gotisch:700', 'bungee-inline', 'chonburi', 'paytone-one'];
  const spec = { w, h, ten: `${B.ten} + ${c.e}`, y, layout: c.b, effect: c.e, rows: tach(max), nho, fonts, mau }; if (opt('--anh')) spec.anh = path.relative(dir, opt('--anh'));
  // Vật, bong bóng, vạch trang trí không tự thêm: chấm mù thấy chúng đè chữ và giả làm dấu. Muốn dùng thì ghi "trang" trong JSON.
  const f = path.join(dir, `pa${i + 1}-${c.b}-${c.e}.json`); fs.writeFileSync(f, JSON.stringify(spec, null, 1));
  console.log(`\n${i + 1}. ${f}\n   Layout ${B.ten}: ${B.y}\n   Font ${c.f} (${fonts.to}): ${K.font[c.f].y}\n   Effect ${c.e}: ${K.effect[c.e].y}`);
});

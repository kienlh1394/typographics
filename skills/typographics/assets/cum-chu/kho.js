// Kho lựa chọn: dùng chung cho bộ chọn (node) và bộ dàn (trình duyệt).
// net: 1 = mảnh, 2 = vừa, 3 = đậm. Quyết định effect nào gắn được.
globalThis.KHO = {
  // Ngưỡng đọc được, đo trên 494 cặp tiếng và font (xem references/can-cu.md, mục T1..T7)
  // che: phần mực tối đa bị che của một chữ; ke: tổng của hai chữ liền nhau; khe: bề dày khe quanh lớp trên;
  // cat, song: độ lệch theo bề dày nét; tan: phần chiều cao được làm mờ; mo: độ đậm còn lại ở chỗ mờ nhất; rong/hep: kéo giãn ngang; cao: kéo cao kiểu giữ nét ngang
  nguong: { che: .2, ke: .3, khe: 8, cat: .3, song: .2, tan: .3, mo: .4, rong: 1.3, hep: .92, cao: 1.6 },
  font: {
    'serif-thanh': { net: 2, to: ['playfair-display:400', 'cormorant:700', 'yeseva-one', 'chonburi'], y: 'high stroke contrast, elegant and warm; takes swashes well' },
    'but-long': { net: 3, to: ['lobster', 'pacifico', 'pattaya', 'sansita-swashed:800'], y: 'bold script, friendly, survives outlines and texture' },
    'but-sat': { net: 1, to: ['alex-brush', 'great-vibes', 'style-script', 'birthstone-bounce'], y: 'thin signature, intimate; large sizes only, no outline or wear' },
    'co': { net: 2, to: ['water-brush', 'comforter-brush', 'grechen-fuemen'], y: 'fast brush, emotional, a bit sharp' },
    'khoi-beo': { net: 3, to: ['alfa-slab-one', 'paytone-one', 'bevan', 'rowdies:700'], y: 'heavy and solid, for slogans and signs' },
    'khoi-hep': { net: 3, to: ['big-shoulders-display:800', 'phudu:900', 'anton', 'saira-extra-condensed:800'], y: 'tall and narrow, stacks flush, modern' },
    'co-dien': { net: 2, to: ['fraunces:700', 'vollkorn-sc:700', 'grenze-gotisch:700'], y: 'evokes brush and old print, ceremonial' },
    'tron': { net: 3, to: ['cherry-bomb-one', 'coiny', 'baloo-2:800'], y: 'round and chubby, childlike, fun' },
  },
  nho: { sans: 'be-vietnam-pro:600', tay: 'sriracha' },
  // tieng = [ít nhất, đẹp nhất từ, đẹp nhất đến, nhiều nhất]
  boCuc: {
    'don': { tieng: [1, 1, 2, 3], ten: 'Single', font: ['serif-thanh', 'but-long', 'but-sat', 'co'], y: 'one word is the whole picture, swashes frame it' },
    'bay': { tieng: [2, 2, 4, 6], ten: 'Bay', font: ['serif-thanh'], y: 'stepped lines, swashes hug the group, small text tucks into gaps' },
    'de': { tieng: [2, 2, 5, 6], ten: 'Overlap', font: ['khoi-beo', 'khoi-hep', 'serif-thanh'], phu: ['but-sat', 'co'], y: 'loose script laid over a solid block' },
    'trien': { tieng: [2, 2, 6, 9], ten: 'Seal', font: ['khoi-hep', 'khoi-beo'], y: 'packed square like a stamp, with a side strip' },
    'kep': { tieng: [2, 3, 6, 8], ten: 'Sandwich', font: ['but-long', 'co'], y: 'slanted main line between two small lines; good over photos', canNho: true },
    'so-le': { tieng: [3, 4, 9, 12], ten: 'So le', font: ['serif-thanh', 'co-dien'], phu: ['but-sat'], y: 'big key words, small handwritten connectors, staggered rows' },
    'bang-hieu': { tieng: [4, 6, 12, 16], ten: 'Signboard', font: ['khoi-beo', 'co-dien'], phu: ['but-long'], y: 'one style per row, centred, with arch and ribbon' },
    'khoi': { tieng: [5, 7, 16, 22], ten: 'Block', font: ['khoi-hep', 'khoi-beo', 'serif-thanh'], phu: ['but-long'], y: 'every row the same width, connectors shrunk between two rules' },
    'don-dong': { tieng: [6, 8, 16, 20], ten: 'Crush', font: ['but-long'], phu: ['khoi-beo'], y: 'script lines pressed into one slanted mass' },
    'cot': { tieng: [16, 20, 44, 70], ten: 'Columns', font: ['khoi-hep'], y: 'poems or lyrics in equal columns, one font per group' },
    'trich': { tieng: [12, 16, 60, 110], ten: 'Pull', font: ['serif-thanh', 'khoi-hep'], y: '2 to 6 words become the picture, the rest a small paragraph', canNho: true },
  },
  // net = nét mỏng nhất chịu được (px ở khổ 1080); nhom = loại nét font hợp
  effect: {
    'tron': { net: 2, nhom: [1, 2, 3], y: 'flat ink, the letterforms speak' },
    'vien-kep': { net: 16, nhom: [3], y: 'layered sticker outline', bo: ['don-dong', 'kep', 'don', 'de'] },
    'dun': { net: 14, nhom: [3], y: 'extruded block, loud, sales', bo: ['khoi', 'trien', 'don-dong', 'don'] },
    'gach-bong': { net: 11, nhom: [2, 3], y: 'hatched shadow, old print', bo: ['bang-hieu', 'khoi', 'trien', 'de'] },
    'mon': { net: 11, nhom: [2, 3], y: 'worn ink, nostalgic', bo: ['bang-hieu', 'khoi', 'trien', 'so-le', 'don'] },
    'phan': { net: 9, nhom: [2, 3], y: 'dry chalk, raw, schoolroom', bo: ['kep', 'don', 'bang-hieu', 'don-dong'] },
    'nhu-vang': { net: 4, nhom: [1, 2, 3], y: 'gold foil across the group; festive, premium', bo: ['bay', 'trien', 'don', 'de', 'so-le', 'bang-hieu'] },
    'sang': { net: 3, nhom: [1, 2], y: 'glow around strokes; night, longing, music', bo: ['don', 'bay', 'kep', 'so-le', 'de'] },
    'suong': { net: 4, nhom: [2, 3], y: 'letters partly fade into the ground; distance, mist', bo: ['bay', 'so-le', 'don', 'trich'] },
    'song': { net: 12, nhom: [3], chiFont: ['khoi-hep', 'khoi-beo', 'tron'], y: 'rippled like a water reflection', bo: ['khoi', 'trien', 'don', 'cot'] },
    'cat': { net: 14, nhom: [3], chiFont: ['khoi-hep'], y: 'sliced and shifted; break, speed, defiance', bo: ['khoi', 'trien', 'don'] },
  },
  // Thông điệp: xếp theo thứ tự ưu tiên
  thongDiep: {
    'nho': { ten: 'longing, sadness', bo: ['bay', 'so-le', 'don', 'trich', 'kep', 'cot'], font: ['serif-thanh', 'but-sat', 'co'], fx: ['sang', 'suong', 'tron'], mau: ['dem', 'lam'], tuKhoa: 'nhớ buồn xa quên chia tay cũ một mình người ấy mưa khóc lỡ' },
    'yeu': { ten: 'love, tenderness', bo: ['bay', 'don', 'de', 'so-le', 'kep', 'don-dong'], font: ['serif-thanh', 'but-sat', 'but-long'], fx: ['tron', 'sang', 'nhu-vang', 'vien-kep'], mau: ['hong', 'dem'], tuKhoa: 'yêu thương em anh cưới hẹn tim hôn mình' },
    'vui': { ten: 'fun, everyday', bo: ['don-dong', 'de', 'khoi', 'kep', 'don'], font: ['but-long', 'tron', 'khoi-beo'], fx: ['vien-kep', 'dun', 'tron'], mau: ['chanh', 'cam'], tuKhoa: 'vui cười chơi đời kệ xong lên đi nào hè ăn' },
    'tet': { ten: 'holiday, greetings', bo: ['trien', 'de', 'bay', 'so-le', 'bang-hieu', 'khoi'], font: ['khoi-hep', 'serif-thanh', 'co-dien', 'khoi-beo'], fx: ['nhu-vang', 'tron', 'gach-bong'], mau: ['tet'], tuKhoa: 'tết xuân chúc mừng năm mới lộc an khang sum vầy đoàn viên' },
    'hoai-co': { ten: 'nostalgia, places', bo: ['bang-hieu', 'khoi', 'so-le', 'trien', 'cot'], font: ['khoi-beo', 'co-dien', 'serif-thanh'], fx: ['mon', 'gach-bong', 'phan'], mau: ['giay', 'reu'], tuKhoa: 'huế hà nội sài gòn đà lạt phố quê xưa cà phê phở xứ' },
    'manh': { ten: 'bold, call to action', bo: ['khoi', 'trien', 'de', 'don', 'don-dong'], font: ['khoi-hep', 'khoi-beo'], fx: ['dun', 'cat', 'tron'], mau: ['cam', 'den'], tuKhoa: 'giảm sale nhanh mạnh ngay đừng dám thắng bứt phá tăng miễn phí' },
    'tho': { ten: 'poetry, nature', bo: ['cot', 'so-le', 'bay', 'trich', 'khoi', 'kep'], font: ['serif-thanh', 'khoi-hep', 'co'], fx: ['tron', 'song', 'suong'], mau: ['lam', 'reu'], tuKhoa: 'thu gió nước mây trăng biển sóng lá sông trời hoa núi mùa' },
  },
  // nen: [kiểu nền, màu nền, màu nền 2], c1 chính, c2 phụ, c3 điểm / bóng
  mau: {
    dem: { nen: ['quang', '#08080b', '#4a2f22'], c1: '#ffffff', c2: '#e9c9a0', c3: '#ff9d5c' },
    lam: { nen: ['phang', '#17232b', '#22343f'], c1: '#eee6d8', c2: '#e98a63', c3: '#7796a3', them: ['#e98a63', '#7796a3', '#7a74ad', '#b7a282', '#eee6d8'] },
    hong: { nen: ['quang', '#4d1426', '#8e2f48'], c1: '#fff0e8', c2: '#ffb7a8', c3: '#2c0914' },
    chanh: { nen: ['phang', '#f4c430', '#f4c430'], c1: '#fffdf2', c2: '#e2401f', c3: '#1b1a17' },
    cam: { nen: ['tia', '#e8431f', '#f0552c'], c1: '#fff6df', c2: '#ffd23f', c3: '#3a0d06' },
    tet: { nen: ['vay', '#7c181a', '#5e0f12'], c1: '#f6cf7c', c2: '#fff3da', c3: '#d8392b' },
    giay: { nen: ['giay', '#ddc9a0', '#ddc9a0'], c1: '#7d2016', c2: '#1f4a45', c3: '#b98a3d' },
    reu: { nen: ['giay', '#43314e', '#4a7f70'], c1: '#e6dfb4', c2: '#eebf3b', c3: '#6fc3a0' },
    den: { nen: ['phang', '#0c0c0d', '#0c0c0d'], c1: '#ffffff', c2: '#ff4326', c3: '#ff4326' },
  },
  vat: { la: ['lá'], hoa: ['hoa', 'xuân', 'đào', 'mai'], trang: ['trăng'], buom: ['bướm'], tim: ['tim', 'cưới'] },
  // câu không có dấu tiếng Việt và có từ tiếng Anh thì dùng bảng tiếng Anh: "to", "do", "an", "me" là hai thứ khác nhau ở hai tiếng
  en: { hu: 'a an the of to in on at and or but is are was be been am for with from by as it its my your our their his her this that these those i we you they me us so than then just will can not do does very too into over under'.split(' '),
    tuKhoa: { nho: 'miss missing remember gone lost alone goodbye rain tears distance', yeu: 'love you heart darling together kiss wedding sweet', vui: 'fun happy laugh play party weekend snack nap lazy yay', tet: 'christmas holiday new year merry cheers wishes celebrate birthday', 'hoai-co': 'vintage old town home since classic coffee bakery market est', manh: 'now sale off free go never stop win fast bold start', tho: 'moon sea sky river flower mountain wind autumn spring night' } },
  hu: 'là mà và của có cho thì với ở đã đang sẽ cũng như để từ những các một mấy vẫn rồi cứ phải nơi khi trong ngoài về cuối đầu qua trên dưới vì nên thôi không chỉ còn theo'.split(' '),
};

// ---------- HOA hay thường ----------
// Luật đếm từ ảnh mẫu (references/can-cu.md, mục H). Hỏi theo thứ tự, gặp câu đúng đầu tiên thì dừng.
// h: HOA = hoa hết, Tung = hoa đầu từng tiếng, Dau = hoa chữ đầu cụm, thuong = thường hết
KHO.nhomFont = id => Object.entries(KHO.font).find(([, v]) => v.to.some(t => t.split(':')[0] === id.split(':')[0]))?.[0] || 'khac';
KHO.chonHoa = ({ t, font, vai = 'to', layout, dau, rieng, y, len = 1 }) => {
  const g = KHO.nhomFont(font), cau = vi => ({ h: rieng || dau ? 'Dau' : 'thuong', vi });
  if (/phudu|bungee|sigmar|vollkorn/.test(font)) return { h: 'HOA', vi: 'this font only has capitals' };
  if (['khoi-hep', 'khoi-beo'].includes(g)) return { h: 'HOA', vi: 'block font: capitals in 41 of 48 reference groups' };
  if (g === 'tron') return { h: 'thuong', vi: 'round fonts keep their lowercase shapes' };
  if (/grenze/.test(font)) return { h: 'Dau', vi: 'blackletter is hard to read in all caps' };
  if (g === 'but-sat' && vai === 'noi' && layout !== 'de' && !t.includes(' ')) return cau('single connector mid-sentence: lowercase, a capital would break the sentence');
  if (g === 'but-sat') return t.split(' ').length >= 3 || (len >= 5 && ['so-le', 'don-dong'].includes(layout)) ? cau('long signature script (3+ words or several rows): sentence case') : { h: 'Tung', vi: 'signature script: capitalise each word for flourishes' };
  if (['but-long', 'co'].includes(g)) return y === 'tet' ? { h: 'Tung', vi: 'bold script greeting: capitalise each word' } : cau('bold script: the joins live in lowercase');
  if (vai === 'noi' && ['de', 'trien', 'bang-hieu', 'khoi'].includes(layout)) return { h: 'HOA', vi: 'small printed connector inside a block: capitals make a flat band' };
  if (vai === 'noi') return cau('small printed connector: lowercase, a capital would break the sentence');
  if (['de', 'trien', 'bang-hieu', 'khoi'].includes(layout)) return { h: 'HOA', vi: 'serif as a block or base layer: capitals give flat edges' };
  if (y === 'tet') return { h: 'Tung', vi: 'serif holiday greeting: capitalise each word' };
  return cau('serif: sentence case, ascenders and descenders interlock');
};
KHO.doiHoa = (t, h) => h === 'HOA' ? t.toLocaleUpperCase('vi') : h === 'Tung' ? t.normalize('NFC').split(' ').map(w => w === w.toLocaleUpperCase('vi') ? w : w[0].toLocaleUpperCase('vi') + w.slice(1).toLocaleLowerCase('vi')).join(' ') : h === 'nguyen' ? t : (s => h === 'Dau' ? s[0].toLocaleUpperCase('vi') + s.slice(1) : s)(t.normalize('NFC').split(' ').map((w, i) => i && w[0] !== w[0].toLowerCase() && w !== w.toUpperCase() ? w : w.toLocaleLowerCase('vi')).join(' '));

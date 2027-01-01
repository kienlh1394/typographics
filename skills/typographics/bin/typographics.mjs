#!/usr/bin/env node
// typographics "text" [options]          -> three layouts, rendered
// typographics layout "text" [options]   -> three JSON specs only
// typographics kinetic reel.json out.mp4 -> kinetic typography from a beat-by-beat spec
// typographics render spec.json out.png  -> PNG, MP4 or transparent layers
import { execFileSync } from 'child_process'; import path from 'path'; import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url)), script = n => path.join(here, '..', 'scripts', n);
const MOOD = { longing: 'nho', love: 'yeu', fun: 'vui', holiday: 'tet', nostalgic: 'hoai-co', bold: 'manh', poetic: 'tho' };
const LAYOUT = { single: 'don', stepped: 'bay', overlap: 'de', seal: 'trien', sandwich: 'kep', staggered: 'so-le', signboard: 'bang-hieu', block: 'khoi', slanted: 'don-dong', columns: 'cot', 'pull-quote': 'trich' };
const EFFECT = { flat: 'tron', sticker: 'vien-kep', extruded: 'dun', hatched: 'gach-bong', worn: 'mon', chalk: 'phan', gold: 'nhu-vang', glow: 'sang', mist: 'suong', ripple: 'song', sliced: 'cat' };
const PALETTE = { night: 'dem', slate: 'lam', rose: 'hong', lemon: 'chanh', orange: 'cam', festive: 'tet', paper: 'giay', moss: 'reu', black: 'den' };
const VALUE = { '--y': MOOD, '--bo-cuc': LAYOUT, '--effect': EFFECT, '--mau': PALETTE }; // English value -> core id; core ids still work
const NAME = { '--mood': '--y', '--tone': '--y', '--out': '--ra', '-o': '--ra', '--size': '--kho', '--image': '--anh', '--layout': '--bo-cuc', '--palette': '--mau', '--count': '--n' };

const HELP = `typographics "*Stay* ~a~ *little* | *longer*" --mood love -o out

Commands
  typographics kinetic <reel.json> <out.mp4|out.png> [--fps 30] [--at seconds]
                                          animate scenes, see examples/kinetic-*.json
  typographics "text" [options]           propose 3 layouts and render them
  typographics layout "text" [options]    propose 3 layouts (JSON only)
  typographics render <spec.json> <out.png|out.mp4|out.lop.json> [--fps 30]

Options
  --mood <longing|love|fun|holiday|nostalgic|bold|poetic>
  -o, --out <folder>      output folder (default: out)
  --size <WxH>            canvas (default: 1080x1080)
  --image <file>          photo background
  --layout <${Object.keys(LAYOUT).join('|')}>
  --effect <${Object.keys(EFFECT).join('|')}>
  --palette <${Object.keys(PALETTE).join('|')}>
  --count <n>             how many layouts (default: 3)
  --format <png|mp4|layers>   what the one-line command renders (default: png)

Marks in the text: *key word*  ~connector~  | new row  // small secondary line`;

const run = (file, args, capture) => execFileSync(process.execPath, [script(file), ...args], capture ? { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] } : { stdio: 'inherit' });
const argv = process.argv.slice(2);
if (!argv.length || argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(argv.length ? 0 : 2); }

try {
  if (argv[0] === 'render') run('render.mjs', argv.slice(1));
  else if (argv[0] === 'kinetic') run('kinetic.mjs', argv.slice(1));
  else {
    const only = argv[0] === 'layout' || argv[0] === 'propose', rest = only ? argv.slice(1) : argv.slice();
    let format = 'png'; const f = rest.indexOf('--format'); if (f >= 0) format = rest.splice(f, 2)[1];
    const ext = { png: '.png', mp4: '.mp4', layers: '.lop.json' }[format];
    if (!ext) { console.error('--format must be png, mp4 or layers'); process.exit(2); }
    if (!rest[0] || rest[0].startsWith('-')) { console.error('Put the text first. Run with --help for examples.'); process.exit(2); }
    const args = rest.map(a => NAME[a] || a);
    args.forEach((a, i) => { const map = VALUE[a], v = args[i + 1]; if (!map) return; if (!map[v] && !Object.values(map).includes(v)) { console.error(`Unknown value "${v}". Use one of: ${Object.keys(map).join(', ')}`); process.exit(2); } args[i + 1] = map[v] || v; });
    if (!args.includes('--ra')) args.push('--ra', 'out');
    const log = run('chon.mjs', args, true); process.stdout.write(log);
    if (!only) for (const [, spec] of log.matchAll(/^\d+\. (.+\.json)$/gm)) run('render.mjs', [spec, spec.replace(/\.json$/, ext)]);
  }
} catch (e) { process.exit(e.status || 1); }

#!/usr/bin/env node
// typographics "text" [options]          -> three layouts, rendered
// typographics layout "text" [options]   -> three JSON specs only
// typographics kinetic "line" "line"     -> kinetic typography, one scene per argument
// typographics kinetic reel.json out.mp4 -> the same, from a beat-by-beat spec
// typographics render spec.json out.png  -> PNG, MP4 or transparent layers
import { execFileSync } from 'child_process'; import path from 'path'; import { fileURLToPath } from 'url'; import fs from 'fs';
import { compose, PRESETS, PALETTES } from './compose.mjs';
import { MOOD, LAYOUT, EFFECT, PALETTE, isEnglish, toCore, fromCore, manifest } from './names.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), script = n => path.join(here, '..', 'scripts', n);
const VALUE = { '--y': MOOD, '--bo-cuc': LAYOUT, '--effect': EFFECT, '--mau': PALETTE }; // English value -> core id; core ids still work
const NAME = { '--mood': '--y', '--tone': '--y', '--out': '--ra', '-o': '--ra', '--size': '--kho', '--image': '--anh', '--layout': '--bo-cuc', '--palette': '--mau', '--count': '--n' };

const HELP = `typographics "*Lorem* ~et~ | *ipsum* ~in~ | *dolor*" --mood love -o out

Commands
  typographics kinetic "line" ["line" ...] [-o out.mp4]
                                          kinetic video, one scene per argument
  typographics kinetic <reel.json> <out.mp4|out.png> [--fps 30] [--at seconds]
                                          render an edited spec, see examples/
  typographics "text" [options]           propose 3 layouts and render them
  typographics layout "text" [options]    propose 3 layouts (JSON only)
  typographics render <spec.json> <out.png|out.mp4|out.layers.json> [--fps 30]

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

Marks in the text: *key word*  ~connector~  | new row  // small secondary line

Kinetic scenes
  "first phrase | second phrase"   phrases of one scene
  "preset: phrase | phrase"        presets: ${PRESETS.join(', ')}
  "lorem [ipsum/dolor/sit] amet"   rolling words
  "LOREM > MOREL"                  letters rearrange
  "lorem {arrow} ipsum"            icons: arrow star sparkle heart bolt eyes dot
  --palette <${Object.keys(PALETTES).join('|')}>   --size <WxH, default 1920x1080>   --spec <file.json to keep>   --fps   --at`;

function kinetic(args) {
  if (args[0]?.endsWith('.json')) return run('kinetic.mjs', args);
  const opt = { palette: 'earth', out: 'out/kinetic.mp4' }, lines = [], pass = [], known = { '-o': 'out', '--out': 'out', '--palette': 'palette', '--size': 'size', '--spec': 'spec' };
  for (let i = 0; i < args.length; i++) { const a = args[i]; if (known[a]) opt[known[a]] = args[++i]; else if (a === '--fps' || a === '--at') pass.push(a, args[++i]); else if (a.startsWith('-')) { console.error(`Unknown option ${a}. Run with --help.`); process.exit(2); } else lines.push(a); }
  if (!lines.length) { console.error('Give at least one line of text. Run with --help for examples.'); process.exit(2); }
  if (!PALETTES[opt.palette]) { console.error(`Unknown palette "${opt.palette}". Use one of: ${Object.keys(PALETTES).join(', ')}`); process.exit(2); }
  const [width, height] = (opt.size || '1920x1080').split('x').map(Number); if (!(width > 0 && height > 0)) { console.error('--size looks like 1920x1080'); process.exit(2); }
  const out = /\.(mp4|png)$/.test(opt.out) ? opt.out : path.join(opt.out, 'kinetic.mp4'), file = opt.spec || out.replace(/\.(mp4|png)$/, '.json');
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); const spec = compose(lines, { palette: opt.palette, width, height }); fs.writeFileSync(file, JSON.stringify(spec, null, 1));
  spec.scenes.forEach((s, i) => console.log(`scene ${i + 1}: ${s.preset}, ${s.duration}s`)); console.log('spec ' + file);
  run('kinetic.mjs', [file, out, ...pass]);
}

const run = (file, args, capture) => execFileSync(process.execPath, [script(file), ...args], capture ? { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] } : { stdio: 'inherit' });
// Specs and manifests are written with the public names; the core reads its own, so translate on the way in and out.
function render(input, output, more = []) {
  let file = input, temp, out = output; const layers = output?.endsWith('.layers.json');
  if (input?.endsWith('.json')) { const spec = JSON.parse(fs.readFileSync(input, 'utf8')); if (isEnglish(spec)) { file = temp = path.join(path.dirname(input), `.${path.basename(input, '.json')}-${process.pid}.core.json`); fs.writeFileSync(temp, JSON.stringify(toCore(spec))); } }
  if (layers) out = output.replace(/\.layers\.json$/, '.lop.json');
  try {
    run('render.mjs', [file, out, ...more].filter(a => a !== undefined));
    if (layers) { const m = manifest(JSON.parse(fs.readFileSync(out, 'utf8'))), dir = path.dirname(output); for (const k of m.layers) { const name = k.file.replace(/-lop(\d+)\.webp$/, '-layer-$1.webp'); fs.renameSync(path.join(dir, k.file), path.join(dir, name)); k.file = name; } fs.writeFileSync(output, JSON.stringify(m, null, 1)); fs.unlinkSync(out); console.log('manifest ' + output); }
  } finally { if (temp) fs.rmSync(temp, { force: true }); }
}
const argv = process.argv.slice(2);
if (!argv.length || argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(argv.length ? 0 : 2); }

try {
  if (argv[0] === 'render') render(argv[1], argv[2], argv.slice(3));
  else if (argv[0] === 'kinetic') kinetic(argv.slice(1));
  else {
    const only = argv[0] === 'layout' || argv[0] === 'propose', rest = only ? argv.slice(1) : argv.slice();
    let format = 'png'; const f = rest.indexOf('--format'); if (f >= 0) format = rest.splice(f, 2)[1];
    const ext = { png: '.png', mp4: '.mp4', layers: '.layers.json' }[format];
    if (!ext) { console.error('--format must be png, mp4 or layers'); process.exit(2); }
    if (!rest[0] || rest[0].startsWith('-')) { console.error('Put the text first. Run with --help for examples.'); process.exit(2); }
    const args = rest.map(a => NAME[a] || a);
    args.forEach((a, i) => { const map = VALUE[a], v = args[i + 1]; if (!map) return; if (!map[v] && !Object.values(map).includes(v)) { console.error(`Unknown value "${v}". Use one of: ${Object.keys(map).join(', ')}`); process.exit(2); } args[i + 1] = map[v] || v; });
    if (!args.includes('--ra')) args.push('--ra', 'out');
    let log = run('chon.mjs', args, true); const specs = [];
    for (const [, old] of log.matchAll(/^\d+\. (.+\.json)$/gm)) { const s = fromCore(JSON.parse(fs.readFileSync(old, 'utf8'))), name = path.join(path.dirname(old), `option-${specs.length + 1}-${s.layout}-${s.effect}.json`); fs.writeFileSync(name, JSON.stringify(s, null, 1)); fs.unlinkSync(old); log = log.replace(old, () => name); specs.push(name); }
    process.stdout.write(log); if (!only) for (const spec of specs) render(spec, spec.replace(/\.json$/, ext));
  }
} catch (e) { process.exit(e.status || 1); }

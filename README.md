# typographics

**Kinetic typography from plain text: words that move, make room for each other and keep every accent.**
English, accented Latin and Vietnamese. Real open-source fonts, rendered in your own browser. No invented letters, no broken diacritics.

![I can resist everything except temptation. Oscar Wilde](docs/covers/wilde.gif)

| | |
|---|---|
| ![The only thing we have to fear is fear itself. Franklin D. Roosevelt](docs/covers/roosevelt.gif) | ![I think, therefore I am. René Descartes](docs/covers/descartes.gif) |
| ![I came, I saw, I conquered. Julius Caesar](docs/covers/caesar.gif) | ![To be, or not to be, that is the question. William Shakespeare](docs/covers/shakespeare.gif) |

```bash
# a kinetic video from plain lines, one scene per line
npx github:kienlh1394/typographics kinetic "Lorem ipsum | dolor sit amet" "magna [aliqua/veniam/nostrud] enim" "DOLOR > LORDO" -o out/reel.mp4

# a lettering lockup from one line
npx github:kienlh1394/typographics "*Lorem* ~et~ | *ipsum* ~in~ | *dolor*" --mood love -o out

# the animated quote above, as a video
git clone https://github.com/kienlh1394/typographics && cd typographics/skills/typographics
node bin/typographics.mjs kinetic examples/quotes/wilde.json out/wilde.mp4
```

## Why not AI image generators?

- **Spelling you can trust.** Image models can misspell words and mangle accents like `ế`, `ữ`, `ọ`. Here every letter is a glyph from a real font.
- **Layers, not a flat picture.** Export one transparent image per word, with its position and entry time, ready for Remotion or any video editor.

  ![A lockup separating into transparent layers](docs/layers.gif)

- **Local and free to run.** No image API, no credits. After the first run has downloaded the fonts, rendering happens on your machine.

## How it works

### Type lines, get scenes

Each argument is one scene. A preset is picked from the shape of the line, or you name it: `"tracking: TEMPOR"`.

![Presets with lorem ipsum in Vietnamese, plain Latin and accented Latin](docs/presets.gif)

| In a line | What happens |
|---|---|
| `first \| second` | two or more phrases share the scene and make room for each other |
| `magna [aliqua/veniam/nostrud] enim` | one slot rolls through a list (text rotator) |
| `DOLOR > LORDO` | shared letters fly to their new places (morph) |
| `lorem {arrow} ipsum` | an animated inline icon: `arrow` `star` `sparkle` `heart` `bolt` `eyes` `dot` |
| a long sentence | wraps into stacked rows that arrive one by one |

Presets: `title` `stack` `rotate-column` `pill` `marquee` `text-on-path` `tracking` `bulge` `elongation` `morph` `text-rotator` `paragraph`. Palettes: `earth` `mono` `pastel`. Vertical video: `--size 1080x1920`. The command also saves the JSON spec next to the video, so you can adjust any beat and render it again.

### Kinetic scenes

**Every beat is a complete layout, and motion is the path between two layouts.** A phrase enters large, then shrinks, moves or turns into a column when the next one arrives. You describe where each phrase sits on each beat; the engine fits the text to its real ink and animates the change.

![Seven kinetic typography scenes in English, accented Latin and Vietnamese placeholder text](docs/demo.gif)

The same scenes work with accents. Top to bottom: plain Latin, accented Latin, Vietnamese. All three are lorem ipsum.

![The same scenes in plain Latin, accented Latin and Vietnamese](docs/scripts.jpg)

Nine layer types: text, pill, marquee, text on a path, elongation, bulge, morph, text rotator and shape. They move with keyframes, tracking, staggered letters, camera moves and scene transitions, including zoom-through. The reasoning behind them is in [kinetic.md](skills/typographics/references/kinetic.md).

### Lettering lockups

One line in, three different layouts out. Each comes with the reason it was picked and an editable JSON spec.

![One input line and the three layouts proposed for it](docs/options.jpg)

Rules based on line length, mood and font choose the layouts, set capitals or lowercase for each word, and keep overlaps away from diacritics. The numbers behind those rules, including what did not work, are in [evidence.md](skills/typographics/references/evidence.md).

![Sample lockups](docs/gallery.jpg)

Mark up the line to steer the result:

| Mark | Meaning |
|---|---|
| `*word*` | key word, drawn large |
| `~word~` | connector, drawn small |
| `\|` | new row |
| `// text` | small secondary line |

## Use as a Claude Skill

```bash
git clone https://github.com/kienlh1394/typographics
mkdir -p ~/.claude/skills
cp -r typographics/skills/typographics ~/.claude/skills/
```

Then ask Claude: *"Make a kinetic typography clip for these four lines"* or *"Make a lettering design for this quote and export layers"*. Claude plans the beats, renders and checks the result.

## Use as a Standalone CLI

No Claude needed.

```bash
# text to three PNGs
npx github:kienlh1394/typographics "*Amet* ~ut~ *elit* | *tempor*" --mood fun -o out

# the same, as animated MP4 or transparent layers
npx github:kienlh1394/typographics "*Amet* ~ut~ *elit* | *tempor*" --mood fun --format mp4 -o out
npx github:kienlh1394/typographics "*Amet* ~ut~ *elit* | *tempor*" --mood fun --format layers -o out
```

Use the `github:` prefix. The plain npm name `typographics` belongs to an unrelated package.

To edit a layout before rendering, clone the repository and run the two steps separately:

```bash
node skills/typographics/bin/typographics.mjs layout "*Lorem* ~et~ | *ipsum* ~in~ | *dolor*" --mood love -o out
node skills/typographics/bin/typographics.mjs render out/<spec>.json out/final.png
```

| Option | Values |
|---|---|
| `--mood` | `longing` `love` `fun` `holiday` `nostalgic` `bold` `poetic` |
| `-o`, `--out` | output folder (default `out`) |
| `--format` | `png` (default), `mp4`, `layers` |
| `--size` | canvas, for example `1080x1920` |
| `--image` | photo background |
| `--layout`, `--effect`, `--palette`, `--count` | force a choice; run `--help` for the lists |

**Requirements:** Node 18 or later; Edge, Chrome or Playwright Chromium; ffmpeg for MP4. Fonts and Node packages are downloaded on first run.

Install ffmpeg with one line (PNG and layer output work without it):

```bash
winget install Gyan.FFmpeg    # Windows, then open a new terminal
brew install ffmpeg           # macOS
sudo apt install ffmpeg       # Linux (Debian, Ubuntu)
```

Check everything before the first render:

```bash
npx github:kienlh1394/typographics doctor
```

`doctor` checks the Node.js version, a browser and ffmpeg, and prints the install command for anything missing. It exits with code 1 if something is missing.

## Roadmap & Current Scope

Built and tested on Windows. Help is welcome on any of these:

- [x] Kinetic scenes, PNG, MP4 and transparent layer export on Windows
- [x] English, accented Latin and Vietnamese input
- [x] Build a kinetic video straight from plain lines on the command line
- [x] Vertical and square kinetic output
- [ ] Sync beats to an audio file
- [ ] Test on macOS
- [ ] Test on Linux
- [ ] Capitalisation rules checked for English (current ones come from Vietnamese lettering)
- [ ] Readability tests with human readers (so far: OCR and vision models)
- [ ] Audio in MP4 output
- [x] Standard typography and motion design terms in the CLI and JSON files
- [ ] English names inside the source code of the lockup engine

Tried it on macOS or Linux? [Open an issue](https://github.com/kienlh1394/typographics/issues/new) with your OS, Node version and the output, even if everything worked.

## Licences

Code: MIT. Fonts are not included; they are installed from [Fontsource](https://fontsource.org) under their own licences (mostly SIL OFL 1.1).

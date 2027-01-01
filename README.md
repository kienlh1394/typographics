# typographics

A Claude skill that turns a short line of English or Vietnamese into a hand-lettering style lockup: interlocked rows, swashes, overlapping layers, mixed fonts. It runs in your own machine's browser. No image generation models are used; every letter comes from an open-source font, so the spelling is exactly what you typed.

![Sample lockups](docs/gallery.jpg)

## What it does

- Proposes three different layouts for a line, with the reason for each choice.
- Decides capitals or lowercase from the font and the role of each word.
- Overlaps, slices and fades letters within measured limits, and keeps Vietnamese diacritics untouched.
- Renders PNG, animated MP4, or one transparent layer per word with timing for video editors.

## Install

Copy the skill folder into your skills directory, then ask Claude for a lettering design.

```bash
git clone https://github.com/kienlh1394/typographics
cp -r typographics/skills/typographics ~/.claude/skills/
```

Requirements: Node 18 or later; Edge, Chrome or Playwright Chromium; ffmpeg for MP4. Node packages and fonts are downloaded on first run.

## Use without Claude

```bash
cd skills/typographics
node scripts/chon.mjs "*Stay* ~a~ *little* | *longer*" --y yeu --ra out
node scripts/render.mjs out/pa1-*.json out/pa1.png
```

## Limits

- Readability thresholds come from OCR and vision-model tests, not from human readers. See [evidence](skills/typographics/references/evidence.md).
- The capitalisation rule was derived from Vietnamese lettering; it has not been validated for English.
- Tested on Windows. Linux and macOS are untested.
- MP4 output has no audio.
- Script names, option names and code comments are in Vietnamese (`chon` = choose, `bo-cuc` = layout, `ra` = output folder).

## Licences

Code: MIT. Fonts are not included in this repository; they are installed from [Fontsource](https://fontsource.org) under their own licences (mostly SIL OFL 1.1).

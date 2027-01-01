---
name: typographics
description: Make kinetic typography videos (words that move and re-arrange beat by beat) and typographic lockups (hand-lettering style word art) from English, accented Latin or Vietnamese text, for posters, social posts, quotes, greetings, stickers and video keywords. Renders PNG, MP4 or transparent per-word layers and checks Vietnamese diacritics. Use when the user asks for typography, lettering, a text lockup, kinetic type, a quote design, keyword overlays, "chữ cho đẹp", "cụm chữ" or "typo Tết". Not for designing fonts or laying out long documents.
---

# Typographics: the words are the picture

Goal: the reader gets the message in one second and the arrangement looks deliberate. Letters are shaped, interlocked and layered, not just placed on a background.

## Moving or still?

- **Several lines, a script, lyrics or "kinetic typography"**: read `references/kinetic.md` and plan the beats. Draft with `node bin/typographics.mjs kinetic "line one | part two" "line two" -o out/reel.mp4` (one scene per argument; `--help` lists presets, rolling words, morph and icons), then edit the saved JSON and render with `node bin/typographics.mjs kinetic out/reel.json out/reel.mp4`. Check a frame in the middle of every beat (`--at 2.5` with a `.png` output).
- **One line, a poster or a keyword**: follow the workflow below.

## Workflow for a lockup

1. **Settle the brief.** The text, the mood, the canvas, still or animated, photo background or not. Pick a default for anything missing and say so. Never invent dates, numbers or names.
2. **Read `references/matrix.md`**: how text length, layout, font, case, layering and effect depend on each other.
3. **Mark up the line** by meaning. The scripts cannot do this well:
   `|` new row, `*key word*`, `~connector~`, `//` small secondary text.
4. **Get three options:**
   ```bash
   node bin/typographics.mjs layout "*Lorem* ~et~ | *ipsum* ~in~ | *dolor* // sit amet" --mood fun -o out
   ```
   `--mood`: `longing`, `love`, `fun`, `holiday`, `nostalgic`, `bold`, `poetic`.
   Force choices with `--layout`, `--effect`, `--palette` (values: `--help`), `--size 1080x1920`, `--image bg.jpg`, `--count`. Without `layout`, the same command also renders all three.
   Each option is an editable JSON spec, printed with its reasons.
5. **Render all three** (safe to run in parallel):
   ```bash
   node bin/typographics.mjs render out/option-1-....json out/option-1.png
   node bin/typographics.mjs render out/option-1-....json out/option-1.mp4 --fps 30
   node bin/typographics.mjs render out/option-1-....json out/option-1.layers.json
   ```
   `.layers.json` writes one transparent image per word and swash, with position and entry time, for Remotion or a video editor.
   The script prints why each word got its case, how much any letter is covered, and warnings. Do not deliver while a warning remains.
6. **Look at the image.** Read it aloud in the order your eye moves: is it still the sentence? Squint: is it one shape? Check every diacritic. Fix by editing the JSON (`rows`, `fonts`, `palette`, `effect`, `case`, `rotation`, `gap`) and rendering again.
7. **Deliver three options**, one sentence each on the mood and where it fits.

Several lockups on one sheet: `{ "width", "height", "palette", "lockups": [spec, spec, ...] }`.

## References

- `references/matrix.md`: the decisions. Read for every lockup.
- `references/evidence.md`: what each threshold rests on, with numbers, and what has not been tested.

## Writing your own HTML

Only when the layout engine cannot express the idea.

- Set the canvas with `<body data-w="1080" data-h="1350">`.
- Put `data-level="1|2|3"` on text blocks so they are checked. Add `data-bleed` for intentional overflow and `data-overlap` for intentional overlap.
- Video: define `window.DURATION` (seconds) and `window.seek(t)`. Derive every state from `t`; CSS animations and timers are not reproducible frame by frame.
- Split by word or line. If you must split characters, use `text.normalize('NFC')` and `Intl.Segmenter` so marks stay with their letters.

MP4 output has no audio.

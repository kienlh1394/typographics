---
name: typographics
description: Turn a short line of Vietnamese or English into a typographic lockup (hand-lettering style word art) where the text is the picture, for posters, social posts, quotes, greetings, stickers and video keywords. Renders PNG, MP4 or transparent per-word layers and checks Vietnamese diacritics. Use when the user asks for typography, lettering, a text lockup, kinetic type, a quote design, keyword overlays, "chữ cho đẹp", "cụm chữ" or "typo Tết". Not for designing fonts or laying out long documents.
---

# Typographics: the words are the picture

Goal: the reader gets the message in one second and the arrangement looks deliberate. Letters are shaped, interlocked and layered, not just placed on a background.

## Workflow

1. **Settle the brief.** The text, the mood, the canvas, still or animated, photo background or not. Pick a default for anything missing and say so. Never invent dates, numbers or names.
2. **Read `references/matrix.md`**: how text length, layout, font, case, layering and effect depend on each other.
3. **Mark up the line** by meaning. The scripts cannot do this well:
   `|` new row, `*key word*`, `~connector~`, `//` small secondary text.
4. **Get three options:**
   ```bash
   node scripts/chon.mjs "*Nap* *first* | ~and~ *worry* | *later* // Sunday rules" --y vui --ra out
   ```
   `--y` mood: `nho` longing, `yeu` love, `vui` fun, `tet` holiday, `hoai-co` nostalgic, `manh` bold, `tho` poetic.
   Force choices with `--bo-cuc` (layout), `--effect`, `--mau` (palette), `--kho 1080x1920` (canvas), `--anh bg.jpg` (photo), `--n` (count).
   Each option is an editable JSON spec, printed with its reasons.
5. **Render all three** (safe to run in parallel):
   ```bash
   node scripts/render.mjs out/pa1-....json out/pa1.png
   node scripts/render.mjs out/pa1-....json out/pa1.mp4 --fps 30
   node scripts/render.mjs out/pa1-....json out/pa1.lop.json
   ```
   `.lop.json` writes one transparent image per word and swash, with position and entry time, for Remotion or a video editor.
   The script prints why each word got its case, how much any letter is covered, and warnings. Do not deliver while a warning remains.
6. **Look at the image.** Read it aloud in the order your eye moves: is it still the sentence? Squint: is it one shape? Check every diacritic. Fix by editing the JSON (`rows`, `fonts`, `mau`, `effect`, `h`, `xoay`, `gap`) and rendering again.
7. **Deliver three options**, one sentence each on the mood and where it fits.

Several lockups on one sheet: `{ "w", "h", "mau", "bo": [spec, spec, ...] }`.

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

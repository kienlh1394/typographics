# The decision matrix

A lockup is a line of text built into one shape. The decisions depend on each other, so take them in order. `scripts/chon.mjs` encodes them and the tables live in `assets/cum-chu/kho.js`. Evidence for each number: `evidence.md`.

## 1. How much text

| Words | What works | Layouts (`--layout`) |
|---|---|---|
| 1 | The word is the picture; swashes frame it | `single-line`, `stamp` |
| 2 to 6 | Big key words, small connectors, one overlap | `single-line`, `stepped`, `overlap`, `staggered`, `stamp`, `diagonal` |
| 7 to 14 | Rows that interlock or stack flush | `staggered`, `stacked-script`, `signage`, `justified` |
| 15 and more | Columns, or lift a few words and set the rest small | `columns`, `pull-quote` |

Vietnamese counts syllables; English counts words.

## 2. Hierarchy

Mark key words `*like this*` and connectors `~like this~`. Key words are large; connectors are small, usually in a second style. Two levels of lettering plus one small caption is enough.

## 3. Mood, font and effect

Font groups: high-contrast serif, bold script, thin signature, brush, heavy block, tall condensed block, blackletter-flavoured, round. One main font, one companion.

Effects (`--effect`): `flat`, `sticker-outline`, `extrude`, `hatched-shadow`, `distressed`, `chalk`, `gold-foil`, `glow`, `gradient-fade`, `wave`, `slice`. An effect needs a minimum stroke width; thin scripts take none of the heavy ones.

## 4. Capitals or lowercase

First matching rule wins:

1. Capitals-only or block font: **ALL CAPS**.
2. Round chubby font: **lowercase**.
3. Thin signature script: **Capitalise Each Word** when short; sentence case from three words or several rows.
4. Bold script or brush: sentence case; Capitalise Each Word for holiday greetings.
5. Serif: **ALL CAPS** when it forms a block, a base layer or a small printed connector; Capitalise Each Word for holiday greetings; otherwise sentence case.

Script and blackletter are never set in all caps. Force a case with `"case": "uppercase" | "title-case" | "sentence-case" | "lowercase" | "as-typed"` on a word in the JSON.

## 5. Layering, slicing and overlapping while staying readable

1. **Diacritics are off limits.** Lose a mark and a Vietnamese word becomes another word. The engine extracts mark ink separately (including horns and the bar of đ) and rejects positions that touch it.
2. **Cover little:** at most 20% of one letter's ink, 30% for two neighbours together.
3. Keep a thin gap around the upper layer so the eye sees two layers.
4. The upper layer stays whole and differs in colour and style.
5. Slice offset at most 0.3 stroke widths, wave at most 0.2. Put cuts where there are only vertical stems.
6. Never erase the feet of letters. Fade the lower 30% and keep 40% opacity.
7. Keep the counters (a, o, e, đ) open.
8. Swashes grow from the end of an existing stroke and do not cross other letters.
9. The overlapping layer must be the start or the end of the sentence.
10. Do not scale horizontally beyond 0.92 to 1.3. To gain height, stretch with horizontal strokes preserved, up to 1.6 times.

## 6. When to overrule the machine

- The automatic word split cut a phrase apart: add the marks yourself.
- The mood was guessed: pass `--mood`.
- It reads in the wrong order, or has no single shape when you squint: change `rows`, `gap` or the layout.

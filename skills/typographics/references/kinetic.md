# Kinetic typography: how to think

Words arrive in time, so the design question is not "what does the layout look like" but "what does the layout become when the next words arrive".

Basis: principles 1 to 6 come from a frame-by-frame reading of one 80-second Vietnamese lyric video, [Gieo Quẻ by MinCreativ](https://youtu.be/cSbpJPwLXCA) (20 frames per minute overall, 12 frames per second on selected passages). That is one good example, not a study. Times were read by eye from frames. Only the reasoning is taken from it: no artwork, lyrics, fonts, palette or scene is copied, and the example scenes here are our own.

## Principles

1. **Every beat is a finished layout.** List the beats, draw a full layout for each, then move between them. Do not design one final poster and fade its parts in.
2. **Earlier words make room.** A phrase enters large and central, then shrinks, moves aside or turns 90 degrees into a column when the next phrase comes. In the reference this move starts about half a second after the phrase appears and takes about a quarter of a second.
3. **Two voices.** A heavy condensed face carries the statement; a script carries feeling or the aside. Changing the voice marks a change in meaning.
4. **The container acts.** Strips, pills, circles and split screens enter first and the words ride on them. A shape that does not move with the beat is decoration: remove it.
5. **Motion imitates meaning.** A held vowel repeats and walks across the frame; a question bends; "around" runs on a circle. Choose the move from the word, not from a list of effects.
6. **A cut is a shape.** One strong ground colour per scene, and the next scene enters through a wipe, an iris or a slant.
7. **Letters arrive in a wave.** 0.03 to 0.06 s between letters, small overshoot, then rest. Something must be still long enough to read. (Our setting, tuned by eye.)
8. **Accents are part of the letter.** Split text by grapheme, and fit boxes to real ink, so `Ế` or `Ç` never loses a mark or hits the edge.

## Spec

`node bin/typographics.mjs kinetic examples/kinetic-vi.json out/reel.mp4`

Stage units are 1600 x 900. A scene has `bg`, `dur`, `cut` (`left up iris slant door cut`), optional `cam` poses `{t, x, y, s, rot}`, optional `drift` (slow zoom per second, default 0.012; use 0 for small GIFs) and `els`.

```json
{ "text": "LOREM", "font": "anton", "color": "#12382f", "enter": "rise", "at": 0,
  "poses": [ { "box": [160, 270, 1280, 340] },
             { "t": 0.95, "box": [90, 590, 1420, 230], "color": "#c4623a", "align": "left" } ] }
```

Each pose is the phrase's place in one beat: `box` is `[x, y, width, height]`, with optional `rot`, `color`, `align`. Text is scaled to fit its box.

| `kind` | Use it for |
|---|---|
| `text` (default) | a phrase; `enter`: `type rise drop grow stretch draw` (`draw` for scripts) |
| `pill` | a dot that runs and leaves a container with words; `round: 0` for a block |
| `ribbon` | running strips at any angle (`rot`), slogans, lists |
| `arc` | words around an object |
| `march` | a held syllable; `climb` turns it into a staircase |
| `lens` | emphasis travelling through a line |
| `shape` | disc, ring or bar that supports the beat |

The three files in `examples/` are the same seven scenes with plain Latin, accented Latin and Vietnamese placeholder text. Start from one and replace words, boxes and times. `examples/quotes/` holds five short one-scene pieces (2:1) built from public-domain quotes.

Look at frames from the middle of every beat, not only the last one: `--at 2.5` with a `.png` output renders a single moment.

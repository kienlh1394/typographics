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

Principles 9 to 12 come from sampled frames (about 36 per video, plus denser passages) of four pieces published by the studio Optious: a [brand video](https://youtu.be/TDC7eVrkduY), a [product ad](https://youtu.be/ZALdXJdRAq0), a [lyric edit](https://youtu.be/pE48okPceHA) and an [After Effects lesson](https://youtu.be/UzTQcymq9GI). Again, only the reasoning is taken, and the drawings and code here are our own.

9. **Loud, then nearly empty.** A frame full of type is followed by one small line on a flat ground. The quiet scene is what makes the next loud one loud.
10. **A picture can be a word.** A small animated icon sits inside the sentence, at cap height, and is read in order with the words.
11. **Keep what is on screen.** Letters rearrange into the next word, or one slot in a sentence rolls through options while the rest stays put.
12. **Scale carries the cut.** Fly through the old frame into the new one. Open the tracking to slow a single word down.

## From plain lines

`node bin/typographics.mjs kinetic "Lorem ipsum | dolor sit" "tracking: TEMPOR" -o out/reel.mp4` builds a spec with the presets in `bin/compose.mjs` and renders it. Use it as the first draft, then edit the saved JSON. `examples/presets-*.json` are three such drafts.

## Spec

`node bin/typographics.mjs kinetic examples/kinetic-vi.json out/reel.mp4`

Names follow common motion design usage. The stage is 1600 units wide (900 for vertical video) and as tall as the output ratio needs; times are in seconds from the start of the scene.

```json
{ "width": 1920, "height": 1080,
  "scenes": [ { "background": "#efe4d0", "duration": 3, "transition": "iris",
    "layers": [
      { "type": "text", "text": "LOREM", "font": "anton", "color": "#12382f", "animateIn": "slide-up", "start": 0,
        "keyframes": [ { "box": [160, 270, 1280, 340] },
                       { "time": 0.95, "box": [90, 590, 1420, 230], "color": "#c4623a", "align": "left" } ] } ] } ] }
```

- **Scene:** `background`, `duration`, `layers` (first is at the back), `transition` (`cut`, `wipe-left`, `wipe-up`, `iris`, `diagonal-wipe`, `barn-door`, `zoom-through`), `camera` (keyframes with `time`, `x`, `y`, `scale`, `rotation`), `pushIn` (slow zoom per second, default 0.012; 0 keeps GIFs small).
- **Text keyframe:** the place of the phrase in one beat. `box` is `[x, y, width, height]`, with optional `rotation`, `color`, `align`, `tracking` (extra letter spacing in em). Text is scaled to fit its box.
- **Timing:** `start`, `end`, `duration`, `stagger` (delay between letters).

| `type` | Use it for | Own fields |
|---|---|---|
| `text` (default) | a phrase | `animateIn`: `pop`, `slide-up`, `slide-down`, `scale-y`, `stretch`, `wipe` (for scripts) |
| `pill` | a dot that grows into a label; `cornerRadius: 0` for a block | `box`, `fill` |
| `marquee` | scrolling strips at any angle, slogans, lists | `y`, `height`, `rotation`, `from`, `fill` |
| `text-on-path` | words around a circle | `x`, `y`, `radius`, `fontSize`, `rotationSpeed` |
| `elongation` | a held syllable, its last letter repeated | `height`, `y`, `repeat`, `stepY` (staircase) |
| `bulge` | emphasis travelling through a line | `box` |
| `morph` | one word turning into another | `to`, `box`, `time` (when it changes), `accent` |
| `text-rotator` | one slot rolling through words | `text`, `words`, `after`, `box`, `interval`, `accent` |
| `shape` | disc, ring or bar that supports the beat | `width`, `height`, `cornerRadius`, `stroke`, `pulse` |

Inline icons: write `{arrow}`, `{star}`, `{sparkle}`, `{heart}`, `{bolt}`, `{eyes}` or `{dot}` inside any text. They are drawn by the engine, so no emoji font is needed.

The three `kinetic-*.json` files in `examples/` are the same seven scenes with plain Latin, accented Latin and Vietnamese placeholder text. Start from one and replace words, boxes and times. `examples/quotes/` holds five short one-scene pieces (2:1) built from public-domain quotes.

Look at frames from the middle of every beat, not only the last one: `--at 2.5` with a `.png` output renders a single moment.

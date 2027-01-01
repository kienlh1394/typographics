# What the thresholds rest on

Labels: **measured** (our own test, numbers and method below), **source** (read, linked), everything else is **experience** and unverified.

## Method

- OCR (Tesseract, Vietnamese) read 26 accented syllables in 14 fonts. Only the 269 of 494 cases that OCR read correctly when undamaged were scored. Script fonts are excluded because OCR fails on them even undamaged.
- Template matching over the Vietnamese alphabet, same letters and positions at every level.
- Blind reading: two vision models transcribed random syllables that form no sentence, rendered at the thresholds in use.
- **No human readers took part.** OCR is stricter than people and vision models may be more lenient. Use the numbers to rank and cap, not as human accuracy rates.

## Measured: OCR accuracy (%)

| Treatment | Limit used | Results |
|---|---|---|
| Cover part of a letter from above, no gap | 20% of one letter, 30% for two | 10%: 91, 20%: 85, 30%: 74, 40%: 69, 50%: 54 |
| Same, with a gap around the upper layer | | 81, 72, 64, 53, 43 |
| Slice offset, in stroke widths | 0.3 | 0.15: 84, 0.3: 69, 0.45: 49, 0.6: 30 |
| Ripple, in stroke widths | 0.2 | 0.2: 88, 0.45: 54, 0.7: 35 |
| Erase letter feet (marks kept), % of height | do not erase | 5%: 78, 10%: 62, 20%: 33, 30%: 6 |
| Horizontal scale | 0.92 to 1.3 | 0.7: 34, 0.85: 68, 1.15: 92, 1.3: 91, 1.5: 85, 1.8: 47 |
| Cap height in px | at least 10 | 18px: 89, 10px: 88, 7px: 72, 5px: 38 |

Blind reading at the limits in use: 257 of 258 syllables correct, including stretched letters up to 2x. The engine caps stretching at 1.6.

The gap around an upper layer lowers OCR accuracy because it removes ink. It is kept because the two layers are easier to see (experience).

## Measured: capitals or lowercase

The rule was derived from 126 word groups observed in Vietnamese lettering, then checked on 58 groups from other works. The reference works are other people's and are not included here.

| Method | Derivation set | Check set |
|---|---|---|
| Always capitals | 38% | 45% |
| Sentence case | 37% | 24% |
| Font group only | 65% | 47% |
| Current rule | 79% | 84% |

Caveats: the rule scored 62% on the check set the first time; it was then corrected using that set, so 84% is no longer a blind result. One person labelled the answers and wrote the rule. This describes what designers in the sample do, not what reads best. It has not been tested on English.

## Sources

- Ding et al. 2025, https://arxiv.org/pdf/2509.17047v1: the upper half of characters carries more information (English and Chinese; no Vietnamese).
- Fernández-López et al. 2026, https://www.uv.es/mperea/Strike2ms.pdf: slightly offset letter halves cost about 14 ms with no loss of accuracy, so people tolerate distortion better than OCR.
- Donny Trương, Vietnamese Typography: https://vietnamesetypography.com/design-challenges/ and /diacritical-details/.

We found no study on damaged or occluded Vietnamese diacritics.

## Blind evaluation

Eight Vietnamese sentences held back from development, rendered three ways and shuffled; two model judges scored each image from 1 to 10. No human judges.

| Arm | Mean score |
|---|---|
| Claude without this skill (hand-written HTML) | 7.34 |
| Previous version of this skill | 7.25 |
| This version, first attempt | 6.00 |

The first attempt lost because it added speech bubbles, objects over the letters, tick marks that read as extra diacritics and a hand-drawn seal lettering. All were removed from the defaults afterwards. The corrected version has not been scored, so do not read these numbers as evidence that the skill beats writing the design by hand.

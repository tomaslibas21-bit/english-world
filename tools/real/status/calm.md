# A calm picture: nothing appears, nothing crawls (review 15 F)

24 December, 19:12 to 21:00.

**How it is measured:** `REAL_PORT=5211 node tools/real/calm.mjs OUT [avenue,back,juarez,promenade,square,homes] [--phone] [--west] [--folk] [--film]`: every picture is drawn twice from the same
place, as it was chosen for the step before and as it is chosen now. What differs is what jumps. `--still`: how much a picture crawls while the camera moves 4 mm at a time.

**Nothing appears**
- **The west** (trees at the end of the avenue): comes and goes in fine points over 1.3 s (`arrive.ts`, `west/hook.ts`); computers fetch it at x = 80 already and keep it, phones as before; what lies there
  from afar stays until all of it has come. Walking from x = 58 to 36 on the phone tier: no step above 3 thousandths of the picture.
- **The sun's fine shadows**: every 7 m their picture is drawn anew, and trees, walls and paving 25 m off changed their light in one picture (this was the largest jump of all: 11 to 13 thousandths).
  Where the fine shadows end goes along with the learner now, step by step (`sunEdge`, `SUN_OFF` in `light.ts`), and the picture moves by whole points only, so edges don't hop. The same places now: 1 to 5.
- **People** come into sight at 85 m (phones 46) and change to their finer shape at 13 m (7.5) in fine points, their shade on the ground too (`folk.ts`, `here`, `fine`).
- **Rooms behind windows**: a picture that has to make room goes out softly first (`peek.ts`).
- Trees, cars, small parts of houses and litter did this already; checked on all six ways, both tiers partly.

**Nothing crawls**
- Computers: the card smooths edges before the film's curve, and before a bright sky that is lost. One more step at the end evens them out (`EVEN` in `stage.ts`, `Film.even`): bunting, palms, railings, roofs.
  Crawling, the film's grain included: square 3.04 to 2.81, homes 2.86 to 2.59, sea 3.25 to 2.93.
- Roof tiles' relief fades into an even slope far off, as paving stones already did.

Open: palm leaves still flicker a little in the wind far away; seen only on a computer without a graphics card, not at full speed; the west on a computer was not looked at together with everybody in the town
(too little memory here). A test of the same in the game itself (`steps.mjs`) takes too long here.

For Tomas: When you walk through the town, trees, people and shadows no longer jump into the picture. They come in softly. Edges of leaves, flags and railings are smoother on computers.

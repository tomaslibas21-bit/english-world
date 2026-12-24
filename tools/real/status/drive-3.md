# Driving 3: how a car is built, the taxi's inside, its talks (24 Dec 22:05 to 25 Dec 00:15)

Measured against `briefs/targets/drive-*.jpg` and part C of `briefs/review-18.md`. Pictures: `cars.mjs` (page), `drive.mjs` with `PHONE=1 SIZE=854x480` (game).

Done
- **Glass** (`paint.ts`): a windscreen lets nearly all light through (before: more than half was a dark veil), side panes a little tinted, from inside all clear; far off closed cars are dark as before.
- **Gaps** of doors, bonnet and boot are dark lines one sees from the driving camera; handle larger, a lock below it.
- **Paint**: deeper and warmer, less blue sky in it; one's own car mirrors the street on phones too (`carMirror`, only up to 17 m). Door in the game (169,51,90), boot (172,57,94); the photographs: (160,55,92), (178,59,102).
- **Chrome** a little uneven, light beside dark, dark below (the car stands in its own shade), no white bar. **Lamps**: a bowl with a bulb behind ribbed glass.
- **Convertible** (`cars.py`): folded roof in four layers with two straps; the back 3 to 4 cm higher, so more of the back tyres shows; cream seats with soft wrinkles.
- **Tyres** are flat for a hand's breadth where they stand and come out to the side there, whichever way they are turned (`FLAT` in `paint.ts`, no triangles). **Shade under a car** (`underShade` in `garage.ts`): four dark spots, soft round each wheel, a little lighter in the middle, gone 20 cm outside.
- **Taxi inside**: the bench was hidden behind a black wall: one sees it now, sewn into rolls, the shelf behind it, the wheels' tubs beside it. Ribbed cloth, headrests and visors with seams (computers), visors on rods with clips, following the roof.
- **Talks** (`talk.ts`): his eyes at about a third of the picture's height beside the words; a line of more than 5 s (the learner's turn: 7.5 s) is cut to the other side; the mirror is whole, his face fills two thirds of it;
  over the shoulder one sees the learner's own eyes in the mirror; who answers looks half round and moves the lips; he meets one's eyes in the mirror; beads never hang quite still. Nobody is the light stand-in figure in the first picture any more.
- **Light on him** (`cabin.ts`): in the car the sun is soft on him, no hard line of the brim across the cheeks, half a stop to one stop more under it.

Numbers
- Triangles of a car near by: 54,400 / 18,750 on phones (before 56,000 / 19,400). All cars packed again: phones 944,488 bytes (before 944,664), computers 1,998,426 (before 2,003,827).
- Talks on phones, triangles seen (without shadows): over the dashboard 436,000; into the mirror 444,000 (before 636,000); over the shoulder 596,000 (before 822,000). Every other picture the mirror itself comes on top: 78,000 over the shoulder, some 330,000 for his face in it.

Open
- Over the shoulder is still over 515,000 on phones: the whole avenue is before the windscreen.
- Phones have no soft focus: the learner's face beside Don Rigo is as sharp as his. On computers it is soft.
- The seats' rolls are gentle; no wipers that move; the learner's lips move to made-up syllables.

Not checked
- The computer's version in the game itself (this machine can't): only on the sample pages (`real-cars.html`, `real-riders.html`).
- A real phone, above all how fast one's own car's mirroring paint is there (`sees` in `paint.ts`; without it: `pc && ...`). The closing talk at a stop (same shots as the first one). A whole taxi drive.
- The lift at the edge of town was looked at up to the loading card, with a phone's picture: fine.

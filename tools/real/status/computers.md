# Ordinary computers (taken 24 Dec 18:20)

How to measure: build (`npx vite build --outDir /tmp/game`), then `node tools/real/machine.mjs /tmp/game --blind`: walks the route below and says what the page's process takes, what lies on the card, how long pictures take.
`--blind` hands everything over but doesn't draw shapes, so a machine without a graphics card gets through. `heap.mjs URL --lists`: who keeps long lists of numbers, canvases and pictures in the page. `twin.mjs` and `twin.py`: the same places in two
versions laid over each other. `squeeze.mjs`: how good the smaller pictures are. `check_pace.mts`: does the choice of quality settle.

Page and card together, 1440 x 900, MB ("before": the branch at 21:40, without this work):

| Place | before | now |
|---|---|---|
| street, at the start | 1122 + 1600 = 2722 | 817 + 945 = 1762 |
| in the café | 1585 + 1926 = 3511 | 947 + 1072 = 2019 |
| back in the street | 1531 + 2126 = 3657 | 1248 + 1225 = 2473 |
| in the market | 1670 + 2361 = 4031 | 1276 + 1390 = 2666 |
| after a surf lesson, 40 s away from the beach | 1501 + 1893 = 3394 (stays) | 1023 + 1065 = 2088 |

Done
- **Finished pictures four times smaller on computers, too** (`squeeze.ts`): BC7 where it exists (every computer since about 2012), else ASTC, else BC3; up to 4096 points wide, piles of pictures (the far houses' sheets) as well. About 80 pictures, 740 MB less in the first half minute. Skin and light maps are less than 1 of 255 off, on average.
  Where a picture has see-through parts the colour behind them no longer spoils the colour beside them (phones have that, too). A relief that would be off by more than 12 stays large (asphalt, grass, wool, soil).
- **A picture painted on the card hung in the frame it was painted in and stayed there although it had been thrown away** (surfaces, leaves, skins; on phones as well): it is taken down first now. `weigh.mjs` counts such pictures from now on, so its numbers for the old state were too low.
- Pictures of depths: 16 bits everywhere (2 mm over the street, 5 over the whole town), and the colour beside them that nobody looks at is taken off after the first drawing (`bare` in `thrift.ts`): 110 MB.
- Lists that hair and faces were worked out from are let go of (her hair alone: 130 MB; Don Rigo 25), hair has short numbers, drawn sheets and downloaded pictures leave the page's memory once the card has them, the cars' two sheets are drawn once instead of twice.
- The surf lesson, the grotto, the pool's children and the lotería go back when one has been far away for 20 seconds, and are fetched again when one comes near, as the first time.
- **Three steps of quality** (`pace.ts`, computers only): begins with what the graphics card is called, then goes by the pace; settles instead of going back and forth; waits while somebody talks. Full: as it was. Middle: people, plants and small things are drawn finely up to 80 %, light: up to 60 % of the distance; the sun's fine shade 3072 / 2048 points instead of 4096.
  Only the light step makes the picture smaller, at last (92, then 85 %; on fine screens at most 1.75 / 1.5 / 1.25 points for a point of the page). In the settings the line "Graphics" says which one it is and lets one choose. `?picture=light` in the address for tests. The one new line in `Game.ts`: `adaptResolution` leaves the size of the picture to this.
- **The page's own work for a picture** (`frame.mjs`, processor slowed down four times): standing in the avenue 116 to 135 ms before, 89 to 100 now. A fifth of it was for nothing: see-through things with two sides (car windows, boats) were drawn twice and asked for their program anew in every picture (`forceSinglePass`); palms, trees and
  bushes were handed to the card anew although nobody had moved (`herd.ts`, `pictures.ts`); in the lower steps her hair is worked out in fewer small steps. This machine is about half as fast as a laptop of 2018, so there it is 10 to 15 ms at full speed.
- **Triangles** (1200 x 750, with everybody in the street): start 1.64 million before, 1.49 in the middle step, 1.25 in the light one; the centre 1.31, 1.16, 0.84. The town far away uses the phones' shorter lists in the lower steps; people from 7 m off on all computers. The sea was drawn whole (280,000) even when one looked inland: not any more, and from 26 m off a quarter of it will do (`shore.ts` `seen`; phones too).
- The bay's wave is worked out once, not once for the bay and once for the surf lesson, and before the bay is built.

Rules for everybody
- A picture painted on the card: `still` or `loose` after its last drawing, as before. A canvas's width and height: by fours, or it can't be made smaller on computers.
- A new picture of depths: `depths(...)`, and `bare(renderer, target)` once it has been drawn.
- Something that is only near one place and heavy: let go of it in `tidy` (`cinematic.ts`).

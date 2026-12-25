# Ordinary computers (24 Dec 18:20 to 25 Dec 3:00)

**For Tomas, in short.** The realistic look now takes about a third less memory: a little under 1.8 GB at the start (2.7 before), 2.1 in the café (3.5 before), 2.5 to 2.7 after five rooms (4.0 before). After surfing, and after the grotto, the memory is given back; before, it stayed.
By these numbers a laptop with 8 GB of memory and the graphics that are built into its processor (from about 2017 on) should be able to play the town (worked out, not tried), and nobody has to set anything: the game looks at what kind of graphics the computer has, begins with full, middle or light quality, and changes the step when it runs slowly.
With 4 GB it is still too much. Half of the memory, which was the wish, has not been reached. And nobody has tried it on a real laptop yet: all this was measured on a machine without a graphics card. The first thing worth doing: open it on two or three ordinary computers and look at the line "Graphics" in the settings.

How to measure: build (`npx vite build --outDir /tmp/game`), then `node tools/real/machine.mjs /tmp/game --blind`: walks the route below and says what the page's process takes, what lies on the card, how long pictures take.
`--blind` hands everything over but doesn't draw shapes, so a machine without a graphics card gets through. `heap.mjs URL --lists`: who keeps long lists of numbers, canvases and pictures in the page. `twin.mjs` and `twin.py`: the same places in two
versions laid over each other. `squeeze.mjs`: how good the smaller pictures are. `check_pace.mts`: does the choice of quality settle.

Page and card together, 1440 x 900, MB ("before": the branch in the evening, without this work; "now": 25 Dec 1:00, with everything the others have added since):

| Place | before | now |
|---|---|---|
| street, at the start | 1122 + 1600 = 2722 | 853 + 938 = 1791 |
| in the café | 1585 + 1926 = 3511 | 957 + 1156 = 2113 |
| back in the street | 1531 + 2126 = 3657 | 1247 + 1286 = 2533 |
| in the market | 1670 + 2361 = 4031 | 1215 + 1316 = 2531 |
| after hotel, clinic and museum | about 3990 | 1290 + 1393 = 2683 |
| during the surf lesson | | 1354 + 1505 = 2859 |
| after it, 40 s away from the beach | 1501 + 1893 = 3394 (stays) | 1057 + 1186 = 2243 |
| in the grotto | 3638 | 1002 + 1179 = 2181 |
| after it, 40 s away | 3699 (stays) | 1038 + 1137 = 2175 |
| driving | 2818 | 907 + 910 = 1817 |

What still lies on the card at the start: pictures 400, shapes 180, lists for drawing 84; the rest up to 940 is what the browser itself needs. In the page: 130 the game's own things, 265 lists of numbers, the rest the browser and what it has not handed back yet.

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
- Finished pictures go to the card in small bites; no buffer as large as the picture stands beside it any more.
- **Shorter stops on the way to the beach** (walk without slowing down the processor): the surf school's people were made in one go of 0.37 s, the ruins' plants 0.32, the swimwear 0.30; now nothing there takes longer than 0.2 s, most of it under 0.1 (`breath` between the pieces).
- Rooms are made in smaller bites while one walks up to their door: their drawn pictures one after another (`set.sheet`), putting the shapes together without a small list for every point (`kit.ts`), how large a shape is straight from its list (`thrift.ts` `round`: a third of a second for a room's largest).
- Shoes: the dark under them lay over their soles; it stays on the ground now (`soles.ts`).

Compared, one version laid over the other (`twin.mjs`), 1440 x 900: airport, taxi stand, the avenue at two places, in front of the café, the museum, the square; a hotel room side by side. At 1920 x 1080 one place (the avenue): the same. Other rooms and talks are still to do (the old version ran out of memory in rooms on this machine).
What moves is different each time (leaves, cars, her hair); of what stands still nothing can be seen that would be different.

Not done
- Half of the memory (see the table): a third was reached. What is left are mainly the town's pictures, and what the browser itself needs.
- Nothing over 50 ms with the processor slowed down four times: not reached. A room is built in pieces of 0.1 to 0.3 s on this slow machine (`Kit.build`, and since tonight walls with leaves' shades cut into triangles, `boughs.ts` `leafShade`: 0.27), the bay in pieces of up to 0.2 s, a bicycle's wheels 0.11.
- A real graphics card, Windows, a Mac, Safari and Firefox: nobody has tried it.

Rules for everybody
- A picture painted on the card: `still` or `loose` after its last drawing, as before. A canvas's width and height: by fours, or it can't be made smaller on computers.
- A new picture of depths: `depths(...)`, and `bare(renderer, target)` once it has been drawn.
- Something that is only near one place and heavy: let go of it in `tidy` (`cinematic.ts`).

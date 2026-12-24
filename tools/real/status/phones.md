# Phones, loading, slower computers (taken 24 Dec 13:58)

How to measure: `GAME_PORT=5311 node tools/real/weigh.mjs '[["at",[-46,-3,1.5],12],["in","sunny-cup",40],["out","",12]]' --top=30` counts everything handed to the graphics card (pictures, shapes),
the page's own memory after a clean-up, the triangles of each picture. `--url=` for a built version, `--old` for the game's own look, `--pc` for a computer.

Memory of a phone, built version (MB: pictures + shapes + the page's own)

| Place | before (14:00) | 15:06 | 16:45 | 20:40, with all that others added |
|---|---|---|---|---|
| the game's old look, for comparison | 127 + 27 + 131 = 285 | the same | the same | the same |
| start | 421 + 77 + 351 = 849 | 403 + 74 + 259 = 736 | (starts as before, shrinks in the first seconds) | 425, shrinking, + 123 + 340 |
| in the café | 688 + 101 + 465 = 1254 | 467 + 74 + 295 = 836 | 275 + 97 + 293 = 665 | 282 + 110 + 340 = 732 |
| back in the street | 693 + 102 + 475 = 1270 | 407 + 63 + 303 = 773 | 272 + 98 + 319 = 689 | 284 + 110 + 354 = 748 |
| in El Muelle, with four people | | | | 315, shrinking, + 129 + 424 |

Done
- `thrift.ts`: shapes that never change leave the page's memory once they are on the card (`slim`), colours and light map places have short numbers, drawn sheets let go of their canvas
  (`sheetOnce`), shadow pictures have one byte of colour instead of four (`depths`, `thinShadow`), the game's own town leaves the card while this look draws (`asleep`).
- The street and all rooms share painted surfaces (`paintSurfaces` knows what is painted already; `freeSurfaces`), the guests' shapes, skins and recordings (`Folk.load`). Each room visited had
  left its 24 MB of skins behind for good.
- A room goes when one is 24 m from its door.
- `cast.ts`: what a figure is worked out from is gone when it stands (`figure` makes it, `awake` moves it): the airport's six took 150 MB, now 25. Changing faces (morphs) have short numbers (`thinMorphs`).
- From one room straight into another (map, tasks) the learner was not drawn: fixed (`inside.ts`).
- **People are made beside the page** (`cast/shapes.ts` in a worker, `cast/ahead.ts`): bodies, clothes, hair, 1 to 2.5 s a person that stopped the page. What is left on the page: some 100 ms a person (materials, eyes).
- **Shaders at the start on a phone: 398, now 254.** The game's own look isn't drawn any more before this one is ready (70), and the picture that shiny things mirror is taken with one plain
  drawing for all (`glance.ts`: 72 in town, 20 in each room; the finished pictures differ by half a percent of brightness). The painted surfaces' brushes are made side by side.
- **Triangles in town on phones: 100,000 fewer in every picture.** Kerbs, tree frames, the far roads and the jungle lay all over town in one piece each and were drawn whole, wherever one looked: they are cut into squares now (`cells` in `thrift.ts`).
  `node tools/real/heavy_places.mjs [place,…]` names the heaviest kinds. Without the learner (60,000 to 90,000): the avenue in the east 430,000 (before 530,000), the side street 360,000, Don Rigo's stand 400,000 and every third picture 128,000 for his own shade, all others 60,000 to 340,000.
- **Finished pictures are made four times smaller on the card itself** (`squeeze.ts`): while one plays, a band of a picture at a time, the largest first; about 90 pictures, 200 MB less in the first ten seconds or so.
  Nothing to download, nothing stored. The form is ASTC (every iPhone since 2014, nearly every Android phone); each small picture is compared with the large one on the phone itself and only takes its place when it is as good. Its bits were checked with another
  program's reader (`texture2ddecoder`), the pictures of the game by eye, four times as large: no difference.
- The sun's depths have 16 bits on phones (2 mm over the street) instead of 24 or 32: 30 MB.
- **People some metres off** (`cast/coarse.ts`): each of the cast has two more lists of triangles, worked out beside the page: from 4 m off a third to half of theirs, from 8 m a quarter; the same points, so bones and
  faces go on. The learner's and Don Rigo's own shade is always drawn with the short list (41,000 to 27,000 triangles in every picture).
- **The town far away** (`kit.ts` `SKETCH`): behind each square's full list lie two shorter ones: from 45 m and from 110 m off, without what is thinner than a point of the screen, curves with fewer lines. The flight over the
  sea: 650,000 triangles, now 396,000; at the pier 565,000, now 413,000; the avenue in the east 432,000, now 328,000. Pictures before and after differ by 0.1 of 255 on average.
- **Rooms, with everybody in them** (`tools/real/heavy_rooms.mjs`): 230,000 to 390,000 triangles as one comes in, 50,000 for shades.
- **A room is begun when one walks up to its door** (`inside.ts` `toward`: within 12 m, one at a time), in small steps, with its people. Behind the door nothing is left to build and no shader to make (counted: 0 of 422): the dark is the
  game's own fade, about half a second. Tables before people are found in one go (20 ms instead of up to 450), the game's own old room is only built behind the door.
- **What stands still is left out** of what three.js works out before each picture (6,300 things, now some 700): a sixth of the page's own work per picture.
- `tools/real/pace.mjs` walks through the town and names every piece of the page's own work over 50 ms. Left there: things that are built when one comes near them (the bay 130 ms, the surf school's people 130 ms each, the ruins in the
  west 120 to 300 ms on this slow machine; a phone takes a third to a half of that).
- With the style off (built version): 62 files asked for, none of them of the new look.

Still open
- Memory is 730 to 750 MB in most places, more in El Muelle for the first seconds; it was 665 to 690 before the west, the sounds and the new walls came in. The game's own page needs 130 MB of that with the old look too.
- Files at the start are 4.9 MB now (3.6 at 16:00): others have added pictures and sounds.
- Not tried on a real phone: ASTC, the steps while walking, the half second behind the door are worked out and checked here on a machine without a graphics card.

Rules for everybody
- What never moves: `rooted(group)`. Coarser lists for a shape made in the worker: `lists(g, 0.0008, 0.002)`; for one on the page: `lighter(tier, root, …)`.
- A picture that is finished and never drawn on again: `still(texture)`; leaves and rough ground: `loose(10, texture)` (how far a point may be off on average, of 255). `sheetOnce` does it by itself.
- Something that lies all over town in one shape: `cells(mesh, 24)`, so that only what one looks at is drawn.
- A new shadow picture: `depths(w, h, depthTexture)`. A sheet drawn once: `sheetOnce(texture)`, but not for sheets kept in a variable of the file for good (when the card loses everything they are needed again).
- Painted surfaces: only through `paintSurfaces`, given back with `freeSurfaces`.

## Looked at again, 25 December, 1:20 (built game, phone 430 x 932)
- Every room opened once from the street, no error on the page: 73,000 to 301,000 triangles, the café 265 MB of pictures and 116 MB of shapes on the card, 126 MB on the page (at 16:45: 1254 MB in all).
- Town: square 282,000 to 335,000, sideways 437,000; avenida Juarez from (-12, -6) sideways 568,000 (the heaviest one found, 841 drawings).
- Sideways a point of the picture is 1.7 times as large: `Detail.update(…, dot)` gives far cells their simpler lists sooner (`stage.ts`).
- Without the new look: 70 files at the start, none of them its own.
- Desert road: 419,000 to 440,000 on phones; computers 1,950,000 before, 780,000 now.
- Open: nobody has held a real phone in the hand.

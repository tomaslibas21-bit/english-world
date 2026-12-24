# Phones, loading, slower computers (taken 24 Dec 13:58)

How to measure: `GAME_PORT=5311 node tools/real/weigh.mjs '[["at",[-46,-3,1.5],12],["in","sunny-cup",40],["out","",12]]' --top=30` counts everything handed to the graphics card (pictures, shapes),
the page's own memory after a clean-up, the triangles of each picture. `--url=` for a built version, `--old` for the game's own look, `--pc` for a computer.

Memory of a phone, built version (MB: pictures + shapes + the page's own)

| Place | before (14:00) | 15:06 | 16:45 |
|---|---|---|---|
| the game's old look, for comparison | 127 + 27 + 131 = 285 | the same | the same |
| start | 421 + 77 + 351 = 849 | 403 + 74 + 259 = 736 | (starts as before, shrinks in the first seconds) |
| in the café | 688 + 101 + 465 = 1254 | 467 + 74 + 295 = 836 | 275 + 97 + 293 = 665 |
| back in the street | 693 + 102 + 475 = 1270 | 407 + 63 + 303 = 773 | 272 + 98 + 319 = 689 |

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

Rules for everybody
- A picture that is finished and never drawn on again: `still(texture)`; leaves and rough ground: `loose(10, texture)` (how far a point may be off on average, of 255). `sheetOnce` does it by itself.
- Something that lies all over town in one shape: `cells(mesh, 24)`, so that only what one looks at is drawn.
- A new shadow picture: `depths(w, h, depthTexture)`. A sheet drawn once: `sheetOnce(texture)`, but not for sheets kept in a variable of the file for good (when the card loses everything they are needed again).
- Painted surfaces: only through `paintSurfaces`, given back with `freeSurfaces`.

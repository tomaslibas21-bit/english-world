# Town, fourth round 6: sky, clouds, sea, hills (24 Dec, 20:11 to 21:15)

Measured beside `targets/town-pier.jpg`, `town-letters.jpg`, `town-square.jpg`, `town-church.jpg`.

- **Clouds** (`tools/real/clouds.c`, new inside; `clouds.py`): each cloud stands for itself (flat foot at one height, heaps over it, a lit side and a blue-grey belly), many small ones, some middling, blue air between. Four times as fine (4096 x 1024, 1536 x 768 on phones);
  the picture holds one number a point now (`makeSky` sets it), so it takes no more memory than before on computers and a third on phones. The curls at their edges are drawn by the shader (`cloudN` in `light.ts`). Another sky: `./clouds 4096 1024 clouds.f32 SEED`, a minute.
- **Sky**: a deeper blue above, light blue instead of grey at the horizon (`makeSky`).
- **Haze** (`hazeOf`): 2 % at 50 m, 6 % at 120, 17 % at 300, never more than 38: the woods on the hills stay green. Jungle and hills darker, with folds larger than a crown (`far/green.ts`).
- **Sea** (`water.ts`): teal over sand, deep blue under the horizon; ripples as lenses (light and dark side by side); it mirrors the blue higher up instead of the white clouds over the horizon (they were white scraps on the water); far out the sun is many small flashes.

Open: the single trees between the quarters and the woods are too yellow-green (they are pictures of the town's own trees: job 7); hills could have ravines; the first metres of water by the pier could show more of the sand's ripples.

# Rounds: the church from the air, the hills (25 December, 1:03 to 1:15)

**For Tomas:** The hills behind the town look like green woods now, with light treetops and dark valleys, as on the photograph. Before, they looked like a pale wall of cobblestones.

- `far/green.ts` `makeJungle`: hills have a drawing of their own (two sizes of crowns on computers, one on phones), three times as many pieces along the crest (9,000 triangles more on computers, 4,000 on phones); in the valley the dark lines between crowns go from 110 m on.
- Single high trees far out stand 3 m lower, in the wood. `light.ts`: less haze; on phones it goes through the film's tones, as on computers.
- Compared with `town-church.jpg` (camera [17, 12.5, -51] to [37, 2.2, -40.5], 58 degrees) and from 60 m up.

**The sky** (1:28): `clouds.c` plants fewer clouds the further off they are (44 % of the places near by, 11 % from 21 km on) and a quarter smaller ones; half as much white low in the sky (measured: 38 % cover before, 23 % now). Files: 214 KB, phones 41 KB (258 and 46 before). To make it: `./clouds 4096 1024 f.f32 1`, 45 seconds, then `clouds.py`.

**The sky, once more** (2:16): one cloud with a ring on its head hung right over the end of the avenue: left out (`plant` in `clouds.c`). Phones get 2048 points round the sky instead of 1536 (56 KB, 41 before): edges are no longer soft.

**Tried and not taken** (2:10): panes on phones that follow the look through the room as on computers (a picture of how far things are, 155 KB for all rooms, 20 steps): goods move rightly, but plants tear apart, so it is not better. Panes on phones stay as they were.

**High ice clouds** (2:20): they ran in even stripes; now the wind up there bends and their ends fray (`clouds.c`). **Round roofs on the beach**: their edge is single straws in locks (`locks` of `thatch.ts`, in `beach.ts` `shade`), from inside as from outside: waits in `waiting/beach-roofs.patch` for the town's light.

**The sky for the game's first picture** (2:39): clouds only from 4.3 km on. `veil.mjs sea` run after it.

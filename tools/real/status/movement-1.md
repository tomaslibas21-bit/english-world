# Movement 1: walls, steps, jumps, landings (`review-15.md` A) — 24 Dec, evening

Where: `src/game/real/climb.ts` (new: when one can get up or down there, and where the body is at each moment: one even curve), `play.ts` (`Course`: the figure turns along a wall; `wallAhead`, `keepOff`; `Walk.mount`),
`feet.ts` (the same for the game's own steering), `hero-move.ts` (`setUp`, `mount`, `hoist`, `brace`, `keep`: feet, hands, arms), `materials.ts` (`walkSun`: the shade further away).

## What it does now
- **Along a wall** they turn along it within 0.15 s (at most 7 rad/s), 0.30 m off walking, 0.46 m running; the arm on that side stays off the wall.
- **Straight at a wall** they slow down over the last metre, stop, and lay a hand on it (above 0.95 m); nobody runs on the spot.
- **Up:** to 0.30 m in stride; 0.30 to 0.72 m a step up (one foot inside the edge, then the other), 0.72 to 1.05 m hands first. Higher: no.
- **Down** 0.30 to 0.66 m, walking: one foot reaches for the ground, the other follows. Running they go off it in the air.
- **A jump:** down 85 ms, up again before the feet leave (0.14 s in all, was 0.11), legs together 0.1 s before the ground, no hand over the shoulder in a small jump, 10 to 15 cm down in the knees at the landing, trunk 10° forward.
- **Their shade** isn't cut off any more: neither the head's on the ground (it was, always, by 25 cm) nor anybody's in the air.

## Measured (`npx tsx tools/real/walls.ts both`: a small yard with walls, benches, ledges; `… both town 400`, `… both game 400`: chance walks through the town, steered as on the page and as in the game)
| | before | now |
|---|---|---|
| running at a wall or a ledge: shoe in it | 32 to 40 cm | 0 |
| the same: shin, hand in it | 6 to 10, 27 cm | 0, 2 cm while the hand lets go |
| over a bench and down again: a foot in one picture | 92 cm | 14 cm (she 22) |
| down from 0.45 and 0.60 m: a foot in one picture; how hard the hips are pulled | 47, 87 cm; 1300 to 1500 m/s² | 15 cm (she 21); 99 m/s² |
| up 0.4 to 1.05 m: how hard the hips are pulled | 230 to 330 m/s² | 20 to 50 m/s² |
| a jump on the spot: the same | 246 m/s² | 129 m/s² |
| ledges of the town they get onto (`walk_town.ts`) | 248 of 300 | 280 of 300 |
| chance walks through the town, 95,000 pictures each: a shoe over 3 cm deep | he 0.86 %, she 0.32 % | 0.2 to 0.3 % (kerbs, mostly) |
| the same: times a foot went over 36 cm or the hips over 12 cm in one picture | he 233, she 180 | he 0, she 3 (`town`); with the game's own, faster steering (`game`) he 31, she 25 |

In the game itself (`steps.mjs --place=town,70,-63,3.14`, new: begins there at once): she runs at a bench and stops before it, she runs at the promenade wall, Space: up in 0.6 s, over it, down onto the sand.

`python3 tools/real/walls.py IN.json OUT.png FROM TO` draws the figure from the side (the third argument of `walls.ts` writes IN.json).

## For whoever goes on
- A wall is known in one direction only (`Mover.wall`): in an inner corner a foot can be 5 cm in the second wall.
- Their hands know the ledge's height only at its middle; on an edge that lies aslant one hand can be 5 cm over it.
- Shoulders at door frames: the body keeps 0.30 m off, that is enough for his shoulders (0.24) but not for a swinging elbow; `brace` moves arms away from the nearer jamb only.

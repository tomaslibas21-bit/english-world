no new light

# Puerto Colibrí · rooms-es-3

I used the 50 minutes in the assignment over the general round-two timing. Base `edb71bce7` from `git fetch origin realistic-sample` matches the remote branch. This checkout tracks only main by default, so I checked the fetched commit against `git ls-remote origin refs/heads/realistic-sample`. The round-one key numbers, museum prices, sunset times, chalk and library text are the starting point. I found no tomas.md.

## First look

I chose ten views per room on each tier, eleven in the museum to include both speakers. I used the Spanish sample with guests and the woman learner, the game's follow and talk cameras, and close views at 1.65 m. The library has no speaker in its plan, so I used the new arrivals and reading chairs. Phone is 640 × 360 with the desk and conversations in portrait at 384 × 672. Computer is 832 × 468. These are software-rendered samples, not measurements on a physical phone.

### Hotel Mar Azul · 5.4/10

| View (both tiers) | /10 | What gives it away |
| --- | ---: | --- |
| Lounge | 4 | All three drinks cut through the books on the tray, with a second vase in the middle. |
| Lift sofas | 4 | Coffee shows through the crown of the woven hat. |
| Door | 5 | The right edge shows the easel legs and the man behind them through a missing board. |
| Register | 6 | Five blank strips on a wide patch of marble in front of the guest. |
| Entry table | 6 | An upright green book has no design on its cover. |
| Towels | 6.5 | White streaks cross the view of the pool. The basket is well lit. |
| Cards | 7 | The paper is recognisable. The terminal loses its coloured keys on a phone. |
| Easel from inside | 8 | All five times fit, including 18:10. The missing panel is only apparent from the other side. |
| Desk | 8 | The key rack and signage read clearly, though the extreme edges go out of frame in portrait. |
| Talk | 8.5 | Fernanda's face and hands are clear. The card edges disappear behind the learner. |

At eye height 1.65 m, from (−3.3, 1.45) towards (−5.7, 0.58, 2.4), the drinks start at y = 0.387. The books occupy 0.381–0.401 and 0.403–0.423. From (6.4, 1.3) towards (7.53, 0.81, 3.2) the cup and hat both start at 0.38, their centres just 10 cm apart inside a 17 cm brim. At spawn the easel's oak and its lettering both face away. The backing alone accounts for 70 rear hits with the print in `check_room.ts`. I checked enlarged crops of all three spots.

### Información Turística · phone first look

- The open book at (−0.6, 1.08, −3.05) has two unmarked pieces of cloth over a dark gap. From (−0.48, 1.65, −2.25) both edges are visible. The leaflet fan beside it ends in five blank bars.
- `check_room.ts` found one unsupported piece. The large pendant over the model at (−2, 1.5) has its bulb top at 2.76875 m and its socket bottom at 2.81 m. The 1.1-size counter shades do not have this gap.

## Checks

All four passed `check_ways.ts` under `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs`. For the hotel I also sampled Mark, Lucy and Pili with `check_folk.ts hotel --moments=24`. The largest counted contact was 2.8 mm for Mark's drink. I stopped that longer run after those three to prioritise the room pictures.

I measured fixed vertices, indices, light coordinates and packed rectangles together with the plan, extra solids, interior walls, guests, lamps and windows. Counts include the room's wear marks and loose objects. The digest is the first 20 hexadecimal digits of SHA-256 over those arrays before the display pass.

| Room | Initial digest | Phone triangles | Computer triangles |
| --- | --- | ---: | ---: |
| hotel | 3500f0eaddfbc2906211 | 166,312 | 266,535 |
| visitor-center | a2616aabe0823568f396 | 115,250 | 204,864 |
| museum | c234a9bdb36a4fea48bc | 107,971 | 165,922 |
| library | 0d2d2a53576d09485702 | 59,910 | 105,814 |

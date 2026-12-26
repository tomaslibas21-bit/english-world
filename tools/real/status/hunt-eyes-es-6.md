no new light

# Puerto Colibrí waterfront · eyes-es-6

I used `origin/realistic-sample` at `edb71bce7`. I took the fifty minutes in the order over the longer round-two clock. I followed `places.txt` for the boundary. El Muelle here means the gate, two terraces, walk, outside of the restaurant and what one sees through its openings. The separate room belongs to rooms-es-2. I found no tomas.md in the hunt papers.

## Findings before repair

- **Five towels disappear into the shore.** Walking seaward past the loungers, the landward edge of the striped cloth breaks up, most obviously the pink one at (−58.4, −70.4) on both tiers. Sampling every vertex of the nine strips against `groundY` gives the following ranges in mm, west to east, including the change of slope at −70.6. A negative height means sand in front of the fabric.

  | x | −85 | −58.4 | −1 | 36.5 | 82.5 |
  | --- | --- | --- | --- | --- | --- |
  | Before | −5 to 89 | −4 to 82 | −2 to 94 | −6 to 96 | −2 to 93 |

- **El Muelle's slate stands over water.** At the right rail approaching the doorway the board appears to hang in front of the ropes. Its two legs run down to nothing. The front deck ends at z = −73.9. Its approach ends at x = −28.5. The feet sit outside both, at z ≈ −73.86 and −73.68, with the nearer one over 40 cm east of the approach. See `town/beach.ts` at the slate marked HOY.
- **The six rental boards float above the sand.** At La Ola the bottoms of the coloured faces are 73, 58, 44, 35, 26 and 17 mm above the sand from sea to shore. Measured their vertices in world space after the stand's rotation.
- **All four terrace tables have a centrepiece through the parasol pole on computer.** In `town/beach.ts`, `laid` puts its centre 36.1 mm from the axis. The radii at the lip are 34 and 21 mm, a 19 mm overlap. The pole starts at 74 cm above the deck, below the table surface at 75.3 cm. The phone omits the place settings.
- **The red crate by the fishing net floats.** Beside the coil at (20.9, −67.9), the blue crate ends at 25 cm. The upper one begins at 27 cm on a different angle. This is easiest to see from the side.

## Walk

I staged matching phone (640 × 360) and computer (864 × 486) views at about 1.65 m above the local surface, including talk positions, downward looks beside objects and views back towards shore. Both full-town runs of `town_at.mjs` reached their 400-second limit before the first image. I am retrying with longer waits. For close inspection I also rendered the actual beach, promenade props, boats and sand in isolation via `browser.mjs`, using plain materials and level water. These views test geometry, without people, foliage, other districts or baked lighting. I excluded absent details caused by the harness. The regular town sample also omits ride boats and some actors.

`check_hang.ts 300` flagged the hammock and its two rope wraps on this stretch. Checking against the visible anchors, since the town's palms are built separately.

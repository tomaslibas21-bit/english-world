no new light

# Puerto Colibrí • rooms-es-6 • round two

I used the 50 minutes in the assignment and the rooms at `edb71bce7` (origin/realistic-sample). The stage named in the order is in Café La Ceiba (`rooms/cafe.ts` calls `karaokeCorner`). La Buchaca has a jukebox and two arcade cabinets. I included just the stage and its approach at the café. I kept the first round's work in `hunt-es-r6.md` and `hunt-signs-es.md` as the starting point.

## First look

- **La Buchaca.** From (2.55, 1.65, −0.25), the dartboard looks huge next to the woman holding the cue. In `rooms/billiards.ts` it measures 69 cm across, its bull 2.05 m up. The top rail runs through seven cues. The rack starts 1.42 m up the wall and their tips reach 2.936 m, above the lamp. The lower score wire crosses the top of the rack.
- **Karaoke.** Check the two rear braces. The stage ends at x = 7.03. Both lower ends are at x = 7.41, y = 0.092. A support test that follows connections from the other end misses this.

## Film checks and ways

- With the light from the branch, both tiers show three green shades between the signs at the door, directly over the table from the side. The three sources and the ball reflections agree at x = −0.43, 0, 0.43, y = 2.445, z = −0.12. The cloth is brighter in the middle, darkest at the sides, with strong daylight across the near end. Billar, Mezcal and Danzón are on the back wall. Dominó and Regata are in the left wall code.
- The gym's lowest rope bows about 15 cm inwards at the pair. `check_folk.ts gym --moments=24` reports zero counted penetration for seated guests 2 and 3. Lucy compresses the seat by 0.4 mm.
- The striped bag is at (0.35, −1.23) under the left end of the dining table. The two onions are inside the table footprint too. The nearest trestle foot starts at x = 0.52.
- `check_ways.ts pool-hall gym dans-house apartments sunny-cup` passed. `check_room.ts` found no disconnected fixed pieces at 3 cm in any of the five rooms.

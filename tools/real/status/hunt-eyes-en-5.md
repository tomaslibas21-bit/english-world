no new light

# Maple Harbor · west Main Street · eyes-en-5

Base `edb71bce7` (checked against the remote realistic-sample head). I took the 50 minutes in the order over the general round time. The rectangle bounds the outdoor walk. I included both named interiors, the hotel garden and the pool. No tomas.md in the hunt folder. I used the two art notes in the order as the first stops. The sample config reads `REAL_EDITION=en`, set alongside VITE_EDITION. Paths below are in `src/editions/en/game/real/` unless stated.

## First walk

- **Hotel trolley, 4/10.** Stand at (-90.6, 1.65, -15.86) looking at (-91, .92, -17.25), 53°. From the street the top bag looks like a gold ingot. From above, three bevelled blocks have no grips, fasteners or way to open them. The lobby's own cart makes a useful comparison. In `town/west.ts` the wheels are open tubes at .08 m of radius .075 under a deck starting at .16. Even their highest points leave 5 mm of air.
- **Hotel approach, 6/10.** At (-87, 1.65, -12.8) the same pink flower towers above each cask by the door. Along the pavement at (-96, 1.65, -15) it repeats to the end of the arcade. `maple/planting.ts` supplies the same species and 1.14 scale four times, with yaw varying. `maple/s5-sites.ts` repeats the pattern at 1.08 along the east wall.
- **Hotel interior, 7.7/10.** Walking in, the thin gold lettering breaks up on the phone and both lounges have the same dark cut flowers. The key rack, telescope, full check-in pad and domino game hold up much better.

## To pass on

- In the talk shot Olivia wears a **Fernanda** badge. Compare `src/content/npcs.ts` and `src/game/real/cast/people.ts`, olivia. Cast belongs to others.

## Checks

Both English interiors returned zero unsupported pieces with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room.ts ROOM`. Back-face candidates (25 hotel and 27 pharmacy) are ray hits to inspect, not a count of visible holes. I left the first round's pool climb and map work alone.

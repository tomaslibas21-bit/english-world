# Town: east and south (taken 24 Dec 13:50)

`town/south.ts` (Las Palmas, the four families' houses, the station, the gym, the town hall, what lies between them), `town/east.ts` (airport's forecourt, taxi office, filling station, car
hire, clinic, Brotecito, the juice trailer), `town/lived.ts` (things people put on and round their houses), `town/patina.ts` (what years do to walls).

For every part of town
- **`patina.ts`: years on a wall without working out any light again.** `shell(…, { wear: 7 })` (a number of its own for each house, `worn: 0.6` for little) gives all four walls damp feet, streaks from
  roof and sills, hair cracks. Single things: `spot(k, "patch" | "flake" | "crack" | "rust" | "streak" | "ink" (old painted signs) | "hands" | "soot", x, y, w, h, { seed, tint, k })`; on the ground `ground(k,
  "path" | "spots" | "tyre", x, z, w, d)`. One drawing for the whole town, no download.
- `lived.ts`: window bars (three kinds), sills, meters with their pipe, tiled hoods, spouts, lanterns, roller shutters, gas bottles, jugs, plastic chairs, tin tables, crates, roofs (tanks, dishes, solar
  water, iron rods with a bottle, machines), garden walls, iron fences, sacks, heaps, suitcases, cones. `south.ts`: `tarp`, `sides` (the other three walls of a house, each as one stands before it).
- Bulbs on strings and screens: material `glow` (its tint is its light, over 1: it blooms); what should light its surroundings in the baked light stays `gloss` with a tint over 1.06.

Done (24 Dec 15:45): all houses of the part with sills, bars, pipes, meters, rounded corners, used roofs; the shop of Las Palmas; the station's platforms; the filling station; the airport's paved arrival, lamps and signs, the taxi
office; the juice trailer before the mural; the taquería by the town hall; the playground by number 31; the house being built and the pitch east of number 53; painted walls along calle Uxmal. No downloads added but the light pictures.
Checked: nothing without support, 300 of 300 places can be reached, the real game on the phone's size at five places.
Open
- Nobody works yet at the taquería, the juice trailer, the taxi office and the building site: for the background people (`town/people.ts`).
- Triangles in view: taxi stand 1.9 million on computers, 1.27 million on phones; most of it is trees, people and cars, so the limits are not met there.
- The computer's version was only looked at on the sample page: the whole game needs more memory than this machine has.
- The platforms of the station and the airport's front are rather dark in the shade.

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

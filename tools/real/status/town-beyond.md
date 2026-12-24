# Beyond the last houses

Files: `src/game/real/far/` (a folder of its own). Small hooks in `stage.ts` (makes it, draws its shade once, moves its cars), `plants.ts` (its trees
and bushes), `town/town.ts` (`openFar`: the town's flat ground ends at x 182 and z 98), `town/traffic.ts` (cars drive on out there).

- `plan.ts` what stands where: roads, streets, plots, airfield, hotels, lagoon, how high the land is (`H`), what is taken (`use`, `clear`).
- `ground.ts` land and roads; `houses.ts` houses, shops, Maya houses, sheds, building sites; `things.ts` poles, wires, airfield, hotels, church, mast,
  water tower, crane, boulders; `green.ts` trees, jungle, hills, shallows, lagoon; `sheets.ts` painted walls, windows, shop fronts, signs (one pile of pictures);
  `shade.ts` light, shade and haze; `build.ts` how quads are put together; `far.ts` all of it together.

# Beyond the last houses

Done (24 Dec): the town no longer ends in a flat green plane. East: the streets go on to a neighbourhood with a water tower, an airfield (tower, hangar, planes; one takes
off every minute and a half), the coast road with hotels. South: a neighbourhood that climbs a hill with a white church, a radio mast. West: Maya houses, maize fields, a lagoon, two exits
that the game's own cars use. Jungle and three rows of hills all round. Cars and people move out there.

Files: `src/game/real/far/` (a folder of its own). Small hooks in `stage.ts` (makes it, draws its shade once, moves it), `plants.ts` (its trees
and bushes), `town/town.ts` (`openFar`: the town's flat ground ends at x 182 and z 98), `town/traffic.ts`, `drive/fleet.ts` and `drive/stance.ts` (cars drive on out there, x -262 to 300).

- `plan.ts` what stands where: roads, streets, plots, airfield, hotels, lagoon, how high the land is (`H`), how high a road (`rise`), what is taken (`use`, `clear`).
- `ground.ts` land and roads; `houses.ts` houses, shops, Maya houses, sheds, building sites; `things.ts` poles, wires, airfield, hotels, church, mast,
  water tower, crane, boulders; `green.ts` trees, jungle, hills, shallows, lagoon; `life.ts` people, the plane; `sheets.ts` painted walls, windows, shop fronts, signs (one pile of
  pictures); `shade.ts` light, shade and haze; `build.ts` how quads are put together; `far.ts` all of it together.
- No light maps: one shade picture for the land out there, drawn once; the sky's light as numbers taken from the town's light over the ground.
- What one can come near (up to 46 m from the edge) has openings set into the walls, sills, pipes, meters; farther off they are painted on. Nothing changes while one walks.

For others
- The game's three streets that leave the town follow `trafficPose` (world/trafficRoad.ts) out there: move the roads in `ROADS` only together with it.
- West of x -112, between z -88 and 33, only a plain green floor 14 cm down is mine: the ground there belongs to the cenote's job (`west/`).
- If the town's light over the asphalt changes much, the joint at x 182 and z 98 is matched by one line in `ground.ts` (`al *= mix(vW.z < -20. ...`).

Numbers: whole country computer 91,000 triangles built + 46,000 land, roads and jungle, phone 88,000 + 24,000; 2,745 trees (phone 1,290) in one drawing; about 40 drawings more in view. No downloads.
Making it takes 1.5 s on this machine without a graphics card. Most pictures have fewer triangles than before (the wood in the east is gone): street to the east 3.0 -> 0.5 million, computer.
Graphics memory: pictures of walls 45 MB (phone 11), shade 45 MB (phone 11).

Open
- From the sea the town itself is about 1 million triangles on a phone (639 drawings): for the phones' job.
- People out there are simple figures, made for 15 m and more.

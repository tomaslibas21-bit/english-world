# The town, second round

You are a senior environment artist and graphics programmer who writes three.js. The owner of the game, Tomas, wants several chats to work side
by side on 24 December 2026, each on a machine of its own, until Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide,
go on, and write down what you decided. Read `tools/real/WORKING.md` and `tools/real/README.md` first; their rules always hold. Then
`review-1.md` in this folder: what an art director found in twelve pictures of the town, sorted by job.

He said: "something realistic", "GTA 6 style", "very impressive visuals", "You've really achieved that Tulum look"; and "maybe astra could be
identifying not just glitches but weak spots like I did with trees and bushes". So this round is for whatever is weaker than its neighbours.

## The jobs (JOBS.md says which is yours)

**Beach and sea** (the weakest place in the review). El Muelle becomes a real palapa restaurant on piles: thick posts with cross-bracing, beams,
weathered boards with gaps and screws, a sign that hangs clear of the thatch, a bar one can see into (bottles, stools, fans, warm bulbs; light
from the sea on the ceiling), uneven layered palm thatch, umbrellas of thin cloth with ribs, tables with things on them. The sea: turquoise by depth,
the sandy bottom seen through the shallows, two or three scales of waves, sun glitter, foam lines that run up and leave wet, shining sand, waves
round piles and boats. The beach: footprints, seaweed, loungers, towels, a net, coolers, kayaks, boats with outboard motors that are properly
mounted, further out sails, a ferry, the reef's pale line. Yours: `town/water.ts`, the part `beach` of `town/buildings.ts`, `props.ts`, `ground.ts`.

**Centre** (square, kiosk, market, café street, church), **West**, **East and south** (airport, taxi stand, Las Palmas, the southern streets): one chat each. For your part:
- Houses that aren't boxes: windows and doors set deep, sills with a drip edge, lintels, roof copings, gutters with outlets, rain pipes, meter
  boxes, cables on insulators and hooks, air conditioners with pipes, tanks on frames, antennas; balconies with real slabs, brackets, railings that close;
  shop signs with a thickness and fixings. Different ages: one newly painted, one patched, one with an old sign showing through the paint.
- What time does here: faded upper walls, darker plaster low down, streaks under sills, rust under iron, worn kerb paint, repaired plaster, sand
  in corners. Where rain and hands really come, not everywhere.
- Kerbs and corners in one piece, ramps, drains, covers, tree pits with soil and a frame, joints in long pavements.
- Things with a real build: chairs, umbrellas, tarpaulins with poles, ropes and weights, stalls full of goods (fruit of different sizes and ripeness,
  prices, scales, bags), parked scooters and bicycles, gas bottles, water jugs, deliveries, bins, posters. Everything rests on or hangs from something.
- Shops one sees into through their windows show their own things.

**Beyond the town.** Streets end in a flat green plane. Build what lies further out, in files of its own (`far/`), without the light maps: the
roads go on past the last houses with the same kerbs, wires and trees, then neighbourhoods of small houses with tanks and washing, a church
tower, building sites, a radio mast, hotels along the coast, the jungle's edge, mangroves and a lagoon, low hills in the haze, distant cars; from
every spot and every height one can reach in the town (roofs of stairs, the lighthouse) and from the cars, the boat and the beach. Cheap (one or two
draw calls a layer), and it must meet the town's edge without a seam. The game's own limits for walking and driving stay.

**Surfaces, light and sharpness.** No shapes: only `materials.ts`, `surfaces.ts`, `stage.ts`, `light.ts`, the film. The ground takes up half of most pictures and repeats: large
patches of colour, worn paths, single replaced stones, cracks, repairs in the asphalt, tyre marks, oil, sand blown in, dirt along kerbs and walls,
all by a map over the whole town, without visible repeats and without new downloads over 150 KB. Paint, plaster, iron, cloth, stone and wood have
to answer the light differently (roughness, small relief, sheen); lamp posts and bollards are too black. Contact shade under everything
that stands (tables, feet, cars), soft shadow edges that grow with distance, light bounced from sand and walls. Wires and railings break into
dots, palms into noise: draw thin things at least one pixel wide and fade them instead, check smoothing of the picture in motion. Then speed: measure what each
pass costs, keep the phone smooth.

**Small life.** Things that move and make the place alive, in files of their own (`life/`): dogs on leads and asleep in the shade, cats on walls, pigeons on the
square, gulls, pelicans and frigate birds, iguanas on warm stones, crabs on the beach, butterflies; washing, flags and awnings in the wind, a
ceiling fan, steam from pots, smoke from the grill, blinking lights, a fountain, a kite; a scooter that passes, a bicycle, the bread man's
tricycle, a rowing boat. Each believable from two metres away and cheap; the game's own dog and pigeons (`src/game/dog.ts`, `pigeons.ts`) included. Not the townspeople:
another chat makes those.

## Rules for shapes and light

A part's light map belongs to exactly that part's shapes. So only the chat that has a part changes its shapes and works out its light; share both
together. Functions that several parts use (`town/parts.ts`, the houses' `facade`, `balcony`, `window`…): never change what they make; add an option that is
off and turn it on for your part. After moving anything: `npx tsx tools/real/walkmap.ts` and share `town/ways.json`; if somebody else changed it too, take in
their work and make it again. Numbers: computer up to 1.5 million triangles in view, phone 500,000; phone downloads for the whole town may
grow by 300 KB at most.

Look at your pictures as a stranger would and name the three weakest things in each before you go on; fix them. Share each finished step
(`tools/real/share.sh`), keep `tools/real/status/town-NAME.md` up to date. Before you stop: before-and-after pictures from the same places sent here with
SendUserFile, and a short summary in simple English for Tomas (a language teacher, not a programmer).

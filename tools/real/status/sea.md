# The rest of the sea in the realistic look (wading, swimming, diving, boats)

Owner: the surf chat's helper. Files: `src/game/real/sea/`, `tools/real/sea-game.mjs`. The sea itself is `surf/water.ts` (shared with the surf lesson).

## What the game has on the water
- Wading, swimming (slow, fast with Shift), diving for ten seconds: anywhere in the bay (z -72 to -146, x -106 to 176). The learner keeps the town clothes.
- Two motorboats (`muelle`, `playa`) and six fishermen's lanchas (three afloat, three on the sand), all of them can be taken out.
- **No ride for a kayak, a paddle board or a pedal boat**: they are only things that lie at La Ola. If the game gets one, `crew.ts` has the room for the pose and `Shore.sail` for the wake.
- The word game on the open sea (`src/game/sea`), which begins where one leaves the bay by boat.

## Done
- Near the beach the finer sea of the surf lesson takes over from the town's (`Shore`, from z -36 on, back at z -28): foam that stays a while, a boat's waves, clear water round a swimmer, a surface that can be seen from below.
- `crew.ts`: wading (arms held out over the water), breaststroke, crawl, treading water, diving with long pulls, sitting at the tiller; each goes over into the next.
- `wet.ts`: what is under the surface takes on the sea's colour, light plays on it, wet clothes stay dark for a while.
- `boats.ts`: motorboat and lancha with outboard, rope, oar, fuel can, fenders, names of our own; the sea stays out of them. They lie where the game's lie.
- `under.ts`: the bed, reefs, grass, fish, shafts of light, bubbles. Only drawn while the camera is under water.
- Camera: `Shore.film`, close and low behind the swimmer, further back for a boat, under water with a diver.

- **The word game on the open sea**: `run.ts` (draws the run instead of the old scene, asked by `SeaView.render`), `isles.ts` (cays with palms, rocks, sails, a freighter, the town's shore behind), `marks.ts` (buoys, ropes and boards; the boards hang where the game has them, the words are its own HTML). The sky and the lens are the desert road's (`desert/sky.ts`, `film.ts`), with the sun where the game has it: from afternoon to sunset while the time runs. On the way out the camera goes over from the bay's into the game's; on the way back it is behind the boat until the bay takes over.

## How it is hooked in
- `Game.ts` hands `bay()` (rides, the ride one is on, how far getting in is, swimming and diving 0 to 1) to `cinematic.ts`; `Rides.step` is a getter. Nothing in the game's rules changed; with the look off nothing of this is loaded.
- `cinematic.ts` loads `sea/shore.ts` when the learner comes nearer than z -12, asks `shore.move` each frame, and `shore.film` for the camera while one is in or on the water.
- The lanchas that `town/props.ts` built are kept 60 m under the ground, so that the beach's light map stays valid without a new bake.

- The run borrows the sea, the spray, the boat and the learner from the bay (`Shore.lend`, `out`, `giveBack`). The boat stays at z -300 on the sheet and the world goes past: the uniform `uO` says where in the world the sheet lies, `uRoll` switches to the game's own swell (`kit/openSea.ts`). `SeaView.now` is a getter for it. It is made when a boat passes z -84 on the way out, and goes 40 s after a run.

## Numbers (triangles in one picture, phone, upright)
On the beach 334,000; swimming with the town in view 408,000; the bay from a boat up to about 420,000 (600,000 on its side: that is the town); the open sea 283,000 (computer 457,000). The sheet of water is 86,500 of them on a phone. No new files to download: the open sea uses the desert's `desert-sky(-s).webp`.

## Decided
- A swimmer is seen through the water: only round them the sheet lets one look in; the learner's own materials take on the sea's colour with depth.
- In the bay the white lace on calm water is off (`uFree` in `water.ts`: `sf` was above zero everywhere, because the pattern goes over 1). The lesson still has it: it is the surf chat's to judge.

## Open
- The frame rate on a real phone is not measured (no graphics chip here).
- The computer's whole town plus the open sea does not fit into this machine's memory: the run was looked at on the phone's town with `RUN=pc`.
- The far woods of the town end with a straight edge to the west when seen from the sea.
- Boat traffic and other swimmers in the bay: the game has none.

## Pictures
`node tools/real/sea-game.mjs OUT steps.json` plays a list of steps in the real game (its head says how; `PHONE=1`, `WHO=woman`, `UI=1`, `RUN=pc`). The server: `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5315`.

## The open sea, sixth round (25 December, 3:20 to 3:50)
**For Tomas:** Out on the sea with the words, the islands are real little coral islands now: white sand that runs out flat into the water, surf on it, bushes with leaves, palms of different heights. The rocks are jagged and hollowed at the foot. Behind the boat the foam breaks up.
- `isles.ts`: `cay` (beach, spit, weed line, dune, thickets), `bush` (a dark heart with leaves on it), `stack` (karst: groove, teeth, small ones beside it), the wash that runs up and down (`uWash` in the land's shader). `fine`: cays far to the side get less.
- `shore.ts`: the screw throws foam in heaps (`beat`) instead of one white strip; the mist beside the bow is finer.
- **Fault mended** (`cinematic.ts`): whoever went out by boat before the fine sea had loaded (slow connection) saw the game's old drawing until they were back at the beach. Now it is asked for first, and the look comes as soon as it is there.
- `sea-game.mjs` waits until the look is there. To begin the word game by script: `g.reviewSea('sea')`, some pictures and real seconds, then `g.sea.startWay('words')`.
- Triangles: phone 354,000 (before 233,000), computer 603,000 (before some 460,000); no new downloads.
- Open: the freighter is made of blocks; the cays on the horizon stand rather evenly in a row; the sails are of one plain colour; a real phone's speed.

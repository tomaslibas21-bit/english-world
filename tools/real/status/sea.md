# The rest of the sea in the realistic look (wading, swimming, diving, boats)

Owner: the surf chat's helper. Files: `src/game/real/sea/`, `tools/real/sea-game.mjs`. The sea itself is `surf/water.ts` (shared with the surf lesson).

## What the game has on the water
- Wading, swimming (slow, fast with Shift), diving for ten seconds: anywhere in the bay (z -72 to -146, x -106 to 176). The learner keeps the town clothes.
- Two motorboats (`muelle`, `playa`) and six fishermen's lanchas (three afloat, three on the sand), all of them can be taken out.
- **No ride for a kayak, a paddle board or a pedal boat**: they are only things that lie at La Ola. If the game gets one, `crew.ts` has the room for the pose and `Shore.sail` for the wake.
- The word game at sea (`src/game/sea`, its own scene) still has its old look.

## Done
- Near the beach the finer sea of the surf lesson takes over from the town's (`Shore`, from z -36 on, back at z -28): foam that stays a while, a boat's waves, clear water round a swimmer, a surface that can be seen from below.
- `crew.ts`: wading (arms held out over the water), breaststroke, crawl, treading water, diving with long pulls, sitting at the tiller; each goes over into the next.
- `wet.ts`: what is under the surface takes on the sea's colour, light plays on it, wet clothes stay dark for a while.
- `boats.ts`: motorboat and lancha with outboard, rope, oar, fuel can, fenders, names of our own; the sea stays out of them. They lie where the game's lie.
- `under.ts`: the bed, reefs, grass, fish, shafts of light, bubbles. Only drawn while the camera is under water.
- Camera: `Shore.film`, close and low behind the swimmer, further back for a boat, under water with a diver.

## How it is hooked in
- `Game.ts` hands `bay()` (rides, the ride one is on, how far getting in is, swimming and diving 0 to 1) to `cinematic.ts`; `Rides.step` is a getter. Nothing in the game's rules changed; with the look off nothing of this is loaded.
- `cinematic.ts` loads `sea/shore.ts` when the learner comes nearer than z -12, asks `shore.move` each frame, and `shore.film` for the camera while one is in or on the water.
- The lanchas that `town/props.ts` built are kept 60 m under the ground, so that the beach's light map stays valid without a new bake.

## Pictures
`node tools/real/sea-game.mjs OUT steps.json` plays a list of steps in the real game (its head says how; `PHONE=1`, `WHO=woman`). The server: `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5315`.

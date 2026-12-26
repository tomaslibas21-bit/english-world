# Order: the plane that tows a banner over the beach

Read `live-README.md` first. Branch `hunt/live-plane`.

**Now**: in the live game a small plane now and then flies along the beach and tows a banner with a line to read (`src/game/ads/plane.ts`: `BannerPlane`; `world.ts` starts it; the banner's picture is an `AdBoard`; place `beach-plane` in `spots.ts`: over x 0, z -101,
8 m high, banner 9.3 x 2.95 m). In the look one hears of it nothing: it isn't drawn.

**Wanted**: a high-winged single-engine plane of the 1960s in cream and harbour blue with no real maker's lines, propeller a soft disc, a tow rope, a pole with weights, the cloth banner behind it that waves as such banners do (slow waves running to the back, the lower edge
swinging) while its words stay readable. Its shadow runs over water, sand and people. Its motor: a quiet drone that comes and goes with the distance (`sound/` shows how the look makes its sounds; no recordings).

**How it fits together**: the game says where plane and banner are and which picture hangs on it: one more entry in `TownView` (`src/game/real/cinematic.ts`), read from `BannerPlane` and answered in `Game.ts`; the look only draws. `src/game/real/life/gull.ts` and `life/life.ts`
show how something that flies is drawn, `sea/shore.ts` what else moves there. When the game shows no plane, nothing is made, loaded or drawn; the plane is fetched the first time it comes.

**Your files**: new `src/game/real/life/plane.ts`, `src/game/real/life/plane-shape.ts`; the lines named above in `cinematic.ts` and `Game.ts`; one sound in `src/game/real/sound/`.

**How to look**: in the game at the beach `--place=town,-30,-66,3.14`, then `["js","window.__ads.planeNow()",6]` (only on the development server) and pictures every 4 seconds; once from the pier, once from Harbor Road, once by phone.

**Done when**: the banner can be read from the beach and the promenade on both shapes of screen, nothing jumps when it comes and goes, at most 9,000 triangles and no work in pictures without it. First line of the report: `no new light`.

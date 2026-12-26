no new light

I used `mh/live` at `818e6b94` in the requested worktree. I checked the 32
original cards against `content/locations.ts` and the situation catalogue.
Both `surf-palapa` and `cocos` belong to the other town. I removed them.
Calls keep their phone sign, as in `ui/look.ts`. The library stays because
it has a room. Old Stone Ring is a map landmark with no task.

The map now shows Harbor Surf and its equipment, the pier walk and the bends
at both ends of town. The hotel and point kerbs limit the asphalt where
Harbor Road narrows. I kept the live game's island and cove overlays. I
checked their coordinates, including both cave mouths and the jetty,
on a canvas at six pixels per metre. Switching the look off restored the
original canvas exactly.

There are now 34 cards. I tried five street cameras for each of Harbor Surf,
the lighthouse, Slate Cove and Town Hall with exits and the cove present.
I kept the rack and hut together on the sand and looked down the full
length of the jetty from the southwest. The beach light files are here.
I retook Harborview, Harbor Market and The Pier. The first two show the
desk and water and the full market sign. I'm checking the cave and clock
framing, the island behind the pier and the other changed window views.

I tested 177 CSS assignments in Chromium across all 59 situations in both
pickers and at the end of a conversation. All 52 set at a place resolved
to the expected image and the seven calls kept their icons. I decoded all
34 images at 240 by 160 and exercised both Pause paths with all four IDs.
Changing destinations while waiting now replaces the previous picture.
These checks call Pause directly. When a destination has no wait, no new
pause is introduced. I sampled 8,654 points inside the west bend against
onRoad, with zero misses.

TypeScript passed. A first test run timed out in real-town-in-parts while
two browsers rendered. I will repeat it under less load. Full game checks
and the production build are still in progress.

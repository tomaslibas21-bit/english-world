# Order: the small pictures of the new places, and their signs on the map

Read `live-README.md` first. Branch `hunt/live-pictures`.

**Now**: in the look every task's card shows a small picture of the place it happens at (`public/real/places/PLACE.webp`, 240 x 160, listed in `src/game/real/ui/places.json`, shown by `ui/look.ts`). The live game's own places have none and show only a sign: `harbor-surf`, `lighthouse`, `gruta` (Slate Cove's caves), `town-hall`. The picture called
`surf-palapa` is the other town's beach hut.

**Wanted**
1. Pictures for these four, taken as the others are (`tools/real/places.mjs`: add them to `TOWN`, with the cove and the exit streets in the page: `exits=1&cove=1`): Harbor Surf from the sand with its sign and boards; the lighthouse on its island from the water's side with the jetty; Slate Cove's mouth at (-135, -63) with a standing stone at the edge of the picture; the Town Hall from
   the street (90, 47). For every one try four or five cameras and choose as a photographer would: a clear subject, light from the side, nothing cut off, readable at the size of a thumbnail.
2. The others: look at all 32 as they are now; whatever has changed with the live game (the hotel without its terrace, the pier with the island behind it) is taken again. Remove what isn't Maple Harbor's.
3. The minimap and the map's page (`src/game/real/ui/map.ts` paints the ground; `src/ui/worldMap.tsx` lays the cove and the island over it): with the look on, are Harbor Road's bend, the surf school, Slate Cove and the island where one walks? Colours that fit the look's map; the learner's arrow on the road when they stand on the road.
4. The pause picture while a place is fetched (`ui/pause.ts`): the right one for each new place.

**Your files**: `tools/real/places.mjs`, `public/real/places/`, `src/game/real/ui/places.json`, `ui/map.ts`, `ui/pause.ts`. The pictures' light at the beach is made anew this week: if it isn't there yet, take the pictures with it later by the same command and say so.

**How to look**: `REAL_PORT=5211 node tools/real/places.mjs harbor-surf,lighthouse,gruta,town-hall`; the lists in the game: `["js","window.__ew.store?.getState().setHud({panel:'tasks'})",4]` or the button at the top left; `tools/real/ui.mjs` (its first lines say how) for the map.

**Done when**: every task in the list has its picture and one recognises the place from it; each file under 14 KB. First line of the report: `no new light`.

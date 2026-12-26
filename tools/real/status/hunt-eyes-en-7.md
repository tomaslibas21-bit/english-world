Maple Harbor · south needs new light (playground by No. 31, both brightness and colour sheets)

# Southern streets · eyes-en-7

I followed the shorter assignment clock and the early stop. I worked from `origin/realistic-sample` at `edb71bce7`. I read “park” within z 14–85 as the playground by No. 31 and the green with the domino tables across from the station. The pond park lies north of z 0. I checked the seven English exteriors, including the view into the doors. No changes to Puerto Colibrí, people or rooms.

## Walking marks out of ten

| Place | Before | After | What gave it away on approach |
| --- | ---: | ---: | --- |
| Harbor Fitness | 6.4 | 7.9 | Violet brick right across the front, then the familiar barrel and round cushion of mums at hand. |
| Union Station | 6.6 | 8.0 | Wine-purple paving under the canopy and pitch-black door panels on phone. |
| Sophie's, No. 12 | 6.7 | 7.9 | Six black rectangles cut into the walnut door. |
| Playground and green | 6.9 | 7.8 | Daylight between the yellow chute and its red prop. The roof and grips have no support. |
| Dan's, No. 24 | 7.0 | 8.0 | Panels lose the blue-green of the frame on phone. |
| Maple Street Apartments | 7.3 | 7.6 | The gym's flower tub again, black door panels and a short red climber from the corner. |
| The Corner Pocket | 8.0 | 8.0 | Strong lettering and reflections. A few flower heads in the window box look thin edge-on. |

## Repairs and evidence

**Shaded brick.** Approaching along Oak Avenue, the station and gym walks read violet beside the neutral concrete. The station reference in `tools/real/maple/targets/station.jpg` shows brown brick. On computer the near patches averaged RGB 64 48 57 and 65 51 61. In `town/buildings.ts` I warmed the north brick strip only, z 45.7–49. The smaller shaded strips at Nos. 12 and 24 got a lighter correction. This uses the existing vertex colour multiplier. Concrete at the kerb, returns, sunny paving behind the buildings and wall brick keep their colours.

| Phone crop at 720 × 405 | Before RGB | After RGB |
| --- | --- | --- |
| Station near (58,292)–(346,389) | 67 52 63 | 80 61 50 |
| Station far (360,231)–(490,275) | 69 55 68 | 81 64 55 |
| Gym near (101,292)–(317,381) | 68 54 66 | 80 63 53 |
| Gym far (403,239)–(518,267) | 73 58 72 | 85 67 59 |

The concrete in the lower right control crops stayed at 113 117 128 and 121 124 136. The same walking views now show brown brick and dark mortar.

**Repeated planters.** At (−20.01,48.31) and (−88.26,45.51) rust and yellow used the same mum heads, silhouette, sixteen oak staves and black bands. In `maple/s4-planting.ts`, `maple/planting.ts` and `maple/garden.ts` the gym now has upright asters, blue-green paint and light metal hoops. The foliage is 73–74 cm across and tops out at y 1.32 m. The apartments keep yellow mums 87–90 cm across at y 1.23 m in oak. The new phone close-up shows silver bands and a taller, narrower crown at the gym. The base and soil line have stayed put. Each plant still costs 540 phone / 840 computer triangles nearby, 150 at distance.

**Door panels.** At No. 12 and No. 24 the upper left panels on phone averaged 6 4 3 and 9 16 16 against rails of 53 24 19 and 53 85 88. The computer renders the bevelled panel. Phones dropped it and exposed its backing in baked shadow. In `maple/house.ts` the phone keeps the lit front quad in place of the backing quad. Only the two house fronts opt in through `maple/s4-homes.ts`. On a house door this moves the visible surface forward 16 mm with 208 phone triangles before and after. The same phone cameras now give 39 18 15 for walnut and 46 67 68 for blue-green, with the rails unchanged. The new `tools/real/maple/panels.ts` checks the actual frontmost face at all 12 house panel centres on both tiers and passes.

**Playground.** The gap beneath the slide is visible from the ladder. I compared the actual ring vertices of `playground` on the base and branch. The support missed the underside by 35–70 mm and the four roof posts by 75–125 mm. In `town/south.ts` their ends now follow the slopes, 10 mm inside the chute and 5 mm inside the canopy. Ladder rungs meet both rails and the rails meet the platform posts. Seesaw grips ended 136–157 mm from the axis of a 55 mm radius beam. Their ends now lie 21–41 mm from it. Both versions have 59 pieces and 458 phone / 482 computer triangles. The repeat phone crop at (175,232)–(291,326) shows the post meeting the underside. No seat moved. The playground is the only fixed geometry change.

## Open

- The lower panels at the gym, apartments and station still lose their colour on phones, averaging only 1–3 per channel at (230,360)–(245,385). A local extension passed its face check, but I could not confirm the last project type check before handoff. I left that extension out.
- The south light sheets need rebaking with the new joints. The checked pictures use the existing light. Run the whole English map writer once after combining fixed shapes, as in `tools/real/maple/README.md`.
- The red climber on the apartments has stems to the ground up close. The distant version drops them and its lowest leaf is 11 cm above the paving. I left the shared distant vine alone. Its base against the wall is hard to see from the street. The Corner Pocket's flowers also use shared distant foliage. Its sign reads cleanly from the kerb despite the tree on the oblique approach.

## Walk map

The full English geometry check found 1,056,698 triangles before and after, with the signature changing from `1056698:454247039` to `1056698:1245754315`. The whole-town writer was still running after nearly eight minutes. I stopped that run and recalculated the affected area with the game's `walkable`, both versions of `playground`, the sand and its edging on the town grid (x 8–15.4, z 50–57.4).

All 23,104 fine samples agreed on floor and reachability. All 806 obstacle distances checked around the equipment agreed with the original map before the change. Only 19 wall clearances changed, by at most 2 cm. I updated these cells and the geometry signature in the English `town/ways.json` using the existing `paths.ts` encoder. The original reproduced byte for byte. Decoding the new file and comparing every cell confirmed only the 19 changes, with no change in encoded data length.

## What held up

- All six straight approaches from z 38 to 50 cm short of the door had continuous floor at 5 cm intervals. Minimum clearance from the centre was 50 cm at the gym, station and apartments, 51 cm at both houses and 46 cm at The Corner Pocket. The largest step was 13 cm. `EDITION=en node tools/real/check_pavements.mjs` covered 1,242 objects and 64 routes over both tiers with and without parked cars, zero reports.
- The station clock, benches, luggage and track numbers are legible. “Tickets” remains visible even when the frame covers part of “Ticket Office”. The apartment fire escapes and grocery, porch swing, scooter and numbers make good landmarks. The swings hang from the rail and the green has occupied domino tables.
- The south kit has 47,227 pieces and 275,457 computer / 244,773 phone triangles before visibility cuts, unchanged. No new shader, asset or texture. `npx tsc --noEmit -p .` passed with these source changes before the walk-map update. The peak observed counts were 224,652 triangles on the original phone pass, 878,045 on computer and 314,718 in the static phone repeats reviewed. The moving and static passes use different visibility updates.

## Coverage

I used five 1.65 m cameras per place per tier, including corners, fronts, thresholds and close details. I reviewed all 35 phone views at 720 × 405 with people and 34 of the 35 computer views at 864 × 486 with film. I missed the last computer view of the domino tables at the stop. The static computer pass and repeat phone shots used the sample's `S.shot` with `life=0&folk=0`. These are street cameras, without a learner model or a full conversation playthrough. The computer repeat could not render before handoff. I judged the repairs from matching phone views and mesh checks on both tiers. I reviewed the repeat phone shots of the walks, both tubs, both house doors and the slide. The seesaw recheck used vertex measurements.

## Repeat views

Use `REAL_EDITION=en VITE_EDITION=en REAL_PORT=5211 npx vite --config tools/real/sample.config.ts` and `REAL_PORT=5211 node tools/real/town_at.mjs OUT '…' --phone --size=720x405`. For computer use `--size=864x486` without `--phone`. The boxes above use the mean JPEG values from top left up to the exclusive bottom right. Run the added check with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/panels.ts`.

```json
{"stationWalk":[[47,1.65,44.4],[44,0.65,47.7],58],"gymWalk":[[-16,1.65,44],[-19.5,0.7,48.5],58],"gymTub":[[-18.85,1.65,47.48],[-20.01,0.85,48.31],61],"aptTub":[[-87,1.65,44.58],[-88.26,0.9,45.51],60],"sophieDoor":[[-54,1.65,45.8],[-54,1.4,47.8],60],"danDoor":[[-30,1.65,45.8],[-30,1.4,48],60],"parkSlide":[[14.99,1.65,50.5],[14,1.47,52],60],"parkSouth":[[13,1.65,58],[11.8,1.1,53.5],58]}
```

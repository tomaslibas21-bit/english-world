no new light

# Puerto Colibrí · rooms-es-5 · round two

I used the 50 minutes in my order, starting at 08:48 UTC. Base edb71bce7 is the fetched tip of origin/realistic-sample. This clone only tracks main by default, so I checked the worktree against the fetch in the original checkout. No tomas.md in this revision. I treated the film as leads and checked them against the first round, especially hunt-es-r6 and hunt-signs-es. Room filenames below are in src/game/real/rooms/.

## Findings in the first views

- **Station, phone.** From (2.5, 1.65, 2.78) towards the steel seats, a black spot sits in the aisle on the right, ahead of the green bin. At (4.85, 1.75) station.ts only draws the navy case on computers. Its baked shadow stays on the phone.
- **Station, benches.** At the aisle the broad shadow survives, but the wood benches have little definition where the thin hoops meet the floor. The tiled island stands 4 mm high. The marks under the rucksack and the red case are at 1.2 mm and even the shoe scuffs are at 2.4 mm, under the tiles.
- **Station, board.** From (2, 1.65, −2.6) on phone the first round's fix holds. Departures is beside SALIDAS on the left. Andén and Estado are over their own columns. The vault nib clears the text.

## Checks

- Before any edits, `npx tsx tools/real/check_ways.ts station town-hall sproutly office police` returned ok for all five. No blocked route found.
- Render setup uses the Spanish sample page, with baked light, guests and the woman learner. Phone frames are 720 × 405, computer frames 1120 × 630. Fixed eye height is 1.65 m. I used the game's follow and conversation cameras as well. Town hall has no conversation NPC in plans.json, so I used its passport interaction and a side view of Inés.

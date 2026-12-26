no new light

# Slate Cove caves

Based on mh/live at 818e6b94. Only the cinematic grotto and this report changed. No new assets, libraries, changes to the street or changes to regular play. The added grotto lines total under 24 KB even before subtracting removals and minifying.

## Blocker outside the assigned files

**Fern completes the lesson but the bridge stays shut.** Start fresh, finish Bram, light all six Tide and Root stones, talk to Fern at (−6.3, −99.5) and give “I'm ready”, “acorn”, “echo”, “Thanks!”. The session ends completed. The saved pass list still contains only Bram, the gate mask remains 7, Fern's blue curtain is visible across the bridge, and opening river-1 fails. The renderer is showing the actual blockage.

In src/content/situations/x07-fern.ts, finishGuess emits cave-pass on the second correct answer, before the optional closing reply. At that turn the session is incomplete. In src/game/cave/interactions.ts, applyCaveEvent requires session.conv.completed. The goodbye calls complete without repeating the event. The content owner should deliver the pass on the completing turn and regression-test both early exit and normal thanks. Left both files untouched as ordered.

For the rest of the walkthrough only, after verifying the saved x07 completion and failed river-1, I invoked the quest's pass("fern") once in the test browser. No bypass ships with the look.

## Changes and evidence

- The main spawn (0, 2.2) was almost black. Local daylight along both approaches and a sky and ground fill on the learner make the hands, floor seams and rock visible together. The fill fades before the first stones. The keeper's fire stays warm.
- I took the specified heights as full neutral mesh spans including Bram's cap and Fern's dangling feet. The packed vertices span 0.86525 m and 0.91225 m respectively. The look now scales each whole figure to 0.52 m and 0.50 m about its own support, follows the game's position, turn and hop, and aims the talk at the moving eyes. The stand-ins' faces and clothes stay as supplied.
- On the phone, the growing toolbar crossed Bram's mouth. The camera was still offset by 183 px when the available rectangle already required 308 px. Portrait framing now follows the rising panel immediately and eases on the way back. Fern was visible above it after the change.
- The answer buttons used dark text, but the English and the question inherited pale text on cream paper. The cinematic cave card now resolves its own ink. Checked River's heading and card at rgb(37, 45, 48) on rgb(255, 247, 231), about 13.2 to 1 contrast.
- Split slate beds follow world height, with fine lips fading with distance, broken white quartz and rusty edges along runnels. To budget the shader I reused the existing derivatives and two wet streak fields and cut two full gn evaluations. No new texture reads. The 40-instruction limit is estimated from the source, without a device instruction count.
- The hut has weathered lap siding, a lit doorway, overlapping slate courses and moss. Removed the tropical blue butterflies and changed the pink and violet growth to ice, cream and sea glass. Kept the lobed oak twigs with acorns, ferns, moss and roots. Added cream-edged bracket fungi. The crown and hanging lights turn amber with the heart. Beams, water and carvings already fit the openings, pools and Slate Cove runes.
- Five pairs of gateposts continue the rune sequence after the fifteen stones, skipping the bridge. Their marks change from blue to gold. The speaking pulse stays brighter than waiting. Bram's cue can be on the path or inside the slab. The latter is brought forward to clear the carving. Sparks use the game's own buffers and timers. CameraRig already animates stoneShot and checks for rock, so the look now copies its camera directly, including Bram's shot without a specified field of view.

## Walkthrough

Chromium with software rendering, selected frames at reduced resolution. The full town took too long to start. I used a temporary Playwright launcher outside the worktree that omits town scenery and supplies the game's own cave, camera, actors and HUD to Show. The script positions the learner at test stops, steps the simulation and applies movement input to release the stone camera. I used the reader's phrases and meaning choices. Voice playback and the audio-driven pulse were not verified.

At 390 × 844 I entered from main, completed x06-bram and saw the blue point and pool reflection through the parting curtain. The first veil went from 0 to 0.54 to 1. I saw the pale waiting carving, gold carving, sparks, docked phrase and gate beyond the learner with g2 at 0.61, then the open value at 1. Tide's third answer opened g2 and Root's first opened g3. The heart threshold is five. After the x07-fern issue above, the mask changed to 63 and all six veil uniforms reached 1. Three answers each for Tide, Root, River, Star and Oak took the reader and save through the same counts to 15. Completed x08-old-oak, saw the gold crown and the replay reset to zero visible lit stones with all 15 saved, and left by cleft into town at (−121, −61.8).

At 1024 × 576 I re-entered through main with that completed save and answered all 15 again with replay phrases. Checked 15 solved flags and 15 relit stones, then returned through the cleft to (−121, −61.8). The wide pass starts with gates open. I did not repeat the three conversations there. Both shapes used the phone graphics tier. The full-detail desktop town did not finish starting in 20 minutes, so I cannot certify the PC tier.

I reviewed the before shots from the grotto page and the new game and free-camera pictures at full size. The latter include the entrance and all five halls in landscape (400 × 225), with portrait coverage from the 390 × 844 game and 196 × 414 hall views. Combined, they show the lit approach, shafts through Tide, roots by the pool, the cleared bridge, the star ceiling and the golden canopy. The largest of those landscape views was Root with 257,847 visible triangles. These are spot checks. The full route was not recorded as a continuous walk.

## Checks

Both runs of npx tsc --noEmit -p . finished cleanly. The VITE_WORLD_STYLES=1 npx vite build passed. I also rebuilt the final camera and reader changes with the same Vite config and public file copying disabled, and checked that the resulting show CSS contains the scoped ink rule. All 44 tests under tests/real- passed across runs. Eleven files passed together. Two tests in real-town-in-parts.test.ts hit hard-coded 60-second timeouts while the builds were running. All three tests in that file passed when run alone with the original limits. git diff --check was clean.

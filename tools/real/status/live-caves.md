no new light

# Slate Cove caves

Working from mh/live at 818e6b94. I take the two heights as the full neutral mesh spans including Bram's cap and Fern's dangling feet. The packed vertices span 0.86525 m and 0.91225 m respectively. The look now scales each whole figure to 0.52 m and 0.50 m about its own support, follows the game's position, turn and hop, and aims the talk at the moving eyes. The stand-ins' faces and clothes stay as supplied.

I use the main door on the west and return through the cleft. The machine has no recordings, so the listening check uses the reader's displayed phrase and meaning choices. The cinematic phone run uses selected frames at a reduced drawing resolution.

Baseline Chromium views (grotto/shots.mjs, phone tier) covered the entrance, hut, all five halls, bridge seat and cleft. At [0,2,6] the learner was a silhouette, with the wet ground nearly black at the feet. Added cool spill along both approaches and a local sky/ground fill on the learner fading out before Tide Hall. The camera now follows CameraRig's own collision-tested animation and immediate gate cut directly. Bram's cue also uses stoneShot, without a specified field of view.

Rock now breaks into nearly horizontal plates with upturned lips, narrow white quartz and rusty edges in the runnels. Reused the wall height, two wet streak fields and existing derivatives, cutting two full gn evaluations from the old lime wash to stay within the 40 extra instruction budget. No new texture reads. The lip detail fades with distance.

The hut has lap siding, posts, a recessed lit doorway, overlapping slate courses and moss. Removed the blue tropical butterflies and changed the pink and violet growth to ice, cream and sea glass. Kept the existing lobed oak twigs with acorns, ferns, moss and roots. Added cream-edged bracket fungi on the trunks. The crown itself turns amber with the heart, along with the hanging lights. Beams, water and carvings already use the cave openings, pools and Slate Cove runes.

The five pairs of gateposts now continue the rune sequence after the fifteen stones, skipping the bridge. Their marks change from blue to gold as the veils retract. The flash on a calling stone stays above the waiting level throughout its pulse. Bram's directional point can be on the path or inside the slab. Only the latter is brought forward along the stone's normal so the depth test can show it. The sparks continue to share the live game's point buffers and timers.

First TypeScript run clean. Full-town software startup on the phone timed out. For testing I also use a temporary browser launcher outside the worktree that omits town scenery and supplies the game's own cave, camera, actors and HUD to Show, stepping frames and drawing selected ones.

## Blocking finding outside the look

**Fern awards completion but the bridge stays shut.** Start fresh, finish Bram, light all six Tide and Root stones, talk to Fern at (−6.3, −99.5) and give “I'm ready”, “acorn”, “echo”, “Thanks!”. The session ends completed. The saved pass list still contains only Bram, the gate mask remains 7, Fern's blue curtain is visible across the bridge, and opening river-1 fails. The renderer is showing the actual blockage.

In src/content/situations/x07-fern.ts, finishGuess emits cave-pass on the second correct answer, before the optional closing reply. At that turn the session is incomplete. In src/game/cave/interactions.ts, applyCaveEvent requires session.conv.completed. The goodbye calls complete without repeating the event. The content owner should deliver the pass on the completing turn and regression-test both early exit and normal thanks. Left both files untouched as ordered.

For the rest of the walkthrough only, after verifying the saved x07 completion and failed river-1, I invoked the quest's pass("fern") once in the test browser. The mask changed to 63 and all six veil uniforms reached 1. Each of the next three reader choices then lit the corresponding stone. I loaded the new camera and card styles into the same browser. Fern was visible above the reply panel. River's reader now measures rgb(37, 45, 48) on rgb(255, 247, 231), about 13.2 to 1 contrast, including the heading.

## What to expect on this route

The live rules do not have one gate per completed hall. Bram releases the first passage, the third Tide answer opens g2 and the first Root answer opens g3. With six answers already lit, Fern releases the bridge and both remaining veils together. The oak can wake at five answers. I am testing all fifteen before finishing the oak conversation. No progress, dialogue, collisions or classic-mode code changed.

There are no new downloaded assets or dependencies. Even all added grotto lines before subtracting removals and minifying are under 24 KB. The largest of my nine baseline phone-tier views was Root at 258k visible triangles plus 61k in the mirror. No street geometry changes. The first low-priority test run hit a five-second timeout in the room circuit with both browsers running. Rechecking with a longer timeout.

## Phone walkthrough

At 390 × 844, main spawn (0, 2.2), the wet floor, hands, sleeves, rock and hut are readable together. Bram's five turns worked. The first veil went from 0 to 0.54 to 1. I saw the blue point and pool reflection along the path through the parting curtain. All three Tide choices registered. The waiting carving is pale blue. I saw the gold slab, sparks, docked phrase and gate beyond the learner with g2 at 0.61, then the open value at 1. The game positions the learner at test stops, with movement input to release the stone camera.

The 390 px picture exposed two additional problems. On a growing reply panel, the camera was still offset by 183 px when the available rectangle already required 308 px. The controls crossed Bram's mouth. Now portrait framing responds to a rising toolbar immediately and eases on the way back. On the first stone the answer buttons used dark text, but the English and the question inherited the veil's pale colour on cream paper. A rule loaded with Show resolves the existing dark ink on the card itself, scoped to cinematic cave readings.

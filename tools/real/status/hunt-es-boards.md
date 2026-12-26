no new light

# Puerto Colibrí • es-boards

## Missing sheets

On realistic-sample 44a57e0fd, Game.startAds loads TownAds and the daily posting paints town.noticeboard. Game still offers Read. drawTown skips rendering that scene when cinematic.draw succeeds. Neither real/cinematic.ts nor real/rooms/inside.ts receives those canvases. This affects the 11 street ads, two indoor ads and the daily phrase. I count the fixed sheets with approaches in the Spanish AD_SPOTS, excluding the moving truck and radio.

I fetched hunt/live-boards (0fc507f8d). Its base has a different Game, notice API, layout and ad kinds. I am taking the shared renderer and hooks across selectively, including the room hook in real/rooms/inside.ts. The Spanish game retains its own read point, prompts and boards. Offsets below refer to the look alone.

## Rendering the live sheets

Game.ts now supplies the original notice texture, AD_SPOTS and a lazy lookup for the ads, which load after play starts. Cinematic.ts and rooms/inside.ts give the boards the same lifetime as their street or room. real/town/boards.ts borrows the active atlas with the four print UVs (excluding frame swatches), so the larger reading atlas and late repaints follow the game. A Spanish sheet stays hidden until assigned. The shared renderer keeps the two towns' fittings separate. No game mesh, contents, fixed scenery or light file changed.

In a local buildTown measurement, the restaurant cable reaches 0.64 m above the middle of a 1.48 m tall face and the market sill projects 0.11 m into the upper part of its poster. I lowered the prints 13 and 33 cm respectively. The cantina cooler reaches nearly 40 cm out from the intended paint. Still checking that wall, all mountings, lighting and both screen shapes in play.

## Mounts and regression check

In the room kits the Café La Ceiba drapes come to 4 cm behind the sheet, closer than the 6.3 cm case depth, and a hanging pot reaches the top of the print. The museum's cabinet comes 6 cm in front of the original face. I moved the cases clear on rails, café 12 cm left, 21 down, 6 out, museum 9 right, 18 up, 14 out. The museum reading shot clears the plant and the café one clears the stage. Both wall ads use the game's transparent print and let a little of the stucco show through the ink. The cantina's close view looks just past the projecting cooler.

Run `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_es_boards.ts`. Using real AdBoard, BoardAtlas and makeNoticeboard with the repository's canvas stub, all 13 ads and one notice passed in both tiers. The check compares live textures and UVs before, during and after a larger atlas, repainting, visibility, sizes, 40 cm limit on ad positions, projection of all four corners at rest and cleanup. Street additions total 3,222 / 3,606 triangles, each room 170 / 218 (phone / PC). Projection checks don't establish occlusion or legibility in play.

## The posts must not grow stones

The shared implementation was appending collision points to west/where.POSTS. In this revision west/ruins.ts calls buildEnds, which builds a physical stone bollard for **every** entry. The check failed while the street boards were live, with extra entries starting at (43.9004, −28.6015). real/about.ts now keeps the walker's list per town instance, cinematic.ts adds the board supports there and boards.ts never writes to the stone layout. The same check now passes with the boards present and after disposal. The four original stone positions are unchanged.

## Second fit pass

Testing the print and outer rim against nearby kit triangles showed a downpipe crossing the market's back and the museum shelf reaching the print edge. The market moves 25 cm out and 25 down, the museum 2 cm right, 18 up and 14 out. The same test now clears both volumes. Narrowed the library frame under the awning. Still checking its brace and the cantina air conditioner. TypeScript and check_es_boards pass. Current totals 3,220 / 3,604 outdoors, 170 / 218 per room.

## Reading through fittings

Local Chromium renders with real canvases, board materials and neighboring kit triangles at 428×926 and 1280×720 showed the air conditioner brackets across words. The cantina ink now sits 5 mm off the plaster. At rest the close view clips just in front of this paint and the library poster. The cooler and brace still stand in front of them in the street. The library frame sits within the corner and clear of the cloth, although the thin awning fixing meets the print. In the repeated renders the words are legible, with a tiny mark left by the fixing. I also fastened the coach sheet to its curved back with two rails and lengthened the roadside feet over the drop to the asphalt. No new fixed geometry. Both checks passed (3,250 / 3,634 street triangles). These isolated renders use simple surroundings and light, with full-game checks still underway.

## Playing the approaches

I used play_at.mjs with the specified 8-second stops, longer startup waits and extra time to settle on this software renderer. Desktop reached the notice prompt but timed out taking the first picture. In a separate desktop run with WebGL drawing and shader warmup suppressed in the test browser, the real game at all 12 outdoor read points selected the right prompt, focused the right print with its four corners within view, and used the live reading texture on every ad. The full phone picture shows the actual notice and Read under the trees. An incidental Corn vendor card covered some of the phrase. Its X dismisses it, or opening Read hides the card. I left street conversation controls alone.

I also checked all 14 close-ups on both screen shapes in isolation. Nearest trunk clearance from any sheet is 0.85 m and the nearest parked car centre is 7.49 m. Calculating letter heights from layoutBoardPrint for all matching ads showed the two murals just below phone targets and the lightbox and cenote just under 16 px on the 800-line desktop. Testing a framing correction now.

## Text size and shared camera

The framing change passed the check across 462 eligible ad/spot pairs at 390×844. The lightbox and cenote minimum glosses are now 16.23 and 16.48 px even at 1280×720. The check in tools/real also guards the margins, trees, parked cars, walk-up points and room light channel. I fetched hunt/live-boards again at 10:02:56 (00187b5de), ported the named scene lookup, motion preferences, camera guards and sight-line cutout. The Spanish game clears nearest when the ad card opens, so I ask TownAds.prompt for the target then. Both Spanish rooms need their own near clearance because of foliage. I kept our own mounts and did not add the other branch’s extra museum shader. TypeScript passed. In the Spanish suites 135 tests passed and five hit their hard-coded 20/30 s timeouts.

## The other paint on the cantina

In the full phone run the restaurant had the game's picture and copy. At the cantina the existing Refrescos sign reached into the lower edge as the view settled. props.ts puts that separate sign at 2.2 m with height 1.7 m, outside the kit geometry used for the earlier fit test. Raising the live mural 36 cm clears the old sign by 5.2 cm (bottom 3.102 m, other top 3.05 m). Rechecking in play.

## Light at the town boundaries

The new check failed on the desert billboard. Its corner sampled v = 0.500837, in the lower half of a two-part light texture. The cenote is also beyond the field on x. boards.ts now clamps the position to the town bounds before mapping to the upper tile, as road paint does. Every print on both tiers now stays in range. The full project type check is clean and a final incremental pass is queued behind the five slow tests.

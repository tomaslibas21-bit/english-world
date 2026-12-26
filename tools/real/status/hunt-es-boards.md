no new light

# Puerto Colibrí • es-boards

## Read at a bare wall

On realistic-sample 44a57e0fd, the prompt survives the switch to cinematic, but drawTown skips drawing the scene where TownAds and the daily posting paint their sheets. The look had neither canvas. I counted the 13 Spanish AD_SPOTS with approaches (11 outdoors and two indoors) plus the daily notice. The moving truck and radio have no fixed sheet.

Game.ts supplies the notice texture, spots and a lazy lookup for the named ad meshes. Observations use the camera that draws the scene. real/cinematic.ts and real/rooms/inside.ts give boards the lifetime of their street or room. real/town/boards.ts borrows the active texture and four print UVs without the frame swatches. It follows repaints and the larger reading atlas and never disposes the game’s textures. The phrase has limewashed posts and a palm roof. Cases use painted metal. Both murals let plaster show through.

I fetched hunt/live-boards at 0fc507f8d and again after an hour at 00187b5de. Its mh/live base has a different notice API, layout and prompt handling. I adapted the shared renderer and hooks, including reduced motion and the sight-line cutout. Here the ad card clears the prompt, so TownAds.prompt supplies the target then. No new shader, art files or changes to game positions, fixed scenery, lighting or dialogue.

## Reading around fittings

Checks against nearby kit triangles found a cable crossing the restaurant print, the market sill and pipe inside the case, a pot and curtain against the café case and a cabinet 6 cm in front of the museum print. The look alone now fits the same sizes and headings within 40 cm. The restaurant print goes 13 cm lower. The market case goes 25 cm out and 25 down. Both room cases sit clear on rails. The coach plate bridges the curved rear above the lamps and the desert sign’s feet reach the lower asphalt.

The cantina cooler reaches 49 cm off the original plane. Moving the ink in front would exceed the limit and detach it from the wall. The close camera clips just in front of the paint and library page, and past foliage in both rooms. In full play the separate Refrescos sign reached into the lower edge. Raising the mural 36 cm clears that sign by 5.2 cm (bottom 3.102 m, other top 3.05 m in props.ts). At (−6.9, 22, −1.105) the settled phone picture shows “Hielo para llevar”, translation and image clear of both obstacles.

## Small translations

Uniform framing put the restaurant’s smallest gloss at 9.99 px and the cantina headline at 17.96 px on a 390×844 phone. At 1280×800 the terminal and cenote glosses fell to 15.75 and 15.99 px. Boards.focus now allows each mural its portrait width and gives those posters more height on wide displays. I projected layoutBoardPrint cap heights over all 462 eligible ad and spot pairs. All now meet PRINT_TARGETS and the mural gloss minimum in portrait. The two desktop minima are 18.03 and 18.31 px, still 16.23 and 16.48 at 1280×720.

## Stones and light

The shared implementation appended posts to west/where.POSTS. Here buildEnds builds a physical stone bollard for every entry. The check caught extra entries beginning at (43.9004, −28.6015). real/about.ts now keeps the walker’s list per town instance and cinematic.ts adds supports only there. The four original stone positions are unchanged during and after use.

The desert billboard sampled v = 0.500837, in the wrong half of the two-part light texture. The cenote lies beyond the field on x. boards.ts now clamps both coordinates before mapping to the upper tile. All prints stay in range.

## Limits and checks

- The hardware remains visible from the street. The library case clears the shelf and awning cloth, though the thin brace meets the print and a pin-size mark can remain. A visiting corn vendor’s card partly covered the daily phrase on the phone. Its X dismisses it, or opening Read hides the card. I left conversation controls alone.
- I inspected all 14 close-ups at 428×926 and 1280×720 in Chromium with game canvases and board materials, local kit geometry, simple surroundings and light. In full play_at runs on software rendering I got phone pictures at the notice and both murals. Desktop reached the notice prompt but timed out taking its first picture.
- I also ran a diagnostic copy of play_at with WebGL draws and shader warmup suppressed in the test browser. I used 8-second stops at approach[1], yaw toward the original centre, extra settling time and waits for room readiness. During fitting, all 14 stops in both shapes had the right prompt, visible sheet, reading atlas for each ad and all four corners in view. Both indoor landscape checks used a resized phone browser because desktop sampled the rooms too early. In portrait 25 rays per print found no intervening opaque static mesh at rest. This excludes moving actors, instancing and HUD overlays.
- `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_es_boards.ts` passed both tiers. Nearest trunk clearance 0.85 m, nearest parked car centre 7.49 m. Total additions 3,250 / 3,634 triangles outdoors and 170 / 218 per room (phone / PC), about 5.4 KB gzipped by separate esbuild transforms of the five runtime files.
- `npx tsc --noEmit -p .` passed. Of 140 Spanish ad and noticeboard tests, 135 passed initially. Five hit their fixed 20/30 s limits. All five passed on a serial rerun with only their deadlines extended in a temporary Vitest config. No repository tests changed.

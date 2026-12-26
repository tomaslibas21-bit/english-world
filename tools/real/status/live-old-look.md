no new light

# Maple Harbor with the original blocks

I used English main `e77f5d94` and the fetched `mh/live` tip `818e6b94` (the checkout tracks only origin/main). I took “off” to include both an ordinary production build even with `?style=cinematic` and a trial build playing blocks. Dev enables style selection even with the variable unset. The private page deliberately opts into cinematic and supplies its own microphone policy.

## Findings and repairs

- In every style, the new stacking rule put a phrase-save button above a translation star's extended hit area. Confine it to the film UI so ordinary talks and small games retain main's hit testing.
- The private page's speech check treated any recognizer's `.off` property as a denial, even a method on a browser wrapper. Only the private build should interpret that flag.
- A nonempty default style, even blocks, forced new phone players into 3D. Reserve this exception for an active cinematic default. Respect an explicit play mode and a saved style or URL override.
- Switching between original trial styles also wrote an extra place save. Reserve this for switches into or out of cinematic.

## Initial check

Both ordinary builds passed `node tools/real/check_dist.mjs DIR en`. Before repairs main had 28,019 files / 299,458,699 bytes and the incoming branch 28,018 / 299,433,079. Vite no longer copies the unrequested 35,382-byte road mode TypeScript source for a dev-only retry URL. The remaining files grew by 9,762 bytes in total.

`CHROME=/usr/bin/chromium node tools/real/old_look.mjs en 5312 5320` passed against those builds. The ten pairs of call and triangle counts matched, with no look request. All 180 movement samples matched (path SHA-256 `aadda0b040ccf4eaff598f15f3665259a4c4e71bbb790161b4b0c74ef14c55d2`). That check compares counters and coordinates.

## Review of all 56 source files

Compared `git diff e77f5d94 818e6b94 -- src ':!src/game/real'` (740 additions and 167 deletions). Paths below start under `src/`. With the switch absent Vite removes the dynamic imports. With the switch enabled and blocks selected the imports are not executed, so the optional renderers, placement overrides and camera callbacks below have no provider.

| File | What happens in the original game |
| --- | --- |
| `content/townQuests.ts` | PhotoSpot gains two optional type fields. No coordinates or data change. |
| `convo/speech.ts` | Fixed the private shim flag check above. Normal speech support depends on the browser constructor again, even if it has an off method. |
| `edition.ts` | English metadata consumed by the new look. No import by the normal game. |
| `game/Game.ts` | The two empty slots fall back to normal renderer, town, walking grid, collision and people. No veil, extra key filtering, wait or altered save on flight. No alternate eye, feet or room, so taps, tags, NPCs, talks, ads, noticeboard, task camera, bump and car checks use the originals. The wild zone still calls resolveStep, resolves ledges and takes the cave floor. Same mode registration, resolution and shader warm-up. |
| `game/ambient.ts` | Normal constructor drains the people generator immediately in the original random order. Standing circles settle after car creation, which reads no such circles. Nav cells are blocked in place. |
| `game/arcade/mode.ts` | Empty CABINET_LOOK means no extra step up to a cabinet. The menu snapshot has no reader. |
| `game/audio.ts` | Neither new output accessor runs, so neither starts an audio context or changes volume. |
| `game/barista/framing.ts` | Empty COUNTER_VIEW and absent across leave the original welcome, work and portrait/sideways crop math. |
| `game/barista/mode.ts` | The marks alias the existing vectors. Without an override the customer cue uses the same side, including on phones. |
| `game/billiards/mode.ts` | No readiness callback to hold a shot. Extra table margins are both zero. No change in zoom, offset or physics. |
| `game/billiards/table.ts` | Records a second description of the cue, aim and rings. Extra bookkeeping, no writes back to the balls. |
| `game/carBytes.ts` | Same streaming limit of 2 MiB and abort signal in a separate module also used by the build. |
| `game/cinema/film.ts` | Ordinary draw still clears and draws the same rectangle. An extra scissor reset before clear is redundant because the previous draw already disables scissoring. |
| `game/cinema/hall.ts` | Empty hall hooks and erased types. No hall import. |
| `game/cinema/mode.ts` | Falls back to filmRect and direct film.draw at the same times. |
| `game/fleetPack.ts` | Imports the identical byte reader directly, keeping the build tool independent of startup state. |
| `game/fleetTransfer.ts` | The byte reader moved and all callers were updated. The fleet deadline remains three seconds. |
| `game/gameRef.ts` | Optional savePlace signature only. The settings caller is covered below. |
| `game/gym/drawn.ts` | GYM_DRAWN starts off. No external mat contacts. |
| `game/gym/entry.ts` | Adds a view accessor without triggering a lazy gym load. |
| `game/gym/mode.ts` | Counts reps for the unused view. The ordinary contact loop still runs and the alternate hit handler is never installed. |
| `game/karaoke/mode.ts` | Keeps another pose snapshot, but passes the same pose and glow to the singer and lamp. |
| `game/karaoke/stage.ts` | Empty KARAOKE_VIEW leaves the original preview and performance angles for portrait and landscape. |
| `game/keepsake.ts` | Extra timestamp for the view. Original hold and shrinking deadlines use the first clock reading. |
| `game/kit/openSea.ts` | Exports the same wave coefficients. No normal writer. |
| `game/ledges.ts` | moveInside requires a cinematic room. The new finishing generator is exhausted in the same call unless steps is requested. Roof and solid sampling order stays intact. |
| `game/movement.ts` | The same turn delta is stored. Soft braking defaults to zero, leaving the original stop rate. |
| `game/phone/meeting.ts` | New read-only accessor for Lizzie, with no change to meetings or calls. |
| `game/photowalk/mode.ts` | No extra phone mailbox fit in blocks. Original spots have no from predicate, so routing still checks the world's visibility test. |
| `game/photowalk/subjects.ts` | Exports existing bounding shapes without changing them. |
| `game/rendererSlot.ts` | Empty until the film title code supplies a renderer. |
| `game/rides/Rides.ts` | The 0.4 s wait resets when owners finish leaving. Both kinds of car and other rides retain the 0.55 s hop. |
| `game/road/entry.ts` | Vite ignores a dev-only retry URL. Same browser resolution in dev, no unneeded raw road source in dist. |
| `game/road/gates.ts` | Getter only. Does not advance or score a gate. |
| `game/road/mode.ts` | preparing is false, so opening frames count down as before. |
| `game/road/route.ts` | Landmark mesh gets a name. The road's name-based wheel/body checks run on the car, not landmarks. |
| `game/road/view.ts` | Stores car and track references. Both style and build gates protect desert import. No film or wait, so normal road render and disposal. |
| `game/sea/view.ts` | Same two gates for the sea. Extra boat reference for inspection, ordinary scene render and no film cleanup when absent. |
| `game/startupTask.ts` | Defaults still 10 s for startup and 3 s for the fleet. Only cinematic bootstrap calls bePatient. |
| `game/street/world.ts` | Eye falls back to the original camera, including for the phone card. Actor getters just expose current state. |
| `game/style.ts` | Blocks remains unstyled. Old trial modes retain their flags. Cinematic is a separate choice. |
| `game/surf/Surf.ts` | View reads the existing boards, demo, wave and stroke state. No change to the lesson. |
| `game/taxi/mode.ts` | Stage getter reads the phase, with no changes to directions or the ride. |
| `game/townCollision.ts` | Optional extra slicing is off by default. |
| `game/townCollisionCache.ts` | No pre-read walls. Restore bytes if valid, otherwise build as before. |
| `game/townSlot.ts` | Empty handoff, with only type imports. |
| `game/world/island.ts` | Shore clearance adds zero to the hull or swimming radius. |
| `game/world/town.ts` | Normal buildTown drains all parts synchronously in order. Boat positions are merely exported. |
| `game/worldStyles.ts` | Disabled builds return blocks before reading the query or save. Enabled builds use a valid query first, then the saved choice, else blocks. |
| `main.tsx` | No title import, startup extension or render delay without both a trial build and cinematic selection. |
| `state/store.ts` | Fixed phone fallback above. A normal build ignores the default style variable. Explicit play settings still win. |
| `ui/App.tsx` | Startup retry only reloads for a cinematic syntax failure. Normal retry stays in the page. |
| `ui/Conversation.tsx` | No private denial reason in regular builds. Original mic tooltip and typing hint remain. |
| `ui/Panels.tsx` | Picker remains hidden in production. In trials it shows the effective style and adds the cinematic option. Extra save now limited to cinematic transitions. Only a cinematic reset suppresses later progress writes. |
| `ui/Title.tsx` | No film attribute, so the original slide deck still mounts. |
| `ui/kit/phraseSave.css` | Fixed the unguarded stacking change above. The original tap areas now win in blocks. |

Other inputs checked outside src: `vite.config.ts` removes the copied public/real tree at the end of an ordinary build. The edition hook and overlay stubs are for tools. The real-*.html pages are not Vite game entries, tests and credits aren't shipped, and every public change is under real/.

## Final ordinary builds

Same installed dependencies, Vite 8.3.0, `npx vite build` without either style variable, no book source. I counted actual files and raw bytes including public assets with `check_dist.mjs`, then compared contents, pairing generated names without their eight-character hash (by size within duplicate stems). Both pass. **28,019 files / 299,458,699 bytes → 28,018 / 299,433,224, down 25,475 bytes.** Of the pairs, 27,888 have identical names and contents, 130 differ, none is new. No real/ URL or look chunk. All size changes are below, relative to main. Filenames are under assets/.

| File or chunk | Main | Hunt | Change | Reason |
| --- | ---: | ---: | ---: | --- |
| mode-CvON6W9P.ts | 35,382 | 0 | −35,382 | Confirmed with cmp against main's src/game/road/mode.ts. Vite no longer emits the dev retry source. Compiled mode remains. |
| index.js | 2,635,738 | 2,637,112 | +1,374 | Shared bootstrap, state, audio accessors, title, settings and retry hooks, plus bundled import aliases |
| index.css | 305,180 | 305,277 | +97 | Scoped phrase button rule |
| Game.js | 930,464 | 936,995 | +6,531 | Town/ledge generators, movement, render and mini-game hooks in the game bundle |
| mode (gym).js | 23,121 | 23,718 | +597 | Beat and mat contact view |
| mode (sea).js | 38,993 | 39,385 | +392 | Boat snapshot and optional renderer |
| mode (road).js | 60,779 | 61,043 | +264 | Preparing flag, car, track and film hooks |
| store (billiards).js | 10,564 | 10,827 | +263 | Cue and ring state |
| play.js | 57,087 | 57,304 | +217 | Surf view |
| meeting.js | 5,717 | 5,818 | +101 | Lizzie accessor |
| style.js | 12,874 | 12,916 | +42 | Separate style flag |
| phraseEntries.js | 64,485 | 64,514 | +29 | Shared gate passed getter |
| Cave.js | 3,161 | 3,166 | +5 | Minified import and binding changes |
| GoFishOverlay.js | 10,370 | 10,368 | −2 | Same |
| characters.js | 95,911 | 95,916 | +5 | Same |
| zone.js | 74,883 | 74,875 | −8 | Same |

The other 115 changed pairs have **zero** byte delta each. Only referenced hashes differ in index.html and these 19 JS chunks: BufferGeometryUtils, CaveEnding, GLTFLoader, KeeperAnswer, LizzieMeeting, Taxi, carVisuals, carWaterRecovery, chase, lighthouseIsland, portrait, radio, session, slateCove, speedFeel, talkFraming, talkShot, x02-photo-walk, x03-ask-the-way. The other 96 JS chunks include changed minifier aliases as shared exports moved. These are AdCard, Arcade, Billiards, CaveGlyphReader, CoverCarousel, Gym, KaraokePicker, MapPlaces, Passport, PhoneBooth, PhraseReviewBody, Road, SayIt, Sea, Surf, ads, barista-lines, billiards-lines, buoys, carModelLoader, carModels, cave-bram-lines, course, gamepad, gym-lines, gym, openSky, pictures, props, road-lines, road, three other store chunks, taxi-lines, util, world, worldMap and one situation module for each p, s and x story except the two x modules already listed. No dialogue source was changed.

The separate `VITE_WORLD_STYLES=1 npx vite build --outDir ../trial` also passes `check_dist.mjs ../trial en --styles` (29,000 files, 375,870,351 bytes).

## Pictures

**104/104 room PNG pairs byte-identical** at 1400 × 900. Four views (front, overhead grid, in, out) for each of library, town-hall, pool-hall, sunny-cup, trattoria, threads, pharmacy, salon, bank, post-office, hotel, visitor-center, museum, station, airport, car-rental, gas-station, police, apartments, dans-house, office, the-pier, clinic, market, gym and sproutly.

I used a temporary English adaptation of `old_rooms.mjs`. Its Spanish NPC module doesn't exist here. I used the game's Three instance, blocks, seed 1234, PNG instead of JPEG and waited for the bundled fonts. By default INTERIOR_IDS contains 25 rooms. For the 26th I ran both dev servers with `VITE_BOOK_REVIEW=1 VITE_BOOK_PROFILE=em-lt VITE_RADIO_FILES=/__files/em-lt`. The first run had different lettering because Vite returned 403 for fonts behind the worktree's node_modules symlink. Allowing the shared @fontsource directory on the local test server resolved it. No shipped font or server configuration changes.

## First page and play

I used fresh English saves in Chromium with the software renderer. On both desktop (1280 × 800) and touch phone (390 × 844), the first page requested the **same 21 paths** on main, on the ordinary build with a cinematic URL, and on the enabled build asking for blocks. Compared as multisets after stripping Vite's eight-character suffixes. The document, loading.css, index.js, index.css, 11 bundled font files and six WebP slides (café, hotel, market, party, passport, taxi) account for all 21. No Game, film, veil, real/ asset or extra request. Desktop selected 3D and phone selected light. An inserted phrase-save row computed to static position and automatic z-index in all six cases.

I also played the two ordinary builds at 960 × 540 with the same learner, low quality, seeded random numbers, the animation loop stopped and a 50 ms simulation step. All ten street views from the camera check matched as PNGs. The passport grid and an opened stamp matched. Both entrances to the caves matched on arrival and after walking. The beach, beginner surf lesson and a later frame of Maren's instruction matched. That is **19 exact pairs** beyond the rooms. I checked the canvas for the streets and the whole screen including the controls for the other scenes. No look file was requested.

I repeated Go Fish and the drive to check timing. In both Go Fish frames 32 pixels differed by at most four levels near the top. On the drive the first frame after shader preparation came one simulation step earlier on the branch. Both convertibles crossed the exit at x = −141.7, z = −8, speed 15.5, opened the same briefing and entered the word game. The answer cards were partway through fading in. I excluded these five pairs from the exact count.

The supplied camera and keys check passed again after repairs, same path hash and same counts. Calls ranged from 55 to 128, triangles from 210,727 to 334,988. Across index.js and index.css, the first load grew by 1,471 raw bytes, 416 bytes with each compressed separately using Python gzip at level 9.

**Phone play.** I repeated all 24 gameplay views at 390 × 844 with touch, including 12 fixed steps followed by a wait for shader readiness. The ten street views and two frames in the surf lesson matched exactly. The game positions agree at both cave mouths and after walking through each, and the same car crosses the town edge at the same speed. In the first phone comparison the remaining differences were on the animated learner at the caves and beach, around Nora's face in Go Fish, on the car and road screens, and 12 pixels at the left edge of the screen behind each passport view. I am counting these separately from exact pairs. No cinematic downloads.

**Phone conversation.** The desktop and phone titles and the phone café listening screen match pixel for pixel against main after the fonts and images load. On the introductory card 93 pixels varied by up to 4 RGB levels. The trial build matched main on all four. I used the light-mode s72-cafe link, a saved cinematic choice, a fixed conversation seed, the repository's simulated SpeechRecognition with an extra static off method, and silent WAV responses from the radio fixture in place of unavailable clips. In each build the simulated microphone reached listening, “I'll have a latte.” was understood and Mia answered “Sounds good!” I did not test a physical microphone or the recordings.

I bundled the actual store and speech modules in memory with esbuild and a 390 px touch device. In seven combinations of switch, default and query, explicit town/light choices survived. The unset switch ignored the cinematic default. Ordinary trials and a blocks default started light. Private cinematic started in town, a blocks save or URL restored light, and the URL won over saved style. Only the private build used the simulated denial reason, including when its style was overridden.

## Repeat comparisons

I count **148 exact main versus repaired picture pairs** after controlling for time. These comprise 104 room views, 19 first desktop gameplay views, three desktop road screens, ten phone street views, two phone surf screens, seven further phone views and three title or listening screens. I compared the RGB values of full frames. No masking, tolerance or rescaling.

- With the order reversed and the shader wait separate from the step count, the desktop road briefing, drive and following word frame were identical. I skipped rendering intermediate steps in this repeat, including during the approach, and captured each named frame after rendering. Five pixels on the pre-departure scene still differed by at most six levels.
- I fixed the random idle timers and stance on both phones. Both passport views and all four cave views then matched. Go Fish reached the learner's turn on both with deal seed 229 and silent fixture audio. Cupcake, strawberry, sandwich, apple and pancake appeared in that order. At 12 s the whole hand screen matched. Switching to Nora worked on both, with 1,558 differing pixels within her moving face. One repeat timed out loading the game module under load and passed on a fresh page.
- The 32 desktop Go Fish pixels at the caption and deck badge edges repeated with the build order reversed. Substituting main's exact CSS in the branch page left these same differences. Inserting the scoped rule back into that loaded page produced an identical PNG before and after. The save button remained static with automatic stacking. I cannot account for those edge values and exclude both intro frames from the exact count.
- A separate run of the ten-camera and movement script, changing only the saved style to cinematic and the query to blocks, also passed against the trial. All 180 samples had the original path hash.

## Which files the game actually fetched

The ordinary phone runs requested the same 98 paths under assets/ after stripping the hashes. On desktop one pass prefetched one more ordinary conversation, s33-small-talk.js. This was during play. The title sets above still match exactly. The full ordinary CSS is identical to main after removing the single 97-byte rule gated on the film attribute.

I also ran all 24 phone views against the enabled build with a saved cinematic choice overridden by `?style=blocks`. Against the ordinary branch 20 pairs matched exactly, including all street, passport and cave pictures, the beach and the car at the exit. The other four have moving faces, captions or answer cards. The car reached the same place and speed and entered the word game.

During that trial there were 108 paths under assets/. I traced every one of the 88 requested JavaScript URLs against the emitted modules from an in-memory Vite build with the same switch. 87 were chunks, none with a module under src/game/real/. The remaining town-collision worker is byte-identical on all three builds. No /real/ request. The ten extra assets relative to the ordinary phone game were the small-talk situation and shared pieces split out of the usual game (townCollisionCache, surf-signs, karaokeCopy, libraryRoom, hall, slateCave, wave, karaoke, openSea). In particular hall is the empty cinema hook, and karaoke is from road and kit, verified by the exact chunk names.

## Verification

- `npx tsc --noEmit -p .` passed without diagnostics. `npx vitest run tests/real-` passed all 44 tests in 12 files. I compared the paths in the review table with the git diff mechanically, 56 of 56 covered.
- I ran `npx vitest run` on both checkouts. Timing is a problem on this software-rendered machine. Both report the bank script and the legacy picture setting as failures. In an isolated set of 19 early failures with one worker and 180-second test and hook allowances, the same 17 passed on each checkout. The two remaining assertions are radio-scenes.test.ts:110 (s78-bank, “Here you go.” vs “I also have a driver's license.”) and settings-migration.test.ts:66 (main also unconditionally shows pictures in light mode). I left those behaviors and all repository tests untouched.
- Main finished in 2,185.52 s. 206 of 228 files passed, 22 failed. 3,321 tests passed, 28 failed and 18 skipped. The log shows 22 test timeouts and one hook timeout. Alongside the two assertions above were the six s73-restaurant dessert hints in example-names, and three checks in exterior-ready (fleet requests and island readiness). The same collision-cache file passed on both in a single-worker repeat. Both exterior-ready cases that still failed with extended deadlines on the branch also failed in the original main run.
- As a diagnostic I extended only the test and hook time limits and the exterior-ready polling limit in memory. All original game deadlines and assertions were retained. On the branch 53 of the 55 cases in exterior-ready, layout, ads-board-print, jump-more and town-glow-b7/b9/b12 passed. The two exterior-ready cases that still failed both expected one fleet request and got 12.
- Nine more branch-only cases passed with the longer limits in town-glow-b8/b10/b11, s84-date-round1, loanwords, returning-replies and cave-content. All four checks of street voices, review links and door walking also passed, as did the road word test across 512 runs.
- On main the expanded run of exterior-ready and town-glow-b9 passed 14 of 15. The reduced-motion airport still failed. The linked outdoor conversation passed in this repeat on main only. This difference remains open.
- The branch had not produced a full result at the early cutoff. Its log had flagged 32 files so far, including characters, library-layout, surf, road, traffic, town-collision-cache, exterior-ready, logic-audit-batch2a, logic-audit-batch2c, radio-scenes, town-glow-b12, layout, town-glow-b7, jump-more, ads-board-print, town-glow-b11, town-glow-b10, town-glow-b9, s84-date-round1, town-glow-b8, loanwords, returning-replies, cave-content, street-voices, review-go, door-walk, p26-p29-review, gate-comeback, settings-migration, phone-meeting-camera, numbers, example-names. The final test count and full-suite parity remain unverified.

The assignment ended early. The full runs overlapped with software rendering on this machine. Their raw results differ. Keep the timeouts and the small pixel differences above open for verification on a quiet machine.

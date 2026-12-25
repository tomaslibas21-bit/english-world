no new light

# old-look

I used realistic-sample b36f432e5, origin/main e77f5d94e and 8c7128719 (parent of 424fe8cc1, first Cinematic change). This last tree is the control for both games. Main builds Maple Harbor even with VITE_EDITION=es. The two towns on this branch predate the look. There is no src/editions/en/game/real, public/real-en or tools/real/maple here. The trial English build loads the Spanish town, including the Hotel Mar Azul plan in real/town/plan.ts. I count the one real/ tree as the renderer being tested in both games.

## First visit can get stuck after Retry

A 500 for the small veil-*.js chunk on the first Cinematic start leads to the startup alert. Retry loads the file but can leave the learner looking at “Tap to skip” indefinitely. The button calls endFlight(), which immediately returns. In an isolated reproduction on the Spanish phone I read game.flight = null, hud.flight = true, zone = town, and progress.place = town (130, −8, −1.57) after that second request. The control was still there after 235 s in the broader 404 run.

In src/game/Game.ts, beginFlight starts in town and sets the HUD flag. The first draw saves town before startCinematic imports the veil. Retry destroys the instance, keeping the save and HUD. The next init sees a saved visit, so never starts the flight whose control is still there. This is separate from the learner's regular five-second autosave. Reproduce with `GAME_PORT=5311 DIR=dist node tools/real/bad_line.mjs 500 /assets/veil-`. The check now fails immediately if the button is orphaned.

**Repaired.** Game.savePlace now skips the first Cinematic flight. The airport entry already saves the real place. On de883e2a8, returning 500 for the first veil request and a good response thereafter, one Retry gave game.flight and hud.flight both true, no saved town, then Skip and the Cinematic airport camera. The switch-off path is unchanged.

**A cut-off module was worse.** With HTTP 200 and half a JavaScript file the browser kept the syntax error for that page. Four attempts to start the game failed the same way. On a Cinematic startup SyntaxError, Retry in src/ui/App.tsx now reuses switchPlayMode to reload straight into the 3D game. On the final build I halved veil-*.js. Retry fetched it afresh, with both flight flags true. Skip reached the airport with the new camera. Normal fetch errors still use the in-page retry. If the HTML or initial bundle itself never arrives intact, the app cannot provide a button. That needs a browser reload.

## Switching style at the passport desk

- In a live s65a-passport visit, with one s72-cafe completion already saved, I held the normal five-second save timer at 5, moved x from −14 to −13.75 and clicked the actual Cinematic setting. The original build reloaded with x = −14. Changing back to Blocks in the same gap lost the last move as well. src/ui/Panels.tsx now calls the existing safe place save through Game.ts and gameRef.ts immediately before it changes the setting. The entry is optional for Light mode.
- Repeated on both built games. First reload saved and restored −13.75, then switching back saved −13.50 and restored −13.505, within the game's two-decimal precision. Both saves still had airport, z = −7.4, heading 3.14, one café completion in two visits, one open passport visit, and the new text size 1.3. The settings buttons selected the intended renderer after Continue.
- The active spoken turn itself is lost. After Continue both conv.active and session.active are false. The saved progress contains visits and results, with no resumable copy of a live conversation. I did not synthesize a reply, count a new visit automatically, or change the lesson engine.
- tools/real/change_look.mjs starts the passport conversation again before the reverse change. In Puerto Colibrí I saw the live visit count progress from 1 to 2, both moves saved and restored at −13.75, and the renderer present then absent as expected. I used the same graphics shortcut as for the transfer traces.

- With a style override in the address, Settings highlighted the saved choice instead. An invalid override could also hide the title style even when the game used it. game/worldStyles.ts now resolves the choice in one place for game/style.ts, main.tsx and ui/Panels.tsx. I checked 20 combinations of saved style, URL and build switch. change_look.mjs also passed the real address override and both changes in the final English build, with passport visits 1 then 2, the expected buttons highlighted and both moves restored at −13.75. A private VITE_DEFAULT_STYLE no longer affects the default play mode in switch-off builds.

## Publishing the game

- Trial code was still published with the switch off. A run-time decision in style.ts kept it from executing, but dynamic imports remained reachable to Vite. At b36f432e5 enabling all trial styles adds only about 1.5 KB to the build. src/main.tsx, game/Game.ts, road/view.ts and sea/view.ts now put the build switch at each import site. state/store.ts ignores a private VITE_DEFAULT_STYLE when trials are disabled (otherwise even a fresh phone's Light default can change). game/road/entry.ts keeps the dev-only URL out of the build.
- The other game's pictures and speech sets came from Vite's unconditional copy of public/. Extended the existing scenes filter in vite.config.ts. Select the same voice folder as content/voices.ts, keep the common road skies and shared stickers. The default local test uses v2 for English. These are publication changes, with no change to how the game loads speech. Keep licences.
- The two-edition sound check catches sfx/pool-call-left.mp3 on the old English output. I traced the requests through soundscape.ts, the two townSounds.ts files, world/theme.ts and the pool and Lotería gates. Filtered 25 Spanish-only sounds (1,825,421 bytes) and 9 Go Fish sounds (87,232 bytes) from the opposite editions. I kept shared ball splashes (also in the cinema) and road/pc-music-loop.mp3 (RIDE_SOUNDS loads it in both games).
- Vite 8.3.0 at /, sum of lengths on disk in bytes. Built each with `VITE_EDITION=es npx vite build` and `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite build`, then with en. Off means the switch unset. All twelve builds below succeeded. Main ignores VITE_EDITION, so its two left columns are also English. These are whole directories, including all public files. They are much larger than one visit.

| tree | es off | es styles | en off | en styles |
| --- | ---: | ---: | ---: | ---: |
| main | 299458753 | 299459747 | 299458753 | 299459747 |
| b36f432e5 | 440801264 | 440802818 | 369079806 | 369081361 |
| de883e2a8 | 128595280 | 200591373 | 47300549 | 119294791 |

Final check_dist passed for all four, 1526 / 2416 / 771 / 1661 files respectively. No maps, notes, raw source or test HTML. Only licence .txt files. Final `npx tsc --noEmit -p .` exited 0 with empty output, including audio.

- New check `node tools/real/check_dist.mjs DIR es [--styles]` (also en). Before repairs, even styles off copies all 64,875,086 bytes of real/. Both games carry each other's audio manifests. Spanish carries 239,011,214 bytes of English v1 voices. English carries Spanish ads, cards and ten Spanish photo stickers. Both ship raw TypeScript (main too). Even on a copy with the unused public files removed the check catches assets/mode-CQwv0qJb.ts in all four, the development retry URL in road/entry.ts. No .map, notes or test HTML seen.
- A fresh Spanish 3D phone visit, 430×932 at 3×, Woman, skipped flight, counting unique response URLs as in loads.mjs (gzip for text). About 11,280 KiB at landing, 11,556 KiB after 25 seconds. Slow software graphics, indexed draws suppressed for this network run. The old title deck beneath the new one still loads a 141,746 byte picture in Spanish, all six title pictures in English. real/ui/title.css hides those slides.

## First visit

Fresh local Chromium, 430×932 at 3× or 1440×810 at 1×. Woman, 3D town, allow about 9 s on title, Go, skip flight, wait through first 25 s in airport. b36f432e5 with loads.mjs instrumentation, software graphics (draw calls suppressed for the download runs, simpler shaders in some runs). These are byte measurements only. Count each URL once as in loads, include index.html, gzip level 7 for text, raw lengths otherwise. No headers. The server allows 20 min reuse. Concurrent background work makes the split between stages variable.

| cumulative bytes | title | flight begins | airport | +25 s |
| --- | ---: | ---: | ---: | ---: |
| es phone | 4338314 | 8997935 | 11557748 | 11840600 |
| en phone | 4450248 | 8468226 | 10434328 | 10800201 |
| es computer | 3556617 | 13961824 | 18482969 | 19226812 |
| en computer | 6171025 | 12073008 | 16968707 | 17756032 |
| es phone, slow | 1283193 | 9864565 | 12867013 | 13149865 |

- 221 URLs by the first Spanish phone landing, including 113 under /real/. All 61 .bin files have gzip headers, including fleet and town collision. WebP, WOFF2 and the other media arrive as files. Do serve text compressed. The two Spanish voice lists alone cost 1,564,945 bytes even compressed. Voice setup starts immediately and can be needed by the first line. No change to voice data.
- The hashed /assets/ filenames can be cached across visits. /real/ (including the shaders, light, people and room data), /loading.css and /audio-es/*.json keep their addresses when their contents change. Revalidate those at deployment, or version the containing game address together. A long immutable cache on them can pair new geometry with old light.
- In the Spanish computer trace the same three worker scripts were requested 2, 4 and 2 times (291031, 131112 and 12751 encoded bytes respectively), veil/cafe.webp twice. Second page resource timings showed zero transfer. cast.bin and the bold Nunito font also recur in request logs. A second request is not always a second body on the wire. Worker-internal transfers aren't all in window.performance. Ahead-of-time loading in real/ui/ahead.ts relies on a working cache.
- Slow run used 400 ms and 125000 bytes/s in Chromium on the page. It reached passport control with a Cinematic camera. The fleet pack was aborted after 3 s, then all ten original car models were requested (709687 bytes). A longer flight also brought in extra street people and window views. Time spent rendering here is not a prediction for a phone.

I reproduced the 3 s fleet timeout with a 3350 ms response. The normal game cancelled it. After bePatient(60000) was set for Cinematic it returned all the bytes. game/startupTask.ts and game/fleetTransfer.ts now apply that existing allowance to the fleet transfer too.

On the final Spanish phone under the same 400 ms and 125000 bytes/s throttle, the fleet completed without any individual .glb requests. 1,174,596 bytes by Go, 9,079,018 by flight, **11,638,783 by walking**, 11,921,635 after 25 seconds. The 12 MB target is decimal. Some of the decrease came from the shorter flight doing less background work. The server compressed text. The page throttle does not necessarily cover nested worker requests. A server sending the manifest unpacked or disabling reuse could exceed this budget.

I repeated the ordinary visits on de883e2a8, using the same recording points and compression. All four had the Cinematic camera at passport control. Both phones were below 12 million bytes at walking. On the Spanish phone four more vehicle models (bus, colectivo, convertible and firetruck) added 282852 bytes in the following 25 seconds, taking it just over 12 million. The busy computer ran the title for 13.9 s in Spanish and 16.3 s in English. Whether background data made the title column depended on scheduling.

| final cumulative bytes | title | flight begins | airport | +25 s |
| --- | ---: | ---: | ---: | ---: |
| es phone | 4196679 | 9185866 | 11745631 | 12028483 |
| en phone | 4154546 | 7578821 | 10138617 | 10504490 |
| es computer | 6161778 | 13266310 | 18414158 | 19015237 |
| en computer | 3372849 | 12314518 | 16672996 | 17460321 |
| es phone, slow | 1174596 | 9079018 | 11638783 | 11921635 |
| en phone, slow | 1180798 | 7697342 | 10138617 | 10504490 |
| es computer, slow | 1476652 | 13399551 | 18931881 | 19532960 |
| en computer, slow | 1428505 | 12256920 | 17265213 | 18052538 |

On the slow English phone the fleet pack also held, with no individual car model downloads. It reached the Cinematic airport with exactly the same total as the normal visit. Both slow desktop runs also reached the Cinematic airport without fetching any individual .glb file.

### Why one healthy phone trace increased

The final unthrottled Spanish phone trace reached the airport with 187883 more bytes than its first run. Comparing through +25 s gives the same difference. Fifteen extra background paths including birds.mp3, the next situations and mini-game code accounted for 290740 bytes. Two more mode-*.js chunks accounted for 38582. All existed in the first build. Removing the hidden slide saved 141746. The remaining difference on the matched requests was 307 bytes. To check for actual code growth independent of timing, I summed every .js, .html and .css file in each styles build with gzip level 7. Spanish went from 7037722 to 7037219 bytes (−503), English from 5829183 to 5829306 (+123). No new media.

### Title repair

src/ui/Title.tsx now omits only the slide nodes when dressTitle has actually put the film background on the page. I measured img elements and resource entries for title/ or scenes-es/ on all six fresh pages, even forcing ?style=cinematic on the two ordinary builds. Before, es had 1 and en 6. With this fix both had 0, with both conversation bubbles intact. The switch-off builds still had 1 and 6 respectively. This saves 141746 bytes in Puerto Colibrí and 295916 in Maple Harbor before pressing Go.

## Broken line, original game

- On the first request for Game-*.js a 404 during preparation still allowed a second request and a Cinematic landing. A 500 for veil-*.js led to the startup alert. Retry requested it again and reached the flight. The landing probe timed out there with the skip control still present. A single status-200 HTML response for clouds-s.webp let the learner enter the airport, but permanently in Blocks for that visit. No second request. First-response 404s or HTML on all reached real/*.webp likewise fell back to Blocks. Cutting each requested real/*.bin in half on first receipt still reached the airport with the new camera, with warnings for missing people.
- tools/real/bad_line.mjs can give each matching pathname one bad reply (including a retry with a changed query) or throttle the page. Use a static build at / with GAME_PORT and DIR. Playwright routing disables the usual HTTP cache, so use the ordinary loads run for the size.

### Network follow-up

* In game/real/stage.ts the sky, field and town lights now retry once after 400 ms with a fresh query. On the rebuilt game I replaced the first response to each of clouds-s, field, field-side and all five light-*-s WebPs with HTML. Each of the eight paths was requested exactly twice. The learner reached the airport with the Cinematic object present. eye() was still null at the instant of landing. Repeating on de883e2a8 and allowing the room to draw confirmed the Cinematic camera with the same eight failed requests and eight retries.
* A broader run failed the first response to every distinct local pathname, including the document, with a 404. Counted paths across retries, clicking Retry when offered, starting a fresh visit after failure or fallback, stopping on first Cinematic airport camera. 221 paths over 6 visits, 185 requested again including manual restarts. A document failure and then an entry script failure needed a reload. Startup alerts worked through Game and veil imports. Before the flight save repair the stale Skip control blocked the third visit. With the town worker and shapes import both missing the fourth landed in Blocks. An unavailable airport module left the fifth with the Cinematic object but no Cinematic room. The sixth landed with the new camera. These are grouped faults, so a preceding failure can delay when another path is first requested.

* The equivalent first-500 run recovered after 6 visits and 222 paths, including 185 repeats. Cutting every reached file at half length instead took 5 visits and 255 paths including 210 repeats. A half JavaScript module can make the browser remember a SyntaxError. Pressing Retry four times after Start returned the same error each time. A new page could load it. A half entry script could not even show the form.

The path counts below cover phone in Spanish and desktop in English. A pair gives distinct paths / paths seen at least twice, with manual starts included. The test deliberately breaks each newly reached path once. It does not imply each one retries by itself. HTML here means HTTP 200 text/html, including for pictures. Cut means half the raw bytes with the original content type.

| build | 404 | 500 | cut | HTML |
| --- | ---: | ---: | ---: | ---: |
| es phone | 221 / 185 | 222 / 185 | 255 / 210 | 228 / 186 |
| en computer | 209 / 166 | 212 / 166 | 244 / 165 | 209 / 167 |

These sweeps were on the intermediate builds at ports 5327 and 5329, before the flight and module retry fixes. All eight ultimately reached a Cinematic airport, seven on visit six and the Spanish cut run on visit five. The English desktop also got stuck on Skip after the failed veil request. To repeat, use `GAME_PORT=5311 DIR=dist node tools/real/bad_line.mjs 404 . --sweep` and substitute 500, cut or html. Add --pc for the computer. Swap in one path pattern and omit --sweep to see an isolated first failure. I used an instrumented version with faster software rendering and programmatic button clicks. WebGL performance is outside the measurement.

### Paths skipped by an earlier failure

I compared the paths covered in each sweep with the healthy visit through arrival, accounting for changed Vite hashes and keeping the counts of identically named chunks. There were 238 URLs on the final Spanish phone. Of those, 41 were missing from the first 404 sweep and 41 from the first 500 sweep. On de883e2a8 I let the earlier requests through, then failed those paths the first time each came up. Both runs hit 39, reached the airport with the new camera and logged warnings for the missing background activity and people. Looking at requests on those same visits, 1 repeated after a 404 and 14 after a 500. The failure of animals-*.js itself keeps it from ever asking for life-s.bin. A second round gave just life-s.bin and cast/diaz-locks-s.webp a first 404, then a first 500 on a fresh page. Neither path repeated during those visits. Both reached the Cinematic airport, with no uncaught error.

With the two rounds together, each of the 238 Spanish phone paths was covered for each fault type. The cut run needed 5 extra paths and HTML needed 38. All the extra visits reached the new camera with no uncaught error. Among the extra paths, none repeated after a cut and 29 after HTML. This coverage counts the logical path in the first sweep or the final follow-up, and does not claim an isolated test of every URL.

The English computer requested 226 URLs through arrival. The first 404 follow-up caught 39 more paths. The second caught the remaining 3 (life.bin, wheel-kit-*.js and cast/diaz-locks.webp). No repeats among the 42. The console logged missing animals and wheels. Both visits reached Officer Diaz at the airport with the new camera. In the same way, the extra 500, cut and HTML runs covered all their outstanding paths. Both visits per fault reached the Cinematic airport without an uncaught error. These numbers include the second round. The counts in the earlier sweep table are separate.

| Healthy paths through arrival | Extra 404 paths / repeated | Extra 500 paths / repeated | Extra cut paths / repeated | Extra HTML paths / repeated |
| --- | ---: | ---: | ---: | ---: |
| es phone, 238 | 41 / 1 | 41 / 14 | 5 / 0 | 38 / 29 |
| en computer, 226 | 42 / 0 | 39 / 29 | 6 / 0 | 42 / 32 |

That accounts for the paths through first steps on these two profiles. The other two profiles had healthy and throttled visits. Background work can bring in different people and views on a longer flight. In particular these numbers do not cover every file that could be requested elsewhere in the game.

To repeat this comparison, take stages 1–3 of `loads.mjs --skip --list` on a healthy build. Compare the paths with the first responses logged by `bad_line.mjs 404 . --sweep`. Run the remaining pathnames as an anchored regular expression with the same fault and without --sweep, so their parents can load. Repeat with any still missing. Kept the same phone or desktop tier throughout each comparison. The groups exercise interactions between failures. Each path requested again counts once, irrespective of who asked again.

### Two failures at once

The grouped 404 run raised a page error from shapes-*.js even though the game went on in Blocks. In src/game/real/stage.ts the town shapes promise can reject before the parallel fetch of the sky finishes and before we get to await it. Attached a failure handler immediately, keeping the later await and normal fallback. On de883e2a8 I gave both worker scripts and the shapes import a first 404. One worker was requested again. The game logged the missing fallback module once, raised no page error, kept both flight flags in step and landed in Blocks at passport control.

## What was compared

- On a fresh phone profile loads.mjs entered Light mode (no Game chunk or town, just the situation list) and on Maple Harbor it waited for “Woman” where the page says “Moteris”. It could count an airport without ever seeing a flight. tools/real/loads.mjs now selects 3D explicitly, accepts either label, waits for flight and actual airport, includes index.html and supports --skip.
- The specified three-dot diff warns of multiple merge bases (f741f33b2, 99cc1fc69, e2d170220). With Git's first choice it includes 3,317 files, +448,899 / −7,568 outside the look, including building the Spanish game. I separated the pre-existing fork at 8c7128719 and reviewed every added and removed line since then outside the exclusions (51 files, +629 / −133). No assumptions of parity with unrelated changes on main.
- Detached copy only, git merge --no-commit --no-ff origin/main stops with 595 paths (480 add/add, 115 content). By directory 401 src, 143 tests, 40 tools, 5 public, 3 docs, 1 logs, .gitignore and vite.config.ts. Exact list with git diff --name-only --diff-filter=U in that copy. No merge on this branch.

## Blocks, no style switch in the build

- I also read the full -U0 three-dot diff by script, comparing each signed line by path and multiplicity to the same diff ending at 8c7128719. Of 456,467 lines, 455,815 already occur there. All 652 remaining lines and 110 displaced ones are accounted for by the 51-file review. No Cinematic, /real/, VITE_DEFAULT_STYLE, VITE_WORLD_STYLES or real-wait change in another file.
- The empty renderer and town slots take the original paths. Town, sign and ambient generators run synchronously in order. With no eye, feet or active game overrides, camera, collision, car and hop logic use the original values. Steer uses the same angle and Gait.soft is zero. Mini-game getters and optional marks, cinema draw and projection hooks default to the old values. Car byte limits moved verbatim. Startup retains 10 s. Extra record keeping (e.g. pose and cue copies, the voice clock and gym beat) and chunk boundaries mean this isn't a byte-identical build. Speech only differs for the private page's .off shim. The earlier reset change disables progress writes between confirmed deletion and reload in every style. That protects against immediately recreating a deleted save, so I retained it.
- `CHROME=/usr/bin/chromium node tools/real/old_look.mjs en 5314 5318` on b36f432e5 then today's main. 640×360 low, seeded, first frame stopped, same 10 views, forced ?style=cinematic ignored. 180 calls to the actual player update at 1/60 s (30 each W, Shift+W, W+A, D, S, coast). Every xyz and heading identical (SHA-256 of JSON aadda0b040ccf4eaff598f15f3665259a4c4e71bbb790161b4b0c74ef14c55d2). The ten draw counts differ from main. Do not expect this comparison to pass against a different town.

| x,z | main calls / triangles | b36f432e5 en |
| --- | ---: | ---: |
| 84,-14.5 | 127 / 327116 | 290 / 277480 |
| 117,-10 | 79 / 212459 | 130 / 192773 |
| 56,-7 | 62 / 268730 | 117 / 202931 |
| 13,-6 | 67 / 253331 | 152 / 222116 |
| -10,-6 | 71 / 272631 | 161 / 229934 |
| -40,-10 | 128 / 334988 | 297 / 269388 |
| -58,-8 | 72 / 273537 | 154 / 240628 |
| -87,-10 | 55 / 210727 | 94 / 161130 |
| -22,25 | 106 / 298846 | 228 / 222282 |
| 0,-40 | 86 / 279195 | 217 / 232436 |

### Paired runs against the parent of the look

Both old_look.mjs comparisons passed with exactly equal arrays for all ten views and all 180 updates. I repeated both pairs on de883e2a8 and got the same results with full draws enabled. English before the look and after the pruning matches the English column above. Spanish before and after has the following calls / triangles, in the same camera order.

    188/343848 101/177443 89/193863 85/196824 92/227492
    173/288225 91/227101 89/235465 142/232643 115/250359

The Spanish step hash was 3e1e3a04089992aba74f935e6f716447c77d2100ffdd0e577ad2e3a0313ae39f both times. Neither pair requested a real/ URL even with ?style=cinematic. Between main and the parent alone there are 296 changed files in src/game, +31617 / −19809. The main rendering difference predates Cinematic.

### Files requested with trial styles disabled

I compared the multiset of paths from loads.mjs --off --list, replacing only the eight-character Vite hashes. The main English visit had 64 URLs and the pre-look English one 61. For example, main asked for mh-town-collision, the worker, ads-mh, lighthouseIsland and carVisuals chunks absent in the pre-look trace. Comparing the pre-look game with b36f432e5 instead, es went from 68 to 72 and en from 61 to 65. In both, gymMat.js disappeared and two mode.js, libraryRoom.js, karaokeCopy.js and hall.js appeared as split chunks. On the slow software renderer some background lessons were still pending after the 25 s window and I saw one optional birds.mp3 in Spanish. Compare with the same rendering and delay.

On the final controlled runs through 25 s after arrival the Vite guards restored the old split. All 68 paths in es and 61 in en matched the parent of the look, with zero additions or omissions after removing hashes. All bodies apart from JS and the entry HTML also matched byte for byte (14 es and 22 en). No trial request in any off trace. Spanish went from 3,833,259 to 3,835,672 bytes (+2,413) and English from 2,585,715 to 2,588,101 (+2,386). The main English visit reached 2,707,142 bytes in the same window. Under the raw no-switch comparison to main we therefore have different files, different views and the same English steps.

## Vitest

The repository has different suites at the two tips. I ran `npx vitest run` with the heavy job lock. Browser work can still push a five-second test over time on this machine. Counts below are by file, omitting .test.ts. A bare name means one failure.

* Main's first run was interrupted before the summary under heavy software-rendering load. It had 54 failures in 24 files so far. taxi-camera, characters ×3, surf, library-layout ×4, car-water ×6, taxi, logic-audit-batch2b ×5, town-collision-cache ×2, exterior-ready ×7, traffic ×2, logic-audit-batch2a ×4, logic-audit-batch2c ×3, radio-scenes, ads-board-print ×2, s84-date-round1 ×2, returning-replies, cave-content, street-voices ×2, p26-p29-review, gate-comeback, settings-migration, phone-meeting-camera, numbers, example-names. The full repeat with --testTimeout=180000 finished in 1266.56 s. All 228 files ran, 3358 tests passed, 5 skipped and 4 failed. The complete failure list is example-names (six missing hint entries), radio-scenes (s78-bank), settings-migration (pre-v6 pictures) and exterior-ready (discarding an old collision reply and restoring in a new game, its own 10 s timeout).
* Hunt first run, all projects. Vitest reported 6265 passed, 30 failed, 55 skipped, plus a worker interruption. Of 434 files, 411 passed, 22 completed with failures and one did not finish in that process. I stopped only the last worker, es-lt/learner, after 19 of 72 cases to repeat that file in four disjoint groups (the first run included one failing coverage assertion). Of the 30 failures, 18 were reported as test timeouts.
* en timeouts in characters, logic-audit-batch2c ×2, numbers, phone-meeting-camera. Other failures in gloss-literal and natural-translation (missing origin/spanish-edition comparison reference), session-confirmation (display history), settings-migration (pre-v6 pictures). Automatic approval review rejected fetching origin/spanish-edition to create the missing local tracking reference because the branch is outside the task. I left it alone.
* es timeouts in ads-board-print ×2, barista, gate-comeback, glow-b11-art, library-layout ×2, ruins, shoulders ×2. Also first-exterior (palette load not observed in the test's own 4 s wait), example-names (18 hint manifest entries), hear-check (probada/aprobada), radio-scenes ×4 (s65b-baggage, s66-taxi, s78-bank and s91b-police). No changes to voices or lessons. I checked the example-names test, its example variables, audio keys, tools/es-voices, src/editions/es and public/audio-es against 8c7128719. All unchanged.
* es-lt timeouts in es/ads-board-print, gate-comeback, ruins. learner also reports one missing Lithuanian s63-party line.

### Comparing failures with the parent of the look

I repeated the failing test names (except the 742 s Spanish hint enumeration) with two workers and --testTimeout=180000 on de883e2a8 and 8c7128719. This selected 33 tests in each tree, including matching cases in more than one project. Hunt had 19 pass and 14 fail. Pre-look had 20 pass and 13 fail.

The same ten issues repeated in both, including the two unavailable comparison checks. The radio checks reported missing learner examples declare/7/chocolate and talk_from/0, a bank reply after the scripted ending and a police example the engine did not understand. In English, gloss-literal, natural-translation, session-confirmation and settings-migration. In Spanish, hear-check and the same four radio-scenes. In es-lt, learner coverage. The remaining failures moved with machine load. Ads frame checks hit the file's own 30 s limit in both Spanish projects in both trees. The portrait print case did so only in es on hunt. The fleet palette missed its 4 s wait once in es on hunt and once in es-lt before the look.

### Without other jobs

With the browser runs over, I ran main's failed exterior-ready case alone. It passed. On hunt the two ads-board-print cases and the fleet case ran serially in es and es-lt, all six passing in 97.62 s with their own deadlines unchanged.

For es-lt/learner I used four name filters, one project and one worker per filter. I matched the completed case names to all 72 in the original worker, with no gaps or duplicates. 70 passed. The same missing s63-party line failed. The s84-date simulation exceeded its 300 s deadline (324560 ms). Repeated alone with the same test and deadline, it passed (188.05 s including Vitest startup). I have kept the original failure counts separate from these reruns.

All the timeouts and the fleet wait therefore have passing reruns. This is not a clean Vitest result. The hunt has the ten reproducible or missing-reference results above plus the Spanish example-names assertion. Main has three remaining assertions. No change to a lesson, voice, translation, townsperson or test expectation in this hunt.

## Joining today's main safely

The two ends were b36f432e5 and e77f5d94e. The 595-path list below is also exactly the result of `git merge-tree --write-tree --name-only --no-messages de883e2a8 e77f5d94e` after the tree ID. The command exits 1 for conflicts. The largest groups are 197 game, 119 UI, 56 content and 143 tests. Even main.tsx, Game.ts, the store, Vite, all three shared stickers and both card flip sounds need decisions.

**The diagnostic join fails all four builds.** mapMarks.ts imports HARBOR_SURF absent from both editions of world/surf.ts. English also has voices.ts importing KEEPER_NPC absent from content/npcs.ts. There are 604 TypeScript diagnostics, including missing ConversationCopy and registerLearnerNotes. A fail-fast `npx vitest run --bail=1` in the copy failed to collect car-water (undefined approach) and cave-quest (undefined map in slateCave), and reported taxi-camera (undefined start) plus a characters timeout. This is a result for the diagnostic conflict choices only.

1. Pin both SHAs. Start clean in a separate disposable worktree. I used `git worktree add --detach /workspace/join b36f432e5`, linked node_modules, then ran `git merge --no-ff --no-commit e77f5d94e` in the copy. Save `git diff --name-only --diff-filter=U` before resolving. The real branch is never the place to try this. Discard a trial with `git merge --abort` there.
2. Keep the two-edition build, imports, content selection and save keys. Review both sides per feature. Bring main's English town, new activities and copy into English deliberately. Preserve Spanish overrides and the shared game's optional renderer hooks. Pair changed APIs with their callers and tests. Resolve the five binary conflicts from the source art/sound inventory. Check generated content against its inputs. Be especially careful with clean additions for main-only features that have no matching engine in the older game.
3. For diagnosis only I took the hunt side of the unresolved paths in the disposable copy. This still leaves 711 added and 224 modified files from main. It is not a proposed resolution. Compare against both pre-merge baselines. Run the four builds, file checks, type check, all Vitest projects and both towns' flight, progress and deterministic camera probes before accepting a real join. Do not select one whole side blindly.

<details>
<summary>All 595 conflicting paths, grouped by directory</summary>

#### content (115)

- `./`  `.gitignore`, `vite.config.ts`
- `docs/`  `CHARACTERS.md`, `RADIO.md`, `WALKING.md`
- `src/`  `main.tsx`
- `src/content/`  `ambient.ts`, `npcs.ts`, `radio.ts`, `types.ts`
- `src/content/situations/`  `index.ts`, `s66-taxi.ts`, `s84-date.ts`
- `src/convo/`  `compose.ts`, `dialogue.ts`, `ipa.ts`, `nlu.ts`, `soundalike.ts`, `speech.ts`, `suggest.ts`
- `src/dev/`  `climbAudit.ts`
- `src/game/`  `Game.ts`, `LightGame.ts`, `ambient.ts`, `audio.ts`, `camera.ts`, `coach.ts`, `cutout.ts`, `dog.ts`, `dust.ts`, `fade.ts`, `gameRef.ts`, `guidance.ts`, `ledges.ts`, `nav.ts`, `session.ts`, `soundscape.ts`, `water.ts`
- `src/game/characters/`  `Character.ts`, `StyledCharacter.ts`, `builders.ts`, `index.ts`
- `src/game/rides/`  `Rides.ts`, `drive.ts`, `ground.ts`, `shapes.ts`
- `src/game/surf/`  `Surf.ts`, `logic.ts`, `play.ts`, `store.ts`
- `src/game/world/`  `car.ts`, `interiors.ts`, `layout.ts`, `rides.ts`, `roomPeople.ts`, `surf.ts`, `theme.ts`, `town.ts`, `util.ts`
- `src/radio/`  `index.ts`, `output.ts`, `radio.ts`, `songs.ts`
- `src/state/`  `cards.ts`, `progress.ts`, `store.ts`
- `src/ui/`  `App.tsx`, `Cards.tsx`, `Conversation.tsx`, `Guide.tsx`, `Hud.tsx`, `Interlinear.tsx`, `LightHome.tsx`, `Panels.tsx`, `Radio.tsx`, `ReportProblem.tsx`, `SceneBackdrop.tsx`, `SceneIntro.tsx`, `Surf.tsx`, `Title.tsx`, `Toasts.tsx`, `answer.css`, `cards.css`, `icons.tsx`, `light.css`, `natTip.ts`, `playMode.ts`, `radio.css`, `styles.css`, `surf.css`, `title.css`
- `tests/`  `audio-buffer.test.ts`, `audio.test.ts`, `characters.test.ts`, `coach.test.ts`, `guidance.test.ts`, `intro.test.ts`, `layout.test.ts`, `play-stats.test.ts`, `radio.test.ts`, `session-confirmation.test.ts`, `session-microphone.test.ts`, `surf.test.ts`, `traffic.test.ts`
- `tests/browser/`  `climb.mjs`, `mobile-controls.mjs`, `phrase-rows.mjs`, `radio.mjs`, `surf.mjs`
- `tools/`  `casting.ts`, `check-content.ts`, `enumerate.ts`, `scene-walk.ts`, `sim-play.ts`, `voice-batch.ts`

#### add/add (480)

- `logs/polish/`  `cap-road.mjs`
- `public/photowalk/`  `cover.webp`, `lighthouse.webp`, `mailbox.webp`
- `public/sfx/`  `card-flip-1.mp3`, `card-flip-2.mp3`
- `src/`  `town-collision-url.d.ts`
- `src/content/`  `ask-way-lines.ts`, `barista-lines.ts`, `barista.ts`, `billiards-hear-forms.json`, `billiards-lines.ts`, `bookCapability.ts`, `bookReviewSource.ts`, `bookSource.ts`, `gloss-allow.ts`, `gym-entry.ts`, `gym-lines.ts`, `gym.ts`, `karaokeCopy.ts`, `keepsakes.ts`, `kit-hear-forms.json`, `library.ts`, `notes-lt.ts`, `offered-hear-forms.json`, `phoneCalls.ts`, `phoneMeeting.ts`, `photo-reading.ts`, `photo-walk-lines.ts`, `phrase-card-ui.ts`, `phrase-context.ts`, `radioSpots.ts`, `road-lines.ts`, `road-vocabulary.ts`, `road.ts`, `route.ts`, `say-it.ts`, `scene-intros.json`, `sea.ts`, `situationIcons.ts`, `street.ts`, `surf-hear-forms.json`, `taxi-lines.ts`, `taxi.ts`, `townQuests.ts`
- `src/content/ads/`  `course.ts`, `index.ts`, `pictures.ts`, `types.ts`
- `src/content/radioScenes/`  `pack.ts`, `types.ts`, `voice.ts`
- `src/content/situations/`  `catalog.ts`, `meta.gen.ts`, `x01-pool-hall.ts`, `x02-photo-walk.ts`
- `src/dev/`  `KaraokeHarness.tsx`
- `src/game/`  `exteriorAssets.ts`, `fleetPack.ts`, `fleetTransfer.ts`, `gamepad.ts`, `keepsake.ts`, `padButtons.ts`, `padLink.ts`, `prefetch.ts`, `startupTask.ts`, `sunShadow.ts`, `talkFraming.ts`, `talkLayout.ts`, `talkMeshRange.ts`, `talkShot.ts`, `town-collision.worker.ts`, `townCollision.ts`, `townCollisionCache.ts`, `townCollisionPreparation.ts`, `townCollisionTransport.ts`
- `src/game/ads/`  `audit.ts`, `board.ts`, `illustration.ts`, `printLayout.ts`, `readingView.ts`, `rotation.ts`, `spots.ts`, `world.ts`
- `src/game/arcade/`  `art.ts`, `cabinets.ts`, `mode.ts`, `props.ts`, `records.ts`, `reviewGo.ts`
- `src/game/barista/`  `framing.ts`, `menu.ts`, `mode.ts`, `props.ts`, `shift.ts`, `store.ts`, `tray.ts`
- `src/game/billiards/`  `calls.ts`, `mode.ts`, `store.ts`, `table.ts`
- `src/game/cave/`  `Cave.ts`, `plan.ts`, `quest.ts`, `routing.ts`, `stonePhrases.ts`, `zone.ts`
- `src/game/characters/`  `heroOutfit.ts`
- `src/game/cinema/`  `film.ts`, `mode.ts`, `program.ts`, `state.ts`
- `src/game/gym/`  `entry.ts`, `mode.ts`, `poses.ts`, `round.ts`
- `src/game/karaoke/`  `microphone.ts`, `mode.ts`, `practice.ts`, `stage.ts`, `store.ts`
- `src/game/kit/`  `boardFaces.ts`, `dialogue.ts`, `host.ts`, `learnerTurn.ts`, `lines.ts`, `miniGameFeel.ts`, `modes.ts`, `openSea.ts`, `openSky.ts`, `phrases.ts`, `sayIt.ts`, `sayItWords.ts`
- `src/game/library/`  `jackets.ts`, `readingSeat.ts`
- `src/game/life/`  `reacts.ts`, `townReactions.ts`, `townVoice.ts`
- `src/game/noticeboard/`  `posting.ts`, `prop.ts`
- `src/game/phone/`  `Phone.ts`, `meeting.ts`
- `src/game/photowalk/`  `finder.ts`, `mode.ts`, `state.ts`, `subjects.ts`
- `src/game/rides/`  `carWater.ts`, `carWaterEffects.ts`, `carWaterRecovery.ts`, `crash.ts`, `runSound.ts`, `speedFeel.css`, `speedFeel.ts`
- `src/game/road/`  `coursePhrases.ts`, `entry.ts`, `gateAudio.ts`, `gates.ts`, `karaoke.ts`, `lift.ts`, `mode.ts`, `phraseEntries.ts`, `phrasePool.ts`, `ranges.ts`, `rideTranslations.ts`, `route.ts`, `run.ts`, `selection.ts`, `store.ts`, `track.ts`, `view.ts`, `wordForms.ts`, `wordKinds.ts`, `words.ts`
- `src/game/sea/`  `birds.ts`, `entry.ts`, `look.ts`, `mode.ts`, `store.ts`, `view.ts`
- `src/game/street/`  `StreetLife.ts`, `lines.ts`, `props.ts`, `schedule.ts`, `types.ts`, `words.ts`, `world.ts`
- `src/game/surf/`  `mode.ts`, `wave.ts`
- `src/game/talkNatural/`  `binding.ts`, `contract.ts`, `exchange.ts`, `feedback.ts`, `inspection.ts`, `mouth.ts`, `pose.ts`, `seed.ts`, `session.ts`, `view.ts`
- `src/game/taxi/`  `mode.ts`, `route.ts`, `sightline.ts`, `stopBay.ts`, `store.ts`
- `src/game/world/`  `boatRide.ts`, `cafePastries.ts`, `carFleet.ts`, `carModelLoader.ts`, `carModels.ts`, `carVisuals.ts`, `gym.ts`, `libraryRoom.ts`, `lighthouseTower.ts`, `roadExit.ts`, `talkNatural.ts`, `townHallPrint.ts`, `walkerPlaces.ts`
- `src/passport/`  `course.ts`, `presentation.ts`, `stamps.ts`, `usePassport.ts`, `words.ts`
- `src/radio/`  `bookChannel.ts`, `books.ts`, `karaokeSession.ts`, `sceneProgram.ts`, `scenes.ts`
- `src/state/`  `townNotes.ts`
- `src/ui/`  `AdCard.tsx`, `Arcade.tsx`, `BackpackTool.tsx`, `Barista.tsx`, `Billiards.tsx`, `BookPicker.tsx`, `BookRadio.tsx`, `BookReader.tsx`, `Cave.tsx`, `CaveGlyphReader.tsx`, `Cinema.tsx`, `Gym.tsx`, `KaraokePicker.tsx`, `KaraokeStage.tsx`, `MapPlaces.css`, `MapPlaces.tsx`, `Notebook.tsx`, `NotebookSound.tsx`, `NoticeboardSheet.tsx`, `PassingLineTap.tsx`, `Passport.tsx`, `PhoneRing.tsx`, `PhotoPrint.tsx`, `PhotoReading.tsx`, `PhotoWalk.tsx`, `ReactBubble.tsx`, `Road.tsx`, `ScenePicker.tsx`, `SceneRadio.tsx`, `SceneStory.tsx`, `ScrollCue.tsx`, `Sea.tsx`, `SongCover.tsx`, `TalkSettings.tsx`, `Taxi.tsx`, `TextArrival.tsx`, `TextThread.tsx`, `ads.css`, `arcade.css`, `barista.css`, `billiards.css`, `books.css`, `cinema.css`, `gamepad.css`, `gamepad.ts`, `gym.css`, `karaoke.css`, `libraryBookFM.ts`, `mapPacking.ts`, `notebook.css`, `notebookAudio.ts`, `notebookData.ts`, `noticeboard.css`, `passingLine.css`, `passport.css`, `reactBubble.css`, `replayNpc.ts`, `road.css`, `sceneStory.css`, `sceneStoryCore.ts`, `situationIconNodes.gen.ts`, `taxi.css`, `townPhone.css`, `townQuests.css`
- `src/ui/kit/`  `ContextHint.tsx`, `GameExit.tsx`, `GateInk.tsx`, `GlossLine.tsx`, `NpcCaption.tsx`, `NpcCaptionLayer.tsx`, `PhraseChooser.tsx`, `PhraseReview.tsx`, `PhraseReviewBody.tsx`, `PhraseSave.tsx`, `SayIt.tsx`, `ScoreCard.tsx`, `StonePhraseCard.tsx`, `WordGates.tsx`, `WordRideTouch.tsx`, `glossLine.css`, `phraseChooser.css`, `phraseLine.ts`, `phraseReview.css`, `phraseSave.css`, `sayIt.css`, `scoreCard.css`, `stonePhraseCard.css`, `wordGates.css`
- `src/ui/library/`  `CoverCarousel.tsx`, `useShelfScroll.ts`
- `src/ui/street/`  `StreetBubbles.tsx`, `StreetCard.tsx`, `bubblePlacement.ts`, `street.css`
- `tests/`  `barista-mode.test.ts`, `barista-render.test.ts`, `billiards-mode.test.ts`, `book-review-source.test.ts`, `book-windows.test.ts`, `car-models.test.ts`, `context-tags.test.ts`, `crash.test.ts`, `early-gate-phrases.test.ts`, `gamepad-input.test.ts`, `gate-audio-loading.test.ts`, `gate-comeback.test.ts`, `gate-ink.test.ts`, `gate-selection.test.ts`, `gloss-literal.test.ts`, `gym-mode.test.ts`, `gym-poses.test.ts`, `gym-round.test.ts`, `hands.test.ts`, `jump-more.test.ts`, `karaoke-controls.test.ts`, `karaoke-echo.test.ts`, `karaoke-gap-word.test.ts`, `karaoke-lyrics.test.ts`, `karaoke-mic.test.ts`, `karaoke-mode.test.ts`, `karaoke-picker.test.ts`, `karaoke-rate.test.ts`, `keepsakes.test.ts`, `learner-name.test.ts`, `lift.test.ts`, `mode-kit.test.ts`, `npc-caption.test.ts`, `numbers.test.ts`, `offered-answer.test.ts`, `on-device-speech.test.ts`, `passing-line-ui.test.ts`, `phone.test.ts`, `photowalk.test.ts`, `phrase-primitives.test.ts`, `phrase-set-check.ts`, `reacts.test.ts`, `reading-seat.test.ts`, `review-go.test.ts`, `road-feel.test.ts`, `road.test.ts`, `run-sound.test.ts`, `s84-day-yes.test.ts`, `say-it.test.ts`, `sea-lift.test.ts`, `sea-render.test.ts`, `sea.test.ts`, `shoulders.test.ts`, `sign-fit.test.ts`, `situation-icons.test.ts`, `staff-lines.test.ts`, `street-schedule.test.ts`, `street-world.test.ts`, `talk-natural-exchange.test.ts`, `talk-natural-pose.test.ts`, `talk-natural-session.test.ts`, `talk-shot.test.ts`, `town-notes.test.ts`, `word-games.test.ts`, `word-ride-controls.test.ts`
- `tests/browser/`  `barista.mjs`, `billiards.mjs`, `board-registration.mjs`, `book-fm.mjs`, `car-water.mjs`, `cars.mjs`, `cave-tree.mjs`, `cave.mjs`, `conversation-fm.mjs`, `crash.mjs`, `directions.mjs`, `end-card.mjs`, `gamepad.mjs`, `grotto-ends.mjs`, `gym.mjs`, `karaoke.mjs`, `library.mjs`, `life-harness.mjs`, `media.mjs`, `noticeboard.mjs`, `phone-booth.mjs`, `phone-menu.mjs`, `phone-rings.mjs`, `photowalk.mjs`, `phrases-shots.mjs`, `phrases.mjs`, `picker-cards.mjs`, `playing-screen.mjs`, `quests-harness.mjs`, `radio-fixtures.mjs`, `radio-spots.mjs`, `reacts.mjs`, `road-handoff.mjs`, `road.mjs`, `rotation.mjs`, `ruins.mjs`, `sayit.mjs`, `screen-harness.mjs`, `sea.mjs`, `situation-icons.mjs`, `speed-feel-landscape.mjs`, `speed-feel.mjs`, `stones-cards.mjs`, `street.mjs`, `surf-find.mjs`, `surf-glosses.mjs`, `take-me-there.mjs`, `talk-framing-continuity.mjs`, `talk-framing.mjs`, `talk-natural-film.mjs`, `talk-natural-framing.mjs`, `talk-natural.mjs`, `taxi.mjs`, `texts.mjs`, `town-entry.mjs`, `walk-car.mjs`
- `tests/browser/fixtures/`  `choice-steps.tsv`, `surf-recovery-audio.mjs`, `surf-round3.mjs`
- `tests/fixtures/`  `car-assets.ts`
- `tools/`  `ad-utterances.ts`, `ads-browser.mjs`, `ads-plan.ts`, `ads-readability.mjs`, `ads-render-views.mjs`, `ads-render.mjs`, `audio-throttle.mjs`, `context-tags.ts`, `export-game-phrase-context.ts`, `fleet-pack-plugin.ts`, `gen-meta.ts`, `generate-town-collision.ts`, `gloss-audit.ts`, `line-reach.ts`, `playthrough-all.ts`, `playthrough-content.ts`, `read-book-covers.ts`, `s84-length.ts`, `situation-icons.mjs`, `talk-framing-audit.mjs`, `talk-framing-browser.mjs`, `talk-framing-measure.mjs`, `town-canvas-stub.ts`, `town-collision-data.ts`, `town-collision-plugin.ts`, `write-context-tags.ts`
- `tools/convfm/`  `routes.ts`, `walk.ts`
- `tools/hear-check/`  `edition.ts`, `forms.json`, `kit-edition.ts`, `kit.ts`, `list.ts`, `soundalike.ts`

</details>

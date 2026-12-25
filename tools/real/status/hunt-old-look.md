no new light

# old-look

I used realistic-sample b36f432e5, origin/main e77f5d94e and 8c7128719 (parent of 424fe8cc1, first Cinematic change). This last tree is the control for both games. Main builds Maple Harbor even with VITE_EDITION=es. The two towns on this branch predate the look. There is no src/editions/en/game/real, public/real-en or tools/real/maple here. The trial English build loads the Spanish town, including the Hotel Mar Azul plan in real/town/plan.ts. I count the one real/ tree as the renderer being tested in both games.

## Measurements and checks in progress

- On a fresh phone profile loads.mjs entered Light mode (no Game chunk or town, just the situation list) and on Maple Harbor it waited for “Woman” where the page says “Moteris”. It could count an airport without ever seeing a flight. tools/real/loads.mjs now selects 3D explicitly, accepts either label, waits for flight and actual airport, includes index.html and supports --skip.
- The specified three-dot diff warns of multiple merge bases (f741f33b2, 99cc1fc69, e2d170220). With Git's first choice it includes 3,317 files, +448,899 / −7,568 outside the look, including building the Spanish game. I separated the pre-existing fork at 8c7128719 and reviewed every added and removed line since then outside the exclusions (51 files, +629 / −133). No assumptions of parity with unrelated changes on main.
- Detached copy only, git merge --no-commit --no-ff origin/main stops with 595 paths (480 add/add, 115 content). By directory 401 src, 143 tests, 40 tools, 5 public, 3 docs, 1 logs, .gitignore and vite.config.ts. Exact list with git diff --name-only --diff-filter=U in that copy. No merge on this branch.

## Build baseline

Vite 8.3.0, local static output at /, sum of lengths on disk (bytes, no directory padding). All eight built. Main's two VITE_EDITION choices both produce the English game.

| tree | es off | es styles | en off | en styles |
| --- | ---: | ---: | ---: | ---: |
| main | 299458753 | 299459747 | 299458753 | 299459747 |
| b36f432e5 | 440801264 | 440802818 | 369079806 | 369081361 |

- New check `node tools/real/check_dist.mjs DIR es [--styles]` (also en). Before repairs, even styles off copies all 64,875,086 bytes of real/. Both games carry each other's audio manifests. Spanish carries 239,011,214 bytes of English v1 voices. English carries Spanish ads, cards and ten Spanish photo stickers. Both ship raw TypeScript (main too). Even on a copy with the unused public files removed the check catches assets/mode-CQwv0qJb.ts in all four, the development retry URL in road/entry.ts. No .map, notes or test HTML seen.
- A fresh Spanish 3D phone visit, 430×932 at 3×, Woman, skipped flight, counting unique response URLs as in loads.mjs (gzip for text). About 11,280 KiB at landing, 11,556 KiB after 25 seconds. Slow software graphics, indexed draws suppressed for this network run. The old title deck beneath the new one still loads a 141,746 byte picture in Spanish, all six title pictures in English. real/ui/title.css hides those slides.

## Blocks, no style switch in the build

- I also read the full -U0 three-dot diff by script, comparing each signed line by path and multiplicity to the same diff ending at 8c7128719. Of 456,467 lines, 455,815 already occur there. All 652 remaining lines and 110 displaced ones are accounted for by the 51-file review. No Cinematic, /real/, VITE_DEFAULT_STYLE, VITE_WORLD_STYLES or real-wait change in another file.
- The empty renderer and town slots take the original paths. Town, sign and ambient generators run synchronously in order. With no eye, feet or active game overrides, camera, collision, car and hop logic use the original values. Steer uses the same angle and Gait.soft is zero. Mini-game getters and optional marks, cinema draw and projection hooks default to the old values. Car byte limits moved verbatim. Startup retains 10 s. Extra record keeping (e.g. pose and cue copies, the voice clock and gym beat) and chunk boundaries mean this isn't a byte-identical build. Speech only differs for the private page's .off shim. Title, default phone mode, reset and Settings deserve separate attention.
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

## Publishing the game

- Trial code was still published with the switch off. A run-time decision in style.ts kept it from executing, but dynamic imports remained reachable to Vite. At b36f432e5 enabling all trial styles adds only about 1.5 KB to the build. src/main.tsx, game/Game.ts, road/view.ts and sea/view.ts now put the build switch at each import site. state/store.ts ignores a private VITE_DEFAULT_STYLE when trials are disabled (otherwise even a fresh phone's Light default can change). game/road/entry.ts keeps the dev-only URL out of the build.
- The other game's pictures and speech sets came from Vite's unconditional copy of public/. Extended the existing scenes filter in vite.config.ts. Select the same voice folder as content/voices.ts, keep the common road skies and shared stickers. The default local test uses v2 for English. These are publication changes, with no change to how the game loads speech. Keep licences.
- Rebuilt both editions with VITE_WORLD_STYLES unset and with it set to 1. check_dist passed all four. Intermediate byte counts after pruning, including the shared real/ only in trial builds.

| tree | es off | es styles | en off | en styles |
| --- | ---: | ---: | ---: | ---: |
| after pruning | 128682357 | 200678466 | 49125792 | 121120066 |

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

## Broken line, original game

- On the first request for Game-*.js a 404 during preparation still allowed a second request and a Cinematic landing. A 500 for veil-*.js led to the startup alert. Retry requested it again and reached the flight. The landing probe timed out there with the skip control still present. A single status-200 HTML response for clouds-s.webp let the learner enter the airport, but permanently in Blocks for that visit. No second request. First-response 404s or HTML on all reached real/*.webp likewise fell back to Blocks. Cutting each requested real/*.bin in half on first receipt still reached the airport with the new camera, with warnings for missing people.
- tools/real/bad_line.mjs can give each matching pathname one bad reply (including a retry with a changed query) or throttle the page. Use a static build at / with GAME_PORT and DIR. Playwright routing disables the usual HTTP cache, so use the ordinary loads run for the size.

### Title repair

src/ui/Title.tsx now omits only the slide nodes when dressTitle has actually put the film background on the page. I measured img elements and resource entries for title/ or scenes-es/ on all six fresh pages, even forcing ?style=cinematic on the two ordinary builds. Before, es had 1 and en 6. With this fix both had 0, with both conversation bubbles intact. The switch-off builds still had 1 and 6 respectively. This saves 141746 bytes in Puerto Colibrí and 295916 in Maple Harbor before pressing Go.

### Switching style at the passport desk

- In a live s65a-passport visit, with one s72-cafe completion already saved, I held the normal five-second save timer at 5, moved x from −14 to −13.75 and clicked the actual Cinematic setting. The original build reloaded with x = −14. Changing back to Blocks in the same gap lost the last move as well. src/ui/Panels.tsx now calls the existing safe place save through Game.ts and gameRef.ts immediately before it changes the setting. The entry is optional for Light mode.
- Repeated on both built games. First reload saved and restored −13.75, then switching back saved −13.50 and restored −13.505, within the game's two-decimal precision. Both saves still had airport, z = −7.4, heading 3.14, one café completion in two visits, one open passport visit, and the new text size 1.3. The settings buttons selected the intended renderer after Continue.
- The active spoken turn itself is lost. After Continue both conv.active and session.active are false. The saved progress contains visits and results, with no resumable copy of a live conversation. I did not synthesize a reply, count a new visit automatically, or change the lesson engine.

### Paired runs against the parent of the look

Both old_look.mjs comparisons passed with exactly equal arrays for all ten views and all 180 updates. English before the look and after the pruning matches the English column above. Spanish before and after has the following calls / triangles, in the same camera order.

    188/343848 101/177443 89/193863 85/196824 92/227492
    173/288225 91/227101 89/235465 142/232643 115/250359

The Spanish step hash was 3e1e3a04089992aba74f935e6f716447c77d2100ffdd0e577ad2e3a0313ae39f both times. Neither pair requested a real/ URL even with ?style=cinematic. Between main and the parent alone there are 296 changed files in src/game, +31617 / −19809. The main rendering difference predates Cinematic.

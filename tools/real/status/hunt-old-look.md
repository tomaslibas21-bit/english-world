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

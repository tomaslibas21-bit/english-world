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

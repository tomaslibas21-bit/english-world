no new light

# old-look

I used realistic-sample b36f432e5, origin/main e77f5d94e and 8c7128719 (parent of 424fe8cc1, first Cinematic change). This last tree is the control for both games. Main builds Maple Harbor even with VITE_EDITION=es. The two towns on this branch predate the look. There is no src/editions/en/game/real, public/real-en or tools/real/maple here. The trial English build loads the Spanish town, including the Hotel Mar Azul plan in real/town/plan.ts. I count the one real/ tree as the renderer being tested in both games.

## Measurements and checks in progress

- On a fresh phone profile loads.mjs entered Light mode (no Game chunk or town, just the situation list) and on Maple Harbor it waited for “Woman” where the page says “Moteris”. It could count an airport without ever seeing a flight. tools/real/loads.mjs now selects 3D explicitly, accepts either label, waits for flight and actual airport, includes index.html and supports --skip.
- The specified three-dot diff warns of multiple merge bases (f741f33b2, 99cc1fc69, e2d170220). With Git's first choice it includes 3,317 files, +448,899 / −7,568 outside the look, including building the Spanish game. I separated the pre-existing fork at 8c7128719 and reviewed every added and removed line since then outside the exclusions (51 files, +629 / −133). No assumptions of parity with unrelated changes on main.
- Detached copy only, git merge --no-commit --no-ff origin/main stops with 595 paths (480 add/add, 115 content). By directory 401 src, 143 tests, 40 tools, 5 public, 3 docs, 1 logs, .gitignore and vite.config.ts. Exact list with git diff --name-only --diff-filter=U in that copy. No merge on this branch.

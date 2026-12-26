# Order: driving out of town and back

Read `live-README.md` first. Branch `hunt/live-roads`.

**Now**: seven streets lead out of Maple Harbor in the live game (`ROAD_EDGES` in `src/content/road.ts`): Main Street west and east, Harbor Road west (it bends round the hotel and leaves at x -112, z -35) and east, Oak Avenue west and east, Center Street south. In a car one drives on
past the town's edge onto the open **Desert Road**, where words come towards one (`src/game/road/`, `src/game/world/roadExit.ts`, `trafficRoad.ts`). The look draws the first stretch itself (`src/game/real/drive/exits.ts`) and then its own desert (`src/game/real/desert/`).
Harbor Road's western way out was rebuilt for the live game this week, and nobody has driven any of the seven in this combination yet.

**Wanted**
1. Drive out and back on each of the seven, in a car taken at the kerb and once in the taxi: do the road under the wheels, its yellow line and its shoulders go on without a step at the town's edge (x -112, x 182, z 95)? Does anything stand on it? Does the far country join up? Are the signs ("Desert Road", "Maple Harbor") where one reads them in time?
2. The change from town to open road and back: no black picture, no jump of the car, the same time of day, the same direction. Turn round, stop, get out where the game allows it, come back on foot.
3. Traffic (`life/`, `cars/`): cars that come in by the western streets drive on the look's asphalt, on the right side, round the bend at (-94…-109, -55…-35), and stop for the learner.
4. Repair what is wrong, the worst first.

**Your files**: `src/game/real/drive/`, `src/game/real/desert/`, `src/game/real/far/plan.ts` (where the far roads begin). Not `town/ground.ts` (its shapes are baked): say what is wrong there.

**How to look**: `town_at.mjs` with `"--q=exits=1&cove=1"`: `'{"w1":[[-106,3,-9.5],[-140,1,-8],55],"w2":[[-104,3,-37],[-140,1,-35],55],"back":[[-150,2,-33],[-112,1,-36],50],"e":[[172,3,-39],[220,1,-39],55]}'`; in the game `node tools/real/drive.mjs` (its first lines say how), or `["at",[-60,-11.5,-1.57],5]`, press E at a parked car, `["key","w",12]`.

**Done when**: seven drives out and back are on pictures (one every two seconds) without a fault, two of them on a phone's shape. First line of the report: `no new light`, or the zones where something fixed is wrong.

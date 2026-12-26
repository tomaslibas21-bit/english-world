needs new light: town-hall

## What stands

The cinematic registry now loads Maple Harbor Town Hall on demand. The 9 × 7 m plan, front door at x = 0, desk footprint (−1.2 to 1.2, −1.87 to −0.73), spawn, prompt and exit match the live room. The counter is 0.96 m high. The ceiling matches the 4.1 m height in `peeks.json`. An illustrated passport faces the door on a sloped stand centered at (0, −1.3). The brass-framed “Open passport” card sits above the right page. The hand stamp and ink pad sit to the right. The printed seal is decorative. The existing passport panel still shows the learner's own stamps.

Four six-over-six windows overlook green beadboard and worn oak boards. There are two flags, a gilt maple seal, an octagonal pendulum clock, a framed street plan drawn from the actual lots, a harbor chart and two sepia prints. The waiting bench faces the agenda and register table. The table, bench and flag stands have their own solids.

I used `origin/mh/live` at `818e6b94` and the 50-minute order. That branch has no other townhall.ts to consult. I followed the Maple Harbor library, bank and post office. I took the porch orientation and Tuesday 7 PM meeting from the street, and the 1890s date as a style cue. I left the desk unstaffed.

## Checks

- `plan_room` matches. `fit_room --list` reports 0.00 m² invisible or walk-through and no empty walls in both plans. `check_room` reports zero unsupported or back-facing pieces.
- Checked the door, both corners, the view toward the exit, (0, 1.6, 0.1) and the learner's shoulder in portrait. The desktop shape export has nine lamps and five openings. All exported coordinates, UVs and colors are finite.
- `weigh_room` counted 38,278 static triangles on phones and 54,046 on computers. TypeScript passed without diagnostics. The styled production build passed before the final height and flag changes. The repeat build is running.
- The unmodified real suite passed 43/44. `tests/real-rooms.test.ts:76` requires exactly 25 entries in ROOMS, outside this order's files. In an isolated copy with that count set to 26, all six lifecycle tests passed, including ten circuits of all doors.

## Handover

The room needs its light map, light field and window views. The game falls back to the simple room without the map. In the phone game the street door at (90, 49) opened into the cinematic room with a temporary uniform map supplied by the test browser only. At (0, 0.1), E opened “My town passport” with the current stamp count and index. Closing it restored focus to “Open passport”. E at the exit returned to the cinematic street. I raised the printed card and moved it right after seeing how the shoulder overlapped its first letters in this run. No substitute lighting is checked in.

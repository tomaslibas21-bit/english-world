needs new light: town-hall

The cinematic registry now includes the 9 × 7 m Town Hall. Its open passport faces the door on a sloped stand centered at (0, −1.3). The brass-framed card sits above the right page, clear of the learner's shoulder. The ink pad and hand stamp sit to the right. The original desk box, spawn, exit, prompt and saved stamps are unchanged.

Four six-over-six windows light green beadboard, worn oak boards and a pair of cast-iron radiators. There are two flags, a gilt maple seal, an octagonal pendulum clock, a framed street plan drawn from the actual lots, a harbor chart and two sepia prints. The waiting bench faces the agenda and register table. The table, bench and flag stands have their own solids.

I used mh/live (818e6b94) and the 50-minute order. That branch has no other townhall.ts to consult. I followed the Maple Harbor library, bank and post office. I took the north-facing porch and Tuesday 7 PM meeting from the street, and the 1890s date as a style cue. No clerk is needed.

`npx tsc --noEmit -p .` passed. plan_room matches. fit_room --list reports 0.00 m² invisible or walk-through and no empty walls in both plans. check_room reports zero unsupported or back-facing pieces. Checked the passport at the door, at (0, 1.6, 0.1) and over the shoulder in portrait. The desktop export (room.mjs --raw --shapes) has 58,654 static triangles, nine lamps, four windows and one open doorway. Checked the exported coordinates, UVs and colors for non-finite values.

Window views, light map and light field are still due. The game falls back to the simple room without the map.

The unmodified real suite passed 43/44. tests/real-rooms.test.ts:76 requires exactly 25 entries in ROOMS, outside this order's files. In an isolated copy with that count set to 26, all six lifecycle tests passed, including ten circuits of all doors. Final phone views, street-to-passport interaction and build checks are in progress.

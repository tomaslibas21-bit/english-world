# Smooth while one runs: what the processor does

Both towns. Your branch `hunt/smooth`, your report `tools/real/status/hunt-smooth.md`.

The owner plays on a good laptop (Apple M2 Pro, 16 GB, Chrome, a page of 1728 x 920 points on a screen with double points) and it stutters: most during the first flight, but also while running through the town. "I've seen racing games and 3D worlds in browsers with no lag at all. Why is it happening to us?"
The graphics card's part is measured on his machine by somebody else. **Yours is everything the page's own thread does**, and you can measure that exactly without a graphics card: draw into 96 x 54 points, then what remains is JavaScript, uploads and compiling.

1. **A profile** (Chrome's own, through CDP: `Profiler`, `Tracing`; `stall.mjs`, `hitches.mjs`, `frame.mjs`, `start_profile.mjs` show how) of: the first flight from the click to the hall; running from the airport down avenida Juárez to the sea; along the promenade; round the plaza; driving the same way by car; walking into three rooms and out. A built version, not the development server.
2. Two lists: **how many milliseconds an ordinary picture costs and what for** (skeletons, matrices, culling, uniforms, garbage), and **every single picture over 12 ms and its reason** (a shape decoded, a sheet uploaded, a program compiled, JSON parsed, a person made, garbage collected).
3. **Cure both**, the largest first: no picture over 12 ms after the start on your machine divided by its speed against an M2 (say how you worked that factor out); the ordinary picture down by a third. Ways that fit here: work off the page's thread (`town/worker.ts`, `cast/worker.ts`), long work cut into slices of 3 ms (`turns.ts`), uploads in strips, matrices and bones only for what moves and is seen, no new objects per picture (garbage), programs compiled before they are needed (`shaders/`).
4. Movement goes by the clock, not by the number of pictures: with uneven pictures (16, 33, 16, 50 ms) the learner, the camera and the people must still move evenly (`frameSeconds`, `turns.ts`): prove it with numbers, camera and body against the ideal way.

What one sees stays the same, to the last point. `gait.ts`, `springs.ts`, `npx vitest run tests/real-` pass.
**Done** when both lists are in the report before and after. First line: `no new light`.

# Surfaces that twitch

Both towns, streets and rooms. Your branch `hunt/flicker`, your report `tools/real/status/hunt-flicker.md`.

The owner walked past the Palacio Municipal (`pics/palacio-plinths.jpg`, `src/game/real/town/south.ts`): **the red plinths at the foot of the arcade's pillars twitch as one moves.** Two surfaces lie in one plane there, and the graphics card can't decide which one is in front. He expects that all over the town. Don't walk to find them, calculate:

1. **A finder**, `tools/real/flicker.ts` (without a browser, `npx tsx`, both editions): take all fixed shapes of the five parts of town, the west, the far country, and of every room, as the light's export has them (`export-bake.mjs`, `town/build.ts`, `rooms/`; how to get at them without a page: `town/worker.ts`). Find every pair of triangles that face the same way, overlap by more than 1 cm², and lie closer together than the depth buffer can tell apart:
   its near plane is 0.08 m, 24 bits, so at 10 m from the eye 0.1 mm, at 50 m 2 mm, at 100 m 8 mm. Same colour and surface on both: harmless, leave it out. Seen from nowhere (inside a wall, facing the ground): leave it out. Sort by what one sees: overlap times how near one can get. Also faces that a picture, a sheet, a sign or a shadow lies on (`decals`, `more.ts`, `signs.ts`), and moving things that touch fixed ones (doors, awnings, curtains).
2. **Prove the worst twenty** in pictures: the same view twice, the camera 1 cm apart, the difference of the two (`town_at.mjs`).
3. **Cure them** where they are made, the same mistake everywhere at once (a helper that builds plinths, frames, signs is worth more than twenty single places): bring the upper one forward by 4 to 12 mm, or leave out what is hidden. Neither the number of faces nor their size may change more than that, for the light map belongs to exactly these shapes: a shift of some millimetres is fine, new or missing faces mean new light (then say which part).
4. Leave the finder as a check that fails when a new pair above the limit appears (`tests/real-flicker.test.ts`, under 20 s, or a list it is compared with).

**Done** when the finder names no pair above the limit that one can see, in both towns and all rooms, and the plinths stand still.

# Town: surfaces, light and sharpness

Taken 24 Dec 13:27. No shapes changed, no downloads added.

- `town/wear.ts`: one picture as large as the town, drawn while it loads: red dirt (gutters, foot of walls, under trees, oil under parked cars), green worn smooth (wheels, the ways
  people take, doors), blue sand and dust (beach, corners). `materials.ts` (`WEAR`, `groundGlsl`) mixes it into all outdoor ground and the lowest metre of walls. A new house, kerb or
  parked car in `plan.ts` gets its marks by itself. To add a stain by hand: `put(DIRT, x, z, width, depth, strength)`.
- Paving: each stone has its own shade by its place in the town, so the pattern never repeats; a few new, a few dark ones; chewing gum. Asphalt: repairs with sealed seams, cracks. Concrete: joints every
  1.55 m. Yellow kerbs: worn paint. Plaster, asphalt, concrete, sand: a second, turned look at the picture laid over in patches.
- Walls: no more grey clouds; faint streaks, bleached above, splashes low down. Cloth, painted wood and iron: no grey clouds, a little dust on top; black iron is no longer pitch black.
- Shadows (computers): sharp where a thing touches the ground, softer the farther it is away (`steadyShadow`, `soft`).
- Cables: material `wire`, never thinner than a pixel, fainter instead of dotted. Use it for every cable (`k.tube("wire", …, 0.011, 3)`).
- Sky (`light.ts`, `makeSky`): a deeper blue, whiter clouds, haze that is blue instead of grey and thinner; the light it gives is unchanged. Shade is a cool grey, no longer navy (`materials.ts`, `irradiance`).
- Cost (software drawing, 960 by 540): computers the same as before, phones 0 to 9 % more.
- Phones: the page's canvas can be seen through, so soft edges of leaves and hair let the white page shine through as light specks: `solidPicture` (`light.ts`) makes every point solid after each picture
  (called in `cinematic.ts`). Whoever draws straight onto the page elsewhere (not through `cinematic.ts`) has to call it, too.
- The town's haze ends as the far country's does (`installFilm` changes three.js's `fog_fragment` for densities 0.002 to 0.004).

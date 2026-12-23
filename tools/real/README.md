# The realistic look ("cinematic" world style): how it is made

A sample made on 23 December 2026: the taxi street and Don Rigo. In the game it is the "Cinematic" option of the trial
world styles (`VITE_WORLD_STYLES=1`, or `?style=cinematic` in `npm run dev`); it is off unless chosen, and only the
area round the taxi stand is built. Code: `src/game/real/`. Files it downloads: `public/real/` (the phone takes the
`-s` ones and `rigo.bin`).

| Step | Command (needs `pip install bpy numpy pillow opencv-python scipy`) |
|---|---|
| Clouds | `python3 clouds.py` (with `clouds.c`) |
| Light map, after ANY change to a fixed shape | start the sample server, `node export-bake.mjs shapes`, `python3 bake.py shapes clouds.f32 light.npy 2048 48`, `python3 light.py light.npy shapes ../../public/real/light.webp` |
| Don Rigo's body and clothes | `python3 rigo.py rigo.npz .`, then `python3 pack_rigo.py rigo.npz - ../../public/real` |
| His skin | `python3 skin_rigo.py rigo.npz ../../public/real 2048` |
| The sample pages | `npx vite --config tools/real/sample.config.ts`: `/real-sample.html` (bare, for tools) and `/real-page.html` (to walk and talk; copy `voice/` to `public/voice/` first) |

`human.py` is the shared part for people: body, expressions, bones. Another person is another `rigo.py` and `rigo.ts`.

## Where things come from

- Don Rigo's body, face shapes, expressions and bones start from the MakeHuman / MPFB base mesh and its shape targets:
  CC0 (free for any use, no credit needed).
- Everything else (street, taxis, plants, surfaces, clouds, light, clothes, hair, skin) is made by the code here.
- `voice/` is a stand-in for the sample page only, spoken by Kokoro-82M (Apache 2.0). The game uses his recorded voice.

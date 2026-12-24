# The grotto under Cenote Ka'an (job: grotto)

**Look at it:** `REAL_PORT=5221 npx vite --config tools/real/sample.config.ts`, then `/real-grotto.html?walk` (arrow keys or WASD, shift = run, drag to look;
on a phone: hold to go, drag to look). `&tier=phone`, `&at=x,z` (where to begin), `&open=1` (all gates open, all stones lit), `&who=woman`.
**In the game:** Cinematic style, down in the grotto; it is fetched when one comes within 60 m of the cenote.

## Done
- All five halls, the ways between them, the way in with its low mouth to the cenote, the cleft, both eyes. Walls, roof, floor, pools, trees, columns, crystals,
  stones, gates, bridge, falls stand where `src/game/cave/plan.ts` and the game's own colliders have them.
- 1 La Sala del Agua (ceiba in the sun shaft, lagoon, falls, butterflies) · 2 El Jardín de Raíces (root pillars, shining mushrooms, three narrow shafts) ·
  3 El Río Escondido (river, bridge of roots, Nikté) · 4 La Sala de las Estrellas (crystals, glow-worms, wall of old glyphs) · 5 El Corazón (lake, Yaxché with its flowers).
- What the quest needs: glyph stones waiting (pale blue), speaking (beating), lit (gold, and they light the ground); gates shut by roots of light that draw up into
  the roof when open, the marks on their posts turn green; the game's own bursts of sparks; the guide lights; the flowers come out when the heart is found.
- Kin and Nikté as small guardians of old painted clay (own model): they look at the learner, blink, breathe, nod and move the mouth with the voice. Kin's hut.
- The learner is lit by the hall's own light, gets the sun in the shafts, throws a shadow there, bends ferns aside, makes rings in the water.

## How it is made (`tools/real/grotto/`)
    export GROTTO=/tmp/grotto                                     # work folder; needs pip install --target $GROTTO/py xatlas-free: only pyfqmr
    node tools/real/grotto/plan.mjs $GROTTO/plan.json             # the game's plan as numbers
    python3 shape.py CELL .06 185000 ; python3 shape.py CELL 0 72000 -s        # rock.c is the cave as one formula; -s: for phones
    python3 dress.py CELL                                         # where things grow, what shines
    python3 bake.py light CELL 2048 22 ; python3 bake.py light CELL 1024 22 -s ; python3 bake.py room CELL 160 ; python3 bake.py field 160
    python3 pack.py ../../../public/real shape0 shape0-s light0 light0-s room0 field ; python3 alux.py ../../../public/real
    node shots.mjs OUT shots.json QUERY ; node film.mjs OUT FROM_METRES SECONDS ; node game.mjs OUT        # pictures: page, walk, game
After a change of `rock.c`, `cave.py` or `shape.py`: shape, dress, bake and pack that cell again (its light belongs to exactly its shape). `src/game/real/grotto/` may
change freely. Heavy ones under `heavy.sh`: the light bake takes about 4 GB.

## Code (`src/game/real/grotto/`)
`show.ts` the game's picture (reads the state off the game's own drawing, never writes) · `index.ts` the five cells, loaded one by one · `shade.ts` all light in GLSL ·
`rock.ts`, `surfaces.ts` · `beams.ts` sun, shafts, dust · `water.ts` · `dress.ts` plants, mushrooms, crystals, hut · `relics.ts` stones, gates, falls · `alux.ts`.

## Decided
- The sun stands steep in here (0.25 m across for each metre down), not low as outdoors: else it would never reach the ceiba and the lagoon.
- More openings in the roof than the plan has (small ones in halls 2 to 5): a real shaft of light each, where the game has its thin painted ones.
- The heart's lake is ankle-deep everywhere, because one wades all over it; its colour makes it look deeper.
- The darker halls' light is written down stronger (`GAIN` in pack.py), as one's eyes would get used to it.

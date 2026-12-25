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

## Numbers (24 December, evening)
- Downloads: phone 3.7 MB for the whole grotto (0.7 MB a hall, 0.34 MB the two guardians; the first hall with everything 1.1 MB), computer 7.5 MB (1.5 MB a hall).
- Triangles: phone 180,000 to 340,000 in view and 80,000 to 200,000 more for what the water and the wet floor mirror (together at most 550,000); computer 350,000 to
  1.3 million in view, 0.2 to 0.9 million for the mirror. A hall's rock is 185,000 (phone 72,000).
- Opens in about 6 s with the first hall on this machine without a graphics card. In the game: ready about 30 s after the look itself, here.
- Checked: both tiers, upright phone, in the game (way in, walking, stones waiting and lit, the talk with Kin). Tried on no real phone yet.

## Round by the photograph (25 Dec, 1:46 to 2:00)
- Walls: level beds broken off block by block (`lime` in `surfaces.ts`), darker, the large soft relief nearly gone. Rays: `ray` in `beams.ts`. Still water beside the road: `lake` in `rock.ts` (only drawn, one wades as before).
  Falls of fine threads (`relics.ts`), moss up the trunks. Only surfaces: no new light, no more triangles. All five halls looked at on the phone's tier (`shots.mjs` with `cells=0,1,2,3,4`, or the later halls stay black).
- The hall of roots drew 534,000 triangles on phones with its mirror (limit 515,000); with simpler mushrooms 512,000 (25 Dec, 3:35). The sun's picture, drawn once when a hall comes in, adds 33,000 to that one picture.
- 25 Dec, 5:12, phones: counted anew, the learner every 2.5 m of the road, eight ways round (584 pictures each): upright at most 542,000 before, 448,000 now; sideways at most 618,000 (the hall of stars; 31 pictures over 515,000), 427,000 now. The two guardians were drawn with all
  their 41,000 triangles, twice, even from the next hall (`thinner`, lists by distance); the water mirrors a rock with a third of the triangles (`thin`, off by 2 cm at most); ferns, mushrooms, roots, straws lie in squares of 8 m, so what is behind one isn't drawn (`apart`). Pictures before and after: only the film's grain differs.

## Round by the photograph (25 Dec, 3:51 to 3:57)
**For Tomas:** The ground beside the old road is clear dark green water now, with flat stones on its floor; it used to look like brown mud. Where you look towards the shaft of light, the small waves glint.
- `rock.ts`, `lake`: in the first hall everything low beside the road, but for the sunlit stone by the ceiba (an ellipse round 3.4, -23.2); `dep` how deep it looks (only drawn, one wades as before); flat stones by cells, only within some 20 m; fine ripples `rip2`; the glints go by a point in the shaft.
  All five halls looked at on phones (before and after), the first on the computer's tier too. No new light, no triangles, no downloads.
- Still open against the photograph: the walls' ledges are drawn on, theirs stand out by half a metre (a new shape, needs new light); their boulders are rounder and mossy; the way out at the back is black in pictures with one hall only.

## Open
- Speed on a real phone; a short hitch may show when the next hall is made ready (from 26 m before its gate). If it is too heavy: the mirror every other picture.
- Nikté's skirt and the hut's clay wall are the plainest things; no bats, no splashes at the feet; the learner's figure casts no shadow from the lamps.

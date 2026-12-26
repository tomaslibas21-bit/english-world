# Autumn clothes for the learner in Maple Harbor

Maple Harbor stands in the last warm week of October: red maples, pumpkins, mums on every step. The learner (man or woman, always in the middle of the
picture) still walks through it in Puerto Colibrí's clothes: she in a tied flower shirt, denim shorts and sandals, he in a linen shirt. Dress both for a mild
New England fall day. Puerto Colibrí keeps what it has, to the last byte.

**She:** a soft cable-knit sweater in warm oatmeal, a little loose, ending at the hip, sleeves to the wrist; straight blue jeans to the ankle; brown leather
ankle boots with a low heel. **He:** a fine-knit quarter-zip in deep forest green or navy with a hint of a white T-shirt at the neck, close at chest and
shoulders so that one sees he is moderately strong; straight dark indigo jeans; brown leather boots. Quiet, elegant, good cloth. No brand, no lettering.
Head, face, skin and hair stay exactly as they are (Tomas has seen and likes them: she a natural beauty with long flowing hair, he elegant).

## How they are made
`tools/real/README.md`, line "The learner": `hero_body.py`, `hero_wear.py` (cuts, sews and drapes in Blender, `bpy` is installed here; 3 to 6 minutes a
person; `ONLY=…` one piece, `PARTS=1` only collar, belt …), `hero_pack.py`, `hero_skin.py`. The last work folder with bodies, cloths, uv and movements is
`/home/claude/wt/work-hero/` (`body/`; the recordings `/home/claude/wt/work-move8/bvh`). Give the tools a season (`SEASON=fall`), don't copy them.
What the cloth looks like (weave, colour, relief) is in `src/game/real/hero.ts`, `person.ts` and what they import; `hero-hang.ts` moves what hangs loose.
A file of the same name under `public/real-en/` stands over the one in `public/real/` in the English edition, and `src/editions/en/game/real/…` over
`src/game/real/…` (`tools/real/maple/README.md`). Go through everything that takes the present clothes for granted: loose hems and knots, belt, feet and
soles (sandals, sneakers), the change into swimwear and wetsuit and back, the gym, sitting, the wheel of a car, holding a cup or a phone, the coarse
shapes for phones and for shade, the pictures or figures one chooses from on the title page, title pictures that show the learner.

## Limits
Phones: no more triangles than now, no lower resolution; the download no larger than today's files by more than 60 KB a person. Only shapes and pictures
made here (or with a licence that allows commercial use, listed). Cloth never through skin, skin never through cloth: arms at rest, walking, running,
sitting, stairs, jumping, and a view from below. Hands don't brush or enter the jeans. Boots stand on the ground, not in it. Knit looks like knit at two
metres and doesn't flicker at ten. Townspeople are not part of this (another chat works on them).

## Done when
Both walk, run, sit, turn and talk in the new clothes in the English edition, on computer and phone; the Spanish edition's files and pictures are the
same as before; `npx tsc --noEmit -p . | grep -v audio`, `npx vitest run tests/real-*` and `node tools/real/check_glsl.mjs` are clean; the English shader
list is made anew if a program changed (`shader_list.mjs`); a sheet of pictures shows each of them from the front, side and back, close at the chest and at
the boots, walking, running, sitting in the café, and beside the old clothes. Commits: one title line, no attribution lines.

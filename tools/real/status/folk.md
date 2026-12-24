# The background people: guests in rooms and passers-by

Taken 24 Dec 12:56, on it all day and evening (brief: `../briefs/folk.md`).

## How they are made
- `folk_people.py` says who they are (25: age, body, face in words, hair, clothes). `folk_body.py`: a body after its measures, standing and sitting (flat on the seat, thighs level), with a friendly face at rest. Lids and jaw have bones of their own: they blink, talk, chew.
- `folk_wear.py`: clothes cut, sewn and draped with Blender's cloth, standing and once more sitting down; collars, bands, plackets, belts, shoes laid on afterwards. `folk_hair.py`: narrow strips with open ends, rooted along the hairline and the parting, short fur on the scalp under them, so nothing is bald between them; hair that hangs lies over a neckline, never between neck and cloth. `folk_skin.py`: the skin's pictures. `folk.py` puts one together in three finenesses: skin with cloth over it is told by rays, ends a little under it and moves with it.
- `pack_folk.py`: `folk.bin` (movements, measures), `folk-far.bin` (everybody from afar, only for the town), `folk/NAME….bin` (one's finer shape, comes when one gets near or before a room opens). It also lays the hair clear of the clothes for every way the head looks.
- On the page: `src/game/real/folk/doing.ts` moves them. Every hand has something to do: a cup, a fork, keys, a book, a phone, a menu, a bag, the table. Fingers close until they touch, elbows look for a way clear of clothes, table and chair and keep the wrist easy; what an arm can't reach comes to the hand. What stands round somebody is measured, not guessed: `folk/places.json`. On computers `folk/shape.ts` rounds their hair once it is there (nothing more to download).

## Measured (24 moments each, everything against everything)
| | before | now, deepest | on average |
|---|---|---|---|
| Café La Ceiba | 38.6 mm | 6.2 mm (a lock of Ana's on her chest) | 0.9 mm |
| El Muelle | | 11.2 mm (the same lock) | 1.2 mm |

Skin no longer comes through clothes in either room: what lies under a sleeve, in an armpit or under a hem isn't made at all, and the rest is kept under the cloth in 36 ways people hold their arms (`folk_arms.json`).
From the café's door: 262,000 triangles on phones, 961,000 on computers (the first picture after the door opens draws the room's shadows once more: 421,000, 1,296,000).
One person near by: 77 KB on phones (84 before), 177 KB on computers (202 before).

## Done
- Café La Ceiba and El Muelle, all guests: list, hands, clothes, hair; seen from 2 m on both tiers.
- Phones: skin without fans and flat elbows, clean sleeve ends, light pockets (`thin.mjs`: meshoptimizer instead of Blender's thinning).
- Eyes with an iris that lies behind the cornea, lids that shade them, a wet edge; softer light on skin.
- Market, Lucía, Brotecito, billiards: everybody busy, hands clear (Brotecito's football table: the grips are where the rods are).
- `check_folk.ts`: the measuring, `--places`, `--near` (what stands round somebody) and `--cams` (cameras for `room.mjs`, one for each guest).

## Not done yet, in this order
1. Faces after photo-like portraits: a guest's head has the same points as those `head_fit.py` and `head_skin.py` work on, so a portrait's shape and its sheet of skin go straight onto it (tried with one, works on both tiers; `look.ts`: `uSheet`).
2. Hair: light and dark out of the portraits, a closed surface under the strips, fewer strips.
3. Looking at the market, Lucía, Brotecito, billiards from 2 m, then the other rooms.
4. The town: feet of walkers go up to 3 cm into the ground when they push off, thighs come through skirts at long steps, hands of those in deck chairs are in their laps.

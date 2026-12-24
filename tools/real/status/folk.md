# The background people: guests in rooms and passers-by

Taken 24 Dec 12:56, on it all day and evening (brief: `../briefs/folk.md`).

## How they are made
- `folk_people.py` says who they are (25: age, body, face in words, hair, clothes). `folk_body.py`: a body after its measures, standing and sitting (flat on the seat, thighs level), with a friendly face at rest. Lids and jaw have bones of their own: they blink, talk, chew.
- `folk_wear.py`: clothes cut, sewn and draped with Blender's cloth, standing and once more sitting down; collars, bands, plackets, belts, shoes laid on afterwards. `folk_hair.py`: narrow strips with open ends, rooted along the hairline and the parting, short fur on the scalp under them, so nothing is bald between them; hair that hangs lies over a neckline, never between neck and cloth. `folk_skin.py`: the skin's pictures. `folk.py` puts one together in three finenesses: skin with cloth over it is told by rays, ends a little under it and moves with it.
- `pack_folk.py`: `folk.bin` (movements, measures), `folk-far.bin` (everybody from afar, only for the town), `folk/NAME….bin` (one's finer shape, comes when one gets near or before a room opens). It also lays the hair clear of the clothes for every way the head looks.
- On the page: `src/game/real/folk/doing.ts` moves them. Every hand has something to do: a cup, a fork, keys, a book, a phone, a menu, a bag, the table. Fingers close until they touch, elbows look for a way clear of clothes, table and chair and keep the wrist easy; what an arm can't reach comes to the hand. What stands round somebody is measured, not guessed: `folk/places.json`. On computers `folk/shape.ts` rounds their hair once it is there (nothing more to download).

## Faces (25 Dec, 0:40)
Ten portraits of invented people (front, three quarters, profile), ordered by the main chat. `folk_heads.py` puts them on the townspeople's own bodies: a head has the same points as those `head_fit.py` and `head_skin.py` work on. Nine wear one as it is (Dot with another tone), the others a mix of two, laid over each other place by place, so nobody has a twin (`FACES` in `folk_people.py`). What was read by eye from the pictures: `folk_heads/marks.json`. On the page a head has one sheet of skin (512 dots, about 22 KB; phones 256, 5 KB) and eyes with an iris of depth (`folk/look.ts`: `uSheet`). Hair in a sheet takes the colour of their own hair; down the neck shape and skin go over into the body's, so there is no ledge above the collarbones; moustaches come out of a portrait, in their own colour (`lip`). Where hair begins, single roots are drawn on the skin (`roots` in `look.ts`) and each hair of a strip begins somewhere else.
See all of them: `REAL_PORT=… node tools/real/faces.mjs OUT.jpg [--phone]`.

## Measured (everything against everything)
| | before | now, deepest | on average |
|---|---|---|---|
| Café La Ceiba | 38.6 mm | 3.3 mm | 0.9 mm |
| El Muelle | | 2.0 mm | 0.7 mm |
| Market | | 6.2 mm (a thumb at the cheek, somebody on the phone) | 1.0 mm |
| Billiards | 12.6 mm (a shoe in the stool's leg) | 2.6 mm | 1.1 mm |
| Lucía's trattoria | | 6.7 mm (a shoe at a chair's leg) | 1.2 mm |
| Brotecito | | 3.8 mm (a hand at the table football) | 1.0 mm |

Skin no longer comes through clothes: what lies under a sleeve, in an armpit, under a hem or high up under a skirt isn't made at all, and the rest is kept under the cloth in 36 ways people hold their arms (`folk_arms.json`).
From the café's door: 262,000 triangles on phones, 961,000 on computers. The café's 17 guests, counted from the files, with the 138 KB that all share: 1,236 KB on phones, 2,916 KB on computers (643 KB on phones before all this).

## Done
- All 25: faces, eyes, necks, glasses, moustaches out of the pictures; bodies, hands, clothes; seen from 1 m and 2 m on both tiers.
- Everybody in the rooms has something to do; hands clear; small people's feet stand on the floor (`legs()` in `doing.ts`: they sit nearer to a high seat's front).
- Elbows of whoever has a phone at the ear are steady. Walkers: no shoe in the ground, the toes bend, the palm passes beside the thigh. Those in deck chairs: one hand on the belly.
- 25 Dec, 1:30: looked at the market, the trattoria, Brotecito and six in the billiards room from 2 m on a phone, half of the market and the trattoria on a computer too. No more thorns of skin at the elbows (single points that went with another bone: `lone()` in `pack_folk.py`), no small dark shards in hems, plackets and waists on phones (points that looked backwards: `right()`), whole shawls in one colour, a blouse's hem lies on the skirt, straps lie a little off the shoulder, a stiffer collar (only Vinnie is made with it so far), a hand that rests on the table is loosely closed, shoes stay inside the stool's legs (their places are measured now).
- `check_folk.ts`: `--places`, `--near` (what stands round somebody), `--cams`, `--seam` (neck), `--feet`.

## Not done yet, in this order
1. **Hair**: still strips; long black hair is the weakest thing in the picture. The main chat makes hair as a relief with photo-like pictures of the hair alone on it (three to five ordered pictures and a fit for each person); the townspeople could get the same.
2. Small things at 1.5 m: Vinnie's shirt comes through the tip of his collar when both arms go forward (market, table football; on a phone it looks like a small hole; neither more distance nor a softer collar helped: the tip has to be laid anew); Rosa's shawl on a phone has a small rough patch; a narrow slit in Ines' armpit when her arm goes forward; a hand with a phone or a camera is still bent far (83 and 99 degrees). `check_folk.ts` now also tells what is drawn out when somebody moves.
3. Not looked at from 2 m with the new heads: El Muelle, the hairdresser's, the bank, the office, the clinic, the town.
4. The surfer's plait touches her leg when she sits on the sand.

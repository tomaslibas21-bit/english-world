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
| Café La Ceiba | 38.6 mm | 10.5 mm (skin in an armpit) | 2.4 mm |
| El Muelle | | 13.0 mm (a lock on a chest) | 2.4 mm |

(These numbers are stricter than those of the afternoon: skin that comes through cloth from inside is counted now, too.)
From the café's door: 262,000 triangles on phones, 961,000 on computers (the first picture after the door opens draws the room's shadows once more: 421,000, 1,296,000).

## Done
- Café La Ceiba and El Muelle, all guests: list, hands, clothes, hair; seen from 2 m on both tiers.
- Market, Lucía, Brotecito, billiards: everybody busy, hands clear (Brotecito's football table: the grips are where the rods are).
- `check_folk.ts`: the measuring, `--places`, and `--cams` (cameras for `room.mjs`, one for each guest).

## Not done yet, in this order
1. Phones: skin and sleeves are thinned out badly (fans on chests, elbows like cardboard, pockets too dark), thin curls.
2. Skin in armpits when an arm goes forward; a lock of Ana's in her dress.
3. Looking at the market, Lucía, Brotecito, billiards from 2 m, then the other rooms, then the town.

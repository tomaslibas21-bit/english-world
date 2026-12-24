# The background people: guests in rooms and passers-by

Taken 24 Dec 12:56, on it all day (brief: `../briefs/folk.md`).

## How they are made now (all anew)
- `folk_people.py` says who they are (25: age, body, face in words, hair, clothes). `folk_body.py`: a body after its measures, standing and sitting (flat on the seat, thighs level). Lids and jaw have bones of their own: they blink, talk, chew.
- `folk_wear.py`: clothes cut, sewn and draped with Blender's cloth, standing and once more sitting down; collars, bands, plackets, belts, shoes laid on afterwards. `folk_hair.py`: locks rooted in the scalp. `folk_skin.py`: the skin's pictures. `folk.py` puts one together in three finenesses.
- `pack_folk.py`: `folk.bin` (movements, measures), `folk-far.bin` (everybody from afar, only for the town), `folk/NAME….bin` (one's finer shape, comes when one gets near or before a room opens). It also lays the hair clear of the clothes for every way the head looks.
- On the page: `src/game/real/folk/doing.ts` moves them. Every hand has something to do: a cup, a fork, keys, a book, a phone, a menu, a bag, the table. Fingers close until they touch, elbows look for a way clear of clothes, table and chair. What stands round somebody is measured, not guessed: `folk/places.json`.

## Measured (24 moments each, everything against everything)
| | before | now |
|---|---|---|
| Café La Ceiba | 38.6 mm at the deepest | 3.2 mm, 0.9 mm on average |
| El Muelle | | 4.7 mm (a braid that lies on a shirt), 0.9 mm on average |

A person near: about 22,000 triangles on computers, about 6,200 on phones, 1,800 from afar.

## Done
- Café La Ceiba and El Muelle, all guests: list, hands, clothes.
- `check_folk.ts`: the measuring, and `--places`.

## Not done yet, in this order
1. Hair from near: short and white hair looks like scales, curls like leaves (short hair will be drawn on shells). Ragged hems where a blouse ends.
2. Market, Lucía, Brotecito, billiards: lists with something to do for everybody (now chosen by `deeds.ts` from what stands there), then the other rooms, then the town.
3. Hands that lie on a table hold their fingers too far apart.

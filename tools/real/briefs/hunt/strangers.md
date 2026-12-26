# The people who come up to one in the street, and their things

Puerto Colibrí only. (Maple Harbor has the same order of its own, `live-strangers`, on the branch `mh/live`: whatever you make in `src/game/real/town/strangers.ts` must work for both towns, for it is one and the same file.)
Your branch `hunt/es-strangers`, your report `tools/real/status/hunt-es-strangers.md`. The other order has begun an hour before you and has already made dogs, lost things and what the wind carries off: `git fetch origin hunt/live-strangers`, take over `town/belongings.ts`, `town/finds.ts`, `life/pets.ts` and `life/part.ts` from there, fetch again after an hour, and make only what Puerto Colibrí has of its own.
Your copy of `town/strangers.ts` is the newer one (`KNOWN`, `clear`, `room`, `whole`): put what the other branch changed in it into yours, not the other way round.
Files: `src/game/real/town/strangers.ts` (yours), `life/pets.ts` (the leads); read only: `src/game/street/` (who comes, when, what they say and carry), `src/editions/es/content/street.ts` (24 of them).

**What stands.** Some minutes into a walk, and then every four to seven minutes, somebody speaks to the learner: Don Chucho with his guitar, Don Beto with his corn cart, Lupita with a dog, an older lady who has dropped her sunglasses. One of the townspeople stands exactly where the game has its own figure,
looks at the learner, moves the lips while the voice speaks, holds what the game puts into the hand (`HOLDS`), and walks off. The game asks this look first whether the place is free and whether one sees them (`eye`, `clear`, `room`, `whole`): nobody waits behind a trunk or in a car.

**What is still the old game's simple drawing** (`lay()` only sets it on this town's ground, in its light): the corn cart, Doña Yoli's crepe cart, the hammocks and hats on Don Teo's stand, Doña Chayo's chair and fan, the shoeshine box and its stool, the bucket of fish, the bicycle, the kite with its string, the dogs,
and what lies on the ground: wallet, keys, sunglasses, mangoes, oranges, limes, hat, beach wrap, cap.

1. **The dogs** as the look's own (`life/pets.ts` has them in four coats with a lead that hangs properly). It asks `K.leads()` once, when the town is made: let it take a lead that comes later and give it back. `r_dogwalker`, and `i_lost_dog`, where the dog sniffs some metres away without a lead.
2. **What the talk is about, on the ground**: wallet, keys, sunglasses, fruit, hat, wrap, cap: real shapes at their real size, 200 to 900 triangles each, all in one material (`gifts.ts` shows how: `looseMaterial`); the glint over a lost thing stays, small and soft.
3. **The vendors**: carts and stands. The town has its own already, better than these (the steaming corn cart on the plaza, `town/square.ts`, `town/produce.ts`): use their shapes, one `Kit` each, at most 6,000 triangles.
4. **Posture**: Doña Chayo "sits by her door waving a fan", the fisherman "mends his net", Don Rafa "reads a newspaper": they stand with empty or half-fitting hands now. `folk/doing.ts` has `paper`, `rest`, `phone` and more; whoever sits needs the chair under them (`seat`).
5. **Children**: Mateo with the kite and the little girl are slight grown-ups (`SIZE`). If the figures for the children in the pool can walk (`pool/`), take those.

**How to look** (development server, look on): `window.__ew.game.streetNow("r_trovador", "a")` starts one where the learner stands, if there is a place in front of them; before a second one: `const L = game.streetLife; if (L.active) L.walkAway(L.active); L.clearChatter(); L.active = undefined`.
On the plaza `["at",[17,-21.5,2.9],7]` always works for the singer and the vendors.

**Done** when all 24 have been called up, each on both shapes of screen, and every picture shows what its line says; the first line of the report says `no new light`.

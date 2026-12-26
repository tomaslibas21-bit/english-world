# Order: the people who come up to one in the street, and their things

Read `live-README.md` first. Branch `hunt/live-strangers`.

**Now**: some minutes into a walk, and then every four to seven minutes, somebody speaks to the learner in the street (`src/game/street/`, content in `src/content/street.ts`: ten regulars, ten incidents, four thanks): a musician, a dog walker, a painter, somebody who has lost a glove. Since 26 December the look shows them
(`src/game/real/town/strangers.ts`): one of the townspeople stands exactly where the game has its own figure, looks at the learner, moves the lips while the voice speaks, carries what the game puts into the hand if the townspeople know how to hold it (guitar, phone, parcel, flowers, cup, bag, map, camera, pad), and walks off.
The game now places them for the camera one really sees (`TownStreet.eye`).

**What is still the game's own simple drawing** (`lay()` only puts it on the ground in this town's light): glove, wallet, keys with their glint; spilled apples, oranges, lemons; hat, scarf, newspaper that the wind takes; easel, pretzel and cider cart, bicycle, skateboard, fish bucket; the kite with its string; **the dogs**; the three pigeons of the lady with the bread.

**Wanted**, in this order:
1. **The dogs** as the look's own (`life/pets.ts` has them in four coats, `kinds.ts` `DOGS`, with a lead that hangs properly; `K.leads()` is asked for the leads once, when the town is made: let it take one that comes later, and give it back). `r_dogwalker` and `i_lost_dog` have one; in the second it sits some metres away, without a lead.
2. **What one is asked to look at**: glove, wallet, keys, hat, scarf, newspaper, fruit. Real shapes at real size, 200 to 900 triangles each, all with one material; the glint stays, small and soft.
3. **Easel** with a picture one can read as a lighthouse or as boats, **cart** with its pretzels or its cider, **bicycle** (the look has one: `life/wheels.ts`), **skateboard**, **bucket**.
4. **Gestures**: somebody who thanks one or asks something doesn't only stand there. The game's own figures nod, point, bend down for the glove; `folk/doing.ts` has `heed` and little else for people who talk standing up.
5. A **boy** and a **girl** are slight grown-ups now (`SIZE`): if the figures for the children in the pool can walk (`pool/`), take those.

**Watch out**: whoever is chosen must fit what they are (nobody in a shop's apron as a tourist; white hair only for the old: `natural`). The game doesn't know the look's tree trunks: somebody may stand half behind one. If you can, let `TownStreet` ask the look's own sight lines as well (`stage.view.free`).
`leave()` lets them walk off for up to 30 s; they must not walk through the look's benches (`resolve` in `town/people.ts` bends the strollers' ways round them).

**How to look** (development server, look on): `window.__ew.game.streetNow("r_musician", "a")` starts one where the learner stands; a second one needs `const L = game.streetLife; L.walkAway(L.active); L.active = undefined` first. Good places: `["at",[10,-9,-1.57],5]` (crossing) and `["at",[6,-64,3],5]` (by the water: painter, fisher).

**Done when** all 24 have been called up at both places on both shapes of screen and each picture shows what its line says ("Jaunas vaikinas groja gitara": a young man plays the guitar), with no more than 20,000 triangles for one moment. First line of the report: `no new light`.

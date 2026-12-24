# Cars with weight, and who is in them (review 15, G)

Done (24 Dec, evening)
- **Four springs each** (`drive/stance.ts`): every wheel goes over what lies there by itself, the body is a weight on four springs and dampers. Over a tope the front comes up first, then the back; it leans
  out of bends, dips its nose when it brakes, rocks once when it has stopped. The game's own kick at topes and kerbs is not added any more (that was the jump of the nose). Each kind has springs of its own
  (`RIDES`: a bus slow and soft, a beetle quick). Numbers without a browser: `npx tsx tools/real/springs.ts bump|kerb|bend|stop SPEED`.
- **Wheels one sees turning** (`cars/paint.ts`, `turned`): slots in the disc, the heron on the cap, valve, a side that scraped along a kerb, letters on the tyre, mud on one side; drawn out along the circle when it goes fast.
- **Taxis have numbers of their own** (Don Rigo's stays 027), plates and dust stay the same when one takes a parked car (`lookOf`, `own`).
- **Things in the cars** (`cars/things.ts`): a sarape or papers on the dashboard, a bottle, a frog, a hat, a paper tree or the rosary (it swings). Laid onto the real shape when it is loaded: no download, no drawing more.
- **Drivers**: those of the traffic look at whoever is in the way or at the kerb, and lift a hand for the learner they have stopped for; hair no longer shines blue. The learner glances at people, looks
  into the bend as before, and on a calm stretch his left arm goes onto the door.
- **People**: whoever stands where a car comes by steps back (all moving cars now, not only the learner's), and heads turn after a car (`drive/walkers.ts`, `folk.ts` `passes`).
- **Boats** (`sea/afloat.ts`): bow, stern and both sides on the water, each boat at her own pace, bow up under power, into the bend, rolls on after a stop. **The desert's car** dips, leans and trembles on its springs.
- Found on the way: lettering on cars was torn from 24 m on (phones) and is whole now; dust, spray and glass had pale squares on phones since the film was developed anew (`light.ts`).

Numbers
- Tope at 4 m/s: the body leaves the wheels by 3.9 cm at most (before, with the game's kick, up to 12), hardest push 0.9 g; braking at 6 m/s²: 2° nose down; a bend at 4.4 m/s²: 2.4° of lean.
- People in the traffic: 1,000 triangles each on phones (was 640), as many as their figure has on computers (some 1,500; was 960). Things in a car: under 2,000 triangles, only in the near shape.

Open
- Not tried on a real phone. The bus's doors still don't open. Passengers beside the learner have no figure.
- The game's traffic brakes for the learner and the game's own passers-by; the town's further people never step into the road, so nothing brakes for them.

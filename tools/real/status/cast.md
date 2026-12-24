# Everybody else in town (the trio, the people one talks to, the townspeople)

The people one talks to indoors: taken 24 Dec 9:43, on it all day.

Done
- **One method for everybody** (`src/game/real/cast.ts`, `cast/`): `makeNpc(renderer, tier, id, field)`. All share one net of points
  (`cast.py`), one painted skin (`skin_cast.py`), clothes cut in the page from a smooth suit (`cast/cloth.ts`, `cast/wear.ts`), hair grown
  lock by lock (`cast/hair.ts`) and one way to move (`cast/life.ts`). What is different from person to person: the body in
  `tools/real/cast_people.py`, the looks in `src/game/real/cast/people.ts`.
- Mariana (`mia`).
- A page of its own: `real-cast.html`, pictures from the shell with `tools/real/cast.mjs` (its head says how). Opens in a second.
- The trio under the kiosk's roof: guitar, marimba and double bass built anew (wood, strings, frets, pegs, a painted front with the
  band's name), three players of their own in white guayaberas (`chema`, `nacho`, `kiko` in `folk.py`), hands with fingers that bend
  (`hands.ts`; every townsperson now has two bones a finger). What touches decides where a hand is: the mallet's head on the bar
  that sounds, a fingertip on the string at the chord's fret, the plucking finger at the end of the fingerboard. The guitar hangs from
  a strap and goes with the chest. Measured over the whole tune (256 moments): no hand or arm inside an instrument, clothes at
  most 7 mm (the guitar's lower edge on the shirt), soles within 3 mm of the floor.
  Pictures: `/home/claude/wt/shots/cast/trio-town.jpg`, `trio-town-phone.jpg`, `trio-over-time.jpg`.

For whoever builds the rooms
- `const n = await makeNpc(renderer, tier, "mia", field)`; put `n.root` into the scene at their place, `n.root.rotation.y` as in the game.
- `n.place = { pose: "stand" | "counter" | "sit", desk: { y, z }, seat }`: `desk` is how high the counter or table is and how far in front of
  their middle its edge begins (m); their hands lie on it. `n.work = "wipe" | "type" | null`: what they do until somebody comes.
- Every frame `n.look = the learner's eyes` (a point in the world, or null: the camera), `n.listen = true` while the learner speaks (they
  nod), `n.say(speech, clock)` while they speak (as Don Rigo's), then `n.update(dt, camera, height)`, and `n.shadow(renderer)` where the sun gets in.
- `field`: the room's light as in `person.ts` (`uFieldSix` = 1 for six sides).

Open
- The other people one talks to; then the townspeople's looks and movements, and the trio with the new people.

New light needed — clinic.

# Maple Harbor rooms · rooms-en-1

I used the 50 minutes in the order and the English interiors at `origin/realistic-sample` (`edb71bce7`). The sample server needs `REAL_EDITION=en` as well as the game's `VITE_EDITION=en`. No `tomas.md` was present. I treated the round-one clinic and airport changes in `hunt-es-r6.md` as leads to check in the English copies. Paths below start at `src/editions/en/game/real/` unless noted.

## Findings

- **Gas & Go has no matching cashier for the English lesson.** The sample's cashier wears a Paco badge on phone. The shared plan lists only `tienda`, but `src/game/world/interiors.ts` and `src/content/situations/s71b-gas.ts` use `dot`. In play `Game.ts` passes the real actors to `rooms/inside.ts`. Both its stand-in loop and `rooms/talkers.ts` hide anyone missing from that list. With Dot present, neither can show the plan’s Paco and the plan lacks Dot. In English `rooms/room.ts` I now copy just the gas-station entry with `dot` at this till. I loaded the two `PLANS` exports separately with esbuild. The English one now lists Dot and the shared one still lists Paco. Both keep (−3, −3.8) facing the same mark (−3, −1.7). `tools/real/check_goods.mjs` now also checks this ID. No change to a character, the lesson or the light.

- **The clinic entrance did not lead to an exam bay.** At eye height (0.1, 1.65, 1.2) the steel track strikes through the clinic name on both tiers. The English room missed the first round’s changes to the common hook shape. In `rooms/clinic.ts` I hung a return along the couch and two pleated panels on the front rail, which now meets all 18 hooks 41 cm above the cloth. The clinic name and Exam Room 1 face forwards on the track, 6 cm in front of the metal. The front opening measures 3.55 m, with a metre to spare to the right of the talk mark. Number 1 is beside the entrance and its strip now ends at the exact mark. `check_ways` passed again. In the camera sweep, neither tier looked outside the room in 9,100 frames each.
- **Other clinic contacts and letters.** The computer close-up shows daylight under one side of the level bolster and its other edge inside the incline. The bolster now follows the paper's slope. In the view back from the doctor, the reader’s bench and the play table occupied the same space, including 20 mm of solid oak in common. The table now rests on the bench between the pads at the same centre (−2.6, 0.3), with the drawing and crayons on top. The exit text broke up into dots, so it too uses a continuous sign face. Same file and light pass. Fixed geometry counts fell from 192,712 to 192,490 on computer and 117,346 to 117,228 on phone.

## First pass, phone

| Room | Mark /10 | What the learner sees |
| --- | ---: | --- |
| gas-station | 4.0 | The boxes have print again. The lesson's cashier and the one at the register have different IDs. |
| airport | 4.7 | Tall plumes get between the camera and the learner at the fork towards passport control. |
| clinic | 5.2 | The rail strikes through the name at aisle height. The hooks stick up. The blue strip stops in open floor. The reader sits on a bench built through a play table. |
| car-rental | 7.8 | Good working counter and key board. The reading on the clerk's badge is Andrés, although the lesson calls him Jake. Cast is outside this assignment. |

## First checks

- **Clinic.** The two 62 cm curtains leave 5.04 m open across the front of the exam bay. The shared `wardCurtain` now puts its hook tops 42 cm above the cloth. English `rooms/clinic.ts` puts the rail only 2 cm above it. The tops stick 38 cm above the 22 mm rail. The blue strip finishes at (1.35, −1.60), 1.61 m from the learner's mark (1.50, −3.20) for Dr. Carter. The other route leads to Exam Room 2. `check_ways.ts clinic` passed before edits, as did all three other rooms. The 3 cm support check found no disconnected pieces.
- **Airport.** I checked both likely readings of the oval bed. I measured the highest linen or leaf vertex in each bed on the computer and phone. The round bed seen at an angle at (1.75, 7.55) reaches 1.709 m on both. The slatted divider reaches 1.981 m, the two bench beds up to 1.823 m on computer and 1.725 m on phone. The oval baggage carousel island tops out at 1.403 m.
- **Gas & Go shelf, 8.0/10 on both tiers.** The fronts already read Dory Oats, Quay Tea, Gull Crackers and more from (1.14, 1.65, 4.1) towards (1.14, .6, 3.01). They also show in the portrait walking view. The computer close-up has print down to the last row, including the soap boxes. The isolated dark gaps are places without boxes. The second ATM blocks the direct view from (2, 1.65, 4.52), inside its collider.
- Commit `852e2fbc8` already guards against reusing a canvas after the game shrinks it to a pixel. A single fresh visit to a sample room runs with thrift off. I left `goods.ts` alone and added `tools/real/check_goods.mjs` to exercise the real upload and release with thrift on. All 64 labels matched byte for byte after rebuilding at 1024 and at 2048. All box centres were opaque.

The baseline `npx tsc --noEmit -p .` printed nothing, including before filtering audio.

New light for Maple Harbor threads, pharmacy and post-office

# Maple Harbor · rooms-en-4 · round two

I took the requested 50 minutes as the limit and started from the fetched realistic-sample tip edb71bce7. The sample config reads REAL_EDITION=en. The notes in maple describe the earlier conversion, so I took the hunt's handover and branch rules for this round. No tomas.md in this checkout. Only the English rooms are in scope.

## First walk

Marks judge the room as seen from the learner's position, including the view during a conversation. I used room.mjs with guests, the woman learner, the game's follow and talk cameras, and close views from 1.65 m. Phone 640 × 360, computer 896 × 504. Views are local, as requested.

- Salon 6.0/10. On phones the mirrors show only the room. The computer reflects the learner, but can lose the customers too. The manicure table and front window are convincing.
- Threads 6.3/10. Identical flat slabs at the entrance. One collar half goes black, including on the shirt under Chloe's hand. Good silhouettes on the hanging clothes.
- Harbor Pharmacy 6.4/10. A strip of light lies across an otherwise clear glass top, with conspicuously oversized store-brand jars below. The luminous wall cross feels imported.
- Post office 6.8/10. One stem bisects the lettering all the way in. Strong parcel shelves and brass boxes, but the stamp machine has a blank pad on phones.
- Harbor Bank 7.3/10. Clear sightline to Aaron under the harbor frieze. The machine across the hall has a steel plate in place of its keypad on phones.

## Evidence before edits

- Salon, left station. Camera (−2.27, 1.65, −2.16) looking at (−3, 1.64, −5), learner (−3, −3.04) facing the wall. The phone shows the window and counter even where the learner stands. The computer shows her sweater. These two stationary probes put the learner close to the chair inside its collision margin to check the reflection in isolation. Repeat at the second station with camera (1.77, 1.65, −2.22) and learner (1, −3). The phone path in rooms/mirrors.ts uses only the room cube. The computer switches guests to a distant mesh whose fragment coverage can be zero when the detailed one is in use.
- Threads. From (1.5, 1.65, 4.52) towards (1.43, .88, 3.43), the red and green piles have completely plain tops. The folded helper restarts its seed once per layer. From (.05, 1.65, 4.32), the four folded shirts have identical half collars. check_room.ts also finds reversed tartan at (.03, .90, 3.17).
- Pharmacy. From (2.8, 1.65, .85) towards (2.55, .86, −.4), the white bar cuts across the tops of the labels. It is the 1.752 m light just under the lid, not a tube of ointment. Store jars measure 101 × 155 and 103 × 172 mm (diameter × height). The 60 cm cross above Cold drinks is a second illuminated sign beside Harbor Pharmacy.
- Post office. At (0, 1.65, 4.8) the second stem crosses POST and MAPLE. I projected the brass and glass onto the full letter rectangles from 3 offsets × 3 heights × 4 distances. All 36 views had an overlap.
- Bank and post office. From (6.95, 1.65, −1.91) at the ATM and (5.99, 1.65, −1.11) at the stamp machine, the same smooth dark oblong. The shared cashpoint makes all 16 buttons computer-only, leaving just the 21 × 16 cm plate behind on phones.
- All five English rooms pass check_ways.ts. The 3 cm support pass of check_room.ts finds zero disconnected pieces in each. I treat the reverse-face counts as leads to inspect, since they include hidden backs.

## Repairs and return walk

- Salon 8.0/10. The English overlay in src/editions/en/game/real/rooms/mirrors.ts uses the existing plane, crop, update schedule and shader for the two ovals and for the same fault at the fitting mirror in Threads. On a phone the reflected room keeps its large surfaces, omits small loose props and uses the existing asLight pass. A guest changing detail for that pass keeps the visible mesh's coverage. Draw ranges, callbacks and visibility are restored before the main view. The arrival picture now has the stylist and customer inside the right oval on both tiers. The woman in the cream sweater appears in the left oval on the phone, both at the probe and walking to (−2.85, −3.69), yaw 3.36. The phone arrival used 402958 triangles, the computer 1176903. The portrait phone pass at 430 × 932 also includes the learner (310142 triangles), as counted by tools/real/check_glass.mjs. The salon's room mesh and light coordinates match the old ones exactly.
- Threads 8.0/10. In maple/r-threads.ts and rooms/threads.ts I varied the rolls and compression of the cloth, put the cable stitches directly on the exposed top, added shoulder seams, a ribbed neck, a tag and a turned sleeve on two samples. The same stacks on the other tables and shelves use those folds. Flipping the left collar and lining both sides fixes the missing half on the sale shirts and at checkout. In the first return pictures the cable pattern and tags are visible on all four stacks, including the red and green ones. After the last pass on the lining, check_room.ts no longer lists the reversed tartan at (.03, .90, 3.17) or (4.49, 1.16, −3.72). Zero unsupported pieces. The phone and computer totals including loose objects fell by 976 and 13028 triangles.
- Harbor Pharmacy 8.0/10. In rooms/pharmacy.ts I used the dispensary's existing gilt board for Rx, took out the cross and its lamp and split the case's light between two downward-facing strips under the brass rails. The same 3.6 units of light now come from the edges. At the old close view and from (1.39, 1.65, .38) there is uninterrupted glass over both rows. The phone entrance and the view from (−2, 1.65, −1) show Rx in place of the cross. The two packs in maple/r-pharmacy.ts now measure 58 × 96 and 60 × 102 mm. I tightened the spacing and kept at least the original label pixels and the two lesson prices. All eight bottles sit on the felt. A return crop showed the price line was tiny on phones. The same 49.6 cm card in rooms/pharmacy.ts now prints two rows directly from the products. At 640 × 360 the case view and a second view from (2.55, 1.65, .5) both read Ibuprofen $5.99 and Acetaminophen $5.49. The room has 220 fewer phone and 276 fewer computer triangles.
- Post office 8.0/10. In rooms/post.ts I shortened the four stems, taking the glass up from 2.39 m to 3.65 m under the 4.4 m ceiling. The lamps travel with their shades. The two rows of lettering stay put. tools/real/post_sight.ts reports 0 of 36 obstructed on the same approach, down from 36 of 36. From the phone entrance all four shades end above the top line, and both lines stay clear as one approaches the desk.
- Bank and post office. In rooms/bank.ts, rooms/post.ts and maple/r2-lettering.ts the same pad artwork is mapped to the plate and raised keys. On both machines tools/real/machine_keys.ts checks that the 16 button centres match the printed centres within .01 mm after turning them into the room. The phone close-up at the stamp machine now shows the full set of numerals and three coloured function keys. This is a finish on a prop. The controls and stories in the game are unchanged. The bank's geometry, lights and packed coordinates match the originals.
- In both halls the strokes of the raised words broke up on approach. At (0, 3.9) in the phone follow view, I checked two crops of the post office name after lifting the lamps, first with the old print and then with a fine outline in maple/r2-lettering.ts. At the same size the pixels darker than half grey went from 204 to 466 on U.S. POST OFFICE and from 72 to 148 on MAPLE HARBOR. The face, tracking and size are unchanged. The Harbor Bank sign showed the same broken strokes.

Rooms with changed fixed shapes use --raw for the return pictures pending new light. I judged placement, legibility and silhouettes there. The washed-out whites in these pictures need the new bake before a final judgement of lighting.

## Outside my part

In conversation, the blue shirt fronts come up under the chin of the pharmacist, Aaron and the postal clerk. The pharmacist's badge reads Héctor. These are cast details. I left the people and their clothes to that team.

## Counts

| Room | Initial room triangles on phone | Initial room triangles on computer |
| --- | ---: | ---: |
| salon | 124042 | 217088 |
| threads | 137673 | 187585 |
| pharmacy | 124225 | 163869 |
| post-office | 89788 | 130468 |
| bank | 112842 | 173072 |

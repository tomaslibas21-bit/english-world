New light needed — Maple Harbor town/beach (both sheets on both tiers).

# Maple Harbor waterfront · eyes-en-6

I took the 50 minutes in the order as the limit for round two. Outdoors only, z below −58, including the restaurant as seen from the street and sea. The interior, rides and word gates have their own hunts. No tomas.md in this checkout. I used the English overlay in src/editions/en/game/real, REAL_EDITION=en on the sample server, EDITION=en for measurements. Base edb71bce7 matches origin/realistic-sample. The first round's hunt-walk.md flags the boat exit at (−19.4, −75). Keep that route clear.

## First checks before changes

- The Pier has 21 rim posts and 15 inner piles. The deck is only 44.5 cm above still water. A 17 cm beam below the edge leaves 23.9 cm in view and the braces run down to −0.90. The doorway, guests and walking surface set the deck level at y = 0.32 m.
- The eastern lookout (96.6, −67.88) uses the same chair as the parasols, on a platform at 1.65 m. Five treads are on the seaward face. The signed guard seat at (47, −68.9) is a different model.
- The old sea-grape entries in plants.ts become nine rhododendrons in maple/s5-land.ts, on both tiers. Eight have woody centres. The other nine clumps are already grass. The lighthouse has 76 stones with smooth normals across their shoulders.
- The sixteen orange balls in town/shore.ts follow a sine wave unrelated to seaY. Over 60 s at 20 Hz the centres range from 20.2 cm below to 24.9 cm above the local surface. In 13 of 19,200 samples the centre clears the water by more than the entire 24 cm radius. This tests the wave function, not the interpolated water mesh.
- English maple/paths.ts --check matched all 1,056,698 triangles. Counts in the kits before culling, phone / computer, omitting gone and phone-ineligible pieces, were 135,690 / 179,830 for buildBeach (including 50,736 / 66,134 for elMuelle), 40,522 / 43,126 for lighthouse including 29,664 / 29,664 for rocks.
- I added tools/real/maple/waterfront.ts to measure both kits, check for invalid geometry and walk the English map at 5 cm intervals. Minimum clear radii on the central approaches were 51 cm at The Pier, lemonade cart and east lookout and 50 cm at the other guard seat. Maximum steps were 15, 13, 0 and 0 cm respectively. The project type check exited 0. The water view from (−21, 1.52, −97) confirms that the thin beam reads as a single low rail, with barely a dark stub below each post.

## Marks before repair

I made 53 paired camera views of the two sets of geometry, including the 1.65 m walk, the approach by water, the cart at arm’s length and separate low and high views. For quick comparisons I projected the Kit meshes, with flat colours and a simplified sea. These omit people, signs, vegetation added at runtime, glass and lighting. I used the actual sample alongside them, especially for the water, garden chair, rock shading and legibility. The very close "shingles" camera hits a window, so I moved up to see the roof.

- 4/10 · The Pier from the water. A continuous dark plank masks the pilings, especially on the long face without braces. Some inner piles end 6 cm shy of the deck.
- 4.5 · East lookout. The grey sloping beach chair is unmistakable above the white frame. From the front I can count five steps, from the rear and side the ladder disappears.
- 5 · Lighthouse. Highlights wrap continuously over every corner of the headland. The landing looks poured into a cushion.
- 5 · Roof. From the sea and east terrace the two smooth rectangles read as grey wash with no change of plane.
- 5.5 · Sand against the wall. Imported garden shrubs conflict with the small tufts and strand stones. The parasols, nets and castle have much better silhouettes.
- 6 · Offshore markers. Orange balls can clear the water. This is easiest to see near a trough.
- 7.5 · Lemonade. Recognisable wheels, striped valance, cups and tap. The very regular lemons look like a rack of balls up close.
- 8 · Harbour walk. A clear route past seats, boat planter and stall. The framed sign leads the eye straight through the restaurant entrance.
- 8 · Boats. Distinct sheer lines, gunwales, traps and fenders. The tender’s oars and the mooring lines read up close.

## Repairs and repeat views

**The Pier from the water · 4 → 7.5.** The computer and phone sample at (−21, 1.52, −97) showed barely a stump. In town/beach.ts the outer beam now sits inboard, where it can bear on the piles. The six-centimetre plank edge leaves 38.5 cm visible above still water. Added 28 short timber knees and iron-bound rubbing timbers running down into the sea on all three exposed faces. Raised the inner pile heads to the underside. Kept the deck, ropes, threshold, terrace furniture and sea level in place. Matched the reflection and shadow box in town/standing.ts by changing dimensions only. Six repeat mesh views per tier, including the low west side and the entrance, show the individual supports and a clear way in. Shorter rope subdivisions and simpler hidden support profiles pay for this. The combined beach kit is down to 134,248 / 178,388. The pier remains a low working wharf to keep its occupied floor and ramp level.

**East lookout · 4.5 → 8.** From (98, 1.68, −66) a player saw the undersides of a grey recliner balanced on a platform. From (94, 1.64, −71) I could see its ladder only under the seat. In maple/s2-sand.ts the white ladder stiles now run to the armrests, with five projecting treads and red edges. The almost vertical slatted back and a level seat share the frame. The seat stays at the same spot and height within a centimetre. Front, side and rear repeat views on both kits show a distinct lookout beside the unchanged loungers. Its cost fell from 628 / 724 to 504 / 504. The other station at x = 47 already has an upright seat, ladder, flag and legible sign.

**Lighthouse · 5 → 8.** At the foot of the stairs the sample light ran over the upper faces in a continuous curve. In town/rocks.ts the final ring on each flank now runs just below the break, with a different narrow bevel per stone. The wear width on large blocks was up to 19.5 cm, now under 7.8 cm. Tightened the corners and picked out the lower beds. Both the rock surface and the foam outline use the same revised stone data. Nine mesh views per tier, including both flanks, the keeper’s house and stair landing, show separate angular silhouettes without covering a tread. Still 29,664 stone triangles and 40,522 / 43,126 in the lighthouse kit. No change to the stone shader.

**The Pier roof · 5 → 7.5.** The computer and phone sample lost the grain and all rows at oblique angles. Added an opt-in roof to maple/house.ts and selected it only in maple/s2-pier.ts. Each slope is a single grid, 40 courses above the porch and 36 at the back, with 14–18 mm laps and UVs aligned to the existing cedar material. The eaves, ridge and chimney stay put. Viewed the courses from above, the terrace and water on both kits. Eased the dark bands and varied the exposed width on the second pass. At very low angles some courses still run together. Now 135,032 / 179,076 in the combined kit, under the initial numbers on both tiers.

**Sand at the wall · 5.5 → 8 for placement.** The computer lookout shot and phone sandcastle and west beach views show bright garden foliage silhouetted against the open sand. In maple/s5-land.ts I used the local reed clump, shortened and leaning with the wind, for the strip below the wall. Both tiers of planting() now give 18 leaning grass clumps, zero rhododendrons and zero woody cores at z below −66 on the beach. The old roots can no longer catch a player. Left the hand-placed dune groups, tree wells and trees alone.

**Offshore markers · 6 → 8.** The player looking down the line could see orange balls hanging above troughs or nearly disappearing at crests. In town/shore.ts replaced the independent sine with seaY at each marker’s actual location and time, retaining the 25 mm mean offset. The small red and white mooring floats already sample seaY in maple/s2-fleet.ts. tools/real/maple/waterfront.ts now drives the actual instanced orange markers for 1,200 ticks on each tier. Maximum error against the intended offset was below 0.000001 m over 19,200 positions per tier. No mesh or shader cost added.

**Lemonade · 7.5 → 8.5.** At arm’s length the tap ended 4.6 cm above the counter. The cup beside it is 22.5 cm tall. Eighteen identical upright glossy fruits were 15.6 cm across. In maple/s2-walk.ts the dispenser sits on a navy stand with a working height of 25 cm below the outlet, and a small lever. The shallower wooden tray holds twenty smaller tapered lemons lying at varied angles. Both tiers, five views each, show space below the tap and a clear view of the seller. The counter, canopy, sign and cart footprint are unchanged. This costs 48 fewer triangles per tier.

## Repeatable checks

- EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/waterfront.ts checks both kits, the four routes, the planted strip on both tiers and all sixteen marker transforms. I added a check against reintroducing garden shrubs or woody obstacles on the sand.
- For the original and revised numbers I used the same fetched base, counting the pieces admitted by the town builder in town/shapes.ts. The final beach kit is 134,984 / 179,028, down 706 / 802, before culling and excluding the separately counted lighthouse. Same shaders apart from the two sets of deck dimensions. EDITION=en node tools/real/check_glsl.mjs passed 3,517,626 ramp samples.
- The east and west beach views include the net, sandcastle, signed guard station and shaded beach seats. From the walk the cart’s lettering is readable on each side and the benches and boat planter leave the middle open. From the sea the lobster boats have clear waterlines and hung fenders. A comparison with nine segments around the orange buoys at the same triangle count made them pointed, so I kept the original six.

## A second pass on foot

**Boat return.** The short tests at the front door missed a pinch point in my first pass. At z about −74.2 a rubbing timber narrowed the route from (−19.1, −75) to (−18.95, −70.6) from a 30.23 cm clear radius to 14.9 cm. In town/beach.ts I kept the original pile diameter and left both shoreward bays free of projecting fenders. A local grid from the actual ground and wharf restored 30.23 cm. The main axis and two dining terrace entrances have at least 50 cm. Added the route to tools/real/maple/waterfront.ts, plus a 220 m walk along the bricks and separate runs along both beaches. The shared boat return coordinate itself is unchanged.

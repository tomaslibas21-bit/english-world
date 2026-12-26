New light needed — Maple Harbor town/beach (both sheets on both tiers).

# Maple Harbor waterfront · eyes-en-6

I used the 50-minute limit in the order. The scope was the English waterfront outdoors below z = −58, including The Pier as seen from outside. No tomas.md in this checkout. Base edb71bce7 matched origin/realistic-sample. Changes below are in src/editions/en/game/real. The wharf, lookout, lemonade stand and lighthouse stones all belong to K.beach.

## Survey

I started with 53 pairs of phone and desktop geometry views, then repeated the survey and added 14 pairs around the landing, cart, walk and wharf. The quick projections show the actual two sets of meshes in flat colours with a simplified sea. They omit the crowd, lettering, glass, live planting and lighting. I used the English sample for those, including the player’s height, close views and the approach from the sea. The first close roof camera hit a window, so I also looked from (−32, 5.3, −91) and (−19, 4.8, −60).

| Place | Before → after | What gave it away |
| --- | --- | --- |
| The Pier from the water | 4 → 7.5 | A dark beam masked the piles. No braces on the long side. |
| East lookout | 4.5 → 8 | The same reclining chair as under the parasols. Almost no ladder visible from the side. |
| Lighthouse | 5 → 8 | The light wrapped around every shoulder of the headland. |
| The Pier roof | 5 → 7.5 | A grey wash at oblique angles. |
| Sand at the wall | 5.5 → 8 | Garden foliage between the small strand stones. |
| Orange buoys | 6 → 8 | A ball could clear the water. |
| Lemonade | 7.5 → 8.5 | Identical oversized fruit and no room under the tap for a cup. |
| Harbour walk | 8 → 8 | Clear sight lines past the seats, planter and cart. |
| Boats | 8 → 8 | Distinct hulls, traps, fenders and moorings. |

## Repairs and proof

**Wharf.** On phone and desktop at (−21, 1.52, −97), only 23.9 cm of pile showed at still water. Some inner heads stopped 6 cm shy of the deck. In town/beach.ts I recessed the heavy beams, brought the pile heads up, added 28 knees and ran iron-bound timbers past the deck edge. The plank ends now leave 38.5 cm exposed. The low west view and the return from the sea show individual supports. I kept the occupied deck at y = 0.32 m and the doorway, ramp and sea level unchanged. town/standing.ts matches the reflected edge and shadow by dimensions alone.

**Boat return.** The short door check missed a pinch point in my first pass. Near z = −74.2 a rubbing timber narrowed the route from (−19.1, −75) to (−18.95, −70.6) from a 30.23 cm clear radius to 14.9 cm. I restored the original diameter of the shoreward posts and kept these bays flush. The local wharf grid again gave 30.23 cm. I added this route and the long walk and beach runs to tools/real/maple/waterfront.ts.

**East lookout.** At (98, 1.68, −66) a player saw a grey lawn chair balanced on the frame. From (94, 1.64, −71) I could count five shallow steps. In maple/s2-sand.ts the white ladder stiles now reach the armrests. Red edges pick out the projecting treads. A level slatted seat and almost upright back share the frame at the original seat position. Front, side and rear views show the climb. All four feet extend at least 4.9 cm into the sloping sand. Its count fell from 628 / 724 to 504 / 504.

**Lighthouse.** In town/rocks.ts the final ring on each flank runs just below a narrower chipped edge. The wear width on large blocks was up to 19.5 cm, now under 7.8 cm. Both flanks, the keeper’s house and the landing show separate planes and no covered tread. The foam reads the same revised stone data. Still 76 stones, 29,664 triangles, unchanged shader.

**Roof.** In maple/house.ts I added a cedar shake option, used only in maple/s2-pier.ts. Two plain rectangles became grids with 40 courses above the porch and 36 at the back. The 14–18 mm laps follow the existing cedar material. I varied the exposure. The east terrace phone sample showed a ripple among the distant rows. I halved the contrast across each lap, then compared the same terrace, sea and high views on both sets of meshes. At grazing angles some rows still merge. Check the fine lines again in motion after lighting. The ridge, fascia and chimney stay in place.

**Wall.** The phone sandcastle and west beach views and the computer lookout view showed garden growth against bare sand. In maple/s5-land.ts the nine sea-grape positions that became rhododendrons now take the local reed clump. The strip has shorter, leaning grass. Both tiers of planting() give 18 grass clumps, zero rhododendrons and zero woody cores, down from eight cores.

**Buoys.** In town/shore.ts the independent sine put the orange centres 20.2 cm below to 24.9 cm above the local surface. In 13 of 19,200 positions the 24 cm radius cleared the water. Now they follow seaY plus the mean offset of 25 mm. The check drives all sixteen instance matrices for one minute at 20 Hz on each tier. Maximum error against seaY was below 0.000001 m. This measures the wave function. Interpolation of the water mesh can differ.

**Cart.** In maple/s2-walk.ts the tap ended 4.6 cm above the counter beside a 22.5 cm cup. A navy stand puts the outlet at 25 cm and the model has a small lever. Twenty smaller tapered lemons lie in a shallow tray in place of eighteen 15.6 cm glossy balls. Close and side views show the clearance. A 0.4 mm contact scan found two top lemons up to 2 mm above the lower layer. Lowering the top tier by 2.5 mm brought all five into contact. The cart footprint, counter, seller and signs are unchanged.

## Checks and handover

- EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/waterfront.ts checks eight routes in 5 cm increments, both kits for invalid geometry and cost, the sand planting and 38,400 buoy transforms. All passed. Minimum clear radii at the boat, on the 220 m harbour walk, along the two beaches and at The Pier were 30, 47, 51 and 51 cm. The largest step on the pier approach was 15 cm.
- Rebuilt only the English town/ways.json via tools/real/maple/paths.ts. The builder read back every packed cell. 1,055,808 input triangles, down from 1,056,698. Against origin/realistic-sample the corrected map has 137 changed cells of 1,343,023, four at the wharf and 133 at the east lookout and lighthouse. No change at the boat exit.
- Before culling, phone / desktop, the beach kit went from 135,690 / 179,830 to 134,896 / 178,940. The lighthouse stayed at 40,522 / 43,126. No extra textures or shader work. The project type check exited 0, the English doors check passed and check_glsl.mjs passed all 3,517,626 ramp samples.

## Open

- The home berth returns (−19.4, −75) off the walkable surface in both maps, as in hunt-walk.md. The first round verified that Feet carries the player to wet sand at x = −19.1. I preserved that route. Changing the shared ride or the berth is outside this visual hunt.
- Both light sheets for the beach must be regenerated after integration. The repeat sample uses light=0 so old shadows do not fall on the new shapes. Rebuild the English walk map after merging other geometry.

## Sound

The signed guard station at x = 47 has an upright seat, ladder, flag and readable sign. The parasols, nets, castle, benches, boat planter and cart lettering read clearly. Both terrace routes stayed open. The inshore mooring floats already sample seaY in maple/s2-fleet.ts. A nine-sided orange marker at the same triangle count looked pointed close up, so I kept the original shape.

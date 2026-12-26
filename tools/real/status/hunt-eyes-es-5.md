no new light

# Puerto Colibrí · Hotel Mar Azul and the west end of the avenue

I used the 50 minutes in the assignment. The Spanish sample is from edb71bce7, the SHA returned by both the requested fetch and `git ls-remote origin refs/heads/realistic-sample`. The checkout tracks only main by default. I used the fetched commit in the separate worktree. There was no tomas.md.

I counted the lobby, garden, pool, pharmacy and western avenue separately. The street includes both shop fronts. At the edges shared with the promenade and café street I judged the view into this patch. I left the first round's room numbers, 18:10 sunset, sale 214 and pool climb changes in place.

## First walk

`room.mjs` with guests and the woman learner, and the `town_at.mjs` camera on the Spanish sample with passers-by. Outdoors I let people and windows settle without rendering the four throwaway pictures. Phone and computer use their respective tiers at 760 × 428 and 960 × 540. The lobby and pharmacy opened with baked light on the phone at 166,312 and 120,906 room triangles respectively. The door uses the follow camera, the conversation uses the game's own shot at the approach point. Other positions are at eye height except in the pool. Scores out of ten take the weaker tier into account.

### Hotel Mar Azul

| View | Before | What stands out |
| --- | ---: | --- |
| H1 Follow, entrance | 6.0 | The arches frame the sea well, but letters in the hotel name break up and the second line disappears. |
| H2 Centre aisle | 6.1 | From 12 m, Recepción is still just points of light against the turquoise tile. |
| H3 Fernanda | 8.2 | Hands on the marble, recognisable tassels and letters in shadow. Very fine number plates. |
| H4 Check-in | 6.9 | Five blank rectangles fanned out next to a generic form. Little to tell what they are. |
| H5 Pool lounge | 8.1 | Rich weave, different cushions and personal effects. Rigid sitting postures. |
| H6 Hammock | 7.6 | Good anchors and sag. The face-down book looks very thin in the glare. |
| H7 Welcome drinks | 7.1 | The easel blocks both jugs from here. The writing is clear on this side only. |
| H8 Lift lounge | 7.7 | Good rug, stone and vase. Lamp foot nearly lost in the carpet. |
| H9 Elevadores | 7.6 | The lift sign is clear. The tiny floor indicators break up at 5 m. |
| H10 Dominoes | 5.6 | No spots on any tile. The line has gaps either side of the doubles. Jagged white hair on the right. |
| H11 Window sofa | 7.6 | Cushions and leaf shadows read well. Fence and rescue ring stretch sideways through the window. |
| H12 Second desk | 7.7 | Customers mask part of the second workstation. Bell, terminals and fluting read well. |

### Farmacia del Puerto

| View | Before | What stands out |
| --- | ---: | --- |
| F1 Follow, entrance | 6.7 | The offer is prominent, but the side packets cut into the front row at the corners. The top tier of the glass case seems to float. |
| F2 Approach | 6.9 | The Recetas board masks part of FARMACIA. The waiting line and consulting room remain clear. |
| F3 Don Héctor | 5.7 | A blue striped band crosses his bare neck between chin and open collar. The cabinet and jars frame him well. |
| F4 Order | 7.7 | Strong details on the prescription and blisters. Separate finger shadows and the same blue band. |
| F5 West aisle | 7.6 | Sparsely stocked on phone. Clear sight of the shopper and delivery carton. |
| F6 Drinks fridge | 7.9 | Turno 48 and cold drinks clear, cans in a very orderly row. |
| F7 First aid | 7.6 | Bright window, convincing shopper. Gaps along the shelves, dark line at the plinth. |
| F8 Waiting | 5.3 | Last chair goes through both the rim and the inside of the fig pot. |
| F9 Genéricos | 5.8 | Floating bottles and a bright unsupported strip in a nearly invisible case. |
| F10 Scales | 7.9 | Recognisable scale and pressure station. The reader in front of the display hides most of it. |
| F11 Prescriptions | 8.1 | Four names and real monitor cables. Identical creases on the paper bags. |
| F12 Consulting room | 8.2 | The arrow leads to the right door. 4.2 °C is readable, some medicine cartons repeat. |

The initial phone walk with guests peaked at 426,506 triangles in the hotel and 314,403 in the pharmacy (both at entry). At H7 the back of the easel is the leading hit from behind in `check_room.ts` (70 rays). At F8 the seat's front corner is just 17.3 cm from the axis of the 28.6 cm radius rim. In F9 the shelf is a single transparent plane at 77 cm. The bottles start at 77.8 cm and the lamp stops 5 cm short of both ends, with no supports.

## Measurements to compare with the pictures

- Pool at (−106, −32), `town/props.ts`. Both ends of the ring brackets start at x −111.42, 8 cm from the fence centreline at −111.50. Even a thick upright has a radius of only 3 cm. The rail at the steps ends at (−103.42, −0.52, −28.42), beyond the last tread in x by 10.5 cm. The shallow bed there is −1.16 + 0.152 = −1.008 m (`world/pool.ts`, `town/basin.ts`), leaving 48.8 cm under the open tube.
- Garden, `town/west.ts`. The top of each of the three sheets is at 2.09 m at the ends. The line slopes from 2.15 to 2.06 m over 2.8 m. The outer left corner at 8.25 is 52 mm below the line before allowing for its 7 mm radius. The four laundry trolley legs end 5 cm above even the nominal paving.
- Lobby, `rooms/hotel.ts`. The support pass of `npx tsx tools/real/check_room.ts hotel 12` found no hanging pieces at its 3 cm tolerance. All 21 dominoes use plain ivory boxes. The two rows of standing tiles and the played tiles have no spots or dividers.

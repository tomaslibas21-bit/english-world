no new light

# Puerto Colibrí · from the terminal to the avenue

Round two, eyes-es-1. Started from `origin/realistic-sample` at edb71bce7. I used the 50 minutes in the order, the outside only, x 100–175 and z −30 to 5. The filling station, booth beyond z 5, airport interior, cars and people have their own owners. I included the stand's fare board centred at z 4.92. No tomas.md in this checkout.

## Before touching the scene

- Luggage trolleys at arrivals. A traveller walking past the bin sees carts parked through a pot. In the built east pieces the last upright runs up through (132.95, −14.03), only 27 cm from the axis of the clay pot (132.9, −14.3). The rim has a radius of 50 cm. Adjacent steel decks at the same height (0.314 m) overlap by 59 cm. The turquoise plates are 46 cm wide with a gap to either upright.
- Both suspended wayfinding signs have two complete wooden frames in the same place. In `town/east.ts`, each call to `board` adds a box centred at local z = 0.03 − 0.03. Outer ends at z −13.61 and −2.39 come within 14 and 4 cm of the column axes (radius over 20 cm), even before allowing for braces.
- At the taxi crossing the two stone borders in `town/east.ts` are level at y 0.0293. The brickwork beneath rises from 0.026 to 0.02985 across each one. The surfaces cross about 5 cm before the inner edge.
- First-round checks. The five fares recorded by hunt-signs-es are still in the built list ($100, $120, $100, $120, $120 in board order). Airport changes in hunt-es-r6 concern the interior. I left the shared movement and shader work alone.

## Cameras

Use `tools/real/town_at.mjs`, computer 960×540 and `--phone` 768×432. A is the terminal, T the taxi stand, R the road. T1 repeats the town-taxi target. The others have an eye height of 1.65 m.

```json
{
  "A1": [[132.2,1.65,-8],[122,1.7,-8],59],
  "A2": [[121,1.65,-8],[134,3.8,-8],56],
  "A3": [[128,1.65,-1],[146,3.6,-8],58],
  "A4": [[132,1.65,-10.7],[133.2,0.95,-13.7],55],
  "A5": [[132.2,1.65,-5.7],[133.25,1.2,-5.55],55],
  "A6": [[131.7,1.65,-4.3],[133,0.72,-3.3],60],
  "A7": [[126,1.65,-12.3],[128,2.95,-12.4],53],
  "A8": [[129.6,1.65,-19],[134,2,-23],60],
  "T1": [[116.5,2.2,-7.4],[125,1.7,-1],42],
  "T2": [[130,1.65,-6.3],[125,1.45,0],54],
  "T3": [[124,1.65,-3.2],[125.95,1.8,0.95],52],
  "T4": [[125.5,1.65,4.7],[127,1.55,4.92],59],
  "T5": [[127.5,1.65,1.4],[129.4,0.8,2.7],53],
  "T6": [[128.6,1.65,4.4],[126,2,0.8],55],
  "T7": [[121,1.65,-1.7],[124,1,-1.5],56],
  "T8": [[131,1.65,-1],[125,1.1,1.6],58],
  "R1": [[130.3,1.65,-8],[109,1.2,-8],50],
  "R2": [[123.7,1.65,-6.7],[127,0.25,-4],55],
  "R3": [[120,1.65,-12],[115,1,-13.5],56],
  "R4": [[114,1.65,-8],[100,1,-8],54],
  "R5": [[109,1.65,-3.8],[107,1,-1.4],57],
  "R6": [[101,1.65,-10],[127,2,-7],57],
  "R7": [[117,1.65,-15],[128,1.3,-23],58],
  "R8": [[131.5,1.65,-27.5],[121,1,-16],55]
}
```

## Before · looking from the kerb and the doors

I checked the meshes at the listed eyes with a separate depth pass, then checked the game with the normal textures, lettering and lighting. The depth pass uses the built triangles and solid sign rectangles, so I judge text in the game only.

- A1 · 6/10. Looking out from the doors, both boards run out of the picture at the ends. The road reads clearly through the centre.
- A2 · 5/10. From the kerb the two signs run into the posts. The shaded entrance is easy to find.
- A3 · 5/10. At an angle the wall lamps hang in space. Each of six iron plates ends at x 133.858, leaving 14.2 cm of air to the plaster at x 134.
- A4 · 3/10. Up close, the trolley handles disappear into the planting and the panels hang loose.
- A5 · 6/10. The cash machine has a big blank blue face and little indication of what the parts do.
- A6 · 8/10. The bags and bench sit down well on the paving.
- A7 · 5/10. A post takes the end of the arrivals board when approaching from the side.
- A8 · 7/10. Repeated arches, but the openings and the line of the walk are clear.

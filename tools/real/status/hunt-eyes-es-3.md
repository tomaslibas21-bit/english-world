no new light

# Puerto Colibrí on foot · eyes-es-3

I used the 50 minutes in the order and the limits of the street patch (x −5…70, z −36…12). The room orders cover the interiors. I counted the bandstand, stalls and benches separately. No tomas.md in this checkout. Baseline `origin/realistic-sample` = `edb71bce7`. I checked the earlier changes to opening hours, notices, prices and bandstand access in hunt-signs-es and hunt-walk. The black patch in streets-6 was an older lighting observation, separate from the scooter overlap.

## First finding

**Red scooter between Banco del Puerto and Correos.** The reported overlap is consistent with the geometry. The scooter at (22.05, −0.60) points east, slightly towards the wall. In the pieces from `town/centre.ts` it reaches x 22.930, the postal bicycle starts at 25.200. The bed in `plants.ts` starts at 22.350. The red hibiscus grows at (22.94, −0.10) with a 0.79 m brush radius. The front mudguard ends only about 0.31 m from its stem.

## Measurements on the unchanged streets

- `npx tsx tools/real/walkmap.ts --check` counted 1,379,324 triangles and found that the map fits. `npx tsx tools/real/check_hang.ts 300` checked 195,518 pieces. Its six flagged groups were outside the patch. Its 10–15 cm tolerance can miss a floating rail.
- The scooter test uses the x extent of the low pieces from `buildCentre` against the larger of the foliage brush and the physical bed including its 45 mm lip on each side (`green/grass.ts`). Signed clearances on the baseline are −0.778 m and +0.888 m. These are conservative horizontal bounds. The two other scooters have room on the planting side. The teal one starts around x 38.05 beyond the east bed's rim at 37.695. The white one at the police station points along z, west of the agave bed's x 64.205 rim.
- The bank ramp is separate from the scooter. On the outside of its right edge the posts in `town/centre.ts` start 0.10 m above the local zero at z 2.95 and 0.246 m up at z 0.92. The sidewalk is at local y 0.002. At the second post, 0.92 is beyond the 0.90 m upper tread in `town/buildings.ts`. The lower tread there is 0.12 m high. This leaves 98 and 126 mm of air under the centre lines. Both rails have the same endpoints.

## Walk

Eight positions each, looking from 1.65 m on both tiers with `tools/real/town_at.mjs` (phone 640×360, computer 960×540). Each group below is the JSON argument for one walk, in order. **B** bank, **P** post, **O** office, **C** police, **Q** bandstand and lotería, **S** stalls, **L** seating and bikes.

```text
{"B1":[[20.2,1.65,-2.5],[22,0.95,-0.5],55],"B2":[[23.8,1.65,-1.7],[22,0.8,-0.4],55],"B3":[[15.7,1.65,-8.2],[13,2.7,0.5],55],"B4":[[13,1.65,-2.6],[13,1.58,0.5],55],"B5":[[10.75,1.65,-1.15],[10.85,1.57,0.35],55],"B6":[[8.4,1.65,-3.45],[8.6,0.6,-0.65],55],"B7":[[4,1.65,-2],[7,1.8,0.5],55],"B8":[[21.57,1.65,3],[21.5,1.2,-1.2],55]}
{"P1":[[38.8,1.65,-3.7],[38.9,1,-0.38],55],"P2":[[26,1.65,-7],[30,2.35,0.5],55],"P3":[[30,1.65,-2.25],[30,1.72,0.5],55],"P4":[[26.6,1.65,-1.85],[26.1,1,-0.1],55],"P5":[[33.8,1.65,-1.12],[33.85,1.95,0.5],55],"P6":[[37.2,1.65,-2.2],[35.9,1,0.04],55],"P7":[[39.55,1.65,1.6],[40,0.8,2],55],"P8":[[22,1.65,-2.9],[26.5,1.6,0.5],55]}
{"O1":[[45,1.65,-1.92],[44.3,1,0.62],55],"O2":[[49,1.65,-10],[52,5,1],65],"O3":[[51.2,1.65,-2],[52,1.72,1],55],"O4":[[47.75,1.65,-1],[48.55,1,0.25],55],"O5":[[56.25,1.65,-1],[55.25,1.1,0.25],55],"O6":[[60,1.65,-3],[58,1.6,1],55],"O7":[[64,1.65,3],[62,2,6],55],"O8":[[40,1.65,5],[42,1.1,9.5],55]}
{"C1":[[62.2,1.65,-15.86],[63.4,0.95,-17.8],55],"C2":[[57,1.65,-9],[58,2.9,-19],55],"C3":[[58.6,1.65,-16.3],[58,1.6,-19],55],"C4":[[62.24,1.65,-17.26],[62.3,2,-19],55],"C5":[[60.46,1.65,-16.85],[60.38,0.75,-18.54],55],"C6":[[53.6,1.65,-14],[54.1,1.35,-18],55],"C7":[[48,1.65,-21],[50,2.1,-28],55],"C8":[[68,1.65,-23],[66,2.5,-29],55]}
{"Q1":[[13,1.65,-19],[30,3,-36],50],"Q2":[[30,1.65,-19.5],[30,2.45,-29],55],"Q3":[[30,1.65,-23.9],[30,2.5,-29.6],55],"Q4":[[25,1.65,-28.3],[30,2.3,-30],55],"Q5":[[35,1.65,-32],[30,2.35,-30],55],"Q6":[[21,1.65,-28],[24,1.08,-30],55],"Q7":[[23,1.65,-32.6],[24,1.3,-30],55],"Q8":[[37,1.65,-22],[31,2.6,-31],55]}
{"S1":[[42,1.65,-14.5],[42,1.62,-17],55],"S2":[[42.25,1.65,-15.79],[42,1.35,-17.38],55],"S3":[[46,1.65,-31.2],[46,1.65,-36],55],"S4":[[45.1,1.65,-34],[45.55,1.2,-35.8],55],"S5":[[48.68,1.65,-34.2],[46.6,1.3,-36],55],"S6":[[14,1.65,-28],[10,1.68,-28],55],"S7":[[12,1.65,-27.5],[10,1.36,-28.4],55],"S8":[[10,1.65,-32.2],[10,1.35,-29.15],55]}
{"L1":[[15,1.65,-14.7],[15.75,1,-16.9],55],"L2":[[15.45,1.65,-18.49],[14.7,0.9,-16.5],55],"L3":[[18.9,1.65,-21.5],[18,0.89,-23.2],55],"L4":[[25.2,1.65,-19.6],[24.5,0.87,-17.4],55],"L5":[[29.3,1.65,-20.56],[30,0.97,-22.6],55],"L6":[[31.4,1.65,-17.1],[30,1,-16],55],"L7":[[39.1,1.65,-19.25],[37,0.9,-17.4],55],"L8":[[42,1.65,-29.4],[40,1.1,-30],55]}
```

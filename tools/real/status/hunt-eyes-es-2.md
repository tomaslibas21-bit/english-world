no new light

# Puerto Colibrí on foot · eyes-es-2

I took the 50 minutes in the order over the general 90. Starting point `edb71bce7`. I took the three named places to include all their street fronts, even the north face of the rental building at z 0.5. Otherwise I stayed between x 70–130 and z 5–45. The separate rooms belong to rooms-es-1 in `places.txt`. I found no `tomas.md`.

## First walk · before touching the scene

- El Faro has four square ads across two three-pane windows. In `town/east.ts` the local x spans are 1.8–2.6, 4–4.8, 9.55–10.45 and 11.6–12.4. The inner bars in `street.ts` stand ahead of those papers at 2.482, 3.918, 10.282 and 11.718. Three papers run through a bar. The gas bottle notice sits 20 mm out from the wall plane inside a window opening, 840 mm behind the cage front. Both G1 and G6 show the overlap.
- The six pump faces have two plain rectangles each. No litres or pesos painted there. Checked the first pass in `hunt-signs-es.md` against `town/plan.ts` and `east.ts`. Preserve the prices 23.89, 25.99 and 26.79, both numbers on each island, the $650 daily rate, 7–21 rental hours and the weekday and Saturday clinic hours. `theme.ts` puts Doña Chela at (111.35, 6.1), with the learner at (111.6, 8.3).

## Marks out of ten

Repro for the walk is `town_at.mjs`, eye at y 1.65, vertical field 56°. The first pair is camera x,z, the next three numbers are the target. P means phone (800 × 450), D means computer (1120 × 630). These are Chromium software renders. I inspected the originals and enlarged details.

| Stop | From → towards | First | Second | What gives it away |
|---|---|---:|---:|---|
| G2 P | 108.6,7.3 → 110,1.35,7 | 5 | | Right by pump 2 the two blank strips have nothing to check when Chela says “Mire, la bomba está en ceros” (s71b, zero_show). |
| G6 P | 106.8,10.3 → 106.7,1.3,12 | 5.5 | | GAS LP hangs above the cage across Recargas. A bar goes through the yellow paper too. |
| G4 P | 112,7 → 112,1.95,12 | 6 | | A white bar cuts the last letter of Aceite and the price. The red case beside it hangs in front of the glass. |
| G1 P | 102,6 → 112,2.4,8 | 6.5 | | Empty display even on pump 1. Café, Aceite and Recargas cut off. |
| G5 P | 116.8,10.3 → 117.4,1.3,12 | 6.5 | | One HIELO sticker seals the freezer across its two doors. |
| G7 P | 118,10.4 → 119.4,1,10.4 | 6.5 | | The air hose ends in mid-air left of the blue machine. Its end is 4 cm to the side and 6 cm in front of the casing. |
| G8 P | 113,10.8 → 110,3.8,6 | 8 | | Good joints, six matching lamps in the canopy and correct pump numbers. More blank screens. |

## Baseline checks

- `check_hang.ts 100` found six groups among 195,518 fixed pieces, all outside this patch. It tests to about 10–15 cm, so it misses the hose end.
- Local Kit triangles before distance cuts (phone / computer), without the separate boards. Pumps 6,102 / 6,102. Shop 10,098 / 14,888. Clinic 15,384 / 16,500. Rental 13,054 / 16,298. There are 22 painted faces at the pumps, seven on the shop and three each on clinic and rental.

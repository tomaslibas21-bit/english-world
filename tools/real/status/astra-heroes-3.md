# Puerto Colibrí · Hair in room light

[Café La Ceiba](compare3/sunny-cup.jpg) · [Pharmacy](compare3/pharmacy.jpg) · [Airport hall](compare3/airport.jpg) · [Bank](compare3/bank.jpg)

Each sheet puts the portrait beside matching computer and phone views, before and after. See them [speaking at the counter](compare3/answer.jpg), [from both sides](compare3/dialogue.jpg) and [up to 2.46 m away](compare3/distance.jpg).

The old shader cut its minimum fill between locks from 10% outdoors to 2% indoors. The hair also received only 12% of the dialogue lamp’s light. The new shading lets more reflected light through. Highlights follow individual strands, bringing out her golden ends and separating his dark curls. In the café her [root colour](compare3/colour.csv) changed from RGB 35, 24, 21 to 70, 49, 37 on computer and reached 70, 49, 36 on phone. The portrait reads 63, 48, 40.

Skin shows between the [first hairs](compare3/roots.jpg) as they sweep up and back from a part just left of centre. The wave turns over about 2 cm above the roots and flattens under the glasses. The phone still shows a few angular bends up close.

[Walking](compare3/walking.jpg) · [Six frames](compare3/steps.jpg) · [Seated](compare3/seated.jpg) · [Sun, shade and back](compare3/outdoors.jpg) · [Pixel check](compare3/outside.csv) · [Review notes](compare3/review.md)

26 of 28 outdoor JPEGs matched byte for byte. Only the two computer sun views differed, each within an 18 × 18 pixel patch.

| Player | Triangles, unchanged | Before, s | After, s |
|---|---:|---:|---:|
| Woman · computer | 720,938 | 3.2075 | 2.124 |
| Man · computer | 595,724 | 1.151 | 1.0285 |
| Woman · phone | 83,490 | 0.592 | 0.416 |
| Man · phone | 48,923 | 0.3135 | 0.309 |

The [construction times](compare3/timing.csv) are medians of eight studio builds each. Phone means the game’s phone setting on that host. I repeated one [stalled phone session](compare3/first-timings.csv). Host load varied. Building her hair on computer took 4.9% longer in a separate [CPU test](compare3/hair-cpu.csv). [Meshes](compare3/geometry.csv) keep their triangle counts. The [download](compare3/bytes.txt) adds 3,269 bytes of compressed code and no assets.

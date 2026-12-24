# Movement 4: arms, hands, eyes, hair and cloth while they move (24 December)

For Tomas:
Their arms swing lower and closer to the body now, the hands are loose, and the elbow opens and closes a little with every step.
When they set off, the eyes look at the way first and the head follows; after a run one sees them breathe.
His shirt hangs over the belt in every pose, and the hair moves in several parts instead of as one piece.

What changed
- `hero-run.ts`: all six gaits. The forward hand is 7 to 10 cm lower at him (24, 30 and 39 cm over the hip at walk to run instead of 34, 40, 47) and about 5 cm at her; elbows nearer, shoulders lower, 17 to 20 degrees of elbow in a swing, the wrist follows the elbow by 42 ms.
- `hero-move.ts`: looser hands while running; on setting off no glance aside and a quicker head; glances of 12 to 16 degrees for 0.2 to 0.3 s; `gasp` says how hard they breathe.
- `hero.ts`: mouth a little open after a run; the hem is lifted less by a step; `longer` lets the front of his packed shirt hang 4.5 cm lower (hem 2.6 cm under the belt), buttons and strip with it.
- `hero-hair.ts`: every group of strands has its own delay.

Checked
- `gait.ts both` for the angles; `studio.mjs` with `check` for all eleven movements of both: soles at most 0.8 cm in the ground, sliding at most 0.7 cm (his curves 1.2 to 1.8 with the new legs of Movement 3).
- Pictures of him from the front and both sides while walking, running, stopping: no belt and no trousers through the shirt. The phone's version too.

Not done
- Not seen on a real phone. In a tight curve his planted foot still slides up to 1.8 cm (path and feet belong to Movement 3).

## A second chat had worked on the same job; what it added (21:13)

- `hero-hair.ts`, `PARTS`: what a strand does against her back dies away soon, what it does together with her doesn't. After a stop her hair rests
  after 0.45 s (before: 1.3 s), a quick turn throws it 5 to 8 cm out (before: 20). Five parts behind, each with its own pace, air and hold.
- `hero-wear.ts`, `posed` (new in `personMaterial`: shader lines for a point once the bones have moved it): his shirt hangs over his thighs, and one that comes up
  lifts the hem instead of cutting through it.
- `hero.ts`: the hem is 70 to 85 ms late at every pace (it was up to 170); his sunglasses swing 6 degrees while he runs, 3 while he walks;
  the belt lies closer at the sides; the dark spot on his collar while he ran is gone (his shirt and skin lie a little deeper under it).
- The arms, hands and eyes are those of the first chat, on top of the new legs.

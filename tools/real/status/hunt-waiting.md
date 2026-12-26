no new light

# Waiting in Puerto Colibrí and Maple Harbor

Round two, from `799e83f93`. I used the 70 minutes in the handover. I count the starts of gestures that the two players choose for themselves, including the poses on placement. A brief glance at a watch needn't last eight seconds. Requests from lessons, games and conversations have their own timing.

## Findings under test

- **Hands behind the back.** In the rear phone views of both players the outer hand shows its knuckles. On the rig at rest the left and right palm normals along the body's forward axis were −0.997 and **+0.993**. Her outer hand could bend 51° from the line of the forearm. The two targets in `src/game/real/hero-move.ts` point opposite ways. The players use that file's own finger bones and shapes. The grips in `hands.ts` are for other people.
- **Hand on hip.** The choice of arm follows the sign of the weight shift every frame, even when the hand is already planted.
- **Timing.** Placement uses a separate selection from the later gestures and doesn't record it in the history. The counter can then have only one candidate, even if it was the last gesture. The first wait can be as short as three seconds.

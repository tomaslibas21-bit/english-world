# At the boat's tiller

Both towns. Your branch `hunt/boat`, your report `tools/real/status/hunt-boat.md`.

The owner on the open sea (`pics/boat-tiller.jpg`): "does the guy's hand look kind of backwards when he's driving the boat?" It does: he sits upright in the middle, looks straight ahead, and his arm reaches back behind him to the outboard's handle, elbow and wrist turned in a way that would hurt.

Whoever steers such a boat sits on the stern bench beside the motor, turned to it by a third to a half, the hand from above round the grip, palm down, elbow bent and near the body, the other hand on the gunwale or on the knee, feet apart; the head looks where the boat goes. In a turn the arm goes with the handle, the trunk leans against it; over a wave the hips give way first and the head stays quiet. He and she sit a little differently.

Look at `src/game/real/sea/crew.ts` (the pose), `boats.ts` (motor, handle, bench), `run.ts` (the open sea), `shore.ts` (the bay), `hero-swim*.ts` (their bodies there), `hands.ts` (how fingers close round a grip). The game's own place of the boat and its camera stay.
Write the pose so that it is solved, not guessed: grip and seat are given, the joints keep what a shoulder, an elbow and a wrist can do (`hero-move.ts` has limits for them).

**Done** when four pictures round them (from behind, both sides, before) at rest, in a hard left and a hard right turn, and over a wave look as in a photograph of a fisherman, for him and for her, in the bay and on the open sea; no part of them in the bench, the motor or the hull; first line of the report: `no new light`.

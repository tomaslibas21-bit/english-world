no new light

# Maple Harbor table games

Base: fetched mh/live at 818e6b94. I used the requested 50-minute window, the worktree at /workspace/look and the branch hunt/live-table-games. I take a run to mean reaching the result or the normal return to walking for a mode with no score. The supplied mode drivers supplement testing of the live buttons. The café conversation prerequisite is seeded in local test progress. Game UI is in the learner's language, in-world labels in English.

## First repair

The live barista menu has blueberry_muffin (required by Jessie) and cinnamon_roll. Both were missing from the pastry board, so picking one could call clone on an absent position. Added both and matched the live drink and milk IDs, including Aaron's hot_chocolate, which has no milk step. Only loose items change.

Live play and build checks in progress.

## Pool hall

Both movable cabinets now use CABINET_ANGLE (-15 degrees) for the controls, hands and camera, matching the approach and footprint. Fixed low-detail room geometry stays baked.

Tina has no entry in cast/people.ts at this base, so Talkers.get("tina") cannot supply a player. Previously the scene still hid the stand-in and SHOT_VIEW.ready could wait forever for that player's backswing. Use the existing Nora rig during play, let the room handle Tina outside it, and let the shot proceed if no rig loads. No changes to the cast or rules.

no new light

# Maple Harbor indoor review · rooms-en-3

I started from `edb71bce7` on realistic-sample. I took the 50 minutes in the assignment as the limit and the room IDs as the boundary. The English overlay lives in `src/editions/en/game/real/`. The sample server reads `REAL_EDITION=en`. I used the English hook for measurements. No separate tomas.md in the hunt folder.

## First checks before editing

- A learner asking Chuck about the restroom hears “Right down the hall, on the left.” (`src/content/situations/s62-visitor-center.ts`, line 1686). In `rooms/visitor.ts` the back wall has no door. The arrow at wall x = 4 points into the headland print, buoy rail and fern. I take this to call for a visible closed door on the left of the information desk. The room has no gameplay transition there.
- The greeting is at y = 3.39 across the same sight lines as the three pendants at z = −3.3 and their drops. Check the center aisle and Chuck’s counter separately.
- The museum calls the common `rooms/halls.ts` donation box with an English thank-you label. That only changes the label. The nine notes cycle through four plain tints, beginning with pink, with no printed faces.
- In `rooms/museum.ts` the eight roof lights have 55 cm deep wells but only 24 mm of pale trim. The glowing surfaces have `noCast`, so direct sunlight passes straight through them. Check the ship, permanent collection and ceiling from player height before adjusting them.

## Method

The first pass uses `room.mjs` with guests and the woman learner, 844 × 390 on phone and 1280 × 720 on computer. Fixed eyes at 1.65 m, the follow camera and the talking camera where available. The library has no conversation NPC in `plans.json`, so its counter view is at the circulation desk. The first phone loads reported lit true, 100,725 room triangles in the museum and 100,162 in the visitor center. The museum support check found no disconnected pieces at its 3 cm tolerance.

no new light

# Maple Harbor waterfront · eyes-en-6

I took the 50 minutes in the order as the limit for round two. Outdoors only, z below −58, including the restaurant as seen from the street and sea. The interior, rides and word gates have their own hunts. No tomas.md in this checkout. I used the English overlay in src/editions/en/game/real, REAL_EDITION=en on the sample server, EDITION=en for measurements. Base edb71bce7 matches origin/realistic-sample. The first round's hunt-walk.md flags the boat exit at (−19.4, −75). Keep that route clear.

## First checks before changes

- The Pier has 21 rim posts and 15 inner piles. The deck is only 44.5 cm above still water. A 17 cm beam below the edge leaves 23.9 cm in view and the braces run down to −0.90. The doorway, guests and walking surface set the deck level at y = 0.32 m.
- The eastern lookout (96.6, −67.88) uses the same chair as the parasols, on a platform at 1.65 m. Five treads are on the seaward face. The signed guard seat at (47, −68.9) is a different model.
- The old sea-grape entries in plants.ts become nine rhododendrons in maple/s5-land.ts, on both tiers. Eight have woody centres. The other nine clumps are already grass. The lighthouse has 76 stones with smooth normals across their shoulders.
- The sixteen orange balls in town/shore.ts follow a sine wave unrelated to seaY. Over 60 s at 20 Hz the centres range from 20.2 cm below to 24.9 cm above the local surface. In 13 of 19,200 samples the centre clears the water by more than the entire 24 cm radius. This tests the wave function, not the interpolated water mesh.
- English maple/paths.ts --check matched all 1,056,698 triangles. Counts in the kits before culling, phone / computer, omitting gone and phone-ineligible pieces, were 135,690 / 179,830 for buildBeach (including 50,736 / 66,134 for elMuelle), 40,522 / 43,126 for lighthouse including 29,664 / 29,664 for rocks.
- I added tools/real/maple/waterfront.ts to measure both kits, check for invalid geometry and walk the English map at 5 cm intervals. Minimum clear radii on the central approaches were 51 cm at The Pier, lemonade cart and east lookout and 50 cm at the other guard seat. Maximum steps were 15, 13, 0 and 0 cm respectively. The project type check exited 0. The water view from (−21, 1.52, −97) confirms that the thin beam reads as a single low rail, with barely a dark stub below each post.

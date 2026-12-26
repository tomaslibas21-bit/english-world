no new light

# Maple Harbor · rooms-en-4 · round two

I used the requested 50 minutes, starting from the fetched realistic-sample tip edb71bce7. The sample config reads REAL_EDITION=en. The notes in maple describe the earlier conversion, so I took the hunt's handover and branch rules for this round. No tomas.md in this checkout. Only the English rooms are in scope.

## First walk

Marks judge the room as seen from the learner's position, including the view during a conversation. I used room.mjs with guests, the woman learner, the game's follow and talk cameras, and close views from 1.65 m. Phone 640 × 360, computer 896 × 504. Views are local, as requested.

- Salon 6.0/10. The window shows through both customers on phone. The computer reflects the learner, but can lose the customers too. The manicure table and front window are convincing.
- Threads 6.3/10. Identical flat slabs at the entrance. One collar half goes black, including on the shirt under Chloe's hand. Good silhouettes on the hanging clothes.

## Evidence before edits

- Salon, left station. Camera (−2.27, 1.65, −2.16) looking at (−3, 1.64, −5), learner (−3, −3.04) facing the wall. The phone shows the window and counter even where the learner stands. The computer shows her yellow sweater. Repeat at the second station with camera (1.77, 1.65, −2.22) and learner (1, −3). The phone path in rooms/mirrors.ts uses only the room cube. The computer switches guests to a distant mesh whose fragment coverage can be zero when the detailed one is in use.
- Threads. From (1.5, 1.65, 4.52) towards (1.43, .88, 3.43), the red and green piles have completely plain tops. The folded helper restarts its seed once per layer. From (.05, 1.65, 4.32), the four folded shirts have identical half collars. check_room.ts also finds reversed tartan at (.03, .90, 3.17).
- All five English rooms pass check_ways.ts. The 3 cm support pass of check_room.ts finds zero disconnected pieces in each. I treat the reverse-face counts as leads to inspect, since they include hidden backs.

| Room | Initial room triangles on phone | Initial room triangles on computer |
| --- | ---: | ---: |
| salon | 124042 | 217088 |
| threads | 137673 | 187585 |
| pharmacy | 124225 | 163869 |
| post-office | 89788 | 130468 |
| bank | 112842 | 173072 |

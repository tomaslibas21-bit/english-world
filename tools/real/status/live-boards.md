no new light

I used mh/live at 818e6b94 and the user's fifty-minute timetable. I count the twelve fixed placements in AD_SPOTS. The towed banner belongs to live-plane and the radio has no board.

The oak notice stands at (36.25, −22.55), 5.30 m north of the old point, facing west. The prompt, deck load and automatic step to (34.65, −22.55) follow it only in the cinematic look. The game still paints the sheet. I checked the walking map, overhead view and original approach. In the first phone playthrough E showed the matching translation and Escape returned to the square. I shifted the site north again after a passer-by walked across the first spot.

Eight street frames and four room frames take the game's own pictures and fall back to local town prints. These are loose additions using the outdoor field or the room's existing light. Stopping at a read prompt brings the face into view. This helps on narrow screens, where the normal view at the billboard only showed part of the ad. No original ad moves.

The shelter ties into the uprights behind its glass. The station coach is longer than the old bus. I kept its print at the game position on a rear partition inside the coach. The museum's screen pier also extends well beyond the old wall. The close camera aims through these obstructions. All ad offsets including the actual paper are within 0.4 m.

The realistic tests passed (44 in 12 files). TypeScript was clean again after the public scene handoff. A local check built both tiers with real AdBoard and BoardAtlas instances. It checked the four face UVs, change to a larger atlas and back, visibility, repainting, size, distance and disposal. All thirteen faces fit in the close camera at 428×926, 320×760, 1280×720 and 17:9, and motion released it. The nine street objects together add 2,868 triangles on phones and 3,252 on computers. The new module is about 6.3 KB gzipped before minification. No new asset files.

The phone game at (34.65, −22.55, 1.57) reports noticeboard and Skaityti. Its settled eye is (33.134, 1.782, −22.55). The former (33.5, −17.2) approach is beyond prompt range. At (117, −2.4, −2.4) the game selected main-street-billboard, displayed the ad and switched to the high-resolution print. At (29.2, 45.8, 0) the library print is visible from the side but still beyond reach. Its reading point is (27, 46.45, 0).

At 428×926 I read the daily phrase in full, pressed E, got its matching translation and closed with Escape. An independent street encounter could temporarily cover it, but E still worked. I saw the original cart without a false prompt, the café ad and the shelter ad. A branch crossed the billboard headline. The close camera now uses the town's foliage cutout. The museum fallback was clear when reading, but the baked screen moulding showed through while walking. The case now uses a depth bias for that last 23 cm without moving the paper or editing the room.

The station platform looks onto the side of the longer coach. Its read view is from inside the bus. The fallback City buses print was there but dark. I added a small strip light to the frame. The two glowing door boxes and Town Hall had readable words. I extended the leaf cutout to keep flowers and luggage out of the lower corners.

The production build passed before these last two corrections. I am repeating the checks. The full desktop game timed out on startup while sharing software rendering, so I am also using 1280×720 and 428×926 room views on the phone tier. The additional ad tests had three timeouts and I interrupted the long print-test worker so the required checks could run.

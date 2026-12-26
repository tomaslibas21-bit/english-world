no new light

I used mh/live at 818e6b94 and the user's fifty-minute limit. I counted the twelve fixed placements in AD_SPOTS. The towed banner is live-plane's and the radio has no board.

The daily notice stands at (36.25, −22.55), 5.30 m north of the cart, facing west. Its cinematic prompt and step to (34.65, −22.55) follow it. The game still paints the sheet. Eight outdoor cases and four indoor ones use the live ad textures and face UVs, including the sharper reading atlas. Each empty case has its own town notice. All ad faces are within 0.4 m of their game positions. Frames are loose and use existing light.

On the phone (428×926) I saw the daily phrase, opened its matching translation with E, closed with Escape and checked that the old cart had no read prompt. I saw ads at all eight street locations. The library is still beyond reach at (29.2, 45.8). Its reading point is (27, 46.45). A street encounter can cover part of the view temporarily. E still works.

I inspected the four rooms with ads absent, at 1280×720 and 428×926 on the phone tier. The full desktop game timed out starting under software rendering. The longer station coach hides its rear panel from the platform, so the reading view looks from inside the coach. The cinema case uses a depth bias against the screen moulding. I verified the corrected view at both sizes. I adjusted the coach lamp, the cutout for leaves and luggage, and the clipping of furniture below the hotel notice after inspecting the first pictures. Those last details have no second screenshot.

A local check with AdBoard and BoardAtlas verified texture swaps, repainting, fallback, size, distance and disposal on both tiers. All thirteen pages fit at four aspect ratios and the lens releases on movement. All street additions together cost 2,868 triangles on phones and 3,252 on computers. Each room adds 190 or 238. The new source module gzips to about 7 KB. No new asset files.

TypeScript, all 44 realistic tests and the world-styles production build passed. The build preceded the last indoor clipping adjustment, which passed TypeScript and the geometry and framing check. Three additional ad checks timed out while the browsers were busy. All seven placement and sightline tests passed when rerun alone. The additional ad and noticeboard checks finished with 129 distinct passes. The one unresolved test was the exhaustive portrait interlinear text check in ads-board-print.test.ts. It ran for 34.7 s against a 30 s timeout in isolation. No assertion failure was reported.

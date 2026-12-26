no new light

# Puerto Colibrí • es-boards

## Missing sheets

On realistic-sample 44a57e0fd, Game.startAds loads TownAds and the daily posting paints town.noticeboard. Game still offers Read. drawTown skips rendering that scene when cinematic.draw succeeds. Neither real/cinematic.ts nor real/rooms/inside.ts receives those canvases. This affects the 11 street ads, two indoor ads and the daily phrase. I count the fixed sheets with approaches in the Spanish AD_SPOTS, excluding the moving truck and radio.

I fetched hunt/live-boards (0fc507f8d). Its base has a different Game, notice API, layout and ad kinds. I am taking the shared renderer and hooks across selectively, including the room hook in real/rooms/inside.ts. The Spanish game retains its own read point, prompts and boards. Offsets below refer to the look alone.

## Rendering the live sheets

Game.ts now supplies the original notice texture, AD_SPOTS and a lazy lookup for the ads, which load after play starts. Cinematic.ts and rooms/inside.ts give the boards the same lifetime as their street or room. real/town/boards.ts borrows the active atlas with the four print UVs (excluding frame swatches), so the larger reading atlas and late repaints follow the game. A Spanish sheet stays hidden until assigned. The shared renderer keeps the two towns' fittings separate. No game mesh, contents, fixed scenery or light file changed.

In a local buildTown measurement, the restaurant cable reaches 0.64 m above the middle of a 1.48 m tall face and the market sill projects 0.11 m into the upper part of its poster. I lowered the prints 13 and 33 cm respectively. The cantina cooler reaches nearly 40 cm out from the intended paint. Still checking that wall, all mountings, lighting and both screen shapes in play.

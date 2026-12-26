no new light

# Puerto Colibrí • es-boards

## Missing sheets

On realistic-sample 44a57e0fd, Game.startAds loads TownAds and the daily posting paints town.noticeboard. Game still offers Read. drawTown skips rendering that scene when cinematic.draw succeeds. Neither real/cinematic.ts nor real/rooms/inside.ts receives those canvases. This affects the 11 street ads, two indoor ads and the daily phrase. I count the fixed sheets with approaches in the Spanish AD_SPOTS, excluding the moving truck and radio.

I fetched hunt/live-boards (0fc507f8d). Its base has a different Game, notice API, layout and ad kinds. I am taking the shared renderer and hooks across selectively, including the room hook in real/rooms/inside.ts. The Spanish game retains its own read point, prompts and boards. Offsets below refer to the look alone.

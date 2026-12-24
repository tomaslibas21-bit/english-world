# What lies over the picture

The interface in the "Cinematic" style. One attribute (`<html data-look="film">`) and one style sheet, both loaded with the style and taken off with it: `src/game/real/ui/look.ts` and
`look.css`. No part of `src/ui/` is changed, no word, order, key or touch either. `?ui=old` in the address shows the same game with the old clothes, to compare.

- Colours: the drawn game paints with names (`--ink`, `--panel-solid`, `--accent` …); the look gives the names new values: dark blue-green paper, cream words, sea green for what one can do,
  sunset orange for who speaks and for a listening microphone.
- Letters: Atkinson Hyperlegible Next (made for people who see badly; all Spanish and Lithuanian letters); its noughts are crossed out, so the digits are Figtree's.
- Talks on a wide window: the words stand low across the picture on a veil: left what is said, right the answers. The panel is the whole window for the game's own measuring; `lowTalk()` tells the camera
  how much of the picture is free. Long lines stay whole where they have room (`whole()`).
- Pictures of every screen, new or old: `GAME_PORT=… node tools/real/ui.mjs OUT 1280x720,430x932 [screens] [--old]`; for Lithuanian help start the game server with `VITE_LEARNER=lt`.

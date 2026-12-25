# Reading the code for what will break

(The first round of this part was done on 25 December: `status/hunt-code.md`, if it is there. Take what it left open, then the files changed since.)

Files: the core of the look: `cinematic.ts`, `stage.ts`, `play.ts`, `early.ts`, `turns.ts`, `thrift.ts`, `phone.ts`, `light.ts`, `view.ts`, `rooms/` (loading, swapping, leaving), `games/`, `surf/`, `ui/`, and the hook in `src/game/Game.ts`.

1. Coming and going: what stays behind when the look, a room, a game, a talk is left. What is made anew sixty times a second.
2. Order: left while loading, two doors in quick succession, files that never come, come broken, come late. Promises nobody waits for. `node tools/real/idle_makers.mjs` finds makers that are called and never run.
3. Time: ten minutes in the background, a locked phone, 30 to 240 pictures a second, `dt` of 0; numbers that become NaN.
4. Hands: keys held while the window loses the focus, several fingers, `pointercancel`, a phone turned round, a window dragged to another screen.
5. The graphics card lost and given back; no WebGL 2; small limits.
6. Browsers: what Safari 16.4 doesn't have; private windows; sound only after a touch.

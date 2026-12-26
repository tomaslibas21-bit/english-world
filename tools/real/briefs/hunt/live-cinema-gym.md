# Order: the film at the museum and the training at the gym

Read `live-README.md` first. Branch `hunt/live-cinema-gym`.

**Now**: both small games have their scenes in the look (`src/game/real/games/cinema.ts`, `gym.ts`, `gym-takes.ts`, `exercises.ts`), and the rooms are ready for them: the museum has its box office, a screen with the film's title ("Lunch on the Fly") and three red seats; the gym has its mat. But the scenes were written for an older
state of the game, and since they came to the live game nobody has played them from beginning to end. In the live game the film is another one (`src/game/cinema/film.ts`: a gull steals the lighthouse keeper's sandwich), with calls the learner answers on the picture (`calls.ts`, `program.ts`), and the training has its own order (`src/game/gym/round.ts`, `mode.ts`, `poses.ts`).

**Wanted**
1. **The film**, from the button at the seats (3.25, -3) to the end, as man and woman, on a computer's and a phone's shape: does the hall go dark and the curtain open; is the whole film on the screen, nothing cut off, sharp; do the light and the colours of the hall follow what the film shows; do the calls lie on the picture where they belong and can they be pressed in time; is the
   learner's chair free (two guests sit on the others: they must not sit on it); does one stand at (4.23, -3) in the museum afterwards.
2. **The training**, from Jordan's button to the end, twice: does everybody stand on the mat, does he show what he calls, does the camera see both, does nothing stand between, do hands and feet keep to the floor, does the end bring the walk back softly? The log once said "game gym Error: game took too long" when rooms were changed quickly: find out when that happens and what the learner sees then.
3. Repair what is wrong, the worst first. Rules, times, words and buttons stay the live game's.

**Your files**: `src/game/real/games/cinema.ts`, `cinema.css`, `gym.ts`, `gym-takes.ts`, `exercises.ts`. The rooms (`rooms/museum.ts`, `rooms/gimnasio.ts`) only if something stands in the way, and then only things without a baked light.

**How to look**: `node tools/real/cinema.mjs`, `node tools/real/games.mjs` (their first lines say how; the games alone, quickly); in the game `["in","museum",60]`, `["js","window.__ew.game.modes.start('cinema')",15]`; `["in","gym",60]`, `["js","window.__ew.game.modes.start('gym')",15]`, then the buttons.

**Done when**: the film once and the training twice are on pictures (one every five seconds) without a fault on both shapes, and nothing red is in the log. First line of the report: `no new light`.

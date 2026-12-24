# What lies over the picture

The interface in the "Cinematic" style: `src/game/real/ui/`. One attribute (`<html data-look="film">`) and one style sheet, both loaded with the style and taken off with it. No part of `src/ui/` is changed, no word, order, key or touch either.
`?ui=old` in the address shows the same game in the old clothes, to compare.

- `look.ts` puts it on and takes it off; `look.css` is all of the looks. The drawn game paints with names (`--ink`, `--panel-solid`, `--accent` …): the look gives the names new values, so new parts of the game get it by themselves.
  Dark blue-green paper, cream words, sea green for what one can do, sunset orange for who speaks and for a listening microphone.
- Letters: Atkinson Hyperlegible Next, made for people who see badly (all Spanish and Lithuanian letters). It crosses its noughts out, which a learner could take for another letter: the digits are Figtree's.
- **Talking, wide window**: the words stand low across the picture on a veil, left what is said (30 px, it was 26), right the answers, at the top the task and the small buttons. For the game's own measuring the panel is the whole window; `lowTalk()` tells the camera how
  much of the picture is free. The game folds long lines by the room of its old narrow panel; `whole()` shows them whole where they have room. **Phone upright**: the picture is a little larger (it was a quarter; 27 of 100, and it shows through behind the small buttons). **Phone sideways**: the picture has the left fifth and shows through.
- **Walking**: the task's card says its say for nine seconds, then folds into one line by itself (once for each task; who opens it again keeps it open), and grows paler after seven more. Buttons are quiet round glass.
  The prompt ("Kalbėtis: Mariana") stays low in the middle, always at the same place: it was tried in thought beside the person, but words that move with the picture are hard to read.
- **Map** (`map.ts`): drawn from the plan the town is built by (`town/plan.ts`, `plants.ts`), over the game's own picture of the ground; a new house in `LOTS` is on it at once.
- **Tasks, picker, end of a talk**: small pictures of the real places (`public/real/places`). After changes in rooms or town: `REAL_PORT=… node tools/real/places.mjs [place,place]`.
- **Things made of paper and wood** (passport, notices, lotería, barista, arcade, karaoke, books, photo album) keep their own colours: at the end of `look.css` they get the old names back. If a game gets a new look of its own, take it off that list.
- Pictures of every screen, new or old: `GAME_PORT=… node tools/real/ui.mjs OUT 1280x720,430x932 [screens] [--old]`; Lithuanian help: start the game's server with `VITE_EDITION=es VITE_LEARNER=lt`.
- Contrast: measured in the game for the pages, the notebook and what lies over the town (nothing under 4.5). For talks only worked out, not measured: with pure white behind the veil the Spanish has about 11 to 1, the help under it about 8 to 1.
- Seen with the state set by hand, not with a real microphone: listening (orange, breathing). Seen for real: the box after a wrong answer, the radio. Not seen: a real phone with its keyboard open (only the style for it is there), notices, gym, taxi, and texts on the phone.

**The interface steps back** (review 20 C, 24 Dec 22:50; computers with a mouse, window from 901 × 521 on; `look.ts` `stirs`, `rest`, `hint`, `names`, end of `look.css`)
- Round buttons fade out 2 s after the last movement of the mouse or key that is not for walking (400 ms), come back in 150 ms at a movement, a key, the keyboard's focus, or when a number behind one changes; the number stays as a dot. Turning the view by dragging doesn't wake them. While the mouse rests on a button they stay.
- Map 128 points at a height of 720 (170 from 950 on); the task's pill 45 % black with a shade behind its words.
- Hint: lower left, 320 wide, its words for 6 s or as long as one needs to read them, then only its title; with the mouse on it or Tab in it, all of it. (290 × 64 was asked for: its two sentences and two buttons don't fit in there with letters people over 40 can read, so it is larger while it is open and much smaller afterwards.)
- Over people only the name of the one in front (within 9 m, by the middle of the picture), and whoever has to do with the task.
- Phones: buttons a fifth paler while the thumb is on the stick. Looked at on a phone held upright (430 × 932: nothing overlaps; the hint stays below the cards at the top and doesn't fold there); not on one held sideways, where a hint still stands low in the middle.
- Pictures: `ui.mjs OUT 1280x720 awake,calm,hint,small,open`.

# Everything round the picture: title, loading, menus, map, phone, settings

Both games, with the realistic look. Files: `src/ui/`, `src/game/real/ui/`, `src/game/real/early.ts`. Notes: `status/screens.md`, `start.md`, `first-minutes.md`, `calm.md`.

Sizes: 360x740, 390x844, 430x932, 844x390, 768x1024, 1024x768, 1280x720, 1440x900, 1920x1080, 2560x1080; the words in Lithuanian, English and Spanish.

1. `node tools/real/ui.mjs OUT SIZES` goes through all screens. Pictures as sheets, then by numbers on every screen: text cut off or lying over text, a button outside the picture, under another or smaller than 44 px, two scroll bars, text under 15 px on a phone,
   contrast below 4.5 to 1 against what is really behind it (the town is bright). With 200 % letters, too.
2. **By keyboard alone** and with a screen reader's eyes: can everything be reached, does one see where one is, does Escape close what lies on top and only that, does Space in a sheet not make the learner jump?
3. **The start**: title, first visit and later visits, a slow network (1 Mbit/s, 400 ms), none at all, one that breaks off in the middle: what stands on the screen, for how long, what can one press? The bar never goes back, never stands still without a word, "try again" really tries again.
4. **The map and the way**: every place on it leads there; the arrow and the line on the ground go where one can walk; what is said there is true for this look (names, colours).
5. **The phone** (the thing in the game): every app opened, closed, left in the middle, with a call coming in.
6. **Settings**: each one switched there and back while things go on; the look switched off and on again in a room, in a car, in a talk; what is remembered after a reload; "less movement" switched on in the system.

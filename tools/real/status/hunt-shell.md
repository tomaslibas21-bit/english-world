no new light

# Shell, round two

Based on origin/realistic-sample edb71bce7. I used the requested 50 minutes in place of the general 90. No tomas.md here. I took the language combinations to mean Puerto Colibrí with English and Lithuanian help and Maple Harbor with Lithuanian help, including the Spanish and English lesson text.

## Repaired

- **Buttons worked through the waiting picture.** On a return visit the HUD is already mounted before the town is ready. Its opacity was zero, but its children opt back into pointer events and remained in the tab order. In Chromium at 360×740, Tab and a hit at (18,18) both reached a hidden HUD button. In src/game/real/veil.ts I hid the waiting controls from focus and hit testing and made the flight button ignore taps until Skip works. The same probe now gets neither hit during the wait and both after lift. tools/real/check_shell.mjs repeats the HUD test with a fixture on the real title page.

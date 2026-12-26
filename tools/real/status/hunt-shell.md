no new light

# Shell, round two

Based on origin/realistic-sample edb71bce7. I used the requested 50 minutes in place of the general 90. No tomas.md here. I took the language combinations to mean Puerto Colibrí with English and Lithuanian help and Maple Harbor with Lithuanian help, including the Spanish and English lesson text.

## Repaired

- **Buttons worked through the waiting picture.** On a return visit the HUD is already mounted before the town is ready. Its opacity was zero, but its children opt back into pointer events and remained in the tab order. In Chromium at 360×740, Tab and a hit at (18,18) both reached a hidden HUD button. In src/game/real/veil.ts I hid the waiting controls from focus and hit testing and made the flight button ignore taps until Skip works. The same probe now gets neither hit during the wait and both after lift. tools/real/check_shell.mjs repeats the HUD test with a fixture on the real title page.

- **Long silent stops on the line.** The title's CSS runs to 9% in nine seconds and hides the logo. The next line can sit at 12% until the whole town is made, with no loading status in the veil DOM. title.css now displays the loading screen's localized accessible name, and veil.ts shows the existing localized Loading… in a status region. No guessed download percentage. check_shell.mjs sees a visible nonempty status at that stop and none after lift. Both changes type-checked cleanly.

- **Tab worked the toolbar behind a sheet.** In a Maple Harbor desktop Chromium fixture with the actual HUD and Panels, opening Settings, Situations and Tasks left focus behind them. Shift+Tab reached the notebook, minimap and map respectively. On the phone sheet Shift+Tab from Close reached Light mode. In src/ui/Panels.tsx these four cinematic sheets now reuse the map's focus handling. They announce a named modal dialog, take focus, make the background inert, keep Tab inside and restore the opener or folded menu. I repeated with Shift+Tab, Tab and Escape. Focus cycled through the last control and Close, then returned to the corresponding tool. Map, Help and Notebook still took focus. Type check passed. The map keeps this behavior in all styles as before.

- **A message lost the keyboard and Escape closed two levels.** Opening maria-coffee removed its focused contact, leaving focus on the document. Escape then dismissed the whole phone. Reply choices also disappear after sending. Panels.tsx and TextThread.tsx now put focus on Back when opening, the sent bubble after answering, and the original contact on Back. Escape uses Back while inside the thread. Tested in Maple Harbor at 360×740 with dan-dinner, Enter, Tab, Space for a translation, a reply, Escape, reopen, Back, Escape. The same sent bubble was present, focus followed each step and finished on Menu. Type check passed.

no new light

# Puerto Colibrí in Lithuanian · lt-read

Round 2, starting at realistic-sample 44a57e0fd with texts-puerto-colibri 9bf97da26 merged first.
I took the new brief's polite address to supersede the November note about *tu* for this learner interface.
Quoted speech, Spanish names and town signs stay in character. No edits to conversation tables.
I am checking the real Vite game with es / lt / cinematic in Chromium at 360×740 touch and 1280×720 desktop.

## First checks

- The fresh form asks “Kaip į Tave kreiptis?” and says “Tavo vardas”. Both sizes render the Spanish greeting and Lithuanian reply, with the short “Neutro” on the phone.
- The style picker in src/ui/Panels.tsx prints “Cinematic” verbatim. src/game/real/ui/steps.ts translates only the heading through L() and selects the rest by hand.
- Baseline after merge: EDITION=es LEARNER=lt npx tsx tools/es-learner/check.ts fails with ERR_MODULE_NOT_FOUND. There is no check.ts in tools/es-learner on this revision. tests/es-lt/learner.test.ts checks LEARNER_MISSING and runs the simulations.

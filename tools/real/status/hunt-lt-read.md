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

## What Maple Harbor alone offers here (comparison only)

- A course problem report inside a conversation. src/edition.ts has a reports URL, src/editions/es/edition.ts has null. Puerto needs its own course-authorized endpoint and token support before enabling the strip.
- Six rotating examples on the title screen (src/ui/Title.tsx). Puerto has just Ximena’s party. It would take five more Spanish first exchanges with Lithuanian meanings, art for the ordinary look and a rotation enabled for this edition.
- A talking self-checkout and a request for help with an unexpected item (src/content/situations/s32-supermarket.ts). Puerto’s s32-mercado teaches buying produce by weight or piece. A checkout would take a separate Spanish situation, machine voice and shop interaction.

The different x-numbers do not imply missing lessons. Pool hall, photo walk and asking the way have counterparts in x11-billar, x12-album and x13-por-donde. UI in src/ui is shared, including the answer examples, listening controls and cards. Changing a Lithuanian original here would also change Maple Harbor.

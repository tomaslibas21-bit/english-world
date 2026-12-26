no new light

# Sound · Puerto Colibrí and Maple Harbor · 26 December

I took the assigned 50 minutes over the longer round sheet, starting at edb71bce7. The earlier sound brief describes the design. This handover follows the hunt rules (no media). I used both REAL_EDITION and VITE_EDITION for the sample servers. The master control is Volume, Sounds controls the world and effects relative to speech.

## Repairs

- **Sounds left behind.** A learner going from room to room lost phone channels to silent fans, voices, fridges and the pool radio. A single call with zero level never got the later updates needed to stop the loop. In a Chromium run through all 26 plans, every exit still had room sources four seconds later. The grotto kept eleven loops including the trio and sea. In src/game/real/sound/, desk.ts and rooms.ts now fade and stop the departing room's channels, ears.ts stops town sounds on entry to the grotto, and town.ts retires the previous wheel sound when a bicycle and scooter swap the same slot. A return can start fresh.
  - After the change, tools/real/check_sound.mjs passed all 26 exits and the grotto in each edition (Chromium mobile, offline audio clock and short stand-in buffers). Peak channels sampled back in town were 13 ES and 14 EN. The check uses PLANS because the sound table omits the library.

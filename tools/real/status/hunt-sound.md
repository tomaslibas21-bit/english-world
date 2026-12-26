no new light

# Sound · Puerto Colibrí and Maple Harbor · 26 December

I took the assigned 50 minutes over the longer round sheet, starting at edb71bce7. The earlier sound brief describes the design. This handover follows the hunt rules (no media). I used both REAL_EDITION and VITE_EDITION for the sample servers. The master control is Volume, Sounds controls the world and effects relative to speech.

## Repairs

- **A lesson kept playing behind a hidden tab.** The HTML recording went from 0.333 to 0.833 s while hidden for half a second. Neither output was muted and three sources were still running without another frame. Volume zero left both outputs at gain 1, the microphone left effects at 1, and speech didn't lower those effects. The look now catches visibility and page changes in sound/index.ts and stops its sources. In src/game/audio.ts the cinematic mix cuts both buses on mute, in the background or under the microphone, lowers effects by 12 dB for speech (including when already in a conversation), and applies Volume to active recordings and game beds. Required HTML speech now waits for Retry at its paused position. The shared code is needed because the look does not own the media element, voice gain, game beds or output buses. The extra behaviour only runs with the cinematic mixer.
  - tools/real/check_sound_focus.mjs passed in both editions with Chromium touch and tools/real/voice/welcome-f.mp3 in place of a lesson. With the same simulated interruption, playback moved under 0.001 s and finished after retry. Also checked no output before a tap, mute and return, Sounds off with speech still playing, Volume off during speech, microphone, suspend/resume and settings after reload (Sounds 0, Volume 0.55). The hidden event is scripted, without a new game frame.

- **Sounds left behind.** A learner going from room to room lost phone channels to silent fans, voices, fridges and the pool radio. A single call with zero level never got the later updates needed to stop the loop. In a Chromium run through all 26 plans, every exit still had room sources four seconds later. The grotto kept eleven loops including the trio and sea. In src/game/real/sound/, desk.ts and rooms.ts now fade and stop the departing room's channels, ears.ts stops town sounds on entry to the grotto, and town.ts retires the previous wheel sound when a bicycle and scooter swap the same slot. A return can start fresh.
  - After the change, tools/real/check_sound.mjs passed all 26 exits and the grotto in each edition (Chromium mobile, offline audio clock and short stand-in buffers). Peak channels sampled back in town were 13 ES and 14 EN. The check uses PLANS because the sound table omits the library.

## Checks that held

- tools/real/check_sound_modes.mjs calls the audio entry/exit paths of Game.ts for 18 mode IDs (MODE_SAMPLES plus surf, library reading, karaoke and friend meetings). It leaves during decode, reopens and repeats the entry, and counts actual looping sources until ended. Both editions passed. Road had three (motor, wind, music), sea three (motor, water, wind) plus the two Spanish bed parts. Four more Spanish modes had one bed part each, two had two. No remaining loops after 1.1 s. The three course-only music files had silent local stand-ins. This checks audio ownership, not gameplay or the radio's own karaoke player.

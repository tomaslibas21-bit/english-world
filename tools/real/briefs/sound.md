# The sound of the place

You are a senior sound designer who writes for the Web Audio API. The owner of the game, Tomas, wants several chats to work side by side on 24 December
2026, each on a machine of its own, until Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, and write down what you
decided. Read `tools/real/WORKING.md` and `tools/real/README.md` first; their rules always hold.

The realistic look has sun, sea, palms, a market, cafés and people; it sounds almost empty. Half of what makes a big game feel real is heard. Everything is made by
code (no recordings from outside, nothing to download), only in the "Cinematic" style, and quiet: the game teaches Spanish by ear, so **speech always comes first**: as soon as anybody speaks
or the learner is listening or recording, everything here goes down softly (0.3 s) and comes back after it. The game's own switch for sounds rules these, too; the microphone must
never pick them up in a way that hurts speech recognition (silent while recording).

What there should be, best first: what is there already (`grep -rn "AudioContext" src/game`), then
1. **Steps** that fit the ground (paving, asphalt, sand, wood of the pier, grass, tiles indoors), the shoe (sandals, sneakers) and the pace, from the very moment a foot comes down; running, jumping,
   landing; brushing through leaves; the other people's steps close by, softer.
2. **Places** that come and go as one walks: surf with single waves breaking and running up the sand, wind in the palms, grackles and other tropical birds (own patterns, not one loop), crickets towards the park,
   the market's murmur without words, the fountain, flags, a far church bell on the hour, dogs, a moped somewhere; heard from where they are, softer behind houses.
3. **Traffic**: engines with pace, tyres on paving, doors, the bus's air brake, a horn now and then far away; the taxi from the inside while one rides.
4. **Rooms**: each its own air: murmur without words by how many guests there are, cups and cutlery, the coffee machine's steam and grinder, a fan, a till, pages, the airport's gong, billiard balls; the room's
   size heard in a short echo; the street through the door as it opens and shuts.
5. **Music from somewhere**: a guitar trio's own simple son played by the musicians on the square, a small radio in the cantina: composed here, in time with their hands if that can be done.
6. A soft swell of sound when a mission is done; the menu's sounds in the new look, dry and small.

Judge it by looking and by numbers as well as you can (render to a buffer: loudness, spectrum, does a loop click, does it repeat within two minutes?), as you can't hear it: be careful with levels: nothing over
-24 LUFS on its own, peaks under -9 dB, everything together under the voices by 12 dB or more. Little work for the processor: at most 24 voices at a time on phones, buffers made once while loading, nothing
made anew for each step.

Share each finished step (`tools/real/share.sh`), keep `tools/real/status/sound.md` up to date. Before you stop: a film of one minute through town with its sound, sent here with SendUserFile, and a short summary in
simple English for Tomas (a language teacher, not a programmer).

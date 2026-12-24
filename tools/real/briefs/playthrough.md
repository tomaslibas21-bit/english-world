# Play it through

You are a senior game tester who can also mend what he finds. The owner of the game, Tomas, wants several chats to work side by side on 24 December
2026, each on a machine of its own, until Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, and write down what you
decided. Read `tools/real/WORKING.md`, `tools/real/README.md`, `tools/real/ROOMS.md` and `tools/real/briefs/review-1.md` to `review-3.md` first; the rules always hold.

The town, the rooms, the people and the small games are being drawn anew by many chats at once. Nobody plays the whole thing. You do: in the game itself
(`VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5311`, then `/?style=cinematic`; `play.mjs` drives it), as the man and as the woman, at the computer's and the phone's size.

1. **Every situation once from its start to its end** (`src/editions/es/content/`: the list of situations and who is in them): walk to it from the last one along the guide beam, go in,
   talk (every kind of answer the talk offers: choosing, speaking left out, writing, listening again, the hint), do what is asked (fetch, pay, sit down, order), come out again. Then
   the errands, the story, the phone, the taxi, the bus, the map, the diary, the settings, saving and coming back.
2. For each, look at a row of pictures over time and at the console. What counts as wrong: anything of the old look; errors; somebody missing, twice, in the ground, in the air, inside furniture,
   turned away from whom he talks to; things that go through hands, clothes or each other; a camera inside a wall or behind a pillar; words of the panel over a face; a door that can't be
   reached; the guide beam in a wall; light that jumps; a pause over a second.
3. **Mend it at once** when it is small and in nobody else's hands just now (look at the last commits of that file); write the rest into `tools/real/status/playthrough.md`, one line each with the
   place, what is wrong, a picture's name and who has that part (JOBS.md), worst first.
4. Then all over again from the first situation with the newest state of the branch, as long as there is time: others keep changing things.
5. The game with the style off must be exactly as before: play three situations that way, too, and compare with the live branch's pictures.

Never change the game's rules, texts, words or scores. Share each mended thing (`tools/real/share.sh`). Before you stop: the list of all situations with "good", "small faults" or "broken", and
a short summary in simple English for Tomas (a language teacher, not a programmer).

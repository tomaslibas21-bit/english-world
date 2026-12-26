# Order: the nine talks only the live game has

Read `live-README.md` first. Branch `hunt/live-talks`.

**Now**: the live game has situations the look has never seen: `x01-pool-hall` (Tina), `x03-ask-the-way`, `x04-surf` (Maren at the surf school), `x05-lighthouse-keeper` (on the island), `x06-bram`, `x07-fern`, `x08-old-oak` (in Slate Cove's caves), `x09-box-office` (Ben), and a friend one meets (`src/ui/LizzieMeeting.tsx`, `src/game/life/`).
In the look the camera of a talk is its own (`src/game/real/talkcam.ts`, `talkacts.ts`), and whoever has no figure yet gets a stand-in (`town/extras.ts`, `rooms/guests.ts` `STAND`).

**Wanted**
1. Play each of them in the look from the first line to the last, on a computer's and a phone's shape (`["talk",["x04-surf"],20]` in `play_at.mjs`; the caves by their doors at (-121, -61.8) and (-131.8, -63)). For each: do the two see each other, is the face free of the words on the screen, does anything stand between, do hands and head do something fitting, is the
   place behind them the right one, does the talk end where one can walk on?
2. The stand-ins: somebody who fits by age, build and calling (Maren: a sporty woman of about 30 in a wetsuit jacket; the keeper: an old man with a beard and a cap). Choose from those who exist, in colours from `src/content/npcs.ts`; new faces or clothes are another team's.
3. Repair cameras and places; what is wrong with a figure goes into the report.
4. The endings that show something (`src/ui/CaveEnding.tsx`, a stamp in the passport, a keepsake from `src/content/keepsakes.ts`): the gift in the learner's hand is the look's (`gifts.ts`); the live game's keepsakes `slate_pebble`, `oak_leaf`, `cue_chalk`, `ticket` need a small object each.

**Your files**: `src/game/real/talkcam.ts`, `talkacts.ts`, `gifts.ts`, `town/extras.ts`, `rooms/guests.ts`.

**Done when**: a table in the report shows for every talk both shapes of screen, "good" or what is left, and no talk leaves the look without need. First line of the report: `no new light`.

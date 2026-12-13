# Course phrases for the town games

The road and the open water's phrase way draw, besides the 200 starter phrases, on short phrases from the course
texts the learner has finished, newest first (`src/game/road/coursePhrases.ts`). Every phrase is a piece of the
course's own narration: no new voice recordings.

1. `python3 tools/course-phrases/build_phrases.py --course <course checkout> --set pc-lt --out <folder>`
   (`pc-lt` Skaityk ispaniškai: its short-phrase recordings; `pc-en` Spanish Master English: whole short lines
   until its texts have phrase recordings; `mh` English Master: its short-phrase recordings). Writes one deck per
   text (`<set>/<file id>.json`, the starter decks' format), `index.json`, `cuts.jsonl` (the clips to cut),
   `review.jsonl` (each phrase before and after tidying) and `report.json` (counts, rejects with examples).
2. On the computer with Wrangler logged in: `clips.py cut <cuts.jsonl> <clips folder>` fetches each recording from
   R2, cuts its clips (24 kHz mono 48 kbps; the target language from 0.75× back to 0.9×, like the starter decks),
   and `clips.py upload <clips folder> spanish-master-en/game/audio-es` (Puerto Colibrí, both courses) or
   `fluent-steps/game/audio-v2` (Maple Harbor) adds them to R2. Uploads only add files.
3. Copy the decks into the course, not into this repository (it is public, the courses are not): its
   `public/game-phrases/<set>/` (Skaityk ispaniškai `pc-lt`, Spanish Master English `pc-en`, English Master `mh`).
   The game asks for `/game-phrases/<set>/…` on the course's site.

Tidying (owner, 14 Dec 2026): a piece cut from a longer sentence is shown as a phrase of its own: no leading
dialogue dash, no quotes around it, no punctuation at its end, a capital first letter. A question or exclamation
keeps its marks only when the piece holds the whole of it. Pieces that need their sentence (opening with a
dependent word such as «que» or "which", stopping mid-clause, a speaker's label, a stage direction) are left out,
as are phrases over 7 words or 40 characters. At most 40 phrases per text: whole sentences first.

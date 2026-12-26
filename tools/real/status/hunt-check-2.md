no new light

# Second check of hunt-old-look and hunt-glsl

## Repairs

**A cached error could still cost the learner the whole look.** The join kept the early
shapes rejection handler in stage.ts. The newer loadPicture in src/game/real/thrift.ts
tries three times but lost 7b75b0c60's fresh address. This affects the sky needed at
startup, both sheets of each town light, rooms and people. I served HTTP 200 HTML with
max-age=600 before a good WebP. Chromium made only one network request per path and
all three loads failed, even though a good file was available. Playwright routing turns
off caching so the old bad_line run would miss this. Each retry now gets its own query
before any fragment. No change to a healthy request, the wait times or the retry limit.
All three pictures decoded at 2048 pixels wide (2, 3 and 2 actual requests). On the
game dev server run CHROME=/usr/bin/chromium GAME_PORT=5311 node tools/real/picture_retry.mjs
for the two consecutive bad responses with an existing query and fragment. Passed, as
did tools/real/heavy.sh npx tsc --noEmit -p .

## Scope

I took the assigned 50 minutes over the general 90. Starting tip edb71bce7 matches
origin/realistic-sample. I compared the two first round histories from b36f432e5
through 6acd320a3 and 94f05aad4, including git log --stat, against this join. This is
a retest of their repairs, not a new merge with main or a change to the lessons.
No tomas.md in the hunt folder. I treat both the shared code and Maple Harbor's
new overlay as live. Chromium uses software graphics here.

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

**The other edition was packed with every build.** f21cfcfba kept the trial
switch but dropped the voice, sticker, sound and title filters from f686c54af and
de883e2a8, along with their checks. Both ordinary builds passed the shortened
check. The original check caught card-slide-1 in es and pool-call-left in en.
Both had all three audio directories. These are publication bytes, not a first visit.

Restored the filters in vite.config.ts with the current realFiles overlay and the
voice choice from content/voices.ts. Kept shared stickers, road skies, ball splashes
and the English worker overlay. In tools/real/page-editions.mjs removed the stale
English prefetch of the tropical birds (townSounds.ts is false, Game.ts passes it
to audio.ambience). The English market no longer calls the Spanish card table
(cinematic.ts, EDITION.id guard). Restored tools/real/check_dist.mjs and compared
both learners, field and both startup lists byte for byte with the right edition.

| Vite 8.3, bytes on disk | before, switch off | after, off | after, styles on |
| --- | ---: | ---: | ---: |
| es | 368772711 | 128597386 | 208535508 |
| en | 297053139 | 47302655 | 127873823 |

VITE_EDITION=es or en, npx vite build, with VITE_WORLD_STYLES unset or 1.
All four passed node tools/real/check_dist.mjs DIR es or en (add --styles for
the trial builds). 1526, 771, 2533 and 1789 files respectively. These numbers
are for the filter change alone, before the picture retry code was rebuilt.

**Speckles alongside a surfboard or boat.** In both surf/water.ts files 71be0a5df
cuts out the water after the foam reads but before sunlight (two implicit ripple
lookups) and flash (dFdx and dFdy of the normal in town/water.ts). A lost neighbour
makes those gradients undefined. In the shared file 74890a7e7 also cuts out the
same pixels at the end. The English overlay had only the earlier copy. The four
startup lists had the same fault. Kept one copy after the last gradient in both
sources. Only the six corresponding fragment sequences changed in the lists.
The masks depend solely on uniforms and the interpolated position. Comparing one
and two applications over 257 by 257 positions, five heights and both modes kept
486652 of 660490 in each, with zero changes.

EDITION=en node tools/real/check_glsl.mjs now checks both files. Two errors
before, zero after. Decoded all changed texts, checked the exact removal or
move, then linked all six with glslang 11.7 (zero warnings, at most 5 fragment
textures, 5 varying rows, 42 fragment uniform vectors). Each es fragment lost
1031 characters, en 95. Files gained 5 or 6 compressed bytes each. No vertex,
attribute, sampler or draw state changed. TypeScript passed.

## Scope

I took the assigned 50 minutes over the general 90. Starting tip edb71bce7 matches
origin/realistic-sample. I compared the two first round histories from b36f432e5
through 6acd320a3 and 94f05aad4, including git log --stat, against this join. This is
a retest of their repairs, not a new merge with main or a change to the lessons.
No tomas.md in the hunt folder. I treat both the shared code and Maple Harbor's
new overlay as live. Chromium uses software graphics here.

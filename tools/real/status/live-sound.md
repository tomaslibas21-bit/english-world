no new light

# live-sound

Working from the requested `mh/live` fetch (818e6b94). I used the 50-minute limit and the supplied `/workspace/look` checkout. The older `sound.md` isn't on this branch. I used the sound tools here.

## Feet

Both the learner and passersby use the same surface map. The worn centerlines use the widths in `west/cove.ts` and `maple/s2-island.ts`. I treated the inside of the ring from the gate onward as slate, the rest of the cove and island off the paths as short grass, and the hut and jetty as boards over joists. The asphalt follows the actual narrowed curb on the hotel's side of the bend.

In Chromium I checked 91 positions for the learner and for a moving passerby, including all 18 treads and every vertex of the hotel's bend. The first run exposed passersby making paving sounds on sloping sand. All checks passed after the fix. All 648 desktop footstep takes across boots, sneakers and sandals were finite, non-silent and started and ended at zero. The first offline walk from the hotel side of Harbor Road to the landing played all 124 boot steps. TypeScript was clean.

## Rooms

The station rings at `STATION_PHONE` (−5.2, 8.15). The espresso hiss comes from the wand in `rooms/airport.ts` (10.9, −12.72). Both use the existing room acoustics and existing synthesized sounds. Town Hall is unchanged. Ten simulated minutes gave seven rings (at least 76.6 seconds apart in that run) and 25 hisses. Separate 38-second Chromium renders confirmed both sounds reached the mixer.

Remaining at this checkpoint are the local surroundings and final mix and runtime checks.

no new light

# live-sound

Working from the requested `mh/live` fetch (818e6b94). I used the 50-minute limit and the supplied `/workspace/look` checkout. The older `sound.md` isn't on this branch. I used the sound tools here.

## Result

The new sounds are in the cinematic sound code only. No new recordings, geometry or lighting are needed. TypeScript was clean (`npx tsc --noEmit -p .`), all 44 tests in 12 files passed (`npx vitest run tests/real-`), and `VITE_WORLD_STYLES=1 npx vite build` passed. Vite reported the existing mixed static and dynamic import of `life/wheel-kit.ts`. I estimated the added JavaScript at 11,794 bytes minified and 5,066 gzipped by comparing esbuild output per file against the fetched revision and counting the bank and DSP twice for the worker and fallback.

I measured speech suppression through the game bus. The voice recordings are absent from this checkout, so listening to the final voice mix on a device remains a release check. The local front-door recordings are `/workspace/scratch/door-walk.wav` and `/workspace/scratch/door-phone-walk.wav`. The lawn recordings are `pc-walk.wav` and `phone-walk.wav` in the same scratch directory. The replay below writes a new WAV without adding recordings to the repository.

## Feet

Both the learner and passersby use the same surface map. The worn centerlines use the widths in `west/cove.ts` and `maple/s2-island.ts`. The shingle strip continues through the gate in the picture. I took “round the ring” to mean the ring interior from the gate onward, so slate takes priority there. Off the paths on the rest of the cove and island I used short grass, and in the hut and on the jetty I used boards over joists. The asphalt follows the actual narrowed curb on the hotel's side of the bend.

In Chromium I checked 91 positions for the learner and for a moving passerby, including all 18 treads and every vertex of the hotel's bend. The first run exposed passersby making paving sounds on sloping sand. All checks passed after the fix. All 648 desktop footstep takes across boots, sneakers and sandals were finite, non-silent and started and ended at zero. A synthetic walk from the hotel side of Harbor Road to the landing played all 124 boot steps.

## Rooms

The station telephone rings at `STATION_PHONE` (−5.2, 8.15). The espresso hiss comes from the wand in `rooms/airport.ts` (10.9, −12.72). Both use the existing room acoustics and existing synthesized sounds. Town Hall is unchanged. Ten simulated minutes gave seven rings (at least 76.6 seconds apart in that run) and 25 hisses. Separate 38-second Chromium renders confirmed both sounds reached the mixer.

## Shore

The arch, grass, rocks, two cave mouths, surf hut, boards, breakers, tower, mast, lamp and buoy have local sources. The cove gulls use the town's gull calls. I put the halyard just seaward of the keeper's house as described in `maple/s2-island.ts`. I used the town's existing radio, heard in patches through the surf. The local banks are generated on approach and released with a margin on departure. Everything goes through the same world bus the game silences for voices and the microphone.

The first lawn walk exposed a −17.6 dBFS peak from an older paving step. The worker now passes along the peak it already measures. On the waterfront and hotel bend, the mixer reduces a whole take if it would exceed −25 dBFS before panning, keeping the attack intact. The same applies to passing feet.

Using the real distance and obstruction calculation, the swell at (−140, −72) was 16.6 dB down at the gap (−111, −59), 6.7 dB down at the landing, 1.6 dB down at (−132, −63) and at full strength on the rocks (−139, −67). The lamp reached full strength by the door and fell silent at the mast. I also ran the surf radio scheduler for an hour. It advanced 18 seconds per window with a minimum interval of 34.1 seconds in that run. Switching on the game radio silenced the hut radio.

In the phone game I cleared the tap-to-walk destination and waited for synthesis to finish at each stop. The landing had slate, arch wind and grass. Both mouths had shingle, with only the nearby draft active at each. The hut had boards and radio. Crossing the jetty to the island gave boards, gravel and then turf, all dry. The tower wind carried to the jetty. The motor came in near the door. The sound store held 24.9–25.1 MB at those stops.

## At the mixer

I ran the real phone worker and game world bus on the sample page. During a simulated voice the world gain fell from 1 to 0.00012 and returned to 0.997 after release. The microphone brought it to zero. Each cave mouth had its own draft and the outside loops stopped on entry. The lamp was audible at the door and gone by the mast. Moving inland released all three local banks. The network log showed the existing worker and its five script dependencies, with no audio requests. In the game I also saw the usual attempts to load missing speech from `audio-v2`. None of the updates uses media URLs or a new worker.

## Walk and mix checks

I checked full-size game pictures at 1,280 × 720 and 428 × 926. On desktop I walked from the Harborview Hotel front door (−87, −16.3) along the whole bend, crossed the brick promenade and stopped on the landing at y = 3.6. I captured 1,834 frames over 76.4 s. The first front-door WAV exposed a −18.1 dBFS heel strike on the hotel's front pavement at 5.72 s. I extended the trim across the hotel block and made the game prepare grass and asphalt steps at the front door. The same strike measured −26.5 dBFS after the change. Both updated mixes played all 129 boot steps, with 16 on paving, 17 on turf, 37 on asphalt, 16 on brick, 25 on shingle and 18 on slate. Peak channel use was 24/40 on desktop and 22/24 on the phone.

In the phone-shaped game I walked from the hotel lawn, onto the sidewalk, around Harbor Road, across the promenade, through the gap and into the ring, then climbed the stair to (−125.99, −55.69). The 1,396 frames at 24 Hz included 95 learner footfalls. There were 13 on turf, 4 on paving, 31 on asphalt, 4 on brick, 25 on shingle and 18 on slate. Both 48 kHz stereo WAVs played all 95. There were also 27 passerby events. The phone mix played 27 and desktop played 26. The desktop mix discarded one at 10.88 m, where the normal 11 m distance fade took it below the desk's threshold. Peak channel use on this replay was 26/40 desktop and 23/24 phone. No network request occurred during either offline replay.

| Place | Desktop dBFS / LUFS | Phone dBFS / LUFS |
|---|---:|---:|
| Promenade, sea and waves alone | −22.9 / −40.1 | −23.8 / −40.6 |
| Promenade, whole scene | −23.5 / −38.0 | −22.4 / −38.2 |
| Hotel front door to arch, whole walk | −24.3 / −42.5 | −24.7 / −42.5 |
| Hotel lawn to arch, whole walk | −23.5 / −41.7 | −24.6 / −41.5 |
| Arch | −28.3 / −44.0 | −27.3 / −44.0 |
| Main mouth | −30.6 / −43.6 | −28.8 / −44.2 |
| Cleft | −26.1 / −43.2 | −26.6 / −43.6 |
| Surf school | −28.5 / −44.0 | −26.7 / −44.2 |
| Tower door | −29.5 / −43.5 | −30.0 / −43.5 |

My reference was the sea with its individual waves at the promenade. Every new source measured quieter in both peak and integrated loudness. I checked the combined sounds as well. In one phone replay a slate step landed on top of the background and reached −21.7 dBFS. The mix now eases down by up to 3.1 dB where the cove, island and surf school sounds overlap the open beach. That walk now peaks at −24.7 dBFS. All four walks and the five new locations in the table measured below the isolated sea in peak, integrated loudness and loudest 400 ms. The promenade as a whole includes the rest of the town.

I checked 23 renders, including 72 seconds standing at each location, with separate jetty, mast, grass, rocks and inland checks on desktop. Both ends were zero after the normal scene fade. There were no silent 100 ms blocks between fades and no isolated sample jumps above 0.005 and five times the largest adjacent change in the surrounding millisecond on either side. Each new continuous sound's wrap was below its own 99.9th percentile sample change. The highest absolute normalized correlation of the stationary coastal mixes at delays from one to sixty seconds was 0.358 (mono at 800 Hz, excluding the two reference mixes). This checks for a returning waveform. Recognition of individual calls is subjective.

While the desktop game was preparing the town in the background it logged `Cannot read properties of undefined (reading 'map')` in the material lookup (`materials-shared.ts`, called from `townParts`). This was outside the sound files. The game still rendered the hotel and the arch and recorded the entire walk.

## Measurements by sound

The table gives sample peak in dBFS, integrated LUFS and two measures of the spectrum's center in Hz. The first frequency divides the power equally. The second is the power-weighted mean. I used 4,096-sample Hann windows with 50% overlap and FFmpeg EBU R128 at 48 kHz. Each row joins every take of one recipe at its nominal close level before spatial filtering and the local mix reduction. Outdoor events use their strongest scheduled level before random reductions. The room sounds use their listed base levels, wind uses a middle gust of 0.7, and the radio uses its full existing program. The two reference sources are straight ahead of (−10, −62) with distance attenuation. A nominal wave here excludes the occasional 2.5 dB boost.

Boot steps use walk at 1.6 m/s, maximum run and hard landing, all with the coastal peak trim. The game uses boots in autumn. All new one-shots start and finish at zero. Continuous sounds overlap their own ends and follow changing gusts or slow changes of speed. Short events use different takes, pitches and irregular spacing. The existing 40-second radio program plays for 11–15 seconds at a time, advancing 18 seconds per window with starts 34–41 seconds apart.

| Source | Desktop peak | LUFS | Half / mean Hz | Phone peak | LUFS | Half / mean Hz |
|---|---:|---:|---:|---:|---:|---:|
| sea | -29.4 | -43.7 | 512 / 668 | -30.1 | -43.6 | 522 / 664 |
| wave | -21.9 | -39.8 | 275 / 1400 | -22.1 | -39.5 | 262 / 1318 |
| archWind | -29.7 | -46.0 | 371 / 496 | -30.5 | -45.9 | 369 / 489 |
| marram | -34.4 | -48.6 | 2965 / 3105 | -34.5 | -48.5 | 2750 / 2809 |
| rockWash | -30.2 | -46.4 | 250 / 600 | -31.0 | -46.7 | 259 / 601 |
| gull | -36.0 | -50.8 | 1617 / 1774 | -36.5 | -50.7 | 1645 / 1791 |
| draft | -31.6 | -47.0 | 207 / 285 | -33.1 | -47.0 | 203 / 281 |
| drip | -30.4 | -51.3 | 1172 / 1452 | -30.0 | -51.3 | 1242 / 1503 |
| boardKnock | -28.2 | -50.1 | 305 / 354 | -27.7 | -50.5 | 300 / 365 |
| radio | -40.6 | -49.8 | 980 / 959 | -40.3 | -49.6 | 979 / 952 |
| breaker | -31.5 | -46.7 | 2355 / 2600 | -33.1 | -46.8 | 2541 / 2560 |
| towerWind | -32.1 | -45.9 | 469 / 674 | -32.2 | -45.8 | 478 / 680 |
| halyard | -30.6 | -51.5 | 615 / 1026 | -30.2 | -51.3 | 609 / 1034 |
| lampMotor | -35.2 | -47.0 | 238 / 292 | -34.0 | -47.0 | 241 / 291 |
| buoy | -36.6 | -54.1 | 633 / 530 | -36.6 | -54.5 | 634 / 527 |
| phone | -38.7 | -52.2 | 1242 / 1355 | -38.7 | -52.1 | 1242 / 1355 |
| milk | -36.6 | -47.5 | 3719 / 4222 | -37.9 | -47.5 | 3340 / 3662 |
| shingle · walk | -26.5 | -43.1 | 1398 / 1597 | -25.2 | -43.2 | 1471 / 1654 |
| shingle · run | -25.0 | -43.2 | 1242 / 1456 | -25.0 | -42.3 | 1354 / 1536 |
| shingle · land | -25.0 | -42.5 | 1250 / 1382 | -25.0 | -41.4 | 1418 / 1500 |
| brick · walk | -25.0 | -47.0 | 164 / 820 | -25.0 | -47.0 | 457 / 931 |
| brick · run | -25.0 | -45.6 | 125 / 434 | -25.0 | -45.4 | 117 / 461 |
| brick · land | -25.0 | -45.4 | 133 / 334 | -25.0 | -44.8 | 135 / 385 |
| gravel · walk | -25.0 | -43.2 | 2484 / 2681 | -25.9 | -43.1 | 2479 / 2639 |
| gravel · run | -25.0 | -42.4 | 2234 / 2334 | -25.0 | -41.6 | 2057 / 2197 |
| gravel · land | -25.0 | -41.4 | 1992 / 2130 | -25.0 | -41.8 | 1992 / 2173 |
| deck · walk | -25.0 | -45.1 | 133 / 221 | -25.0 | -45.4 | 129 / 233 |
| deck · run | -25.0 | -43.5 | 125 / 193 | -25.0 | -43.1 | 135 / 198 |
| deck · land | -25.0 | -43.1 | 133 / 193 | -25.0 | -42.9 | 123 / 168 |
| slate · walk | -25.0 | -47.6 | 727 / 1097 | -25.0 | -47.9 | 773 / 1236 |
| slate · run | -25.0 | -45.6 | 164 / 748 | -25.0 | -45.2 | 164 / 750 |
| slate · land | -25.0 | -45.6 | 148 / 567 | -25.0 | -44.7 | 146 / 615 |
| grass · walk | -25.0 | -44.5 | 1555 / 2164 | -25.8 | -44.7 | 1969 / 2227 |
| grass · run | -25.0 | -42.7 | 117 / 1040 | -25.0 | -43.2 | 287 / 1151 |
| grass · land | -25.0 | -42.2 | 102 / 758 | -25.0 | -43.6 | 100 / 1052 |
| asphalt · walk | -25.0 | -46.3 | 141 / 914 | -25.0 | -45.7 | 363 / 1016 |
| asphalt · run | -25.0 | -44.6 | 117 / 526 | -25.0 | -44.5 | 123 / 573 |
| asphalt · land | -25.0 | -43.8 | 117 / 382 | -25.0 | -43.5 | 123 / 414 |
| paving · walk | -25.0 | -47.5 | 156 / 1012 | -25.0 | -47.6 | 662 / 1174 |
| paving · run | -25.0 | -45.4 | 133 / 609 | -25.0 | -45.3 | 141 / 681 |
| paving · land | -25.0 | -44.2 | 125 / 404 | -25.0 | -44.3 | 129 / 501 |

## Replaying the walk

Use the two local servers and shell variables in the hunt README. The film tool still uses the older town's save key. I changed the key and waited for the look to finish loading in a scratch copy. The following captures the hotel-side walk in the phone layout and writes a stereo WAV using the same offline renderer as `tools/real/sound.mjs`. Its command line offers sneakers and sandals, so I called the renderer with `boot` and ended with the ordinary scene fade. Street activity and the exact timing of the mix can vary.

```sh
d=$(mktemp -d /workspace/scratch/sound.XXXXXX)
sed -e 's/puerto-colibri-progress-v1/english-world-progress-v1/g' \
    -e "s|from \"./browser.mjs\"|from \"$PWD/tools/real/browser.mjs\"|" \
    -e 's/() => window.__ew.game.cinematic,/() => !!window.__ew.game.cinematic \&\& !window.__ew.game.lookWaits,/' \
    tools/real/sound-film.mjs > "$d/film.mjs"
plan='[["at",[-87,-44.5],180],["stay",2],["go",[-87,-55],"slow"],["go",[-94,-55],"slow"],["go",[-99,-53],"slow"],["go",[-101.2,-47],"slow"],["go",[-107,-51],"slow"],["go",[-108,-62],"slow"],["go",[-110,-59],"slow"],["go",[-116,-59],"slow"],["go",[-115,-55],"slow"],["go",[-114.8,-48],"slow"],["go",[-120,-48],"slow"],["go",[-123.4,-48.2],"slow"],["go",[-126,-49],"slow"],["go",[-126,-55.95],"slow"],["stay",4]]'
DRY=1 HZ=24 PHONE=1 SIZE=428x926 node "$d/film.mjs" "$d/hotel" "$plan"
node --input-type=module - "$d/hotel" <<'JS'
import fs from 'node:fs'
import { open } from './tools/real/browser.mjs'
const out = process.argv[2]
const { page, close } = await open('http://localhost:5211/real-sound.html', { ready: 'window.ready' })
try {
  const r = await page.evaluate(async frames => {
    const { Ears } = await import('/src/game/real/sound/ears.ts')
    const hear = Ears.prototype.hear
    Ears.prototype.hear = function (f, v) { return hear.call(this, f?.end ? null : f, v) }
    const last = frames.at(-1)
    for (const dt of [0.05, 0.15]) frames.push({ ...last, end: true, t: last.t + dt })
    return window.play(frames, 'boot', true)
  }, JSON.parse(fs.readFileSync(out + '.json', 'utf8')))
  fs.writeFileSync(out + '.wav', Buffer.from(r.wav, 'base64'))
  console.log(out + '.wav', r.steps, 'steps,', r.most, 'channels')
} finally { await close() }
JS
ffmpeg -hide_banner -nostats -i "$d/hotel.wav" -af ebur128=peak=sample -f null -
```

For the longer desktop walk from the front door use the same commands with `PHONE=0 SIZE=1280x720` and `window.play(frames, 'boot', false)`. Use this plan in place of the first one.

```sh
plan='[["at",[-87,-16.3],-90],["stay",2],["go",[-101,-16],"slow"],["go",[-105,-25],"slow"],["go",[-108,-35],"slow"],["go",[-104,-37],"slow"],["go",[-102,-42],"slow"],["go",[-101.2,-47],"slow"],["go",[-99,-53],"slow"],["go",[-95,-55],"slow"],["go",[-95,-61.5],"slow"],["go",[-110,-59],"slow"],["go",[-116,-59],"slow"],["go",[-115,-55],"slow"],["go",[-114.8,-48],"slow"],["go",[-120,-48],"slow"],["go",[-123.4,-48.2],"slow"],["go",[-126,-49],"slow"],["go",[-126,-55.95],"slow"],["stay",4]]'
```

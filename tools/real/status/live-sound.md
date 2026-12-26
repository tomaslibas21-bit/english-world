no new light

# live-sound

Working from the requested `mh/live` fetch (818e6b94). I used the 50-minute limit and the supplied `/workspace/look` checkout. The older `sound.md` isn't on this branch. I used the sound tools here.

## Feet

Both the learner and passersby use the same surface map. The worn centerlines use the widths in `west/cove.ts` and `maple/s2-island.ts`. I treated the inside of the ring from the gate onward as slate, the rest of the cove and island off the paths as short grass, and the hut and jetty as boards over joists. The asphalt follows the actual narrowed curb on the hotel's side of the bend.

In Chromium I checked 91 positions for the learner and for a moving passerby, including all 18 treads and every vertex of the hotel's bend. The first run exposed passersby making paving sounds on sloping sand. All checks passed after the fix. All 648 desktop footstep takes across boots, sneakers and sandals were finite, non-silent and started and ended at zero. The first offline walk from the hotel side of Harbor Road to the landing played all 124 boot steps. TypeScript was clean.

## Rooms

The station rings at `STATION_PHONE` (−5.2, 8.15). The espresso hiss comes from the wand in `rooms/airport.ts` (10.9, −12.72). Both use the existing room acoustics and existing synthesized sounds. Town Hall is unchanged. Ten simulated minutes gave seven rings (at least 76.6 seconds apart in that run) and 25 hisses. Separate 38-second Chromium renders confirmed both sounds reached the mixer.

## Shore

The arch, grass, rocks, two cave mouths, surf hut, boards, breakers, tower, mast, lamp and buoy have local sources. The cove gulls use the town's gull calls. I put the halyard just seaward of the keeper's house as described in `maple/s2-island.ts`. I used the town's existing radio, heard in patches through the surf. The local banks are generated on approach and released with a margin on departure. Everything goes through the same world bus the game silences for voices and the microphone.

The first walk exposed a −17.6 dBFS peak from an older paving step. The worker now passes along the peak it already measures. On the waterfront and hotel bend, the mixer reduces a whole take if it would exceed −25 dBFS before panning, keeping the attack intact. The same applies to passing feet.

## At the mixer

I ran the real phone worker and game world bus on the sample page. During a simulated voice the world gain fell from 1 to 0.00022 and returned to 0.994 after release. The microphone brought it to zero. Each cave mouth had its own draft and the outside loops stopped on entry. The lamp was audible at the door and gone by the mast. Moving inland released all three local banks. The network log showed the existing worker and its five script dependencies, with no audio requests. No new asset, import-on-demand or library is needed.

## Measurements by sound

The table gives sample peak in dBFS, integrated LUFS and two measures of the spectrum's center in Hz. The first frequency divides the power equally, the second is the power-weighted mean. I used 4,096-sample Hann windows with 50% overlap and FFmpeg EBU R128 at 48 kHz. Each row joins every take of one recipe at its nominal close level before spatial filtering. Events use their strongest scheduled level before random reductions, wind uses the middle gust, and the radio uses its full existing program. The two reference sources are straight ahead of (−10, −62) with distance attenuation. A nominal wave here excludes the occasional 2.5 dB boost.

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

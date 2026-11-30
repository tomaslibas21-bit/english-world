# Astra review · Maple Harbor and Puerto Colibrí

Both squares recover the brightness lost in the earlier review. On phone, Maple Harbor went from 15.33 points below live to 0.44 above it. Puerto Colibrí went from 8.40 below to 1.21 above. The lighter fountain rim and the honey-colored Lotería chairs make the biggest difference. I prefer the final colors in 11 of the 16 views and rate the other five even with live. I would keep the color changes.

## Scores by location

Scores out of 10 judge how warm, cozy and visually pleasing the scene looks. Each pair reads **live → final**. Equal scores mean a visual tie. The last two columns give the final frame’s brightness advantage on the 0–255 scale and its warmth advantage in mean red divided by mean blue. I measured both from the original PNGs.

| Location | Phone score | Computer score | Phone Δ brightness / R/B | Computer Δ brightness / R/B | What decided the score |
|---|---:|---:|---:|---:|---|
| Maple Harbor square | 8 → **9** | 8 → **9** | +0.44 / +0.0418 | +0.18 / +0.0179 | The pale stone lip separates the mint water from the peach brick. On phone the fountain fills the frame, so recovering that separation matters most. |
| Puerto Colibrí square | 8 → **9** | 8 → **9** | +1.21 / +0.0165 | +3.66 / +0.0281 | The chairs and woven tablecloths look sunlit. The dark green kiosk posts still stand out behind them on both screens. |
| Maple Harbor harbour | 7 → 7 | 7 → 7 | +1.90 / +0.0065 | +1.47 / +0.0058 | The thin gold horizon and blue water look much the same. The phone view mostly shows water and shaded decking. The wider view includes a boat but still has a dark band overhead. |
| Puerto Colibrí malecón | 8 → **9** | 8 → **9** | +8.95 / +0.0363 | +8.46 / +0.0539 | The ochre roofs and pale paving pick up warmth. The green stall and turquoise sea retain enough depth to balance them. |
| Maple Harbor street | 8 → 8 | 8 → **9** | +2.66 / +0.0221 | +2.03 / +0.0199 | The bank wall looks nearly identical in portrait. On computer, the warmer brick foreground frames the gray crossing more clearly. |
| Puerto Colibrí street | 8 → 8 | 8 → 8 | +7.41 / +0.0463 | +9.68 / +0.0330 | The ochre bank looks sunnier. On both screens the paler pavers also narrow the contrast with the crosswalk, so the extra light is an even trade. |
| Sunny Cup | 8 → **9** | 8 → **9** | +1.50 / +0.0187 | +1.49 / +0.0945 | The amber counter and floor feel warmer around the dark menu boards. The wider view shows the change especially well on the cream wall. |
| Café La Ceiba | 8 → **9** | 8 → **9** | +0.59 / +0.0154 | +7.33 / +0.0554 | The cream wall and terracotta give the room warmth while the blue-and-white counter tiles remain distinct, including in the tight phone crop. |

## Other brief criteria

For measurable requirements, 10 means the stated check passed at every sampled location on that device. Build and test results are shared by both screen sizes. I checked the saved logs. The captures use the high-quality blocks style at 390 × 844 and 1440 × 900.

| Criterion | Phone / 10 | Computer / 10 | Evidence |
|---|---:|---:|---|
| Brightness at least live | 10 | 10 | All eight locations per device clear the threshold. The narrowest margin is the Maple Harbor square on both. |
| Warmth at least live | 10 | 10 | All eight clear the R/B threshold. The smallest increase on each device is at Maple Harbor harbour. |
| Saturation measured | 10 | 10 | The PNGs reproduce the reported HSV saturation. Sunny Cup moves from 37.0% to 43.8% on phone and 34.2% to 41.2% on computer. The brief sets no minimum saturation. |
| Flicker and motorboat cap z-fighting | 10 | 10 | The recorded five-pose motorboat sweep and still control each give 0% residual flicker in both towns. The four metric tests pass. The geometry scan reports zero cap-to-cowl intersections. |
| Draw calls unchanged by the fix | 10 | 10 | All before/after counters match, including submitted triangles. For example, the MH square stays at 55 phone / 64 computer calls and PC stays at 87 / 101. |
| TypeScript | 10 | 10 | Both town checks passed, with the Spanish edition selected for PC. |
| Focused flicker, glow and lighting tests | 9 | 9 | MH passed all 134. PC passed 151, with the two known glow-art failures in each learner edition. |
| Full Vitest | 8 | 8 | Both suites ran with two workers. MH had two known interior-art failures and one additional board-test timeout. PC had four known glow-art failures. |
| Meaning, naturalness and gloss rule for changed learner words | N/A | N/A | Zero changed learner strings or gloss units in either color commit. |

**Evidence and scope.** The [comparison panels and original frames](/Users/gabrieledirmontaite/claude-work/b50/shots/) cover all requested spots. The logged outdoor and café light settings match the reviewed source. I recomputed brightness, R/B and saturation from the frames and checked the camera settings and render counters against the [capture records](/Users/gabrieledirmontaite/claude-work/b50/.work/measurements.json). The eight PC Lithuanian frames also agree with PC English to within 0.002 brightness points and have identical draw-call counts. The recorded PC cloud animation has its own clock, so outdoor margins describe the saved frames.

**Learner-copy audit.** I checked the tip-to-tip diffs against local int1 and isolated the builder’s changes with `git diff int1/mh...5b313bfa9` and `git diff int1/pc...bff4b6344`. Each branch contributes one commit across three rendering files. The edits change light, material colors and developer comments. The learner-name handling and PC voice retakes visible in the tip-to-tip comparison are later int1 work. There is no new learner phrase to translate, reword or gloss in MH, PC English or PC Lithuanian.

## Fixes in priority order

1. **Preserve the later int1 work at integration.** In the handoff in `b50/RESULT.md`, identify `5b313bfa9` and `bff4b6344` as the two color patches to apply on top of the intended integration tips. The captured snapshots fork at `1f8defcb5` and `98ee9a2d0`. Replacing a current tree with one of those snapshots would lose later changes, including learner-name spelling and the PC voice retakes.
2. **Close the outstanding MH test result.** For `wt-mh/tests/ads-board-print.test.ts`, use the 90-second limit already present in int1 commit `06a3caa76` when verifying the integrated color patch. Record the result of running that tracked file with two workers in `b50/RESULT.md`. The builder’s 30-second test timed out and its successful 90-second retry used a temporary copy. The existing evidence supports a timeout diagnosis.
3. **Qualify the MH harbour verdict in the handoff.** In the harbour row of `b50/COLOURS.md`, identify the view as the shaded pier looking out to sea. The overhang, water and shaded deck dominate both crops. The measurements support a tie for that view, with little visible evidence about the warmth of the sunlit waterfront.

no new light

# Go Fish at Dan and Nora’s table

The cinematic house now stays on screen for Go Fish. Dan and Nora face the seated learner. Each holds a fan of cards. A card slides out of the donor’s fan before turning, a draw turns up from the pond, and each player collects pairs in a separate pile. The slightly curved 148 × 204 × 0.3 mm sheets use the game’s own atlas. The mode still controls the clock, conversation, camera and buttons. Its read-only view is null outside play.

I used the fetched `mh/live` commit `818e6b94` as the base. I took “step aside” to mean hiding the two near chairs until the round ends. A loose cane chair takes their place. I used the house’s 0.76 m oak tabletop with a thin cloth over the baked supper shadows. I compared all 14,827 packed pieces before and after tagging the chairs and supper. Positions, materials, UVs and light-map rectangles were identical.

## Play checks

The full town timed out during startup on the software-rendered phone. I used a scratch Playwright variant of `play_at.mjs` with dinner completed. It loaded the real `Inside` room, cast and learner directly, following the sample game runner. The live game provided the camera, mode and overlay. I skipped most GPU draws between captures and stepped the game faster between moves.

- I checked the first deal at full size on a 1280 × 720 desktop and a 428 × 926 touch viewport. The desktop render outlasted the six-minute screenshot timeout. The fallback capture showed the opening hand. I could not verify the rest of the desktop round visually.
- On the phone I exited at the first choice. The mode view became null and the table group vanished. Both hosts returned to their room positions. All 17 hidden groups came back. I saw both near chairs, supper and the learner on foot again.
- I started again and played the animal deck through the live buttons to the score screen. The learner won with five pairs, Dan had one and Nora four. All four replies were correct. All 1,795 sampled scene updates across the two starts had exactly 20 visible cards. I inspected captures of the draw, passes from all three hands, the pair prompt and the final count.

Both initial pictures showed the learner’s head hiding most of the fan. I moved it to their right hand, shifted their pair pile and brightened the ink in shade. The browser pictures predate these last adjustments. I checked the revised geometry against the phone camera. The five-card fan now projects to x 243–302 and y 469–517, clear of the head at x 176 and the controls below y 537.

## Other checks

- Both learner rigs reached the targets in 80 sampled poses each. The lowest measured finger point was 6 mm above the cloth. I checked the thumb and other fingers on opposite sides of the fan on the two cast and two learner rigs. These are joint and fingertip measurements. I did not test every skin vertex.
- A separate 12-deal check across the three decks sampled the actual vertices at tenths of each move and quarters of each landing. All 2,675 table states had exactly 20 cards, the lowest 0.1 mm above the cloth. Disposal left the test scene empty.
- All 14 Go Fish tests passed. Three town construction tests timed out while both browsers ran. All 44 realistic-mode tests passed on rerunning `npx vitest run tests/real- --maxWorkers=1` with the original timeouts.
- `npx tsc --noEmit -p .` passed. `VITE_WORLD_STYLES=1 npx vite build` succeeded with an unrelated import warning in `wheel-kit.ts`. The final scene chunk measured 4.51 KB gzip.
- I added a scratch observer to the full-round mode test. Rendering 579 additional table states ran over its usual five-second limit. The repeat passed with a 30-second limit. It checked for 20 visible cards throughout play and a null view on exit. The repository test stayed unchanged.

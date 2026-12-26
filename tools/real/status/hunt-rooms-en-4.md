New light for Maple Harbor threads, pharmacy and post-office

# Maple Harbor · rooms-en-4 · round two

I used the 50-minute limit in the assignment, the hunt's handover rules and the English sample (`REAL_EDITION=en`, base edb71bce7). I found no `tomas.md` in the checkout. Source paths below start at `src/editions/en/game/real/`. Only the English rooms changed.

I used `tools/real/room.mjs` with guests, the woman learner, the game's follow and talk cameras, and close views at 1.65 m. The first walk through each room gave six phone pictures (640 × 360) and five computer pictures (896 × 504), plus detail probes. I repeated the views after repairs. Changed fixed shapes need `--raw` pending new light. I judged placement, silhouettes and legibility in those rooms. Final light and shadows still need checking after the bake.

## Marks out of ten from the door, aisle, counter and conversation

| Room | First | Return | What gave it away |
| --- | ---: | ---: | --- |
| Salon | 6.0 | 8.0 | The ovals reflect the room alone on phones. Customers vanish on computers too. |
| Threads | 6.3 | 8.0 | Flat slabs by the sale sign. One collar face goes dark, even at checkout. |
| Harbor Pharmacy | 6.4 | 8.0 | An exposed white bar over enormous bottles and a luminous cross beside the dispensary. |
| Post office | 6.8 | 8.0 | A lamp stem through both lines of the name. Blank stamp machine keypad on phones. |
| Harbor Bank | 7.3 | 8.2 | A plain steel plate for the keypad on phones. Hairline letters break up at the door. |

## Repairs and evidence

**Salon and fitting mirror** · `rooms/mirrors.ts`

- In the left oval from (−2.27, 1.65, −2.16), looking at (−3, 1.64, −5), phones showed the window straight through the learner. The old phone path used the room cube. The computer showed her sweater, but the simpler mesh it selected for a customer could discard every pixel while the detailed one was active.
- The English mirror uses the same shader, crop and refresh schedule. On phones both ovals use one reflected view of people and the room's larger surfaces. The existing `asLight` pass keeps the colour right. A guest changing detail for that pass keeps the visible mesh's coverage. Callbacks, visibility and draw ranges are restored afterwards. Small shelf items are omitted from phone reflections to limit cost.
- The right oval now shows the stylist and customer at entry on both tiers. The cream sweater is visible at both stations on the computer and at the left one on the phone, including the follow view at (−2.85, −3.69), yaw 3.36. The separate still probes at (−3, −3.04) and (1, −3) put the learner just inside the chairs' collision margin, only to check the reflection. The same fix shows the learner in Threads' tall fitting mirror.

**Threads** · `maple/r-threads.ts`, `rooms/threads.ts`

- At (1.5, 1.65, 4.52) looking at (1.43, .88, 3.43), the red and green piles had no garment details. The layers restarted the same random sequence. I varied the folds, rolled the edges and put the stitches directly on the exposed surface. On both tiers all four stacks now show shoulder seams, a raised neck and a tag. Two have a sleeve laid across the chest. Shelves use the same compressed lower layers.
- From (.05, 1.65, 4.32), the four shirts had a dark left collar. Flipping that face and lining both sides fixes it here and at checkout. `check_room.ts` no longer lists reversed tartan at (.03, .90, 3.17) or (4.49, 1.16, −3.72).

**Pharmacy** · `rooms/pharmacy.ts`, `maple/r-pharmacy.ts`

- From (2.8, 1.65, .85) towards (2.55, .86, −.4) the white tube was a 1.752 m light just under the lid. From there and (1.39, 1.65, .38) the top is now clear. Two downward strips under the brass rails share the same 3.6 units of power. From (−2, 1.65, −1) and the door, a gilt Rx board matches the dispensary. I removed the cross and its lamp.
- The two jar sizes (diameter × height) went from 101 × 155 and 103 × 172 mm to 58 × 96 and 60 × 102 mm. I tightened the spacing and kept the print resolution. All eight bottles sit on the felt. The small price line on the original card was barely legible on a phone. Both the case view and a second view from (2.55, 1.65, .5) now show separate rows for Ibuprofen `$5.99` and Acetaminophen `$5.49`, drawn from the pack data.

**Post office and bank** · `rooms/post.ts`, `rooms/bank.ts`, `maple/r2-lettering.ts`

- At (0, 1.65, 4.8) the second stem crossed POST and MAPLE. I shortened the four stems, taking the glass and lamps from 2.39 m to 3.65 m under the 4.4 m ceiling. The two lines stayed put. `tools/real/post_sight.ts` projects every fitting onto the letter rectangles from three offsets, three heights and four distances. Obstructions went from 36/36 to 0/36. The entrance and walk show the same clearance.
- At the bank ATM (6.95, 1.65, −1.91) and stamp machine (5.99, 1.65, −1.11), all 16 buttons were computer-only. I mapped the same artwork to the bare 21 × 16 cm plate and the raised keys. Both close views show numbers and coloured function keys. `tools/real/machine_keys.ts` checks that all printed and raised centres match within .01 mm on both. The machines remain props.
- Once the stem was out of the way, parts of the serifs still disappeared on the phone. Harbor Bank had the same problem. I reinforced the cutout with a fine stroke in both buildings, keeping the font, tracking and size. At (0, 3.9) in the post office follow view, pixels below 50% grey went from 204 to 466 on U.S. POST OFFICE and from 72 to 148 on MAPLE HARBOR. These are the same crops at 640 × 360 with the lamps already raised. Both lines read on approach. At (0, 4.4) in the bank I could read Harbor Bank · Since 1912 from the phone and computer entrances. The same count went from 299 to 556 on the phone.

## Left for others

- In the talk views the blue shirts climb to the chin on the pharmacist, Aaron and the postal clerk. I could read Héctor on the pharmacist's badge and Ricardo on Aaron's. The woman learner's hair has black tips over the cream sweater in the phone entrance pictures before and after the fixes. I left cast details alone.
- One cold-start phone shot at the salon's left oval showed just Jessie's face, outside the mirror. Both repeat walks showed her entire upper body. I could not establish a room cause. A still probe at (6.95, −1) in Threads puts the learner in the path of a guest. I used that one only to inspect the reflection.
- Bake the three rooms above with the English shapes and `OUT=public/real-en/rooms`. Recheck the close views with the new room, phone and people maps.

## Sound on both walks

The manicure station and window, hanging garments, pharmacy prescription counter, parcel shelves and brass boxes, and the bank's harbor frieze all read clearly. The original room layouts still work. All five pass `check_ways.ts` and show zero unsupported pieces with the 3 cm check in `check_room.ts`. Hidden backs also appear in its reverse-face counts. I only acted on ones visible in the close views. I compared the collision boxes and the positions of people with the originals. All five match. Packed light coordinates and fixed geometry match the originals in the salon and bank.

## Cost and repeat checks

Room triangles include loose pieces, counted after the same reduction for phones as in `room.mjs`.

| Room | Phone before → after | Computer before → after |
| --- | ---: | ---: |
| salon | 124042 → 124042 | 217088 → 217088 |
| threads | 137673 → 136697 | 187585 → 174557 |
| pharmacy | 124225 → 124005 | 163869 → 163593 |
| post-office | 89788 → 89788 | 130468 → 130468 |
| bank | 112842 → 112842 | 173072 → 173072 |

The most expensive frames I measured with `room.mjs` were the salon phone entrance at 402958 triangles and the computer's left oval at 1417459. The limits are 515000 and 1600000. The shader text in the English mirror is identical to the shared one. There are no new downloaded images or models. Minifying the eight affected modules with esbuild, using the original shared mirror as the baseline, gave an increase of 4943 bytes, or 2329 when gzipped individually. This estimates the change in code size before bundling.

`npx tsc --noEmit -p .` passed. For the two shape checks, use `EDITION=en node --import tsx --import ./tools/edition-hook.mjs` followed by `tools/real/post_sight.ts` or `tools/real/machine_keys.ts`.

With the English sample running, `REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check_glass.mjs` counts the people sent to the reflected camera and checks the frame limit. Use `--phone` for the phone, `threads` for the fitting mirror, and both together for that mirror on a phone. This check skips rasterisation. I checked the actual reflections in the pictures separately. The phone test also includes a 430 × 932 portrait at the left chair. The learner is in that pass at 310142 triangles for the frame.

All four mirror checks passed. Both tiers included the learner at both chairs and at both fitting mirror approaches, plus the stylist and customer at the right chair from the salon entrance. In a separate sweep of eight salon positions at three headings each, every reflected pass included people. The 24 phone frames peaked at 402696 triangles and the 24 computer frames at 1204703.

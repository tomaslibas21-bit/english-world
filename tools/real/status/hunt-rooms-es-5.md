office

# Puerto Colibrí · rooms-es-5 · round two

I followed the 50-minute limit in the assignment, starting at 08:48 UTC. I worked from the fetched `origin/realistic-sample` tip `edb71bce7`. I checked the film leads against this version, including the first round in `hunt-es-r6` and `hunt-signs-es`. There was no `tomas.md`. I treated the five Spanish rooms as the entire assignment. Room files below are in `src/game/real/rooms/`.

## Repairs, worst first

1. **Walking into furniture in all five rooms.** A scan for reachable vertices found the centres of eight unoccupied swivel chairs missing from the office collision boxes. At (2.54, −3.5) I measured 60 cm clear to the nearest solid. The station sorting bins had 1.48 m, the Brotecito stool 49 cm and the file boxes by the seated police officer 45 cm. Some other props only exposed an edge. I added bounds in `linea.ts` (chair centres in world coordinates, bins and rolled plans), `station.ts` (cases, parcel, bins, water stand, ticket cupboards), `townhall.ts` (Inés’s chair back and ladder), `sproutly.ts` (scooter and stool) and `police.ts` (lost property, file drawer, boxes and flag foot). No seat, person, counter, table, doorway or destination moved. `npx tsx tools/real/check_room_props.ts` checks 25 points inside these objects. The initial scan found 10 uncovered in the office and 15 elsewhere. All 25 now have bounds. The route checks below still pass.
2. **Monitor arms through the screens, office.** At (1.76, 1.65, −0.07) on phone and (1.81, 1.65, 1.53) on computer a black bar crossed the inner edges. Sampling each 516 mm face every millimetre against 13 steel arms found 18 of 26 hit. In `linea.ts` I reduced the swivel range and brought the mounting plates into contact. Zero hits now, at least 8 mm clearance and both close views clear. The new check also guards this. **Bake office** for the changed fixed monitor angles. I inspected the repair with the current light. The packed layout and lamps still match.
3. **Empty shadows on phone.** The four centre swivel chairs and the navy case by the station bin were computer-only. The steel-seat view from (2.5, 1.65, 2.78) showed a black stain at (4.85, 1.75). Both views now have objects on their shadows. In `linea.ts` and the office phone branch of `curves.ts` I kept the room below its previous triangle count by using fewer segments for the 8 cm cups and handles on the coffee warmer. In `station.ts` I used the existing curves pass to drop zero-area triangles. All 99 parts of the case are available on phone.
4. **Town hall flags.** The first round shaped the folds, but all four panels still drew twice. Both grids used double-sided linen. The dark reverse often covered the front from the passport side. In `townhall.ts` I retained the four reverse grids in the light atlas and stopped drawing them. Eight overlapping surfaces now draw as four. Both tiers show distinct tricolour folds and the teal cloth with the gold bird.
5. **Headings on small screens.** The fine serifs dissolved into dots at the door. I used the existing heavy sans face with less spacing in `townhall.ts` and `police.ts`, keeping the words, size and image resolution. The letters in PALACIO MUNICIPAL and POLICÍA MUNICIPAL are distinct again on phone. In the same 164 × 19 and 185 × 15 crops the dark letter pixels rose from 262 to 427 (red below 110) and 310 to 419 (green below 110), respectively.
6. **Floating crockery, office.** Phone drew dishes 1 and 4 of a stack with 46 mm of air between. In `linea.ts` phone now draws 1 and 2. The close view of the coffee shelf shows them nested.
7. **Station floor.** The tiles rise 4 mm. Two contact marks under the red case and rucksack sat at 1.2 mm and four strips of shoe wear at 2.4 mm. I raised these six surface marks to 5.2 and 5.8 mm in `station.ts`. Light wear now shows across the aisle, with soft contact under the bags.
8. **Brotecito living wall.** From (−1.67, 1.65, −6.47) flat dark patches showed between bright angular cards. In `sproutly.ts` I drew small shaded fans of leaves on the backing and varied the root, fold and tip colours on the existing vines. My first attempt at drawing veins on the front leaves left six exposed backs in the ray test. I restored double-sided foliage and shaded the fold at the middle vertices instead. No vine backs flagged now. The hanging leaves stand apart at arm’s length and the name reads at the door.

## Same views before and after

I walked all five before touching code and rechecked the same 50 frames at full size and in crops. These are visual marks out of ten, independent of the cost figures below. Overall marks are a judgement of each room, weighted towards the walk and the closest problems. I used the Spanish `room.mjs` page with baked light, `--guests --hero=woman`, computer 1120 × 630 and phone 720 × 405. Fixed views are at 1.65 m. I used follow and talk cameras for the learner. Town hall has no conversation NPC, so I used its passport interaction and a side view of Inés.

| Room and overall mark | Computer view and mark | Phone view and mark |
|---|---|---|
| Office 6.5 → 8 | Entry 8 → 8 · glass rooms frame the aisle | Hall 6 → 8 · chairs now on the dark footprints |
| | Rows 6 → 8 · bar through left pair gone | Desk 6 → 8 · right screen clear |
| | Meeting 8 → 8 · chairs meet the floor | Reception 7.5 → 7.5 · near fronds fade at the lens |
| | Director 8 → 8 · papers and laptop sit flat | Coffee 6.5 → 8 · stacked dishes now touch |
| | Elena 8 → 8 · face clear across desk | Team 7 → 8 · centre seats restored |
| Town hall 6.5 → 8 | Entry 7 → 7.5 · lantern still clips the title from one angle | Hall 6.5 → 8 · title now reads |
| | Service 6 → 8 · flags have colour again | Clerk 7 → 7.5 · foreground counter hides part of Inés |
| | Flags 6 → 8 · three distinct folds | Passport 7.5 → 8 · prompt and stamps clear |
| | Files 8 → 8 · varying boxes, books and stacks | Right 6 → 8 · teal folds behind the gold bird |
| | Booth 8 → 8 · posters and forms in place | Queue 7 → 8 · counter and cloth separate |
| Station 7 → 8 | Entry 7.5 → 8 · bag contacts at the front | Hall 7.5 → 8 · worn paths under the seats |
| | Board 8 → 8 · guest crosses the far left | Board 8 → 8 · all three headings aligned |
| | Bench 7.5 → 8 · scuffs visible around feet | Steel seats 5.5 → 8 · navy case replaces black stain |
| | Ticket 8 → 8 · glass slot and papers clear | Bay 8 → 8 · step and rail visible |
| | Raúl 8 → 8 · clear of the brass ring | Aisle 7 → 7.5 · contact still soft against patterned tile |
| Brotecito 7 → 8 | Entry 7 → 8 · clearer groups of leaves | Hall 7 → 8 · name stands out |
| | Sign 6.5 → 8 · folded hanging foliage | Plants 6 → 7.5 · backing filled, angular tips up close |
| | Domes 7.5 → 7.5 · worktop light subtle in daylight | Lounge 8 → 8 · warm pool by sofa |
| | Brick 7.5 → 7.5 · patches break up regular courses | Slide 8 → 8 · fixed notice and sunlit bench |
| | Conversation 8 → 8 · face and cup clear | Games aisle 8 → 8 · clear route past boxes |
| Police 7 → 8 | Entry 7 → 8 · heading clearer over the lights | Hall 6.5 → 8 · lettering holds together |
| | Counter 8 → 8 · plaque, radio and forms sit flat | Waiting 8 → 8 · seats and luggage grounded |
| | Left 7.5 → 7.5 · window bends the tree at the edge | Officer 7 → 8 · floor boxes and drawer now solid |
| | Right 8 → 8 · notices readable | Side 7 → 7.5 · visitor can hide the second clerk |
| | Reyes 8 → 8 · monitor stays clear of face | Desk 8 → 8 · service sign sits over opening |

## Verification and cost

- `npx tsx tools/real/check_room_props.ts` passed. `npx tsx tools/real/check_ways.ts station town-hall sproutly office police` said ok before and after. `npx tsx tools/real/reach.ts station,town-hall,sproutly,office,police` reached all 11 conversations and all exits with standing people included. For Gerardo the clearance check’s fallback point 1.5 m straight ahead is in the conference table. The game’s pathfinder reaches him beside his chair.
- `tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no diagnostics. `git diff --check` clean. The six changed runtime modules total 92,886 → 93,446 bytes when individually minified with esbuild for ES2020 and gzipped at level 9, an estimated 560 bytes more. No added shader, external asset or resolution change.
- I compared fixed positions, surface coordinates, packed light rectangles, lamp and window lists against the base. Only the office monitor geometry changed. The table counts the scenery after detail selection and before automatic grime. The last two columns include the learner and guests where visible in the repeated views. People vary between runs.

| Room | Phone scenery | Computer scenery | Phone peak after | Computer peak after |
|---|---:|---:|---:|---:|
| Office | 141,806 → 141,562 | 213,438 unchanged | 485,411 | **1,928,589** |
| Town hall | 48,504 → 47,928 | 73,148 → 72,092 | 126,165 | 761,329 |
| Station | 102,621 → 100,987 | 196,043 → 190,996 | 291,253 | 1,082,717 |
| Brotecito | 159,359 unchanged | 348,910 unchanged | 409,849 | 1,357,182 |
| Police | 64,790 unchanged | 103,032 unchanged | 193,464 | 844,289 |

## Open and why

- **Office computer entrance above 1.6 million.** Looking from (0, 6.4) towards the desks, yaw 3.14, the full scene was 1,955,749 before and 1,928,589 after. From the same position I measured 213,752 empty and 623,449 with just the learner. Subtracting the entire empty frame still leaves about 1.715 million triangles. The room geometry is unchanged in count. The cast and shared rendering are outside this assignment. All sampled phone frames are under 515,000.
- **Quick camera jumps.** I bundled `check_camera.ts` in scratch with esbuild and the Spanish Vite settings because plain Node has no `import.meta.env.DEV`. The sweep of these five rooms had zero escapes. Station turns peaked at 1.28 m per frame on portrait phone and 1.21 m on computer. Office peaked at 1.24 m on computer. The same sweep using the fetched room sources gave the same three peaks. I left the shared camera unchanged.
- **For the cast team.** `check_folk.ts ROOM --moments=24` covered 53 placements and 1,272 samples. Largest readings per room were Beto’s hand 30.0 mm into linen at town hall (15.2 s), Frank’s shoe 29.7 mm into the station bench (1.3 s), Ana’s hair 25.2 mm into clothing or body at police (7.6 s), Luis’s feet 6.9 mm above the floor at the office (1.3 s), and Dot’s forearm 6.8 mm into clothing or body at Brotecito (24.1 s). No cast changes.
- The town hall entrance lantern can overlap the title at one angle. The spot by the office plant at (−5, 1.65, 5.9) clips some near fronds. Neither obscured a task in follow or talk. The rays in `check_room.ts` also flag backs of small open props such as wheels and pots. I left those where I could not reproduce a visible hole.

## Checked and sound

- **Station.** From (2, 1.65, −2.6) on phone, Departures already sits beside SALIDAS on the left. Andén and Estado have their own columns. The roof rib stops clear of the letters. From (−1, 1.65, 3.2) on computer each of the three metal feet has a distinct dark patch. I kept the original baked shade.
- **Town hall.** The 1.026 m public passport counter hides part of Inés in a head-on view. From (−0.9, 1.65, 0.2) her arms and torso are visible at her separate 0.75 m writing desk. The files already vary in height, lean, colour and stack size. The shelves include Matrimonios, Actas and Nacimientos boxes.
- **Brotecito.** The first round’s infilled doorway, varied brick patches and worn HIELO lettering interrupt the regular brick courses. Under the left work lamp the exposed plank at z 2.40–2.74 has a mean baked red value of 214 at x 3.60 versus 190 at x 3.03 on computer, 212 versus 190 on phone. The pool is clearer over the lounge table. I kept the first round’s lamp power and positions.
- **Office and police.** The fixed-only check reports the office camera and leaflets in midair. Close views and a scratch rerun including loose parts show the 17 cm ceiling mount and two supporting rails, with zero hanging pieces. Police notices, counter paperwork and the view of Reyes in conversation remain clear.

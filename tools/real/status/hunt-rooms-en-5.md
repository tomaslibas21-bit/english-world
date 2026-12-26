New light needed — office and sproutly (Maple Harbor interiors)

# Maple Harbor · rooms-en-5

English interiors only. I took the assignment's 50 minutes and private branch over the older time and sharing instructions. Baseline edb71bce7 on origin/realistic-sample. The sample config reads REAL_EDITION=en, the offline tools use EDITION=en and the edition hook. No tomas.md in the hunt papers. First-round changes to the Puerto Colibrí ticket hall and plant wall are in separate files.

## Repairs

### Brightline · office

The plotter bin went straight through the bottom two shelves. At 9.25,−.68 facing 10.6,.59,−1.15 at 42° the books slice through the rolls. The same dark band round the base appears at −1.38,2.92 facing −2.2,.52,1.95. These are the two matching round bins. The separate pedal bin is grey and intact. In rooms/linea.ts the shelves now start at z = −.95 instead of −1.4 and end as before at 2.2. The bin's nearest rim at −.985 clears them by 35 mm. Both bins use blue-green enamel so shaded sides receive the room's fill.

On computer the black dots become full black stars. In maple/r-office.ts each stem now carries a smaller centre with 32 outward-facing sprays of drawn florets, varying in width, tone and angle. Leaves rise from the bend in each stem. The office plates now sit 1 mm off the glass with closed blue backs. The existing glass takes stronger reflections at a grazing angle and has paired safety bands that stop at openings and turn with the open doors.

These fixed corrections go together for one new office bake. The English build fell to 120,271 phone and 137,809 computer triangles before people. Same lamp, tall obstacle and blocker data as before.

### Sproutly · behind the neon sign

The glowing script was legible even from the door, but the bottom half was almost black on both tiers. In rooms/sproutly.ts the leaf grids now face the room, with a waxy surface, shaded roots and lighter margins. Sprays of veined leaves on the backing cover the spaces between the real leaves, particularly on the phone. Same lamp positions, 25,339 fixed pieces, light atlas coordinates and triangle counts. The normals at the widest point went from 1,500 inward to **zero**. Rebuild the light because the faces turned over. No changes to the sign, test bench or boards.

The English check_ways.ts run returned ok on all four rooms. The repeat office support test returned zero detached pieces. Back-face rays now also see through some petal cutouts from behind, as expected for one-sided prints on the outside of a flower.

### Maple Harbor Police · lobby

The police-door.jpg target shows honey-coloured boards under the navy counter. I used the existing English floorboards finish and wood tint in rooms/police.ts. The grain, joints and wear continue under the mat and chairs. The route wear stays in place. The floor keeps light density 24. Before and after hashes agree on the packed light coordinates, geometry, lamps and blockers. The filtered type check was clean. No new police light.

### Union Station · ticket windows

At −5.1,−4.64 looking at −6,1.2,−6.7, the two middle panes of glass were almost invisible. The speaking rings hung in the air. On phones each 24-sided hole had a 12-sided brass rim. In rooms/station.ts all four panes now pick up the hall at an angle and carry narrow etched lines just above the hand slot. These borrow light from the rail. The inner lip has its own darker colour, keeping all 24 sides on both tiers. The existing curves pass discards zero-area triangles on closed shapes. Including the etching, the finished station falls to 86,064 phone and 148,455 computer triangles. The fixed positions and indices, light rectangles, lamps and blockers all match the baseline before that pass. No new station light.

## Second look

For Brightline and Sproutly I used room.mjs --raw, as the old light belongs to the old shapes. Marks here are for the revised surfaces and shapes. Check the shadows on the rolls, foliage and glass again with fresh English light under public/real-en/rooms.

- **Office 7.9/10.** On phone and computer the flower edges break into separate scalloped clusters, the shelf clears the rolls and the bands across the partitions stop at the free path. All three labels stay clear.
- **Sproutly 8.0/10.** Leaf tips stand out at the edge, with veins behind them. The sign still reads from the door on both tiers. The backing is softer than the blades when the eye is close to the wall.
- **Police 8.1/10.** In the lit phone views, board ends, small nail holes and knots read in shade and in the patches of sun. The sun shapes stay put.

## Plant regression check

`EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/check_plants.ts` fails against the old room code and passes here. Testing each spray against its own flower centre, instead of guessing the nearest centre, found **816/816** inward faces before and **0/512** after. The Sproutly wall went from **1,500/1,500** back-facing leaves to **0/1,500** at the broad row of each blade. The full room type check and incremental check with the test passed.

## First checks

- Brightline. The long planter at (−2.55, −4.1) uses four batches of four round heads. In maple/r-office.ts, border draws 51 little flowers per head but leaves only five on the phone. Their grids run from centre to edge without the outward flip used by the tabletop hydrangeas in in-garden.ts. The office partitions in rooms/linea.ts use pane-clean (7% opacity). The office support pass found no detached pieces within its 3 cm tolerance.
- Sproutly. The 1,500 blade grids at the back run across the blade then down its length, so their front faces point into the backing. Only alternate blades survive on phones. No change to the English build came from the Spanish fix.
- Police. The 12 × 10 m room uses one continuous linoleum finish at light density 24. Check against the board floor in the supplied Maple Harbor target.

Before editing, I built each English RoomSet and saved the packed light rectangles and local coordinates, fixed positions and indices, lamps and blockers for comparison. Room triangles before guests and the learner, phone / computer, including loose pieces.

| Room | Phone | Computer |
| --- | ---: | ---: |
| Office | 120,761 | 144,187 |
| Sproutly | 159,684 | 337,434 |
| Police | 63,259 | 92,331 |
| Station | 88,647 | 155,117 |

## First marks, before any changes to the game

I used room.mjs at 1.65 m, the follow camera and the talking camera. Positions below are eye x,z then target x,y,z at 54° unless specified. The phone close-ups are 768 × 432, with the woman learner and guests for walks and talks.

| Room | /10 | What gave it away |
| --- | ---: | --- |
| Office | 5.2 | Sixteen smooth balls with black stars and black leaves. All three blue signs look suspended in air. The pedal bin looks dull from above. |
| Sproutly | 5.5 | From the aisle the green wall is a black rectangle behind the script. From a metre away there is bare board between dark blades. |
| Police | 6.4 | Sun and shade sit beautifully across the lobby but only a few faint marks break up the grey between the door and Reyes. |
| Station | 7.6 | The brass speaking rings look suspended and polygonal on phone. Walter's face is clear and the track and departure boards read across the benches. |

- Office planter −1.56,−3.18 → −2.55,.9,−3.77. At the centre of 806 of 816 little flowers the normal points towards the nearest head's centre. Emily −4.6,1.55 → −6.45,1.54,1.2. Team 6.5,−.88 → 7.2,1.4,−3.3. Meeting −3.7,.74 → −4.5,1.42,−1.8. The plate backs are 40, 35 and 0 mm from their panes respectively. The three backs are open. I distinguish the pedal bin at 5.85,−2.75 from the two bins of rolled drawings.
- Sproutly −2.4,−4.3 → −2.8,2.1,−8 at 62°, and −3.26,−6.8 → −2.6,2.4,−8. All 1,500 blade normals near the widest point have negative z. The room lies in positive z from this wall.
- Police 0,2.75 → .2,0,−.8 at 62° and follow at 0,1.7. Station follow at 0,5.4 and Walter from −6,−4.85. I read station as the entire transport hall including the coach and train tickets.
- EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room.ts ID 6 reported zero unsupported fixed pieces in all four. The reverse-face test has candidates in all four, often from behind thin trim. Its rays do not prove a hole is visible to a player. Baseline tsc --noEmit -p . printed nothing after filtering audio.

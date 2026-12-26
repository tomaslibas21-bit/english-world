New light needed — office and sproutly (Maple Harbor interiors)

# Maple Harbor · rooms-en-5

English interiors only, on hunt/rooms-en-5 from origin/realistic-sample at edb71bce7. I used the assignment’s 50 minutes. I took “round bins” to mean the matching holders for rolled drawings, and “station” to include both the train hall and bus doors. All game edits are in `src/editions/en/game/real`. The first-round Puerto Colibrí changes are separate.

## First look and repeat views

| Room | Before /10 | After /10 | What the learner sees |
| --- | ---: | ---: | --- |
| Brightline office | 5.2 | 7.9* | Smooth balls with black stars, floating signs and rolls through a shelf. Individual florets, continuous glass markings and a visible gap at the shelf now read up close. |
| Sproutly | 5.5 | 8.0* | A black rectangle under the neon has become a wall of layered leaves. The script still reads from the door. |
| Police | 6.4 | 8.1 | A grey expanse with faint marks. Board joints, nail holes and knots now show in the sun and shade. |
| Union Station | 7.6 | 8.2 | The brass rims looked suspended and polygonal. The phone close-up shows the edge of the glass around a round opening, with Walter’s face clear. |

\* The office and Sproutly marks are provisional. I used the original light before the repairs and `room.mjs --raw` for these two rooms afterwards. With fresh English light under `public/real-en/rooms`, check the shadows at the bin bases and under the sign, and reflections around the labels. Police and station kept their light.

## Repairs and proof

Positions give eye x,z at height 1.65 m → target x,y,z, field of view 54° unless specified.

### Brightline

- Planter at −1.56,−3.18 → −2.55,.9,−3.77. Only five of the old 51 florets per head survived on phones. Desktop showed black stars and black leaves. In `maple/r-office.ts` I attached upward-facing leaves to the bent stems. Each of the 16 smaller centres carries 32 outward-facing sprays of six painted florets. The same close-up on both tiers now shows scalloped edges and green leaves.
- Emily at −4.6,1.55 → −6.45,1.54,1.2. Team at 6.5,−.88 → 7.2,1.4,−3.3. Meeting at −3.7,.74 → −4.5,1.42,−1.8. At 7% opacity the glass disappeared and the open-backed plates stood 40, 35 and 0 mm from it respectively. In `rooms/linea.ts` the plates have blue backs 1 mm off the panes. The glass catches stronger reflections at an angle. Paired bands turn with the open doors and stop at clear paths. All three labels remain legible on the phone.
- Plotter at 9.25,−.68 → 10.6,.59,−1.15 and table at −1.38,2.92 → −2.2,.52,1.95, both 42°. A black band appeared around both holders. Two shelves cut through the first bin and its drawings. In `rooms/linea.ts` I gave both bins blue-green enamel and shortened the bookcase from z = −1.4 to −.95 at the plotter end. The other end stays at 2.2. The rim at −.985 clears it by 35 mm. The close crop now shows all the rolls clear of the books. The separate grey pedal bin at 5.85,−2.75 looked intact.

### Sproutly

At −2.4,−4.3 → −2.8,2.1,−8 (62°) and −3.26,−6.8 → −2.6,2.4,−8, the blade faces pointed into the backing. Phones also omit alternate blades. In `rooms/sproutly.ts` the fronts now face the aisle, with shaded roots and lighter margins. Sprays of veined leaves on the backing fill the gaps at both resolutions. The blade tips stand out at the edges. The 25,339 fixed pieces, light atlas coordinates and lamps stayed in place. The new leaf normals require fresh light.

### Police

At 0,2.75 → .2,0,−.8 (62°) and following the learner from 0,1.7, a single linoleum finish covered the 12 × 10 m room. The supplied `maple/targets/police-door.jpg` shows wood beneath the navy counter. In `rooms/police.ts` I used the English 22 cm floorboards and oak tint at the original light density of 24. The existing wear and window shadows stayed in place. The joints continue beneath the mat and chairs on both tiers.

### Union Station

At −5.1,−4.64 → −6,1.2,−6.7 and talking to Walter from −6,−4.85, the brass speaking rings appeared unsupported. Each opening had 24 sides, each phone rim only 12. In `rooms/station.ts` all four panes now catch the hall at an angle, with two fine etched lines just above the hand slot. These borrow light from the brass rail. Giving the inner lip a darker colour retains all 24 sides on both tiers. The existing curves pass removes zero-area triangles from closed shapes.

## Verification

- I used REAL_EDITION=en for the sample server, EDITION=en and the edition hook for offline checks. The first pass included 10 views per room and three extra in Brightline, at 768 × 432 phone and 1024 × 576 computer. I checked the follow camera, the conversations with Emily, Tyler, Reyes and Walter, and close eye-level views. Repeat views included full frames and matched crops. For the station phone repeat I loaded only Walter and the learner. The etching stays below his badge in the talking camera.
- `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/check_plants.ts` fails on the original code and passes here. Measuring each flower from its own centre catches **816/816** inward faces before and **0/512** after. This replaces my first nearest-centre estimate of 806. At the broad row of each Sproutly blade, **1,500/1,500** became **0/1,500**.
- `check_ways.ts` returned ok for all four. `check_room.ts` found zero unsupported fixed pieces within 3 cm. The packed light rectangles and local coordinates, fixed positions and indices of police and station match their baselines before screen detail. The lamps, tall obstacles and route blockers match for all four.
- `npx tsc --noEmit -p . | grep -v audio` printed nothing. The five game modules grew by 2,102 bytes after separate esbuild minification. Gzipping each gives an estimated 925 extra bytes altogether. No new texture downloads or shader edits.

The table gives room triangles at open, including loose pieces, before guests and the learner. The highest frame counts I saw were 351,888 on phone and 660,240 on computer. Station totals include the screen detail pass. The station kit before that pass has 89,047 phone and 155,133 computer triangles, including faces the renderer discards. Police includes the same 76 additional triangles at open on both builds.

| Room | Phone before → after | Computer before → after |
| --- | ---: | ---: |
| Office | 120,761 → 120,271 | 144,187 → 137,809 |
| Sproutly | 159,684 → 159,684 | 337,434 → 337,434 |
| Police | 63,335 → 63,335 | 92,407 → 92,407 |
| Station | 88,647 → 86,064 | 155,117 → 148,455 |

## Left for follow-up

Looking steeply down past the police mat shows a stretched patch in the exterior street picture. It lies beyond the assigned interiors. The thin police lettering high on the far wall breaks up at entrance distance. It still reads on both tiers, so I left the sign alone. The living wall backing looks softer than the blades within a metre. The reverse-face test also sees the backs of some one-sided petal prints, curved leaf tips and thin trim. I found no visible hole in the repeat views.

## What looked sound

The four original conversation views kept the speaker in frame. Station departures, the bus stop and route boards, the drink machine, Sproutly’s test bench and the police report desk remained identifiable. The entry paths were clear. I left people, seats, tables, counters, doors, waypoints, signs’ wording and conversation props in place.

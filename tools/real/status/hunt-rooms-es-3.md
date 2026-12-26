no new light

# Puerto Colibrí · rooms-es-3

I followed the 50-minute assignment limit. Base `edb71bce7` from `git fetch origin realistic-sample` matches the remote branch. This checkout tracks only main by default, so I checked the fetched commit against `git ls-remote origin refs/heads/realistic-sample`. The round-one key numbers, museum prices, sunset times, chalk and library text are the starting point. I found no tomas.md.

## Repairs

- **Library loan desk** · Both arms went through the lid. In `src/game/real/rooms/biblioteca.ts` I turned just this loose laptop toward the seated librarian and slid it 3 cm closer to put the keys under her fingertips. I printed keys and a working page on both laptops. The person, chair and desk stay put. In the seated frame the far keys and screen were at 620 and 495 mm. They are now at 650 and 675 mm, in that order. The other desk stays at 619 and 679 mm. The new `tools/real/check_library_laptops.ts` fails before and passes after. I also probed 12 phone typing poses with the mesh from `check_folk.ts`, comparing arm triangle edges to the lid plane inside its 30 × 19 cm bounds. Each pose went from 79 crossing triangles to zero. The furthest reach was 636 mm, the lowest fingertips 565–627 mm ahead of the chair, inside the new 550–650 mm key area. The ordinary depth test alone missed this thin plane.
- **Museum entrance** · In `src/game/real/rooms/museum.ts` I removed the clear from `story`. The draw trace now shows a cream fill followed immediately by the original seven lines of dark text, with no erasure. The other headings still draw on their own empty areas of the sheet.
- **Hotel lounge and lift sofas** · In `src/game/real/rooms/hotel.ts` I retired the two books and posy sharing the drinks tray, and the cup inside the hat, using `putAway`. Their old light coordinates remain allocated. Downward rays from 54 cm through all three drink centres hit gloss and oak with no linen. The ray at (7.62, 2.78) hits only the hat's tule weave, with no cup.
- **Visitor book and leaflet fan** · In `src/game/real/rooms/visitor.ts` I kept both page curves, printed the guest book on them and filled the fore edges down to their cover at 14 mm. I added a nib and trim to the pen and the destinations to all five leaflets. The room now uses the same `curves` pass as the hotel to discard degenerate triangles at closed ends. The fixed digest matched on both tiers and counts fell to 108,928 and 192,407 before the lens and socket work.
- **Hotel easel** · The thin board in `hotel.ts` now has an oak back and three cut edges sharing its front's light. The short ray from (2.75, 1, 7) that passed through the centre now hits oak. `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_hotel.ts` checks this and all four table rays.
- **Visitor binoculars** · In `visitor.ts` I capped both ends of each barrel with dark glass, a rubber rim and the step from body to eyepiece. The four lenses and collars take the light of the counter. Both tiers build with finite attributes, unchanged light coordinates and fewer triangles than before.
- **Museum audio guides** · In `museum.ts` I printed a unit number and charge bars onto each of the seven existing screen rectangles on the rack. The room's picture sheet still ends at row 3,887 of 4,096. No new faces.
- **Library trolley, table and children's corner** · The uppermost flat books in reach now carry the same jackets as the new arrivals. The two nearly identical houses on the children's table are now a house and a sailboat, next to the bird. `biblioteca.ts` reuses existing top faces. The laptop check still passes, the sheet fits at 2,359 rows, and neither triangle total nor the fixed digest changed.
- **Hotel register and entrance** · The five blank key cards now borrow the hotel's sunset artwork, and the freestanding green book has its own catalogue jacket and a closed page edge. `hotel.ts` reuses `jacket` from `libros.ts`. The table check still passes, the digest is unchanged and the bird title reads “Aves de la selva” at the entrance.
- **Hotel pool window** · Looking over the towels, upright rails became diagonal streaks and a round lifebuoy was almost flat. The west panorama eye is at world x = −99.2 (hotel centre −87, half-width 11, offset 1.2). The far railing and ring are near x = −111.4 in `town/props.ts`. I tested the same window with the existing projection at 45, 12, 6 and 3.5 m. At 12 the ring is round, the far rails are upright and the pool stays in view. Shorter settings pull the deck across the scene. I changed only `views.left` in `hotel.ts`. The near fence still stretches on the ground part of the panorama.
- **Hotel card reader** · The phone view lost the entire keypad because all twelve keys were marked computer only in the generic reader. In `hotel.ts` I kept these particular keys on both tiers and put a card symbol on the blank screens of the reader and the unit behind it. The hotel still saves 684 triangles on phone and 1,336 on computer.
- **Visitor pendant** · In `visitor.ts` I extended the brass sockets on the 1.75 enamel and 1.25 wicker shades down over the top 10 mm of the bulb, using their existing light. The fixed-only support tool omits loose pieces. Running its same 3 cm test over both arrays drops the visitor count from one to zero.

## First look

I chose ten views per room on each tier, eleven in the museum to include both speakers. I used the Spanish sample with guests and the female learner, the game's follow and talk cameras, and close views at 1.65 m. The library has no speaker in its plan, so I used the new arrivals and reading chairs. Phone is 640 × 360 with the desk and conversations in portrait at 384 × 672. Computer is 832 × 468. These are software-rendered samples. I reviewed all 82 originals. I worked on rooms with completed captures while the other desktop views rendered separately.

### Biblioteca · 4/10

| View | /10 | What gives it away |
| --- | ---: | --- |
| Desk | 2 | Both wrists of the woman typing pass through the illuminated screen. A visitor sees the whole keyboard. |
| Cart | 5.5 | Featureless green book in front, the same reversed screen in the background. |
| Table | 6 | Blank white laptop display and a keyboard without keys. |
| Kids | 6.5 | Two very similar houses on the same table and a blank book beside them. |
| Shelf | 7.5 | Spines are varied but small titles break up from an angle. |
| Chair | 7.5 | Good impression in the cushion. Stark vacant wall around the socket. |
| Left | 7.5 | Two copies of the same pale cover flank Sabor. |
| Arrive | 8 | Three covers face the reader with convincing support and window shadows. |
| Door | 8 | The aisle, turquoise seats and tile mural are clear, including on phone. |
| Guide | 8.5 | Bird, type, ribbon and pencil are visible. Sunlight washes out a portion of the right page. |

At (3.43, 1.65, 2.53) looking at (3.65, 1.06, 4.1), the staff member sits at z = 4.5 but the desk laptop at z = 3.9 faces −Z. Its screen stands between her and the keys. The study-table laptop has the same yaw and a reader on the opposite side, so its direction is correct.

### Museo de la Costa Maya · 5/10

| View | /10 | What gives it away |
| --- | ---: | --- |
| Door | 4 | The cream sign by the stele has a pitch-black rectangle inside its frame. |
| Guides | 5.5 | Seven identical glowing white screens. The headphones give the rack its only clue. |
| Don Arturo | 7 | Strong light on one side of his face. |
| Desk | 7.5 | The till and staff are distinct. The edge of the desk hides part of the top in portrait. |
| Talk | 7.5 | Iván is clear. The learner covers some of the desk price sign. |
| Ticket | 7.5 | Cinema sign is distinct. A hard stack of strips sits behind it. |
| Jade | 7.5 | Dark joins in the mask. The glass edge crosses the caption from this angle. |
| Chac | 8 | Stone and lettering read. Soft detail around the nose. |
| Case | 8 | Green cut edges show the glass against the floor. The bowl and beads have weight. |
| Stairs | 8 | Step lighting and the sign for the show are clear, handrail quite thin. |
| Price | 8.5 | The admission categories and all prices fit, even on the small screen. |

The inset is the translated 84% × 94% area erased by `story` inside the Estela 9 picture. A trace of the draw call on the 210 × 269 picture confirmed a 176.4 × 252.86 clear after filling the cream background. The other two uses of `story` start on transparent wall overlays. I checked the 1,318 support warnings in the hall against the miniature's plinth. The recessed foot and top both meet at y = 0.08 with hidden faces omitted. For a diagnostic only, I closed the missing underside with one 2.20 × 1.50 m face at y = 0.08. All 1,318 warnings in 47 places dropped to zero. The 3 cm support check cannot bridge the 7 cm inset between the two side walls. I left the game's geometry alone.

### Hotel Mar Azul · 5.4/10

| View (both tiers) | /10 | What gives it away |
| --- | ---: | --- |
| Lounge | 4 | All three drinks cut through the books on the tray, with a second vase in the middle. |
| Lift sofas | 4 | Coffee shows through the crown of the woven hat. |
| Door | 5 | The right edge shows the easel legs and the man behind them through a missing board. |
| Register | 6 | Five blank strips on a wide patch of marble in front of the guest. |
| Entry table | 6 | An upright green book has no design on its cover. |
| Towels | 6.5 | White streaks cross the view of the pool. The basket is well lit. |
| Cards | 7 | The paper is recognisable. The terminal loses its coloured keys on a phone. |
| Easel from inside | 8 | All five times fit, including 18:10. The missing panel is only apparent from the other side. |
| Desk | 8 | The key rack and signage read clearly, though the extreme edges go out of frame in portrait. |
| Talk | 8.5 | Fernanda's face and hands are clear. The card edges disappear behind the learner. |

At eye height 1.65 m, from (−3.3, 1.45) towards (−5.7, 0.58, 2.4), the drinks start at y = 0.387. The books occupy 0.381–0.401 and 0.403–0.423. From (6.4, 1.3) towards (7.53, 0.81, 3.2) the cup and hat both start at 0.38, their centres just 10 cm apart inside a 17 cm brim. At spawn the easel's oak and its lettering both face away. The backing alone accounts for 70 rear hits with the print in `check_room.ts`. I checked enlarged crops of all three spots.

### Información Turística · 6/10

| View (both tiers) | /10 | What gives it away |
| --- | ---: | --- |
| Book | 4.5 | Plain linen arches away from the green cover. The pen looks like a cut stick. |
| Map | 5 | The binoculars are open half-pipes and five leaflets end in blank bars of colour. |
| Door | 7 | The green shade nearly touches the welcome. The chalk and coast times work. |
| Desk | 7.5 | Face, tiles, town map and posters separate well. Lamp edges nearly meet the letters overhead. |
| Model | 8 | Real streets, a tiny lighthouse, palm trees. From below the oversized pendant has a detached bulb. |
| Shelf | 7.5 | Convincing shadows inside. Three identical bins along the foot. |
| Shop | 7.5 | The animals have silhouettes, the hot sauce repeats along the top. |
| Stand | 8 | The postcard carousel and water dispenser read well against the window. |
| Exit | 8 | Street softer than the trim. Exit and mat are easy to find. |
| Talk | 8.5 | Don Chuy's glasses, hand and counter read well with the posters behind him. |

From (−0.48, 1.65, −2.25) both edges of the book show air underneath. From (0.72, 1.65, −2.18) the background shows through the lenses. The rubber tubes end without caps or glass. `check_room.ts` found one unsupported piece. The large pendant over the model at (−2, 1.5) has its bulb top at 2.76875 m and its socket bottom at 2.81 m. The 1.1-size counter shades do not have this gap.

## Second look

I repeated the affected angles on both tiers with the original field of view and baked light. For most small objects I removed the crowd from the repeat shots. The library comparison keeps the people to check their hands. The marks below are for repeated views. Other angles retain their initial scores. My overall marks now are **8/10** for each of the four rooms.

- Library desk **8.5** on both tiers. Study table **8**, cart **8**, children's corner **8**, chair **7.5**, field guide **8.5**, door **8**. The bird book and the three different drawings are visible. The study screen is still very bright from the aisle. From the visitor's side the lid now hides the hands. A second view at (4.57, 1.65, 3.79) shows both hands above the printed keys on the librarian's side.
- Museum entrance **8** and guides **8** on both tiers. The cream panel is legible again. From (5.05, 1.65, 3.04) all seven lines fit, with the original date and story intact. I could read all numbers 01–07. The price card **8.5** and Chac mool **8** still read as before.
- Hotel lounge **8**, lift sofas **8**, entrance **8**, easel **8**, register **7.5**, bird book **8**. Three cups stand clear, the hat has an uninterrupted crown, and the back of the sign is solid even at (2.98, 1.65, 7.81). I could read all five times from inside. Payment **8** now has twelve keys and a card symbol. Pool window **7.5** at 12 m on both tiers. I also looked through the next three panes. The ring and far fence hold from the centre of the room and the writing table.
- Visitor centre guest book **8** on both tiers, map and binoculars **8**, model **8**, desk **7.5**, entrance **7.5**. The cut edges sit on the cover, each leaflet has a destination, and the lenses catch a blue reflection. The far end of the fan extends beyond this close view. From (−0.44, 1.65, 1.82) looking up, the bulb is attached.

## Checks

`bash tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no output on the repaired tree. All four passed `check_ways.ts` under `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs`. For the hotel I also sampled Mark, Lucy and Pili with `check_folk.ts hotel --moments=24`. The largest counted contact was 2.8 mm for Mark's drink. I stopped that longer run after those three to prioritise the room pictures.

The 3 cm support test from `check_room.ts`, including `k.loose` and excluding retired pieces, now reports zero unsupported pieces in the library, hotel and visitor centre. For the museum I verified the model base separately as described above. The ordinary fixed-only run still misses the visitor centre sleeve and the underside of the model plinth.

I measured fixed vertices, indices, light coordinates and packed rectangles together with the plan, extra solids, interior walls, guests, lamps, glass and fans. Counts include the room's wear marks and loose objects. The digest is the first 20 hexadecimal digits of SHA-256 over those arrays before the display pass.

| Room | Digest before and after | Phone before → after | Computer before → after |
| --- | --- | ---: | ---: |
| hotel | 3500f0eaddfbc2906211 | 166,312 → 165,628 | 266,535 → 265,199 |
| visitor-center | a2616aabe0823568f396 | 115,250 → 109,244 | 204,864 → 192,919 |
| museum | c234a9bdb36a4fea48bc | 107,971 → 107,971 | 165,922 → 165,922 |
| library | 0d2d2a53576d09485702 | 59,910 → 59,910 | 105,814 → 105,814 |

Both builds of all four rooms produced finite attributes. Totals here are for the rooms alone. The most crowded frames in the initial walk included the hotel entrance at 426,297 triangles on phone and 1,015,044 on computer, below the 515,000 and 1,600,000 limits.

The five production files grow by 8,337 source bytes in total, about 2,993 bytes compressed when gzipped individually. This is a source comparison. I added no external files and kept the same shaders and resolution. Both new checks, `tools/real/check_library_laptops.ts` and `tools/real/check_hotel.ts`, pass with the Spanish edition hook. I reran both against the final code.

### Repeat the close checks

With the Spanish sample server on port 5211, use these phone views to check the main repairs. For the computer, drop `--phone`, set `w` to 832 and `h` to 468. Use the same cameras at `edb71bce7` for the comparison.

```bash
export REAL_PORT=5211 CHROME=/usr/bin/chromium
out=$(mktemp -d)
node tools/real/room.mjs "$out" library --phone --guests --hero=woman \
  '{"name":"desk","cam":[3.43,1.65,2.53],"look":[3.65,1.06,4.1],"fov":45,"hero":false,"w":640,"h":360}' \
  '{"name":"wrists","cam":[4.57,1.65,3.79],"look":[3.86,0.908,3.98],"fov":37,"hero":false,"w":640,"h":360}'
node tools/real/room.mjs "$out" museum --phone \
  '{"name":"door","at":[0,8.4],"yaw":3.141592653589793,"rot":3.141592653589793,"w":640,"h":360}' \
  '{"name":"estela","cam":[5.05,1.65,3.04],"look":[5.03,1.38,1.93],"fov":40,"hero":false,"w":640,"h":360}' \
  '{"name":"guide","cam":[-8.36,1.65,4.55],"look":[-8.51,1.21,3.5],"fov":35,"hero":false,"w":640,"h":360}'
node tools/real/room.mjs "$out" hotel --phone \
  '{"name":"lounge","cam":[-3.3,1.65,1.45],"look":[-5.7,0.58,2.4],"fov":45,"hero":false,"w":640,"h":360}' \
  '{"name":"lift","cam":[6.4,1.65,1.3],"look":[7.53,0.81,3.2],"fov":45,"hero":false,"w":640,"h":360}' \
  '{"name":"towels","cam":[-8.7,1.65,-1.7],"look":[-10.45,1.15,-2.75],"fov":45,"hero":false,"w":640,"h":360}'
node tools/real/room.mjs "$out" visitor-center --phone \
  '{"name":"book","cam":[-0.48,1.65,-2.25],"look":[-0.6,1.12,-3.05],"fov":35,"hero":false,"w":640,"h":360}' \
  '{"name":"map","cam":[0.72,1.65,-2.18],"look":[0.61,1.13,-3.28],"fov":45,"hero":false,"w":640,"h":360}' \
  '{"name":"bulb","cam":[-0.44,1.65,1.82],"look":[-2,2.77,1.5],"fov":28,"hero":false,"w":640,"h":360}'
```

## Left open

- **Don Arturo, 7/10**. In the museum conversation from (−5.3, 1.7), yaw 2.62, one side of his forehead catches an unusually bright highlight. This is the one view still under 7.5. I left his face and position to the character team and found no misplaced lamp to justify new light.
- **Pool fence**. The nearest rails still stretch where a single panorama projects them across the paving. Moving the projection closer pulled the far railing and the pool out of place.
- **Museum till**. I checked for the hotel reader elsewhere. The tourist office uses a different reader and already has keys on phone. The museum shares the hotel's simplified reader. The device is only a few pixels wide in the portrait desk shot. Its twelve physical keys are omitted on phone and restoring all those boxes here would push this room above its original triangle count. I left this one alone.
- **Smaller details**. From the visitor centre door the welcome almost meets a pendant, but the letters clear it at the desk. The hot sauce bottles repeat. Some narrow library spines break up at an oblique angle. I left the fittings, shelves and bottle shapes in place to preserve the light and the triangle budget.

## Sound

The hotel keys 207, 305, 412 and 518 and the 18:10 sunset remain in place. The museum ticket sign and the four categories on the price card still read correctly, including free admission for children under 12 and the $50 audio guide. The visitor centre still gives high tide at 11:20 and daylight from 7:00 to 18:10. Its model, postcard stand and exit are distinct. The library's field guide, bookmark, tile mural and reading aisle hold up at phone size. I kept all four plans, speakers, seats, counters, doors, conversations and routes unchanged.

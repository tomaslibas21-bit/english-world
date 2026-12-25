# Puerto Colibrí and Maple Harbor · The shared garage

25 December 2026 · [First walk and scoring scale](WALK-cars.md)

The largest change is in how a person fits a car. Watch the [sedan entry before](out/c0-sedan/0027-e.jpg) and [after](out/c6-sedan/0027-e.jpg). The arm now comes through the opening, the head ducks away from the windscreen post and the chrome below the window leaves with the door. In the first revision [that strip still crossed his shirt](out/c5-sedan/0027-e.jpg).

## Marks at play speed and up close

These are my visual judgements. The first and last columns of pictures use matching cameras. Traffic sometimes changes the path during the same sequence of keys.

| Area | First walk | Last look | What I judged |
| --- | ---: | ---: | --- |
| People in the cars | [5.0](out/c0-front-m/0119-w.jpg) | [8.2](out/c3-front-m/0119-w.jpg) | The driver stays visible. Both grips follow the rim. [Backing up](out/c4-back/0289-s.jpg), he turns and puts his free hand on the other seat. |
| Getting in and out | [5.0](out/c0-sedan/0139-e.jpg) | [7.6](out/c6-sedan/0139-e.jpg) | Better reach past the pillar and time to bring the second leg in. The door can still start moving before the hand reaches it. |
| Camera | [5.8](out/c0-road/0300-w.jpg) | [7.8](out/c5-road/0300-w.jpg) | The camera stays above the boot through the sharp bend and looks farther down in reverse. [Upright on a phone](out/c6-road-m/0210-w.jpg). |
| Wheels and road contact | [5.9](out/c0-street/pickup-a1.jpg) | [8.0](out/c6-street/pickup-a1.jpg) | Tread, a scuffed shoulder, tyre lettering and a more legible contact patch. The outside wheel travels farther in a turn. |
| Shapes up close | [6.5](out/c0-street/pickup-a3.jpg) | [7.5](out/c6-street/pickup-a3.jpg) | The low-detail grille holds together. The upper window trim, lamps and seals help describe the shape. A few mirrors and window corners still have straight facets. |
| Paint and glass | [6.3](out/c0-street/lamp.jpg) | [8.0](out/c6-street/lamp.jpg) | Deeper light bowls, lens fluting, darker panel gaps and a small amount of dirt down low. [View through the glass](out/c6-street/pickup-cabin.jpg). |
| Inside | [6.3](out/c0-taxi/0024-t.jpg) | [7.8](out/c4-taxi/0024-t.jpg) | The taxi seats have shape in shade. Rigo can gesture between the headrests. [Upright mirror view](out/c3-taxi-m/0168-t.jpg). |
| Traffic | [6.6](out/c0-taxi/0336-t.jpg) | [7.7](out/c4-taxi/0336-t.jpg) | Signs read through the traffic. Passengers look around and drivers look into bends. The bus doors still stay shut. |
| Movement | [7.0](out/c0-road/0100-w.jpg) | [8.0](out/c4-stop/0160-b.jpg) | The body loads the front springs and comes back to level. Compare [before braking](out/c4-stop/0140-w.jpg), [settled](out/c4-stop/0190-b.jpg) and [reverse](out/c4-stop/0230-s.jpg). |

## What changed and what I checked

- **Hands and seats.** A short hand-over-hand motion keeps the driver within reach at full lock. The line that clears people from the camera now excludes the driver. Don Rigo uses the hand nearest the middle of the car. [Taxi before](out/c0-taxi/) and [after](out/c4-taxi/), including the mirror. The learner still drives. Rigo's lines are unchanged.
- **Doors.** The same hinge and opening angle guide the arm and the door. The driver steps behind the sweep, ducks towards the middle and lifts the inside arm over the rim. The high vans and lorries now pivot at the front of the door above the wheel arch. The open car has a separate path over the side, including the heel and elbow. See [the open car](out/c5-hop/), [saloon](out/c6-sedan/) and [high cab](out/c5-truck/).
- **Contact checks.** [The steering test](check-cars.mjs) exercises 225 time steps per driver, model and tier, including both locks and reverse. Closed grips missed the rim centreline by less than 1 mm. A hand deliberately changing grip is excluded. It also checks inside and outside wheel angles and travel both forwards and backwards. [Measurements by model](check-cars.txt).
- **Clearances.** [The entry test](clearance-cars.mjs) moves both skeletons from a neutral stand on the left through 101 poses for eight body shapes on each tier. It compares joint spheres with the loaded door, side and upper body panels and samples the arms and legs against the steering rim. [The closest gaps](clearance-cars.txt) are small, down to 1 mm at the compact's wheel. This is a check of one approach per body, with approximate body thickness. It cannot certify every finger, strand of hair, fold of cloth, seat contact or approach from the other side.
- **Surfaces.** The changes use existing vertices, spare picture coordinates and space in the existing generated texture. Seals follow the edges of the individual panes. The tread and lens relief come from shading. The fixed and moving parts share the same paint. No new car models, badges, image files or libraries are downloaded.
- **Ride.** The tyre samples the edge of a kerb, the springs resist the end of their travel and lateral load keeps its sign in reverse. Tracks and shade follow the turned car. [Kerb](out/c5-kerb/), [first metres and turn](out/c5-road/), [stop and reverse](out/c4-stop/). In the side film the car slows from 9.8 m/s to rest. In the separate [spring tests](springs-cars.txt), the nose dipped 2.3° in the stop and the suspension moved about 3.5 cm out and 4.8 cm in over the speed bump. A square step can still give a very sharp kick.
- **Street.** The sample traffic uses the change in heading and speed to steer and light its lamps. Unseen riders no longer leave empty drawing slots. The garage stays shared by the two realistic editions. The game still decides speeds, stopping places, collisions and routes.
- **Coverage.** [Computer street](out/c6-street/) and [phone street](out/c6-street-m/) cover parked cars at nominal 1, 3 and 8 m, windows and passing traffic. The [30 shape sheets](shape-cars/) cover all 15 models at those distances in direct and diffuse light. They are separate mesh inspections with simple lighting. The actual street cannot place every vehicle in both lights. The play captures are from the Spanish town. I did not run a separate English street pass.
- **Camera.** Reverse lifts the view and shortens the look ahead. On impact the camera turns at a bounded speed. The framing follows the nearest end of the car. A raised phone camera used to [look straight into a striped awning](out/c5-road-m/0296-wa.jpg). The sight line widens across the car as the camera comes close. [The direct test](out/c6-awning/) starts beneath the police station awning. In that tight spot the camera can still swing to one side.

## Cost

| Measure | Phone | Computer |
| --- | ---: | ---: |
| Highest detail, per car, before and after | 15,482–22,229 triangles | 44,744–58,592 triangles |
| Highest measured street frame after the changes | [444,801](out/c2-street-m/log.txt) | [1,312,351](out/c2-street/log.txt) |
| Highest recorded driving view in the last rounds | [377,939](out/c4-van/log.txt) | [1,401,193](out/c4-taxi/log.txt) |
| Limits for a whole picture | 515,000 | 1,600,000 |
| Warm assembly before → after, median | 0.787 → 0.166 ms | 0.597 → 0.159 ms |
| Warm assembly after, 90th percentile | 0.262 ms | 0.199 ms |
| Estimated extra download | 4.2 KB | 4.2 KB |

The [garage measurements](check-cars.txt) count all visible, colour-writing parts of a complete near car. Assembly times use 45 calls to `make` per tier in Node with loaded packs and a stub canvas. They exclude loading, texture drawing, the graphics card and rendering. Caching the fixed light, wheel and trim data per shape avoids repeated scans. Timings on this shared machine vary. I minified the changed TypeScript files with the project's esbuild and compared gzip sizes with the starting revision. This estimates the shared script increase. There are zero extra asset bytes.

For streets I used the capture service's scene counts. For driving I temporarily counted the triangles drawn by the game camera in the renderer. Look for `THREE driving view` in the logs. The ordinary drive counter can show just the two triangles of the final screen pass. These counts exclude separate shadow maps and interface passes. The temporary counter is removed. The recorded views cover a sample of possible traffic, people and camera combinations.

On computer an early [rear view](out/c2-back/log.txt) drew 2,543,827 triangles. Reusing the town's existing visibility checks for small squares brought it to [1,792,065](out/c3-back/log.txt). Using the distant western scenery until about 100 m from the western area brought the [repeat](out/c4-back/log.txt) to 1,375,472. This also changes when computer walkers see the full western scenery. No objects were moved and the light maps stayed in place.

I ran the project TypeScript check. Filtering out audio left no diagnostics. The existing missing `public/audio-v2/manifest.json` in `tests/barista.test.ts` still appears in the unfiltered run.

## With another day

I would start with the hands on the handles and the last few centimetres of the taller cab climb. I would test entries from both sides with the actual moving hair, clothes, hands and seat surfaces. Then I would measure a sustained taxi run and a busy junction on an iPhone 13 Pro Max and a slower phone, watching frame time and temperature. The phone captures here use the phone renderer on the capture machine.

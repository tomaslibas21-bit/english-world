# Review 20: what all pictures have in common (24 Dec, 22:35)

An art director measured eight pictures as the player sees them while walking (side street, market hall, square, beach, museum, park, café, hotel) against ordinary play in the best realistic open-world game of 2026: 6.1, 5.9, 6.2, 5.2, 6.6, 5.3, 5.6, 5.5; the whole 5.8.
"The biggest giveaway is the difference in quality between the surroundings and the people in them. The second is where the detail sits: asphalt, leaves and distant houses hold enormous amounts of fine contrast, skin, cloth and large walls little."
Not to be followed: his thicker haze (22 % at 100 m) and a new tone curve: ours are measured on photographs of the same places. Rules: `../WORKING.md`. How light falls on people in rooms and streets (his first point) is being done by the chat that writes these lines.
Look at the same eight places before and after: `node tools/real/tour.mjs OUT town-side-street,town-market,town-square,town-beach,town-museum,town-park,room-sunny-cup,room-hotel` (or in your own words with `game_shots.mjs`), and at the phone version.

## A. Calm ground and walls (`surfaces.ts`, `materials.ts`, `town/patina.ts`)

- **Grain**: the asphalt looks like sandpaper, as much in the shade as in the sun. Measured: brightness against itself blurred by 1 point (RMS, 0 to 255): side street 7.6, market road in the sun 7.3, in the shade 7.1; wanted 3.5 to 4.8 in the sun, 2.5 to 4 in the shade. Fine contrast of the asphalt's colour down by half, the paving's fine relief by a third,
  both fading out between 6 and 20 m; cracks, repairs, tyre marks and painted lines stay. Walk slowly over it: nothing may sparkle.
- **Large variation instead**: over 2 to 8 m: bleached, damp, repaired, worn tracks (asphalt ±10 to 15 %, tracks 8 to 14 % darker and smoother, concrete ±6 to 10, plaster ±4 to 8), over 0.15 to 0.8 m single stones and patches. Blur a screenshot by 6 points: one must still see broad wear and repairs. In front of the museum no group of
  damaged stones may come back within 10 m. Roughness varies with it, not only colour. Kerbs with an edge of 1 to 2 cm that isn't sharp.

## B. Plants in the light (`green/look.ts`, `green/leaves.ts`, `green/pictures.ts`)

- Tree tops are hundreds of sharp, bright single shapes (park: 21 by the same measure; wanted 12 to 16). Leaves' normals 35 to 55 % towards the crown's own round shape, so that a tree has a light side, a dark side and depth; inside the crown 0.55 to 0.75 of the sky's light, outside 0.9 to 1; roughness 0.58 to 0.76.
- Seen against the sun leaves glow (18 to 32 % of the light comes through, tinted 0.75, 1.0, 0.42), seen with it they are matt. ±8 % brightness and ±3° of hue from plant to plant; yellow green 8 to 12 % less strong. Between 8 and 28 m single leaves melt into groups.
- Bushes must not be as loud as flowers and people. Phones: no more triangles, no more pictures per material (16 is the limit of many cards).

## C. The interface steps back while one walks (`ui/`, computers; phones: only what is said)

The map (170 points across) and nine round buttons lie over the picture all the time, like on a touch screen; a hint's box covers 7 % of the picture and the player herself. In the realistic look on computers: map 124 to 132 points at 720; the buttons fade away 2 s after the mouse last moved or a key other than walking was pressed (to 0 within 400 ms) and are back within
150 ms at any mouse movement, at a key, when a button has the keyboard's focus, or when something new waits behind one of them (a dot stays); hints: lower left, at most 290 × 64, 6 s, then small (they can be opened again), never over the player; the task's pill 45 % black; over people only the name of the one in front, the rest once one talks. Everything stays reachable by keyboard
and for people over 40: letters not smaller than now. The normal look of the game stays exactly as it is. On phones: hints never over the player, buttons 20 % more see-through while the thumb walks.

## D. Nothing stays half dissolved; clean fine edges (`melt.ts`, `folk.ts`, `stage.ts` `EVEN`, cables, spokes, fronds, hair ends)

- A guest at the hotel's reception stands there like a sieve, although nobody moves: the change from one version of a person or thing to another must run by time (150 to 250 ms) and then be over, never stay in between because of a distance. Same for whoever is hidden near the camera: wholly there or wholly gone.
- Bicycle spokes, wires, palm fronds, papel picado and hair ends break into dots: never thinner than a point (fainter instead), pictures of leaves with their coverage kept in the smaller sizes. Ten seconds of slow turning beside the square's bicycles: no spoke comes and goes.

## E. Glass and polish (`materials.ts` glass, `rooms/mirrors.ts`, `town/fittings.ts`)

- The market hall's window is a cloudy brown sheet; many windows are dark and don't change as one walks by. Clean glass roughness 0.06 to 0.12, old shop glass 0.13 to 0.23, 4 % seen straight on, much more at a slant; behind it the room, on it the houses, trees and sky across the street, moving with the one who walks.
- Polished floors 0.25 to 0.40: windows and lamps lie on them as long soft streaks, wider the rougher; glazed tiles 0.22 to 0.35; painted metal 0.30 to 0.50; the coconuts on the beach look lacquered: 0.48 to 0.68 with fibres.

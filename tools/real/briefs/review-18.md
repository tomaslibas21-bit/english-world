# Review 18: driving and the taxi, 778 pictures looked at one by one (24 Dec, 22:00)

An art director went through three films (behind the car as while playing, from in front of the car, in the taxi), measured against the best open-world games of 2026:
getting in 2.5 · weight of the car 2.5 · camera 3 · paint, chrome, glass 5.5 · driver, hands, hair 3 · tyres on the road, shade 4.5 · smoke, lamps 3 · the street that goes by 5 · the taxi's
shots 2.5 (seen without the words on the screen: they need the dark strip at the top left, so some of the ceiling is on purpose) · faces in the taxi 3.5.
"The convertible appears to be translated and rotated across the street; wheels, suspension and driver give too little evidence of the forces that move it."

The owner is Tomas, a language teacher: "GTA 6 style", "very polished and natural". Rules: `../WORKING.md`, `../README.md`; what exists: `status/drive.md`, `status/garage.md`,
`status/riders.md`. The game's own rules, places and speeds stay as they are (also: how the car turns on the spot after it has hit something); you draw them, and what you draw may lag, lean and
swing. **The same drive again for a comparison**: `WHO=woman CAR=park DO="n4 e30 w110 wa28 w70 wd28 w50" RANGES=4-320 UI=0 node tools/real/drive.mjs OUT`; from in front:
`BY="6.5,2.2,1.6,38"`; in the taxi: `CAR=taxi DO="n4 t260"` (and once with `UI=1`: the words must not lie on a face). Photographs of the same moments: `targets/drive-*.jpg` (as they come in).
Three jobs side by side; each says in NEWS which files it holds.

## A. Driving 1: the forces (`drive/stance.ts`, `drive/fleet.ts`, `cars/seat.ts`, `cars/fingers.ts`)

- **Springs one can see**: setting off: the back sinks 2 to 3.5 cm, the nose comes up 1.5 to 2.5°; braking: the nose dives 2.5 to 4° (3.5 to 5.5 cm in front), comes back once and rests after
  450 to 650 ms; a bend: 2 to 3.5° outwards, the outer springs in; paving: 3 to 8 mm at the wheels, 1 to 3 mm at the body, no two wheels alike; a tope: front axle up and down, then the back one,
  each with its own swing (at 5 m/s 550 ms later), the wheels stay on it. She gets in: the car sinks 1.2 to 1.8 cm on her side as her weight comes.
- **Steering**: front wheels turn with the way the car really takes (inner one a little more), 0.48 s from the middle to the stop, 0.65 s back; now they are straight again long before the car is.
  Wheels roll by the way they go: valve, letters on the tyre's side, a hubcap that isn't the same all round, so that one sees it.
- **The driver**: hands at 9 and 3, palms on the wheel (within 5 mm), fingers round a rim of 3 to 3.6 cm, elbows 105 to 130°, shoulders 2 to 3.5 cm lower than now, back 12 to 16° from upright; more
  than 100° of steering: one hand lets go (100 ms), travels (220 to 300 ms), takes hold again (100 ms). Now both arms are straight and both hands meet at the top. Setting off: chest 1.5 to 2.5 cm back;
  braking: 3 to 5.5 cm forward; a bend: head and chest 2 to 4° outwards; eyes lead by 100 ms, then the head 12 to 22° into the bend; a tope: the head 70 to 110 ms after the car.
- **Hair and shirt in the wind of an open car**: at 30 km/h tips 5 to 9 cm back and 1 to 3 cm to the sides, 0.6 to 1.2 Hz, a finer flutter over it; now her hair stands still.

## B. Driving 2: getting in, and nothing that vanishes in sight (`cars/hop.ts`, `drive/chase.ts`, `drive/effects.ts`, `view.ts`, `drive/walkers.ts`)

- **Over the door** (`targets/drive-in.jpg`): the outer foot plants 20 to 28 cm from the door (0 to 180 ms), both hands on the door's top, hips down 9 cm, chest 22° forward (to 360), push (to 580), the front foot goes
  over the door with 7 cm to spare and the hips with 5 (to 820), the hips turn 65 to 85° to the front, the other foot over with 6 to 9 cm while one hand holds (to 1300), hips into the seat, both feet into the
  footwell (to 1540), the seat gives 2 cm, chest 5° forward, then back, hands to the wheel, eyes ahead (to 1850). Hands don't slide on the door (8 mm at most), neither leg nor hips go through it. The game gives it half
  a second: let the picture take longer while the car waits (the car sets off only when she sits: today it drives while she still stands on the door), and the same for the way out.
- **People who turn into dots and vanish** (in front of the police station, by the flower bed as she gets in, at the café): nobody within 25 m who is not between the camera and the learner may fade; whoever is in the way
  fades as a whole, with what they hold and ride, over 200 ms, never as a chess board. **A turquoise scooter was gone for four pictures while its rider sat in the air** (walking film, 18.5 s: town, by the café): scooter,
  rider, helmet and box are one thing.
- **Camera**: never inside another car (first 0.3 s, as a car goes by while one gets in), never a palm's trunk across the whole picture: a ball of 23 cm on its way, trunks and lamp posts included; if more than a quarter of the
  car would be hidden, go 12°, 24° or 36° round, over 350 to 500 ms. (The jump of 50 points when a car sets off is gone since 21:55.)
- **Brake lamps** flash for one picture (4.8 s): on from 0.08, off below 0.04, at least 120 ms, soft in 60 to 90 and out 90 to 140 ms; a deep red with a bright heart, not a flat coral disc.
- **Smoke**: on dry paving ordinary braking makes none. Now a round grey ball sits under the bumper. Tyres smoke only when they really slide (120 ms or more): flat, torn, 2 to 4.5 cm growing to 10 to 18, gone after 250 to 550 ms.

## C. Driving 3: how a car is built, and the taxi's inside (`tools/real/cars.py`, `cars/paint.ts`, `drive/talk.ts`)

- **Body**: gaps of doors, bonnet, boot 3 to 5 mm wide and 6 to 10 deep (now hardly seen: the side is one pink sheet); edges with a small round; trim that isn't all one thickness; wipers, a door handle, a lock, a mirror with a foot.
- **Lamps**: a bowl with a reflector, ribbed glass, a bulb; now blue-grey mirrors. Tail lamps: chrome ring, red glass, something behind it. **Grille** 2.5 to 4.5 cm deep with the dark radiator behind it. **Chrome**: roughness 0.13 to 0.22,
  a little uneven, mirrors street, sky and road, no white bar that runs along the bumper. **Windscreen** with an edge, a faint green, clear enough to see her face; rubber seals 9 to 14 mm.
- **Seats** (convertible and taxi): piping, seams, creases, wear, a hollow where somebody sits; the taxi's headrests are smooth grey pillows now. Visor and its pin: the edge is a torn polygon, two rods point into the air.
- **On the road**: under the whole car one black patch now: four dark spots where the tyres stand (21 × 13 cm), soft shade round each wheel, a light one in the middle; tyres flat below by 7 to 12 mm and round to the side.
- **The taxi as a film** (`drive/talk.ts`): eyes at 35 to 42 % from the top beside the words, not at half height; no shot longer than 2.5 s without something that moves; the mirror whole in the picture, Don Rigo's face in two thirds of
  it; whoever speaks is sharp, the other soft but readable; the learner answers with a look and a word; the beads swing 1 to 3°, 5 to 9° in bends; the street outside goes by while the car drives (blur 3 to 5 points at 540, not a fog).
  Soft light from the windows under the brim of his cap (one stop more under the eyes, no hard line across both cheeks), his gesturing hand beside the headrest, not behind it. Don Rigo himself (face, skin, hair, how he speaks) belongs to
  the owner's own chat about the townspeople: here only light, camera, seats and what goes by.

## What the photographs say, in numbers (same moments, `targets/drive-*.jpg`; colours as they are on the screen)

- **Paint**: door (123,38,83) → (160,55,92); boot (128,47,84) → (178,59,102), its top (152,125,173) → (209,141,197); bonnet (140,111,149) → (186,96,119): less blue sky in it, more pink, with trees and houses in it (light and dark between 107 and
  162, now 112 to 138); seen from the side (147,52,78) → (187,58,89), the back deck not white (224,176,185) → (228,112,152) but with palm leaves mirrored in it. Metal 0.25, roughness 0.28, lacquer 1.0 with 0.09.
- **Seats**: (113,110,113) → (195,190,184), in the shade (67,45,40) → (142,118,102): cream leather, not grey; cushions 12 to 16 cm wide, piping 0.5 cm, roughness 0.45 to 0.55. **Folded roof** (98,90,93) → (175,154,138), folds 3 to 6 cm deep, two straps.
- **Lamps**: front 16 to 18 cm across, the bowl 6 to 8 cm deep, ribbed, with bulb and chrome ring, a quarter lighter; back (95,34,48) → (112,6,8). **Grille** (17,26,46) → (26,26,30), bars 0.8 to 1.2 cm. **Bumper** lights 150 to 162 → 197 to 203, two upright guards of 4 to 5 cm.
- **Windscreen**: no blue-grey veil: lets 92 % through; a mirror of 20 × 6 cm in the middle; the driver's cheek behind it (113,98,108) → (156,98,79).
- **Her**: skin at the knee (148,97,82) → (183,131,102); hair in 20 to 30 locks, tips 10 to 22 cm back while driving, 3 to 5 cm off the cheeks; hands at half past nine and half past two, in the bend one at one o'clock and one at seven, wheel 37 to 39 cm, rim 3 cm;
  sitting on the door: the palm 5 cm further out round its edge, fingers bent 35 to 55°, hips 3 to 5 cm lower, chest 8° forward.
- **Under the car** (19,19,20) → (11,11,11), its darkest spot (6,4,4), soft over 10 to 20 cm; tyres 1.2 to 1.6 cm flat; from behind 5 to 7 cm more of the back tyres below the bumper; whitewalls a quarter to a third lighter, black outside them; hubcaps 2 to 3 cm deep.
- **Street**: paving in the shade darker (107,100,107) → (72,72,83), in the sun lighter (133,119,115) → (163,141,133), stones ±8 % apart; crossing's paint (134,127,132) → (170,169,180); the orange house (127,75,61) → (184,97,67); the sea (126,160,191) → (55,133,175).

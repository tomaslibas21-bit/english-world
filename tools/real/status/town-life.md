# Small life: the animals (24 Dec)

Two more notes belong to it: `town-life-airs.md` (wind, smoke, water, kite) and `town-life-wheels.md` (bread man, bicycle, scooter, rowing boat).
Code: `src/game/real/life/`: `life.ts` (lets the parts in one after the other once the town stands), `animals.ts` (who is drawn), `pets.ts` (dogs, cats), `flocks.ts` (birds),
`sands.ts` (iguanas, crabs, butterflies), `yard.ts` (free ground, going on foot, voices); how they move: `legs.ts` (four legs), `wings.ts`, `crawl.ts`; how they are drawn: `zoo.ts`; their colours: `kinds.ts`.
Shapes: `python3 tools/real/life.py public/real [name,name]` (some seconds an animal; `life_kit.py`, `life_dog.py`, `life_cat.py`, `life_birds.py`, `life_crawl.py`) writes `life.bin` and, for phones, `life-s.bin`.

Who lives where
| Who | Where | What they do |
|---|---|---|
| Dogs | asleep on the square (36.6, -34.7), rolled up at the taxi stand (119, -0.4), southern street (-51, 45.6); one free on promenade and beach (x -14 to 48); one on a lead with somebody on the promenade | the sleepers lift their heads when one comes; the free one trots, sniffs, sits, and comes to you, looks up and wags; the one on the lead keeps up, sniffs, sits when its walker stops |
| Cats | sea wall (-4.6, -66.3) and (18 to 33, -66.3), café (-49, -0.4), market (-57, -47), square (41.6, -21) | lie, sit, wash, sleep, watch you; run off when somebody runs at them |
| Pigeons | the square, two groups | walk with nodding heads, peck, preen; fly up together when one comes too near, once round the square, land elsewhere |
| Grackles | café tables, taco side of avenida Juárez | the same, a little bolder |
| Gulls | wet sand x 8 to 16; six over the beach | walk, look about, fly off along the water; the others circle and glide |
| Pelicans | El Muelle's posts (-19.6, -83.9), (-19.6, -77.3), (-40.4, -80.5); a line of five low over the sea every half minute or so | dry their wings, preen; the line strikes its wings one after the other |
| Iguanas | sea wall x 4 to 15, -63 to -50, 40 to 57; the pond's rim | sun themselves, nod, run along the wall when one comes near |
| Crabs | sand x -14 to 48, z -68 to -71 | sideways round their holes, into them when one comes within 2.6 m, look out again after a while |
| Butterflies | round flowering bushes within 17 m of you | from flower to flower, sit and open and close their wings |

How it is made
- Bodies out of round pieces that flow into each other, with bones; feathers, ears, spines and whiskers are single leaves. Hair (dogs and cats, computers, closer than 4 m): 9 to 14 thin skins, one above the other, that hold only dots.
- One drawing for each kind and fineness. Only what is in the picture is bent into its pose. 0.05 to 0.5 ms a frame for all of them (this slow machine).
- Their shade near you is made of the coarsest shapes; under each lies a soft dark patch.
- They are heard through `sound/noisy.ts` (`Voice` in `yard.ts`): wings, coos, grackles, gulls, a bark, a mew.
- Triangles (near, middle, far): dog 9,900 / 3,500 / 740, cat 8,600 / 2,700 / 560, pigeon 3,400 / 900 / 430, iguana 7,600 / 1,900 / 480; a dog or cat closer than 4 m has 80,000 to 140,000 more for its hair (computers only, two at most). Phones start with the middle one.
- Downloads: 720 kB (computers), 206 kB (phones), after the town is up.

How to look: `node tools/real/life.mjs OUT '{"who":"cat","name":"a","from":60,"set":{"sit":1}}'` (an empty street, seconds; what can be set: `Pose`, `Fly`, `Creep`), `node tools/real/life_town.mjs OUT '{"name":"a","of":"iguana","n":0}'` (where they live).

Checked in the game itself on a phone's size (square, promenade, beach): the pigeons go up, the dog comes, sits and looks at you, no errors. Without a graphics card the game only starts in good time in a small window (390 x 560: two minutes; larger ones crash the page).

Open
- Black dots, a few points wide, come and go on the horizon in the computer's picture (sea, `Film`): not from here (they are there without the small life), found while looking at the birds. For whoever does "distance, sky, sea".

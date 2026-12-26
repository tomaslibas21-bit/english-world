# Maple Harbor indoors

Use this with PLAN.md. Look at `targets/ID-door.jpg`, `today/ID-door.jpg` and `old/ID.jpg` side by side. The target sets the light, materials and mood. The game decides what a learner needs to see, where everyone sits and what words and prices they read. Keep useful furniture. Leave people, their things in their hands, their places and the plan alone.

## One room in an hour

1. **0–8 minutes.** Find the file in `src/game/real/rooms/index.ts`. Check the situation in `src/content/situations`, the English room in `src/game/world/interiors.ts`, and `src/game/real/rooms/plans.json`. Save the phone count with `node --import tsx tools/real/weigh_room.ts ID 12` without the edition hook.
2. **8–12.** Run `node tools/real/maple/own.mjs rooms/FILE.ts` at the root. Edit only `src/editions/en/game/real/rooms/FILE.ts`. Imports of shared files start at `@/game/real/`. New files beside this kit use relative paths. If a running sample page saw the base file before the copy existed, `touch tsconfig.json` once refreshes Vite's imports without editing the config. Check the triangle count in log.txt.
3. **12–25.** First change the floor, wall finish, fabric, paint, picture callbacks, board words and labels. Keep dimensions, order, light densities and lamps where possible. If an arch or a palm lamp gives away the old town, use the rectangular opening and pendant below. Record the need for a fresh bake.
4. **25–40.** Stand at the counter. Dress what is near the eye with the food, small signs, flowers and pottery that belong there. Check English on the small things too. One plant, painting or chart that suits the business is usually enough.
5. **40–50.** Request pictures. Put one JSON file per room and tier under `shots/ask/`, for example `cafe-a.json`. Open the pictures in `shots/out/cafe-a/` after `done.txt`. Check log.txt too. For the target use the plan's spawn x and z + .5, height 1.75, looking at [0,1.3,-d/2], fov 64. Also try 1.6 m high, 1–2 m from the counter, the talk and looking back at the exit. Add `"phone":true` for the phone tier.

```json
{"kind":"room","id":"sunny-cup","size":"1920x1080","shots":[{"name":"door","cam":[0,1.75,4.9],"look":[0,1.3,-6],"fov":64},{"name":"counter","cam":[1.2,1.6,-1.6],"look":[1.2,1.25,-5],"fov":55}],"guests":true,"raw":true}
```

6. **50–60.** Improve the worst thing in the pictures and look again. Run the following from the root. Run the type check under the machine's heavy job lock. Report before and after counts, pictures, and any light that needs baking. Leave the changes uncommitted.

```sh
EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/weigh_room.ts ID 12
EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room.ts ID
npx tsc --noEmit -p . | grep -v audio
```

For the handoff, name any room with changed fixed shapes. The baker defaults to the shared folder, so whoever runs it must set `OUT=public/real-en/rooms` and use shapes from the English build. Check all three outputs for the room, `ID.webp`, `ID-s.webp` and `ID-f.webp`. They light the full room, the phone version and the people. Request another set of pictures with `"raw":false` and check for `lit true` in log.txt.

## Coordinates and paint

Here `R` is the RoomSet in `build(R)`, `k = R.k`, distances are metres, turns are radians. A prop at `x,y,z` sits **on** y. A wall piece faces +z. Inside `R.wall("left", (k,len)=>{…})`, x starts on your left as you look at the wall and z comes towards you. For windows and doors call from the room itself. Use `k.at(x,y,z,turn,()=>{…},scale)` for a group.

`build` is written `*build(R)` with a `yield;` between its parts, so that a room is put together while someone walks up to its door. After adding parts run `node tools/real/room_steps.mjs src/editions/en/game/real/rooms/FILE.ts`. It puts in the missing pauses and changes no shape. Call every `function*` with `yield*`. Called like an ordinary function it does nothing. `node tools/real/idle_makers.mjs` finds such calls.

```ts
import { HARBOR as C, sash, milkPendant } from "../maple/in-parts";
import { wall, floor } from "@/game/real/rooms/parts";
import { shipPainting } from "../maple/in-art";
// In build(R). Include back in the room's views.
const q = { x: 2, y: .9, w: 2.4, h: 2.2 };
wall(R, "back", [q], { mat: "beadboard", tint: C.chalk, skirt: { h: .12, tint: C.putty } });
sash(R, "back", q, { pairs: 2 });
floor(R, "floorboards", { tint: C.oak });
milkPendant(R, 0, 2.52, -1.5);
R.wall("back", () => shipPainting(R, 1, 1.8, .88));
```

`HARBOR` in `../maple/in-parts` gives linear RGB. chalk #f4efe4, cream #eadfc9, putty #c6beab, sage #85866a, pine #bb9066, oak #966c4d, walnut #69462f, brass #d5aa64, navy #1d344e, fir #344b40, iron #333537, madder #913f37. For another colour use `hex("#…")` from rooms/set. Keep white trim warm. Let dark wood, navy or green anchor the room.

### Surfaces

`import "../maple/in-surfaces"` if using only finishes. The pieces import it too. Pass the material name as a string to floor, wall, ceiling, k.box, k.grid or k.rect. All are painted at load time. Omit tint for a material with its own colour.

| Material | Use and colour |
|---|---|
| floorboards | `floor(R,"floorboards",{tint:C.oak})` for 22 cm boards along u, pine for honey or walnut for dark. Try polish .65–.9. |
| beadboard | `wall(R,side,holes,{mat:"beadboard",tint:C.chalk})` or sage on the counter front. Boards run up v. |
| flatPanel | Use for a 96 cm dado, putty or fir. |
| raisedPanel | Same size, with a raised field, navy or walnut. |
| pressedTin | `ceiling(R,{mat:"pressedTin",tint:C.chalk})` with 46 cm pressed squares. |
| oldBrick | Running bond in red with lime joints, untinted. |
| paintedBrick | Whitewash or painted masonry, cream or chalk. |
| soapstone | A worktop or hearth. Use grey #737977. |
| butcherBlock | Counter or cutting board, pine or oak with grain along u. |
| braid | A strip of woven navy, rust and flax. Use braidedRug for an oval. |
| woolRug | A plain rug or upholstery, flax #c6ae90, putty, navy or madder. |
| gingham | Red checks on ivory cotton, untinted, two sides. |
| tartan | Fir, red and fine gold lines, untinted, two sides. |
| linoleum | Mottled sheet flooring. Try putty, sage or #b6bec2. |

### Pieces

Arguments after the required ones show defaults. Import only the functions you use from `../maple/in-…`.

| File | Call | Place and colour |
|---|---|---|
| parts | `sash(R,side,hole,{lights:6,pairs:2,tint:C.chalk,sill:.09})` | Same rectangular hole as wall. Replaces windowIn. Six over six, or lights 2 for two over two. Allow .12 along the top and each side. Pairs automatic if omitted. Optional casing and curtain take RGB, curtain covers the lower half. Sill top at hole.y + .005. |
| views | `views:{front:14,back:12}, sea:{back:12}` on the spec | The English room loader paints each view, maples and houses by default, grey harbour on sea sides. Keep the entrance side. Omit old park, trees and tropical boughs. |
| parts | `milkPendant(R,x,y,z,size=1,power=8,top=R.h)` | Brass rod, warm glass. y at bottom, 44 cm diameter. Allow .40 m from bottom to ceiling at size 1. Use beam underside for top when needed. |
| parts | `brassSconce(R,x,y,size=1)` | In R.wall, antique brass and white globe. |
| parts | `billiardLamp(R,x,y,z,turn=0,top=R.h)` | Three green shades along x, y at rims. |
| parts | `panelDoor(R,side,x,tint=C.fir,w=.94,h=2.12,frame=C.chalk)` | Closed door centred on x with transom, allow .52 above. |
| furniture | `radiator(k,x,z=0,sections=11,tint=C.putty)` | Against a wall, .073 per rib and .10 for the valve, .747 high. |
| furniture | `fireplace(k,x,z=0,trim=C.cream)` | Red brick and soapstone, hearth 1.96 × .86, shelf top 1.292. |
| furniture | `windsor(k,x,z,turn=0,tint=C.walnut)` | Spindle back. Seat about .464 high. |
| furniture | `wingChair(k,x,z,turn=0,tint=C.fir)` | Wool and walnut, seat .448 high. |
| furniture | `braidedRug(k,x,z,w,d,tint=[1,1,1],turn=0)` | Centred oval on floor, natural colours. |
| art | `chalkboard(R,x,y,w,h,[title,"Item|$3.50"],px=390)` | In R.wall. Walnut, slate, handwritten chalk. |
| art | `hangingSign(R,x,y,z,w,h,text,turn=0,bg="#1e3530",top=R.h)` | Two faces, gilded on fir or navy. y at centre, two chains to top. |
| art | `shipPainting(R,x,y,w=1.1,h=w*.6,seed=8)` | In R.wall. Framed, muted blue and cream. |
| coast | `harborPainting(name="",seed=14)` | Draw for an existing R.pic. With name, sunset and script. |
| art | `coastMap(R,x,y,w=1.4,h=w*.67,title="Maple Harbor")` | In R.wall. Framed chart on buff paper, blue sounding lines. |
| art | `coastChart(title="Maple Harbor")` | Same chart as Draw for R.pic. |
| art | `priceCard(R,x,y,z,text,cents,turn=0)` | Cream tent card .134 wide. 350 prints $3.50. |
| garden | `hydrangeas(k,x,y,z,size=1,seed=5,tint=hex("#a16f70"))` | Dusky rose in a cream jug. Try .7 for a small table, 1.6 for a sideboard. |
| garden | `asters(k,x,y,z,size=1,seed=5,tint=hex("#93779d"))` | Purple asters, blue enamel pot. |
| garden | `pumpkin(k,x,y,z,size=1,tint=hex("#bb5d25"))` | Russet, 28 cm across. |
| garden | `apple(k,x,y,z,tint=hex("#bd3027"),size=1)` | Red, or #94a648 for green. |
| garden | `corn(k,x,y,z,turn=0,size=1)` | Yellow cob with green leaves, .25 along x. |
| garden | `cranberries(k,x,y,z,size=1,seed=12)` | Red berries in a sea-green punnet. |
| food | `muffin(k,x,y,z,"blueberry",size=1,seed=1)` | Also "chocolate", in pleated brown paper. |
| food | `bagel(k,x,y,z,size=1,seed=1)` | Toasted sesame. |
| food | `donut(k,x,y,z,size=1,glaze=hex("#412016"))` | Chocolate or use ivory icing. |
| food | `cinnamonRoll(k,x,y,z,size=1,seed=1)` | Cinnamon and cream sugar spiral. |
| food | `croissant(k,x,y,z,size=1,turn=0)` | Butter pastry, .15 wide. |
| food | `cookie(k,x,y,z,size=1,seed=1)` | Chocolate chip, .096 wide. |
| food | `pie(k,x,y,z,"blueberry",size=1)` | Also "apple", .284 dish, lattice crust. |
| food | `sandwich(k,x,y,z,size=1,turn=0)` | Turkey on wheat, .15 across. |
| food | `paperCup(k,x,y,z,size=1,sleeve=C.fir)` | Cream with a coloured sleeve. |
| food | `mapleSyrup(k,x,y,z,size=1,turn=0)` | Amber glass and a gold cap. |
| food | `grocer(k,x,y,z,"box",index=0,turn=0)` | Also "tin", "bottle", "bag", index 0–7 each. Existing rooms/goods calls get the same English labels automatically. |
| fish | `lobster(k,x,y,z,turn=0,size=1,boiled=false)` | Dark shell or cooked red, two claws. Allow room for feelers. |
| fish | `cod(k,x,y,z,turn=0,length=.51)` | Olive with flecks, on ice at y. |
| fish | `haddock(k,x,y,z,turn=0,length=.43)` | Blue grey, black line and shoulder spot, on ice at y. |
| fish | `oystersOnIce(k,x,y,z,turn=0)` | Dozen on ice in a .49 × .34 steel tray. |
| menu | `cafeBoard(R,x,y,w,h,"FOOD")` | In R.wall. Also "SUNNY CUP · DRINKS". cupBoard(key) returns the rows, cafePrice(id,size?) the cents. |

### The picture and label helpers

These are already connected in the English room loader. Use the higher-level pieces above for ordinary rooms.

| File | Call | Place and colour |
|---|---|---|
| coast | `outside(g,w,h,seed,water)` | Draw the outside half panorama on a canvas, 1600 × 1170 aspect. Use true for blue water, false for the maple street. |
| views | `harborView(spec,side,pc)` | Make the texture for one side of a room. The room loader does this. A side listed in spec.sea gets the harbour. |
| labels | `harborLabels(LABELS)` | Called once by rooms/goods. Sets the names, small print and colours of the original sheet. |
| words | `houseWord(text)` | Called by rooms/letters in fit for small shared words such as EXIT. Write new signs in English. |
| menu | `cupBoard("FOOD")` | Read the rows for the café slate. The drinks key is `"SUNNY CUP · DRINKS"`. |
| menu | `cafePrice("latte","medium")` | Get a price in cents. Omit the size for food. |

Use the numbers below with `grocer`. For shelves which already use `rooms/goods`, keep the calls and choose indices with `labels("bag")`, `labels("box")`, `labels("can")` or `labels("bottle")`. The paperbacks, magazines and pharmacy cartons have their own sets, too.

| Index | Bag | Box | Tin | Bottle |
|---|---|---|---|---|
| 0 | Medium roast | Oats | Baked beans | Vanilla syrup |
| 1 | Whole beans | Crackers | Peas | Caramel syrup |
| 2 | Decaf | Cinnamon biscuits | Corn | Maple syrup |
| 3 | Dark roast | Herbal tea | Tuna | Apple cider |
| 4 | Potato chips | Cocoa | Tomato soup | Still water |
| 5 | Cheddar puffs | Rice | Evaporated milk | Pepper sauce |
| 6 | Dried apple | Sea salt | Peaches | Lemonade |
| 7 | Kettle chips | Elbow pasta | Beets | Sparkling water |

## Space and phone cost

These are measured examples. The middle column gives width × height × depth in **centimetres**, rounded up. Allow a little extra space for changes of seed, angle and size. The last column counts triangles for one prop on a phone. Make one piece first and measure the room before filling a whole shelf.

The sash is a single 128 × 220 opening, the sign 100 × 60, the blackboard 100 × 140, the oval rug 200 × 150. The grocer example is the first box. For the lobster, leave 42 cm to the left of the centre for the feelers and 19 to the right for the tail.

| Piece | cm | Phone |
|---|---|---:|
| apple | 8 × 9 × 8 | 142 |
| asters | 22 × 30 × 23 | 1102 |
| bagel | 12 × 5 × 12 | 904 |
| billiardLamp | 225 × drop × 61 | 2122 |
| braidedRug | 200 × 0 × 150 | 80 |
| brassSconce | 19 × 33 × 31 | 374 |
| chalkboard | 110 × 150 × 3 | 210 |
| cinnamonRoll | 12 × 7 × 12 | 804 |
| coastMap | 155 × 109 × 3 | 212 |
| cod | 50 × 4 × 16 | 1358 |
| cookie | 10 × 2 × 10 | 296 |
| corn | 25 × 5 × 8 | 2032 |
| cranberries | 16 × 10 × 13 | 2564 |
| croissant | 15 × 6 × 8 | 448 |
| donut | 11 × 4 × 11 | 216 |
| fireplace | 197 × 130 × 87 | 632 |
| grocer | 17 × 24 × 8 | 10 |
| haddock | 42 × 4 × 13 | 832 |
| hangingSign | 108 × drop × 7 | 72 |
| hydrangeas | 22 × 32 × 25 | 2646 |
| lobster | 61 × 8 × 40 | 1792 |
| mapleSyrup | 11 × 22 × 10 | 280 |
| milkPendant | 45 × drop × 45 | 816 |
| muffin | 11 × 9 × 11 | 476 |
| oystersOnIce | 49 × 8 × 34 | 3146 |
| panelDoor | 134 × 264 × 17 | 1168 |
| paperCup | 10 × 15 × 10 | 126 |
| pie | 29 × 7 × 29 | 2124 |
| priceCard | 14 × 7 × 5 | 4 |
| pumpkin | 29 × 25 × 29 | 452 |
| radiator | 91 × 75 × 18 | 2912 |
| sandwich | 15 × 8 × 11 | 472 |
| sash | 152 × 243 × 37 | 1100 |
| shipPainting | 121 × 77 × 3 | 212 |
| windsor | 50 × 101 × 53 | 844 |
| wingChair | 87 × 117 × 91 | 2130 |

## Ten things to watch

1. English copies only. Never edit src/game/real, public/real, the cast or shared people. No downloads or new packages.
2. Old light belongs to old shapes. Even a small added shape can repack the whole light map. Use raw true until a fresh bake after a shape, order, lm, light or opening change. Report it. Bake output belongs under public/real-en/rooms only.
3. A material or picture change by itself can preserve the light. Keep the same dimensions, transforms and pieces. Don't add geometry just to cover a picture.
4. Keep every seat and table where it is. Leave hands, chair arms and the space to stand in a talk clear. Keep R.solids and the entry path.
5. Use sign and boardText from rooms/letters. English boards can return just the title. In that case fill from the English situation or interiors.ts. Check sizes, add-ons and cents.
6. Read all four walls, terminal screens, sacks, cards, chalk ghosts, posters and books. Look for Spanish, pesos, palm trees, cacti and patterned tile.
7. No arch in a sash hole. Keep leafShade only for live sun patches. Bigger gaps let more light through with fewer triangles. Remove tropical bough overlays.
8. Check support on both tiers. A plate top is usually y + .008. Never put two faces in one plane. A rug can sit at .004 with noCast true. Avoid crossing lamps, beams and fans.
9. R.pic shares a 4096 square sheet, half size on phones. Reuse keys for identical labels. Keep more pixels for the signs a learner actually reads.
10. Measure both tiers. Mark only small details pc, never their supports. Stay at or below the old phone triangle count. Check pictures in crops and log.txt for shader errors. No extra wall or floor shader code.


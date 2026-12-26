# Building Maple Harbor

One place per file. Start with the sunlit side of a street in Maine or Cape Ann. A working harbour, houses built around 1900, fresh paint over old boards, granite underfoot. It's a dry afternoon at the start of fall. Save the strongest red for the tips of the maples.

## Make a house

Work from the repository root. Read only the original place to find its openings, seats and props. To give a shared file an English copy, run e.g. `node tools/real/maple/own.mjs town/east.ts`. It rewrites imports and leaves existing copies alone. All paths below are under **`src/editions/en/game/real/`**. New houses go straight into `maple/`. The English server picks up edits. If a freshly added override is still showing the original, let Vite rediscover the files with `touch tsconfig.json` once.

In `town/buildings.ts` find the existing `put("id", builder)`. Import your builder from `"../maple/your-place"` and replace just that call's builder. `put` selects the kit, moves to the front left corner, turns the house to face the street and lays paving around the lot. Keep that one call. In a group, keep the imports and substitutions small enough for one person to combine.

Look at the front from the street. All lengths are metres. Local x runs right from 0 to the width, y runs up from the threshold and z points out to the street. The rear wall is at `-depth`. `b.door` is the centre of the opening along this local x axis. Read its width from the original builder. `b.w` and `b.d` run along world x and z, so swap them for east and west fronts.

Here is a full example for a two-storey lot like the café, with a centred 1.70 m door, 14 m frontage and 7 m wall height. The live example is `maple/main.ts`. Adapt the openings to your lot before using this.

```ts
import type { Kit } from "@/game/real/kit"
import type { Lot } from "@/game/real/town/plan"
import { PAINT as P, chimney, front, gable, sash, shopFront } from "./house"

export function myShop(k: Kit, b: Lot) {
  const sideways = b.face === "e" || b.face === "w"
  const w = sideways ? b.d : b.w
  const d = sideways ? b.w : b.d
  const h = b.h
  const wall = { paint: P.cream }
  const shop = shopFront(k, w, b.door, 1.7, b.name!, {
    paint: P.pine, stripe: P.green, fg: P.gilt
  })
  const upper = [1.65, 4.3, 7, 9.7, 12.35].map(x =>
    sash(x, 4.28, 1.12, 1.8, 6, P.black))
  front(k, w, h, [...shop, ...upper], wall)
  const side = () => front(k, d, h, [sash(3, 1), sash(3, 4.28),
    sash(d - 3, 1), sash(d - 3, 4.28)], wall)
  k.at(0, 0, -d, -Math.PI / 2, side)
  k.at(w, 0, 0, Math.PI / 2, side)
  k.at(w, 0, -d, Math.PI, () =>
    front(k, w, h, [sash(3, 1), sash(w - 3, 1), sash(w / 2, 4.28)], wall))
  gable(k, w, d, h, 2.4, { ...wall, roof: "slate" })
  chimney(k, 2.2, h + 1.15, -d / 2, 2.4)
}
```

For a house without a shop, import `door` and replace the `const shop = …` declaration with `const shop = [sash(3, 1), door(b.door, 1.7), sash(w - 3, 1)]`. Keep the actual entry width, sill height and any recess. If there are stairs, use `door(x, width, 2.75, P.walnut, false, rise)` and `steps(k, x, width + .6, count, rise)` together. Check the last step meets the threshold.

## Materials and colour

`maple/house.ts` exports `PAINT`, abbreviated `P` here. Helpers take sRGB strings. A raw kit piece takes linear RGB, for instance `k.box("trim", x, bottom, z, width, height, depth, { tint: hex(P.white), lm: 4 })`. Import `hex` from `"@/game/real/street"`. A box is centred in x and z. `k.at(x, y, z, radians, build, scale)` nests a local frame, with scale defaulting to 1.

| Paint | Where to use it |
| --- | --- |
| `white #f6f1e7`, `cream #e5d6bb` | Corner boards, sash, cornice and clean warm siding |
| `blue #536c7d`, `sage #829080`, `barn #934337` | Slate blue, sage or muted barn red for one building at a time |
| `pine #233e34`, `green #304a40`, `navy #233348` | Deep green shop frames, shutters, canvas and signs |
| `ink #20292c`, `black #1c2123` | Iron, shutters, hinges and lamp posts |
| `brass #d7a353`, `gilt #efce91` | Lamp fittings, pulls and lettering on dark boards |
| `walnut #623925`, `wine #642e34`, `copper #c76532` | Doors, an occasional sign and the café stripe |

The material strings below work in `k.rect`, `k.box`, `k.poly` and other kit calls. `maple/finishes.ts` paints the sheets and heights on the GPU at load time. The English `materials.ts` registers them. Natural means leave out `tint`, or use `[1,1,1]`. Follow the scale in metres. Use `rot: true` for upright timber and `off: [u,v]` to keep courses continuous across cuts.

| Material | Call and finish |
| --- | --- |
| `clapboard` | `front(k,w,h,holes,{paint:P.sage})` gives 11 cm courses, nail heads, worn lips and chips at the foot |
| `cedar` | `{mat:"cedar"}` on a wall or `{roof:"cedar"}` on a gable, natural silver grey, 16 cm exposure |
| `slate` | `{roof:"slate"}`, natural blue charcoal, 28 × 22.4 cm |
| `redbrick` | `{mat:"redbrick"}`, old kiln reds with lime joints, 20 × 7.5 cm |
| `granite` | `k.box("granite",…)`, split grey blocks in 96 × 32 cm courses |
| `hammered` | `k.box("hammered",…)`, continuous fine grey stone for a cap, sill or tread |
| `paving` | `k.rect("paving",…)`, muted 20 × 10 cm running bond, sand and moss in the joints |
| `trim` | `k.box("trim",…)` with white, dark green or the door paint, brush grain and chipped edges |
| `louver` | `k.box("louver",…)` with black or pine, 4 cm shutter slats |
| `lampBrass` | `k.tube("lampBrass",…)` with `hex(P.brass)` for a polished arm or handle |
| `buntingCloth` | `k.grid("buntingCloth",…)` for two-sided awning canvas in white and one stripe colour |
| `gingham` | `k.rect("gingham",…)`, natural red and ivory checks on a small curtain |

## House pieces

Use `"./house"` from a new file in `maple/`. Other source files are given in the table. Imports for English-only names must be relative. Use `@/game/real/…` for shared names and types.

| Call | How it fits and what to paint |
| --- | --- |
| `front(k,w,h,holes,finish)` | Wall at z = 0 with a .32 m granite base, white corner boards for timber and a bracketed cornice by default |
| `Finish` | `{mat:"clapboard",paint:P.blue,lower:[3.8,"redbrick"],base:.32,corners:P.white,eaves:P.white,brackets:true,lm:9}`. Omit `lower` for one material. Use `false` to omit corners or eaves |
| `Opening` | `{x,y,w,h,fit(k){…}}`, centre x and bottom y. The wall is cut through and `fit` draws at the bottom centre of the hole |
| `sash(x,y,w=1.12,h=1.76,panes=6,shutters?,paint=P.white)` | Returns an opening. Choose 6 over 6 or 2 over 2 with `6` or `2`. Give open shutters `P.black` or `P.pine` or omit them |
| `door(x,w,h=2.75,paint=P.walnut,glazed=false,y=0,casingPaint=P.white)` | Returns an opening with panels, transom and brass pull. Width over 1.45 m gives a pair |
| `shopFront(k,w,x,dw,name,options)` | Draws the pilasters, lamps and fascia now. Spread its three openings into `front` once. Choose `{paint:P.navy,stripe:P.navy,board:P.navy,fg:P.gilt,width:5}`. Omit `stripe` for no awning |
| `display(k,w,bays,name)` in `display.ts` | Already inside `shopFront`. Oak reveals and brass pendants fill the first .52 m, with special displays for names containing Lucia or Pharmacy |
| `cornice(k,w,h,paint=P.white,brackets=true)` | Separate cap at wall height h. Use `eaves:false` on that wall if supplying your own |
| `awning(k,x,w,y,stripe,out=1.31,drop=.53)` | White with pine, navy, copper or muted red stripes. y is the upper rail. Fit to a projecting fascia |
| `sign(k,x,y,w,h,text,bg=P.pine,fg=P.gilt,z=.094)` | Board at bottom y, face at z. Lettering goes to the town sign sheet automatically |
| `blade(k,x,y,text,w,paint=P.pine)` in `main.ts` | Two-sided projecting sign, gold type, dark iron hanger at y. Use a short name |
| `wallLamp(k,x,y,lantern=false)` | Brass bell over a sign, or `true` for the glazed lantern beside a door |
| `gable(k,w,d,eaves,rise,options)` | Ridge along x at z = −d/2. `{roof:"slate",mat:"clapboard",paint:P.cream,over:.27}`. `porch` extends the front slope in metres |
| `chimney(k,x,y,z,h=2.2,w=.74)` | Natural brick and a dressed stone cap. Start below the roof plane and clear the ridge |
| `porch(k,w,posts,h=2.85,d=2.05,floor=.1)` | `posts` holds x positions of white turned posts. Fit the roof separately over the beam at h + .16. Keep the entrance free |
| `steps(k,x,w,count,height,tread=.36)` | Hammered granite, total rise `height`, projects `count*tread` into +z |
| `picketFence(k,w,h=.89)` | White pointed boards from x = 0 to w. Turn and position the run with `k.at` |
| `cafe(k,b)` and `shop(k,b)` in `main.ts` | Cream café and four variations on a two-storey shop, including the side and back walls |
| `hotel(k,b)`, `visitor(k,b)`, `museum(k,b)` in `north.ts` | Examples of a grey hotel porch, a green civic building and a brick gallery |
| `bank(k,b)` and `post(k,b)` in `bank.ts` | Examples of a granite portico and the brick return beyond the bank |

## Planting

Use `maple/planting.ts`. Keep the lists in **town coordinates**. x is east and z is south. Put explicit trees above the loop that fills distant sites. Replace the row for an existing position. Exact x and z match the old `PALMS` or `TREES` in `green/where.ts`, so the trunk, tree well, fallen leaves and collision agree. Leave the old site in its original list. For a new tree on paving, allow for its pit. The easiest sites to add are lawns.

| Entry or call | Habit and colours |
| --- | --- |
| `trees` entry `[x,z,"maple",1,"turning"]` | Sugar maple, green inside, red and gold at the sunny tips. Use `.86`, `1` or `1.16` for a smaller, normal or large crown |
| `[x,z,"oak",1.1,"autumn"]` | Broader, lower, russet and gold. Both oak and maple take `"green"`, `"turning"` and `"autumn"` |
| `[x,z,"birch",.95,"turning"]` | Light bark, small leaves, gold in autumn |
| `[x,z,"pine",1.2,"green"]` | White pine with tiers of dark blue-green needles. Stays green |
| `treeAt(x,z)` | Returns the matching `TreeSite` or `undefined`. Use to skip an old tree at this exact point |
| `beds` entry `[x,z,"hydrangea",1,"tub"]` | Oak half barrel and dusky pink and tan heads. Omit the container or choose `"bed"` for soil |
| `[x,z,"mum",.85,"tub"]` | Warm yellow mums. Choose `"rust"` for burnt orange |
| `[x,z,"aster",.84,"tub"]` | Muted violet daisies. `"vase"` places the stems .871 m above the walk in an existing table vase |
| `[x,z,"fern",.8,"bed"]` | Low green ferns along a foundation or under a hydrangea |
| `[x,z,"vine",1,"bed",yaw]` | Red creeper, about 3.8 m tall. Set its foot just outside a blank wall, 0 facing south, π/2 east, π north, −π/2 west |
| `barrel(k,x,z,s=1,y=.152)` in `garden.ts` | Half barrel with dark hoops and earth. Use this for an empty one. `"tub"` already supplies it |
| `pumpkin(k,x,z,s=1,y=.152)` in `garden.ts` | One small burnt-orange pumpkin. In a house's local frame pass `0` for y |
| `lawn(K,x0,z0,x1,z1)` in `town/ground.ts` | Subdued grass at y = .14, with blades from the grass pass. Replace the old patch, keeping a single surface |
| `deciduous(pc,add)`, `flowers(pc,add)` and `plantTubs(K)` | Already called by `plants.ts` and `town/props.ts`. Near, middle, far, phone, shade and barrels all read the lists |

The leaf sheet in `green/leaves.ts` uses `maple/twigs.ts` for maple, oak, birch, pine, low leaves and flowers. `maple/trees.ts` grows the crowns. `green/trunks.ts` gives the camera and walk map their trunks. `town/litter.ts` scatters leaves under them. When taking over an old flowerbed check `plants.ts` and its `beds` filter for plants or edging left at the old coordinates. Preserve the random choices for the rest of the town.

## Street pieces

Work in town coordinates here. `K` is the set of kits and `k = K[zoneOf(x,z)]`. Import `zoneOf` from `"@/game/real/town/ground"`. See `town/props.ts` for the Main Street calls. The default pavement height is .152 m, road .02 m, paving at the foot of a house .147 m. A turn of zero faces +z. Where no y is supplied, use the sidewalk or adjust the frame by the difference in levels.

| Call | Where and what colour |
| --- | --- |
| `postLamp(k,x,z,globe=false)` | `maple/street.ts`, dark iron lantern. Use `true` for the milk glass globe at civic buildings |
| `parkBench(k,x,z,turn=0,y=.152)` | `maple/street.ts`, wood slats on iron. Match an occupied bench's position and turn |
| `litterBasket(k,x,z)` | `maple/street.ts`, flared black metal basket |
| `mailbox(k,x,z,turn=0)` | `maple/street.ts`, navy steel, arched lid and a plain MAIL plate |
| `streetNames(k,x,z,a,b)` | `maple/street.ts`, white type on green, `a` along x, `b` along z, both faces |
| `stopSign(k,x,z,turn=0)` | `maple/street.ts`, red octagon, white rim and white STOP facing traffic |
| `sandwich(k,x,z,turn,title,line,y=.152)` | `maple/street.ts`, two faces, cream chalk on dark green in a hinged wooden frame |
| `hydrant(k,x,z,rot=0)` | `town/props.ts`, red iron. Put the feet on the walk by the kerb |
| `cafeTable(k,x,z,seed)` | `maple/tables.ts`, pale stone top, iron foot and four bentwood seats. Keep each table's original seed |
| `kerb(k,[x0,z0],[x1,z1])` | `town/ground.ts`, grey granite run with pavement to the left from start to end |
| `crosswalk(K,x,z,along,w,len=2.6)` | `town/ground.ts`, white stripes of length `len` parallel to `"x"` or `"z"`, spread across w metres |
| `stripe(K,a,b,w,c,y=.02)` | `town/ground.ts`, a worn road marking between two `[x,z]` points, `c` is linear RGB |
| `patch(k,mat,points,y,lm,tint?,holes?)` | `town/ground.ts`, lay one polygon of `"paving"` or `"grass"` at the proper level. Holes take rings of `[x,z]` |

## Ten things to watch

1. **Stay in English.** Use the English copies and local code. Keep `src/game/real/`, `public/real/`, the people, game rules, seats and destinations untouched. No outside assets, brands, installs, commits or Lovable edits.
2. **Trace the old entrance first.** Preserve width, centre, threshold, front setback, lot, depth, wall height and routes around the sides. A gable can rise over the wall. Mark the walking line before adding posts or tubs.
3. **Give the wall real openings.** Leave about .65 m beside a shuttered sash for casing and shutter. Leave .52 m behind shop glass and room above the canopy for lamps. Keep the cut edges apart and avoid duplicate signs or a second closed wall behind the shop.
4. **Turn the corner.** Look back from both adjoining streets. Finish side walls, gable ends and visible backs. Check eaves, pipes, end caps, thresholds and the underside of anything above eye level. Give nearby faces thickness and separate coplanar faces.
5. **Choose a family of colours.** Use one main finish, white trim, a deep accent and a little brass. Keep woods, granite and brick at their true scale. Let old timber show through the paint near the ground.
6. **Clear what was there.** Search the id and coordinates in `town/west.ts`, `centre.ts`, `props.ts`, `decals.ts`, `streets.ts`, `life/air-cloth.ts` and `plants.ts`. Check English signs and reflections. In `town/glass.ts` keep a converted lot out of `HOUSES` until it has an English room picture.
7. **Plant once.** Use the lists above. Leave passage between trunk and wall, between tables and kerb, and through each door. Check old pots, table flowers, tree rings and contact with the ground on both tiers.
8. **Budget the whole picture.** Keep phones below the same camera's previous count and about 515,000 triangles, computers below 1.6 million. Aim for 500,000 and 1.5 million or less. Mark tiny details `fine:true` and optional detail `pc:true`. Keep silhouettes, letters and bars legible. Use the existing surface sheets to keep phone wall and road shaders short.
9. **Look from the player's height.** Ask for a near view, a corner and a long view down the street, then the same on phone. Compare with the target at full size. Check the log, move a little to spot flicker and look for blocked signs, stray props and unreachable seats.
10. **Hand off one place.** Give the coordinator your file, its one `put` change, any planting rows, the camera names and counts. After combining geometry, rebuild the English walk map once and walk the routes both ways, including side exits. Then tell the owner the shapes are final. Keep the shapes fixed during the light bake. Lights and room pictures go to `public/real-en/` under the same relative names.

## Pictures and checks

Put a uniquely named JSON file into `shots/ask/`. Use `"phone":true` in a second file with the same cameras. Each view is `[eye,aim,vertical field of view in degrees]`. Read `shots/out/<file stem>/log.txt` and wait for `done.txt`.

```json
{"kind":"town","size":"1920x1080","cams":{"cafe":[[-46,1.7,-3],[-58,2.3,6],58],"shop":[[-58.15,1.74,-6.8],[-60.1,2.2,-0.25],57],"wide":[[-72,2,-14],[-36,3,-15],60]}}
```

Run from the root with the machine's shared heavy-job lock for long jobs. These are the commands inside that lock. The first map command only checks the geometry signature. The second writes **only** the English `town/ways.json` and checks every packed cell as it reads back. Keep the filename `paths.ts`. Running the shared `walkmap.ts` entry point writes to Puerto Colibri, even with the English edition hook.

```sh
npx tsc --noEmit -p . | grep -v audio
EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/paths.ts --check
EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/paths.ts
node --import tsx tools/real/maple/doors.ts
EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/walk_town.ts 300 7
EDITION=en node tools/real/check_pavements.mjs   # nothing stands in anything else or in people's way
EDITION=en node tools/real/check_glsl.mjs        # no fade runs backwards, which some graphics cards draw wrongly
EDITION=en node tools/real/check_ahead.mjs       # the town made behind the title page is the town
EDITION=en node tools/real/street_rooms.mjs      # rooms/street.webp, the small rooms behind the windows, after new *-in-s.webp
```

`doors.ts` samples ten entrance approaches and the Visitor Center's side exit. Call `approach(name,x0,z0,x1,z1)` for a clear path on another street or a recessed opening. A new tub on a side exit can pass a check of the front door alone. Until new light arrives, shadows of old palms and arches can fall across the new boards. Judge the joins by their edges, then check contact shadows again with the matching light.

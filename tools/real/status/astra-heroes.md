# Puerto Colibrí · Playable characters

25 December 2026

[Beside Mariana](compare/beside.jpg) · [Both players before and after](compare/cafe.jpg) · [Faces at 0.7 m](compare/detail.jpg) · [Sun and shade](compare/light.jpg) · [Both tiers before and after](compare/sun.jpg) · [The view from behind](compare/hair.jpg) · [Both faces outdoors](compare/shade.jpg)

[Both sides of the conversation](compare/order.jpg) · [A blink and a smile](compare/expressions.jpg) · [Motion at 3.8 m](compare/movement.jpg) · [Walking through town](compare/town.jpg) · [At immigration](compare/airport.jpg) · [In the car and surfing](compare/coast.jpg) · [Wet skin and hair](compare/wet.jpg)

Both players use the supplied portraits of invented adults. The project keeps the existing clothes and motion. I used the supplied images, local code and existing dependencies. I downloaded nothing and used no Lovable credits. Each comparison uses crops of the supplied pictures and captured frames, with no retouching or grading of the game views.

I rate the main computer views **8.0 for the woman and 7.9 for the man**. The first large improvement at the counter was the skin around the eyes and mouth. The most visible remaining compromise is the shape of the hair against the sky, especially on the phone tier.

## What changed

- Six supplied flat portraits now form the skin. The baker projects onto the shipped, subdivided heads, fits separate lid contours, uses the front around eyes, brows and lips, then blends the oblique views over cheek, jaw, temple and ear. It corrects broad exposure and white balance once, compensates for loss of fine contrast in the projection, and extends the lid margin into the opening so the whites cannot bleed into a blink. The browser keeps the photographed pigment and derives surface slope, roughness and fine shadow from two scales of detail in a single render pass.
- Each eye uses samples of its own iris and whites packed into spare space in the same file. The hidden upper iris uses the exposed lower sector, with the original highlight excluded. Lid shade, the lower wet rim, grouped lashes and a moving reflection respond to gaze and light. The incisor edges extend 1.35 mm farther under her upper lip and 1.55 mm under his. Each tooth has its own length, edge shade and colour. Jaw motion, blinks and expression shapes are intact.
- The skin uses a broad reflection and a tighter one over oily areas, with a softer light transition at the edge of a shadow. The existing thickness data supplies transmission through thin skin. Two patches of cheek grain continue onto the body in the resting pose. Small marks, wrist veins, knuckles, nail beds and the warmer knees and elbows are procedural. Each nail is projected along its distal joint, restricted to finger weights. The wet skin shares the face maps.
- Her long waves now fall over both shoulders and behind her. Pigment, transparency and shine vary across individual tapered hairs. A lower layer fills gaps on the back. The second fall follows the displacement of the existing front guides, also in the personal shadow pass. His shorter growth has a softer crown, closer sides, tapered sideburns and stubble in the photographed skin. The blouse and linen use interlaced yarns, raised seam edges and less light through double cloth.
- Both the starting rig and the incoming rig construct 19 scalp guides per side and two fine guides at the face, for **40 guides of nine points**. The brief said 36. I kept the rig as delivered. I compared the guide construction and the section from `private swing` through the end of the class with the colleague’s incoming file. Both sections match. The incoming hems, hanging cloth and fold changes remain in the project.

## Registration and rebuild

From the repository root run `python3 tools/real/face/portrait.py shots/targets/skin public/real`. Append `woman` or `man` to rebuild one character. Rebuilding in a clean output folder reproduced all four WebPs byte for byte.

| Front projection in mm | Woman | Man |
|---|---:|---:|
| Median / largest residual at 66 control points | 0.018 / 0.166 | 0.013 / 0.111 |
| Median / largest residual at 30 additional lid vertices | 0.162 / 0.406 | 0.113 / 0.257 |

The first row checks interpolation. The second checks points withheld from fitting against the traced rims before padding the openings.

| Vertical offset of lip crease in mm | Woman | Man |
|---|---:|---:|
| Computer, median / largest | 0.30 / 0.90 | 0.30 / 0.55 |
| Phone, median / largest | 0.30 / 0.80 | 0.20 / 0.55 |

The baker reopens each compressed WebP and locates the dark crease within 3 mm of the closed-mouth curve at 43 positions across the lips. This checks vertical alignment in the finished texture. The photographs give one profile and one oblique view per person, so the opposite temple and parts of the far cheek borrow that detail. These measurements cannot establish a 1 mm bound over the entire head.

## Cost for one playable character

I timed the full wait for `makeHero` in the studio. The paired runs `paired17` and `paired17p` each use six constructions per character and version. Original and updated code and images ran in the same session on each tier. Seconds are medians, including local asset loading and geometry generation. These are measurements on a shared render machine running the phone or computer configuration. They exclude first-frame shader compilation. Load and cache state varied.

| Character | Triangles built before | After | Change | Seconds before | After |
|---|---:|---:|---:|---:|---:|
| Woman · computer | 730,330 | 728,924 | -0.2% | 2.171 | 2.201 |
| Man · computer | 598,272 | 595,724 | -0.4% | 1.700 | 1.709 |
| Woman · phone | 100,888 | 87,126 | -13.6% | 0.574 | 0.456 |
| Man · phone | 51,157 | 48,923 | -4.4% | 0.408 | 0.326 |

The first frames from `cost00`, `cost13`, `cost00p` and `cost13p` below include the period when the background worker is still preparing the lower detail meshes. Visible triangles exclude the studio, floor and shadow redraws. Each pair is before → after, with a 512 × 720 frame, fixed camera distances and level of detail selected by the game.

| Character | 0.9 m | 2.2 m | 3.8 m |
|---|---:|---:|---:|
| Woman · computer | 727,770 → 726,364 | 584,190 → 579,881 | 468,148 → 460,761 |
| Man · computer | 565,613 → 563,369 | 431,897 → 430,892 | 355,985 → 355,327 |
| Woman · phone | 55,000 → 50,738 | 46,888 → 43,929 | 38,012 → 36,374 |
| Man · phone | 44,777 → 43,261 | 36,566 → 40,146 | 22,169 → 34,985 |

His phone count rose briefly. At 2.2 m the earlier run already had simplified clothing. At 3.8 m it also had simplified skin. The new run was still drawing both at full resolution. The transient excess for him was 3,580 triangles at 2.2 m and 12,816 at 3.8 m. The paired test below separates that scheduling effect from the meshes themselves. The computer medians in this first three-sample comparison were 3.537 → 2.513 s for her and 3.604 → 3.748 s for him. The phone medians for the woman and man were 1.187 → 0.991 s and 1.001 → 0.796 s respectively, before the final phone optimization.

In the [computer](out/paired17/log.txt) and [phone](out/paired17p/log.txt) paired tests, both skin and garment detail lists were ready for all four distance measurements. The camera, screen size and selection of detail levels were the same for each pair. The two versions ran alternately in one session per tier, reversing order on each pass.

| Character with detail lists ready | 0.9 m | 2.2 m | 3.8 m | 7 m |
|---|---:|---:|---:|---:|
| Woman · computer | 727,770 → 726,364 | 584,190 → 579,881 | 468,148 → 460,761 | 242,643 → 233,441 |
| Man · computer | 565,613 → 563,369 | 431,897 → 430,892 | 355,985 → 355,327 | 142,469 → 142,028 |
| Woman · phone | 50,793 → 46,531 | 42,681 → 39,722 | 25,954 → 24,316 | 24,964 → 23,240 |
| Man · phone | 40,087 → 38,571 | 36,566 → 35,456 | 22,169 → 21,458 | 20,297 → 19,764 |

| Character | First construction, s | Repeat median, s | Median including background lists, s |
|---|---:|---:|---:|
| Woman · computer | 2.175 → 2.139 | 2.167 → 2.250 | 3.472 → 3.226 |
| Man · computer | 1.676 → 2.042 | 1.723 → 1.659 | 3.256 → 3.147 |
| Woman · phone | 0.847 → 0.636 | 0.564 → 0.449 | 0.713 → 0.586 |
| Man · phone | 0.505 → 0.376 | 0.365 → 0.300 | 0.578 → 0.443 |

One repeat of the updated man on the computer still had a background job in progress when the timing loop stopped at 5.552 s. His player construction completed in 2.228 s. That last column uses 5.552 s as a lower bound for this sample. It is the largest of the six, so the median is unchanged. Every phone run finished both background jobs within the timing period.

An earlier phone test had slightly slower repeat builds. I changed the simplifier in `hero-thin.ts` to reuse queued entries and compute each vertex weight once. I compared the two versions on the same geometry for both players, their clothes and swimwear. All 185,776 vertex indices and 185,776 texture indices across 18 calls matched exactly. These calls took 0.634 s before and 0.319 s after in a separate local CPU check. The full construction samples below include the other work needed to build a player.

I also ran both versions of the geometry builders locally with drawing and texture upload disabled. I used the game’s simplification function and swept the hair detail selector through 15,000 pixel widths, from 0.001 to 15 mm, then back. Her hair saved 1,593 to 4,262 triangles and his saved 409 to 1,516 at every setting. The skin and cloth lists match apart from six additional triangles in his coarsest skin. [Geometry counts](compare/geometry.txt) include the stored list lengths and both sweep results.

| Character | Construction samples before, s | After, s |
|---|---|---|
| Woman · computer | 2.175, 2.921, 2.252, 2.034, 2.167, 2.139 | 2.139, 2.652, 2.540, 2.250, 2.151, 1.994 |
| Man · computer | 1.676, 1.723, 1.723, 1.768, 1.652, 1.566 | 2.042, 2.228, 1.659, 1.759, 1.382, 1.653 |
| Woman · phone | 0.847, 0.639, 0.564, 0.518, 0.437, 0.583 | 0.636, 0.449, 0.540, 0.463, 0.444, 0.422 |
| Man · phone | 0.505, 0.450, 0.522, 0.303, 0.320, 0.365 | 0.376, 0.352, 0.360, 0.260, 0.300, 0.253 |

Download sizes use decimal KB. Assets are the compressed rig, the body colour and relief WebPs and the selected face WebP. No additional image request is needed. The last increase includes the estimated 8.8 KB shared code change, counted in full for either player. I minified the hero modules and surf head with the existing esbuild, concatenated them and compared gzip sizes. Final bundling and HTTP headers may vary.

| Character | Assets before | Assets after | Asset increase | With code | Limit |
|---|---:|---:|---:|---:|---:|
| Woman · computer | 458.1 | 826.0 | +367.9 | +376.7 | 900 |
| Man · computer | 451.2 | 934.6 | +483.3 | +492.2 | 900 |
| Woman · phone | 404.1 | 481.3 | +77.2 | +86.0 | 200 |
| Man · phone | 429.4 | 515.4 | +86.0 | +94.9 | 200 |

## Picture log

Capture folder names below are relative to [out](out). A trailing `p` selects the phone tier, and `w` or `m` in a room or surf directory selects the character. The original owner comparison is [her beside Mariana](targets/now/her-beside-mariana.jpg).

| Check | Before | Later photographs |
|---|---|---|
| Café, same camera | [Woman](out/cafe00w/near.jpg) and [man](out/cafe00m/near.jpg) | [Woman](out/counter14w/near.jpg) and [man](out/counter14m/near.jpg), plus `counter14wp` and `counter14mp` |
| Café conversation | `cafe00w/mariana.jpg` | `counter14w`, `counter14m`, `counter14wp`, `counter14mp` with `listen.jpg`, `ask.jpg` and `reply.jpg`. A wider reverse view appears in [the earlier take](compare/talk.jpg) from `speak13w` and `speak13m` |
| Sun, shade, side, near and 2 m | `b00`, `b00p` | `r15`, `r15p` with `woman-near.jpg`, `man-two.jpg`, `woman-shade.jpg`, `man-side.jpg` and the corresponding views for both |
| Rear, walking, running, turning | `b00/woman-back.jpg`, `b00p/man-game.jpg` | `r14`, `r14p` with `*-nape.jpg`, `*-walk.jpg`, `*-run.jpg`, `*-turn.jpg` and `*-game.jpg`. The sequences use 3.8 m. |
| Blinking, smiling, speaking | `r05`, `r05p` | `cost13`, `cost13p` with `*-blink.jpg`, `*-smile.jpg`, `*-say.jpg`, `*-after.jpg`. Three speech angles in `r11say`, `r11sayp`. |
| 25 poses each with speech | | `poses12`, `poses12p` plus the last ten poses for him in `cost13`, `cost13p`. The studio returned at most 40 pictures in the first batches. |
| Body, hands, knees, fabric, swim | `r06`, `r06p` | `r11body`, `r11bodyp` with `*-neck.jpg`, `*-hand.jpg`, `*-chest.jpg`, `*-wet.jpg`, `*-crawl.jpg`. Hand close-ups in `r15`, `r15p` include `*-hand0.jpg` and `*-hand1.jpg` in the bind pose and `*-hand2.jpg` and `*-hand3.jpg` while idling. These folders repeat the wet skin and crawl views. |
| Open car | | `car09`, `car09p` with `*-side.jpg`, `*-face.jpg`, `*-hands.jpg` and `*-front.jpg` |
| Surf lesson | | `r09surfw`, `r09surfm`, `r09surfwp`, `r09surfmp` with `t0.jpg` and `t1.jpg` during the ride |
| First airport view | | `hall09w`, `hall09m`, `hall09wp`, `hall09mp` with `arrival.jpg`, `walking.jpg`, `plane.jpg` |
| Cost logs | `cost00`, `cost00p` | `cost13`, `cost13p`, `paired17`, `paired17p` with `log.txt` |

I used `"talk": true` for spoken poses, including the smile. I also checked a forced blink and an unforced return to rest. The room sampler normally looks only at the guest. For the reverse view I temporarily used the existing talk camera, eye target and light meter on the player, with a timed “Un café con leche, por favor.” The closest frames zoom in on the counter. I removed the temporary sampler and timing changes after capture.

The car used the riders sampler. The airport used the room sampler at the game's arrival coordinates and yaw, with the walking camera. The surf lesson used its beginner ride. These were staged checks at the listed rounds. I checked the café and airport interiors, and used the town lighting studio for the outdoor tests. The phone results use the phone renderer. The tests cover the two named interiors and the town. I did not test a physical handset or every room.

[The follow camera in the game](compare/town.jpg) shows both players near the post office and back at the immigration desk. The game runner skips the flight and automatically exits the airport, so I took the players back inside and placed them at the arrival coordinates. The first shot of each pair follows the walk. The second is in the airport.

| Character | Computer | Phone |
|---|---|---|
| Woman | [Town](out/play17w/p-1.jpg) · [Airport](out/play17w/p-5.jpg) | [Town](out/play17wp/p-1.jpg) · [Airport](out/play17wp/p-5.jpg) |
| Man | [Town](out/play14m/p-2.jpg) · [Airport](out/play14m/p-7.jpg) | [Town](out/play17mp/p-1.jpg) · [Airport](out/play17mp/p-5.jpg) |

A page reload and a restart of the picture service interrupted earlier attempts. The links above use completed captures. The four staged `hall09` sets of the arrival area also include a reverse angle on the face. The tests cover the post-flight player, without assessing the cinematic itself.

The requested type check `npx tsc --noEmit -p . | grep -v audio` printed nothing. Without the filter, the only error was the missing `public/audio-v2/manifest.json` import in `tests/barista.test.ts` at line 14. The temporary changes to both samplers have been removed.

## What still gives it away

- The long hair is fuller over the right shoulder and a little shorter at the ends than the back portrait. At close range some groups still form a distinct streak. On phones some angular tips show near her parting and on his crown.
- Some upper lip and incisor edges look very regular in a paused close-up. The photographed whites and iris are most legible in the larger views. Her nose is a little straighter than in the portrait.
- In the studio’s forced bind pose, which sets all joint rotations to identity, her fingers cross the shorts. They clear the hem in the idle views. I kept all motion, bones, clothing cuts and expression shapes as supplied.
- The skin lighting approximates shallow scattering and transmission. The pores come from luminance differences in a photograph. Their depth is inferred.


## Visual review

The scores are my judgement on a ten-point photographic scale, with Mariana at 7.8. Each pair is woman / man for the main computer views. In the phone close-ups I put her at 7.4 and him at 7.3. The lower density of fine strands gives them away first. I used the final distance and game captures to check the last art pass again.

| Round | Woman / man | First giveaway | Response |
|---|---|---|---|
| 00 · b00, b00p, cafe00 | 5.2 / 5.7 | Smooth colour between sharp brows and a shiny mouth. Her hair bends at right angles. His beard ends on a line across his neck. | Reproject from the six flat portraits and preserve fine contrast. |
| 01 · r01, cafe01 | 6.7 / 6.6 | Real lids, pores, hairline and lip texture show up now. The hard sun makes every pore equally insistent. The ears are orange and the eyes are too white. | Reduce contrast compensation, remove ear recolouring, balance direct and room lighting and break up the sheen. |
| 02 · r02 | 0 / 0 | The new grazing light referenced a fragment-local variable outside its scope. The skin shader failed on both tiers despite a clean type check. | Use the BRDF material parameter and repeat the entire check on both tiers. |
| 03 · r03 | 7.0 / 6.9 | Her pores and his stubble follow the face, but the whites are much brighter than the portrait, both glints are round, and her shaded cheek is about 25 RGB levels too light. | Sample the eyes separately, move their reflection with the light field, reduce outdoor fill and check the instant of full closure. |
| 04 · r04, cafe03 | 7.3 / 7.1 | The cafe has lost the orange cast and the sunlit cheek is close to the scene. The glint is hiding under the upper lid. The closed lashes and his brows read almost black. | Move the reflection down, vary and taper the lash groups, test the wet edge in both tiers and compare the neck. |
| 05 · r05, bskin, bskinp | 7.5 / 7.3 | Catchlights finally read in shade and the lash groups are finer. The neck and forearms still look like poured resin. The change in grain under his stubble is particularly abrupt. | Continue the portrait relief beyond the jaw using two oblique patches in the resting pose. Add marks, soft hollows, wrist branches, knuckles and flush at the joints. |
| 06 · r06, r06p | 7.6 / 7.4 | Jaw, neck and shoulder now have comparable texture. In a full-size crop, his forehead crease repeats across the chest and hand like a scratch. From farther out, the largest giveaway is her rigid side lock, followed by bright pieces of hair with square ends. | Sample uncreased cheek patches, redirect the hair off the face and spread the weight across her shoulders. Separate pigment, coverage and glint per hair. |
| 07 · r07, r07p | 7.3 / 7.3 | The long waves from behind are closer. The left fall hangs away from the neck and juts sideways on a turn. In the phone close-up there are hard triangles at the hairline. His sides have pale horizontal bars. | Centre the left fall on its own shoulder, ease the sweep in towards the neck, and feather roots by distance from the hairline. |
| 08 · r08, r08p | 7.6 / 7.3 | Her hair follows both shoulders now. At the ear some lock edges break into spikes, especially on the phone. The rear view has dark tips and one opening over the blouse. His temple has a second smudged shadow from the three-quarter scan. | Carry the main sweep behind the earring, preserve a few fine wisps, lighten the ends with scattered sky and bring the side view in earlier on his temple. |
| 09 · r09, r09p, hall09, car09, r09surf | 7.7 / 7.5 | Both hoops are visible again. On the computer the last centimetres behind are wiry against the bright blouse. On the phone several locks merge into broad stripes and his sideburn looks square. The shaded eyes need more fill. | Narrow and lighten the last centimetres, use less coverage per clump, thin the sideburn, reflect a broad moving patch of light behind the catchlight and match the left fall in the shadow pass. |
| 10 · r10, r10p, r10hair | 7.8 / 7.6 | The eyes catch light under the upper lid. The blink and speech crops show the rims closing, but very little upper enamel in the open frames. A bright hole in her rear fall on the phone and rigid-looking tiles above his ear still pull the eye. | Expose a little more enamel and shade each tooth at its edge. Overlap the underlying hair across the back, break up phone coverage and move his lower locks closer to the skin. Add the weave at the collar. |
| 11 · r11, r11p, r11say, r11body | 7.8 / 7.7 | At a downward angle the enamel reads well. Up close on the phone the edges are uniformly dark. His hair is softer but the front of the phone crop has angular ends. There is still a patch of blouse through the back lengths. A close phone view of him measures 14 triangles over its baseline. | Lighten the interdental shadow, reduce his phone filament count, vary the heights of the longer hair at the crown and fill the interior of her rear waves using the nearest existing guides. |
| 12 · r12, r12p | 7.9 / 7.7 | The phone opening is smaller and the close triangle count is back under budget. A black sliver remains on her upper ear at full size. His sides near the ear are quite flat. Both sets of fingers lose their nail beds and tendons at the wheel. | Draw the sweep farther behind the rim, break up the side highlights and describe nails and hand tendons in the undeformed pose. Keep their hands in the original poses. |
| 13 · r13, r13p, r13hand | 8.0 / 7.8 | Her ear reads clearly and the loose lengths catch small patches of sky. His crown on the phone still breaks into a few hard slivers. The nail beds read on the fingers but one also projects onto her thigh. | Limit the projection to the depth of a fingertip. On the phone lower the short sides, reduce the tonal step across neighbouring locks and let the stray hairs stand a little above them. Check the same hands and hair angles. |
| 14 · r14, r14p, cost13, counter14w | 8.0 / 7.9 | His eyelids look lighter. On a phone the contrast between the short locks and the scalp still breaks into separate dark slivers. The nail test lost the long stripe, but a trace remains at the hem. Her idle animation clears the denim. | Restrict nails to vertices weighted to finger bones as well as the fingertip volume. Match his phone undercoat to the dark roots and feather the gap from one lock to another. |
| 15 · r15, r15p, paired14p, play14m | 8.0 / 7.9 | The soft undercoat connects the short locks on the phone and the nail colour stays on the fingertips. The first giveaway is still the separate tips against the sky. The phone builder also took longer in some repeat measurements. | I kept the softer edges and the finer loose hairs. I sped up the phone simplification step and checked every returned triangle and texture index. |
| 16 · paired17, paired17p, play17 | 8.0 / 7.9 | From behind in the town the hair sits naturally and the silhouettes hold up. In strong light her phone lengths end in a few pointed groups. His upper fringe still has less depth on the phone. | I checked the remaining compromise against both portraits and the computer versions. I kept the current density to preserve the measured reduction at every phone detail level. |

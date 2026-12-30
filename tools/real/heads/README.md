# Heads after photo-like pictures

Everybody here is invented. The pictures are made with ChatGPT (6.3 Astra); what the page needs of them is in `public/real/cast/`, the numbers read from them in `../heads.py`.

**1. The sheet.** "Create a photograph (a real photo, not an illustration and not a 3D render) of an invented adult woman who does not resemble any real known person. It is a reference sheet from
which I will sculpt a head for my game. Who she is: … A pretty but ordinary person, not a model: slightly asymmetrical face, normal-sized eyes, real skin with pores, a few small moles and spots,
natural brows, no visible make-up, no retouching. Expression: completely relaxed face, lips closed and resting, no smile … One wide picture with four views of the same woman side by side, all in the
same scale with the eyes at the same height: 1. exactly from the front, 2. three-quarter view with the head turned about 40 degrees to the left side of the picture, 3. exact profile facing the left
side of the picture, 4. exactly from the back. … Taken from 3 metres away with a 100 mm lens at eye height, soft even light like under an overcast sky …"

**2. Three portraits**, in the same chat: "keep exactly this person. Now make three separate pictures of her, each in portrait format … (a) exactly from the front, (b) head turned 45 degrees to the left
side of the picture, (c) exact profile. … her hair is tied back tightly into a low bun, so that the whole forehead with its hairline, the temples, the ears, the jaw and the neck are free; no earrings …
Flat, shadowless, cross-polarised light as it is used for scanning skin … No retouching: every pore, small line, spot, fine hair and slight redness stays."

**3. The photograph of the talk.** The target beside the game's picture: "Please make one picture for our 3D artists with the image generator: the right picture as a real photograph would look. The same
invented woman as on the left, exactly the same pose, turn of the head, size and place in the picture as in the right picture, the same clothes, the same camera, the same light and the same background …"

**4. Only the hair**, for each of these views: "I need her hair cut out as if with a perfect mask. Please make the same picture again with the image generator, with only the hair in it: exactly the same hair at
exactly the same place and in the same size … Everything that is not hair … becomes pure flat white (#FFFFFF), without shadows or outlines …"

Grey hair, white hair and beards on flat blue instead of white. Long hair has to end inside the picture: "the hair is a little shorter and ends at chest height, about 9 % of the picture's height above the lower edge …
with natural, thin, slightly uneven ends …; no strand touches the lower or the side edges of the picture. Everything else stays exactly the same."

**5. The clothes.** Two pictures: the person alone before a grey wall as the game draws them (`moment.mjs` with ALONE=1) and the photograph of the talk. "Please edit the FIRST picture with the image generator. Everything stays
exactly where it is … only two things change. 1. Her clothes become real ones, those of the photograph: … real folds …; shoulders, sleeves, sides and belt keep exactly the outline they have in the first picture; the light is that
of the photograph. 2. Everything that is not clothing … becomes pure flat green (#00FF00) … Where hair, arm, hand and name tag lie over the clothes, the clothes simply go on; in the open collar one sees its inside at the back of
the neck. Square format, not cropped, not moved, not scaled, so that it can be laid exactly over the first picture."

**From pictures to files**, one person after the other (each step writes into `public/real/cast/`):
1. `head_fit.py`, `head_skin.py ID`: the head's shape, its skin's sheet, the ears. `ahead` in `heads.py` is what it prints about the side's picture.
2. `cast.py`: packs shapes and ears.
3. `hair_relief.py ID`: the hair as reliefs from four sides and one for the talk; `hair_roots.py` lays hairline, parting and beard on the skin. `hair_strip.py`: takes a strip of forehead off a hair sheet that was cut out with the hair. `light_line.py`: takes a pale thread along the jaw off a sheet of light.
4. `moment.mjs` and `head_light.py`, two rounds: the photograph's light. After the last one `head_fine.py`: pores, lines and brow hairs out of the same photograph (it always starts from the sheet as `head_skin.py` and the hair left it; after hair is made anew it has to run again, and one more picture shows it).
5. `cloth_photo.py ID`: the photographed clothes, as seen from in front on the resting body. They move with it; what no photograph shows takes their colour.
6. `num.py ID SHOT`, `whites.py`: ours beside the photograph in numbers (width of the face in mm, colours, grain, irises, whites). What it says about widths goes into `wide` and `ears` (`heads.py`).

7. The picture of the clothes has another exposure than the photograph of the talk. `gain` in `CLOTH[ID]` puts light and colour right (measured where both show cloth).

8. `head_light.py` also takes neck and chest out of the photograph, as light that comes from them (over the three parts of `ID-light.webp`; how much 1 is: the tenth number in `worn.json`). They need `ID-worn.webp`, so clothes first.
   Painted ones stayed smooth and orange beside a photographed face, and every shadow of the hair on them was a patch.
9. Moustaches: `hair_roots.py`, `beard`, lays the photograph's own hairs with the skin between them on the lip (its light evened out by the skin round it). Run the skin step before the hair, or an older moustache is still on the sheet.
   `thick` lifts it by so many mm, rising from its edge to 4 mm inside.

**Things that went wrong once** (what each number in `heads.py` is for stands at its top)
- Order: skin, clothes, hair, then light. Light is laid on in two rounds, each from a new picture. If no new picture comes (the browser ran out of memory), stop: laid on twice from the same one it makes white cheeks and grey brows.
- Cropped, white or no hair: `skull` lets the head itself follow its outline in all three portraits (N = how thick the cropped hair is, mm). White hair before a white wall is found by its texture. `under=0`: no dark
  layer under hair that lies on the skin.
- A heavy or an old neck: `shirt` = the row of the front portrait where the shirt begins; then the neck follows its outline too.
- Hair that hangs loose round the ears: `loose=1` (it goes on behind the ears; which ears one sees is kept for each view). A braid that the photograph cuts off: `tail=("look0", 24)`, its last 24 mm come from the sheet.
- The fine hairs at temples and hairline: their colour comes from well inside the hair. At the edge a photograph has skin between them.
- A collar that stands (`stand` in `CLOTH` and in `people.ts`) gets a strip of its own round the neck. `edge`: its outline, read off with a grid, right side and left side, from the shoulder down to the point and back to the neck;
  `behind`: its inside behind the neck. `plain=1`: a jacket over a blouse.
- Beside and behind the neck a band stands inside the collar (`collar.ts`, `aS` 2): without it one looked past the neck through the collar. On the shoulders the strip goes down into the shirt: lying on it, its end was a flap.
- What the photograph doesn't see (over the shoulders, under the strip) is .93 in the sheet's fourth number: there every garment goes on in its own colour. Straps, aprons and waistcoats have shapes of their own (`layers` in `byWorn`); for them
  `mirror=9`, or a strap of the other side is laid over the blouse. A shoulder strap that is only in the photograph goes on with its colours.
- A plait that the photograph cuts off: ask for its end alone (the lower piece on white with room below it, "so that the plait goes on below"), save it as `end.png`, `tail=("end", x, y, width, mm)`: where that piece lay in `talk-hair.png`.
- White hair: a picture with only the hair makes hairs of its own that don't meet the photograph's. Before a dark wall the photograph itself has them (hair has little colour, skin much).
- Skin: broad spots agree with the photographs, the finest contrast was twice theirs and looked like sand (`skinband.py`; it should say about 1).
- Hair: `crisp` and `strands` make it clearer than the photograph; with much of them it looks crunchy.
- Two cloths, a blouse under a jacket or an apron over a blouse, have a light of their own each in the picture of the clothes: `gain` is that of the upper arms, `gain2` of the other one (one for both made the blouse white and pink).
- A collar that lies wide open on the shoulders (Luis): no strip (`stand` left out in both files), `wide` in `people.ts` carries it further out, `behind` cuts away what is seen of it behind the neck. A blouse without a collar
  round a bare neck (Lucía): `bare=.0002`, nothing is drawn where our garment isn't.
- A comment written into the middle of a long Python line swallows the rest of it, and backticks in a comment inside a shader's text end the shader. Check a file before the page server or the next step reads it.
- Neck and chest out of the photograph: a light collar is warm too and left crumbs on the skin (only one large piece of the colour of skin counts, a hand's breadth of its edge is left away); skin in the shade of the chin is
  warmer than the rest and belongs to it; where sun makes it white it goes on as it is just before.
- Loose hair: the far ear lies behind the corner of the eye. Hair is closed only round ears one sees (`hide`: how much of an ear has to be free to count as seen), or a dark wedge runs into the eye.
- From where the photograph was taken there is hair wherever it shows hair: the relief is drawn 14 mm nearer there (`relief.ts`), or cheeks and collars come through it.
- The picture of the clothes shows a collar further from the neck than the photograph of the talk does: `like`: places of the collar in the one and in the other (both as shares of the first), the picture is bent so that the talk sees them there.
  `snug` in `people.ts`: how far the collar reaches from the neck; `till`: where its leaf goes over into the collar behind the neck.
- Nobody has drawn the clothes alone? If hair hides little of them, `steps/cloth_talk.py` cuts them out of the photograph of the talk itself.
- A shirt that is mostly free of hair in the photograph of the talk needs no drawn picture: that photograph's own cloth above its edge, the drawn one below, bent (pairs of places read in both, a thin plate between them) and coloured
  like it (by how light a dot is among its own). `talk=.11`: such a picture stays where it is up to 11 cm from the middle and is pushed on to our outline only further out, or the collar is pushed aside with the shoulder.
- Clothes were lighter or darker than in the photograph by the hand's breadth (a sleeve in the shade, a sunny shoulder): `cloth_light.py ID` after each round of light, then `cloth_photo.py ID` again. The sheet of the light is
  one quiet number there: photographed cloth doesn't take it.
- `apart` in `HAIR` (mm from the middle, 42 as usual): from where on hair that goes behind a shoulder goes behind it. Too near and it is behind the neck, and beside the jaw there is a step.
- The hairline: the photograph's short hairs at the forehead stay, thinner and thinner (`hair_roots.py`, `off`). Cut off, hair begins like a cap; as strong as the rest they are black splinters.
- What carries the collar reaches onto the upper arm only without a standing collar: there skin and shirt move apart, and the picture was laid down shifted (pleats on the sleeve).
- A dark patch on a cheek that no round of light takes away is hair that lay there in the photograph (`head_light.py` looks for small dark ones now).
- Eyes: lower lashes few, thin and fair (a dark line there is make-up), upper ones uneven and shorter, the light in the eye a soft window, the wet corner dull.

**6. The mark.** "Left (two views): a photo-like target of an invented woman. Right: a frame out of our real-time 3D browser game … Be a strict judge of the right picture only. 1) From 0 to 10: could the woman
on the right be a real person? 2) From 0 to 10: is she the same person as on the left? 3) The six things that most give away that she is computer-made …" Marks swing by about 0.3.

**7. A head after somebody's film** (27 December, six of them: `emma`, `jordan`, `lucy`, `russo`, `walter`, `frank`). The talk films had given these people faces the owner liked better than the drawn ones ("more like in the video"). The first picture of the clip went
to Google Gemini (Nano Banana 3): the same invented person, three portraits as under 2 (hair tied back, flat light, slightly smiling where the film does), as one wide picture or one by one. Then as under "From pictures to files", without a photograph of the talk: `head_fit.py`, `head_skin.py`, `cast.py`
(settings in `heads.py`; `evenly`, `even_sides`, `neck`: the light of these pictures is less flat than that of the ChatGPT ones and is taken out by them).
- Their hair: one picture with four views in a grid (front, half turned, side, back) with the hair as in the film, and the same picture again with only the hair in it, everything else white (grey and white hair: flat blue). `sheet4.py` cuts both up and lays them on each other, then `hair_relief.py ID`.
  `uneven=1` only for hair that hangs on one side (a braid): the views from the other side are the mirrored ones; `joins`: how high the front view's braid still belongs to the mirrored side.
- `pale` (`relief.ts`): the ends of such hair were cut out before white; where they stand before light skin or a wall their edge is made darker.
- A moustache that the portraits don't have comes from another picture of the head: `moustache.py`.
- **Somebody new** (27 December: `tina`, `hana`, `earl` of Maple Harbor): first the picture their talk film begins with (upright, before one flat colour, in the way of the other films' first pictures), then the portraits and the hair after it. So figure and film show the same person from the start.
  Such profiles turn out 10 to 12 degrees short of a real one (one sees the far lashes) and in another size: read the front of the eye half way between the near and the far one, and bring eyes, nose and chin to the heights of the front portrait first.
- `cap` (`heads.py`, HEADS): the shade a cap throws on the forehead. White hair under a cap: cut out of the sheet WITH the cap, for the hair of a sheet without one doesn't fit under it; its edges must run out softly (5 mm), or it lies on the temple like a patch.
- `tuck` (`heads.py`, HAIR: how many mm round an ear, wholly and running out, and how deep): thick hair behind an ear cut into the ear when one looked from half behind.
- **Hair cropped short** (`cashier`, 27 December; `heads.py`, HAIR: `cap`, how thick it is and between which shares of darkness it comes in): one closed shell round the head with one sheet, seen from above and unrolled, instead of a relief for each side (`capped` in `hair_relief.py`). Four reliefs never met on a head without long hair, and beside the forehead the far one stood in the air.
  `eye`: the front of the eye in the side's hair picture, read by hand; the automatic place had slid 27 mm up, and there were wedges and a hole at the crown. `front`: how many mm the hair is drawn down over the forehead, on to the hairline the skin's own sheet shows (without it there was a brown stripe between the two). `gain` and `glint`: how light it is, and how much lighter single hairs may be further in.
  `scalp` (`people.ts`) is what one sees where such hair thins out behind the ears and at the nape: between hair and skin, or the neck ends in a hard line.
- **Dark skin** (`heads.py`, HEADS): the light taken out of the portraits left an orange glow under brows and nose, violet temples and black corners at the jaw. `down`: at most so much light from above is taken out; `tone` (colour, light): broad patches are evened out; `shaven`: under this height nothing before the ears counts as hair; `heal`: single stray marks, middle and half size as shares of the sheet.
- **Ears from behind**: their backs were turned the wrong way round and one looked through them, and the skin between an ear and the head was left out. Both are right since 27 December (`ear.py`; which points are left out is decided in `cast.py`). To see it, look at somebody with short hair from 140 and 180 degrees.
- Google Gemini in the browser: load the chat's page anew before every request; the second one in the same page hangs. `talk_clips.py` needs a Python with `mediapipe` that still has its `solutions`.

**8. Thirty-three heads after their films** (27 and 28 December: fourteen of Puerto Colibrí made anew, nineteen of Maple Harbor's own, `mh_…` in `heads.py` and in `people.ts`, `OWN`). As under 7, with Google Flow in the browser instead of Gemini: its pictures (Nano Banana 3, 2K) cost no credits, only clips do.
- For each head three pictures, each asked for in a chat of its own, with the first picture of the film uploaded under a name that nobody else has: the three portraits; the four views with the hair as in the film; that picture again with only the hair, before white (dark hair) or before one flat blue (fair, grey and red hair).
  With `gold` as the fourth argument `sheet4.py` cuts fair hair out of the blue without a violet edge. One head is 55 seconds of `head_fit.py` and `head_skin.py` and 60 to 90 of `hair_relief.py` on one core; two at a time fit into 8 GB, three did not.
- Skin: `aim` first. The portraits' light differs from one to the next, and heads that were right one by one stood side by side as if each came from another room.
- Hair: `gain` (blue, green, red) until our picture and the film's have the same colour, measured, not judged; `pale=1` leaves the hair its true colours: right for fair, grey and copper hair; dark hair without it, or it is black. Lighter than white there is nothing: strands cut off colour by colour went green, now they keep their hue.
- `ribbon` (hue, how far from it, least colour, highest and lowest place in mm from the eyes): a ribbon or a band in a plait keeps its colour. `close` (mm): a notch in the hairline where the parting begins is closed. A picture of only the hair often has one, and one looked through it at the scalp.
- **The edge towards the face is closed by itself** (`walls=0` switches it off): hair stands off the skin by its own thickness, and from 10 degrees beside the camera the wall behind shone through between forehead and hair. Now the edge goes back to the head.
- `beside_cheek` (mm; 8 to 9): for curls and single hairs that start under the ears. Where the picture draws them a little over the edge of cheek and jaw they climbed along the whole side of the cheek, a black ragged band from 12 degrees on; so many mm inside that edge they run into the head now. Not for smooth long hair that lies on the cheeks.
  `carve` (mm): what lies under the hair where a picture shows no hair within so many mm is not there. One doesn't see it, but it throws a shadow (a dark mark on Mrs. Lee's chest). To find out which layer something belongs to: move the layers one by one to `layers.set(9)`; `visible` is set anew in every picture.
- `shut` (mm²; Emma: 60): gaps between the locks beside the face, with skin of cheek or ear in them, are closed. In a photograph one sees a strand before a cheek, in the game light specks in dark hair. `deep` (mm; 18 if nothing is said, Emma: 45): how far the hair's edge towards the face goes back; for thick waves that stand far off the cheek. `begin` (mm; 1.1): that edge begins so far under the hair, not at its outermost dots.
- `skin_warm.py`: where a photograph was in shade under brow and nose the sheet came out grey-green once the light was taken out of it. `head_skin.py` calls it by itself; by hand for sheets that exist. Not for whoever has a white moustache or white brows (`WHITE`).
- Look at every head from -90, -60, -25, -14, 0, 14, 40, 90 and 150 degrees, each time 0.8 s after the camera got there: the hair changes its view in a third of a second, and pictures taken in between show faults that are none.
- **From above and behind** the head under the hair carries the strands of all four pictures, each place those of the picture that faces it (`CROWN` in `relief.ts`; it needs one more picture in the skin's program). Before, one saw a bald, brown patch between two views.
- A cap (`hat: { cap: [light thread, dark thread] }` in `people.ts`): hair and head are pressed down under it, however full the hair is in the pictures.
- Clothes: the studio's lamp is warm, and red, orange and brown cloth looked far stronger than in the film. Measure the same place in both pictures and move the cloth's colour about half of the way.

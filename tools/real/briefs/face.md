# A head that is the person in the pictures

Three pictures of a made-up person, one head of the MakeHuman mesh, and the head becomes that person: first its shape, then its skin.
The playable heads were fitted with `tools/real/face/hero.py`. The current game uses the portrait bake below. The older `hero_sheet.py` workflow remains useful for fitting diagnostics.
**Only people made by the picture generator, never a photograph of somebody real.**

## Rebuild the playable faces

Run `python3 tools/real/face/portrait.py shots/targets/skin public/real` from the project root. Append `woman` or `man` to rebuild a single head. The inputs are the six flat portraits and the shipped `hero-*.bin` rigs. The baker checks the front projection against the control points and the remaining eyelid vertices.

Each face WebP stores the square root of linear reflectance. The bottom margin also holds two iris samples and four samples of the whites. Keep this layout in sync with `heroEye` in `hero-skin.ts`. The desktop and phone sheets use the same normalized coordinates. `hero-portrait.ts` derives the slopes, cavity and roughness once when the character is made.

## The pictures
- `<who>-front.png`, `<who>-3q.png` (turned about 30 degrees to one side), `<who>-side.png` (looking to the right, seen from its right). About 1100 x 1400
  points, the face filling them (6 to 7 points a mm), plain light grey behind, soft light without shadows, the same moles in all three, hair combed back,
  ears free, no jewellery. Ask for "the same person" each time; small differences between them do no harm.
- What the generator calls a side view is seen from 75 to 80 degrees, not 90: the tools find that out by themselves.

## Once
`bash tools/real/face/setup.sh DIR` gets the finder of 468 face points (MediaPipe, Apache 2.0); then `export FACE=DIR`.

## 1. Shape: `shape.py JOB.json`
The job is described at the top of the file: the head's points, faces and how freely each point may move, and per view the picture, our own drawing from the same
place, and that place. It finds the points in both, works out where each picture was taken from, and gives the smoothest set of moves that brings our points onto
the picture's. What the finder gets wrong it gets wrong in both, so it falls out. Draw our head **at rest, without a smile, without glasses**. Two or three rounds
(move, build, draw, again) bring the middle difference under 0.5 mm. It stays there; more rounds change nothing.

Read by hand, once per person (pictures with a grid of pixels help), because the finder does not see them well:
- the ears: up to 31 marks, `EAR` in `lib.py` says which point of the mesh each one is; in every view that shows the ear. They matter: MakeHuman's ears sit
  12 mm too far back, and then the cheek looks long and empty from three quarters. From the front edge of the ear to under the nose it is about 128 mm for men, 120 for women.
- the lids: a few points along each edge, in mm from the middle of the iris (`man-points.json` shows how);
- in the side view the eye's outer corner, the corner of the mouth, the back of the nostril's wing. The outline of nose, lips and chin is read by itself.

How far away a picture was taken cannot be told from its points: everything is taken as 1.5 m, or the numbers run off from round to round.

## 2. Skin: `skin.py JOB.json`
Every spot of the head's sheet looks up where the pictures show it. Pictures are bent a little so that all points lie on the head's own (lips, lids and nostrils
too: tie them, or white of the eye lands on a lid). Their light is taken out, the views are laid over each other, large patches softly and fine things within a few
mm; the side nobody sees is taken from the other one, without its moles.
- `film.json` says what the game's light and film make of a skin colour. Another film or another skin material: measure it again (plain colours on the head, one
  drawing each), or everything comes out too pale or too orange.
- `colour` is what the skin shall look like on average in even white light.
- `tune`: draw the head once with the first sheet, bare, from the pictures' own places, and give those drawings back. The tool compares patch by patch and corrects
  the sheet. This is what makes the skin right: before, ours was 15 to 22 (of 255) off in green and blue.
  By eye the two are the same afterwards; a second run prints how much is left. The body's colour (`TAN` in `hero-skin.ts`) then has to follow: give it
  the colour the painted sheet has at the side of the neck, or neck and chest look like somebody else's.
- Pores, relief and gloss are made from the same sheet when the game draws it (`hero-skin.ts`, `uPic`): nothing more to download.

## 3. What the finder's points do to a mesh, and how it is made good (`tools/real/hero_face.py`)
Points pulled one by one onto a picture bring the face's proportions, but they tear the fine net round eyes and mouth and leave a head a little lopsided. One sees it at once when the head is drawn
in plain grey, and in colour as "something is odd": a tired eye, a sharp ridge on the nose, lips with steps. So:
- `EVEN=1` for the fitting rounds (`even` in `face/hero.py`): nose and ears take the mean of both sides, the moves are smoothed from point to point.
- Mouth: its form is that of the clean head from before the fit, stretched so that corners, edges and the line between the lips lie where the pictures have them (`lips`, line by line across the lips).
- Eyes: **lay the eyeballs into the side and three-quarter pictures first.** Ours lay 6.5 and 9 mm too deep; no lid looks right over such a ball. `"eyes": {"ahead": mm}` in `<who>-points.json`. The skin from
  the lids to brow, temple, cheek and nose is then spanned anew between the drawn lids and the first ring that is right (`"rows"`).
- Shut lids: the upper one unrolls line by line on the ball, the cornea's bulge counted, otherwise the iris shows through it in every blink. Always draw `blink` at 0.5 and 1.
- Teeth 3 mm below the upper lip's inner edge, the lower ones close behind them, the tongue low; the inside of the mouth marked as dark as the nostrils (`lines`), back teeth darker (`hero.ts`, `toothM`).
- Movements of the mouth (`lively`): the base targets squeeze the skin beside the corners into a crease; every move is evened out over the cheek, the smile is made anew (corners more out than up, cheeks rise).

## 4. A little other than the picture
- `"charm"` in `<who>-points.json`: small deliberate departures of the shape (slimmer nose, corners of the mouth, cheek, jaw, brows; mm or shares). They are left out while a head is being fitted: **set `HERO_PLAIN=1`
  for the rounds**, or the fit takes them back; then build without it and run `hero.py who 0` once, so that the sheet is tied to the changed head.
- `"skin": {"soften": ...}`: kinder skin (shade under the eyes, patches, freckles, the brow's rim), described at the top of `face/skin.py`. `AGAIN=1` for `hero_sheet.py`: only the finish has changed, the last
  colour correction holds.
- Judge at the distance of a talk (0.9 m, 35 degrees) and at walking distance, in the sun and in a room, never from the close-up alone.

## Afterwards
- Hair starts where the pictures have it: read the hairline off the sheet's hair mask (angle round the head, height over the pupils).
- The sheet shows brows already: only a few fine hairs on top (`brows(..., painted)`), otherwise they lie there like a mat.
- Lashes grow from the drawn edge of the lid, each eye by itself (`lidLashes`).
- Inside the nostrils the mesh needs its own darkness (ambient shade), or skin colour shows in there.

# Games B: lotería, karaoke, cinema

Rules, words, scores, times and controls are the game's own; only the drawing is new. All three were played in the game itself on the phone size,
every picture checked for the old look (`game.cinematic.eye()` in each frame): none. (The whole game on the computer tier does not fit into this
machine without a graphics card; the computer pictures come from the pages below.)

## Lotería, on the square (`src/game/real/games/loteria.ts`, `loteria.css`)
- The game says what is on the table (`LoteriaMode.view`), `cinematic.ts` hands it on (`T.loteria()`).
- **Don Beto** and **Doña Toña** have faces of their own (`cast/people.ts`: `beto`, `tona`; `body:` = whose measures they have). His palm hat is made in
  `hat()`. He turns to the deck, lays the old card on the pile, brings the next one up and shows it; by ear it shows its back and is turned over.
- **Cards**: the game's pictures printed on old paper (`print`): white edge, thin black line, number, colours a hair out of place, rubbed corners.
  The same paper on the board of the panel (`loteria.css`), which is a painted board with beans.
- The learner sits at the table, leans over the board and lays a bean for every card covered; so does Doña Toña on hers. The boards are this round's.
- Bulbs on wires under the canopy, a lamp on both faces (`Npc.light`, new in `cast.ts`: a lamp for whoever is out of doors).
- Camera (`film`): fits him and his card into whatever part of the screen the panels leave free; at the end the learner and Doña Toña.
- `Life.lead` (cast/life.ts, new): leads a hand of anybody in the cast to a place.

## Karaoke, in the café (`games/karaoke.ts`, the corner itself: `rooms/karaoke.ts`)
- A low stage where the game has it (a table of ours stood there), a painted wall with an arch of bulbs, loudspeakers, a second microphone, songbook.
- The singer holds the microphone to the lips while words are sung, before the chest while they wait, down by the side after the bow; breath, sway,
  the free hand speaks along, goes up for the clap and claps against the other. The mouth follows the words. The bulbs answer the clap.
- The guests turn their heads to the stage and clap at the end, each in their own time (computers: seen from beside the singer).
- Cameras: `games/marks.ts` (`KARAOKE_VIEW` in `karaoke/stage.ts`), so the game's own framing goes on working.
- Without songs on this machine: tested with a made-up song of four lines put into the radio.

## Cinema, in the museum (`games/cinema.ts`, `cinema.css`)
- The film is the game's, pixel by pixel. Round it: a small old hall seen from a seat: velvet curtain that opens as the lamps go down and closes at
  the end, valance with a gold fringe, footlights, sconces, seats, seven people, the projector's light in the dust.
- The hall's only light is what the film shows (`read`: its average colours, left, middle, right), so it changes with every shot.
- `cinema/hall.ts` is the hook; without the look the game draws as before.

## To look at them
- Karaoke: `REAL_PORT=5211 node tools/real/games.mjs OUT karaoke '{"name":"a","do":[["sing"]],"t":3}'` (`sing wait listen lead clap end pick`).
- In the game, with its clock turned by hand: `tools/real/steps.mjs … --stay` (new: `{"film": seconds, "fps": 12, "pic": name}` takes the whole screen).
**Third round, karaoke** (review 17, 24 Dec 21:30; beside `karaoke.jpg`). Camera 1.7 m nearer (`KARAOKE_VIEW.aim`): the singer fills 80 % of the height. The microphone 5 cm before the lips and below them, so that one sees the mouth; a vowel for each syllable
(`VOWELS`: open, wide, round, teeth; a tenth of a second from one to the next). The weight goes from leg to leg (hips 8 cm), the free heel keeps time: legs have places of their own in `body()` (added to what the last picture left they ran away). Light from the
window side with the lamp of the talks, real shade on boards and painted board (`fall.ts`; a second one stands upright). Guests turn to the stage one after the other (0.85 s, then up to 1.5 s later), whoever has it behind them turns on the chair; hands stay on what they hold.
Whoever moves a guest's bones after `pose`: call `o.root.updateMatrixWorld(true)`, or nobody sees it.
**Cinema, sixth round** (24 Dec 23:20; judged against a film's own picture of an old cinema; 7.5 before, 7.8 now). The film's picture is a little smaller on wide screens (`HALL.rect`, 0.78), so that one sees the valance and the wall beside it: grooved boards, a lamp of milk glass on a brass arm (lit before and after),
the way out in green on very wide screens. The black cloth round the picture carries a glow of the film's own light (`halo`), the sides of the opening are dark (they were a bright blue strip), seats and heads are darker with a brighter edge against the screen. Two pairs look at each other now and then, some laugh (`lively`). Phones upright: only the light changed.
Open: hair in thick strands from near; the wall under the stage is plain.
**Cinema, seventh round** (25 Dec 1:27; 8.1 before, 8.4 now): seats of real velvet (piping, five channels, pile rubbed pale at the top), curtains brushed in clouds with a double hem, grain in all wood, plaster that is not even, tin hoods on the footlights, hair that takes the light as one head of it
(`aged(material, key, code)` in `games/cinema.ts`: gives any of the hall's surfaces such marks by its place). No new downloads; phones 117,000 triangles, computers 372,000.

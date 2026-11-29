# Puerto Colibrí's look: how the town is restyled

Maple Harbor's 3D town (src/game/world/) becomes Puerto Colibrí's in the Spanish edition, area by area. The rule is
the one for the whole edition: **one engine, never a copy**. The town builder stays shared; the Spanish edition
switches looks on through its theme, `src/editions/es/game/world/theme.ts` (the base `src/game/world/theme.ts` has
every switch off, so Maple Harbor is built exactly as before).

## Done: the zócalo and the mercado (the model area)

- **The kiosco** replaces the fountain in the middle of the square (`addKiosco` in town.ts): an octagonal stone
  platform with steps on the south side, green iron columns and railing, a red tiled cupola with a lantern. The
  pigeons peck round it; Rosa's bench, the chatting pair and Lucy keep their places.
- **Papel picado** from the kiosco's eaves to eight points round the square (`makePapelPicado`): cut-paper flags
  with holes, in one mesh, swaying a little.
- **Palms** at the square's corners and edges (`makePalms`): one instanced mesh with swaying crowns; a palm whose
  spot is taken by another solid thing is left out.
- **The stalls' signs** in Spanish (Flores, Frutas, Verduras, Pan dulce); the small white gazebo is gone.
- **Colours**: the buildings round the square and along the main street painted as in a Mexican Caribbean town
  (theme `buildings`); every sign carries the Spanish place name (theme `locationSigns`).
- **The Mercado Municipal inside** (`mercado()` in interiors.ts): Doña Licha's fruit and vegetable stall where the
  supermarket's checkout is (her spot and the learner's are the same), produce, a scale, bananas on a beam, a chili
  and spice stall, a juice stand, groceries at the back, papel picado under the roof; the shoppers stand at the
  stalls (roomPeople.ts).
- **Draw calls** (phone size, the camera on the square; `game.renderer.info.render.calls`): see docs/es/REPORT.md.

## Done: the outdoor town (4 Nov 2026, tasks 1–5, the vehicles and the sounds)

All of it is switched on by theme fields (src/game/world/theme.ts documents each one; Maple Harbor's values switch
everything off) and built by `src/game/world/mexican.ts` (new shapes) and a few theme checks in town.ts, car.ts,
ambient.ts, audio.ts and Game.ts. The solid pieces are merged into two vertex-coloured meshes (`town-mx`, which casts
shadows, and `town-mx-small`, which doesn't) and every new sign is a cell of one texture (`SignAtlas`, one mesh): the
whole restyle adds three meshes (four draw calls, with `town-mx`'s shadow) and takes away more than that (the roof
kits, a yacht, the chimneys, the mailboxes, the beach umbrellas' towels, the stop signs' octagons, the flags).

- **Task 1, the malecón and the beach** (`malecon`, `palapas`, `lanchas`): paving with its joints from Harbor Road's
  sidewalk to a low white wall with a stone cap and pillars, open where steps would go down to the sand (about every 24
  m) and where the pier's boardwalk crosses; benches facing the sea; the lamp posts along the beach carry two lanterns
  on an arm; palms instead of the street trees along the beach (the trees keep their random numbers, unseen); a "Tours a
  los cenotes" kiosk (a teal hut with a thatched roof and its painted sign) by the pier; a "Malecón" tile plaque; twelve
  palapas with two wooden loungers each instead of the four umbrellas; lanchas (white, a coloured stripe, an outboard)
  afloat by the pier and three pulled up on the sand instead of the yachts; Restaurante El Muelle under a palapa roof
  (BuildingLook `roof: "palapa"`).
- **Task 2, the main street's shops** (`buildings`, `mexican`, `parkedCars`): the car rental, the gas station, the
  clinic, the gym, the apartments, the bus terminal and El Muelle in Mexican colours (the trims and awnings reuse
  colours the square already has: each new one is a draw call everywhere in town); every flat roof painted red with a
  parapet and one to three tinacos (black water tanks; sometimes a white gas tank) instead of the vents, hatch, air
  conditioner and water tank on legs (the airport and the office tower keep theirs); iron bars on the ground floor's
  front windows (all round on the houses); the shops' and restaurants' signs painted by hand (a coloured board, outlined
  italic letters, little painted flowers); pale-trimmed buildings' printed signs in a dark ink (Correos was cream on
  cream); the hotel's and the post office's flags Mexican; the parked cars five vochitos and five small sedans in
  Mexican colours.
- **Task 3, the church** (`church`): a parroquia at the square's east end beside the Policía Municipal, facing the
  kiosco across the square: an ochre nave under a white barrel vault with buttresses and small arched windows, a facade
  with pilasters, an arched wooden door at the top of three steps and a round window, and an espadaña with three bells
  in two tiers and a cross. The bench that stood there is gone. Built there because the north side has no room
  without moving the stalls and Lucy. **It stays there** (PLAN.md open question 2, answered 5 Nov): from the east
  end it faces the kiosco across the zócalo, as Mérida's cathedral stands on the east side of the Plaza Grande and
  faces the square. Nothing moves.
- **Task 4, the street furniture** (`streetSigns`, `stopWord`, `taxi`, `busSign`, `topes`, `foodCart`, `townSigns`):
  blue street name blades at eight corners (see the town facts); ALTO on the stop signs; a "SITIO DE TAXIS" sign and a
  white-and-green taxi at the stand; "PARADA" at the bus stop; three topes (yellow and black) with their TOPE warning
  signs, two across Juárez at the square's ends and one across del Puerto; an elote cart (a tricycle with a steaming
  pot, a striped parasol and its painted sign, "Elotes · Esquites") on the square by Juárez; the outdoor posters and
  notices in Spanish (the museum's banners "Colores de la noche", the mercado's, the clinic's, the gym's hours from
  s35, "SE VENDE" on the convertible, "Fiesta → al patio").
- **Task 5, the residential streets** (`buildings`, `mexican`, `bougainvillea`, `tiendita`): the five houses in bright
  colours with flat roofs, parapets and tinacos, a low wall (barda) with an iron gate standing open instead of the
  picket fence, a potted plant where the mailbox stood (the same colliders), no chimneys; bougainvillea climbing beside
  the door and spilling along the top of the wall on the houses and on four buildings of the square and the main
  street (Café La Ceiba, La Cocina de Lucía, Información Turística, Estética Tijeras); "Abarrotes Las Palmas", a
  tiendita in the ground floor of Departamentos Las Palmas at its corner (s81, s82: "hay una tiendita en la esquina"):
  shelves of goods, a counter, the shutter rolled up, crates of bottles, its painted sign, and a painted sign on the
  side wall ("Refrescos · Botanas · Recargas"); no brand anywhere.
- **The vehicles** (`traffic`, car.ts): among the passing cars, the city bus of route 7 (s67b: white over turquoise, the
  7 lit in amber over the windshield; 9.6 m long, so the traffic's gaps and the player's collision follow each
  vehicle's length), a colectivo (a white van with a stripe and its route board) and two white-and-green taxis.
- **The sounds** (`sounds`, audio.ts `townSounds`): made on the spot like the gulls, no recordings: the church bell
  (three to six strokes every one and a half to two and a half minutes, louder near the church), the street vendors
  round the square (the knife grinder's pan pipe, the ice-cream cart's bells, the camote cart's steam whistle) and in
  the streets of houses the gas truck going by with its tune (a jingle of our own) or the garbage truck's hand bell
  (s82).
- **Cost** (`renderer.info.render`, the same 14 views at the same moments in both editions, quality "high"): the draw
  calls are 2–9% fewer than Maple Harbor's at every view but one (the church seen across the square on a phone, +3%);
  the triangles are 11–26% more (24 to 45 thousand: mostly `town-mx` drawn again in the shadow pass, the bougainvillea
  and the palms; the window bars are flat strips, the roof parapets and tinacos cast no shadow). Draw calls per view,
  Maple Harbor → Puerto Colibrí:

  | View | Desktop (1280×800) | Phone (375×812) |
  |---|---|---|
  | the zócalo from avenida Juárez | 200 → 187 | 168 → 159 |
  | the church across the square | 227 → 220 | 156 → 161 |
  | Juárez and Ceiba, east | 310 → 298 | 240 → 227 |
  | avenida Juárez, west | 227 → 209 | 212 → 195 |
  | Juárez and Itzamná, east | 215 → 202 | 179 → 168 |
  | the malecón and the beach | 131 → 126 | 131 → 128 |
  | along the malecón, west | 167 → 154 | 139 → 132 |
  | El Muelle | 145 → 137 | 144 → 136 |
  | the palapas | 117 → 108 | 101 → 94 |
  | the taxi stand | 169 → 163 | 154 → 151 |
  | the tiendita, calle Hidalgo | 214 → 207 | 155 → 144 |
  | Casa de Diego y Natalia | 182 → 168 | 165 → 150 |
  | calle Hidalgo, east | 235 → 218 | 179 → 166 |
  | Calle de los Cedros | 145 → 133 | 139 → 128 |

- **Maple Harbor unchanged**: the same 28 views of the English edition rendered before the change (from a copy of the
  base commit) and after it: pixel-identical (time and Math.random driven by hand, GPU rendering; a run now and then
  differs from any other by ±1 in one colour channel at a few scattered pixels, the same with unchanged code, so a
  check is repeated); a hash of the whole built town (all 1,085 objects' geometry, materials, transforms and canvas
  pixels, the colliders, seats and doors): identical; the English fingerprint (tools/fingerprint.ts): identical.
  Every switch is off in Maple Harbor and no new random number is drawn from the town's stream (the roof boxes'
  draws now happen only on roofs that are flat in layout.ts, which is where they always happened).
- **Pictures**: Maple Harbor above, Puerto Colibrí below, at phone size (the malecón, the church, avenida Juárez with
  route 7's bus, Calle de los Cedros):

  ![Before and after](img/outdoor-1-phone-before-after.jpg)

  | | |
  |---|---|
  | ![The church](img/outdoor-2-church.jpg) | ![The malecón](img/outdoor-3-malecon.jpg) |
  | The parroquia across the zócalo, a TOPE on avenida del Puerto | The malecón, a palapa, lanchas on the sand |
  | ![Roofs and signs](img/outdoor-4-roofs-signs.jpg) | ![The tiendita](img/outdoor-5-tiendita.jpg) |
  | Red roofs, tinacos, painted signs, a Mexican flag | Abarrotes Las Palmas, a vochito, a street sign |
  | ![The houses](img/outdoor-6-houses.jpg) | |
  | Calle de los Cedros: bardas, iron gates, bougainvillea | |

### What's left outdoors

- ~~The church's place~~ **Answered (5 Nov): it stays at the east end**, facing the kiosco, as Mérida's cathedral
  faces the Plaza Grande (PLAN.md open question 2). Nothing moves.
- **The sounds** are made on the spot, like Maple Harbor's gulls and birds: recordings (a real church bell, a gas
  truck's jingle, vendors calling "¡Elotes!") would sound better, and would need the owner's files.
- The small things still as in Maple Harbor (the mercado's carts, the blue mailbox, Ximena's picket fence, the autumn
  trees, Station Road without a name) and task 8 (the cenote and the ruins): done 5 Nov, see "Done: the last details".

## Getting around (from the 3D town)

**The dialogue follows the 3D town, not the other way round** (the lead's decision, 5 Nov 2026, after the s62 audit
found that the town followed none of Don Chuy's directions; Maple Harbor had the same mismatch and stays as it is).
Measured from `src/game/world/layout.ts` (every door: the facade's middle, the gym's off-centre), the Spanish theme
(street signs, colours, the church) and walked in the running game (5 Nov). Distances are along the sidewalks and
crosswalks, to the door. "Left" and "right" are as you step out of a door facing the street. North is the sea.

**How far is far.** The town is small: avenida Juárez is about 240 m long; a block is about 70 m along it and about
45 m between it and the streets parallel to it. The game walks a block in about 15 seconds (4.4 m/s); the
conversations speak the town's own time, **about two minutes a block**, in the figures people use:

| On foot | Said |
|---|---|
| across the street, next door, the corner (up to ~50 m) | "aquí enfrente", "aquí al lado", "un minuto" |
| about a block (50–110 m) | "a una cuadra", "a dos minutos" |
| about two blocks (110–170 m) | "a dos cuadras", "a cinco minutos" |
| the far ends of town (170–250 m: the clinic, the gas station, the lighthouse) | "a diez minutos" |

Out of town (the cenote, the ruins, the beaches further on) is the conversations' own: by colectivo or taxi. The
airport is both: see "Out of town" below.

### The streets (on the signs)

- **avenida Juárez**, the main street, runs west–east through the middle: the meadow and Cenote Ka'an past its west
  end, the airport closing its east end. The colectivos, the city bus and the taxis go along it.
- **avenida del Puerto** runs along the sea, one block north of Juárez: the malecón and the beach on its north side.
- **calle Hidalgo** runs one block south of Juárez (inland): houses, the gym and the bus stop, the bus terminal, the
  clinic. **calle Uxmal**, a block further south, has nothing facing it.
- From the sea inland, crossing them all: **calle Flamboyán** (west), **calle Ceiba** (along the zócalo's west side)
  and **calle Itzamná** (east). Name blades stand at the corners of Juárez with Flamboyán, Ceiba and Itzamná, of
  del Puerto with the same three, of Hidalgo with all three (Itzamná's since graphics round 3, on the clinic's corner),
  and of Uxmal with all three.

### What's across the street from what

Avenida Juárez, west to east (the sea side ↔ the inland side):

| North side | South side |
|---|---|
| Hotel Mar Azul, on the corner of calle Flamboyán | Farmacia del Puerto (green), on the corner of calle Flamboyán |
| *calle Flamboyán* | *calle Flamboyán* |
| Información Turística (green) | Café La Ceiba: green-and-white awning, tables outside, bougainvillea |
| a crosswalk from Información Turística's door … | … landing between the café and La Cocina de Lucía |
| Museo de la Costa Maya: big, cream, columns at the door | La Cocina de Lucía (red awning; across from the museum's west end), Boutique Hilos (across from the museum's door), Estética Tijeras (pink; on the corner of Ceiba, across from the museum's east end) |
| *calle Ceiba* | *calle Ceiba* |
| the zócalo's west part | Banco del Puerto (yellow, white columns, the ATM by its door), on the corner of Ceiba |
| the zócalo's middle: the kiosco | a crosswalk between the bank and Correos; Correos (coral), straight across from the kiosco |
| the zócalo's east end: the church facing the kiosco; the Policía Municipal on the corner of Itzamná | Línea Clara (the office tower) |
| *calle Itzamná* | *calle Itzamná* |
| the park | Renta de Autos Colibrí; Gasolinera El Faro (the last building) |
| the sitio (taxi stand) at the avenue's east end, by the airport | |

- **calle Flamboyán**: from Juárez one block north to the sea, the Mercado Municipal on its corner with avenida del
  Puerto (east side; the market's door is on del Puerto), the hotel's back wall on the west. From Juárez one block
  south to calle Hidalgo: Departamentos Las Palmas on the south-west corner (the tiendita "Abarrotes Las Palmas" in its
  corner) and Casa de Ximena across Flamboyán from it.
- **avenida del Puerto / the malecón**: on the south side the mercado and the museum's back; across from them on the
  malecón the "Tours a los cenotes" booth and Restaurante El Muelle out on its pier (behind the museum). Then the
  zócalo's north side, its tianguis stalls facing the beach; the park; the beach's quiet east end, with the lighthouse
  on its rocks offshore; Brotecito where the avenue ends.
- **calle Ceiba**: along the zócalo's west side, the museum's east wall across it. South of Juárez, Estética Tijeras and
  the bank on its corners, then one block to calle Hidalgo: the bus stop "Parada · Calle Ceiba" on Hidalgo just west
  of the corner, in front of Gimnasio Colibrí; a pink house on the opposite corner; the bus terminal a little east, on
  Hidalgo's south side.
- **calle Itzamná**: the police and the park on its corners with Juárez, Línea Clara and the car rental south of it;
  one block south, on calle Hidalgo a little east, the **Clínica Familiar** (facing Hidalgo; its back is behind the car
  rental), and across Hidalgo from it Doña Margarita's drive (Calle de los Cedros, p25) between a green and a blue house.
- **calle Hidalgo**, south side, west to east: Las Palmas, Casa de Ximena (its garden gate on the east side), Casa de
  Diego y Natalia, the gym with the bus stop in front, the pink corner house, the bus terminal; past Itzamná the green
  house, the drive, the blue house.

### From the visitor center's door

Información Turística, avenida Juárez, north side. Left = toward the zócalo (east), right = toward calle Flamboyán.

| Place | The way | Walk |
|---|---|---|
| Café La Ceiba | straight across the avenue (the crosswalk is right there): the green awning, next to La Cocina de Lucía | 30 m · aquí enfrente |
| La Cocina de Lucía | across the avenue, a few steps left: the red awning, next to the café | 32 m · aquí enfrente |
| Museo de la Costa Maya | left: next door | 36 m · aquí al lado |
| Hotel Mar Azul | right, across calle Flamboyán: the big building on the corner | 36 m · un minuto |
| Farmacia del Puerto | right to the corner: across the avenue, across from the hotel | 48 m · un minuto |
| Boutique Hilos | left: across the avenue, across from the museum's door | 48 m · un minuto |
| Estética Tijeras | left one block: across the avenue, on the corner of calle Ceiba | 62 m · dos minutos |
| the malecón, the beach | right; at the corner right again: calle Flamboyán down to the sea | 56 m · dos minutos |
| Mercado Municipal (the taquería next to it) | right; at the corner right, one block to avenida del Puerto: on that corner, on the right ("aquí atrás") | 60 m · dos minutos |
| Banco del Puerto | left one block to calle Ceiba: across the avenue, on the far corner | 86 m · dos minutos |
| "Tours a los cenotes" | right; at the corner right, to the sea; right along the malecón: next to El Muelle's pier | 87 m · dos minutos |
| the zócalo, the kiosco, the tianguis | left one block: across calle Ceiba, on the left | 62 m to the square, 92 m to the kiosco · dos minutos |
| Departamentos Las Palmas, Casa de Ximena | right to the corner; left, across the avenue, down calle Flamboyán one block to calle Hidalgo | 90 m · dos minutos |
| Correos | left one block, past calle Ceiba: across the avenue, next to the bank, across from the kiosco | 103 m · dos minutos |
| Restaurante El Muelle | as the tours booth, a few steps on: out on its pier, on the left | 104 m · dos minutos |
| Casa de Diego y Natalia | as Las Palmas, then left along calle Hidalgo | 106 m · dos minutos |
| Parada · Calle Ceiba (the city bus) | left to calle Ceiba; right, across the avenue, one block to calle Hidalgo: on the right, in front of the gym | 114 m · cinco minutos |
| the church | left one block to the zócalo: at its far (east) end, facing the kiosco | 116 m · cinco minutos |
| Policía Municipal | left two blocks, past the zócalo: on the corner of calle Itzamná, next to the church | 120 m · cinco minutos |
| Línea Clara | left two blocks: across the avenue, before calle Itzamná | 125 m · cinco minutos |
| Terminal de Autobuses | as the bus stop; at calle Hidalgo it's on the left, past the pink corner house | 166 m · cinco minutos |
| the lighthouse | to the sea by calle Flamboyán, then right along the whole malecón: on its rocks off the east end | 182 m · diez minutos |
| Renta de Autos, Gasolinera El Faro | left along Juárez past calle Itzamná: across the avenue | 156 m, 192 m · cinco, diez minutos |
| Clínica Familiar | left two blocks to calle Itzamná; right one block to calle Hidalgo; left: on the left | 206 m · diez minutos |
| the sitio, the airport | left to the end of avenida Juárez | 198 m · by taxi (below) |

### From the hotel's door

Hotel Mar Azul, avenida Juárez, north side, on the corner of calle Flamboyán (the corner is on the left).

| Place | The way | Walk |
|---|---|---|
| Farmacia del Puerto | straight across the avenue | 42 m · aquí enfrente |
| Información Turística | left, across calle Flamboyán | 36 m · un minuto |
| Café La Ceiba | left across calle Flamboyán, then across the avenue at the crosswalk (or the other way round) | 47 m · un minuto |
| La Cocina de Lucía, the museum | the same way, a little further | 64 m, 69 m · dos minutos |
| the malecón, the beach | left to the corner; left up calle Flamboyán to the sea | 72 m · dos minutos |
| Mercado Municipal | left to the corner; left up calle Flamboyán one block: on the right, on avenida del Puerto | 76 m · dos minutos |
| Departamentos Las Palmas | across the avenue; down calle Flamboyán one block to calle Hidalgo: on the right-hand corner | 86 m · dos minutos |
| Restaurante El Muelle | left to the corner, left up calle Flamboyán to the sea, right ~50 m: out on its pier | 120 m · "a dos cuadras", cinco minutos (s68 ✓) |
| Banco del Puerto, Correos | left along Juárez one block, past calle Ceiba: across the avenue | 119 m, 136 m · cinco minutos |
| the zócalo | left along Juárez one block, across calle Ceiba | 125 m to the kiosco · cinco minutos |
| the church, Policía Municipal | left two blocks, at the zócalo's east end | 149 m, 153 m · cinco minutos |
| Terminal de Autobuses, Clínica Familiar | as from the visitor center, a block further | 199 m, 239 m · diez minutos |
| the airport | the far end of avenida Juárez | 231 m · by taxi |

### From the zócalo's kiosco

The middle of the square; its steps face avenida Juárez (south), the tianguis stalls and the sea are behind it
(north), the church in front of its east side. Doña Carmen's bench (s69) is 15 m south-west of it, facing Juárez;
Doña Mari's flower stall (s91a) 19 m north-west, in the stalls' row.

| Place | Where | Walk |
|---|---|---|
| the church | the square's east end, facing the kiosco | 25 m |
| Policía Municipal | the square's south-east corner: on Juárez at calle Itzamná, next to the church | 38 m · un minuto |
| Correos | straight across avenida Juárez (the crosswalk between the bank and Correos) | 42 m · un minuto |
| Banco del Puerto | across Juárez, a little west, on the corner of calle Ceiba | 43 m · un minuto |
| the malecón, the beach | behind it: past the stalls, across avenida del Puerto | ~40 m · un minuto |
| Línea Clara | across Juárez, a little east | 64 m · dos minutos |
| Museo de la Costa Maya | west, across calle Ceiba (its door is on Juárez) | 65 m · dos minutos |
| Estética Tijeras, Boutique Hilos, La Cocina de Lucía, Café La Ceiba | west along Juárez, across calle Ceiba, on the far side of the avenue | 60, 74, 91, 108 m · dos minutos |
| Información Turística | west along Juárez, past the museum, on this side | 92 m · dos minutos |
| Mercado Municipal (the taquería) | west along avenida del Puerto, past the museum's back | 92 m · dos minutos |
| Restaurante El Muelle, the tours booth | on the malecón, west, behind the museum | 92 m, 89 m · dos minutos |
| the lighthouse | on the malecón, east, past the park: on its rocks offshore | ~90 m · dos minutos |
| Renta de Autos, Gasolinera El Faro | east along Juárez past calle Itzamná, on the far side | 75 m, 110 m · dos minutos |
| Parada · Calle Ceiba, Terminal de Autobuses | across Juárez, down calle Ceiba one block to calle Hidalgo (the stop to the right, the terminal to the left) | 103 m, 123 m · dos, cinco minutos |
| Clínica Familiar | across Juárez, down calle Itzamná one block, left on calle Hidalgo | 124 m · cinco minutos |
| the sitio, the airport | east to the avenue's end | 115 m · by taxi |
| Hotel Mar Azul, Farmacia del Puerto | west along Juárez two blocks, past calle Flamboyán | 125 m, 138 m · cinco minutos |
| Departamentos Las Palmas | west two blocks, then down calle Flamboyán one block | 181 m · cinco minutos |

### Named in the conversations, not built

A learner who goes looking won't find these; where they are, so that every conversation says the same:

- **the taquería "junto al mercado"** (s62, s69, s83): beside the mercado's door on avenida del Puerto (no stand yet).
  Cochinita tacos in the morning until they run out, before noon (s69); fish tacos at midday (s69); tacos for dinner in
  the evening (s83: Andrea's place to eat before the Friday music).
- **the cocina económica** ("de la calle Ceiba", s69; "de la esquina", s88): on calle Ceiba just south of Juárez,
  behind the bank ("a la vuelta del banco"): two minutes from the zócalo and from Línea Clara.
- **the dentist**, Clínica Dental Coral (s76: calle Hidalgo 12, "a una cuadra del zócalo"): on calle Hidalgo, a block
  south of the zócalo across avenida Juárez (since the s76 audit; it was calle Morelos, which isn't in the town).
- **the casa de cambio** (s62: "la casa de cambio de la avenida Juárez… saliendo, a la izquierda, hacia el zócalo"): on
  avenida Juárez between Información Turística and the zócalo. Tourists change dollars and euros there; the bank changes
  only US dollars, and only for its customers (s78; the lead's decision, 5 Nov 2026).
- **the mechanic and the vulcanizadora (tire shop)** (s71b): on calle Itzamná where it leaves town, inland past calle
  Uxmal. The way to the highway from the gas station: out to the left, then left again on calle Itzamná, which runs
  out of town (there are no traffic lights in town).
- **La Palapa**, Memo's restaurant on the malecón (s86: Mexican food, not seafood, so it never competes with El Muelle;
  about $200 a person), and **the new café on the malecón** (s63): the malecón has El Muelle and the tours booth; the
  lavandería "de la esquina" (s82): Las Palmas' corner is the tiendita's.
- The learner's addresses (calle Ceiba 15, s65a; calle Flamboyán 23 "entre Hidalgo y Juárez", s65b) are lots without a
  building, which is fine.

### Out of town

- **The airport**: in the 3D town the terminal closes the east end of avenida Juárez, about 200 m from Información
  Turística, with the sitio beside it. The conversations treat it as the edge of town, reached by taxi (s62: "Está al
  final de la avenida Juárez… mejor tome un taxi"); at the sitio, which stands next to the terminal, Don Rigo says "El
  aeropuerto está aquí al lado" and quotes no fare to it (s66, since its audit: the old $350 is gone).
- **Cenote Ka'an**: past the meadow at the west end of avenida Juárez. Since 14 Nov one walks out to it along the sacbé and swims in it ("Convertibles, the lancha, Cenote Ka'an"); the conversations' cenote is another, twenty minutes by colectivo (s69, s62). Since 15 Nov the cave's mouth at its far side leads into the aluxes' grotto: five chambers, glyph stones found by ear, two aluxes to talk with (docs/es/GRUTA.md).
- **The ruins**: on the rocky point past the beach's west end; half an hour on foot along the beach (s69).
- s62's trips (a cenote, the ruins of Tulum, Xcacel, Chemuyil) are further on, by colectivo.

### Facts the conversations share (5 Nov)

- **The taquería** is next to the mercado (s62, s69): cochinita in the morning (it runs out before noon, s69), tacos for
  dinner in the evening (s83).
- **The museum**: general admission $80; $40 for students and seniors (INAPAM); free on Sundays for Mexicans and
  residents, not for visitors; open 10 to 5, closed on Mondays (s70, s62, s69).
- **Colectivos**: white vans along the avenue, no timetable ("pasan cada rato"), waved down by hand, paid to the driver
  in cash when you get off (s62, s69). The city bus (route 7) is paid on boarding, $12 (s67b).
- **Cenotes and ruins** open early, around eight, and close in the afternoon (s62, s69); the beach never closes.
- **At night** downtown is safe, with people out until late; the beach at night, better not (dark), and no swimming at
  night (s69, s62).
- **Taxis** have no meter: agree on the fare before getting in (s66, s62). They are hailed on avenida Juárez ("pasan
  muchos por la avenida: nada más levante la mano", s69), or taken at the sitio, which stands by the airport at the
  avenue's east end (s66).
- **Café La Ceiba** (s72, s62): open every day, 7 a.m. to 9 p.m.; pesos only ("aquí solo aceptamos pesos").
- **Farmacia del Puerto** (s75): open every day, 8 a.m. to 10 p.m.; pesos only, cards accepted ("Solo aceptamos pesos,
  pero puede pagar con tarjeta").
- **Correos** (s79): a postcard stamp abroad is $15, one price for every country (the top of Correos de México's 2026
  rates: the town's simplification); a parcel to the US needs a declaration and an ID (said once, with no figures).
- **La Cocina de Lucía** (s73, s69): takes reservations ("¿Tiene reservación?"); walk-ins wait about ten minutes in the
  evening.
- **Banco del Puerto** (s78): opening an account needs the passport and the residence card (both), a proof of address
  from the last three months and the CURP (usually on the residence card); the bank changes only US dollars and only for
  its customers, so tourists go to the casa de cambio on Juárez (s62).
- **Departamentos Las Palmas** (s81, s82, p24, p29): the learner rents 1B on the first floor (the 3D sign "DEPTO. 1B");
  2B is above it (p24: a pipe burst there); Doña Lupita's door, 1C, is on the same floor; Don Ernesto, the owner and the
  learner's landlord, lives on the ground floor, below the learner; Don Gilberto is the building's administrador (the
  lead's decision, 5 Nov 2026): what breaks inside the apartment goes to Don Ernesto, the building's own things (its
  pipes) to Don Gilberto (s82, p24).
- **Fuel** at Gasolinera El Faro (s71b): Magna about $24 a liter, premium about $26, diésel about $27. Doña Chela takes
  dollars at $17 (under the bank, which buys them at $17.20 and sells at $18.10, s78).

## Town facts from the conversations

The conversations name places and say where they are; they follow the 3D town ("Getting around" above), and so must
new conversations. (Until 5 Nov 2026 this list held s62's old map, which the town never followed; the items below are
corrected to the town.)

- **Calle Ceiba** runs along the zócalo's west side, the museum across it. **Café La Ceiba** is not on it: it is on
  avenida Juárez, straight across from Información Turística (s62, s72). The bank and Estética Tijeras are on Ceiba's
  corners with Juárez, Correos next to the bank across from the kiosco, the **mercado** on avenida del Puerto at calle
  Flamboyán, the bus **terminal** on calle Hidalgo. A cocina económica on calle Ceiba, just south of Juárez behind the
  bank, serves comida corrida (s69, s88; no building).
- **The zócalo**: the kiosco (where a boy finds the wallet, s91a), Doña Mari's flower stall and the Saturday
  tianguis (s91a), the church at its east end, facing the kiosco (STYLE.md; "la iglesia del zócalo", s91b). The
  **Policía Municipal** is at the square's east end too, next to the church, on the corner of Juárez and Itzamná (s62,
  s91a, s91b); the **museum** is across calle Ceiba at the square's west end, open 10 to 5, closed on Mondays (s62,
  s69, s70).
- **Farmacia del Puerto** is on the corner of Juárez and Flamboyán, across from Hotel Mar Azul; the doctor's
  consultorio next door is through a door inside it (s75).
- **The gas station**: the gas conversation happens outside at the pump (s71b, Doña Chela: she fills the tank and takes
  the payment there); inside, Tienda El Faro's cashier Paco sells coffee, ice, snacks and drinks (x05-tienda) and has
  the ATM by the entrance; the restroom is outside behind the store (both conversations say so).
- **La Cocina de Lucía** (s73), a Yucatecan restaurant: across avenida Juárez from Información Turística, next to Café
  La Ceiba, the red awning (s62, s69); Boutique Hilos is its other neighbor. It is the Maple Harbor trattoria's building
  (location id `trattoria`); there is no Italian restaurant in town.
- **The arrivals hall**: Itzel's baggage desk, then customs with Agente Medina (`aduana`, a Spanish-only character on
  Officer Diaz's base) and the sniffer dog (s65b).
- **The airport**: flight 223 to Mexico City, check-in → security → sala 4 (boarding 7:30, departure 8:10) (s64a–c).
- **City bus route 7** (s67b; since 5 Nov it follows the town): from its bay inside the bus terminal east along calle
  Hidalgo to the clínica's door (stop 2), up calle Itzamná and west along avenida Juárez: the iglesia at the zócalo's
  east end (3), the zócalo at calle Ceiba, with the museum across the street (4), Hotel Mar Azul at calle Flamboyán (5);
  up Flamboyán to the mercado on avenida del Puerto (6), east along the malecón to El Muelle (7) and the beach's quiet
  east end by the lighthouse (8, the last). $12, about every fifteen minutes, the last bus around 10 p.m.; for the
  airport, "mejor tome un taxi".
- **The streets' names** (on the signs since 4 Nov): **avenida Juárez** is Main Street (s62: the visitor center is on
  it), **calle Ceiba** Center Street (along the zócalo's west side; the bank is on its corner with Juárez; the bus stop
  on calle Hidalgo near it is "Parada · Calle Ceiba"), **avenida del Puerto** Harbor Road (the malecón runs along it),
  **calle Itzamná** East Street (past the zócalo's east end, from the sea inland), **calle Flamboyán** West Street (by
  Departamentos Las Palmas: "un departamento en la calle Flamboyán", s65a) and **calle Hidalgo** Oak Avenue
  ("calle Flamboyán 23, entre Hidalgo y Juárez", s65b); since 5 Nov **calle Uxmal** is Station Road (past the bus
  terminal; no conversation names it yet). s76's dentist is at calle Hidalgo 12, "a una cuadra del zócalo" (named, not
  built; it was calle Morelos, which isn't on the map).
- **The tiendita** is in the ground floor of Departamentos Las Palmas, on its corner with calle Flamboyán.
- **Hours the conversations share** (5 Nov 2026, the cross-cutting audit; a new line must agree): the museum 10 to 5,
  closed on Mondays (s62, s69, s70); the visitor center 9 to 5, Monday to Saturday (s62); Café La Ceiba every day 7
  a.m. to 9 p.m. (s62, s72); Farmacia del Puerto every day 8 a.m. to 10 p.m. (s75); the mercado every day 6 to 3 (s62);
  the tianguis on Saturdays 7 to 2 (s62, s69, s91a); the Friday music at the kiosco at eight (s62, s69; s83's meeting
  point); the bank Monday to Friday 9 to 4 and Saturdays until 2 (s78, s62); Correos Monday to Friday 8 to 4, Saturdays
  9 to 1 (s79); Hotel Mar Azul's breakfast 7 to 10:30 (s68); the cenote and the ruins open about eight (s69); Línea
  Clara 9 to 6, lunch 2 to 3 (s87, s88).
- **Prices the conversations share**: a coffee about $45 (s72 $35–60, s69, s73 $40–60); the comida corrida about $100
  (s69, s88); the museum $80, students and seniors $40 (s69, s70); city bus route 7 $12 (s67b); a taxi in town
  $100–120 (s66; the sitio stands next to the airport, so no conversation prices that ride); a postcard stamp abroad $15
  (s79); a meal at La Palapa about $200 a person (s86); the rent at Las Palmas $14,000 a month (s81, p29); Magna about
  $24 a liter (s71b).
- **The landlord** of the learner's apartment at Las Palmas, 1B, is Don Ernesto, who owns the building and lives on its
  ground floor (s81, s82, p29). Don Gilberto is the building's administrador (the lead's decision, 5 Nov 2026): p24's
  flood (a pipe burst in 2B, upstairs) is his, and Don Ernesto is the neighbor downstairs it may reach; s82 tells the
  learner who handles what.
- **Las Palmas inside** (since 5 Nov): Don Ernesto shows the apartment from just inside its door (s81) and meets the
  learner there (p29); Doña Lupita's door (1C) is at the back of the hallway, and she stands in the hallway by the
  learner's door (s82, p29).
- **Out of town** (since 5 Nov, seen from its edge): **Cenote Ka'an** across the meadow at the west end of avenida
  Juárez (s69: not on foot, twenty minutes by colectivo; the entrance is paid in cash) and **the ruins** on the rocky
  point past the beach's west end (s69: half an hour on foot, open every day from eight). s62's trips (a cenote, the
  ruins of Tulum, Xcacel, Chemuyil) are further on.

## How a restyling task is done

1. Read `src/game/world/layout.ts` (where everything is), `town.ts` (how the outdoors is built) or `interiors.ts`
   (the rooms), and the zócalo work above (search for `THEME` in those files).
2. Decide what is **data** (a colour, a sign, a list of positions: add a field to `TownTheme` in
   `src/game/world/theme.ts` with Maple Harbor's value as the default, and set Puerto Colibrí's in the Spanish theme)
   and what is **a new shape** (a new builder function in town.ts or interiors.ts, called only when the theme asks).
3. **Maple Harbor must not change**: the default theme switches your work off; new random draws come from a
   `rand(<new seed>)` of their own, never from `r()` (that would move every tree and stall after it).
4. Colliders: everything solid gets one (`col.addBox` / `col.addCircle`), and never on an NPC's spot, a talk spot
   (ax/az in layout.ts and interiors.ts), a door or a path between them.
5. Draw calls: put small things in one mesh (vertex colours: `colourMerge`, interiors' `smalls()`), reuse
   materials (`mat()` caches by colour; `Merger` merges by name). The town on a phone was 153–281 draw calls in
   Maple Harbor (docs/maple-harbor-master-plan "Phone performance"); a restyled area may add **at most 10%** at
   any camera spot in it. Texture-heavy things (signs) cost one draw call each: few.
6. Check it (docs/es/PLAN.md "Acceptance": the town checks), at desktop size and at phone size (375×812), with
   screenshots for the review.

## Done: the rooms and every conversation's spot (tasks 6 and 7; 4 Nov 2026)

Every Spanish word and addition in the rooms is switched on by the Spanish theme (`signs`, `boards`, `restaurant`,
`roomExtras`, `outdoorNpcs`, `spotCars` in `src/game/world/theme.ts`: all empty or off in Maple Harbor's), so the
English rooms are built exactly as before; their views were compared pixel by pixel (below).

- **Every room's signs and posters in Spanish** (task 7): the texts of interiors.ts's `sign()` and `textTexture()` and
  the words drawn on its posters go through `THEME.signs` (an English text → its Spanish), the menus and the bus
  terminal's departures board through `THEME.boards` (by the English board's title). The words follow the
  conversations: Café La Ceiba's board has s72's drinks, pan dulce and peso prices and Mariana's Wi-Fi password; the
  terminal's board s67a's morning buses and andenes and the 5:15 bus; the bank's windows are "Ventanilla 1 · 2 · 3";
  the post office does "Paquetería · Timbres"; the pharmacy "Surtimos recetas", "Recetas" and "Caja"; the apartments
  are on the "primer piso" (s81: one flight up); Hilos has "¡OFERTAS! HASTA 30%" (s74: 20 or 30% off); the police
  board's papers, the clinic's poster, the gym's walls and the office's (Elena's door, p28b) in Spanish too.
- **The airport** (task 6): Spanish over English on two-line signs ("Migración · Mexicanos | Extranjeros /
  Immigration…", "Reclamo de equipaje · Vuelo PC 482 / Baggage claim…", "Servicio de equipaje", "Documentación /
  Check-in", "Filtro de seguridad / Security", "Sala 4 · Vuelo 223 a Ciudad de México / Gate 4…", "← Llegadas ·
  Salidas →"), Mexico's flag on two stands by immigration, and **customs** after the baggage desk: Agente Medina
  (`aduana`) at her lectern facing the desk, her beagle in a green vest sitting beside her, and on the way out the two
  lanes under one board, "Nada que declarar / Nothing to declare" and "Auto declaración / Self-declaration". **No
  red-and-green light**, unlike this task's first wording: s65b's officer says "Aquí ya no hay semáforo" (Cancún's
  model since 2024; docs/es/reviews/s65b-baggage.md). s65b now lists `npcs: ["aduana"]`, so its camera frames her
  with Itzel and the learner; the lanes stand south of that camera, and the lamp over the way to the desk hangs 3 m
  further west (it hung in the picture). The carousel's suitcases are drawn in the customs mesh, which pays for her
  draw calls.
- **La Cocina de Lucía** (s73): `restaurant: "yucateco"` builds a Yucatecan restaurant in the trattoria's room
  (`cocina()` in interiors.ts): ochre walls and a terracotta floor, the trattoria's tables (the diners sit where they
  sat) with bright cloths, salsas and tortilla baskets, Lucía's stand and Luis's spot as before, jars of aguas frescas
  where the wine was, a hammock, talavera plates, papel picado along the side walls (across the room it hid the signs
  from the camera), a picture of Chichén Itzá, s73's dishes, desserts and drinks with their prices. Outside, its
  awning is red, "la del toldo rojo" of s62's directions (`buildings.trattoria.awning`: the police's red, so no new
  draw call).
- **Doña Chela at the pump** (s71b): `gas-station` is an outdoor place in the Spanish locations.ts; the theme puts
  `dot` beside pump 2 at the learner's car (a parked car facing the street), and the learner talks to her from behind
  the car. A character the theme places outdoors is left out of her room (interiors.ts `room()`). Her spot has no
  door to find it by, so it is marked all the time (theme.ts `talkMarks`, guidance.ts `setMarks`): the beacon's ring
  where one stands and a slim beam over her that shows above the canopy from the street; with s71b as the task, the
  beacon itself.
- **Paco in Tienda El Faro** (x05-tienda, 18 Nov 2026; the owner: "the cashier is only decoration"): the store has
  its own cashier, a character with a conversation (npc `tienda`, theme.ts `roomNpcs`, behind the counter where Maple
  Harbor's Dot stands; the learner talks across it, 0.6 m in front). Coffee, ice from the HIELO chest by the door,
  snacks and drinks, paid at his counter; asked about gas, he sends the learner out to Doña Chela at the pumps. An
  outdoor place's conversation whose person stands in its room is found through the door (Game.ts `objectiveTarget`).
- **The tianguis' vendors** (theme.ts `vendors`, four behind their stalls) answer a click with a vendor's line
  (content/ambient.ts `VENDOR_LINES`), not a hurried passer-by's: a welcome, or that Doña Licha at the mercado is
  still serving (s32). Staff in a room with no conversation would say one line the same way (roomPeople.ts `says`,
  `STAFF_LINES`; Maple Harbor's airport barista does); Puerto Colibrí has none.
- **The other places the conversations name**: the pharmacy's door to the consultorio next door, "Consultorio médico
  → · Consulta sin cita" (s75); the bank's turn machine "Turnos", the display "TURNO A-27 · VENTANILLA 2" and the
  dollar's rate, $17.20 / $18.10 (s78); stairs up along the museum's east wall to the new exhibition, "Colores de la
  noche ↑ · planta alta" (s70: upstairs, on the right), the partition's sign now "Colección permanente"; cochinita
  pibil, tortillas, habanero salsa and agua de jamaica on Diego and Natalia's table and Michi the cat on the sofa (s85);
  the white guayabera on a mannequin by Hilos' door (s74); Mexico's flag at the police front desk (s91b).
- **Draw calls** (1280×800, the views of `tools/es-tour.mjs --mode=rooms`, Spanish before → after): the bank's door
  view 39 → 42 (+8%), the museum 61 → 64, the pharmacy 43 → 44, Diego's house 41 → 42, the airport 66 → 65 with Agente
  Medina, the police 30 → 29; La Cocina de Lucía 30 (the trattoria 49); every other room unchanged. The gas pump's
  talk spot outdoors: 154.
- **Maple Harbor unchanged**: the 72 frozen views (23 rooms from the door and at every person's talk spot, the 8
  outdoor talk spots) are pixel-identical before and after, with the same draw calls; `tools/fingerprint.ts` identical.

### Every conversation's spot

`tools/es-tour.mjs` walks to every conversation as the game does (the objective, the place's door or drop-off, the walk
in, the start on arrival; calls from the phone) and takes a screenshot at 1280×800 and 375×812, with a table of who
stands where and whether each speaker is in the picture, with the view's draw calls (`tour.md`, `tour.json`; how the
picture is judged: "Done: the last details"). Rerun it after a change to the town (it reads the conversations from the
game, so new ones are included):

```sh
VITE_EDITION=es npx vite --port 8097 --strictPort &
node tools/es-tour.mjs --url=http://localhost:8097 --out=<dir> --pw=<playwright-core>   # the tour, both sizes
node tools/es-tour.mjs --url=http://localhost:8097 --out=<dir> --start=jump             #   quicker: no walk
npx vite --port 8098 --strictPort &                                                    # Maple Harbor's rooms:
node tools/es-tour.mjs --mode=rooms --url=http://localhost:8098 --out=<before>         #   before a change
node tools/es-tour.mjs --mode=rooms --url=http://localhost:8098 --out=<after> --compare=<before>
```

(Playwright: `--pw=<the playwright-core package>` unless it is in node_modules; it uses the full Chromium, drawing
on the GPU; compare runs made with the same `--gl` and `--rooms`.)

The 50 conversations on 5 Nov 2026 (after the last details), each walked to as the game does, reached and started at
both sizes, every speaker in the picture at both. "Learner at": where the walk ended, in the room's coordinates (x
east, z towards the open front, from the room's middle) or the town's (layout.ts), and how far the conversation's
speakers stand from the learner. (Sara in s34 is on the team room's screen.)

| Conversation | Place | Who and where | Learner at (x, z) | In the picture (1280×800 · 375×812) |
|---|---|---|---|---|
| s65a-passport | Aeropuerto de Puerto Colibrí | Oficial Ramírez: the immigration booths | (-13.9, -7.2) room · Oficial Ramírez 1.5 m | yes · yes |
| s65b-baggage | Aeropuerto de Puerto Colibrí | Itzel, Agente Medina: the baggage desk; customs just after it | (-3.9, -6.9) room · Itzel 2.4 m, Agente Medina 3.5 m | yes · yes |
| s66-taxi | Sitio de Taxis | Don Rigo: the sitio on the main street, by his taxi | (123.5, -2.5) town · Don Rigo 1.4 m | yes · yes |
| s68-hotel | Hotel Mar Azul | Fernanda: the reception desk | (0.0, -3.2) room · Fernanda 2.4 m | yes · yes |
| s62-visitor-center | Información Turística | Don Chuy: the information counter | (0.0, -2.1) room · Don Chuy 2.0 m | yes · yes |
| s72-cafe | Café La Ceiba | Mariana: the counter | (-1.2, -2.0) room · Mariana 2.2 m | yes · yes |
| s69-local | Zócalo · Tianguis | Doña Carmen: her bench by the kiosco | (18.1, -21.0) town · Doña Carmen 2.2 m | yes · yes |
| s70-museum | Museo de la Costa Maya | Iván, Don Arturo: the ticket desk; the guard by the statue in the entrance hall | (-6.9, 4.6) room · Iván 2.1 m, Don Arturo 5.0 m | yes · yes |
| s32-mercado | Mercado Municipal | Doña Licha: her fruit and vegetable stall | (-2.5, 3.0) room · Doña Licha 2.1 m | yes · yes |
| s73-restaurant | La Cocina de Lucía | Lucía, Luis: her stand by the door; Luis between the first tables | (-4.7, 3.3) room · Lucía 0.8 m, Luis 3.4 m | yes · yes |
| s81-apartment | Departamentos Las Palmas | Don Ernesto: just inside the empty apartment's door | (-0.7, 3.6) room · Don Ernesto 1.3 m | yes · yes |
| s82-neighbor | Departamentos Las Palmas | Doña Lupita: the hallway, by the new neighbour's door | (-4.1, 3.1) room · Doña Lupita 2.3 m | yes · yes |
| s78-bank | Banco del Puerto | Ricardo: the teller's window | (0.1, -2.4) room · Ricardo 2.4 m | yes · yes |
| s79-post | Oficina de Correos | Gloria: the counter | (0.1, -2.0) room · Gloria 2.4 m | yes · yes |
| s75-pharmacy | Farmacia del Puerto | Don Héctor: the counter | (1.0, -2.5) room · Don Héctor 2.3 m | yes · yes |
| s74-clothes | Boutique Hilos | Valeria: the till | (4.2, -2.5) room · Valeria 2.2 m | yes · yes |
| s77-salon | Estética Tijeras | Paty: beside her chair | (-1.5, -1.0) room · Paty 1.3 m | yes · yes |
| s76-dentist-call | phone call | Lorena: on the phone |  | on the phone |
| s80-support-call | phone call | Karla, NetWave: on the phone |  | on the phone |
| s35-gym | Gimnasio Colibrí | Mónica: by the bench press | (4.1, -1.5) room · Mónica 1.3 m | yes · yes |
| s87-interview | Línea Clara | Licenciada Salinas: the meeting room's table | (-5.6, -6.8) room · Licenciada Salinas 1.4 m | yes · yes |
| s88-first-day | Línea Clara | María: the open-plan office | (4.3, 3.2) room · María 1.4 m | yes · yes |
| s89-video-call | phone call | Sofía, Pablo, Sara: on the phone |  | on the phone |
| s90-running-late | phone call | Ingeniero Montes: on the phone |  | on the phone |
| s34-meeting | Línea Clara | Sofía, Pablo, Sara: the team room's table (Sara on its screen) | (8.6, -4.3) room · Sofía 2.6 m, Pablo 2.6 m | yes · yes |
| s63-party | Casa de Ximena | Ximena, Marcos: the backyard | (-46.0, 61.0) town · Ximena 1.3 m, Marcos 5.0 m | yes · yes |
| s83-invite-call | phone call | Andrea: on the phone |  | on the phone |
| s86-old-friend | Zócalo · Tianguis | Paola: the zócalo | (35.1, -37.0) town · Paola 1.5 m | yes · yes |
| s85-dinner | Casa de Diego y Natalia | Diego, Natalia: the front door | (-0.2, 4.1) room · Diego 1.5 m, Natalia 2.3 m | yes · yes |
| s84-date | Restaurante El Muelle | Santiago or Camila (the learner's choice): the middle table | (0.1, -2.2) room · Santiago 2.3 m | yes · yes |
| s33-small-talk | Parada · Calle Ceiba | Don Pancho: the bus shelter | (-7.7, 43.1) town · Don Pancho 0.8 m | yes · yes |
| s67a-tickets | Terminal de Autobuses | Don Raúl: the ticket window | (-6.0, -4.8) room · Don Raúl 2.2 m | yes · yes |
| s67b-bus | Terminal de Autobuses | Ana: the bus's door (route 7) | (8.4, -0.1) room · Ana 1.3 m | yes · yes |
| s71a-rental | Renta de Autos Colibrí | Andrés: the counter | (0.1, -1.4) room · Andrés 2.4 m | yes · yes |
| s71b-gas | Gasolinera El Faro | Doña Chela: pump 2, by the learner's car | (111.5, 8.3) town · Doña Chela 2.2 m | yes · yes |
| s64a-checkin | Aeropuerto de Puerto Colibrí | Emilio: the check-in counter | (6.0, -7.0) room · Emilio 2.3 m | yes · yes |
| s64b-security | Aeropuerto de Puerto Colibrí | Oficial Torres: the filtro (the scanner) | (15.8, -0.8) room · Oficial Torres 1.2 m | yes · yes |
| s64c-gate | Aeropuerto de Puerto Colibrí | Daniela: the gate desk (sala 4) | (18.4, -7.3) room · Daniela 2.1 m | yes · yes |
| s91a-lost-wallet | Zócalo · Tianguis | Doña Mari: her flower stall | (14.0, -40.2) town · Doña Mari 3.1 m | yes · yes |
| s91b-police | Policía Municipal | Oficial Reyes: the front desk | (0.0, -1.3) room · Oficial Reyes 2.3 m | yes · yes |
| s31-doctor | Clínica Familiar | Doctora Herrera: beside the exam table | (1.5, -2.9) room · Doctora Herrera 1.4 m | yes · yes |
| p25-used-car | Calle de los Cedros | Doña Margarita: her convertible in the drive | (101.0, 45.4) town · Doña Margarita 2.3 m | yes · yes |
| p26-complaint | phone call | Jorge, Brenda: on the phone |  | on the phone |
| p27-meeting | Línea Clara | Vanessa, Gerardo: the meeting room (Gerardo at the table) | (-9.0, -3.0) room · Gerardo 3.1 m, Vanessa 2.0 m | yes · yes |
| p28-kitchen | Restaurante El Muelle | Chef Villanueva, Fátima: El Muelle's kitchen | (5.8, -1.1) room · Chef Villanueva 1.7 m, Fátima 2.4 m | yes · yes |
| p28b-review | Línea Clara | Elena: her glass office | (-8.8, 3.0) room · Elena 2.1 m | yes · yes |
| p29-landlord | Departamentos Las Palmas | Don Ernesto, Doña Lupita: the apartment's door; she in the hallway by it | (-0.7, 3.6) room · Don Ernesto 1.3 m, Doña Lupita 4.6 m | yes · yes |
| p30-start-over | Casa de Diego y Natalia | Diego, Natalia: the front door | (-0.2, 4.1) room · Diego 1.5 m, Natalia 2.3 m | yes · yes |
| p18-startup | Brotecito | Toño: the wall of sticky notes | (1.9, -2.3) room · Toño 1.5 m | yes · yes |
| p24-flood | phone call | Andrea, Don Gilberto: on the phone |  | on the phone |

Found on the way (all fixed since):
- **The Friday music**: s62 (and the visitor center's poster) say eight o'clock; s69 said seven (`night`, `time_musica`,
  `open_musica`). Fixed: s69 says eight too (checked 5 Nov, the cross-cutting audit).
- **The gym**: s35's intro had Mónica greet the learner at the front desk; she stands by the bench press (as Jordan does
  in Maple Harbor), where the workout happens. Fixed: the intro now has her greet you on the gym floor, by the bench press.
- **Secondary speakers out of the picture** (Don Arturo in s70, Luis in s73, Natalia in s85; on a phone Agente Medina
  in s65b and Marcos in s63): fixed 5 Nov, with the others the tour then found (see "Done: the last details").

## Done: the last details (5 Nov 2026)

Every speaker in the conversation's picture, the last props from Maple Harbor, calle Uxmal, the trees in bloom and task
8 (the cenote and the ruins). Each is switched on by a theme field (`talkCamera`, `roomSpots`, `marketFront`,
`mailbox`, `backyardWall`, `treeColors`, `cenote`, `ruins` in src/game/world/theme.ts, documented there; Maple
Harbor's values switch them off); the new shapes are in mexican.ts, merged into the town's two vertex-coloured meshes
(`town-mx`, `town-mx-small`) and its sign atlas: no new draw call.

- **Every speaker in the picture** (`talkCamera`, Game.ts `fitTalk`). Maple Harbor's conversation camera frames the
  player, the main speaker and the other speakers within 7 m of them from a set distance, which left people out: those
  standing further off (Don Arturo in s70, Doña Lupita when she drops in on p29), those a phone's narrow picture cut
  (Agente Medina in s65b, Marcos in s63, Luis in s73, Natalia in s85 and p30, Gerardo in p27, and Doña Mari herself in
  s91a), and Marcos in s63 at every size, hidden behind the house's corner. The Spanish camera takes everyone taking
  part within 12 m of the main speaker. It keeps Maple Harbor's framing when each of them, head and chest, falls in the
  part of the screen the conversation panel leaves free (left of it on a wide screen, above it on a phone: the numbers
  of styles.css `.convo`, with the loop's shift of the picture) and, outdoors, nothing stands in front of them (a
  building, a post or a trunk, a car, a counter or a wall: the town's colliders). Otherwise it backs off a step at a
  time (to 30 m at most), rising as it goes: indoors at the same angle, outdoors looking down at least 26° (more
  ground and less of the town behind the people), on either side of them.
- **The ones who stood too far away come nearer** (`roomSpots`): Don Arturo watches over the statue by the entrance
  hall (s70: his "No se puede tocar"), Luis waits between the first tables to seat the guests (s73), Natalia comes to
  the door with Diego (s85, p30); at Las Palmas, Don Ernesto meets the learner just inside the apartment's door (s81,
  p29) and Doña Lupita stands in the hallway by it (s82: the new neighbour's door), so that she butts in on p29 in its
  picture.
- **How it was checked**: tools/es-tour.mjs now measures, once the camera has settled on a conversation, whether each
  speaker is in the picture: their head and chest, and 0.25 m to each side, projected through the camera (with its
  shift) must fall in the part of the canvas the panel leaves free, 8 px in from its edges, and of the six rays from
  the camera to those points, cast against the town or the room, at most three may hit something solid first (the
  game's check outdoors uses the colliders; the tour's the meshes themselves). It records each view's draw calls too,
  and `--start=jump` starts the conversations as the situation picker does (quicker, for trying a change). All 50
  conversations, walked to as the game does, at 1280×800 and 375×812: every speaker in the picture (the table below).
- **Draw calls** of the conversation views whose camera changed (`--start=jump`: the same spots before and after;
  every other view unchanged): phone (375×812) Agente Medina's s65b 45 → 49, s70 31 → 39, s73 24 → 26, s81
  30 → 31, s82 25 → 28, p27 64 → 71, p29 30 → 31, s34 58 → 59, s85 and p30 34 → 34; outdoors s63 136 → 151 (+11%),
  s91a 159 → 149, s69 178 → 163, s86 163 → 147, s66 127 → 126, s71b 141 → 137, p25 146 → 139; desktop (1280×800)
  s70 50 → 54, s81 33 → 37, s82 29 → 40, p29 33 → 39, s73, s85 and p30 unchanged, and s63 137 → 244, now seen from
  the south over the yard with the town behind (Maple Harbor's camera stood by the house, which hid Marcos). The rooms'
  few more calls are the room seen wider (25 to 71 calls in all).
- **The mercado's front** (`marketFront`): huacales of tomatoes, oranges, limes, chiles and mangos stacked against
  the wall, a red diablito leaning by them with two crates on its nose, and a blue cargo tricycle with crates in its
  box, where the supermarket's shopping carts were.
- **The buzón at Correos** (`mailbox`): a box in Correos de México's rosa mexicano on a grey post, a lime-green
  rounded top and band, the slot and its plate, "BUZÓN · Correos de México", where the blue US mailbox was: the
  service's colours since its 2008 makeover (pink and lime green, kept in the 2019 logo; the big red "Expresso Rojo"
  street boxes of the 1990s were taken away in 2023, as México Desconocido tells). Its colours and words, no logo.
- **Ximena's backyard** (`backyardWall`, s63): a block wall (a barda) painted like her house, teal over a darker base,
  with a cream cap and pillars, where the white picket fence was; the garden gate a green metal gate whose two leaves
  stand open against the yard; the balloons tied to its pillars. The string lights stay (foquitos at a carne asada).
- **Calle Uxmal** (Station Road, past the bus terminal), on street signs at its corners with calle Flamboyán, calle
  Ceiba and calle Itzamná: the name of a Mayan city, as Itzamná is a Mayan god's.
- **The trees in bloom** (`treeColors`): the town's leafy trees (the park, the street trees, the square's four) had
  Maple Harbor's autumn colours, orange and yellow, which read as maples in the fall; now they are green, with
  flamboyanes in red-orange and a yellow guayacán here and there. Each tree still draws its colour from the town's
  random numbers, so nothing else moves.
- **Task 8: the cenote and the ruins** (`cenote`, `ruins`, in `town-mx-small`: no shadows, they are seen from afar).
  Cenote Ka'an across the meadow at the west end of avenida Juárez: turquoise water at the foot of a curved limestone
  cliff with a dark cave mouth, vines and the jungle on top, a low rim of stones on the town's side with a wooden deck
  and steps down to the water, a palapa where the entrance is paid, and its painted sign ("Cenote Ka'an · Nado ·
  Snorkel · Entrada"). Small Mayan ruins on the rocky point past the beach's west end, in Tulum's way: a stepped
  platform of grey limestone, a little temple with a dark doorway between two columns, a cornice and what is left of
  its crest, stairs up from the land, a smaller shrine lower down, fallen stones. Both stand beyond the town's edge:
  seen, not reached (s69: the cenote twenty minutes by colectivo, the ruins half an hour on foot).
- **Cost** (`renderer.info.render`, 31 views at both sizes, quality "high", the base commit served from a copy of it
  and shot with the same script): the draw calls are 0–4% fewer at every outdoor view (the carts', the
  mailbox's and the fence's materials are gone; the new pieces are in meshes the town already draws), and the
  triangles 4–10% more (12 to 14 thousand: the crates and their produce, drawn again in the shadow pass, the barda,
  the cenote and the ruins). Draw calls, before → after, desktop · phone: the mercado 242 → 236 · 182 → 175, Correos
  184 → 179 · 164 → 160, the backyard 146 → 140 · 138 → 133, calle Uxmal 202 → 199 · 142 → 139, the park 160 → 158 ·
  139 → 137, the cenote from avenida Juárez 102 → 101 · 103 → 102, the ruins from the malecón 70 → 69 · 70 → 69, the
  zócalo 188 → 184 · 160 → 156.
- **Maple Harbor unchanged**: the whole town as built, hashed (its 1,085 objects' geometry, materials, transforms and
  canvas pixels, the colliders, seats and doors): identical; the 31 views above at both sizes, shot from the base
  commit (served from a copy of it) and from this one with the same script: pixel-identical (a desktop run of the
  base differed from another run of it by ±1 in one colour channel at 2–10 scattered pixels, so the check was
  repeated); the 72 frozen views of the rooms and the talk spots (`es-tour.mjs --mode=rooms`): identical, the same
  draw calls; the camera's target and the player's and the speakers' places in all 50 conversations at both sizes
  (`--start=jump`): identical; `tools/fingerprint.ts`: identical.
- **Pictures** (before: the base commit): the conversations on a phone, the part above the panel (`--start=jump`, the
  same spots); the props, calle Uxmal, the cenote and the ruins at desktop size:

  ![Every speaker in the picture](img/polish-1-speakers-phone.jpg)

  ![The props](img/polish-2-props.jpg)

  ![The cenote and the ruins](img/polish-3-cenote-ruins.jpg)

### What's left

- **Maple Harbor's conversations** keep their camera (the theme's is off there), so the same people are out of its
  pictures: Harold in s70 and Rita in p29 at every size, Mark in s63 (behind the house), and on a phone Marco, Nora,
  Greg and Mrs. Lee. The same field set in the English theme would fix them, and change its pictures.
- **The camera at s63** now looks over the yard from the south, with the town behind the people: 244 draw calls at
  1280×800 (137 before, when Marcos was behind the house), 151 on a phone (136).
- **The cenote and the ruins** are scenery: a conversation that takes the learner there (a colectivo ride) would need
  a place of its own.

## Graphics, round 1 (5 Nov 2026)

A rating of every area from 1 to 10 (the side notes' GRAPHICS.md) found three bugs in the zócalo, the town's showpiece,
and a few wrong or broken-looking details; this round fixes them and adds the tianguis. Every change is switched on by
the Spanish theme (new fields `sea`, `tianguis`, `roomLooks`, `homeMx`, documented in src/game/world/theme.ts) except
the stall roofs, a bug both editions had (below).

- **The stall roofs** (both editions, its own commit): each was tilted after being moved into place, so it turned about
  the world's origin and hung about 3 m above its stall. Now tilted about its own middle and set on the poles' tops.
- **The papel picado shows.** Its flags were merged without their texture coordinates, so every fragment sampled the
  paper's cut-away corner and was discarded: the strings were invisible. They keep them now (town.ts `papelMerge`).
  Flags nearer than about 3.3 m to the camera dissolve (a dither in the shader), so a camera passing among the strings
  (the follow camera over the square, a conversation's) never has one filling the picture.
- **The tianguis** (`tianguis`; s91a: the Saturday market on the zócalo, Doña Mari's flowers among its stalls):
  the square's four stalls under lonas (tarps tied to four poles, tilted to the front and sagging a little, with a
  white valance) in the market's colors, and five more along the north and west sides: piñatas, barro (ollas,
  cazuelas, jarritos), sombreros de palma, hamacas de Yucatán, rebozos y sarapes. Doña Mari's stall has buckets of
  roses, sunflowers, cempasúchil and gladiolas (her flowers read as fruit before); the fruit stall mangos, papayas and
  pineapples. Each stall's painted sign stands on its front bar, where it hides no one's face; the tables and the
  front poles are solid, clear of every person's spot, the talk spots, the chatting pair and the pigeons' ring round
  the kiosco (tests/es/town.test.ts). The stalls are a mesh of their own and their goods another that casts no
  shadow (mexican.ts `tianguisStall`), so they cost triangles only where the square is in view; the old per-color
  goods, roofs and sign meshes are gone, and the zócalo's views draw 11–16 calls fewer than before (phone).
- **The topes** are closed humps across the road, 10 cm high, in yellow and black (they were open half cylinders
  standing on end, which read as loose dashes).
- **Correos inside**: Correos de México's rosa mexicano and lime green where the USPS navy and red were (the counter,
  the rugs, the sign, the stamp poster, the stamp machine; `roomLooks` for the baseboards) and a buzón (mexican.ts
  `buzon`) where the blue US mailbox stood.
- **The Caribbean sea** (`sea`): from the shore out, the sand showing through, a turquoise shallow to about 26 m, aqua
  to about 62 m, then deep blue; light rippling over the shallows' floor and a whiter, wider line of foam (Maple
  Harbor's shader is untouched).
- **The tours kiosk** on the malecón moved to x -37, between a bench and the pier's boardwalk: a lamp post stood across
  its window.
- **The bougainvillea** rebuilt: a woody trunk that forks, the leaves as clumps flattened against the wall that overlap
  into one mass fanning out towards the top, magenta bracts over its outside, a crown along the wall's top (about a
  thousand triangles a plant; it was a column of separate floating flakes).
- **Diego and Natalia's house** (`roomLooks`, `homeMx`; s85, p30): a warm tile floor, warm light walls, terracotta
  baseboards, a ceiling fan over the table, the family altar under the Virgin of Guadalupe (a lace cloth, veladoras,
  cempasúchil and roses), a hammock along the west wall, plants in clay pots and the garrafón on its stand.
- **The camera inside the church and the kiosco**: the follow camera's boxes are Game.ts's (layout.ts BUILDINGS and the
  terminal's canopy), so the town now hands over boxes for the edition's own solid things, `Town.occluders`: the
  church's nave and espadaña, and the kiosco's roof with `y0` 4.3 (only what is above it counts: the kiosco is open
  under its roof). Game.ts has to add them to its boxes and honor `y0`; with that (tried in the page), the camera
  that filled the screen with the church's wall stops behind the player. (Gone again with the merge of main's premium
  movement, 5 Nov: the walking camera's field, occlusion.ts, is built from the town's own meshes, the church and the
  kiosco among them, so nothing read `Town.occluders` and it was taken out.)
- **Cost** (`renderer.info.render`, phone 375×812, the same views before → after): the zócalo 156 → 145 calls, the kiosco
  154 → 140, the stalls 150 → 139, the church across the square 166 → 150 (Maple Harbor 161), the square from above
  155 → 140, Doña Mari's conversation (s91a) 149 → 136, s86 147 → 136, s69 163 → 155; Diego's house 40 → 38; the
  malecón 125 → 117; every other view the same or fewer but one, Juárez's shops 176 → 177 (Maple Harbor 200).
  Triangles: +6 to +17 thousand (the bougainvillea and the topes everywhere, the tianguis wherever its bounding sphere
  is in view; at most 340 thousand, at the bus stop, which looks down calle Ceiba to the square). The frame's cost with the CPU 4× slower (Chromium's throttling, the
  median of three runs each, before and after alternating): the zócalo 4.9 → 4.3 ms, the church 4.5 → 4.4, the
  square from above 5.0 → 4.5, the malecón 4.2 → 4.5 (noise: ±15%), calle Hidalgo 4.2 → 4.0, Diego's house 1.8 → 1.7.
- **Maple Harbor unchanged** by the Spanish commit: the 72 frozen views of the rooms and the talk spots
  (`es-tour.mjs --mode=rooms --compare`) pixel-identical with the same draw calls; the 76 walking, close-up and room
  views at both sizes, shot with passers-by, cars and pigeons hidden from the stall fix's commit and from this one:
  identical but for the fountain's water drops, a soft shadow at one frame's edge and a far person's hair, which also
  differ between two runs of the unchanged code; `tools/fingerprint.ts` identical.

## Graphics, round 2 (5 Nov 2026)

Round 2 of the rating (the side notes' GRAPHICS.md): the areas still lowest after round 1 (the homes, the airport, the
bus terminal, the cenote and the ruins, the rooms, the passers-by, the plants) and the rest of the round's plan. All
switched on by the Spanish theme (new fields documented in src/game/world/theme.ts: `roomMerge`, `selva`, `nearFade`,
`lean`, `busTerminal`, `airportOut`, `zocalo`, `walkers`, `chatSpots`, `sitters`, `vendors`, `stillBeyond`, `letras`,
`streetPaint`, `houseFronts`, `light`, and nine more `roomExtras`); Maple Harbor's values switch every one of them off.

- **Rooms in two meshes** (`roomMerge`): a room's plain colored shapes (an opaque color with no texture and no glow)
  go into two vertex-colored meshes, one casting shadows, instead of a mesh per color (interiors.ts `RoomMerger`;
  flat-shaded colors keep their facets). The same look in about half the draw calls (the hotel 46 → 21 on a phone,
  the clinic 53 → 16, the airport 53 → 32), which pays for the rooms' new things below.
- **Departamentos Las Palmas** (`lasPalmas`; s81, s82, p29): ceramic tile floors and pale mint walls (`roomLooks`), the
  numbers on talavera tiles, the **minisplit** high on the flat's back wall where Maple Harbor has a radiator (p29: "el
  aire no enfría"), iron bars over its windows, a ceiling fan, the garrafón, a two-burner stove, plants in clay pots
  and a palm in the hallway.
- **Diego and Natalia's house** (`homeMx`): a petate on the middle of the floor and the television on its low stand
  showing the fútbol.
- **Hotel Mar Azul** (`hotelMx`; s68): talavera on the reception desk's front, rattan furniture, a zarape runner from
  the door to the desk, palms in clay pots, ceiling fans, two windows on the sea (s68: "vista al mar"), a hammock;
  pale stone tiles and cream walls (`roomLooks`).
- **The police** (`policeMx`; s91b): the town's shield with a hummingbird on the rug where the US-style star was, and the
  "Denuncias · Informes" window over the counter.
- **The museum** (`museumMaya`; s70): the permanent collection of the Museo de la Costa Maya: two stelae and plinths of
  painted vases behind the rope under a step-fret frieze (where the back wall's paintings were), a chac mool on the
  statue's plinth, a third stela greeting visitors in the hall, a model of the ruins on its table. The west wall's
  paintings and the new exhibition upstairs stay.
- **The airport** (`airportMx`): a step-fret frieze along the back wall, a mural in arrivals ("¡Bienvenidos!", a temple
  on its cliff over the turquoise sea, palms, a hummingbird), palms in clay pots (two by the exit), the ground transport
  desk ("Transporte terrestre · Tours", Spanish over English), a souvenir stand (straw hats, rebozos, maracas, little
  clay pots), the signs a quarter bigger.
- **The clinic** (`clinicMx`; s31): the garrafón on its stand where the water cooler was, ceiling fans, a row of waiting
  chairs, plants in clay pots. **The shops** (`shopsMx`): rebozos, embroidered blouses and a stand of straw hats at
  Hilos (s74); a little altar with the Virgin and a fan at Estética Tijeras (s77); garrafones on their rack at Tienda El
  Faro; a palm and a fan at Renta de Autos. **Café La Ceiba** (`cafeMx`; s72): conchas in the glass case, talavera on
  the counter, jarritos on the wall, fans. **El Muelle** (`muelleMx`; s84, p28): a band of thatch under the ceiling, a
  fishing net with its floats, strings of lights, the catch of the day on a chalkboard (ceviche, fish, shrimp), the
  chairs in bright colors.
- **The selva** (`selva`): the temperate hills flattened into low rises in the jungle's green, and the low jungle's
  canopy (soft round crowns, lighter on top, one instanced mesh without shadow) beyond the west meadow behind the
  cenote, south of the railway and east behind the airport, with a ring round the cenote's far side.
- **Palms**: fronds folded down the midrib, arching and narrowing to a point, a green crown base and a cluster of
  coconuts (the same instanced mesh, two-sided); ten more along avenida Juárez up to the airport and in its forecourt.
- **Near the camera** (`nearFade`): the palms and the lamp posts dissolve in a short dither within about 4.5–5 m of
  the camera (as the papel picado does), so a lantern or a crown beside the follow camera no longer fills the picture
  (the ruins' and the malecón's views).
- **The bus terminal** (`busTerminal`; s67a): canopies over andén 1 and andén 2 either side of the door with their
  painted signs and benches, agave planters by the door, and two intercity coaches at the curb (to Cancún and Tulum,
  as the departures board has them), tight to the curb, clear of the passing cars.
- **The airport outside** (`airportOut`): the drop-off canopy thatched like a palapa (a low hip and a ragged fringe,
  under the follow camera's box over it), agave planters along the forecourt, and the painted "¡Bienvenidos a Puerto
  Colibrí!" on two posts, turned towards the avenue.
- **The zócalo dressed** (`zocalo`): four laureles (dense dark crowns, their trunks whitewashed) in its quarters, iron
  bancas (the kiosco's three and four more), colonial lamp posts with four-sided lanterns on its diagonals; in the
  tianguis' mesh, so only views of the square pay for them; clear of everyone's spot, the stalls and the pigeons' ring
  (tests/es/town.test.ts).
- **Townspeople** (`walkers`, `chatSpots`, `sitters`, `vendors`): the passers-by in the town's colors (mostly dark hair,
  warm skins, light summer clothes, a straw hat now and then: a new look option, `strawhat`, that Maple Harbor never
  uses; shorts and sandals on some), from their own random numbers; two more chatting pairs (the malecón, the beach),
  five people sitting (the zócalo's south bancas, the malecón's benches), and four of the tianguis' vendors behind
  their stalls. Someone sitting or standing more than 22 m from the player keeps their pose (`stillBeyond`; ambient.ts
  `holdPose`): a breath that far away shows nothing, so their matrices, their skin's inverse and their bone texture are
  worked out once and left alone, and three.js skips the whole of them each frame.
- **Letras monumentales** (`letras`): "PUERTO COLIBRÍ" in big colored block letters on the malecón where calle Ceiba
  meets it, the sea behind (mexican.ts `letras`: blocks on a grid, no font file).
- **The streets** (`streetPaint`): no white lines along the roads' edges; the curbs painted yellow for 5 m by each
  crossing. **The houses** (`houseFronts`): a painted band along the bottom of the wall, an iron grille over the door,
  the number on a talavera tile, potted plants by the door.
- **The light outdoors** (`light`; styleScene.ts `blocksGrade`, through the style hook Game.ts already calls): a warmer
  sun, a touch more exposure, a bluer zenith over a warm horizon, the fog and the far sea in the same key, cumulus half
  again as big. The rooms keep the game's light.
- **Triangles kept under the phones' budget** (`lean`): the windows' panes as single faces instead of thin boxes, the
  shop windows' goods in a mesh for each part of town, the lamps' globes with fewer segments: the heaviest views (the
  bus stop, Juárez by the bank) about 40 thousand triangles lighter before the new things.
- **The shadow pass's depth materials** (`lean`; styleScene.ts `depthByKind`): three.js draws every shadow caster with
  one shared depth material and looks its program up again whenever the kind of mesh changes from one caster to the next
  (plain, instanced, instanced with colors, skinned: 8 to 11 times a frame outdoors); each kind gets its own, once per
  zone. The same shadows, 0.2–0.3 ms less a frame on a desktop CPU. With the held poses, a frame costs the same or less
  than before the round at the measured views, the new people and things included (paired runs, base against round 2).

## Graphics, round 3 (5 Nov 2026)

Round 3 of the rating (the side notes' GRAPHICS.md), judged through the new walking camera (the premium movement): the
places the conversations send the learner to that the rooms lacked, the areas still under 8, the garments the portraits
show, and the zócalo's laureles. All switched on by the Spanish theme (new fields in src/game/world/theme.ts: `fade`,
`regions`, `farHide`, `townMerge`, `panelAtlas`, `cables`, `sidewalks`, `terrace`, `beach`, `atrialCross`, `mirador`,
`taxis`, and `roomExtras` `services`, `terminalMx`, `roomsMx`; new look options in src/content/npcs.ts: `braid`,
`jipi`, `bandana`, `embroidered`, `hipil`, `guayabera`, `rebozo`, `waistapron`, `face`); Maple Harbor's values switch
every one of them off and its cast uses none of the options.

- **Every place a line mentions** (`services`): the airport's **Cafetería** between check-in and security, a counter
  faced with talavera, the espresso machine, conchas, two tables, and the **Sanitarios** doors next to it (s64a:
  "Seguridad está a la izquierda, pasando la cafetería"; "Los baños están por allá, junto a la cafetería"); the
  **cajero automático** on the bus terminal hall's west wall (s67b: "Hay un cajero en la terminal, ahí adentro"); in
  the museum (s70) the **paquetería** right by the entrance on the left (cubbyholes with the visitors' bags, its counter
  and its sign, "Bag check · free"), the **restrooms** past it along the same wall, the **elevator** at the back on the
  left ("♿ Elevador · PB ↑ 1") and a little **cafetería** by the shop at the exit; the restroom door with its "Baños"
  plaque **at the back on the left** in Café La Ceiba (s72) and **at the back on the right** in La Cocina de Lucía (s73);
  the street sign at **Hidalgo and Itzamná** (theme `streetSigns`). La Cocina de Lucía's dessert board now shows s73's
  prices (flan, dulce de papaya and helado $70, caballeros pobres $80, aguas frescas $40), and its papel picado hangs
  nearer the side walls (the room's camera saw a string edge on).
- **The laureles** (`fade`; fade.ts `deepFade`): the walking camera stands as high as the zócalo's laureles' crowns, so a
  crown it is in or near is left out whole, and one in the way of the player (her chest or her head) or close in front
  of the lens fades to a light dither (94 %; Maple Harbor's trees keep their 82 %).
- **The bus terminal's hall** (`terminalMx`): route 7's own city bus at the bay (car.ts `busParts`, white over teal, its
  number lit) instead of a blue box, the route's sign hanging over its front, and a shoeshine stand by the west wall.
- **The other rooms** (`roomsMx`): minisplits on the walls of the car rental, Tienda El Faro, the pharmacy, the bank,
  Correos, the estética, the clinic, the gym, Línea Clara and Brotecito; the garrafón instead of the water cooler (Línea
  Clara, the car rental, the gym by its water); a báscula by the pharmacy's door; Mexico's flag on its stand in Correos;
  a children's corner (a foam puzzle mat, a little table) and a vaccination poster in the clinic; a luchador poster
  ("¡Sí se puede!") and pennants in the flag's colors in the gym; a hammock at Brotecito; a tray of dulces and
  "Recargas · Pago de servicios" at Tienda El Faro; at Información Turística the counter faced with talavera and
  alebrijes, vanilla, habanero sauce and clay pots where Maple Harbor has snow globes, lighthouses and maple syrup; the
  mercado's other aisle: a stepped stand of flowers, piñatas hanging from a beam, the comal of handmade tortillas.
- **Las Palmas' floors** (`roomLooks` floorKind `pasta`): Yucatán's mosaicos de pasta, cement tiles with a soft
  four-petalled flower, teal corners and a band (interiors.ts `pastaTiles`; on the floor's canvas, no draw call).
- **The garments the portraits show** (Character.ts, unused in Maple Harbor): Doña Carmen's hipil (flowers round the
  neck and the skirt's hem) under her yellow rebozo; Lucía's braid over her shoulder and her blouse embroidered with
  flowers, as Valeria's and Doña Licha's are; Don Pancho's jipi; the guayaberas (pleats, pockets, buttons) of Don Pancho,
  Don Ernesto, Don Chuy and Luis, Luis with his waiter's apron from the waist; Fátima's bandana. **Faces** (`face`): the
  cast's brows their own (heavier for the men, more so with a moustache or a beard, finer and more arched for the women,
  each tilted a little their own way) and the lines of a life of smiling on the grey-haired.
- **The streets** (`cables`, `sidewalks`): overhead lines along calle Hidalgo (concrete poles on its north sidewalk, a
  transformer on every third, three sagging lines, the service drops across the street to the houses; thin, so the
  walking camera looks through them: Game.ts leaves `userData.thin` out of its occlusion field); clay pots with agaves
  and flowering shrubs by the doors of Hilos, the estética, Correos, the car rental and the pharmacy; a fruit cart
  ("Frutas · Cocos") in front of the museum; the water man's tricycle of garrafones on Hidalgo by Ximena's.
- **The sea front** (`terrace`, `beach`): El Muelle's terrace on the sand either side of its pier (decks with a rail,
  tables in bright colors with their chairs, a palapa over each), towels on the sand between the palapas, and a coconut
  cart ("Cocos fríos") on the malecón. **The church** (`atrialCross`): the atrial cross on its stepped base before its
  door. **The cenote** (`mirador`): a mirador where avenida Juárez ends at the meadow, its sign pointing to Cenote
  Ka'an. **The sitio** (`taxis`): a second taxi waiting behind the first.
- **Draw calls and triangles** (`townMerge`, `regions`, `farHide`): the town's plain colored shapes and the edition's
  pieces in a vertex-colored mesh for each 50 m square of the town (town.ts `TownMerger`; two a square, with and without
  shadows; each shape in its own color, as Merger has it since its fix), instead of a mesh per color across the town;
  the cenote, the ruins and the mirador in a mesh of their own; the tianguis' goods left out beyond 45 m of the camera.
  The same pictures (paired shots with the merger off and on: only the characters' sub-pixel poses differ) in about half
  the draw calls and 40–70 thousand fewer triangles at every outdoor view on a phone; the town's signs drawn after the
  squares (a coach's destination over its windshield). Every view at or under Maple Harbor's draw calls.
- **The rooms' signs and posters** (`panelAtlas`; interiors.ts `panelAtlas`): each room's flat signs and posters
  (wallPanel) drawn on one canvas, each at its own size with its edges stretched into the gaps between them, and shown
  as one mesh, one quad where each panel stood (a stand-in object while the room is built, so a panel the room's code
  still turns, as El Muelle's chalkboard, keeps its tilt); this round's small room pieces join the room's merged meshes.
  The same pictures; every room at or under its draw calls before the round (up to 6 fewer). Maple Harbor keeps a
  mesh each.

## Graphics, round 4: the rooms (11 Nov 2026)

Round 4 of the rating (the side notes' GRAPHICS.md, "Round 4 (rooms)"): the shops and the clinic (6 each in the fresh
re-rating, "Maple Harbor's shop with Spanish signs") made to read as Mexican ones from a phone's door view, then the
bank, the big halls, El Muelle and the homes. All switched on by the Spanish theme (new fields in
src/game/world/theme.ts: `roomWallH`; `RoomLook` `dado`, `dadoH`, `upper`, `pasta` and the floor kinds `barro`,
`granito`, `ceramic`; `roomExtras` `shopsMx4`, `clinicMx4`, `bankMx`, `hallsMx`); Maple Harbor's values switch every one
of them off (its rooms are pixel-identical).

- **Taller walls** (`roomWallH` 8.6 m): an upright phone's room camera (60–66° tall) looks over a 4.2 m back wall into
  the dark: the top tenth of its picture was black. The walls now go up past the picture's top: a cornice in the room's
  accent at 4.2 m, the upper wall a lighter tint of the wall, the ends of the ceiling's beams (vigas) under the top. On a
  wide screen the dark corners above the side walls are gone too.
- **Painted walls and Mexican floors** (`roomLooks`): a strong lower band under each light wall with a line of the
  accent on top (the dado, also on the inside of the low front wall: the bottom of a phone's picture). Hilos:
  terracotta tiles, añil under warm cal; the estética: mosaicos de pasta in turquoise and rosa mexicano, turquoise under
  pink; Tienda El Faro: large ceramic tiles, the station's red under cream; the car rental: granito, green under sand;
  the clinic: granito, verde agua under white (1.4 m, as a Mexican clinic's walls); the bank: granito under wood
  paneling; the museum: terracotta under a Maya red band; the airport: warm granito; El Muelle: mango walls over the
  sea's blue instead of pale blue; Diego and Natalia's house and Las Palmas: a dado.
- **The shops** (`shopsMx4`): what each sells painted along the upper wall (Hilos "ROPA TÍPICA · GUAYABERAS · REBOZOS
  · HUIPILES · SOMBREROS", the estética "CORTES · TINTES · PEINADOS · UÑAS · MAQUILLAJE", El Faro "ABARROTES ·
  REFRESCOS · BOTANAS · HIELO · RECARGAS", the rental "AUTOS · CAMIONETAS · SEGURO INCLUIDO · GPS · SILLAS PARA NIÑO")
  and price boards in pesos from the conversations: Hilos s74's (guayaberas $950, blusas bordadas $550, vestidos $890,
  sombreros $390, sandalias $750), the estética s77's (corte $200, lavado and secado $50, fleco $60; tinte desde $450 and
  uñas $180, which s77 doesn't mention), El Faro's fuel prices as a station shows them (s71b: magna $23.89, premium
  $25.99, diésel $26.79 a liter), the rental's rates a day (s71a: económico $650, compacto $750, mediano $950, SUV
  $1,400, minivan $1,800, seguro incluido). Hilos: straw hats hung on the back wall, guayaberas and embroidered blouses
  on the two middle racks (instead of Maple Harbor's colored shirts), a Zapotec rug and a petate instead of the lilac
  rugs, talavera on the counter's front, papel picado under the beams. The estética: the pink rugs left out (the
  mosaicos show), papel picado. El Faro: a chest of HIELO, a tall rack of botanas, garrafones by the door. The rental: a
  Riviera Maya poster (Tulum, Cobá, Bacalar) and the rates where Maple Harbor has two car pictures, a palm.
- **The clinic** (`clinicMx4`, s31): the reception ("Recepción · Citas · Informes") with the garrafón and its cups by
  the door instead of Maple Harbor's check-in desk by the west wall, a row of joined chairs facing the room's middle, a
  wheelchair, "¡Lávate las manos!", the hours and the visit's price (s31: $500), Dra. Herrera's plaque with her
  cédula profesional, the services along the upper wall. Dra. Herrera's spot and the way to it are unchanged.
- **The bank** (`bankMx`): a compass rose inlaid in the granito by the door instead of the round seal with a star.
- **The halls and homes** (`hallsMx`): a welcome frieze over the airport's halls, the museum's name and rooms over its
  hall and a Zapotec rug by its door, the hotel's name, El Muelle's "MARISCOS · PESCADO A LA TALLA · CEVICHE ·
  COCTELES" and a sailfish on its plaque instead of the life ring; the hotel's hammock hung across the lobby's corner
  (it hung flat along the wall and read as a striped banner); a Zapotec rug and a mecedora (a Yucatecan rocking chair)
  in Diego and Natalia's house, a rug in Las Palmas' hallway.

Everything new is in the rooms' merged meshes and their sign atlas: no room draws more calls than before the round.

## Graphics, round 4: the town (11 Nov 2026)

Outdoors only, every change behind a theme switch (Maple Harbor's values switch them off; its town is built as before):

- **Street trees** (`tropicalTrees`, mexican.ts `tropicalTrunk`, `flamboyanCrown`, `almendroCrown`): the town's round
  "lollipop" trees are flamboyanes (a wide flat crown on a trunk that forks under it) and, one in three, almendros
  (flat tiers of leaves); same spots, sizes, turns and random numbers. The palette's bloom colours (red-orange,
  yellow) go to flamboyanes only, so a red crown reads as a flamboyán in bloom, not an autumn maple. The zócalo's
  laureles keep their dense round crowns (a mesh of their own); in the bus terminal's forecourt the trees are coconut
  palms instead (`treePalms`: a flat crown cut through the andenes' canopies and the coaches).
- **Houses** (`casas`, mexican.ts `casa`): Maple Harbor's porch roof on two thin posts becomes a concrete portal (no
  wider or deeper than the porch roof: P25's camera looks past house5's corner to Maggie) on two square columns (where the posts and their colliders were) with the upstairs terrace on it behind an iron railing and
  pots; two plastic chairs under it; rebar standing at the roof's corners for the next floor; the wash on a line on the
  roof.
- **The church** (`atrio`, mexican.ts `atrio`): a whitewashed atrium wall with merlons 3.4 m out from the facade, the
  gate (3.2 m) before the door between pillars with finials, limestone paving inside; the atrial cross moved inside it
  (50.0, -44.6); on the facade white columns on pedestals either side of the door, an entablature, a niche with a saint
  either side. The atrium stops short of the bread stall on its north side.
- **The airport** (`buildings.terminal`, `airportOut.terminal`, mexican.ts `airportTerminal`): cream stucco and
  terracotta instead of pale blue, a portal of arches against the front either side of the drop-off, a thatched palapa
  roof over the front hall and a Maya step-fret frieze along the top of the front.
- **The bus terminal** (`busTerminal.front`, mexican.ts `terminalFront`): white pilasters between its windows, a
  terracotta band along its foot, a traveller on andén 2's bench (`sitters`) with a suitcase, coconut palms in the
  forecourt.
- **The beach** (`beachLife`): the palapas thatched in layers with a ragged fringe of leaf ends; their loungers are seats,
  and two people sit under the palapas by the letters (`sitters`). El Muelle's walls warm sand and teal
  (`buildings.pier`). (A person is ~4,000 triangles in every view that sees them: three new ones in all, for the
  phones' budget down calle Hidalgo, where the town's own changes come out ~9,000 triangles lighter than before.)
- **Calle Hidalgo's poles** (`poleFade`): in a mesh of their own that dissolves 6–8 m from the camera and that the walking
  camera looks through (thin), so they no longer sweep through the picture as grey bars.
- **The cenote's meadow** (`meadow`, mexican.ts `meadow`): shrubs and grass tufts over the meadow (clear of the cenote,
  its palapa, the mirador and the end of Juárez), two ceibas over the selva behind it (in the far region's mesh).

Tests: tests/es/town.test.ts "graphics round 4" (the atrium clear of everyone, the stalls and the cross; the beach's
sitters on loungers; the suitcases clear of everyone; the meadow clear of the cenote and the mirador).

## Graphics, round 5 (12 Nov 2026)

From the second re-rating (notes GRAPHICS-AFTER2.md, 7.6): its top five, in order of gain per effort. Every change
behind a theme switch (Maple Harbor's values switch them off):

- **Almendros** (mexican.ts `almendroCrown`, `almendroTrunk`): round 4's tiers narrowing upward read as fir trees. Now
  three broad flat layers of leaves, the top one hardly narrower than the bottom, each a flat dome with lumps off its
  edge, turned against the one below and stepped out to one side, with sky between the layers, on a straight trunk with
  a level limb under each lower layer (184 + 26 triangles a tree). **Trunks fade with their crowns** (fade.ts: a trunk
  mesh's `userData.fadeWith` names its crown mesh; each trunk follows its crown instance for instance), so a near crown
  dropped from the picture no longer leaves a bare Y trunk.
- **See-through thatch** (town.ts `mxRoofs`, the squares' `thinCast` meshes): the beach palapas' thatch and the airport
  drop-off's thatched canopy are looked through by the walking camera (cutout.ts opens them on the line to the player)
  instead of being roofs it must stay under; they still cast their shade.
- **Adoquín** (`adoquin`; town.ts `adoquinMaps`, `withGrain`): grey and rose cobbles in courses with dark joints (a 2 m
  tile) painted into the ground's own material where a mask over the ground says, curb to curb: avenida Juárez from
  calle Flamboyán to calle Itzamná, calles Ceiba and Itzamná and avenida del Puerto round the zócalo. No draw call. And
  on those sidewalks (mexican.ts `sidewalkProps`, in the town's small mesh): green bins on posts, iron bolardos at the
  square's corners on Juárez, a bolero's shoeshine stand on the square's north edge.
- **Rooms** (`roomExtras.upperMx`, interiors.ts `upperWindows`): the 8.6 m walls' upper part has a row of high windows
  (frame, muntins, iron bars, terracotta sill) on the back and side walls and a painted greca in the room's accent under
  the vigas, through each room's merger (no draw call). `roomExtras.shopsMx5`: the last of Maple Harbor's furniture in
  the shops: Hilos' racks in carved wood, huipiles on wooden dress forms where the mannequins stood and on the two racks
  round 4 left bare, rebozos (`hilos5`); El Faro's shelves of plain boxes become a tiendita's green shelves of sacks,
  jars of dulces, salsas, cans and bags (`tienditaShelf`); the car rental's sofas, rug, coffee table and model car become
  four equipales round an equipal table on a petate and a stand of the Riviera Maya's leaflets (`rental5`).
- **People** (`farPeople`: 24): every townsperson (ambient.ts) is also built as a far version (characters/Character.ts
  `Character.far`: the same parts with a sixth of the triangles, about 870 instead of 5,400, bound to the same skeleton:
  `attachFar`), drawn instead of the whole one beyond 24 m of the camera. Then twelve more (`sitters`, `chatSpots`): five
  on the palapas' loungers, a pair on the sand at the west end, two more travellers on the andenes' benches, two on the
  zócalo's side bancas.

Tests: tests/es/town.test.ts "graphics round 3" now also keeps the bins, the bolardos and the bolero's stand clear of
everyone and out of the cars' lanes; the new beach sitters are on loungers.

## Graphics, round 6 (12 Nov 2026)

From the third re-rating (notes GRAPHICS-AFTER3.md, 7.8): the Spanish-only areas still at 7 (the cenote and the ruins,
the sky and the light, the pharmacy, the clinic, the offices, the gym, the police) and its open items. Faces, bodies and
idle motion are shared character code and wait on a decision: not touched. Every change behind the edition's theme or
in code only the edition runs (mexican.ts, TownMerger); Maple Harbor's rooms and talk spots are pixel-identical.

- **The cenote** (mexican.ts `cenote`, seen 25–40 m off from the end of avenida Juárez; the learner never walks there):
  the cliff round its far side higher (3.4–5.8 m) with its top rows leaning in over the water, the bottom row wet and
  dark, moss here and there; bunches of hanging roots and a vine with its leaves under the lip where it is high; the
  cave's mouth as a dark grotto at the water's edge framed by stones; a raised rim of stones on the town's side with
  the deck over it (boards, a rail each side, steps down into the water); three inner tubes and a line of buoys on the
  water; five coconut palms leaning over it (`farPalm`); the taquilla's palapa bigger, life vests hung on it, and its
  sign on two posts facing the town; a sacbé (white limestone, a stone edge either side) from the mirador across the
  meadow to the deck, a branch to the taquilla; and a pair chatting on it (theme `chatSpots`; far versions from
  Juárez). The meadow's scrub keeps off the sacbé (theme `meadow.clear`).
- **The ruins** (mexican.ts `ruins`): a castillo of three stepped tiers with mouldings, wide stairs up from the land
  between balustrades, the temple on top with three doorways between two columns, a frieze with three niches and
  patches of its old red stucco, cornices and what is left of the crest (its top at 9.5 m, was 7); the shrine on a round
  platform lower on the point; the precinct's broken wall along the land side with a corbel-arched gateway towards the
  beach and a brown sign by it ("Zona Arqueológica · Ruinas mayas · Templo del Mar", the sign atlas); five coconut palms
  among the stones. Both in the far region's mesh: no draw call.
- **Sky and light** (theme `light.late`; styleScene.ts `blocksGrade`, `skyDome`, `cloudBand`): a late afternoon. The
  sun 37° up from the same side as before (offset −52, 46, 38 from the player; Game.ts's is 54°), golden (#ffd9a3),
  3.05 outdoors; the hemisphere's fill a little lower (1.3) and cooler, its ground warmer, so shade reads blue against
  the warm light; exposure 1.1; the fog warmer. The dome is painted: the zenith's blue down to a peach horizon, the
  low sun's halo and disc, and a band of fair-weather cumulus round the horizon (a 2048 × 512 texture drawn once, going
  twice round the sky, white tops over lavender bases, warmer towards the sun, drifting slowly): one texture lookup a
  sky pixel, the same mesh and draw call. The shadow's box is shortened across the sun's way (to 0.9 × the share the
  lower sun stretches its footprint), so the shadow pass draws about as many casters as at noon. Indoors everything is
  as before.
- **Rooms** (`roomExtras.rooms6`, interiors.ts `rooms6`; through each room's merger, no draw call; every conversation's
  way from the door checked with the room's nav, the room's people clear):
  - the pharmacy: "GENÉRICOS · PATENTE · PERFUMERÍA · CONSULTORIO MÉDICO" along the upper wall, a fridge of sueros orales
    at the back, a vitrina of medicines on the counter's side of the way in with a "Genéricos" sign hung over it, the
    green cross set in the floor, two ceiling fans;
  - the clinic: a rosette set in the granito where the way to the doctor crosses the room, a planter faced with
    talavera behind the waiting chairs, ceiling fans;
  - the gym: "BOX · PESAS · CARDIO · BAILE · FUNCIONAL" along the upper wall, a boxing ring with ropes in the flag's
    colours in the west half, two costales on a steel frame, ceiling fans;
  - the police: "POLICÍA MUNICIPAL · SEGURIDAD PÚBLICA · ATENCIÓN CIUDADANA", four red plastic chairs on a beam where
    Maple Harbor's bench was, a standing fan, a palm in a clay pot where its plant was, "Denuncia anónima · Llama al
    089" on the wall, a ceiling fan;
  - Línea Clara: someone's birthday, a star piñata and papel picado along the back of the open plan (behind everyone:
    strung across the room they hid Brooks in s87 and Paul in s34 from the conversation's camera), ceiling fans;
    Brotecito: a futbolito, a piñata, papel picado;
  - the airport's halls: a round planter faced with talavera with a coconut palm and agaves before the arrivals' and
    departures' partition, where the ways from the door part; further out either side a long planter faced with
    talavera (a palm, agaves) with a banca along each side, clear of the transport desk and the souvenir stand; the high
    windows on the back wall lower and set higher (1.0 m), and the welcome frieze a little smaller and lower
    (25.6 × 1.6 m at 4.85), a band of wall between them;
  - the car rental: the equipales, their table and petate moved up into the room where the door's view shows them, the
    leaflets' stand to the counter's side of the way in.
- **P25 at 412 × 915**: the conversation's camera (Game.ts `fitTalk`) treats a line through a house's portal (its slab
  and the terrace's railing, 2.9–4.3 m up; town.ts `Town.portals`, filled by the edition's `casas` only) as hidden, as it
  does a building or a post, so it frames Doña Margarita past the portal instead of behind it.
- **The walking camera at the hotel and the taxi stand** (town.ts `TownMerger`, the edition's merger only): the hotel's
  canopy and its two posts, the drop-off's posts and the taxi stand's sign and pole are looked through (thin: cut open
  on the line to the player) rather than solid: walking by them the camera no longer shortens to a metre (the west
  walk at the hotel's corner) or goes up over her head (the east walk at the sitio).

Tests: tests/es/town.test.ts as before (the new pair on the sacbé is beyond the town's edge, clear of everyone).

## Graphics, round 7: the offices (12 Nov 2026)

From the fourth re-rating (notes GRAPHICS-AFTER4.md, 8.0): the last Spanish-only area under 8, the offices. Línea Clara
and Brotecito kept Maple Harbor's furniture under round 6's decorations: white desks on metal legs, dark office chairs,
glass rooms in navy steel, the blue lounge sofa (with someone sitting on it), Brotecito's beanbags and its steel table and
stools. All behind one switch (theme.ts `roomExtras.offices7`; interiors.ts `office7`, `brotecito7`): in this edition
`office()` and `sproutly()` leave those pieces out and these draw the edition's own in their places, through each room's
merger (no draw call), each with the collider of the piece it replaces, so the rooms' nav finds the same paths (the same
lengths from the door to every speaker). Maple Harbor's rooms are pixel-identical.

- **Línea Clara** (`office7`): five cedar desks with a pedestal of three drawers and brass pulls, a panel leg and a
  modesty panel (the monitors as before), each with a chair of wood and woven bejuco (`caneChair`, its seat at 0.55 where
  the office chair's was, so the three at their desks sit as before); the meeting room's and the sala de juntas' tables of
  parota with turned legs (`parotaTable`) and cane chairs at Lic. Salinas', Gerardo's, Sofía's and Pablo's seats (0.48),
  a jarra of agua de jamaica on the meeting table; Elena's desk and the cabinet behind her in cedar, her frames in
  cedar (they frame the meeting room's south pane too); the meeting room's and the sala de juntas' long glass walls
  framed in cedar (`glassFrame`: posts every metre or so, a top rail, a low rail; the sala de juntas' short front pane
  is left bare: a rail across it crossed Sofía's face in s34's picture);
  the reception and the kitchen's counter in cedar with talavera on their faces (`counterMx`), flowers, a bell, a clay pot
  for café de olla and jarritos; the round table in parota with four equipales (`equipalS`) on a petate; the lounge a
  Zapotec rug, **a settee of cedar and bejuco** (`caneSettee`) where the blue sofa was, its cushion's top at 0.58 so the
  woman who sits there (roomPeople.ts) keeps her seat and pose, embroidered pillows, a low table with talavera set in its
  top (`talaveraLowTable`), a palm in a clay pot; a cedar perchero with a sombrero and a rebozo where the coat rack was;
  the bookcase in cedar with barro and talavera among the binders. The room's look (`roomLooks.office`): mosaicos de
  pasta in the building's teal and terracotta with an ochre heart, warm cal walls over a teal dado.
- **Brotecito** (`brotecito7`): before the big screen a petate, a cane settee and two equipales instead of the beanbags;
  the long table a slab of parota with a dark live edge on two trestles, six wooden bancos; the coffee bar in cedar with
  talavera on its face to the room and a pot of café de olla (its sign "Café de olla · Aguas frescas · Buena vibra");
  palms and plants in clay pots; a zarape runner from the door into the room (the phone's door view was bare floor);
  a terracotta floor under the brick (`roomLooks.sproutly`). Round 6's papel picado hangs along the back now, behind
  Toño (strung across the room it covered him from the waist down in p18's picture).

Draw calls in the offices' room views and their six conversations are the same as round 6's at every size (phone
triangles in the office's door view 145k → 160k). Checks: es-tour --start=jump 50/50 at 375×812, 412×915 and 1280×800,
every speaker in the picture, no head cut (p18 and p27 now with fewer rays blocked than before); Maple Harbor's 72 frozen
room and talk-spot views pixel-identical with the same draw calls at both sizes.

## Characters, second version: the beach people (13 Nov 2026)

The faces, bodies and idle motion are the shared character code's second version (docs/CHARACTERS.md; the same in Maple
Harbor). This edition's own part is the beach:

- **Beachwear** (theme `beachwear`; ambient.ts `beachLook`): the townspeople who sit, stand or chat south of z −62 (the
  malecón's benches, the pairs on the malecón and on the sand, the palapas' loungers) are dressed for the beach, and a
  quarter of the passers-by too (they come and go from it). Men: swim trunks (to the knee, a white stripe down the
  side, a drawstring) with a T-shirt or a tank, or shorts and a short-sleeved shirt; a bucket hat or a straw one now
  and then. Women: a one-piece swimsuit always under a sarong (tied on the hip) or an open shirt, a sundress, or
  shorts and a tank; a broad sun hat often. Everyone in sandals; sunglasses on some. Each keeps the skin, hair, glasses,
  height and build the town's draw gave them; the beach's colors are the theme's (`swim`, `wraps`, `tops`, `covers`,
  `shorts`, `sandals`). The draws are a stream of their own (`rBeach`), so everyone else in town looks as before.
- **The loungers** (town.ts `Seat.recline`): whoever sits on a palapa's lounger lies back against its rest, legs out
  along it, hands on the belly, the head up towards the sea.
- The pieces themselves (Look.swim, Look.sleeves, the accessories sarong, coverup, sunhat, bucket) are in the shared
  Character.ts; Maple Harbor wears none (tests/characters.test.ts), and tests/es/beachwear.test.ts keeps a swimsuit under
  a sarong or a shirt and swim trunks with a top.
- The cast (the 58 with portraits) is dressed as before.

**Women's hair (18 Nov 2026).** Every woman's hair is long, in both towns (the shared builder: `docs/CHARACTERS.md`,
`Character.ts` `LONG_HAIR`): loose, wavy, long curls or a thick braid with a ribbon, whatever her portrait shows (a
bun or a ponytail showed nothing from the front, and a short cut read as a man's). The cast's styles are in
`src/editions/es/content/npcs.ts` (`LOOK`: `hair.side` is the shoulder a braid lies over, `hair.tie` its ribbon);
Nikté's braid reaches her skirt's hem (a small person's head would hide one that ends at the waist) and her flower
sits out over the hair. The portraits and the scene pictures still show the old hair.

## World v2: street palms, ceibas, people on the meadows (14 Nov 2026)

With main's world-v2 (docs/WALKING.md: the sloping beach with foam along the waterline, wading, jumping onto low
things, the jog, the first-time guide), three things of this edition's own, all theme data
(`src/editions/es/game/world/theme.ts`):

- **Street palms** (`palms`, 18 more): the length of avenida Juárez at the curb, 0.75 m in from the road, nine on the
  south side and five on the north, each between two shop fronts or at a building's corner: never before a door or the
  middle of a sign, never within a corner's sidewalk (the crossings stay open). Four more round the zócalo: two on calle
  Ceiba's side, two behind the tianguis on the south side. They are instances of the palm mesh there already was: no new
  draw call. Each has the palm's 0.4 m collider; the sidewalk keeps 2.4 m beside it.
- **Two ceibas** (`ceibas`: x, z, size; mexican.ts `ceibaTrunk`, `ceibaCrown`, town.ts `tropicalTrees`): one in the
  park, one on the lawn where the avenue ends at the mirador. A tall grey trunk on buttress roots, a wide flat crown
  10 to 13 m up: from the street one sees the trunk and the crown's shadow, from down the avenue the crown over the
  roofs. Each is a mesh of its own (trunk and crown in one, coloured in the vertices; an InstancedMesh of one, so it
  fades out of the walking camera's way as the trees do): one draw call, and one in the shadow pass, only where it is
  in view.
- **People on the meadows** (`chatSpots`, four more pairs): on the grass north of the sacbé, on the path to the ruins'
  gateway, by the park's pond, and out east where the planes come in. One draw call a person where they are in view (the
  far version beyond 24 m, as the others).
- **Jumping** here lands on the bancas (the zócalo's and the malecón's, from the front or an end), the palapas'
  loungers (from a side), the letters' plinth. The malecón's wall (0.78 m) stays a wall, the beached lanchas' sides too.
- The sea keeps its colours (`sea`); `seaColors` draws the shore's foam with water.ts's `SHORE_GLSL`.

Draw calls on a phone (375×812, the built game, 22 walking views of the avenue, the zócalo, the park and the meadows,
against spanish-edition db7e36cf, the characters' second version in both): 1,968 → 2,003 (+1.8 %); the most at
one view +5 (the zócalo, and the avenue's west end with its ceiba and the pair on the meadow).

Checks: `tests/es/town.test.ts` "world-v2: street palms, ceibas and people on the meadows".

## Climbing (14 Nov 2026)

The shared work (`docs/WALKING.md`, "Jumping and climbing": the heights of what is not knee-high, the jump of about a
metre, the flip on the second press, a stopped car climbed and its driver waiting) merged from main; nothing in it is
this town's own code. What the survey of this town found (`Ledges.things`, one of each looked at):

- **Cars**: the ten parked ones (five vochos: hood and trunk 0.9 m, roof 1.47 m; five sedans, roof 1.56 m), the two
  taxis standing at the airport, the four rental cars; and a car, a vocho or a taxi of the traffic while it has stopped
  for the player. The colectivos and the buses are too tall: walls, standing as moving.
- **The malecón's wall** along the whole beach (0.78 m) and **its pillars** (1.05 m: one more jump, from the wall).
  Since the evening of 14 Nov also its two stretches by the muelle (x −47 to −33 and −27 to −13, in front of El Muelle and the
  tours' kiosk): the muelle's boardwalk starting beside their ends had been taken for a floor passing under them.
  Along the whole malecón the beach is now one jump away; the wading limit and the sea are as they were.
- **The muelle**: its boards from the sand along its beach side (0.3 m) and the mooring posts there (0.85 m); its
  boardwalk's rails are hopped over from the boards, down to the beach (14 Nov, evening).
- **The zócalo and avenida Juárez**: the eight bollards at the avenue (0.8 m), the stone planters round the trees
  (0.6–1.2 m), the atrio's low walls and the foot of its cross (1.0–1.4 m), the trash cans (1.0–1.1 m), the hydrants
  (0.9 m).
- **The side streets**: the garden walls with their railings (1.1–1.6 m: a flip), the mailboxes (1.35 m), the wall
  with the water bottles (0.5–1.2 m), the party's table, speaker and fence, the crates.
- As before: the bancas and benches, the letters' plinth, the palapas' loungers, the lanchas on the sand.
- **Not**: the tianguis' stalls (nobody stands on a stall's table under its lona; the lonas are read as roofs though
  the camera looks through them: `thin`), the kiosko, café tables, the elote cart and anything by someone one talks
  to, palms, ceibas, lamp posts, buildings.

`src/dev/climbAudit.ts` on this town: the highest one can stand is 1.65 m, nobody gets beyond
the bounds or the wading limit, and there is no ground reached only by jumping. Everything that could be jumped onto
before still can (the 50 boxes and 12 circles split before are all split now, with as many low pieces or more).

## The high jump and the higher places (15–16 Nov 2026)

The shared work again (`docs/WALKING.md`; since 16 Nov three presses, three steps: the jump, a flip on the second press,
the high jump on the third; on 15 Nov the second press alone was the high jump: 2.8 m in all, twice head over
heels; tops up to 2.8 m can be stood on; roofs the town lists). In this town:

- **With the high jump** (the three presses): the bus shelter's roof (2.66 m; the one listed roof here: the tianguis' lonas are cloth and
  the kiosko's roof is over three metres), the party yard's walls (1.9–2.0 m), the two pillars of the atrio's gate
  (2.0–2.6 m), the taxis' roofs with their signs (1.78 m), the rails of the cenote's deck (1.82 m, a metre over the
  boards) and the two big clumps of scrub in its clearing (about 2 m); the colectivo's roof (2.06 m) while it has
  stopped for the player (its hood first, or the three presses from the street). From the street now also what took a
  hood or a wall under one's feet before: a car's roof, the garden walls with their railings, the mailboxes.
- **Not**: the stop signs' poles, the posts of signs, La Ola's price board, a palapa's or an umbrella's tip (a top
  above a car's roof must be a place to stand: half a metre across and 0.2 m² at least), the buses (walls).
- **The cenote's clearing had two ways out, both closed** (`cenoteWalk`, mexican.ts; there since the clearing was
  made on 14 Nov, found by the audit once it was told the clearing is inside): the scrub on its north edge was low
  enough to be jumped onto (0.5–1.4 m) and walked off into the selva; and its west edge ended a metre and a half
  short of the ring of stones, a gap one walked through without a jump. The clearing's four edges are tagged
  `"edge"` (never jumped onto) and the west ones run as far as the stones.
- `src/dev/climbAudit.ts` on this town, the clearing given as open: the highest one can stand is 2.66 m, nobody gets
  beyond the bounds, the clearing or the wading limit, and there is no ground reached only by jumping. Everything
  that could be jumped onto before still can, with as many low pieces (104 boxes and 61 circles then, 105 and 63
  now; the two that are no longer split are the clearing's edges).

## Convertibles, the lancha, Cenote Ka'an (14 Nov 2026, evening)

The engine's round (docs/RIDES.md: convertibles one takes from their owners and drives, a boat, swimming, a dive) as
Puerto Colibrí has it. The town's plan is `src/editions/es/game/world/rides.ts`, its people's lines
`src/editions/es/content/rides.ts` (Lithuanian meanings: `src/editions/es-lt/content/rides.ts`).

- **Three convertibles** at the curb, their owners in them: a pink one on avenida Juárez's north side by the park
  (the first thing one sees walking out of the airport), a turquoise one in calle Itzamná's last block and a yellow
  one on calle Flamboyán beside the mercado, both looking out to the sea. The prompt is "Drive: Convertible"
  ("Vairuoti: Convertible", with "Kabrioletas" under it, for Lithuanians). Who sits in them and what they say:
  round 2, below (each owner has lines and a voice of their own since 15 Nov).
- **The lancha** one takes out is the one that lay off the beach east of El Muelle (it left the theme's
  `lanchas.afloat`): afloat a step past where one wades to, its bow out to sea. "Take out: Lancha". One gets out of
  it into the shallows by the beach, onto El Muelle's boards beside them, or over the side for a swim.
- **Cenote Ka'an is walked down into** (theme `cenote.walk`; `mexican.ts` `cenoteWalk`). The town's west edge is open
  where the sacbé leaves it behind the mirador; one walks out along the sacbé (the pair that chatted on it now stands
  beside it), up three new steps onto the deck, along it between its rails and down its steps into the water, and
  swims: the same code as the sea's (a pool: `water.ts` POOLS, with the steps as its sloping floor, FLOORS). In the
  middle it is deep enough for a dive: the limestone bowl, stones, roots hanging in from the rim, two small schools
  of fish. The rim's stones and the cliff close the water in all round but at the deck; the taquilla, the sign's
  posts and the palms are solid; the clearing has its own edges (the selva and the scrub beyond are looked at, not
  walked into). The way-finding ends at the town's edge: out there one walks with the keys or the stick ("Take me
  there" and a tap on the ground reach as far as the mirador), and the minimap shows grass.
- **Since 15 Nov the cenote is walked into from every side** and the grotto under it has three ways in (the cave's
  mouth, La Grieta, El Ojo): `docs/es/GRUTA.md`, "The cenote from whichever side". The meadow's whole west edge is
  open, and a tap on the ground walks out there too.
- **The conversations are unchanged**: s62 and s69 still send the learner to "a cenote" twenty minutes off by
  colectivo; Cenote Ka'an at the end of avenida Juárez is somewhere to swim, with no conversation of its own.
- **Left for later**: the archaeological zone (the ruins on the point past the beach's west end) is still scenery and
  only spoken of (s69); a watersports palapa with a surf or paddle game is planned after this round; a conversation
  at the cenote's taquilla (the entrance, a life vest) would suit it.

### The convertibles' round 2 (15 Nov 2026)

The engine's part is in docs/RIDES.md "Round 2"; here is what is Puerto Colibrí's own.

- **Who sits in them, and what they say** (`src/editions/es/content/rides.ts`; Lithuanian meanings in
  `src/editions/es-lt/content/rides.ts`): **Valeria** in the pink one by the park, sunny, quick to laugh ("¡Claro,
  date una vuelta!", "¡Oye, cuídamelo!"); **Don Rafa** in the turquoise one on calle Itzamná, with all the time in
  the world ("Las llaves están puestas. ¡Disfrútalo!", "Sin prisa. Tengo todo el día."); **Marisol** and **Beto** in
  the yellow one on calle Flamboyán: she dry and teasing ("Bueno, ¡pero lo quiero de vuelta antes del atardecer!",
  "No te preocupes, tiene seguro."), he proud of the car ("¡Te va a encantar!", "¡Ve por el malecón, es precioso!").
  Four lines each when the car is taken, two when it comes back. One text for the three Spanishes (said the same
  everywhere); the voices differ.
- **What passers-by call after a car** that goes by too close: "¡Oye, cuidado!", "¡Eh, más despacio!", "¡Cuidado!",
  "¡Con calma!", "¡Mira por dónde vas!", "¡Despacio, por favor!", in two women's and two men's voices.
- **The topes are felt**: the three on the streets (avenida Juárez at x 12 and 46, avenida del Puerto at x 28:
  `THEME.topes`) are the plan's `bumps`. The car pitches and bounces over one and loses about a third of its pace.
- **Over the kerbs**: onto the zócalo, the malecón's walk, the sidewalks; the corner of avenida Juárez and calle
  Flamboyán by Café La Ceiba, where the owner's car stood stuck, is driven over. The café's tables on the sidewalk
  are solid, and the car stops for the people at them.
- **The voices** (`tools/es-voices/casting-es.ts` RIDERS): Valeria `es-419-training-8` / `es-es-techagent-5`, Don
  Rafa `es-419-csagent-9` / `es-es-assistant-3`, Marisol `es-419-assistant-6` / `es-es-training-12`, Beto
  `es-419-assistant-9` / `es-es-training-11`; calling: `es-419-commercial-8`, `tutor-3`, `tutor-5`, `concierge-7` /
  `es-es-concierge-3`, `podcaster-5`, `training-9`, `assistant-4`. Settings: "calling over from a convertible parked
  at the curb…", "shouting after a car that has just passed far too close…". `voice-batch-es.ts plan --only=rides`
  lists the 144 clips.
- **The lancha and the bay**: the buoys mark how far out one goes; the lancha comes round before them by itself and
  rests on the shallows when run in to the beach.
- **Two lanchas, walked up to** (round 3, the same day): they lie in the shallows straight down the malecón's steps
  at x −12 (by El Muelle, yellow stripe) and x 12 (pink stripe), their sterns about 2 m off the dry sand. The prompt
  "Take out: Lancha" shows from the sand; a yellow gem turns over each. The pier has no boards to take a boat from
  (El Muelle and its railed walk fill it).
- **The slide and the tight places** are the engine's (docs/RIDES.md "Round 3"); on a tope a slide is cut short
  (the bump takes a third of the pace).

## La Ola, the surf school (15 Nov 2026)

A new place and the 51st conversation, the first with no song of its own yet: **x01-surf**, "¿Probamos una ola?"
(gear rental and a surf lesson), and the game's first mini-game, the surf lesson (docs/SURF.md).

- **The palapa** (theme `surfShack`; `mexican.ts` `surfShack`): on the sand between the malecón's steps at x −48 and
  El Muelle's terrace, its counter to the west (whoever comes down the steps), the sea on its right. A thatched hip
  roof on four posts over a plank floor (no leaf fringe over the counter: it hung in front of the faces of the two who
  talk across it); its name "LA OLA · Renta · Escuela de surf" on the counter's front and on boards on the roof's
  edge towards the beach and towards the malecón; six surfboards standing in a rack along its seaward side, two
  paddleboards with their paddles against the back, life jackets on the back posts, masks, snorkels and fins on the
  counter and on pegs, a kayak on the sand by the water. The day's report on a chalkboard beside the counter ("HOY ·
  Olas: 1 m · Marea baja · Viento suave") and the prices on a board behind it ("RENTA POR HORA · Tabla de surf $200 ·
  Paddle $250 · Kayak $250 · Snorkel $150 · Clase de surf $600": the conversation's prices), both through the sign
  atlas.
- **Nayeli** (`surf`, on Mónica's base; no portrait yet): the instructor, from Puerto Escondido on the Pacific. Behind
  the counter at (−45.45, −68.15), facing west; the learner stands on the sand at (−47.55, −68.15). Tú in all three
  Spanishes. A coral rash guard, board shorts, a braid.
- **The lesson** starts at her boards' seaward side (the prompt "Surf lesson", at (−44.6, −70.85)) or by the
  conversation's yes to "¿Probamos una ola?". Its lane is off the beach west of El Muelle's pier (its middle at x
  −60, between the palapas at −64 and −55): the two of them and three boards on the sand, then out to a line-up 16 m
  (beginners) or 24 m out. The lancha that lay at anchor there lies further west now (theme `lanchas.afloat`).
- **What the conversation says about the town**: the reef is out toward the lighthouse at the beach's east end; the
  nearest ATM is the bank on avenida Juárez, across from the zócalo; the school opens at 8, rents until 5, closes at 6.
- **Left for later**: scene pictures and Nayeli's portrait (docs/es/PICTURES.md "x01-surf"), its song and its story in
  the courses, a surf school for Maple Harbor.

## The ruins, walked into (18 Nov 2026)

The owner: "mayan ruins just walkable with a few people you may chit chat with, no elder". The ruins on the point past
the beach's west end (`theme.ts ruins`, s69's "half an hour on foot") were scenery; with `ruins.walk` one goes in.

- **The way in**: where the beach ends, a gateway in the precinct's east wall (2 m wide: the way-finding grid's cell
  is 1 m and it keeps 0.45 m off every wall, so a narrower gateway has no cell to walk through). The town's own west
  edge is open there (`town.ts`, beside the opening for the cenote). The brown "Zona Arqueológica" board stands south of
  it, facing the beach.
- **The precinct** (`mexican.ts RUINS`, `ruins(…, walk)`, `ruinsSite`, `ruinsWalk`): a walled lawn on the land in
  front of the castillo, 23 m by 11 m: east, south and west walls (edges: never climbed), a kerb of stones above the
  shore (everything beyond it is as it was: the rocks, the castillo's tiers, the shrine on the point). On the lawn a
  path of flagstones from the gateway to the stairs and to the stela; a low platform (0.5 m: jumped onto, like any
  low thing); a stela with its board ("Estela 1"); the custodian's table; a painter's easel with the temple on its
  canvas; a stone bench with a basket of thread; fallen column drums; three iguanas (one on the big stone by the
  bench: Pepe). The two passers-by who chatted on the path to the gateway stand on the lawn now.
- **The stairs**: 24 steps of 22 cm instead of 12 of 44, walked up (`water.ts FLOORS`, `ruinsStairY`) to the landing
  before the temple's three doorways, 5.3 m up, with the town, the beach and the lighthouse behind one. The temple's
  front and the landing's ends hold (edges). A board at the foot: "Suba con cuidado · Escalones altos".
- **The people**, each with a chat of a minute off the route (`bonus`, like the aluxes): two questions of theirs, a
  few of the learner's, thanks and goodbye. No scene pictures: the 3D view.
  - **Don Efraín** (`custodio`, x06-custodio "El Templo del Mar"; usted), the ruins' keeper, by his table inside the
    gateway: is it your first time here?; the entry is free, one may go up, carefully; how old the temple is (about
    eight hundred years), its name, the iguanas ("Son las dueñas del lugar").
  - **Citlali** (`pintora`, x07-pintora "La pintora del templo"; tú), a young painter at her easel between the stairs
    and the west wall: do you like it?; do you paint or draw?; what she paints, whether she sells it.
  - **Doña Rosario** (`rosario`, x08-rosario "A la sombra"; usted), weaving a hammock by the west wall: the heat;
    do you know Pepe? (the iguana on the stone beside her: does he bite, what does he eat).
  One text for the three Spanishes (words and tenses all of them share); the Lithuanian layer's tables
  `x06-custodio`, `x07-pintora`, `x08-rosario` and five town-wide texts in `_shared` (the three roles, the place and
  what its name means).
- **Checks**: `tests/browser/ruins.mjs` (a computer and a phone: the way in from the beach's end, each chat on arrival
  and talked through, the stairs up and down, the temple's front holding, and on a dev server nobody out of the town,
  the cenote's grounds or the ruins: `dev/climbAudit.ts` with `ruinsBounds`); `tests/browser/climb.mjs` knows the
  ruins' bounds too. `check-content x06 x07 x08`, and `--variety=spain` / `neutral`: 0 errors, 0 warnings.

## The tasks (in order)

Each task is one area; each ends with before/after screenshots at phone size and the draw-call numbers.

1. **Done (4 Nov).** **The malecón and the beach** (south of Harbor Road, x -60…60, z -60…-72): the promenade becomes a
   malecón (a wide paved walk with a low white wall, benches, lamp posts with two lanterns), palapas (thatched umbrellas
   on a pole) and wooden loungers on the sand, lanchas (small open fishing boats, white with a coloured stripe) pulled
   up on the beach and at the pier instead of the yachts, a "Tours a los cenotes" kiosk (a small hut with a sign). El
   Muelle (the-pier): a palapa roof (thatch-coloured cone) over the restaurant.
2. **Done (4 Nov).** **The main street's shops** (Main Street, z -8): the remaining facades in Mexican colours (rental,
   gas, clinic, gym, apartments), flat roofs with a parapet and "tinacos" (black water tanks) instead of the American
   roof kit, window bars ("protecciones") on the ground floor, hand-painted shop signs. The parked cars: a VW
   Beetle-like "vochito" and small sedans in Mexican colours (car.ts proportions).
3. **Done (4 Nov), at the east end.** **The church** on the zócalo: a parroquia with a bell gable (espadaña) or two
   towers, facing the kiosco from the north side of the square (between Harbor Road and the stalls: re-check the stalls
   and Lucy's spot) — or, if there is no room, at the square's east end beside the Policía Municipal. Ask the owner
   which before building it. **Answered 5 Nov: the east end stays** (as Mérida's cathedral faces the Plaza Grande).
4. **Done (4 Nov).** **Street furniture**: Spanish street signs ("Calle Ceiba", "Avenida del Puerto"), a "Sitio de
   Taxis" sign and a white-and-green taxi (Cancún's colours, made up), the bus stop as a "parada", topes (speed bumps)
   at the square, a tricycle food cart (a "triciclo" selling elotes or marquesitas) near the zócalo.
5. **Done (4 Nov).** **The residential streets**: houses painted in bright colours, flat roofs, bougainvillea on the
   walls (one mesh), a corner shop ("tiendita") with a painted Coca-Cola-free sign.
6. **The airport inside**: the signs in Spanish and English ("Migración / Immigration", "Reclamo de equipaje /
   Baggage claim"), "Aduana" (customs) with the red-green traffic light, Mexican flags. **Done (4 Nov 2026)**, without
   the light (s65b: "ya no hay semáforo"): see "Done: the rooms and every conversation's spot".
7. **Every room's signs and posters** (interiors.ts `sign(…)` and `textTexture(…)` calls): the English texts become
   Spanish through a theme map of `{ english text: spanish text }` (one field, `signs`), so each room keeps its code.
   The café's menu board, the bank's "Turnos", the pharmacy's "Consultorio médico", the post office's "Paquetería".
   **Done (4 Nov 2026)**: see "Done: the rooms and every conversation's spot".
8. **Cenote and ruins** (optional, later): a cenote entrance at the west meadow (a hole with turquoise water and a
   wooden stair) for the visitor-center and local-tips conversations' destinations. **Done (5 Nov 2026)**, with small
   Mayan ruins on the rocky point past the beach: see "Done: the last details".

Not part of the restyle: the people's looks (they follow the owner's pictures when they come, as in Maple Harbor),
the town's layout (positions stay, so every conversation's walk, door and talk spot keeps working).

## Don Polo at Cocos fríos

The malecón cart has a permanent vendor, Don Polo (`st_polo`, x16-cocos). His former
street encounter stays in the dialogue inventory for saved phrases and casting. The town
uses the cart conversation. The ring sits 0.6 m from the worktop. Don Polo keeps the
small coconut at 35 pesos and charges 45 for the large one. After payment he opens
the coconut in a short tabletop performance and offers to split it for the coconut meat when
the learner finishes the water. The opening props are removed from the scene at rest.
The ordered coconut goes on the existing right-hand attachment for up to 150 seconds.

The five captioned show phases are a machete twirl, coconut toss and catch, three counted
chops, straw insertion and handoff. Each caption stays for at least five seconds. The
chops follow the count clip’s playback clock. The cart’s idle draw-call count stays the same.

New light needed at station and market (Terminal de Autobuses and Mercado Municipal interiors)

# Puerto Colibrí lettering · signs-es

Base `b36f432e5`. I take a quoted amount as the normal price before bargaining, discounts or a story twist. Where the speaker says “unos”, I use the posted amount that rounds to it. Paths below are relative to `src/game/real/` and situation IDs refer to `src/editions/es/content/situations/`.

I found no blocked interaction from the lettering itself. I put wrong instructions, charges and conflicts with spoken Spanish first. The two tables below cover 841 grouped rows from the running sample and 59 further rows for individual props, controls, clocks and badges.

## Repairs and evidence

- **Terminal de Autobuses.** Following the outside signs sent Playa del Carmen passengers to 1 instead of 3, quoted Tulum at $95 instead of $70 and showed six unrelated departures. A permanent note said Tulum was sold out. Inside, 17:15 appeared to serve Cancún only and the city timetable ran hourly through 23:15. Compared s67a:41–60, s67b:4,856–859, the time and andén illustrations and both sides of the station. Rebuilt `town/south.ts` and `rooms/station.ts`. The phone view from (3.8, 1.7, −2.5) reads Tulum 10:15/2, Playa 10:40/3, Cancún 11:05/1, Mérida 11:30/4 and the four again at 17:15. From (9, 1.7, 3.55) both stop notices show Route 7 every 15 min to 22:00, $12 cash. The sold-out message belongs to a possible story twist.
- **Gasolinera El Faro.** Anyone asking Doña Chela in s71b (lines 485–492) hears about 24, 26 and 27 pesos per litre. The roadside mast said 23.90, 25.80 and 25.20. Even the order of premium and diesel was wrong. Both faces in `town/east.ts` and the board in `rooms/tienda.ts` now read the shop's 23.89, 25.99 and 26.79 from `town/plan.ts`, with the unit explicit. Checked the phone view from (109, 1.8, 1.6) and (100.8, 1.7, 1.1) and the desktop till view from (−0.8, 1.7, −2.1). All three read correctly, with the green and red of grade.webp. From farther west a canopy can block the mast. Type check clean.
- **Pump numbers.** The actual `town/east.ts` sign list contained six fractions (0.3999999999999986 through 6.299999999999997). The islands aren't evenly spaced. Now both sides show the island number, 1, 2, 3 at x = 106.2, 110, 116. Checked the rebuilt list against `theme.ts:141` (Chela at pump 2).
- **Airport.** PC 482 arrived from Ciudad de México on the board but the s65b example and automatic visit (265,275) are from Houston. The report forms and both tag halves read 0318. Aligned the four props and board in `rooms/airport.ts` with the belt. Confirmed PC 482 in the drawn strings, retained the independent bag serial, and compared flight, tag and form pictures. Corrected «Autodeclaración» and matched «Baterías externas» to the carry-on warning. Travel details are the default example, as the learner can also describe another flight.
- **Taxi stand.** A learner following the board would underpay for Centro ($90), Playa ($110) and Terminal ($80). Checked the rebuilt `town/east.ts` board against s66’s destination fares in centavos. Those are now $100, $120 and $100, Las Palmas still $120, and Hotel $120 in place of a made-up night surcharge. These are starting quotes, before any negotiation.
- **Renta de Autos Colibrí.** s71a rates start at $650 and the hours answer is 07:00–21:00 every day. Outside said $590 and 8–20. Inside a $120/day child seat was free. `town/east.ts` now agrees with the five rates in `rooms/rental.ts`. The till instead lists the free extra driver (s71a:842). Rebuilt both boards and checked 3 × $750 + $0 = $2,250 on register and reader. Used 24-hour times for afternoon returns and pickups.
- **Hotel keys.** Fernanda's default and upgrade rooms (412 and 518 in s68:492–495,866,903) were both absent from the rack of 101–110, 201–210 and 301–310. The two other offers are 207 and 305 (s68:151). `rooms/hotel.ts:112` now labels the same thirty slots in banks of five. Matched each of the four rendered numbers to a brass hook and ring in `rooms/stay.ts:99–100`. The inventory test now checks all four labels. PB and 3 indicate where the two lifts are.
- **Las Palmas 1B.** The flyer offered $9,500 and two notices included gas. Don Ernesto's fixed rent is $14,000 and the tenant buys gas (s81:61,691–711, s82). Both `rooms/palmas.ts` drawings now include water and maintenance. Re-read the rendered sheet, checked the counter card on desktop. Kept the standard one-month deposit and new kitchen, dropped the unsupported patio.
- **Contact details.** Even a Mexican 984 555 xxxx number could reach a real person. Removed 10-digit leads, short numbers and the truck's old-style telephone from `town/{edge,patina,props,south,west}.ts`, `cars/pictures.ts`, `rooms/{clinic,police,post}.ts`. Kept official emergency services. The police board used to pull the number from the Spanish theme, so I changed its cinematic call site only. Removed exact house numbers from parcels and the cat notice (`rooms/postal.ts`, `rooms/post.ts`), a plausible professional ID and a real university name from the doctor's wall. Rebuilt notices, checked for numbers again and confirmed Dra. Herrera still matches the cast. Names in the lessons and street names by themselves are part of the town.
- **Service hours and bank charges.** The bank door opened at 08:30 and omitted Saturday, the post office door gave 09–17. Checked s78:1134 and s79:747 and the indoors boards. `town/centre.ts` now gives 09–16 and Saturday 09–14 for the bank, 08–16 and Saturday 09–13 for Correos. `rooms/bank.ts` replaces a misleading unspecific $5 transfer with the $750 international one in s78, and accepts ID instead of saying only a passport. Verified the repainted strings, including the customer restriction (s78:1225).
- **Farmacia del Puerto.** The window offered $129 sunscreen, the counter two packs of curitas for $45 and $24 suero, the doctor's notes $50 until 14 h. s75:83–97,677–682 gives $295, $45 a pack, $35, about $60 and evening service every day. Rechecked the placards, and sale 214 in `rooms/pharmacy.ts` now gives $185 (60 + 35 + 2 × 45) on both displays. Updated `town/decals.ts` and replaced brand-like drug names including Alergil and Digestil in `rooms/farmacia.ts` with lesson terms or fictional labels. Kept curitas as the lesson's common Mexican noun.
- **Correos.** The two visible overlapping lists were both old (2023 and 2025), with $9 and $11 postage. Replaced them in `rooms/post.ts` with packing and insurance information behind a current list. Checked the rebuilt tariff sheet against both weights in s79:76–80. It reads $15 per stamp, $380/$690 normal/exprés for 800 g, $640/$890 for 2.4 kg, plus optional $50 insurance.
- **Tienda El Faro.** A learner could see two coffees for $30 outside, $28 in the shop, and $500 for pump 3 on Paco's till. Chela takes payment at the car. Matched `town/east.ts` and `rooms/tienda.ts` to x05:28–57,269–275. Checked rendered prices chico $25 and grande $35, water $20, ice $35. Sale 118 and card reader now agree at $115 (20 + 25 + 2 × 35). The store monitor also shows afternoon time.
- **Café La Ceiba.** The faded menu on the easel in `rooms/cafe.ts` said $28 for a cuernito. Now it reads $30 like s72, the wall and the till. The drawn sale adds to $135 (80 + 25 + 30).
- **Produce.** Mango was by the kilo outside and $15 per piece inside. The plaza had prices without units including mango $38, aguacate $32 and jitomate $18. Matched the overlapping produce in `town/centre.ts` and `town/west.ts` to s32's P entries and the interior tags. Checked the painted list including $15 each, $60/kg and $40/kg respectively. For fruit with no lesson price I used the market crate list.
- **Market labels.** The staggered rows selected fruit indices 0, 2, 4 twice. Shifted the three upper cards one crate left in `rooms/market.ts`. Same six cards, now also sandía $25/kg, calabacita $30/kg and papaya $40/kg. This changes fixed positions. Checked the rebuilt set against s32:26–46 and the phone view from (−2.95, 1.8, 2.38). Standardised the counter, sacks and crate units (/kg, c/u, /manojo).
- **Coconut stand.** The $45 flat quote for coco frío obscured the $35 option. Verified the new Coco grande $45 from `town/east.ts` against the two sizes in x16-cocos:16.
- **Gimnasio Colibrí.** “1er día gratis” would mislead someone asked for $100. Only the first session with Mónica is free. `town/south.ts` now says so, the card points to the loan towels instead of charging $10 and both class lists in `rooms/gimnasio.ts` offer box, bike and dance. Used generic names for the branded classes, including in `town/decals.ts`. Checked s35:714–727,775–823 against the rebuilt lists.
- **Gym offer.** Even “Primera sesión gratis” could suggest a free workout. The instructor says “conmigo” (s35:727,752–753). Checked the street poster in `town/south.ts` now names Mónica.
- **Museo de la Costa Maya.** The street offered everyone free Sundays and pointed to a ground-floor show. In s70 the Sunday waiver is conditional, children under twelve enter free and the new show is upstairs on the right. Checked the rebuilt signs in `town/buildings.ts`, `town/west.ts` and `rooms/museum.ts` for Colores de la noche, planta alta and Menores de 12. Preserved the $80/$40 admissions and $50 audioguide.
- **Clínica Familiar.** Door promised Saturday until 20 h, old notice said 13 h, current desk sign said 14 h. I used the desk's 8–20 weekdays and 9–14 Saturday. The only marked consulting room and Dra. Herrera's plaque are 2, the screen was sending people to 1. Verified the new 2, both schedules and $500 consultation in `town/east.ts` and `rooms/clinic.ts`, matching s31 for the fee. The dengue poster now asks people to cover containers, instead of “Tape el agua”.
- **Estética Tijeras.** The reserved card said 11:30, which belonged to Doña Mari. The example appointment is at three in the afternoon (s77:75,96,548). The book also ran into a second morning on the same page. Checked the new 15:00 reservation on the card and the left page, and Paola at 16:00 on both the note and the right page in `rooms/{salon,beauty}.ts`.
- **English below Spanish.** The museum said free in English only. The power bank warning had “only” in English alone. Rechecked the rendered Paquetería gratis / Free bag check and solo en cabina / carry-on only in `rooms/museum.ts` and `rooms/airport.ts`.
- **Station lockers.** The old label put “$30 el día” on the English line alone. Inspected the new two-line drawing in `rooms/station.ts`. Casilleros and Lockers each give the $30 daily rate.
- **Clocks.** Simultaneous wall faces showed 10:09, 4:12, 3:10 and a physically impossible pair of angles at the station (hour near one, minute near 51). Camera feeds also differed. I chose 15:42, late enough for the sun and before the 16 h office close. `rooms/{office,tienda,police,townhall,station}.ts`, `town/signs.ts`. Checked the displays and angles (111°/252° clockwise) and the phone view from (−0.8, 1.76, −5.95). Only two fixed hands in the station changed angle. The old light still loaded, but the station needs a fresh bake. No added faces.
- **Dates.** Calendars disagreed between 14 and 18 June and 24 December. s67a:7 explicitly sets November. I used Tuesday 24 November 2026 and the preceding workday for cancelled stamps. Updated `rooms/details.ts` and the nine explicit overrides in `rooms/{billiards,clinic,police,post,rental,salon,threads,tienda,trattoria}.ts`. Week six now clears the sponsor. Rechecked the rendered month, day range, 23 NOV and Saturday 28 on the dance poster (`town/south.ts`, also fixed the fair date wording). January events can be upcoming.
- **Sunset.** A guest going out for the 18:40 sunset at the hotel would miss the posted 17:09 sunset by 91 minutes. Picked approximate Caribbean November hours, 07:00 to 18:10. Verified 18:10 on both sheets (`rooms/hotel.ts`, `rooms/visitor.ts`).
- **Gym monitor.** At 15:42 on Tuesday, Monday and Tuesday morning were in the past. Checked both `rooms/gimnasio.ts` displays against the weekly board. Next are Tuesday cycling at 18 h, then Wednesday boxing at 7 and 19 h.
- **Clipped accents.** With the sample fonts the top 12 pixels of ¡UNA MÁS! and 4 of RECEPCIÓN were outside the texture. Loading the game fonts also exposed the airport welcome, post office name and five farewell messages with clipped tops or tails. Reduced height to allow for each style in `rooms/{letters,office,airport}.ts`. Re-ran the game-font check on the ten affected rooms, zero such overflows.
- **Map edges.** On the police plan, labels for Las Palmas, Terminal, Palacio Municipal and Gimnasio Colibrí fell entirely below the sheet (y = 460–487 on 428). `rooms/prints.ts` fits both dimensions and centres the drawing. `rooms/museum.ts` reserves the actual space left of Pozo del jaguar (started at −13), also leaves the new show title room above. `rooms/post.ts` lifts Nueva Zelanda off the bottom edge. Repeated the bounds test with both sets of fonts, all labels inside.
- **Overlapping shop names.** On the tourist office wall the first line of La Cocina de Lucía obscured the end of Café La Ceiba, and Estética obscured the end of Boutique. This passed the edge test. `rooms/prints.ts` keeps articles and prepositions with their nouns and limits each line to the lot width. Checked the 1221 px wall map and 942 px police plan again. The separate businesses now read distinctly. At 168 px the folded handout is still miniature.
- **Fine print.** Even on close inspection parts of the lease, address form and pharmacy labels were missing. The six-pixel stop in `rooms/letters.ts` let the lease title reach x = 102 on a 97 px sheet and EFG 04 reach 77 on 73. Let the fit loop continue for these tiny textures. Neither the sample fonts nor the game fonts produced a repeat in the sheet check.
- **Clinic magazine.** The cover took the left third of the mural, including only part of its title. At 88 px wide Las plantas que curan ran to x = 96, with four plant names entirely off the page. `rooms/clinic.ts` now uses just the illustration for SALUD. Verified all six names and the title remain on the full mural.
- **La Buchaca.** Street said Friday but poster and results said Thursday, with Tona twice. Matched `town/west.ts` and `rooms/billiards.ts` to the Thursday 20 h poster and Doña Toña in npcs.ts:231. Confirmed both score and final round render the ñ.
- **Faded ads.** The ice poster used La Costeña, an existing Mexican food brand. Checked the lettering in `town/patina.ts` after replacing the name with La Brisa del Puerto.
- **Agreement.** The shelf at El Faro gave Pepitas “tostados al comal” and Garapiñados, Cajeta, Mentas and others “hecho en casa”. `rooms/botanas.ts` uses “al comal” and “receta casera”. Rechecked the actual combinations on the repainted packages.
- **Punctuation.** Rebuilt the office notes “Impresora!!” and “ojo!” with both exclamation marks and the library motto without a comma separating subject from verb (`rooms/{linea,sproutly,biblioteca}.ts`). Checked ¡Impresora!, ¡Ojo! and Quien lee viaja sin maleta on the sheets. Wifi is the dog's name.
- **Sentence starts.** The plaza notice followed a question with lowercase “llame”. Other independent questions and exclamations began with a lowercase letter too. Corrected nine starts in `town/{centre,patina,props,south}.ts` and `rooms/{linea,police,rental}.ts`. Compared the nine changed inventory rows including ¿Vio algo? / Llame al 911, ¡Ya viene!, ¿El muelle? and ¿Dónde? in both font runs.
- **Time notation.** Market and dance notices used 6 pm and 9 pm, the fridge had 8 pm! Rechecked the new 18, 21 and ¡20 h! and the missing stops in day and month abbreviations on the bank, library, ferry and Correos boards. `rooms/{bank,biblioteca,casa,market,police,post}.ts`, `town/{centre,west}.ts`.
- **Tortilla shop.** The street ad omitted La from the calendar sponsor. Rechecked Tortillería La Lupita in `town/patina.ts` alongside the calendar in `rooms/trattoria.ts`.
- **Old chalk.** The visitor centre's weather and pool tournament had the same $180 mole as the restaurant under their lettering. Used a neutral faded “Ayer” in `rooms/house.ts` and checked all three boards again.
- **Repeating milestones.** `desert/things.ts:117` puts the same 47 every 500 m and the same 64/118 distances at many points. The ads cycle too. Marked the route as 47, retained destination names with arrows and removed the repeated 9 km and km 52 claims. Inspected the rendered Spanish sheet, including the small red-topped stone and both arrows.
- **Arcade.** At unit speed `games/arcade.ts` advances 1.15 units/s, the counter showed 10.35 metres per second but only 27 KM/H. `games/arcade-things.ts` now converts the same 9 m units to km/h. The one-second canvas check reads 10 m and 37 km/h (37.26 before rounding). Added ordinal points to the gear labels.
- **Reading chair.** The book repeated the same unpunctuated run of words from random offsets, even mid-sentence after the chapter heading. Page 61 was on the left. Kept the boat story, divided it into four short original passages in larger type and put the shadow on the binding side (`games/reading.ts`). Inspected all four 392 × 586 drawings. The lowest text ends at y = 401, well above the folio. The lesson reader itself is separate.

## Findings left open and decisions

- **Lighting.** Rebuild the two interior light maps together with any other changes to those rooms. The station hands rotated and the three market tags moved. No other fixed positions changed here. I used existing light for checks and did no baking. The phone samples counted 198,920 triangles at the station and 305,716 at the market.
- **Reading animation.** `games/reading.ts:39–46` prepares four drawings. The open book uses the first two, the moving leaf uses the second and third and the fourth is unused. Turning the page returns to the same spread. I kept the animation and the separate lesson reader intact.
- **Limits of the view check.** The bounds test catches upright, unscaled room lettering without a canvas width limit and the ordinary street sign tiles, with 1 px tolerance. A transformed label, a physical frame or another object can hide words even when the test passes. I inspected selected phone and desktop views, including the fuel signs, station, apartment card and market, plus individual drawings. The tourist handout, lease and till details are close-up print. I did not verify every sightline or physical device.
- **Whose prices and names.** I used Licha's current $15 per mango in s32:31. The passersby in `street.ts:1492–1493` remember paying $30/kg on an earlier trip. A street poster seeks a brown female dog called Canela. The Canela in the salon is Paty's cat (s77:696–735). I treated these as different animals. Neither observation justified changing dialogue. I kept the lesson's “magna” for regular fuel and “snorkel” for the local activity.
- **A fixed day.** The station and airport list scheduled departures including morning trips. I treated them as daily boards, with the lesson's example journeys, independent of the wall clocks. There is no single time or negotiated amount that covers every story branch. A December duty roster or a January event can already be posted in November. The gym treadmill and round timer show durations. The building outside the hotel has four rows of upper windows (`town/buildings.ts:79–82`), while s68 names a fifth floor. Adding a storey would change the building and its lighting beyond this lettering pass.

## What checked out

- **Amounts.** The other till lines add up at list price. In pesos, La Cocina de Lucía 440 + 80 + 70 = 590 (s73), Boutique Hilos 950 + 390 = 1,340 (s74), Estética Tijeras 200 + 50 = 250 (s77), La Buchaca 135 + 90 + 60 = 285, El Muelle 320 + 135 + 110 = 565 and Información Turística 30 + 0 + 180 = 210, including the free map. Airport snacks have their own prices. At Correos, 30 + 8 + 45 = 83 on the reader and receipt. The scale shows 2.400 kg for a parcel.
- **Units and places.** The bank buys at $17.20 and sells at $18.10 (s78:1233–1236), the savings board gives 4% and the opening deposit is $500 and the $18 receipt at Ventanilla 2 gives no currency pair or exchange rate. The $500 clinic and roughly $60 pharmacy consultations are separate visits. Both 4.2 °C medicine refrigerators are inside the marked 2–8 °C range. The guestbook's 24 steps match `west/plan.ts:11`. The street blades at (6, −14) read Av. Juárez and Calle Ceiba. The bank is across Ceiba from the salon, as in s77:2–3,96,840. The hotel lift sign is on the right at reception as in s68:497–498.
- **English and directions.** Airport check-in, arrivals, baggage, migration and customs, “Board here”, ATM and “Open passport” guide the player. Flight 223 to Ciudad de México has Sala 4 at 08:10. “Nothing to declare” identifies a lane. The carry-on rule is a safety notice. Neither tells a learner what is in their own bag. Settings use the English helper language in this edition. The sound folder paints no words.
- **Contact and type.** I kept 911 and 089 for official services, invented fleet and flight IDs, postal zones and names of streets without a private address. The decorative scan patterns in `rooms/details.ts:84` encode no destination. No other direct contacts stood out in the rebuilt list. Checked the Spanish inverted signs, ñ/Ñ and all ten accented vowels with `fc-query` for script, tall, hand and next. The digits-only face covers 0–9 as intended.
- **Verification.** Both complete Chromium inventories cover 26 rooms and agree byte for byte (841 grouped rows each, zero reported bounds problems). Earlier checks caught 56 out-of-bounds paint calls with the sample faces, including outline passes, and a later check with game fonts found eight more. `tools/real/heavy.sh npx tsc --noEmit -p . | grep -v audio` printed nothing, with TypeScript exiting 0. `git diff --check b36f432e5` was clean. The patch adds no triangles, assets or shader code and leaves texture resolution intact. For the 49 changed runtime files, concatenating individual esbuild ES2022 minifications and gzipping gives 576,515 → 576,910 bytes, an estimated 395 bytes extra. I did not build a production bundle.

## Inventory of the painted words

From the repository root with the Spanish sample server on port 5211, run `CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/signs-es.mjs`. Set `FALLBACK=1` for the sample without the game's Nunito and EB Garamond. It draws the room picture sheets, records the sign builders and canvas lettering, maps the sample's JavaScript back to TypeScript, and checks for overflows, fuel prices and pump numbers, all four hotel room labels and arcade units. Town pairs are rounded world x and z. A room row points to the picture registration, sometimes a shared drawing helper. Read / as separate runs on a picture and • as different drawings or labels. This is drawing order, so a right-hand price can precede its dish. A vertical bar marks an explicit line break on a board. Some question marks are the information icon. Identical repetitions at the same place and line are collapsed.

| Place | File and line | Lettering |
|---|---|---|
| town -87, -18 | town/buildings.ts:85 | Hotel Mar Azul |
| town -56, -14 | town/buildings.ts:94 | Información Turística |
| town -26, -19 | town/buildings.ts:101 | Museo de la Costa Maya |
| town -31, -19 | town/buildings.ts:102 | Mareas y\|mercaderes / sala permanente |
| town -21, -19 | town/buildings.ts:102 | Colores de\|la noche / nueva exposición · planta alta |
| town 58, -19 | town/buildings.ts:106 | Policía Municipal |
| town -52, -46 | town/buildings.ts:110 | Mercado Municipal |
| town -88, 0 | town/buildings.ts:155 | Farmacia del Puerto |
| town -58, 0 | town/buildings.ts:155 | Café La Ceiba |
| town -41, 0 | town/buildings.ts:155 | La Cocina de Lucía |
| town -24, 0 | town/buildings.ts:155 | Boutique Hilos |
| town -10, 0 | town/buildings.ts:155 | Estética Tijeras |
| town 13, -1 | town/buildings.ts:254 | Banco del Puerto |
| town 30, 0 | town/buildings.ts:272 | Oficina de Correos |
| town 34, 0 | town/buildings.ts:267 | 12:00 / Recolección |
| town 52, -1 | town/buildings.ts:281 | Línea Clara |
| town 85, 0 | town/east.ts:23 | Renta de Autos Colibrí |
| town 82, 0 | town/east.ts:23 | $650 / por día • Abierto / 7 a 21 h |
| town 112, 12 | town/east.ts:31 | Tienda El Faro |
| town 117, 11 | town/east.ts:32 | HIELO |
| town 106, 12 | town/east.ts:32 | GAS LP |
| town 117, 12 | town/east.ts:33 | Café / desde $25 |
| town 115, 12 | town/east.ts:33 | Tortas / calientitas |
| town 109, 12 | town/east.ts:33 | Aceite / 10W-40 $145 |
| town 107, 12 | town/east.ts:33 | Recargas / aquí |
| town 106, 7 | town/east.ts:49 | 1 |
| town 110, 7 | town/east.ts:49 | 2 |
| town 116, 7 | town/east.ts:49 | 3 |
| town 104, 2 | town/east.ts:53 | El Faro / Pesos por litro • 23.89 • 25.99 • 26.79 • Magna • Premium • Diésel |
| town 104, 3 | town/east.ts:53 | Magna • Premium • Diésel • 23.89 • 25.99 • 26.79 |
| town 111, 3 | town/east.ts:54 | Gasolinera El Faro |
| town 119, 10 | town/east.ts:56 | AIRE / agua |
| town 98, 28 | town/east.ts:61 | Clínica Familiar |
| town 96, 28 | town/east.ts:63 | Consultas / lun.–vie. 8–20 h · sáb. 9–14 h |
| town 92, 24 | town/east.ts:64 | Clínica / vacunas · dentista |
| town -86, 45 | town/south.ts:49 | Departamentos Las Palmas |
| town -82, 46 | town/south.ts:69 | Abarrotes Las Palmas |
| town -84, 45 | town/south.ts:70 | HIELO |
| town -80, 46 | town/south.ts:70 | $18 |
| town -81, 46 | town/south.ts:70 | $45 |
| town -80, 45 | town/south.ts:70 | $22 |
| town -81, 45 | town/south.ts:70 | $25 |
| town -80, 46 | town/south.ts:71 | Recargas • Tortillas |
| town -84, 46 | town/south.ts:71 | Pan dulce • Copias |
| town -55, 47 | town/south.ts:83 | 12 |
| town -31, 47 | town/south.ts:83 | 24 |
| town -28, 47 | town/south.ts:97 | Buceo / Clases en el muelle |
| town 21, 49 | town/south.ts:83 | 31 |
| town 20, 49 | town/south.ts:99 | Pasteles / tres leches $35 |
| town 107, 49 | town/south.ts:83 | 53 |
| town 111, 49 | town/south.ts:101 | Bicicletas Don Chucho |
| town 92, 51 | town/south.ts:111 | AVISO • Agua • Feria • Taller • Predial • Censo |
| town 88, 51 | town/south.ts:111 | 1927 / Palacio Municipal |
| town 90, 49 | town/south.ts:112 | Palacio Municipal |
| town 45, 49 | town/south.ts:123 | Terminal de Autobuses |
| town 55, 45 | town/south.ts:132 | Andén 1 / Cancún |
| town 35, 45 | town/south.ts:132 | Andén 2 / Tulum |
| town 48, 48 | town/inside.ts:65 | Bebidas frías |
| town 42, 49 | town/south.ts:142 | Salidas / Tarde 17:15 |
| town 58, 49 | town/south.ts:142 | Tulum / $70 |
| town 32, 49 | town/south.ts:142 | Playa del Carmen / Andén 3 |
| town 35, 49 | town/south.ts:142 | Mérida / Andén 4 |
| town 41, 65 | town/south.ts:146 | Paquetería |
| town -14, 49 | town/south.ts:150 | Gimnasio Colibrí |
| town -9, 56 | town/south.ts:151 | ¡Muévete! / Primera sesión con Mónica gratis |
| town 137, -55 | town/east.ts:70 | Brotecito |
| town -15, 29 | town/buildings.ts:287 | Cantina La Buchaca / Billar · Botanas |
| town -30, -65 | town/beach.ts:73 | El Muelle |
| town -28, -73 | town/beach.ts:115 | HOY / Pulpo a las brasas |
| town -30, -74 | town/beach.ts:116 | El Muelle / Restaurante · Mariscos |
| town -37, -63 | town/beach.ts:171 | Tours a los cenotes |
| town -46, -68 | town/beach.ts:161 | LA OLA / Renta · Escuela de surf |
| town 47, -69 | town/beach.ts:186 | SALVAVIDAS |
| town -16, 69 | town/south.ts:210 | GRAN BAILE / Sonora Colibrí · sáb. 28 · Salón Las Palmas |
| town 81, 50 | town/south.ts:171 | Tacos El Güero |
| town 82, 51 | town/south.ts:175 | Aguas frescas |
| town 79, 49 | town/south.ts:176 | TACOS • Pastor   $18 • Bistec   $20 • Suadero   $20 • Gringa   $45 |
| town 89, 69 | town/south.ts:202 | Tacos El Güero / a la vuelta · de 7 a 12 |
| town 99, 69 | town/south.ts:202 | FERIA DEL PUEBLO / del 20 al 27 de enero · juegos · baile · charros |
| town 109, 69 | town/south.ts:202 | Agua Purificada Cenote / garrafones a domicilio |
| town 135, 46 | town/south.ts:191 | OBRA / Casa habitación · Permiso 0148 · Arq. L. Canul |
| town 160, 46 | town/south.ts:229 | Cancha Municipal / Liga de los sábados · Puerto Colibrí |
| town -36, 87 | town/south.ts:202 | Pinturas del Caribe / color que aguanta el sol |
| town -45, 87 | town/south.ts:202 | Banda La Marea / bodas y fiestas de quince años |
| town -53, 87 | town/south.ts:202 | NO TIRAR BASURA / gracias, vecino |
| town 40, 87 | town/south.ts:202 | Mueblería Itzamná / hamacas · roperos · a pagos |
| town 30, 87 | town/south.ts:202 | Circo Hermanos Luna / ¡Ya viene! · 3 funciones |
| town 21, 87 | town/south.ts:202 | Agua es vida / no la desperdicies |
| town 107, 87 | town/south.ts:202 | Constructora Canul / bardas · losas · acabados |
| town 95, 87 | town/south.ts:202 | Radio Marea 98.5 / la que suena en la costa |
| town 127, -12 | town/east.ts:124 | Llegadas / Arrivals |
| town 127, -4 | town/east.ts:124 | Salidas / Departures |
| town 133, -6 | town/east.ts:126 | CAJERO |
| town 127, 7 | town/east.ts:106 | SITIO COLIBRÍ |
| town 127, 8 | town/east.ts:106 | 24 h |
| town 127, 5 | town/east.ts:109 | TARIFAS • Centro   $100 • Playa   $120 • Terminal   $100 • Las Palmas   $120 • Hotel   $120 |
| town 98, 7 | town/east.ts:118 | Jugos y Marquesitas La Güera |
| town 96, 6 | town/east.ts:118 | Jugos  $35 • Marquesita  $40 • Coco grande  $45 • Raspado  $25 |
| town -75, 32 | town/props.ts:169 | ALTO |
| town 5, 32 | town/props.ts:169 | ALTO |
| town 65, 32 | town/props.ts:169 | ALTO |
| town -5, -14 | town/props.ts:169 | ALTO |
| town 75, -14 | town/props.ts:169 | ALTO |
| town 6, -14 | town/props.ts:170 | Av. Juárez • Calle Ceiba |
| town 6, -49 | town/props.ts:170 | Av. del Puerto • Calle Ceiba |
| town 64, -15 | town/props.ts:170 | Av. Juárez • Calle Itzamná |
| town 64, -49 | town/props.ts:170 | Av. del Puerto • Calle Itzamná |
| town -64, -15 | town/props.ts:170 | Av. Juárez • Calle Flamboyán |
| town -64, -49 | town/props.ts:170 | Av. del Puerto • Calle Flamboyán |
| town -64, 44 | town/props.ts:170 | Calle Hidalgo • Calle Flamboyán |
| town -6, 32 | town/props.ts:170 | Calle Hidalgo • Calle Ceiba |
| town -64, 70 | town/props.ts:170 | Calle Uxmal • Calle Flamboyán |
| town 6, 70 | town/props.ts:170 | Calle Uxmal • Calle Ceiba |
| town 64, 70 | town/props.ts:170 | Calle Uxmal • Calle Itzamná |
| town 76, 32 | town/props.ts:170 | Calle Hidalgo • Calle Itzamná |
| town 14, -40 | town/props.ts:43 | Flores |
| town 26, -41 | town/props.ts:43 | Frutas |
| town 38, -40 | town/props.ts:43 | Verduras |
| town 46, -34 | town/props.ts:43 | Pan dulce |
| town 20, -41 | town/props.ts:43 | Piñatas |
| town 32, -41 | town/props.ts:43 | Barro |
| town 44, -42 | town/props.ts:43 | Sombreros |
| town 12, -38 | town/props.ts:43 | Hamacas |
| town 12, -28 | town/props.ts:43 | Rebozos |
| town 34, -17 | town/props.ts:94 | Elotes · Esquites |
| town 34, -17 | town/props.ts:66 | $30 / Elote |
| town -34, -14 | town/props.ts:94 | Frutas · Cocos |
| town -14, -63 | town/props.ts:94 | Cocos fríos |
| town 23, -25 | town/props.ts:158 | LOTERÍA / ¡Corre y se va! |
| town -10, 44 | town/props.ts:191 | PARADA · Ruta 7 |
| town 32, 43 | town/props.ts:145 | Autobuses del Caribe |
| town 32, 40 | town/props.ts:145 | Autobuses del Caribe |
| town 37, 41 | town/props.ts:146 | CANCÚN • P·41·PC |
| town 25, 41 | town/props.ts:146 | P·41·PC |
| town 58, 43 | town/props.ts:145 | Autobuses del Caribe |
| town 58, 40 | town/props.ts:145 | Autobuses del Caribe |
| town 63, 41 | town/props.ts:146 | TULUM • P·41·PC |
| town 52, 41 | town/props.ts:146 | P·41·PC |
| town -8, 23 | town/props.ts:194 | Refrescos Colibrí / bien fríos · ¡Pídelos aquí! |
| town 16, 54 | town/props.ts:194 | Pasteles Doña Mari / tres leches · por encargo |
| town -75, 58 | town/props.ts:194 | Abarrotes Las Palmas / hielo · recargas · botanas |
| town 96, 55 | town/props.ts:194 | Tacos El Güero / a la vuelta · de 7 a 12 |
| town -23, 53 | town/props.ts:194 | Clases de buceo / En el muelle |
| town 127, -22 | town/props.ts:217 | ¡Bienvenidos a Puerto Colibrí! / Caribe Mexicano |
| town 11, 0 | town/centre.ts:32 | Bienvenido • Inserte su tarjeta |
| town 11, 0 | town/centre.ts:34 | CAJERO 24 h |
| town 15, 0 | town/centre.ts:35 | Lun.–vie. 9–16 h / Sáb. 9–14 h |
| town 5, 8 | town/centre.ts:41 | Alto voltaje / ¡No tocar! |
| town 10, 15 | town/centre.ts:21 | Solo personal |
| town 34, 0 | town/centre.ts:49 | HORARIO • Lunes a viernes / 8:00 a 16:00 • Sábado / 9:00 a 13:00 • Domingo: cerrado |
| town 34, 0 | town/centre.ts:50 | CARTAS |
| town 38, 13 | town/centre.ts:21 | Paquetería |
| town 55, 1 | town/centre.ts:59 | 120 |
| town 62, 15 | town/centre.ts:21 | Servicio |
| town 62, 5 | town/centre.ts:64 | Café Doña Chela / tostado aquí mismo, desde siempre |
| town 41, 9 | town/centre.ts:65 | Orgánica |
| town 41, 10 | town/centre.ts:65 | Inorgánica |
| town 62, -19 | town/centre.ts:70 | AVISOS • Perdida / perrita café, se llama Canela • Simulacro / jueves a las 11 • ¿Vio algo? / Llame al 911 • Playa limpia / sábado, 8:00 |
| town 47, -38 | town/centre.ts:102 | MISAS / domingo 8 · 12 · 19 h |
| town 38, 0 | town/centre.ts:108 | V7K 2R |
| town 21, -1 | town/centre.ts:108 | R3C 8P |
| town 64, -17 | town/centre.ts:108 | M9A 4T |
| town 41, -17 | town/centre.ts:114 | MAREA / nuevas playas • Crucigramas / núm. 88 • Tejer / fácil • Moda / verano • Raíces / jardines • Peques / colorea |
| town 42, -17 | town/centre.ts:114 | Cielo / eclipse • Tejer / fácil • Moda / verano • El Colibrí / diario • Raíces / jardines • Peques / colorea • GOL / ¡Campeones! • Motor / a prueba • Sabores / 15 moles • Selva / aves del sur |
| town 43, -17 | town/centre.ts:114 | Raíces / jardines • Peques / colorea • Motor / a prueba • Sabores / 15 moles • MAREA / nuevas playas • Crucigramas / núm. 88 |
| town 42, -17 | town/centre.ts:115 | Periódicos y Revistas |
| town 25, -42 | town/centre.ts:124 | $20/kg / naranja • $15 c/u / mango |
| town 26, -42 | town/centre.ts:124 | $25/kg / sandía |
| town 27, -42 | town/centre.ts:124 | $40/kg / guayaba |
| town 28, -42 | town/centre.ts:124 | $40/kg / papaya |
| town 37, -41 | town/centre.ts:125 | $40/kg / jitomate • $30/kg / calabaza |
| town 38, -41 | town/centre.ts:125 | $60/kg / aguacate |
| town 39, -41 | town/centre.ts:125 | $40/kg / jalapeño |
| town 40, -41 | town/centre.ts:125 | $40/kg / cebolla |
| town 44, -35 | town/centre.ts:126 | $9 / concha |
| town 46, -35 | town/centre.ts:126 | $8 / oreja |
| town 48, -35 | town/centre.ts:126 | $10 / cuerno |
| town 19, -43 | town/centre.ts:127 | $180 |
| town 21, -43 | town/centre.ts:127 | $250 |
| town 30, -43 | town/centre.ts:128 | $95 |
| town 34, -43 | town/centre.ts:128 | $140 |
| town 42, -43 | town/centre.ts:129 | $220 |
| town 46, -43 | town/centre.ts:129 | $320 |
| town 12, -41 | town/centre.ts:130 | $40 / el ramo |
| town 16, -41 | town/centre.ts:130 | $60 / girasoles |
| town 11, -40 | town/centre.ts:131 | $650 |
| town 11, -30 | town/centre.ts:131 | $380 |
| town -57, 0 | town/west.ts:39 | Hoy / pan dulce y café de olla |
| town -59, 0 | town/west.ts:41 | 57 |
| town -57, -1 | town/west.ts:29 | Café La Ceiba • café de olla • pan de elote • jugos |
| town -56, -1 | town/west.ts:29 | jugos |
| town -65, 9 | town/west.ts:51 | Café La Ceiba / tostado en casa, todos los días |
| town -51, 10 | town/west.ts:24 | Proveedores |
| town -40, 0 | town/west.ts:39 | Menú del día / sopa, guisado y agua fresca |
| town -42, 0 | town/west.ts:41 | 75 |
| town -43, -1 | town/west.ts:29 | La Cocina de Lucía • mole de la casa • pescado fresco • flan |
| town -49, 7 | town/west.ts:24 | Cocina |
| town -23, 0 | town/west.ts:39 | Lino y algodón / hecho en la costa |
| town -25, 0 | town/west.ts:41 | 91 |
| town -9, 0 | town/west.ts:39 | Con cita o sin cita / corte · color · peinado |
| town -11, 0 | town/west.ts:41 | 105 |
| town -87, 0 | town/west.ts:39 | Toma de presión / sin costo |
| town -89, 0 | town/west.ts:41 | 27 |
| town -80, 8 | town/west.ts:91 | Farmacia del Puerto / medicinas · perfumería · fotos |
| town -80, 3 | town/west.ts:24 | Entregas |
| town -80, 4 | town/west.ts:95 | Se renta / Informes aquí |
| town -80, 5 | town/west.ts:95 | Baile / sábado · 21 h • Se busca / Canela · perrita café |
| town -79, 2 | town/west.ts:98 | P4F 7T |
| town -80, -42 | town/west.ts:24 | Personal |
| town -94, -42 | town/west.ts:24 | Lavandería |
| town -29, -18 | town/west.ts:119 | Colores de la noche / planta alta · a la derecha |
| town -23, -19 | town/west.ts:120 | Museo de la Costa Maya / entrada por aquí |
| town -41, -24 | town/west.ts:24 | Entregas |
| town -39, -43 | town/west.ts:24 | Solo personal |
| town -58, -13 | town/west.ts:29 | Bicicletas • por hora • o por día • casco incluido |
| town -53, -13 | town/west.ts:129 | Usted está aquí |
| town -44, -46 | town/west.ts:141 | Mango / la pieza |
| town -45, -46 | town/west.ts:141 | Piña / la pieza |
| town -59, -46 | town/west.ts:141 | Papaya / el kilo |
| town -60, -46 | town/west.ts:141 | Limón / el kilo |
| town -62, -38 | town/west.ts:145 | Fruta de la región / fresca todas las mañanas |
| town -42, -33 | town/west.ts:24 | Descarga |
| town -11, 29 | town/west.ts:152 | Torneo / jueves · 20 h |
| town -35, 0 | town/west.ts:160 | T6M 1K |
| town -47, -1 | town/west.ts:160 | R2C 9P |
| town -65, 10 | town/west.ts:160 | V4A 7H |
| town -15, 83 | town/edge.ts:30 | Materiales Chan / block · cemento · varilla · arena |
| town -44, 88 | town/edge.ts:35 | Maderas del Mayab / cedro · pino · triplay |
| town 31, 89 | town/edge.ts:35 | Bodega Itzamná / muebles · entregas a domicilio |
| town 59, 86 | town/edge.ts:41 | Taller Mecánico El Tuercas / frenos · suspensión · afinación |
| town 49, 88 | town/edge.ts:43 | SE COMPRAN / autos chocados |
| town 76, 85 | town/edge.ts:57 | Vivero Flor de Mayo |
| town 126, 97 | town/edge.ts:67 | DEPORTE SÍ / Colonia Las Palmas · cuidemos la cancha |
| airport forecourt | town/town.ts:18 | Aeropuerto de Puerto Colibrí |
| airport forecourt | town/town.ts:19 | SITIO / DE TAXIS |
| wall posters | town/patina.ts:23 | Hielo y Nieves / La Brisa del Puerto • Ferretería Cruz / clavos · pintura · cal • CINE COLIBRÍ / permanencia voluntaria • Tortillería La Lupita / maíz del día • Se renta / Informes aquí • Refrescos Sol / ¡Qué sabor! |
| street covers and paint | town/streets.ts:62 | AGUA / DRENAJE / LUZ / TELÉFONOS / GAS / PLUVIAL / PTO. COLIBRÍ / ALTO |
| shop windows | town/decals.ts:32 | 50+ |
| shop windows | town/decals.ts:48 | Sol sin quemarse • protector solar · $295 • Cuide su presión • medición sin costo • 2 × 1 • vitaminas, todo el mes • Genéricos −30 % |
| shop windows | town/decals.ts:49 | Todo para bebé • pañales · fórmula • Vacunas • de lunes a sábado • Entrega a domicilio |
| shop windows | town/decals.ts:46 | Cortes • Color • Peinados • Pase sin cita |
| shop windows | town/decals.ts:53 | Vacúnese • sin cita, sin costo • Su corazón • chequeo gratis en enero |
| shop windows | town/decals.ts:54 | PESAS • BOX • BAILE • Inscríbete hoy |
| shop windows | town/decals.ts:47 | Recetas · Genéricos • Perfumería • fotos al momento |
| shop windows | town/decals.ts:43 | Hoy hay • pan recién horneado • Café de olla • pan dulce · desayunos • Abierto |
| shop windows | town/decals.ts:51 | Autos por día • o por semana • Kilómetros libres |
| shop windows | town/decals.ts:44 | Cocina casera • comidas todos los días • Pase usted • hay lugar adentro |
| shop windows | town/decals.ts:27 | HIELO |
| shop windows | town/decals.ts:45 | Rebajas • Ropa · Telas · Arreglos |
| shop windows | town/decals.ts:55 | Boletos • Sala de espera |
| shop windows | town/decals.ts:40 | Jale |
| murals | town/murals.ts:70 | Puerto Colibrí |
| murals | town/murals.ts:86 | La selva nos cuida |
| delivery bikes | life/wheel-names.ts:17 | El Girasol • PAN DULCE · CONCHAS · CUERNOS |
| delivery bikes | life/wheel-names.ts:18 | Pan calientito |
| delivery bikes | life/wheel-names.ts:19 | Tortas • La Güera |
| delivery bikes | life/wheel-names.ts:20 | Doña Lolita |
| delivery bikes | life/wheel-names.ts:21 | PUERTO COLIBRÍ • K4M 7T |
| sunny-cup | rooms/cafe.ts:59 | CAFÉ LA CEIBA / BEBIDAS / chico · mediano · grande / $35 · 40 · 45 / Americano / $35 · 40 · 45 / Café de olla / $45 · 50 · 55 / Capuchino / $45 · 50 · 55 / Latte / $50 · 55 · 60 / Moka / $40 · 45 · 50 / Chocolate / $35 · 40 · 45 / Horchata · Agua de jamaica / $35 · +$15 / Expreso · Shot extra / $30 / Té (negro, verde, manzanilla, hierbabuena) / +$10 / Leche de avena, almendra o soya / +$10 / Bebidas frías • PAN DULCE Y ALGO MÁS / $25 / Concha / $30 / Cuernito / $25 / Dona / $25 / Mantecada / $20 / Galleta / $65 / Torta de jamón |
| sunny-cup | rooms/cafe.ts:60 | Wi-Fi: CafeLaCeiba · contraseña: ceiba2026 |
| sunny-cup | rooms/cafe.ts:69 | Bien fríos |
| sunny-cup | rooms/details.ts:67 | Leche: 6 / lunes • Factura • Turnos / Ju Vi Sá |
| sunny-cup | rooms/details.ts:74 | Pedidos |
| sunny-cup | rooms/cafe.ts:72 | Baños |
| sunny-cup | rooms/cafe.ts:77 | La Ceiba |
| sunny-cup | rooms/cafe.ts:78 | Aguas frescas |
| sunny-cup | rooms/details.ts:80 | Mesa 4 / 2 × Café de olla / $80 / 1 × Concha / $25 / 1 × Cuernito / $30 / COBRAR |
| sunny-cup | rooms/mostrador.ts:198 | $ 135.00 • TARJETA |
| sunny-cup | rooms/mostrador.ts:207 | Café La Ceiba / Mesa 4 / $ 135.00 |
| sunny-cup | rooms/details.ts:84 | Menú / Escanéame |
| sunny-cup | rooms/details.ts:72 | ¡Gracias! • Recién / horneado • Mesa para / todos |
| sunny-cup | rooms/cafe.ts:86 | CHIAPAS / café de altura / 60 kg • OAXACA / café pluma |
| sunny-cup | rooms/karaoke.ts:58 | Karaoke / Karaoke / Karaoke / Karaoke |
| sunny-cup | rooms/karaoke.ts:68 | Cancionero |
| sunny-cup | rooms/details.ts:130 | Hoy / Café de olla / Cuernito $30 / Concha recién hecha / Agua de jamaica / ¡Pasa y siéntate! |
| sunny-cup | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| sunny-cup | rooms/details.ts:41 | EXTINTOR |
| sunny-cup | rooms/details.ts:43 | SALIDA |
| trattoria | rooms/trattoria.ts:52 | La Cocina de Lucía • ¡Buen provecho! |
| trattoria | rooms/trattoria.ts:53 | COCINA YUCATECA / $110 / Sopa de lima / $120 / Panuchos o salbutes / $130 / Guacamole con totopos / $160 / Papadzules / $190 / Pollo pibil / $210 / Poc chuc / $220 / Cochinita pibil · la de la casa / $290 / Tikin xic, pescado del día / $320 / Arrachera |
| trattoria | rooms/trattoria.ts:141 | Horchata • Jamaica • Chaya |
| trattoria | rooms/trattoria.ts:166 | Reservaciones / 13:30  Familia Canul · 5 / 14:00  Sr. Peón · 2 / 14:15  Itzel · 4 / 15:00  Sra. Pech · 2 / 15:30  Dzul · 3 • Reservaciones / 19:00  Ana y Luis · 2 / 19:30  Familia Chan · 6 / 20:00  Sr. May · 2 / 20:30  Cumpleaños · 8 |
| trattoria | rooms/house.ts:55 | Ayer / Hoy / Sopa de lima $110 / Papadzules $160 / Tikin xic $290 / Agua de chaya $40 |
| trattoria | rooms/house.ts:46 | Mesa 1 / 2 cochinita / 1 sopa de lima / 3 panuchos • Mesa 6 / 1 poc chuc / 2 papadzules / 1 tikin xic • Mesa 2 / 4 salbutes / 2 pollo pibil / 2 cochinita • Mesa 7 / 1 sopa de lima / 3 panuchos / 1 poc chuc • Mesa 3 / 2 papadzules / 1 tikin xic / 4 salbutes • Mesa 8 / 2 pollo pibil / 2 cochinita / 1 sopa de lima • Mesa 4 / 3 panuchos / 1 poc chuc / 2 papadzules • Mesa 9 / 1 tikin xic / 4 salbutes / 2 pollo pibil |
| trattoria | rooms/details.ts:67 | Leña: jueves • Horario • Pedido: / 10 kg masa |
| trattoria | rooms/details.ts:70 | NOVIEMBRE 2026 / Tortillería La Lupita / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| trattoria | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| trattoria | rooms/details.ts:41 | EXTINTOR |
| trattoria | rooms/trattoria.ts:101 | Baños |
| trattoria | rooms/trattoria.ts:102 | POSTRES Y BEBIDAS / $70 / Flan / $80 / Caballeros pobres / $70 / Dulce de papaya / $70 / Helado de coco / $40 / Aguas frescas: horchata, jamaica, chaya / $50 / Limonada natural o mineral |
| trattoria | rooms/details.ts:80 | Mesa 4 / 2 × Cochinita / $440 / 2 × Horchata / $80 / 1 × Flan / $70 / COBRAR |
| trattoria | rooms/details.ts:84 | Menú / Escanéame |
| trattoria | rooms/details.ts:74 | Compras |
| market | rooms/market.ts:43 | MERCADO MUNICIPAL • desde 1948 |
| market | rooms/market.ts:94 | Frutas y Verduras / Doña Licha |
| market | rooms/market.ts:92 | Aguacate / $60/kg • Jitomate / $40/kg • Limón / $40/kg • Cebolla / $40/kg • Papa / $40/kg • Mango / $15 c/u • Habanero / $80/kg • Jalapeño / $40/kg • Chile rojo / $60/kg • Tomatillo / $30/kg • Cilantro / $10/manojo • Perejil / $10/manojo • Plátano / $20/kg • Naranja / $20/kg • Pitaya / $30 c/u • Guayaba / $40/kg • Sandía / $25/kg • Calabacita / $30/kg • Papaya / $40/kg • Piña / $40 c/u |
| market | rooms/market.ts:108 | 0 / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / kg |
| market | rooms/market.ts:86 | Frutas y Verduras / Doña Licha • Chiles y Especias • Jugos y Licuados • Flores • Tortillas a mano • Artesanías • Piñatas |
| market | rooms/market.ts:122 | Guajillo • Ancho • De árbol • Pasilla • Chile seco |
| market | rooms/market.ts:123 | Achiote • Cúrcuma • Comino • Cacao • Canela • Pimienta • Orégano |
| market | rooms/market.ts:135 | Naranja • Sandía • Verde • Piña • Betabel |
| market | rooms/market.ts:138 | Jugos / Naranja / $35 / Verde / $40 / Licuado de plátano / $45 / Licuado de mamey / $50 / Agua del día / $25 |
| market | rooms/market.ts:156 | Frijol / $38/kg • Arroz / $32/kg • Maíz / $22/kg • Lenteja / $45/kg |
| market | rooms/market.ts:173 | Comida Corrida / Sopa de lima, guisado, frijoles y agua / $95 / Cochinita / $85 / Relleno negro / $90 |
| market | rooms/market.ts:187 | Huevo / $55/kg • Miel melipona / $180 |
| market | rooms/puestos.ts:10 | Cocadas / $15 • Alegrías / $20 • Tamarindo / $10 • Fruta cristalizada / $25 • Merengues / $12 • Palanqueta / $18 |
| market | rooms/puestos.ts:29 | Dulces Típicos |
| market | rooms/puestos.ts:38 | ELOTES Y ESQUITES / Elote $30   Vaso $35 |
| market | rooms/details.ts:118 | CUIDADO / PISO MOJADO |
| market | rooms/details.ts:84 | Pago QR / Escanéame |
| market | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| market | rooms/details.ts:41 | EXTINTOR |
| market | rooms/details.ts:43 | SALIDA |
| market | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| market | rooms/details.ts:67 | Junta de locatarios / jueves 18 h • Horario • Fumigación / lunes • Recibo |
| market | rooms/details.ts:112 | Orgánico • Reciclable • Otros |
| pool-hall | rooms/details.ts:80 | Barra / 3 × Cerveza / $135 / 1 × Mezcal / $90 / 2 × Botana / $60 / COBRAR |
| pool-hall | rooms/details.ts:72 | Para la rocola • No sentarse / en la mesa |
| pool-hall | rooms/billiards.ts:73 | Ayer / Torneo del jueves / Beto 5 · Ramiro 3 / Toña 5 · Chucho 4 / Final: Beto y Toña / Premio: $1,500 |
| pool-hall | rooms/details.ts:70 | NOVIEMBRE 2026 / Cervecería del Puerto / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| pool-hall | rooms/details.ts:67 | Se busca / pareja para / dominó • Inventario • Tacos perdidos: / preguntar |
| pool-hall | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| pool-hall | rooms/details.ts:41 | EXTINTOR |
| pool-hall | rooms/billiards.ts:219 | LA BUCHACA |
| pool-hall | rooms/billiards.ts:222 | Se canta bola y buchaca • 3 / 6 / 8 / GRAN TORNEO / BILLAR / todos los jueves · 8 de la noche • DE LA CASA / MEZCAL / derecho y con naranja • SÁBADO DE BAILE / DANZÓN / con la Orquesta del Muelle |
| pool-hall | rooms/billiards.ts:231 | 20 / 1 / 18 / 4 / 13 / 6 / 10 / 15 / 2 / 17 / 3 / 19 / 7 / 16 / 8 / 11 / 14 / 9 / 12 / 5 |
| pool-hall | rooms/billiards.ts:233 | BILLAR |
| pool-hall | rooms/billiards.ts:239 | 3 / 6 / 8 / GRAN TORNEO / BILLAR / todos los jueves · 8 de la noche • SÁBADO DE BAILE / DANZÓN / con la Orquesta del Muelle |
| pool-hall | rooms/billiards.ts:261 | Carretera / del Desierto • 8 • Billar |
| sproutly | rooms/sproutly.ts:62 | Brotecito |
| sproutly | rooms/sproutly.ts:66 | Brotecito / Lunes a viernes · 1,204 plantas felices / Lola, la monstera / ¡Riégame! / Humedad de la semana / L / M / M / J / V / S / D / 312 / Regadas / 47 / Con sed / 208 / Con sol / 19 / Nuevas |
| sproutly | rooms/sproutly.ts:71 | Ideas / riego por / voz / cactus / con / nombre / app en / maya / modo / vacaciones / foto = / planta / ¿? / música p/ / helechos / sensor de / sol / plan / familiar / stickers / Por hacer / presentación / fiesta de / lanzamiento / errores: / 12 / correos / ¡Ojo! / boletín / fotos / precios / traducir / ayuda / En proceso / ¡Riégame! / 2.0 / pagos / mapa de / sol / +2 / pruebas / video / contratos / ¡Listo! / logo / página / web / primer / cliente / Wifi / vacunado / mil / descargas / resbaladilla / sensor v1 / oficina / nueva / ¡Ojo! |
| sproutly | rooms/sproutly.ts:74 | sensor / app / ¡Riégame! / Viernes, 12:00 / ¡Todos a jalar parejo! |
| sproutly | rooms/details.ts:72 | Uno a la vez. / Con calcetines no. |
| sproutly | rooms/sproutly.ts:99 | Café de olla · Aguas frescas · Buena vibra |
| sproutly | rooms/sproutly.ts:143 | Ideas / riego por / voz / cactus / con / nombre / app en / maya / modo / vacaciones / foto = / planta / ¿? / música p/ / helechos / sensor de / sol / plan / familiar / stickers / Por hacer / presentación / fiesta de / lanzamiento / errores: / 12 / correos / ¡Ojo! / boletín / fotos / precios / traducir / ayuda / En proceso / ¡Riégame! / 2.0 / pagos / mapa de / sol / +2 / pruebas / video / contratos / ¡Listo! / logo / página / web / primer / cliente / Wifi / vacunado / mil / descargas / resbaladilla / sensor v1 / oficina / nueva / ¡Ojo! • Brotecito / Lunes a viernes · 1,204 plantas felices / Lola, la monstera / ¡Riégame! / Humedad de la semana / L / M / M / J / V / S / D / 312 / Regadas / 47 / Con sed / 208 / Con sol / 19 / Nuevas |
| sproutly | rooms/sproutly.ts:207 | Brotecito / 24 sensores para macetas |
| sproutly | rooms/sproutly.ts:175 | HIELO / Bodega Nº 4 |
| sproutly | rooms/details.ts:43 | SALIDA |
| sproutly | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| sproutly | rooms/details.ts:41 | EXTINTOR |
| airport | rooms/airport.ts:105 | Espere aquí · Wait here |
| airport | rooms/airport.ts:63 | ¡Bienvenidos! / Welcome to Puerto Colibrí |
| airport | rooms/airport.ts:128 | 1 • 2 |
| airport | rooms/travel.ts:84 | Migración · Mexicanos \| Extranjeros / Immigration · Mexicans \| Foreigners • Puerto Colibrí / Aeropuerto Internacional • ? / Servicio de equipaje / Baggage services • ADUANA · CUSTOMS / Nada que declarar / Nothing to declare / Autodeclaración / Self-declaration • Documentación / Check-in • Cafetería / Café • Filtro de seguridad / Security • 4 / Sala 4 · Vuelo 223 a Ciudad de México / Gate 4 · Flight 223 to Mexico City • Salidas / Departures / Hora / Destino / Vuelo / Sala / Estado / 08:10 / Ciudad de México / 223 / 4 / A tiempo / 09:25 / Mérida / 118 / 2 / A tiempo / 10:40 / Monterrey / 371 / 7 / Retrasado / 12:15 / Guadalajara / 264 / 4 / A tiempo / 13:50 / Oaxaca / 142 / 2 / A tiempo • Llegadas / Arrivals / Hora / Procedencia / Vuelo / Banda / Estado / 07:20 / Mérida / PC 117 / 1 / En tierra / 07:45 / Houston / PC 482 / 1 / Equipaje / 09:05 / Monterrey / PC 370 / 1 / Retrasado / 11:30 / Guadalajara / PC 263 / 1 / A tiempo / 13:05 / Oaxaca / PC 141 / 1 / A tiempo |
| airport | rooms/airport.ts:160 | Reclamo de equipaje · Vuelo PC 482 / Baggage claim · Flight PC 482 |
| airport | rooms/mostrador.ts:122 | PC  394-14 |
| airport | rooms/airport.ts:472 | PUERTO COLIBRÍ / PC 482 / Equipaje demorado / Vuelo / Origen / Fecha / Descripción / Equipaje / Firma / Copia |
| airport | rooms/airport.ts:477 | REPORTES |
| airport | rooms/airport.ts:499 | EQUIPAJE    /    01 / PC / 482 / 0  742   665318 |
| airport | rooms/airport.ts:507 | TALÓN DE EQUIPAJE / PC / 482 / 0  742   665318 |
| airport | rooms/mostrador.ts:93 | PUERTO COLIBRÍ / PC 482 / Reporte de equipaje / Nombre / Dirección / Vuelo / Folio / Maleta / Firma / Copia |
| airport | rooms/airport.ts:212 | PC 204 • PC 236 • PC 271 • PC 297 |
| airport | rooms/airport.ts:238 | Transporte terrestre · Tours / Ground transportation · Tours |
| airport | rooms/airport.ts:240 | Cenote • Ruinas • Arrecife • Isla • Selva |
| airport | rooms/airport.ts:241 | Puerto Colibrí / Av. Juárez / Zócalo / Playa / Mercado / Museo / Aeropuerto / Terminal |
| airport | rooms/airport.ts:248 | 1 • 2 • 3 |
| airport | rooms/airport.ts:251 | 0.0 kg |
| airport | rooms/airport.ts:253 | Vuelo 223 / Ciudad de México / 08:10 · Sala 4 • Equipaje / 25 kg / por maleta · per bag • Baterías externas / ? / solo en cabina / Power banks: carry-on only |
| airport | rooms/airport.ts:260 | Café / $45 / Americano / $60 / Capuchino / $55 / Chocolate • Pan / $25 / Concha / $30 / Cuernito / $90 / Torta |
| airport | rooms/airport.ts:291 | Mujeres • Hombres |
| airport | rooms/airport.ts:292 | Sanitarios / Restrooms |
| airport | rooms/airport.ts:320 | Zonas 1–2 • Zonas 3–4 |
| airport | rooms/airport.ts:364 | Recuerdos / Souvenirs |
| airport | rooms/airport.ts:374 | Llegadas / Arrivals / Salidas / Departures • Salida / Exit |
| airport | rooms/airport.ts:387 | ¡BIENVENIDOS A PUERTO COLIBRÍ! / CARIBE MEXICANO / WELCOME |
| airport | rooms/details.ts:43 | SALIDA |
| airport | rooms/details.ts:112 | Orgánico • Reciclable • Otros |
| airport | rooms/airport.ts:348 | En la bandeja / laptop · tableta / llaves · monedas / cinturón / líquidos: 100 ml |
| airport | rooms/halls.ts:33 | Mapa / gratis • Playas • Taxi / seguro • Ruinas |
| airport | rooms/airport.ts:72 | Caribe Mexicano / PLAYAS · CENOTES · RUINAS • Puerto Colibrí / Av. Juárez / Zócalo / Playa / Mercado / Museo / Aeropuerto / Terminal |
| station | rooms/station.ts:131 | Puerto Colibrí / 2169 / Playa del Carmen / 1 h 30 min • Puerto Colibrí / 2476 / Cancún / 2 h 30 min • Puerto Colibrí / 2783 / Mérida / 5 h • Puerto Colibrí / 3090 / Tulum / 30 min |
| station | rooms/station.ts:227 | TAQUILLA |
| station | rooms/station.ts:234 | Boletos • Toque para empezar / Tulum / Playa / Cancún / Mérida |
| station | rooms/station.ts:237 | SALIDAS / Departures / 10:15 / TULUM / 2 / A / TIEMPO / 10:40 / PLAYA / DEL / CARMEN / 3 / A / TIEMPO / 11:05 / CANCÚN / 1 / A / TIEMPO / 11:30 / MÉRIDA / 4 / A / TIEMPO / 17:15 / Todos los destinos · mismos andenes / Andén |
| station | rooms/station.ts:239 | Paquetería y envíos |
| station | rooms/station.ts:242 | Bien fríos |
| station | rooms/station.ts:260 | Tulum / 30 min / Playa del Carmen / 1 h 30 min / Cancún / 2 h 30 min / Mérida / 5 h / Puerto Colibrí / Usted está aquí / Nuestras rutas |
| station | rooms/station.ts:262 | Bolero / ASEO DE CALZADO / Zapatos  $40 / Botas  $60 / Tenis  $50 |
| station | rooms/station.ts:264 | Cajero automático / ATM • Inserte su tarjeta |
| station | rooms/station.ts:287 | Revistas · Dulces |
| station | rooms/station.ts:288 | Mar y Selva • Cocina • Sureste • Casa • Pelota • Viajes |
| station | rooms/station.ts:295 | Monedas / $5 · $10 |
| station | rooms/station.ts:298 | Teléfono público |
| station | rooms/station.ts:307 | Antojos La Parada |
| station | rooms/station.ts:309 | Hoy / Café de olla $30 / Torta de jamón $65 / Tamal $35 / Agua fresca $30 / Pan dulce $20 |
| station | rooms/station.ts:331 | 7 / CENTRO · PLAYA |
| station | rooms/station.ts:334 | PC·07·QR |
| station | rooms/station.ts:336 | Ruta 7 / Puerto Colibrí |
| station | rooms/travel.ts:84 | 7 / RUTA 7 · CENTRO · PLAYA • Suba aquí · Board here |
| station | rooms/station.ts:95 | ANDÉN / 5 • Ruta 7 · Horario / Cada 15 min / Último: 22:00 / $12 por viaje / Solo efectivo |
| station | rooms/station.ts:99 | Pago con / tarjeta • Viaje / redondo • Tulum / $70 |
| station | rooms/station.ts:102 | 1 • 2 • 3 • 4 • 5 • 6 • 7 • 8 • 9 • 10 • 11 • 12 • 13 • 14 • 15 • 16 • 17 • 18 • 20 • 22 • 23 • 24 • Casilleros · $30 al día / Lockers · $30 per day |
| station | rooms/station.ts:105 | PISO / MOJADO |
| station | rooms/details.ts:43 | SALIDA |
| station | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| station | rooms/details.ts:41 | EXTINTOR |
| station | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| station | rooms/details.ts:112 | Orgánico • Reciclable • Otros |
| station | rooms/halls.ts:33 | Ruta 7 • Playas • Cenotes • Horarios |
| station | rooms/station.ts:60 | TULUM • MÉRIDA |
| museum | rooms/museum.ts:196 | Cuenco y navajas de obsidiana / Barro pintado · siglo VIII / Con ellas se cortaba todo: pan, piel y papel. |
| museum | rooms/museum.ts:123 | Estela 1 / Señor de la costa · 731 • Estela 4 / La danza de la lluvia · 762 • Vaso pintado / Barro · siglo VIII • Cuenco y plato / Barro · siglo VI • Máscara / Jadeíta y concha • Incensario y dama / Barro con azul maya |
| museum | rooms/museum.ts:135 | Museo de la Costa Maya / Sala permanente · Arte · Historia · Arqueología |
| museum | rooms/museum.ts:166 | Chac mool / PIEDRA CALIZA · SIGLO X / Lleva un plato para / las ofrendas: flores, / cacao, agua de lluvia. / Lo encontraron en 1962 / bajo la plaza vieja. • Sala 1 • Los viajeros / PINTURA MURAL · SIGLO XII / Comerciantes en canoa / con sal, miel y jade. / El azul es añil / mezclado con arcilla. |
| museum | rooms/museum.ts:172 | Estela 9 / La gran señora · 849 / Mide tres metros y / pesa seis toneladas. / Cuenta un viaje por / mar y el nacimiento / de su hijo. |
| museum | rooms/museum.ts:173 | Puerto antiguo / 300 a. C. / Ciudad junto al mar / 731 / La ceiba / 562 / Pozo del jaguar / 890 / Islote de la sal / 1100 |
| museum | rooms/halls.ts:19 | FRÁGIL • ESTE LADO ARRIBA |
| museum | rooms/halls.ts:29 | Gracias por / su donativo |
| museum | rooms/halls.ts:33 | Museo / de la Costa • Colores / de la noche • Ruta / de las estelas • Taller / para niños • Cine / del museo |
| museum | rooms/museum.ts:208 | Chac mool / Por favor, no tocar / Please don't touch |
| museum | rooms/museum.ts:218 | La ciudad junto al mar |
| museum | rooms/museum.ts:229 | Una ola, por favor |
| museum | rooms/museum.ts:232 | Sala de cine |
| museum | rooms/museum.ts:236 | Colores de la noche • Nueva exposición / Planta alta ↑ |
| museum | rooms/travel.ts:84 | Colores de la noche ↑ / Nueva exposición · planta alta • Tienda |
| museum | rooms/museum.ts:250 | Colores |
| museum | rooms/museum.ts:257 | Taquilla / Audioguías |
| museum | rooms/museum.ts:260 | General / $80 / Estudiantes · 60+ / $40 / Menores de 12 / gratis / Audioguía / $50 |
| museum | rooms/museum.ts:262 | Boletos de cine |
| museum | rooms/museum.ts:267 | Hombres • Mujeres • Sanitarios / Restrooms |
| museum | rooms/museum.ts:270 | Paquetería gratis / Free bag check |
| museum | rooms/museum.ts:273 | ♿ Elevador · PB ↑ 1 |
| museum | rooms/museum.ts:287 | Cafetería / Café • Café / $45 / Americano / $60 / Capuchino / $55 / Chocolate / $25 / Concha / $70 / Pastel |
| museum | rooms/details.ts:43 | SALIDA |
| museum | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| museum | rooms/details.ts:41 | EXTINTOR |
| museum | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| museum | rooms/details.ts:112 | Orgánico • Reciclable • Otros |
| the-pier | rooms/pier.ts:36 | MARISCOS / PESCADO A LA TALLA / CEVICHE / COCTELES |
| the-pier | rooms/pier.ts:123 | Cocina |
| the-pier | rooms/pier.ts:137 | Huachinango • Robalo • Mero • Langosta • Camarón • Ostión |
| the-pier | rooms/details.ts:80 | Mesa 2 / 2 × Ceviche / $320 / 3 × Taco / $135 / 2 × Cerveza / $110 / COBRAR |
| the-pier | rooms/details.ts:74 | Pedido al barco |
| the-pier | rooms/pier.ts:145 | El Muelle |
| the-pier | rooms/details.ts:84 | Menú / Escanéame |
| the-pier | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| the-pier | rooms/details.ts:41 | EXTINTOR |
| the-pier | rooms/pier.ts:55 | PESCA / DEL DÍA / Pescado a la talla / Ceviche de pescado / Camarones al mojo / Tacos de pescado |
| hotel | rooms/office.ts:35 | HOTEL MAR AZUL • RECEPCIÓN |
| hotel | rooms/stay.ts:99 | 410 • 411 • 412 • 413 • 414 • 516 • 517 • 518 • 519 • 520 • 204 • 205 • 206 • 207 • 208 • 302 • 303 • 304 • 305 • 306 • 101 • 102 • 103 • 104 • 105 • 106 • 107 • 108 • 109 • 110 |
| hotel | rooms/hotel.ts:124 | Hoja de registro • Hotel Mar Azul |
| hotel | rooms/hotel.ts:131 | PB • 3 |
| hotel | rooms/office.ts:38 | Elevadores • Agua fresca de bienvenida • Alberca • Terraza |
| hotel | rooms/hotel.ts:153 | Cenotes • Ruinas • Arrecife • Snorkel • Bicicletas • Pesca |
| hotel | rooms/hotel.ts:61 | Hoy / 8:00 / yoga en la playa / 10:30 / cenote y bicicletas / 15:00 / cocina con Lupita / 18:10 / puesta de sol / 20:00 / cena y música |
| hotel | rooms/details.ts:43 | SALIDA |
| hotel | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| hotel | rooms/details.ts:41 | EXTINTOR |
| hotel | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| office | rooms/office.ts:35 | Línea Clara |
| office | rooms/linea.ts:65 | Metas del trimestre / Web / Ventas / Clientes / Equipo / Lunes: / junta / ¡Impresora! / Fotos / nuevas / Llamar / a Sara / Presupuesto / Viernes: / demo |
| office | rooms/linea.ts:70 | Puerto Colibrí / Faro / El Muelle / Playa Norte / Playa Coral / Cenote / Ruinas / Bahía del Colibrí |
| office | rooms/office.ts:38 | Elena • Sala de juntas • Impresora • Cocina |
| office | rooms/linea.ts:78 | Plan de primavera / Marzo / Abril / Mayo |
| office | rooms/linea.ts:80 | Currículum |
| office | rooms/mostrador.ts:93 | Puerto Colibrí / PLANO DEL CENTRO    /    03 / ¿El muelle? / Línea Clara / Prueba  /  2 |
| office | rooms/linea.ts:304 | Línea Clara |
| office | rooms/linea.ts:85 | Sara |
| office | rooms/linea.ts:87 | Evaluación |
| office | rooms/linea.ts:156 | Puerto Colibrí / Faro / El Muelle / Playa Norte / Playa Coral / Cenote / Ruinas / Bahía del Colibrí |
| office | rooms/linea.ts:161 | Línea Clara |
| office | rooms/linea.ts:189 | Puerto Colibrí / Faro / El Muelle / Playa Norte / Playa Coral / Cenote / Ruinas / Bahía del Colibrí / La costa · plan de senderos / Línea Clara  ·  1 : 10 000 |
| office | rooms/linea.ts:95 | Puerto Colibrí / Faro / El Muelle / Playa Norte / Playa Coral / Cenote / Ruinas / Bahía del Colibrí / La costa · plan de senderos / Línea Clara  ·  1 : 10 000 |
| office | rooms/linea.ts:97 | Visitas |
| office | rooms/linea.ts:208 | Puerto Colibrí / Faro / El Muelle / Playa Norte / Playa Coral / Cenote / Ruinas / Bahía del Colibrí / La costa · plan de senderos / Línea Clara  ·  1 : 10 000 |
| office | rooms/linea.ts:212 | Puerto Colibrí / Faro / El Muelle / Playa Norte / Playa Coral / Cenote / Ruinas / Bahía del Colibrí / La costa · plan de senderos / Línea Clara  ·  1 : 10 000 |
| office | rooms/halls.ts:33 | La costa • Senderos • Cenote • Mercado • El faro • Museo |
| office | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| office | rooms/details.ts:41 | EXTINTOR |
| office | rooms/details.ts:43 | SALIDA |
| office | rooms/details.ts:112 | Orgánico • Reciclable • Otros |
| office | rooms/details.ts:72 | Lava tu taza :) |
| apartments | rooms/palmas.ts:90 | 1C |
| apartments | rooms/office.ts:38 | Pasillo · primer piso • SE RENTA · DEPTO. 1B |
| apartments | rooms/palmas.ts:93 | Bienvenidos |
| apartments | rooms/palmas.ts:99 | PB • 1A • 1B • 1C • 2A • 2B • 2C • 3A |
| apartments | rooms/palmas.ts:111 | SE RENTA · 1B / $14,000 al mes / 1 recámara, 1 baño / cocina nueva / incluye agua y mantenimiento / depósito: un mes / Don Ernesto, PB |
| apartments | rooms/details.ts:72 | Agua y mantenimiento / incluidos • ¿Se queda? |
| apartments | rooms/palmas.ts:128 | Contrato de arrendamiento • Recibo de luz |
| apartments | rooms/palmas.ts:222 | Ribera / VINÍLICA  ·  MATE / Hueso / Ribera / VINÍLICA  ·  MATE / Hueso • Ribera / VINÍLICA  ·  MATE / Eucalipto / Ribera / VINÍLICA  ·  MATE / Eucalipto |
| dans-house | rooms/details.ts:70 | NOVIEMBRE 2026 / Tortillería La Güera / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| dans-house | rooms/details.ts:67 | Mamá: / ¡20 h! • Inventario • ¡Feliz / cumple! • Factura |
| dans-house | rooms/details.ts:72 | Receta de / mamá |
| dans-house | rooms/casa.ts:121 | Mi familia / Mi tía Natalia cocina / muy rico. Mi tío pone / la mesa. El gato se / llama Michi y duerme / todo el día. / 9.5 |
| dans-house | rooms/casa.ts:52 | COL 2 - 1 MER |
| gym | rooms/gimnasio.ts:60 | GIMNASIO / COLIBRÍ |
| gym | rooms/gimnasio.ts:66 | BOX  ·  PESAS  ·  CARDIO  ·  BAILE  ·  BICI FIJA • ¡UNA MÁS! |
| gym | rooms/gimnasio.ts:67 | FUNCIÓN DE / BOX / «Relámpago» Poot / contra / «El Zurdo» May / Viernes · 21 h · 8 asaltos • LUCHA LIBRE / ¡Sí se puede! / Domingo · 18 h • GRAN NOCHE / BOX / «La Garza» Canul / contra / «Kid» Cocom / Sábado · 20 h · 10 asaltos |
| gym | rooms/office.ts:38 | Vestidores • Agua |
| gym | rooms/gimnasio.ts:72 | 5.0 / 24:10 / km/h / tiempo |
| gym | rooms/gimnasio.ts:77 | GIMNASIO COLIBRÍ |
| gym | rooms/gimnasio.ts:83 | Gimnasio Colibrí / ASISTENCIA / Entrada registrada / Pase mensual    /    0274 / PRÓXIMAS CLASES / Bici fija / Mar.  ·  18 h / Box / Mié.  ·  07 h / Box / Mié.  ·  19 h |
| gym | rooms/gimnasio.ts:86 | Gimnasio Colibrí / ASISTENCIA / Entrada registrada / Pase mensual    /    0274 / PRÓXIMAS CLASES / Bici fija / Mar.  ·  18 h / Box / Mié.  ·  07 h / Box / Mié.  ·  19 h |
| gym | rooms/gimnasio.ts:87 | Inscripción |
| gym | rooms/gimnasio.ts:230 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 0 / - / + / Q / W / E / R / T / Y / U / I / O / P / A / S / D / F / G / H / J / K / L / Ñ / Z / X / C / V / B / N / M |
| gym | rooms/gimnasio.ts:246 | Gimnasio Colibrí / 0274 |
| gym | rooms/gimnasio.ts:263 | COLIBRÍ |
| gym | rooms/store.ts:24 | Gimnasio Colibrí |
| gym | rooms/gimnasio.ts:94 | Bien fríos |
| gym | rooms/gimnasio.ts:95 | CLASES / Lunes / Box / 7 · 19 h / Martes / Bici fija / 8 · 18 h / Miércoles / Box / 7 · 19 h / Jueves / Baile / 19 h / Viernes / Bici fija / 8 · 18 h / Sábado / Box infantil / 10 h |
| gym | rooms/gimnasio.ts:151 | 3 · 2:47 |
| gym | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| gym | rooms/details.ts:41 | EXTINTOR |
| gym | rooms/details.ts:43 | SALIDA |
| gym | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| gym | rooms/gimnasio.ts:165 | REGLAS DE LA CASA / 1. Se saluda al llegar. / 2. Toalla siempre. / 3. Las pesas vuelven / a su lugar. ¡TODAS! / 4. Aquí nadie pelea / enojado. / 5. El agua es de todos. / 6. Una más. Siempre. |
| gym | rooms/details.ts:74 | Mensualidad |
| gym | rooms/details.ts:72 | Toallas / en recepción |
| gym | rooms/gimnasio.ts:187 | 51 • 38 |
| bank | rooms/office.ts:35 | BANCO DEL PUERTO • DESDE 1912 • Gracias por su visita |
| bank | rooms/bank.ts:158 | BÓVEDA · 1912 |
| bank | rooms/bank.ts:59 | TURNO  A-27 / VENTANILLA 2 • Tipo de cambio / Dólar (USD) / Compra / $17.20 / Venta / $18.10 |
| bank | rooms/bank.ts:61 | 101 • 102 • 103 • 104 • 105 • 106 • 107 • 108 • 109 • 110 • 111 • 112 • 113 • 114 • 115 • 116 • 117 • 118 • 119 • 120 • 121 • 122 • 123 • 124 • 125 • 126 • 127 • 128 • 129 • 130 |
| bank | rooms/office.ts:38 | Cajas de seguridad • Solo personal • Ventanilla 1 • Ventanilla 2 • Ventanilla 3 • Infórmese |
| bank | rooms/bank.ts:128 | Banco del Puerto |
| bank | rooms/mostrador.ts:198 | TARJETA |
| bank | rooms/mostrador.ts:207 | Banco del Puerto / Ventanilla 1 / Copia • Banco del Puerto / Ventanilla 2 / $ 18.00 • Banco del Puerto / Ventanilla 3 / Copia |
| bank | rooms/bank.ts:133 | BANCO DEL PUERTO / 013 / Ventanilla 1 / Nombre / Domicilio / Fecha / Folio / Total / Firma / Copia • BANCO DEL PUERTO / 014 / Ventanilla 2 / Nombre / Domicilio / Fecha / Folio / Total / Firma / Copia • BANCO DEL PUERTO / 015 / Ventanilla 3 / Nombre / Domicilio / Fecha / Folio / Total / Firma / Copia |
| bank | rooms/mostrador.ts:122 | PC  402-14 • PC  537-14 • PC  672-14 |
| bank | rooms/details.ts:72 | ¿Cómo lo / atendimos? • Pida aquí / su CLABE • Monedas: / martes y jueves • Billetes de $500: / avísenos, por favor • Vuelvo en / 5 minutos |
| bank | rooms/bank.ts:203 | Banco del Puerto / Cambio de divisas / Ventanilla 2 / PAGADO |
| bank | rooms/bank.ts:216 | 10 / 10 • 2 / 2 • 5 / 5 • 1 / 1 |
| bank | rooms/bank.ts:231 | Banco del Puerto |
| bank | rooms/postal.ts:174 | $ 10 |
| bank | rooms/bank.ts:140 | Horario de / fin de año / 24 dic. / 9–12 h / 25 dic. / Cerrado / 31 dic. / 9–12 h • No use celular / en ventanilla • Se cambian / dólares / solo a clientes / con identificación • Monedas / Traiga las suyas / ya contadas / Martes y jueves • Billetes / falsos / Toque · Mire · Gire |
| bank | rooms/bank.ts:145 | Comisiones / Cambio de divisas / 0 % / Retiro en ventanilla / $0 / Envío al extranjero / $750 / Reposición de tarjeta / $150 |
| bank | rooms/bank.ts:78 | Fila única / Tenga listo / su turno |
| bank | rooms/bank.ts:79 | Ficha de depósito • Retiro de efectivo • Apertura de cuenta |
| bank | rooms/bank.ts:80 | Tome su turno / Ventanilla / Cuentas nuevas / Aclaraciones • Turnos • Su turno / A-31 / Banco del Puerto |
| bank | rooms/bank.ts:82 | Cuentas nuevas |
| bank | rooms/bank.ts:85 | 38 / 31 / 6 / 13 / 14 / 33 / 28 / 29 / 32 / 15 / 18 / 22 / 11 / 15 / 25 / 27 / 10 / 35 / 17 / 21 / 30 / 18 / 13 / 22 / 9 / 34 / 27 / 31 / 22 / 8 / 19 / 43 / 38 / 15 / 20 / 31 / 18 / 27 / 9 / 23 / 33 / 23 / 18 / 37 / 29 / 18 / 16 / 25 / 28 / 15 / 15 / 6 / 30 / 7 / 18 / 15 / 20 / 15 / 18 / 15 / 33 / 24 / 15 / 19 / 9 / 31 / 23 / 35 / 19 / 21 / 21 / 25 / 10 / 7 / 13 / 15 / 37 / 21 / 9 / 19 / 20 / 29 / 17 / 24 / 22 / CARTA DE LA BAHÍA DE / Puerto Colibrí / Año de 1912 · sondas en brazas |
| bank | rooms/bank.ts:87 | Ahorro / 4 % • Débito / $0 • Remesas / → • Casa / ⌂ • Viajes / ✈ |
| bank | rooms/bank.ts:89 | Para abrir / su cuenta / Pasaporte / Tarjeta de residente / CURP / Comprobante de domicilio / Depósito inicial de $500 / Pase con un ejecutivo • Cuenta de ahorro / 4 % de interés al año / Su dinero crece con usted |
| bank | rooms/details.ts:67 | Vacaciones: / Pili 2–9 ene. • Inventario • Cambiar / foco baño |
| bank | rooms/service.ts:51 | Gel antibacterial |
| bank | rooms/bank.ts:96 | Banco del Puerto / Bienvenido / Inserte su tarjeta • Cajero automático |
| bank | rooms/bank.ts:98 | 38 / 31 / 6 / 13 / 14 / 33 / 28 / 29 / 32 / 15 / 18 / 22 / 11 / 15 / 25 / 27 / 10 / 35 / 17 / 21 / 30 / 18 / 13 / 22 / 9 / 34 / 27 / 31 / 22 / 8 / 19 / 43 / 38 / 15 / 20 / 31 / 18 / 27 / 9 / 23 / 33 / 23 / 18 / 37 / 29 / 18 / 16 / 25 / 28 / 15 / 15 / 6 / 30 / 7 / 18 / 15 / 20 / 15 / 18 / 15 / 33 / 24 / 15 / 19 / 9 / 31 / 23 / 35 / 19 / 21 / 21 / 25 / 10 / 7 / 13 / 15 / 37 / 21 / 9 / 19 / 20 / 29 / 17 / 24 / 22 / CARTA DE LA BAHÍA DE / Puerto Colibrí / Año de 1912 · sondas en brazas / PUERTO |
| bank | rooms/details.ts:43 | SALIDA |
| bank | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| bank | rooms/details.ts:41 | EXTINTOR |
| bank | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| bank | rooms/bank.ts:102 | Horario / Lunes a viernes / 9–16 h / Sábado / 9–14 h / Domingo / Cerrado |
| threads | rooms/details.ts:67 | Vestido / sábado • Inventario • Botones / de nácar |
| threads | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| threads | rooms/details.ts:41 | EXTINTOR |
| threads | rooms/threads.ts:77 | Precios / $950 / Guayaberas / $550 / Blusas bordadas / $890 / Vestidos / $390 / Sombreros / $750 / Sandalias |
| threads | rooms/threads.ts:78 | ¡OFERTAS! / HASTA 30% |
| threads | rooms/threads.ts:85 | ROPA TÍPICA / GUAYABERAS / REBOZOS / HUIPILES / SOMBREROS |
| threads | rooms/details.ts:72 | Guayaberas / $950 • Sombreros / $390 • Hecho en / casa |
| threads | rooms/details.ts:43 | SALIDA |
| threads | rooms/threads.ts:110 | Hilos |
| threads | rooms/details.ts:80 | Venta 27 / 1 × Guayabera / $950 / 1 × Sombrero / $390 / COBRAR |
| threads | rooms/details.ts:84 | Catálogo / Escanéame |
| threads | rooms/details.ts:70 | NOVIEMBRE 2026 / Mercería La Aguja · Puerto Colibrí / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| threads | rooms/threads.ts:134 | Probadores |
| salon | rooms/details.ts:72 | Reservado / 15:00 • ¡Gracias! • Llévatelo / 2 × $350 |
| salon | rooms/salon.ts:56 | Precios / $200 / Corte / $50 / Lavado / $50 / Secado / $60 / Fleco / desde $450 / Tinte / $180 / Uñas |
| salon | rooms/salon.ts:57 | Estética Tijeras |
| salon | rooms/salon.ts:58 | CORTES · TINTES · PEINADOS · UÑAS · MAQUILLAJE |
| salon | rooms/beauty.ts:81 | CARTA DE COLOR / 1.0 / 1.1 / 1.2 / 1.3 / 1.4 / 2.5 / 2.6 / 2.7 / 2.8 / 2.9 / 3.0 / 3.1 / 5.0 / 5.1 / 5.2 / 5.3 / 5.4 / 6.5 / 6.6 / 6.7 / 6.8 / 6.9 / 7.0 / 7.1 / 8.0 / 8.1 / 8.2 / 8.3 / 8.4 / 9.5 / 9.6 / 9.7 / 9.8 / 9.9 / 10.0 / 10.1 |
| salon | rooms/details.ts:70 | NOVIEMBRE 2026 / Distribuidora La Rizada / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| salon | rooms/salon.ts:75 | Aguacate |
| salon | rooms/beauty.ts:84 | 9:00 / Sra. Uc · tinte / 10:00 / Lucía · corte / 11:30 / Doña Mari / 12:00 / Ana · peinado / 13:00 / comida / 15:00 / Reservado / 16:00 / Itzel · uñas / 17:00 / Sr. Pech / 9:00 / Rosa · fleco / 10:30 / Carmen / 11:00 / Boda: 4 peinados / 16:00 / Paola · tinte / 18:00 / Inés |
| salon | rooms/details.ts:80 | Ticket 14 / 1 × Corte / $200 / 1 × Secado / $50 / COBRAR |
| salon | rooms/details.ts:84 | Citas / Escanéame |
| salon | rooms/salon.ts:86 | Canela |
| salon | rooms/details.ts:67 | Paola / sábado 16:00 • Horario • Tinte 6.3 / pedir |
| salon | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| salon | rooms/details.ts:41 | EXTINTOR |
| pharmacy | rooms/pharmacy.ts:47 | Espere aquí su turno |
| pharmacy | rooms/pharmacy.ts:144 | A · 4 • A · 3 • A · 2 • A · 1 • B · 4 • B · 3 • B · 2 • B · 1 • C · 4 • C · 3 • C · 2 • C · 1 • D · 4 • D · 3 • D · 2 • D · 1 • E · 4 • E · 3 • E · 2 • E · 1 • F · 4 • F · 3 • F · 2 • F · 1 • G · 4 • G · 3 • G · 2 • G · 1 • H · 4 • H · 3 • H · 2 • H · 1 • I · 4 • I · 3 • I · 2 • I · 1 • J · 4 • J · 3 • J · 2 • J · 1 • K · 4 • K · 3 • K · 2 • K · 1 • L · 4 • L · 3 • L · 2 • L · 1 • M · 4 • M · 3 • M · 2 • M · 1 • N · 4 • N · 3 • N · 2 • N · 1 • O · 4 • O · 3 • O · 2 • O · 1 • P · 4 • P · 3 • P · 2 • P · 1 • Q · 4 • Q · 3 • Q · 2 • Q · 1 • R · 4 • R · 3 • R · 2 • R · 1 • S · 4 • S · 3 • S · 2 • S · 1 • T · 4 • T · 3 • T · 2 • T · 1 • U · 4 • U · 3 • U · 2 • U · 1 • V · 4 • V · 3 • V · 2 • V · 1 • W · 4 • W · 3 • W · 2 • W · 1 • X · 4 • X · 3 • X · 2 • X · 1 • Y · 4 • Y · 3 • Y · 2 • Y · 1 • Z · 4 • Z · 3 • Z · 2 • Z · 1 |
| pharmacy | rooms/farmacia.ts:32 | Gel / Rodilla / con árnica · 60 g / EFG 04 • Miel y / Limón / 16 pastillas / EFG 04 • Para la / tos / jarabe infantil / EFG 04 • Pomada Jaguar / mentol · alcanfor / EFG 04 • Alivia Ya / 400 mg · 20 cápsulas / EFG 04 • Fuerza / Maya / proteína · cacao / EFG 04 • Vita / Siete / 60 cápsulas / EFG 04 • Omega / Mar / aceite de pescado / EFG 04 • Magnesio / para dormir / EFG 04 • Té de boldo / 25 sobres / EFG 04 • Calma Panza / antiácido · 30 tabletas / EFG 04 • Suero / oral / polvo · naranja / EFG 04 • Leche / Suave / suspensión 240 ml / EFG 04 / NUEVO • Menta Maya / con menta · 24 / EFG 04 / NUEVO • Curitas / 40 piezas / EFG 04 • Gasas / estériles · 10 / EFG 04 • Alcohol / 70° / 500 ml / EFG 04 • Agua / oxigenada / 250 ml / EFG 04 • Termómetro / digital / EFG 04 • Burbuja / C / 20 efervescentes / EFG 04 • Fibra Milpa / linaza y avena / EFG 04 • Cubrebocas / 50 piezas / EFG 04 • Respira Bien / descongestivo / EFG 04 • Nebulizador / de compresor / EFG 04 • Paracetamol / 500 mg · 24 tabletas / EFG 04 / NUEVO • Hierro / Vivo / con vitamina C / EFG 04 • Loratadina / 10 mg · 10 tabletas / EFG 04 • Tijeras / punta roma / EFG 04 • Jabón Neutro / sin perfume / EFG 04 / NUEVO • Papilla Luna / arroz · desde 6 meses / EFG 04 • Seco / 48 / desodorante / EFG 04 / NUEVO • Flor de Luna / toallas · 14 piezas / EFG 04 / NUEVO • Miel de / Abeja / jabón líquido / EFG 04 • Lavanda / gel de baño / EFG 04 • Brisa / Azul / 400 ml / EFG 04 • Avena / Dorada / loción / EFG 04 • Menta Brisa / pasta dental / EFG 04 / NUEVO • Cepillo / Nube / suave / EFG 04 / NUEVO • Champú / Coco / 400 ml / EFG 04 • Champú / Rosal / 400 ml / EFG 04 • Algodón Nube / 100 g / EFG 04 • Boca / Clara / enjuague / EFG 04 • Crema / Rosa / manos y cuerpo / EFG 04 • Sol Kaan / Niños / 50+ · agua y arena / EFG 04 • Piel / Serena / crema de avena / EFG 04 • Noche Buena / crema de noche / EFG 04 • Aloe / Fresco / después del sol / EFG 04 • Selva / repelente · 8 horas / EFG 04 / NUEVO • Coco y / Sol / aceite bronceador / EFG 04 / NUEVO • Sol Kaan / 50+ / protector solar / EFG 04 • Osito Seco / pañales · etapa 3 / EFG 04 • Toallitas / Tiernas · 80 / EFG 04 • Talco / Bebé / 200 g / EFG 04 • Biberón / 250 ml / EFG 04 • Sin / Lágrimas / champú / EFG 04 • Zinc / Fuerte / 30 tabletas / EFG 04 • Leche / Luna / etapa 1 · 800 g / EFG 04 • Baumanómetro / de brazo / EFG 04 • Venda / elástica 7 cm / EFG 04 |
| pharmacy | rooms/store.ts:26 | ROMERO / ROMERO • EUCALIPTO / EUCALIPTO • HINOJO / HINOJO • SALVIA / SALVIA • BOLDO / BOLDO • MALVA / MALVA • ÁRNICA / ÁRNICA • TILA / TILA • AZAHAR / AZAHAR • MANZANILLA / MANZANILLA • BOTICA 1912 / BOTICA 1912 |
| pharmacy | rooms/pharmacy.ts:64 | FARMACIA / Surtimos recetas |
| pharmacy | rooms/pharmacy.ts:66 | Consultorio médico → / Consulta sin cita |
| pharmacy | rooms/farmacia.ts:109 | 4.2 °C / Medicinas frías / 2 – 8 °C |
| pharmacy | rooms/pharmacy.ts:69 | Sueros · Agua |
| pharmacy | rooms/farmacia.ts:104 | Clínica Familiar |
| pharmacy | rooms/pharmacy.ts:75 | Recetas |
| pharmacy | rooms/farmacia.ts:106 | Sra. Canul / Pagado • Beto R. / Pagado • Inés C. / Pagado • Sr. Pech / Pagado |
| pharmacy | rooms/details.ts:80 | Venta 214 / 1 × Antiácido / $60 / 1 × Suero oral / $35 / 2 × Curitas / $90 / COBRAR |
| pharmacy | rooms/mostrador.ts:198 | $ 185.00 • TARJETA |
| pharmacy | rooms/mostrador.ts:207 | Farmacia / Venta 214 / $ 185.00 |
| pharmacy | rooms/details.ts:84 | Pague aquí / Escanéame |
| pharmacy | rooms/details.ts:72 | Curitas / $45 la caja |
| pharmacy | rooms/pharmacy.ts:199 | Tijeras / punta roma / 1 pieza |
| pharmacy | rooms/pharmacy.ts:214 | LOTE 0624 |
| pharmacy | rooms/pharmacy.ts:230 | Tijeras   ·   punta roma |
| pharmacy | rooms/mostrador.ts:122 | PC  506-14 |
| pharmacy | rooms/pharmacy.ts:162 | FARMACIA DEL PUERTO / 048 / Pedido 214 / Nombre / Dirección / Fecha / Entrega / Recibe / Firma / Copia |
| pharmacy | rooms/pharmacy.ts:165 | 1912 / Botica / DEL PUERTO / 60 ml |
| pharmacy | rooms/store.ts:24 | Recetas • Caja • Genéricos / Ahorra en tus medicinas |
| pharmacy | rooms/store.ts:22 | Higiene y cuidado / champú · jabón · pasta dental • $32 / $120 / $58 / $18 / $25 / $95 / $25 / $79 / $65 / $79 / $18 / $18 / $25 / $95 / $25 / $95 / $65 / $120 / $95 / $95 / $58 / $25 • $39 / $18 / $32 / $79 / $25 / $25 / $79 / $120 / $95 / $120 / $58 / $79 / $18 / $39 / $45 / $25 / $65 / $18 / $25 / $65 / $65 / $58 • $79 / $18 / $120 / $32 / $95 / $58 / $39 / $45 / $79 / $18 / $120 / $95 / $58 / $39 / $95 / $79 / $58 / $45 / $39 / $25 / $45 / $79 • $95 / $25 / $45 / $45 / $79 / $39 / $58 / $120 / $18 / $39 / $58 / $45 / $79 / $120 / $18 / $79 / $65 / $32 / $95 / $18 / $39 • Piel y sol / protector · crema · repelente • $58 / $32 / $45 / $45 / $32 / $18 / $32 / $45 / $32 / $58 / $79 / $120 / $25 / $32 / $58 / $18 / $32 / $45 / $120 / $120 / $25 • $58 / $45 / $120 / $18 / $25 / $120 / $32 / $120 / $32 / $65 / $58 / $120 / $79 / $45 / $45 / $32 / $58 / $45 / $45 / $95 / $65 • $18 / $32 / $45 / $58 / $32 / $39 / $65 / $32 / $39 / $25 / $39 / $95 / $45 / $32 / $79 / $65 / $25 / $18 / $39 / $25 / $79 • $18 / $79 / $18 / $39 / $25 / $39 / $58 / $45 / $65 / $45 / $120 / $65 / $32 / $95 / $25 / $45 / $18 / $18 / $65 / $45 / $79 • Vitaminas / hierro · zinc · omega 3 • $45 / $32 / $58 / $25 / $18 / $95 / $95 / $18 / $65 / $32 / $95 / $58 / $120 / $58 / $120 / $58 / $25 / $18 / $25 / $25 / $45 • Bebés / pañales · leche · biberón • $18 / $58 / $58 / $120 / $120 / $95 / $45 / $79 / $45 / $65 / $95 / $95 / $120 / $32 / $18 / $95 / $120 / $95 / $95 / $18 / $95 • $32 / $95 / $58 / $18 / $39 / $39 / $25 / $79 / $18 / $45 / $32 / $32 / $65 / $25 / $58 / $95 / $32 / $95 / $32 / $95 / $95 • $79 / $32 / $32 / $32 / $79 / $45 / $25 / $120 / $18 / $25 / $18 / $65 / $32 / $39 / $120 / $25 / $79 / $95 / $45 / $39 • Primeros auxilios · Dolor y gripe · Estómago • $95 / $79 / $58 / $79 / $79 / $32 / $32 / $58 / $79 / $79 / $120 / $65 / $58 / $39 / $58 / $25 / $58 / $18 / $45 / $25 • $120 / $39 / $58 / $45 / $95 / $120 / $45 / $58 / $32 / $95 / $25 / $32 / $120 / $120 / $65 / $79 / $58 / $18 / $32 / $79 • $18 / $25 / $32 / $18 / $25 / $95 / $58 / $39 / $65 / $39 / $120 / $58 / $32 / $95 / $39 / $25 / $95 / $58 / $25 / $25 / $45 / $45 • $25 / $95 / $25 / $65 / $65 / $58 / $18 / $25 / $18 / $95 / $65 / $79 / $18 / $18 / $39 / $18 / $120 / $39 / $65 / $45 / $32 • $45 / $45 / $79 / $58 / $32 / $79 / $79 / $79 / $95 / $79 / $120 / $32 / $39 / $39 / $120 / $79 / $45 / $79 / $79 / $18 / $32 / $25 |
| pharmacy | rooms/pharmacy-things.ts:15 | Oferta • 2 × 1 • Nuevo |
| pharmacy | rooms/pharmacy-things.ts:20 | Temporada de gripa / desde $24 |
| pharmacy | rooms/farmacia.ts:50 | O / s / i / t / o / S / e / c / o / O / s / i / t / o / S / e / c / o / Talla M / 40 / Pañales / Día a día • O / s / i / t / o / S / e / c / o / O / s / i / t / o / S / e / c / o / Talla G / 36 / Pañales / Buenas noches • O / s / i / t / o / S / e / c / o / O / s / i / t / o / S / e / c / o / Talla XG / 30 / Pañales / ¡A jugar! • O / s / i / t / o / S / e / c / o / O / s / i / t / o / S / e / c / o / Talla CH / 48 / Pañales / Suavecito |
| pharmacy | rooms/pharmacy.ts:100 | 2 × $299 / Pañales Osito Seco |
| pharmacy | rooms/store.ts:53 | Paletas de hielo / mango · limón · jamaica |
| pharmacy | rooms/pharmacy.ts:106 | Genéricos / Ahorra en tus medicinas |
| pharmacy | rooms/pharmacy.ts:110 | Protección solar |
| pharmacy | rooms/pharmacy.ts:111 | Cuide su piel / Póngase protector cada 2 horas / 50+ |
| pharmacy | rooms/pharmacy.ts:114 | 120 / 80 • Toma de presión |
| pharmacy | rooms/pharmacy.ts:115 | 0 / 20 / 40 / 60 / 80 / 100 / 120 / kg |
| pharmacy | rooms/pharmacy.ts:129 | Árnica / Ruda / Manzanilla / Epazote |
| pharmacy | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| pharmacy | rooms/details.ts:41 | EXTINTOR |
| pharmacy | rooms/pharmacy.ts:131 | TURNO 48 |
| pharmacy | rooms/details.ts:43 | SALIDA |
| pharmacy | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| pharmacy | rooms/service.ts:51 | Gel antibacterial |
| pharmacy | rooms/details.ts:67 | Consultas / todos los días • Horario • Consulta / $60 |
| pharmacy | rooms/office.ts:38 | Consultorio |
| gas-station | rooms/botanas.ts:60 | Papitas / doradas · sal de mar / Cont. neto 62 g / Extra • Volcanitos / chile y limón / Cont. neto 80 g / 1927 • Brisa / papitas onduladas / Cont. neto 110 g / Nuevo • Ajúa / totopos muy picosos / Cont. neto 45 g / ¡Más! • Platanitos / del Istmo · con sal / Cont. neto 62 g / Extra • La Abuela / chicharrón de cerdo / Cont. neto 80 g / 1927 • Costeñas / papas adobadas / Cont. neto 110 g / Nuevo • Carbón / papas a la leña / Cont. neto 45 g / ¡Más! • Churritos / de maíz azul / Cont. neto 62 g / Extra • Lunita / palomitas con mantequilla / Cont. neto 80 g / 1927 • Limonadas / papas con limón / Cont. neto 110 g / Nuevo • El Güero / totopos con queso / Cont. neto 45 g / ¡Más! • Don Chema / con chile y limón • Enchilados / de la península • Nuez de la Sierra / sin sal • Pepitas / al comal • Mezcla Marina / con chile y limón • Almendras / de la península • Altura / café tostado medio / 500 g • La Ceiba / café de sombra / 500 g • Olla Vieja / café molido fino / 500 g • Noche Larga / tostado oscuro / 500 g • Xocolatl / cacao para batir / 500 g • Puerto / café de grano / 500 g • Garapiñados / receta casera / Garapiñados / receta casera • Chicles / receta casera / Chicles / receta casera • Cajeta / receta casera / Cajeta / receta casera • Naranjitas / receta casera / Naranjitas / receta casera • Mentas / receta casera / Mentas / receta casera • Moritas / receta casera / Moritas / receta casera • Limoncitos / receta casera / Limoncitos / receta casera • Tamarindo / receta casera / Tamarindo / receta casera • Kakaw • Kakaw / 24 piezas • Cocada • Cocada / 24 piezas • Mazapán • Mazapán / 24 piezas • Tamarís • Tamarís / 24 piezas • Nube • Nube / 24 piezas • Oblea • Oblea / 24 piezas |
| gas-station | rooms/tienda.ts:61 | Tienda El Faro / Tienda El Faro |
| gas-station | rooms/tienda.ts:63 | PRECIOS DE HOY / MAGNA / $23.89 / PREMIUM / $25.99 / DIÉSEL / $26.79 / por litro |
| gas-station | rooms/tienda.ts:64 | BOMBA 1 / 15:42 / BOMBA 3 / 15:42 / ENTRADA / 15:42 / PASILLO / 15:42 |
| gas-station | rooms/details.ts:67 | Turno noche / Beto • Recibo • Llamar al / electricista • Horario • Refrescos: / llega lunes |
| gas-station | rooms/details.ts:70 | NOVIEMBRE 2026 / Refaccionaria El Pistón / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| gas-station | rooms/details.ts:72 | Café chico / $25 • Café grande / $35 • Encendedor / $15 • Sombreros / $180 • Agua / $20 la botella |
| gas-station | rooms/tienda.ts:66 | Café recién hecho |
| gas-station | rooms/tienda.ts:68 | Americano / Capuchino / Latte / Chocolate |
| gas-station | rooms/tienda.ts:73 | Recargas · Pago de servicios |
| gas-station | rooms/details.ts:80 | Venta 118 / 1 × Agua / $20 / 1 × Café chico / $25 / 2 × Hielo / $70 / COBRAR |
| gas-station | rooms/mostrador.ts:198 | $ 115.00 • TARJETA |
| gas-station | rooms/mostrador.ts:207 | El Faro / Venta 118 / $ 115.00 |
| gas-station | rooms/tienda.ts:81 | Hot dogs |
| gas-station | rooms/tienda.ts:85 | ABARROTES  ·  REFRESCOS  ·  BOTANAS  ·  HIELO  ·  RECARGAS |
| gas-station | rooms/store.ts:22 | Café y dulces • $18 / $32 / $45 / $58 / $32 / $39 / $65 / $32 / $39 / $25 / $39 / $95 / $45 / $32 / $79 / $65 / $25 / $18 / $39 / $25 / $79 • $18 / $79 / $18 / $39 / $25 / $39 / $58 / $45 / $65 / $45 / $120 / $65 / $32 / $95 / $25 / $45 / $18 / $18 / $65 / $45 / $79 • $18 / $58 / $58 / $120 / $120 / $95 / $45 / $79 / $45 / $65 / $95 / $95 / $120 / $32 / $18 / $95 / $120 / $95 / $95 / $18 / $95 • $32 / $95 / $58 / $18 / $39 / $39 / $25 / $79 / $18 / $45 / $32 / $32 / $65 / $25 / $58 / $95 / $32 / $95 / $32 / $95 / $95 • Despensa • $95 / $79 / $58 / $79 / $79 / $32 / $32 / $58 / $79 / $79 / $120 / $65 / $58 / $39 / $58 / $25 / $58 / $18 / $45 / $25 • $120 / $39 / $58 / $45 / $95 / $120 / $45 / $58 / $32 / $95 / $25 / $32 / $120 / $120 / $65 / $79 / $58 / $18 / $32 / $79 • $18 / $25 / $32 / $18 / $25 / $95 / $58 / $39 / $65 / $39 / $120 / $58 / $32 / $95 / $39 / $25 / $95 / $58 / $25 / $25 / $45 • $25 / $95 / $25 / $65 / $65 / $58 / $18 / $25 / $18 / $95 / $65 / $79 / $18 / $18 / $39 / $18 / $120 / $39 / $65 / $45 / $32 • $79 / $32 / $32 / $32 / $79 / $45 / $25 / $120 / $18 / $25 / $18 / $65 / $32 / $39 / $120 / $25 / $79 / $95 / $45 / $39 • $45 / $45 / $79 / $58 / $32 / $79 / $79 / $79 / $95 / $79 / $120 / $32 / $39 / $39 / $120 / $79 / $45 / $79 / $79 / $18 / $32 / $25 • $79 / $45 / $45 / $32 / $39 / $58 / $25 / $58 / $79 / $25 / $95 / $18 / $45 / $25 / $120 / $45 / $25 / $25 / $32 / $95 / $39 |
| gas-station | rooms/store.ts:53 | Paletas y helados • HIELO |
| gas-station | rooms/tienda.ts:101 | HIELO / HIELO / HIELO / HIELO / HIELO / HIELO / HIELO / HIELO / HIELO |
| gas-station | rooms/tienda.ts:169 | Paletas / coco · mango · limón • HIELO / en cubos  ·  5 kg |
| gas-station | rooms/tienda.ts:200 | −18 °C • −16 °C |
| gas-station | rooms/tienda.ts:105 | Botanas |
| gas-station | rooms/store.ts:56 | Bienvenido / Retiro de efectivo / Consulta de saldo / Recargas • Cajero |
| gas-station | rooms/tienda.ts:112 | ¡Buen viaje! • Laguna / Puerto Colibrí / Cenotes / Las ruinas / Selva / Mar Caribe • Aire y agua gratis |
| gas-station | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| gas-station | rooms/details.ts:41 | EXTINTOR |
| gas-station | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| gas-station | rooms/tienda.ts:120 | Para su auto |
| gas-station | rooms/details.ts:43 | SALIDA |
| gas-station | rooms/details.ts:118 | CUIDADO / PISO MOJADO |
| post-office | rooms/postal.ts:71 | Taller Balam / Av. Juárez • Fam. Pech Uc / Tulum, Q. Roo • Lupita Chan / Mérida, Yuc. • Sr. E. Novelo / Oaxaca, Oax. • Dr. Ismael Ku / Calle 5 • Rosa Canul / Calle Ceiba |
| post-office | rooms/postal.ts:74 | FRÁGIL |
| post-office | rooms/post.ts:63 | Juárez 1–40 • Las Palmas • Mérida • Calle 5 • Hoteles • Juárez 41–90 • Mercado • Cancún • Malecón • Cooperativa • Calle Ceiba • El Faro • Devolver • Plaza • Tulum |
| post-office | rooms/details.ts:72 | Zona A • Zona B • Mundo • Frágil • El correo sale / a las 17 h |
| post-office | rooms/details.ts:70 | NOVIEMBRE 2026 / Ferretería La Tuerca / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| post-office | rooms/details.ts:67 | Llamar a / Aduana • Horario • Ruta 3: / cambió la hora • Apartado 118 / vence en enero • Inventario • Clases de / inglés |
| post-office | rooms/office.ts:35 | CORREOS |
| post-office | rooms/post.ts:67 | PUERTO COLIBRÍ • Paquetería · Timbres |
| post-office | rooms/office.ts:38 | Envíos · Timbres • Entrega de paquetes • Apartados postales • Tarifas |
| post-office | rooms/details.ts:80 | Correos / 2 × Timbre / $30 / 1 × Sobre / $8 / 1 × Certificado / $45 / COBRAR |
| post-office | rooms/mostrador.ts:198 | $ 83.00 • TARJETA |
| post-office | rooms/mostrador.ts:207 | Correos / PC 318 / $ 83.00 |
| post-office | rooms/details.ts:84 | Rastree / Escanéame |
| post-office | rooms/post.ts:142 | Declaración de aduana |
| post-office | rooms/mostrador.ts:122 | PC  564-14 |
| post-office | rooms/post.ts:247 | PC  318 |
| post-office | rooms/post.ts:253 | Correos / CERTIFICADO / Mérida / YUC.  /  97000 / PC  318   0618 / CORREOS / 23 NOV |
| post-office | rooms/post.ts:263 | FRÁGIL |
| post-office | rooms/post.ts:272 | POR AVIÓN / Casa de la Cultura / Oaxaca, Oax. / CORREOS / 23 NOV |
| post-office | rooms/post.ts:147 | 2.400 kg |
| post-office | rooms/post.ts:158 | MUNDO • NACIONAL |
| post-office | rooms/post.ts:171 | BUZÓN / Recolección 12 h y 17 h |
| post-office | rooms/postal.ts:112 | 101 • 102 • 103 • 104 • 105 • 106 • 107 • 108 • 109 • 110 • 111 • 112 • 113 • 114 • 115 • 116 • 117 • 118 • 119 • 120 • 121 • 122 • 123 • 124 • 125 • 126 • 127 • 128 • 129 • 130 • 131 • 132 • 133 • 134 • 135 • 136 • 137 • 138 • 139 • 140 • 141 • 142 • 143 • 144 • 145 • 146 • 147 • 148 • 149 • 150 • 151 • 152 • 153 • 154 • 155 • 156 • 157 • 158 • 159 • 160 • 161 • 162 • 163 • 164 • 165 • 166 • 167 • 168 • 169 • 170 • 171 • 172 • 173 • 174 • 175 • 176 • 177 • 178 • 179 • 180 • 181 • 182 • 183 • 184 • 185 • 186 • 187 • 188 |
| post-office | rooms/post.ts:94 | Estados Unidos / Canadá / Irlanda / Inglaterra / Alemania / España / Argentina / Australia / Nueva Zelanda / Puerto Colibrí / Del Caribe al mundo |
| post-office | rooms/post.ts:97 | ¿Cuántos timbres? / $15 / $15 / $15 / 1 / 2 / 5 / 10 • TIMBRES |
| post-office | rooms/post.ts:99 | TIMBRES / de venta aquí / MÉXICO / $15 / MÉXICO / $15 / MÉXICO / $15 / MÉXICO / $15 / MÉXICO / $15 / MÉXICO / $15 / Correo nacional |
| post-office | rooms/postal.ts:146 | Envíos / Empaque bien / sus artículos / Seguro completo / +$50 • Tarifas 2026 / Estampilla / $15 / Normal 800 g / $380 / Exprés 800 g / $690 / Normal 2.4 kg / $640 / Exprés 2.4 kg / $890 • Mida bien / su paquete / Hasta 30 kg / Hasta 1.05 m / Sin líquidos / Sin baterías • Horario de / fin de año / 24 dic. / 8–12 h / 25 dic. / Cerrado / 31 dic. / 8–12 h / 1 ene. / Cerrado • SE BUSCA / Se llama Nube / Avise aquí / ¡Gracias! • Clases de inglés / Martes y jueves / Primera clase gratis / Inglés · M y J / Inglés · M y J / Inglés · M y J / Inglés · M y J / Inglés · M y J • Se renta cuarto / cerca del mercado / Informes aquí • Código postal / Centro / 77780 / Malecón / 77781 / Las Palmas / 77782 / El Faro / 77784 • ¿Perdió algo? / Pregunte a Gloria • Vendo bici / roja, $1,200 / Beto • Buzón / Recolección / 12 h y 17 h • Llaves / encontradas / aquí • Yoga en / la playa / Sáb. 7:00 / Gratis • Vendo mesa / $400 • Kermés / 2 de febrero / Plaza |
| post-office | rooms/post.ts:100 | Para enviar / un paquete / 1 · Dirección completa / 2 · Remitente / 3 · Declaración de aduana / 4 · ¿Algo frágil o líquido? / 5 · Guarde su guía / Paquetería nacional e internacional • ¡Manda una / postal! |
| post-office | rooms/post.ts:101 | Aviso de cambio de domicilio • Certificado |
| post-office | rooms/post.ts:102 | Nacional • Mundo • Aduana • Timbres |
| post-office | rooms/post.ts:104 | Horario / Lunes a viernes / 8–16 h / Sábado / 9–13 h / Domingo / Cerrado |
| post-office | rooms/details.ts:43 | SALIDA |
| post-office | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| post-office | rooms/details.ts:41 | EXTINTOR |
| post-office | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| post-office | rooms/details.ts:112 | Orgánico • Reciclable • Otros |
| post-office | rooms/service.ts:51 | Gel antibacterial |
| car-rental | rooms/rental.ts:72 | 1 • 2 • 3 • 5 • 6 • 7 • 8 • 10 • 11 • 12 • 13 • 15 • 16 • 4 |
| car-rental | rooms/rental.ts:65 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 |
| car-rental | rooms/rental.ts:66 | Renta de Autos Colibrí / AUTOS  ·  CAMIONETAS  ·  SEGURO INCLUIDO  ·  GPS  ·  SILLAS PARA NIÑO |
| car-rental | rooms/rental.ts:69 | Hoy salen / Regresan / 9:00  Compacto  · 4 / 10:30  SUV · Fam. Uc / 12:00  Económico · 7 / 16:00  Minivan ¡Silla! / 11:00  Mediano · 11 / 17:00  Compacto · 2 / lavar el 6 |
| car-rental | rooms/details.ts:74 | Contratos |
| car-rental | rooms/rental.ts:70 | Tarifas por día / $650 / Económico / $750 / Compacto / $950 / Mediano / $1,400 / SUV / $1,800 / Minivan / Seguro incluido |
| car-rental | rooms/rental.ts:205 | RECEPCIÓN |
| car-rental | rooms/details.ts:80 | Contrato 218 / 3 × Compacto / $2,250 / Conductor extra / $0 / COBRAR |
| car-rental | rooms/mostrador.ts:198 | $ 2,250 • TARJETA |
| car-rental | rooms/mostrador.ts:207 | Renta / Contrato 218 / $ 2,250 |
| car-rental | rooms/details.ts:84 | Reserva / Escanéame |
| car-rental | rooms/details.ts:72 | Licencia y / tarjeta, por favor |
| car-rental | rooms/rental.ts:98 | Contrato 218 / Compacto / Seguro incluido / Reserva |
| car-rental | rooms/rental.ts:223 | Cenotes / Laguna / Las ruinas / Aeropuerto / Puerto Colibrí / Mar Caribe |
| car-rental | rooms/rental.ts:236 | 01 |
| car-rental | rooms/beachcar.ts:37 | PUERTO COLIBRÍ / RAC · 01 |
| car-rental | rooms/rental.ts:242 | Cenotes • Ruinas • Laguna • Selva • Playas |
| car-rental | rooms/rental.ts:248 | Cenotes / Laguna / Las ruinas / Aeropuerto / Puerto Colibrí / Mar Caribe • Riviera Maya / SOL · SELVA · MAR |
| car-rental | rooms/garage.ts:29 | YAX 417 / LA COSTA • MAR 08 / LA COSTA • SOL 223 / LA COSTA • PTO 91 / LA COSTA • LUZ 5 / LA COSTA • SAL 640 / LA COSTA • K 1178 / LA COSTA |
| car-rental | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| car-rental | rooms/details.ts:41 | EXTINTOR |
| car-rental | rooms/details.ts:43 | SALIDA |
| car-rental | rooms/details.ts:70 | NOVIEMBRE 2026 / Llantera El Tope / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| car-rental | rooms/details.ts:67 | Llaves del 4 / ¿Dónde? • Factura • Seguro: / llamar 9 h • Inventario |
| clinic | rooms/clinic.ts:40 | 1 • 2 |
| clinic | rooms/office.ts:35 | Clínica Familiar • ¡Que se mejore! |
| clinic | rooms/clinic.ts:47 | Lávese las manos / Con agua y jabón / por 20 segundos • ¡Respire / hondo! • ¡Vacúnate! / Sin cita · toda la familia • Servicios / Medicina general / Pediatría / Certificados / Vacunas • Horario / Lunes a viernes / 8 a 20 h / Sábado / 9 a 14 h / Consulta / $500 • Dra. Herrera / Médica familiar · Consultorio 2 |
| clinic | rooms/clinic.ts:49 | 120 / 80 / 68 |
| clinic | rooms/clinic-things.ts:84 | CH / Guantes / nitrilo · 100 piezas • M / Guantes / nitrilo · 100 piezas • G / Guantes / nitrilo · 100 piezas |
| clinic | rooms/details.ts:70 | NOVIEMBRE 2026 / Farmacia del Puerto / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| clinic | rooms/details.ts:67 | Lab: Sr. Pech • Recibo • Vacunas / martes • Horario |
| clinic | rooms/clinic.ts:50 | Universidad de Puerto Colibrí / Título / Dra. M. Herrera / Medicina familiar • Universidad de Puerto Colibrí / Especialidad / Dra. M. Herrera / Medicina familiar |
| clinic | rooms/details.ts:74 | Limpieza • Registro de citas |
| clinic | rooms/farmacia.ts:109 | 4.2 °C / Medicinas frías / 2 – 8 °C |
| clinic | rooms/farmacia.ts:32 | Gasas / estériles · 10 / EFG 04 • Tijeras / punta roma / EFG 04 • Alivia Ya / 400 mg · 20 cápsulas / EFG 04 • Respira Bien / descongestivo / EFG 04 • Paracetamol / 500 mg · 24 tabletas / EFG 04 / NUEVO • Calma Panza / antiácido · 30 tabletas / EFG 04 • Miel y / Limón / 16 pastillas / EFG 04 • Loratadina / 10 mg · 10 tabletas / EFG 04 |
| clinic | rooms/clinic.ts:57 | Riesgo / biológico |
| clinic | rooms/clinic.ts:188 | VENDAS / 5 cm  ×  5 m • GASAS / 10 × 10 cm |
| clinic | rooms/clinic.ts:211 | Expediente • Receta médica |
| clinic | rooms/clinic.ts:69 | Sábila / Manzanilla / Hierbabuena / Jamaica / Lavanda / Árnica / Las plantas que curan |
| clinic | rooms/clinic.ts:70 | SALUD |
| clinic | rooms/office.ts:38 | Recepción • Consultorio 2 |
| clinic | rooms/clinic.ts:226 | GEL |
| clinic | rooms/clinic.ts:227 | Diabetes • Vacunas • Embarazo • Presión • Dengue |
| clinic | rooms/details.ts:84 | Citas / Escanéame |
| clinic | rooms/details.ts:72 | Tenga lista / su credencial |
| clinic | rooms/clinic.ts:229 | Citas |
| clinic | rooms/service.ts:51 | Gel antibacterial |
| clinic | rooms/details.ts:112 | Orgánico • Reciclable • Otros |
| clinic | rooms/clinic.ts:79 | E / F P / T O Z / L P E D / P E C F D / E D F C Z P / F E L O P Z D • ¿Qué le / duele? / la cabeza / la garganta / el estómago / la espalda / el oído / Dígale a la doctora |
| clinic | rooms/clinic.ts:81 | Pase usted: consultorio 2 / Turno 14 |
| clinic | rooms/clinic-things.ts:105 | Horario / Lunes a viernes / 8 a 20 h / Sábado / 9 a 14 h • Vacunas / Influenza / Tétanos / Sarampión • Dengue / Tape los depósitos / Lave el tinaco / Use repelente • Clases / Primeros auxilios / martes / 18 h • Se busca / gatita gris / Avise aquí • Lab. / en ayunas |
| clinic | rooms/details.ts:43 | SALIDA |
| clinic | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| clinic | rooms/details.ts:41 | EXTINTOR |
| clinic | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| police | rooms/police.ts:105 | POLICÍA MUNICIPAL |
| police | rooms/office.ts:38 | Atención ciudadana • ¿EMERGENCIA? • Objetos perdidos • Denuncias · Informes |
| police | rooms/postal.ts:146 | Turnos · diciembre • Ronda del muelle • Llaves / Patrulla 1 / Luis / Patrulla 2 / Pilar / Archivo / Reyes • Permisos • Bitácora • Ferry / a la isla / 7:00 / lun. a sáb. / 9:30 / diario / 18:00 / diario • Oficio 114 • Perrito / encontrado / en el muelle / café, chico / pregunte aquí • Guardias • Teléfonos • Oficio 98 • Taller / viernes 9 h / patrulla 2 • Simulacro / huracanes / 15 de enero / 10:00 h / salón municipal • Vacaciones • Objetos perdidos • Cumpleaños de Pili / ¡El jueves, pastel! |
| police | rooms/police.ts:113 | Hotel Mar / Azul / Información / Turística / Museo de la / Costa Maya / Policía / Municipal / Farmacia / del Puerto / Café / La Ceiba / La Cocina / de Lucía / Boutique / Hilos / Estética / Tijeras / Banco / del Puerto / Oficina / de Correos / Línea Clara / Renta / de autos / Gasolinera / El Faro / Las Palmas / Terminal / Palacio / Municipal / El Muelle / Aeropuerto / Mercado / Municipal / Clínica / Familiar / Gimnasio / Colibrí / Brotecito / Cantina / La Buchaca / Zócalo / Avenida Juárez / Malecón / Mar Caribe / Plano de Puerto Colibrí / Sector centro · turnos de vigilancia |
| police | rooms/police.ts:114 | Mapa de rutas • Radio • Avisos • Lista de la semana |
| police | rooms/police.ts:52 | ¿EMERGENCIA? / LLAME AL 911 |
| police | rooms/police.ts:53 | CAM 1 · Muelle / 15:42 / CAM 2 · Zócalo / 15:42 / CAM 3 · Av. Juárez / 15:42 / CAM 4 · Malecón / 15:42 |
| police | rooms/details.ts:70 | NOVIEMBRE 2026 / Llantera Pech / L / M / M / J / V / S / D / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 17 / 18 / 19 / 20 / 21 / 22 / 23 / 24 / 25 / 26 / 27 / 28 / 29 / 30 |
| police | rooms/details.ts:67 | Perrito / encontrado • Horario • Taller: / viernes • Recibo • Llaves / patrulla 2 |
| police | rooms/oficina.ts:66 | A – F • G – M • N – Z • Entrada • Por firmar • Salida |
| police | rooms/police.ts:58 | Reporte · Folio 0318 • Objeto perdido |
| police | rooms/details.ts:72 | Llene su / reporte aquí • Denuncias / las 24 horas • Encontrada / Folio 0291 • Me encontraron / en el muelle |
| police | rooms/details.ts:74 | Extravío • Visitas |
| police | rooms/police.ts:88 | Huellas |
| police | rooms/police.ts:89 | Reporte · Folio 0317 • Reportes |
| police | rooms/mostrador.ts:122 | PC  534-14 • PC  598-14 |
| police | rooms/mostrador.ts:93 | POLICÍA MUNICIPAL / 0317 / Reporte / Nombre / Domicilio / Lugar / Fecha / Descripción / Firma / Copia |
| police | rooms/police.ts:178 | RECIBIDO |
| police | rooms/police.ts:186 | Policía Municipal / Folio 0317 / Copia del reporte / RECIBIDO |
| police | rooms/police.ts:211 | CH 04 |
| police | rooms/police.ts:92 | Oficial Reyes |
| police | rooms/police.ts:129 | Folios |
| police | rooms/oficina.ts:41 | Folios / 2019 – 21 • Folios / 2022 – 24 • Objetos / sin dueño |
| police | rooms/service.ts:51 | Gel antibacterial |
| police | rooms/police.ts:62 | PERDIDO / Avise aquí / USA CASCO / SE BUSCA / por robar pescado / RECOMPENSA / VECINO VIGILANTE / Objetos perdidos / Pregunte en el mostrador / Abierto 24 h |
| police | rooms/police.ts:63 | Denuncia anónima / Llama al 089 • PUERTO COLIBRÍ |
| police | rooms/details.ts:43 | SALIDA |
| police | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| police | rooms/details.ts:41 | EXTINTOR |
| police | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| police | rooms/office.ts:35 | Estamos para servirle |
| visitor-center | rooms/visitor.ts:41 | Hotel Mar / Azul / Información / Turística / Museo de la / Costa Maya / Policía / Municipal / Farmacia / del Puerto / Café / La Ceiba / La Cocina / de Lucía / Boutique / Hilos / Estética / Tijeras / Banco / del Puerto / Oficina / de Correos / Línea Clara / Renta / de autos / Gasolinera / El Faro / Las Palmas / Terminal / Palacio / Municipal / El Muelle / Aeropuerto / Mercado / Municipal / Clínica / Familiar / Gimnasio / Colibrí / Brotecito / Cantina / La Buchaca / Zócalo / Avenida Juárez / Malecón / Mar Caribe / Puerto Colibrí / Información Turística |
| visitor-center | rooms/office.ts:35 | ¡Bienvenidos a Puerto Colibrí! • ¡Disfrute su paseo! |
| visitor-center | rooms/visitor.ts:44 | Cenotes / agua dulce y fresca • Ruinas / un templo frente al mar • Playas / arena blanca, agua tibia • Zócalo / tianguis los sábados |
| visitor-center | rooms/visitor.ts:45 | Hotel Mar / Azul / Información / Turística / Museo de la / Costa Maya / Policía / Municipal / Farmacia / del Puerto / Café / La Ceiba / La Cocina / de Lucía / Boutique / Hilos / Estética / Tijeras / Banco / del Puerto / Oficina / de Correos / Línea Clara / Renta / de autos / Gasolinera / El Faro / Las Palmas / Terminal / Palacio / Municipal / El Muelle / Aeropuerto / Mercado / Municipal / Clínica / Familiar / Gimnasio / Colibrí / Brotecito / Cantina / La Buchaca / Zócalo / Avenida Juárez / Malecón / Mar Caribe / Puerto Colibrí / Usted está aquí: Información |
| visitor-center | rooms/visitor.ts:46 | Música en vivo en el zócalo / viernes, 8 p. m. · ¡gratis! |
| visitor-center | rooms/office.ts:106 | Lluvia / Variable / Bueno |
| visitor-center | rooms/details.ts:80 | Información / 2 × Postal / $30 / 1 × Mapa / $0 / 1 × Alebrije / $180 / COBRAR |
| visitor-center | rooms/details.ts:84 | Mapa / Escanéame |
| visitor-center | rooms/details.ts:72 | ¡Gracias! • Mapas gratis • Alebrijes / $180 • Vainilla / $95 • Camisetas / $220 |
| visitor-center | rooms/visitor.ts:99 | Café • Museo • Mercado • Hotel • Farmacia • Banco • Policía • Autobuses • El Muelle • Clínica • Aeropuerto • ¡Aquí! |
| visitor-center | rooms/visitor.ts:110 | Puerto Colibrí · escala 1 : 134 |
| visitor-center | rooms/visitor.ts:51 | Cenotes / Puerto Colibrí • Playas / Puerto Colibrí • Ruinas / Puerto Colibrí • Buceo / Puerto Colibrí • Museo / Puerto Colibrí • Comida / Puerto Colibrí • Aves / Puerto Colibrí • Para llegar / Colectivo / en la carretera / Taxi / en el zócalo / Autobús / en la terminal / A pie / 15 minutos al faro / Pregunte: con gusto le ayudamos |
| visitor-center | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| visitor-center | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| visitor-center | rooms/details.ts:41 | EXTINTOR |
| visitor-center | rooms/details.ts:67 | Kayak / usado • Factura • Cuarto / en renta |
| visitor-center | rooms/office.ts:38 | Lleve los que guste • Recuerdos |
| visitor-center | rooms/visitor.ts:126 | P / U / E / R / T / O / C / O / L / I / B / R / Í |
| visitor-center | rooms/visitor.ts:53 | ¿Mande? / ¿Me lo puede repetir? / Más despacio, por favor / ¿Cómo se escribe? / ¿Me lo escribe? / Aquí preguntar es gratis |
| visitor-center | rooms/details.ts:43 | SALIDA |
| visitor-center | rooms/house.ts:55 | Ayer / Hoy en el mar / Marea alta 11:20 / Agua 27 °C / Viento suave / Lancha a los cenotes 10 h / Sol: 7:00 a 18:10 |
| library | rooms/biblioteca.ts:127 | NOVELA • POESÍA • HISTORIA • VIAJES • NATURALEZA • NIÑOS |
| library | rooms/biblioteca.ts:138 | RECIÉN LLEGADOS |
| library | rooms/libros.ts:83 | Ritmo / música de la costa • SABOR / 20 recetas de verano • El Colibrí / noticias del puerto • Patio / casas y jardines • La casa / del manglar / R. Obregón Luz • Mareas / Inés Carrillo Pat • Cuentos para / el viaje / varios autores • Poemas del / patio / J. Canul • Mujer de Sol / moda ligera • Mar Abierto / guía de playas |
| library | rooms/libros.ts:93 | Aves de la selva / 86 • El Colibrí / 87 |
| library | rooms/biblioteca.ts:157 | PRÉSTAMO Y DEVOLUCIÓN |
| library | rooms/biblioteca.ts:119 | Silencio, / estamos soñando |
| library | rooms/biblioteca.ts:72 | COSTA DE PUERTO COLIBRÍ / Mar Caribe / Isla del Faro / Selva |
| library | rooms/biblioteca.ts:89 | por acomodar |
| library | rooms/biblioteca.ts:108 | Hora del / cuento / Sábados, 11:00 / Para niños / de 4 a 9 años / Entrada libre • Club de / lectura / Jueves, 18:30 / Este mes: / cuentos del mar • Horario / Lun.–vie. 9–19 h / Sáb. 10–14 h / Dom. cerrado • Se busca / Gato gris / Se llama Bigotes / Calle 12 • Clases de guitarra / Don Chucho / martes y jueves • Donación / de libros / Se reciben aquí / todo el año • Bicicleta en venta / Casi nueva / Pregunte por Lola • Reglamento / 1. Hable bajito / 2. Cuide los libros / 3. Devuélvalos / a tiempo |
| library | rooms/biblioteca.ts:77 | Quien lee viaja sin maleta |
| town-hall | rooms/office.ts:35 | PALACIO MUNICIPAL • ¡Buen viaje! |
| town-hall | rooms/oficina.ts:38 | Contratos / 2017 • Nóminas / 2012 • Permisos / 2010 • Nóminas / 2015 • Licencias / 2009 • Actas / 2014 • Oficios / 2022 • Oficios / 2009 • Licencias / 2022 • Obras / 2009 • Actas / 2023 • Archivo / 2021 • Cabildo / 2017 • Archivo / 2012 • Nóminas / 2021 • Contratos / 2009 • Oficios / 2010 • Licencias / 2011 • Cabildo / 2014 • Permisos / 2021 • Obras / 2016 • Contratos / 2025 • Predial / 2013 • Licencias / 2023 • Actas / 2015 • Obras / 2015 • Predial / 2009 • Cabildo / 2016 • Permisos / 2022 • Permisos / 2024 • Contratos / 2016 • Cabildo / 2010 • Obras / 2018 |
| town-hall | rooms/oficina.ts:41 | Formatos / en blanco • Sobres • Actas / 1998 – 2003 • Catastro / 1974 – 81 • Catastro / 1982 – 90 • Por ordenar • Predial / 2004 • Predial / 2005 • Panteón • Fiestas / patronales • Varios |
| town-hall | rooms/townhall.ts:84 | PASAPORTE / Puerto Colibrí / Nombre / Idioma / Destino / Español / Puerto Colibrí / P<COLIBRI<<<<<<<<<<<<<<<<<<<< • SELLOS / C / A / F / É / L / A / C / E / I / B / A / P / U / E / R / T / O / C / O / L / I / B / R / Í / P / L / A / Y / A / P / U / E / R / T / O / C / O / L / I / B / R / Í / M / U / S / E / O / P / U / E / R / T / O / C / O / L / I / B / R / Í |
| town-hall | rooms/townhall.ts:88 | Abrir el pasaporte / Open passport |
| town-hall | rooms/oficina.ts:60 | Puerto Colibrí / PASAPORTE |
| town-hall | rooms/oficina.ts:66 | Recibidos |
| town-hall | rooms/townhall.ts:90 | Solicitud de pasaporte |
| town-hall | rooms/townhall.ts:97 | Trámites |
| town-hall | rooms/office.ts:38 | Foto para pasaporte • Registro Civil • Los sellos de la ciudad |
| town-hall | rooms/office.ts:106 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 |
| town-hall | rooms/details.ts:45 | RUTA DE EVACUACIÓN / Usted está aquí / Ruta de salida / Extintor / No corra · No grite / Emergencias: 911 |
| town-hall | rooms/details.ts:67 | Traiga dos / fotos • Factura |
| town-hall | rooms/details.ts:40 | EXTINTOR / PQS · 6 kg / 1 / 2 / 3 |
| town-hall | rooms/details.ts:41 | EXTINTOR |
| town-hall | rooms/townhall.ts:59 | C / A / F / É / L / A / C / E / I / B / A / P / U / E / R / T / O / C / O / L / I / B / R / Í • P / L / A / Y / A / P / U / E / R / T / O / C / O / L / I / B / R / Í • M / U / S / E / O / P / U / E / R / T / O / C / O / L / I / B / R / Í • C / E / N / O / T / E / P / U / E / R / T / O / C / O / L / I / B / R / Í • R / U / I / N / A / S / P / U / E / R / T / O / C / O / L / I / B / R / Í • E / L / F / A / R / O / P / U / E / R / T / O / C / O / L / I / B / R / Í |
| town-hall | rooms/details.ts:43 | SALIDA |
| arcade road | games/arcade-things.ts:195 | CARRETERA • DEL DESIERTO • 1 JUGADOR • ¡A MANEJAR! • JUEGOS DEL PUEBLO • Manejar un taxi • Mar abierto • Clase de surf • Paseo fotográfico • RÉCORD  1 • ¡NUEVO RÉCORD! • 10 m • 37 km/h • ¡ARRANCA! |
| arcade road | games/arcade-things.ts:125 | CARRETERA • del Desierto |
| arcade billiards | games/arcade-things.ts:215 | 8 |
| arcade billiards | games/arcade-things.ts:195 | BILLAR • 1 JUGADOR • ¡A JUGAR! • JUEGOS DEL PUEBLO • Lotería • Trabajar un turno en el café • Entrenamiento en el gimnasio • Juego de pelota en la alberca • PARTIDAS  1 • ¡NUEVO RÉCORD! |
| arcade billiards | games/arcade-things.ts:69 | 8 |
| arcade billiards | games/arcade-things.ts:125 | BILLAR |
| cars | cars/pictures.ts:19 | 0 • 20 • 40 • 60 • 80 • 100 • 120 • 140 • 160 • V • ½ • LL • 180 • 1 • 2 • 3 • 4 • 5 • 6 • 7 • C • H |
| cars | cars/pictures.ts:20 | km/h • GASOLINA • AGUA °C • x1000 |
| cars | cars/pictures.ts:26 | 87 412 |
| cars | cars/pictures.ts:29 | 54 • 60 • 70 • 80 • 100 • 130 • 160 |
| cars | cars/pictures.ts:34 | PUERTO COLIBRÍ • Mar Caribe • Cenotes |
| cars | cars/pictures.ts:35 | Caleta |
| cars | cars/pictures.ts:36 | Bahía • Brisa • Manglar • Costeña • Bodega • GARZA |
| cars | cars/pictures.ts:37 | Costa Colibrí |
| cars | cars/pictures.ts:38 | TAXI • SITIO AEROPUERTO · PUERTO COLIBRÍ |
| cars | cars/pictures.ts:39 | 0 • 1 • 2 • 3 • 4 • 5 • 6 • 7 • 8 • 9 |
| cars | cars/pictures.ts:40 | POLICÍA MUNICIPAL |
| cars | cars/pictures.ts:41 | COLECTIVOS DEL CARIBE • Centro · Playa · Muelle · Cenotes |
| cars | cars/pictures.ts:42 | La Ola Fría • HIELO · REFRESCOS · MARISCOS • Reparto en Puerto Colibrí |
| cars | cars/pictures.ts:45 | 185/65 R15 • 215/70 R16 • 245/70 R19 • RADIAL |
| cars | cars/pictures.ts:47 | TAXI |
| cars | cars/pictures.ts:48 | CENTRO · PLAYA • RUTA 5  MUELLE |
| cars | cars/pictures.ts:49 | AMBULANCIA • BOMBEROS • LIMPIA PÚBLICA |
| cars | cars/pictures.ts:56 | PUERTO COLIBRÍ • DVM-159-K • COSTA DEL CARIBE · MÉXICO • VMJ-432-J • WZX-152-V • WEX-901-A • LAR-342-N • NTR-650-F • MEF-488-K • RJA-690-P • FZR-311-J • NTS-752-X • MLR-640-X • LLH-846-L • FLJ-702-C • KPF-497-E • CRU-731-T • NUB-288-P • DXE-641-S • FYE-584-P • LKF-952-S • TZB-897-V • YUW-241-Y • PCU-232-G • ZPN-299-G • FAZ-526-A • DNM-820-V • AHM-205-W • HAD-318-Y • XVS-515-J • FXS-451-U • NMW-351-V • LXF-191-K • NES-850-K |
| cenote | west/hut.ts:89 | ¡Hay peces! |
| cenote | west/hut.ts:90 | ENTRADA • Adultos • $120 • Niños • $60 • Chaleco • $40 • Visor • $50 |
| cenote | west/hut.ts:88 | Cenote Ka'an • Nado · Snorkel · Entrada |
| outskirts | far/sheets.ts:56 | Abarrotes Lupita • Tortillería La Espiga • Ferretería El Tornillo • Taller Hermanos Chan • Panadería Doña Mari • Vulcanizadora 24 h • Papelería Arcoíris • Pollos Asados Kiko • Lavandería Burbuja • Refaccionaria Pech • Frutas y Verduras • Lonchería Mi Ranchito • Minisúper Caracol • Materiales El Muro • Agua Purificada • Estética Karla |

## Other props and changing labels

I checked the remaining paint calls directly, including labels that appear only during an action. This table includes the possible guestbook entries and the unused drawing of page 63. The cast entries record what is on the existing badges, drawn by `cast/prints.ts:18,20`. I left the cast untouched.

The town name comes from `src/game/Game.ts:4086,4089`, the road from `src/editions/es/content/road.ts:6`, and the setting from `src/editions/es/ui/strings.ts:925`. The milk labels strip “leche de” or “leche” from the menu (`games/barista.ts:57`, `src/editions/es/content/cafe-menu.ts:54–58`). The price comes from `games/barista.ts:230`. The arcade counters use the player's numbers where the table says n. In the main inventory the arcade example uses a record of 1 and one second of driving at unit speed.

| Place | Source | Words |
|---|---|---|
| Arrival screen | veil.ts:29 | Puerto Colibrí |
| Square, band | band.ts:77 | Marimba Colibrí |
| Palacio Municipal and bus station exteriors | town/signs.ts:33–35 | 12, 1–11 • hands at 15:42 |
| Wall clocks | rooms/office.ts:108 | 15:42 on the unnumbered face |
| Palacio Municipal | rooms/townhall.ts:129 | 1–12 • hands at 15:42 |
| Coach hall | rooms/station.ts:235 | 15:42 on the dial |
| Taxi roof | street.ts:258 | TAXI |
| Airport taxi | taxi.ts:145–147 | PUERTO COLIBRÍ / A·027·PC • TAXI 027 / SITIO AEROPUERTO · PUERTO COLIBRÍ • TAXI |
| Road out of town | drive/lift.ts:111 | Carretera del Desierto |
| Hulls | sea/boats.ts:100,103 | Lupita / QR-0417 • La Güera / QR-1130 • Doña Chelo / QR-0082 • El Pelícano / QR-0951 • Brisa / QR-0733 • Mi Rosalba / QR-1206 • Marea Alta / QR-0268 • Tres Hermanos / QR-0549 |
| Surfboards | surf/boards.ts:47 | La Ola |
| Cenote trail | west/ends.ts:28 | Mirador · Cenote Ka'an |
| Ruins | west/site.ts:61 | Zona Arqueológica / Ruinas mayas · Templo del Mar • Estela 1 / Piedra labrada • Suba con cuidado / Escalones altos |
| Summit book, possible entries | west/ruins.ts:60–61 | ¡Qué vista! • Volveremos. • Gracias, don Efraín • Desde Oaxaca, con cariño • El mar, el viento, Pepe • 24 escalones, los conté • Una tarde perfecta • Ana y Luis • Familia Pech • Mérida, Yucatán • Precioso todo |
| Desert race | desert/gates.ts:133 | META • PUNTO DE CONTROL |
| Desert roadside | desert/things.ts:47 | RUTA / 47 |
| Desert roadside | desert/things.ts:48 | NO TIRE BASURA / cuide el desierto |
| Desert roadside | desert/things.ts:49 | MOTEL / La Luna / 24 h · agua caliente |
| Desert roadside | desert/things.ts:50 | TACOS / Doña Chelo |
| Desert roadside | desert/things.ts:51 | AGUA FRESCA / Rancho El Mezquite / Todos los días |
| Desert roadside | desert/things.ts:52 | San Isidro ↑ / La Paloma ↑ |
| Cabinet art | games/arcade-things.ts:69,91 | 8 • Maquinitas |
| Cabinet controls | games/arcade-things.ts:96–97 | ARRANQUE / 1.ª / 2.ª • TIRO / EFECTO / 1 JUGADOR |
| Instructions | games/arcade-things.ts:113–114 | CÓMO JUGAR / RUTA • CÓMO JUGAR / TIRO |
| Cabinet service and coins | games/arcade-things.ts:117,120 | Taller El Chispazo / Maquinitas y rocolas • MONEDAS DE $5 |
| Arcade counter formats | games/arcade-things.ts:221–222,230 | RÉCORD n • PARTIDAS n • n m • n km/h |
| Café cups | games/barista-things.ts:83 | La Ceiba |
| Café milk labels | games/barista-things.ts:82,122 | entera • deslactosada • avena • almendra |
| Café prices | games/barista-things.ts:133 | $0 • order total in pesos, two decimal places when there are centavos |
| Pool balls and score | games/billiards-things.ts:56,168 | 1–15 • +1 |
| Cinema exit | games/cinema.ts:77 | SALIDA |
| Lotería table | games/loteria.ts:37,78 | 1–54 • LOTERÍA / ¡Corre y se va! |
| Reading chair | games/reading.ts:21,28–32 | La mañana en que llegó el barco, nadie esperaba noticias. Sin embargo, todos bajaron al muelle con el café todavía en la mano. El mar estaba quieto como un espejo y se oían los remos desde lejos. / 60 |
| Reading chair | games/reading.ts:22,28–32 | La abuela miró el agua. Me contó que, de niña, se sentaba en ese mismo sitio a ver pasar los barcos. Entonces dijo que un viaje empieza mucho antes de la primera ola. / 61 |
| Reading chair | games/reading.ts:23,28–32 | Capítulo cinco / Esa tarde saqué del cajón el mapa de la abuela. Había una raya azul que salía de nuestro pueblo y cruzaba el mar hasta una isla sin nombre. / 62 |
| Reading chair | games/reading.ts:24,28–32 | Seguí la raya con el dedo. Al otro lado de la isla, donde el papel ya estaba casi transparente de tanto doblarlo, encontré un punto rojo y, a su lado, una fecha. / 63 |
| Settings | ui/steps.ts:6,9–10 | Graphics / Automatic / Full / Middle / Light • Your choice. “Automatic” follows your computer. • Now: full [or middle or light]. It follows your computer. |
| Boutique, badge | cast/people.ts:84 | Valeria |
| Pharmacy, badge | cast/people.ts:88 | Héctor |
| Bank, badge | cast/people.ts:91 | Ricardo |
| Correos, badge | cast/people.ts:94 | Gloria |
| Hotel, badge | cast/people.ts:97 | Fernanda |
| Museum, badge | cast/people.ts:103 | Iván |
| Bus terminal, badge | cast/people.ts:106 | Raúl |
| Baggage desk, badge | cast/people.ts:109 | Itzel |
| Check-in, badge | cast/people.ts:112 | Emilio |
| Gate, badge | cast/people.ts:115 | Daniela |
| Car rental, badge | cast/people.ts:118 | Andrés |
| Tienda, badge | cast/people.ts:121 | Paco |
| Police, badge | cast/people.ts:124 | Reyes |
| Office, badge | cast/people.ts:150 | Elena |
| City bus, badge | cast/people.ts:167 | Ana |
| Immigration, badge | cast/people.ts:171 | Ramírez |
| Security, badge | cast/people.ts:174 | Torres |
| Office, badge | cast/people.ts:189 | María |
| Marketing, badge | cast/people.ts:192 | Vanessa |
| Clinic, badge | cast/people.ts:198 | Herrera |
| Gym, badge | cast/people.ts:201 | Mónica |
| Customs, badge | cast/people.ts:207 | Medina |

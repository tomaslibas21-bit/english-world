no new light

# Puerto Colibrí in Lithuanian · lt-read

Round 2, starting at realistic-sample 44a57e0fd with texts-puerto-colibri 9bf97da26 merged first.
I took the new brief's polite address to supersede the November note about *tu* for this learner interface.
Quoted speech, Spanish names and town signs stay in character. No edits to conversation tables.
I am checking the real Vite game with es / lt / cinematic in Chromium at 360×740 touch and 1280×720 desktop.

## Repairs

- **Lotería.** The active shout button inherited brown on red (1.96 to 1) from a more specific general button rule. src/game/real/ui/look.css restores the intended cream foreground. On both boards the enabled button now measures 6.95 to 1, with “Šaukite „¡Lotería!“” on 1 line. The film board still dims disabled buttons during the first announcement. src/editions/es-lt/ui/strings.ts now gives polite directions for all 3 rounds. src/ui/Loteria.tsx uses the existing L("Tarpas") instead of a hard-coded “Space”. I checked the opening and several draws at both widths and tried “Tarpas / Enter” in the keyboard strip.

- **Almost invisible question and Spanish sentence at the talking stone.** In the first cavern, open a stone and choose “Rodyti žodžius”. Both widths inherited the dark backdrop’s pale foreground on cream paper. Computed contrast for the heading and target was only 1.06 to 1 (#f8f1e3 on #fff7e7). src/game/real/ui/look.css now sets the glyph card’s own color from its existing ink variable. I reopened the third stone with the sentence visible on both screens. Both readings are now 13.17 to 1 (#252d30 on #fff7e7). I also allowed the Lithuanian portrait card to grow. Its 476px of content had been squeezed into 444px, showing only half of “Pasakykite garsiai”. That button now fits without scrolling. Longer cards can still scroll.

- **Cave directions.** “La Sala del Ag…” lost its ending in the folded 360px card, “Pasikalbėk” broke before its final k, and the round 1280px map clipped both ends of “Gruta de los Aluxes”. In src/game/real/ui/look.css I let the chamber name and the 2 guide buttons wrap and inset the map caption. src/editions/es-lt/ui/strings.ts now uses “Pokalbis – Kin” so an uninflected proper name works, and polite directions. The first chamber now shows “La Sala del Agua” in full, even folded. Both maps and directions checked visually. I opened the first 2 talking stones, revealed words and tried wrong and right answers. The second showed “Pasirinkite reikšmę”.

- **Renata’s camera hid the clue.** Close the photo book and aim from the plaza. On the phone “Estás lejos. Acércate.” and its Lithuanian started at y=504, under the shutter and album (502–546). The film hint started 18px below a frame that reserves only 16px there. In src/game/real/ui/look.css the portrait Lithuanian hint now sits along the lower edge of the finder, with room for both languages. I saw the whole hint above the buttons at 320×640, 360×740 and 390×844. At 360 it ended at 492, leaving a 10px gap. Desktop was already clear (614 to 625) and is unchanged. The separate directions card scrolls to the rest of the text.

- **Unreadable action on the round phone button.** At Café La Ceiba the ends of “prekystalio” disappeared against the street. Hud.tsx uses each game's start label directly. I measured the corners of the line boxes relative to the center of the 92px button. The café and gym reached 57 and 49px from center, over the 46px radius. The other 4 checked (taxi, pool, billiards, surf) stayed within 41px. “Ruošti kavą” in src/editions/es-lt/ui/strings.ts reaches 33px, “Treniruotė” in src/editions/es-lt/content/gym-entry.ts reaches 41px. Both fit. I also checked the new café prompt visually on phone and desktop and made the shared reply instructions polite.

- **Billiards power control.** On a 360px phone the 41px box left too little room for a 44px slider plus padding and borders. The slider protruded by 10px, pushing “Jėga” right up against the edge. In src/game/real/ui/look.css the Lithuanian control on small screens now allows the slider and its borders without side padding. I chose solids and checked the opening shot again. Zero overflow, centered label and 44px track. The 1280px version keeps its original size.

- **Task cut off at “Darbo reikalais ar poi…”** (collapsed card above the café). I tried the 66 titles in es-lt/content/situations/meta.gen.ts one by one in the same live card, measuring the title and both card rectangles. At 360px, 23 titles ran past the available width. The card extended 10px behind the location. At 1280px one title still did not fit (“Gal pasidalykime kainų skirtumą perpus?”). src/game/real/ui/look.css now lets Lithuanian titles wrap and makes room for the wider indoor map in the film look. All 66 fit at 320, 360, 390, 430, 960, 1280 and 1440px. Minimum gap on the phones was 8px.

- **First reply on a phone.** After permission denial in the Andrea call, “Atsakyti balsu” and the explanation took 149px of height and left just 51px for examples. In src/editions/es-lt/ui/strings.ts “Kalbėti” and “Reikia leidimo” bring the bar down to 94px and give the examples 80px. The first row now shows Spanish, IPA and Lithuanian together. Desktop keeps its 66px bar. Both still scroll to more answers. The guide and settings referred to “Daugiau frazių”, but the actual control reads “Daugiau variantų” (ANSWER_PANEL_V2). They now agree and explain listening, slower playback, the practice microphone, * for sentence meaning or notes, and + to save. The listening control here is a speaker, not shaped like an ear. I reopened Help, Settings and the call on both screens. I checked the polite prompts, including retry and the end card, in the dictionary too. tests/es-lt/learner.test.ts checks the input, turn and help wording. All 178 entries passed the placeholder check.

- **First steps.** The form and flight called one learner *tu*. The running tip assumed a man even after I chose Moteris. “Bristi galima tol, kol gilu” reversed the water hint. src/editions/es-lt/ui/strings.ts now uses polite address, gives short phone and keyboard directions and says “Kur giliau, imsite plaukti.” I checked the first and returning forms afresh at both widths. No horizontal overflow in either card. The 360px page scrolls to the rest of the form. All 25 changed Guide strings match their source keys. Type check produced no non-audio errors.

- **Settings in the wrong language.** src/ui/Panels.tsx printed “Cinematic” for everyone. Only the heading of the desktop graphics selector used L(). src/game/real/ui/steps.ts chose its own translations, including the awkward “Pasirinkta tavo”. The style now reads “Kaip kine”. L() supplies all 4 choices and both automatic and manual explanations. src/editions/es/ui/strings.ts preserves the English wording. tools/real/change_look.mjs and page-play.mjs accept either label. Both pass node --check. The new npx tsx tools/real/lt_read.ts checked 7 distinct graphics strings and the style against the English dictionary. It checks Lithuanian placeholders, including repeated icons, too.

## First checks

The letter and layout checks use the live DOM and the film fonts. I filled the form, chose Moteris and 3D miestas and started both games. For repeated checks I suppressed WebGL draws on this software-only machine and used the development hooks for travel and silent playback. These checks cover what one reads, not the scenery or the recordings.

- Both flight overlays fit, with the tap instruction on touch and keyboard wording on desktop. The old flight text still said “Tavo lėktuvas” and “prieik ir pasikalbėk”.

- The fresh form asks “Kaip į Tave kreiptis?” and says “Tavo vardas”. Both sizes render the Spanish greeting and Lithuanian reply, with the short “Neutro” on the phone.
- The other cinematic overlays draw the map, decorate existing words or display the town name. Startup recovery in Game.ts already uses L(). The graphics row is desktop only (real/cinematic.ts). I left the artwork and town signs alone.
- Baseline after merge: EDITION=es LEARNER=lt npx tsx tools/es-learner/check.ts fails with ERR_MODULE_NOT_FOUND. There is no check.ts in tools/es-learner on this revision. tests/es-lt/learner.test.ts checks LEARNER_MISSING and runs the simulations.

## What Maple Harbor alone offers here (comparison only)

- A course problem report inside a conversation. src/edition.ts has a reports URL, src/editions/es/edition.ts has null. Puerto needs its own course-authorized endpoint and token support before enabling the strip.
- Six rotating examples on the title screen (src/ui/Title.tsx). Puerto has just Ximena’s party. It would take five more Spanish first exchanges with Lithuanian meanings, art for the ordinary look and a rotation enabled for this edition.
- A talking self-checkout and a request for help with an unexpected item (src/content/situations/s32-supermarket.ts). Puerto’s s32-mercado teaches buying produce by weight or piece. A checkout would take a separate Spanish situation, machine voice and shop interaction.

The different x-numbers do not imply missing lessons. Pool hall, photo walk and asking the way have counterparts in x11-billar, x12-album and x13-por-donde. UI in src/ui is shared, including the answer examples, listening controls and cards. Changing a Lithuanian original here would also change Maple Harbor.

no new light

# Puerto Colibrí in Lithuanian · lt-read

Round 2, starting at realistic-sample 44a57e0fd with texts-puerto-colibri 9bf97da26 merged first.
I took the new brief's polite address to supersede the November note about *tu* for this learner interface.
Quoted speech, Spanish names and town signs stay in character. I left the conversation tables, translations of the speakers and recorded lines to their owners.
I checked the Vite game with es / lt / cinematic in Chromium at 360×740 touch and 1280×720 desktop.

## Repairs

- **Almost invisible question and Spanish sentence at the talking stone.** In the first cavern, open a stone and choose “Rodyti žodžius”. Both widths inherited the dark backdrop’s pale foreground on cream paper. Computed contrast for the heading and target was only 1.06 to 1 (#f8f1e3 on #fff7e7). src/game/real/ui/look.css now sets the glyph card’s own color from its existing ink variable. I reopened the third stone with the sentence visible on both screens. Both readings are now 13.17 to 1 (#252d30 on #fff7e7). I also allowed the Lithuanian portrait card to grow. Its 476px of content had been squeezed into 444px, showing only half of “Pasakykite garsiai”. That button now fits without scrolling. Longer cards can still scroll.

- **Task cut off at “Darbo reikalais ar poi…”** (collapsed card above the café). I tried the 66 titles in es-lt/content/situations/meta.gen.ts one by one in the same live card, measuring the title and both card rectangles. At 360px, 23 titles ran past the available width. The card extended 10px behind the location. At 1280px one title still did not fit (“Gal pasidalykime kainų skirtumą perpus?”). src/game/real/ui/look.css now lets Lithuanian titles wrap and makes room for the wider indoor map in the film look. All 66 fit at 320, 360, 390, 430, 960, 1280 and 1440px. Minimum gap on the phones was 8px.

- **Renata’s camera hid the clue.** Close the photo book and aim from the plaza. On the phone “Estás lejos. Acércate.” and its Lithuanian started at y=504, under the shutter and album (502–546). The film hint started 18px below a frame that reserves only 16px there. In src/game/real/ui/look.css the portrait Lithuanian hint now sits along the lower edge of the finder, with room for both languages. I saw the whole hint above the buttons at 320×640, 360×740 and 390×844. At 360 it ended at 492, leaving a 10px gap. Desktop was already clear (614 to 625) and is unchanged. The separate directions card scrolls to the rest of the text.

- **First reply on a phone.** After permission denial in the Andrea call, “Atsakyti balsu” and the explanation took 149px of height and left just 51px for examples. In src/editions/es-lt/ui/strings.ts “Kalbėti” and “Reikia leidimo” bring the bar down to 94px and give the examples 80px. The first row now shows Spanish, IPA and Lithuanian together. Desktop keeps its 66px bar. Both still scroll to more answers. The guide and settings referred to “Daugiau frazių”, but the actual control reads “Daugiau variantų” (ANSWER_PANEL_V2). They now agree and explain listening, slower playback, the practice microphone, * for sentence meaning or notes, and + to save. The listening control here is a speaker. I reopened Help, Settings and the call on both screens. I checked the polite prompts, including retry and the end card, in the dictionary too. tests/es-lt/learner.test.ts checks the input, turn and help wording. The translation check preserves each icon and value placeholder.

- **Unreadable action on the round phone button.** At Café La Ceiba the ends of “prekystalio” disappeared against the street. Hud.tsx uses each game's start label directly. I measured the corners of the line boxes relative to the center of the 92px button. The café and gym reached 57 and 49px from center, over the 46px radius. The other 4 checked (taxi, pool, billiards, surf) stayed within 41px. “Ruošti kavą” in src/editions/es-lt/ui/strings.ts reaches 33px, “Treniruotė” on the touch action in src/ui/Hud.tsx reaches 41px. Both fit. I also checked the new café prompt visually on phone and desktop and made the shared reply instructions polite.

- **Lotería.** The active shout button inherited brown on red (1.96 to 1) from a more specific general button rule. src/game/real/ui/look.css restores the intended cream foreground. On both boards the enabled button now measures 6.95 to 1, with the Lithuanian call to shout on 1 line. The film board still dims disabled buttons during the first announcement. src/editions/es-lt/ui/strings.ts now gives polite directions for all 3 rounds. src/ui/Loteria.tsx uses the existing L("Tarpas") instead of a hard-coded “Space”. I checked the opening and several draws at both widths and tried “Tarpas / Enter” in the keyboard strip.

- **Cave directions.** “La Sala del Ag…” lost its ending in the folded 360px card, “Pasikalbėk” broke before its final k, and the round 1280px map clipped both ends of “Gruta de los Aluxes”. In src/game/real/ui/look.css I let the chamber name and the 2 guide buttons wrap and inset the map caption. src/editions/es-lt/ui/strings.ts now uses “Pokalbis – Kin” so an uninflected proper name works, and polite directions. The first chamber now shows “La Sala del Agua” in full, even folded. Both maps and directions checked visually. I opened the first 2 talking stones, revealed words and tried wrong and right answers. The second showed “Pasirinkite reikšmę”.

- **Directions ran off the road and out of the boat.** On the 360px screen, enter the desert on foot with W and take a lift. Both ends of the steering help fell outside the screen. In src/game/real/ui/look.css it now wraps like the sea keyboard help. It takes 2 lines at 360, 1 at 1280. With touch active on the boat, “Laikyk ↑, kad greitėtum” overran the 84px line above the joystick by 31px. src/editions/es-lt/content/word-ride.ts uses “↑ Greitėti” and “↓ Į krantą” with a separate hold instruction on the button. I drove through both rule screens and checked both inputs. No overflow now. tests/word-ride-controls.test.ts checks the 3 touch strings through the Lithuanian test wrapper. In src/editions/es-lt/ui/strings.ts I removed the old *tu* overrides on both games, taxi, street, praise, photo and retry. I tried the new map key in the live info box too. It fits in 298px and 421px.

- **Billiards power control.** On a 360px phone the 41px box left too little room for a 44px slider plus padding and borders. The slider protruded by 10px, pushing “Jėga” right up against the edge. In src/game/real/ui/look.css the Lithuanian control on small screens now allows the slider and its borders without side padding. I chose solids and checked the opening shot again. Zero overflow, centered label and 44px track. The 1280px version keeps its original size.

- **Settings in the wrong language.** src/ui/Panels.tsx printed “Cinematic” for everyone. Only the heading of the desktop graphics selector used L(). src/game/real/ui/steps.ts chose its own translations, including the awkward “Pasirinkta tavo”. The style now reads “Kaip kine”. L() supplies all 4 choices and both automatic and manual explanations. src/editions/es/ui/strings.ts preserves the English wording. tools/real/change_look.mjs and page-play.mjs accept either label. Both pass node --check. The new npx tsx tools/real/lt_read.ts checked 7 distinct graphics strings and the style against the English dictionary. It checks Lithuanian placeholders, including repeated icons, too.

- **First steps.** The form and flight called one learner *tu*. The running tip assumed a man even after I chose Moteris. “Bristi galima tol, kol gilu” reversed the water hint. src/editions/es-lt/ui/strings.ts now uses polite address, gives short phone and keyboard directions and says “Kur giliau, imsite plaukti.” I checked the first and returning forms afresh at both widths. No horizontal overflow in either card. The 360px page scrolls to the rest of the form. All 25 changed Guide strings match their source keys. Type check produced no non-audio errors.

- **Finding the next situation and saving a phrase.** The list opened with “Pasirink situaciją”. Some alternate help paths still referred to “Tavo eilė” and “Mano kortelės”. The phone and keyboard instructions in src/editions/es-lt/ui/strings.ts now use the same polite wording as the conversation and “Išsaugotos kortelės” in the notebook. I reopened the list and the notebook with saved cards on both screens. “Situacijos · 2/51”, the full instruction, 4 cards on touch (3 on desktop), 3 practised phrases and 5 souvenirs all fit.

- **A microphone sounded compulsory on the surf board.** The opening promised only voice, but Surf.tsx also lets the learner choose. I tried the beginner lesson, then reopened the new directions including both options. The choice panel fit on both screens (body text contrast 7.62 to 1). src/editions/es-lt/ui/strings.ts now uses polite movement and answer cues, pool and billiards prompts. I took the gym instructions and encouragement from Maple Harbor. The display versions are in src/editions/es-lt/ui/strings.ts. I tried the gym instructions at both widths. Neither overflowed.

- **Calls and reminders.** Phone tasks mixed “tavo” and “turėjote” and spelled out times next to clock times. The voicemail and four reminders now use short polite sentences and digits in src/editions/es-lt/ui/strings.ts. The flood prompt keeps the distinction between *tú* and *usted*. I checked the phone lists again and ran the invitation through the edition loader. The place actually returned for kiosco is “prie pavėsinės aikštėje” in src/editions/es/content/phoneCalls.ts. tests/es-lt/phone.test.ts checks this full title and the updated reminders. Its separate gloss assertions stay as written. Situations named “Ar tu laisva penktadienį?” and “Tavo mikrofonas išjungtas!” are quoted lesson titles.

- **Fast steering.** The free-ride brake switched from “STOP” to the English “DRIFT” at speed. I set the phone HUD to the fast taxi state and measured the text at 45px. “SLYSTI” is 51px wide in the 74px button. src/ui/Hud.tsx now gets the fast label from L(). src/editions/es/ui/strings.ts preserves “DRIFT” in English and src/editions/es-lt/ui/strings.ts supplies both Lithuanian forms and polite directions for driving, swimming and the way into the caves. “STOP” is also the Lithuanian road sign and appears in the instructions. I kept it.

- **Karaoke and radio.** “Sek”, “dainuok” and “Girdžiu tave!” still addressed the singer informally. I updated the 3 sets of directions, the microphone and the radio prompts in src/editions/es-lt/ui/strings.ts. tests/es/karaoke-stage.test.ts checks the two changed help strings it renders. The checkout has no active catalogue, so I mounted the actual KaraokePicker in the film look with only the SG01 metadata from the existing test fixture. Checked the list and 3 practice choices on both screens. On 360px the longer hint takes 2 lines. On 1280px it takes 1. The desktop cover wrapper has 4px extra height in the DOM but the whole title is visible. No music was played.

- **Gym content parity.** The first implementation changed the compact gym module and broke its contract with the s35 lesson. I moved the 5 display forms to src/editions/es-lt/ui/strings.ts. Only the touch action in src/ui/Hud.tsx and the instructions and feedback in src/ui/Gym.tsx now pass these through L(). The same short action fits on the phone and the full invitation remains elsewhere. Verified all 5 strings with the edition loader. The 2 compact files are byte-identical to the merged sources and the parity test is intact.

- **Exact wording in shared tests.** The first full run with my edits still expected “Tu”, “Sveikas sugrįžęs” and the familiar word-game choices. tests/es/radio-scenes-ui.test.ts, tests/learner-name.test.ts and tests/es/phrase-game-play.test.ts now assert the new Lithuanian strings for Puerto only. I checked the greeting in Chromium and the literal gate, map and radio wording through tools/edition-hook.mjs. The English and Maple expectations stay as before.

## Exceptions and risks

- The learner checks flagged 8 missing lesson lookups and 17 missing street translations. The appendix identifies every English source string for the table owners, including the talking stones and the two billiards announcements. I left these translations alone.
- The linked node_modules installation produced a Vite warning about a Nunito fallback file outside its serving list. The film face is Atkinson Next. Its Latin, extended and digit fonts live in public/real/fonts and the measurements here are specific to the tested look.

- My English inventory for the running learner interface was “Cinematic”, “Space” in Lotería and the fast “DRIFT” caption. All 3 have Lithuanian equivalents now. I left physical key names Enter, Esc and Shift, letter shortcuts including WASD, STOP, IPA, JSON, software names and the Spanish signs. LR means “Lengvas režimas”. The name Neutro belongs to the Spanish variety. “Man” in the passport dialogue is Lithuanian. I compared visible text and labels against the English dictionary as a second check.
- I also found a separate English-only demonstration in real-page.html and src/game/real/sample/page.ts. Its Man/Woman, Computer/Phone, Go to…, Sound on, frame counter, Talk to Don Rigo, Hear it again, Back to the street, movement hints, loading steps, failure notice and English translations do not use L(). That page declares lang=en. It is not served as the learner game at /?style=cinematic. I left it alone. The real game’s style and graphics choices were the independent words I found in its cinematic UI.
- The library door did not exist in this run. src/editions/es/content/library.ts requires a configured sm-lt book source. I could not exercise the reading chair. Its dormant labels “Rinkis knygą”, “Prisėsk paskaityti”, “Atsistok” would need the same polite treatment if enabled. No fishing game was offered. The café karaoke picker was a separate fixture check, as above.
- I did not classify every scrollWidth difference as a clipped word. The 44px hit area around * projects beyond the printed word in the call and in a street reply (7px for “Lo siento…”). Similar extra area appeared in the photo book and on the picture toggle. The star and words I saw were legible. The map uses a larger drawing under a circular mask. The folded toolbar and its badges extend outside the row by design. “El violoncello” in Lotería used 3px of the picture’s height but its caption still fit. I left the artwork alone.
- No edits to scenario titles, their task text or word-by-word lines. Some still use informal verbs, e.g. “Pasakyk, kodėl atvykai” or “Pakviesk ją į koncertą”. Quoted prompts and replies may use either form. An encounter in Spanish is allowed to be informal even when the interface uses Jūs.
- Recording delivery and speech accuracy were outside this reading check. On the machine without recordings I used silent playback stand-ins, tested permission denial and typed replies. I used the game’s development hooks for travel, progress and starting modes. I suppressed GPU draws for repeated reading checks. To compare fixes without resetting play, I reloaded the dictionary, tried the new CSS in place and measured some labels in the live buttons. Menu-only checks included mounting Arcade with the active store and KaraokePicker with the repository fixture. These are checks of layout and UI copy, not a graphics or audio sign-off.

## What read well

- I filled out the title form as Astra, chose Moteris and the 3D city, followed the flight and landed at the airport. I answered Oficial Ramírez with “Aquí tiene.” and “Adiós.” Both flight overlays fit. The compact screen offered touch instructions and the wide one keyboard instructions. Spanish, IPA, word meanings, the full sentence and the separate replay and slower buttons were distinguishable. The end card had room for the phrase, play and save buttons, Tęsti, Kita situacija, Dar kartą and Visos situacijos.
- I opened the task journal, situation list, map, settings, help, phone, phone booth and notebook. I tried Andrea’s call, a passer-by asking about a colectivo and a street seller with a hammock. I reopened the notebook after playing, turned over a saved card and read the answer and review choices. The phrases, translation and pronunciation stayed in the card on both screens. I kept Maple Harbor’s short “Puiku!” and “Beveik!” and the distinction between listening to an example and speaking it for practice. The ear function here uses a speaker symbol. The tortoise slows the voice.
- The arcade catalogue and expanded game entry, café order, gym mat, billiards choice and opening shot, taxi fare and first direction, cinema controls, pool throw, surf picker and beginner cue, photo album, Lotería, road lift and choice screen, sea choice screen, cave card and talking stones were all inspected at 360×740 and 1280×720. After loading x14-cenote I also read Inés’s introduction, the fish question and both replies. The captions and exit fitted. Some games explain play as it starts, without a separate rules page.

## Checks

- The required EDITION=es LEARNER=lt npx tsx tools/es-learner/check.ts returned ERR_MODULE_NOT_FOUND on both the merge and this branch. I compared the two logs. They were identical. The file is absent from the source tree. I used the edition loader for direct checks and the repository’s learner suite for coverage.
- npx tsx tools/real/lt_read.ts verified 323 Lithuanian entries for matching substitutions, 7 distinct graphics strings and the style choice. node --check passed on both changed support scripts. git diff --check passed. Relative to the merged sources the 9 changed runtime files grew by 32687 bytes, or 9152 bytes when compared together with gzip. I compared source files, without making a production build. No added assets, triangles or shaders.

## What Maple Harbor alone offers here (comparison only)

- A course problem report inside a conversation. src/edition.ts has a reports URL, src/editions/es/edition.ts has null. Puerto needs its own course-authorized endpoint and token support before enabling the strip.
- 6 rotating examples on the title screen (src/ui/Title.tsx). Puerto has just Ximena’s party. It would take 5 more Spanish first exchanges with Lithuanian meanings, art for the ordinary look and a rotation enabled for this edition.
- A talking self-checkout and a request for help with an unexpected item (src/content/situations/s32-supermarket.ts). Puerto’s s32-mercado teaches buying produce by weight or piece. A checkout would take a separate Spanish situation, machine voice and shop interaction.

The different x-numbers do not imply missing lessons. Pool hall, photo walk and asking the way have counterparts in x11-billar, x12-album and x13-por-donde. UI in src/ui is shared, including the answer examples, listening controls and cards. Changing a Lithuanian original here would also change Maple Harbor.

## English in the lesson data for the table owners

These are potential on-screen fallbacks identified in the learner checks, including branches I did not see in my playthrough. I have left the sources and tables intact. In the street inventory below, the lookup path precedes the English source value. The word divisions are those used in the test.

The 8 missing lesson lookups are as follows.

- s63-party, f_like gardening — “In | my | time | free, | I like | tending | the | garden.” / “In my free time, I like gardening.”
- s66-taxi, a dónde — “A marks the destination. English where to covers both words.”
- s72-cafe, de la — “de → of + la → the; the English gloss gives each its own unit.”
- x04-yaxche, rio_17 — “You're going | well: | keep-going | forward.” / “You're doing well: keep going.”
- x04-yaxche, rio_24 — “Listen | before | (of) | crossing.” / “Listen before you cross.”
- x04-yaxche, corazon_36 — “To learn | is | once-again | to | be born.” / “To learn is to be born again.”
- x11-billar, bl_solids — “Very well, | you | play | the | solids.” / “All right, you're solids.”
- x11-billar, bl_stripes — “Very well, | you | play | the | stripes.” / “All right, you're stripes.”

The street check found 17 missing lookup values. The separate street gloss check also finds the same La Ceiba Café sentence for cast b and c as for a.

- `moments.r_cocos.first.choices[2].reply[0].gloss.lt` — “Of course. | Here | we-remain | on | the | beach.”
- `moments.r_bolero.second.choices[1].reply[0].gloss.lt` — “Yes. | The | news-items | they-arrive | all-on-their-own | to | this | little-corner.”
- `moments.i_photo.first.reply.byCast.a[0].gloss.lt` — “Thank you! | Now | indeed | we-come-out | all-of-us.”
- `moments.i_change.first.reply.byCast.c[0].lt` — “Thanks! They were already waiting for me with the water.”
- `moments.i_change.first.reply.byCast.c[0].gloss.lt` — “Thank you! | Already | me | they-were-waiting-for | with | the | water.”
- `moments.i_lost_dog.second.open.byCast.c[0].gloss.lt` — “Rayo, | again! | What | luck | that | you're | around here!”
- `moments.i_lost_dog.second.reply.byCast.b[0].gloss.lt` — “Already | there-are | two | times | that | me | you-help! | Thank you very much.”
- `moments.i_lost_dog.familiar.choices[0].reply.byCast.b[0].gloss.lt` — “Of course. | If | she-sits, | it-means | she-wants | more.”
- `moments.i_carry.first.open.byCast.a[1].gloss.lt` — “For-me | you-open | the | gate? | I-carry | the | water jug.”
- `moments.i_carry.first.choices[0].say.byCast.a.gloss.lt` — “Of course. | I | for-you | I-open | the | gate.”
- `moments.i_carry.first.choices[0].say.byCast.b.gloss.lt` — “Of course. | For-you | I-hold | a | bag.”
- `moments.i_carry.first.choices[0].say.byCast.c.gloss.lt` — “Of course. | Here | for-you | I-hold | the | box.”
- `moments.i_survey.familiar.choices[1].reply[0].gloss.lt` — “Yes. | There-was | someone-who | answered | without thinking-it-over.”
- `moments.a_cafe.first.open.byCast.a[1].gloss.lt` — “Today | you | I-treat-to | a | spiced coffee | from | La Ceiba Café.”
- `moments.a_mango.first.open.byCast.a[0].gloss.lt` — “You-remember | of | the | mangoes? | For-you | I-saved | a | small-cup.”
- `chatter.c_calor.lines[1].gloss.lt` — “Tell me about it! | And | barely | they-are | — | ten.”
- `chatter.c_surf.lines[0].gloss.lt` — “You-feel-up | to | a | lesson | of | surfing | in | The Wave?”

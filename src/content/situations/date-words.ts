// Checked interlinear text from final-mh.json.
import { t } from "../dsl";
import type { HintGroup, SentSrc, SituationDef } from "../types";

export const eveningLines: Record<string, SentSrc[]> = {
  // first_impression
  mh_first_online: [
    t("Oh, good. | You're real. | You seemed | suspiciously normal | online.", "O, gerai. | Tu tikrai egzistuoji. | Tu atrodei | įtartinai {m:normalus|f:normali} | internete.", "O, gerai. Pasirodo, tu tikrai egzistuoji. Internete atrodei įtartinai {m:normalus|f:normali}."),
  ],
  mh_first_lou: [
    t("I should | warn you | about Lou, | my cat. | Second dates | go through Lou.", "Turėčiau | perspėti tave | dėl Lu, | savo katės. | Antri pasimatymai | priklauso nuo Lu.", "Turiu tave perspėti dėl savo katės Lu. Dėl antro pasimatymo sprendžia Lu.", { flags: { 5: "“Go through” means Lou has to approve the second date." } }),
    t("I should | tell you | about Lou, | my cat. | Lou gets | the final say | on second dates.", "Turėčiau | papasakoti tau | apie Lu, | savo katę. | Lu priklauso | paskutinis žodis | dėl antro pasimatymo.", "Turėčiau papasakoti apie savo katę Lu. Dėl antro pasimatymo paskutinį žodį taria Lu."),
  ],
  mh_first_normal: [
    t("For now. | We just | sat down.", "Kol kas. | Mes ką tik | atsisėdome.", "Kol kas. Juk ką tik atsisėdome."),
  ],
  mh_first_tease: [
    t("Fair. | I did | pick | the table | with | the best light.", "Teisingai. | Aš tikrai | pasirinkau | stalą | su | geriausia šviesa.", "Tavo tiesa. Specialiai rinkausi stalą, kur geriausia šviesa."),
  ],
  mh_first_glad: [
    t("Me too. | I like | this | better than | texting.", "Aš irgi. | Man patinka | tai | labiau nei | susirašinėjimas.", "Aš irgi. Man taip labiau patinka nei susirašinėti."),
  ],
  mh_lou_likes: [
    t("Tuna. | Then | sunny windows. | Then | me.", "Tuną. | Paskui | saulėtas palanges. | Paskui | mane.", "Tuną. Paskui saulėtas palanges. Tik tada mane."),
  ],
  mh_lou_treats: [
    t("Smart. | Lou has | expensive taste.", "Protinga. | Lu turi | brangų skonį.", "Protinga. Lu mėgsta brangius skanėstus."),
  ],
  mh_lou_chances: [
    t("Good. | I might be | on your side.", "Gerai. | Galbūt esu | tavo pusėje.", "Gerai. Gal aš tavo pusėje."),
  ],
  // drinks_banter
  mh_drinks_glance: [
    t("Good. | Now I can | pretend | I'm looking at | your drink.", "Gerai. | Dabar galiu | apsimesti, | kad žiūriu į | tavo gėrimą.", "Gerai. Dabar galiu apsimesti, kad žiūriu į tavo gėrimą."),
  ],
  mh_drinks_company: [
    t("Of course. | I'm here | for the company.", "Žinoma. | Aš čia | dėl kompanijos.", "Žinoma. Aš čia dėl kompanijos."),
  ],
  // running_joke
  mh_lou_drink_beat: [
    t("Lou lets me | pick my drink. | Big night | for me.", "Lu man leidžia | išsirinkti gėrimą. | Svarbus vakaras | man.", "Lu leidžia man {sm:pačiam|sf:pačiai} išsirinkti gėrimą. Nemažas įvykis."),
  ],
  mh_lou_kitchen: [
    t("I cook. | Lou judges. | Nobody asks | who pays rent.", "Aš gaminu. | Lu vertina. | Niekas neklausia, | kas moka nuomą.", "Aš gaminu. Lu vertina. Niekas neklausia, kas moka nuomą."),
  ],
  mh_lou_check: [
    t("Lou would | sit on | the check. | Problem solved.", "Lu | atsisėstų ant | sąskaitos. | Problema išspręsta.", "Lu atsisėstų ant sąskaitos. Ir problemos nebėra."),
  ],
  mh_lou_walk: [
    t("Lou expects | me home. | Lou can wait | one more minute.", "Lu laukia | manęs namie. | Lu gali palaukti | dar vieną minutę.", "Lu laukia manęs namie. Gali palaukti dar minutę."),
  ],
  mh_lou_payoff: [
    t("I checked | with Lou. | Two slow blinks. | That's a yes.", "Pasitariau | su Lu. | Du lėti mirktelėjimai. | Tai reiškia taip.", "Pasitariau su Lu. Dukart lėtai mirktelėjo. Vadinasi, sutinka."),
  ],
  mh_lou_word: [
    t("I can | talk you up. | Lou might | even listen.", "Galiu | tave pagirti. | Lu gal | net paklausys.", "Galiu Lu apie tave gerai atsiliepti. Gal Lu net paklausys.", { flags: { 1: "“Talk you up” means say good things about you so someone else will think well of you." } }),
  ],
  // food_order
  mh_food_ask: [
    t("So, | what | looks good?", "Tai | kas | atrodo skaniai?", "Tai kas atrodo skaniai?"),
    t("See anything | you like?", "Matai ką nors, | kas tau patinka?", "Matai ką nors, kas tau patinka?"),
  ],
  mh_food_cod: [
    t("I'm getting | the cod. | I always get | the cod. | I'm | very wild.", "Imsiu | menkę. | Aš visada imu | menkę. | Aš esu | labai {sm:nenuspėjamas|sf:nenuspėjama}.", "Imsiu menkę. Visada imu menkę. Štai {sm:koks|sf:kokia} aš {sm:nenuspėjamas|sf:nenuspėjama}."),
  ],
  mh_food_share: [
    t("Want to split | some fried clams?", "Nori pasidalyti | gruzdintais moliuskais?", "Nori pasidalyti gruzdintais moliuskais?"),
    t("How about | fried clams | to share?", "Gal | gruzdintais moliuskais | pasidalykime?", "Gal pasidalykime gruzdintais moliuskais?"),
  ],
  mh_food_chowder: [
    t("Good choice. | Would it be weird | if I asked | for a second spoon?", "Geras pasirinkimas. | Ar būtų keista, | jei paprašyčiau | antro šaukšto?", "Geras pasirinkimas. Ar būtų keista, jei paprašyčiau antro šaukšto?"),
  ],
  mh_food_lobster: [
    t("A lobster roll. | I see | you came here | to impress me.", "Omaro sumuštinis. | Matau, | kad čia atėjai | padaryti man įspūdį.", "Omaro sumuštinis. Matau, atėjai padaryti man įspūdį."),
  ],
  mh_food_fries: [
    t("Good call. | I was hoping | to steal | a fry.", "Geras pasirinkimas. | Tikėjausi | nugvelbti | vieną bulvytę.", "Geras pasirinkimas. Tikėjausi nugvelbti vieną bulvytę."),
  ],
  mh_food_decisive: [
    t("Look at you, | making a decision. | I've read | the same page | three times.", "Tik pažiūrėk, | kaip apsisprendi. | Perskaičiau | tą patį puslapį | tris kartus.", "O, jau išsirinkai. Aš tą patį puslapį perskaičiau tris kartus."),
  ],
  mh_food_yes: [
    t("Great. | I make | no promises | about | the last one.", "Puiku. | Neduodu | jokių pažadų | dėl | paskutinio moliusko.", "Puiku. Dėl paskutinio nieko nežadu."),
  ],
  mh_food_no: [
    t("Sure. | More room | for dessert.", "Gerai. | Daugiau vietos | desertui.", "Gerai. Liks daugiau vietos desertui."),
  ],
  // topic_followups
  mh_topic_job: [
    t("At weddings, | I hear | everything. | What's the worst | song | to play | at one?", "Per vestuves | prisiklausau | visko. | Kokia blogiausia | daina | paleisti | per vestuves?", "Per vestuves visko prisiklausau. Kokios dainos ten geriau neleisti?"),
  ],
  mh_topic_hobby: [
    t("When I cook, | I always make | too much. | What would | you do | with the leftovers?", "Kai gaminu, | visada pagaminu | per daug. | Ką | tu darytum | su likučiais?", "Kai gaminu, visada pagaminu per daug. Ką darytum su likučiais?"),
  ],
  mh_topic_travel: [
    t("In {C}, | I bought | a bigger bag | just for snacks. | What would | you bring | home?", "{C:loc} | nusipirkau | didesnį krepšį | vien užkandžiams. | Ką | tu parsivežtum | namo?", "{C:loc} nusipirkau didesnį krepšį vien užkandžiams. Ką tu parsivežtum namo?"),
  ],
  mh_topic_music: [
    t("Jazz | for dinner. | Disco | for the dishes. | What | are we | putting on?", "Džiazas | vakarienei. | Disko | indams plauti. | Ką | mes | paleisime?", "Per vakarienę – džiazas. Plaunant indus – disko. Ką paleisime?"),
  ],
  mh_topic_job_breakup: [
    t("Ouch. | Though I've seen | people dance | to worse.", "Oi. | Nors esu {sm:matęs|sf:mačiusi}, | kaip žmonės šoka | pagal prastesnes.", "Oi. Nors esu {sm:matęs|sf:mačiusi}, kaip žmonės šoka ir pagal prastesnes."),
  ],
  mh_topic_job_birthday: [
    t("Good one. | Now I want | to see | who starts singing.", "Geras atsakymas. | Dabar noriu | pamatyti, | kas pradės dainuoti.", "Geras. Dabar norėčiau pamatyti, kas pradės dainuoti."),
  ],
  mh_topic_job_back: [
    t("“My Heart Will Go On.” | Everybody cries. | Even the DJ.", "„My Heart Will Go On“. | Visi verkia. | Net didžėjus.", "„My Heart Will Go On“. Visi apsiverkia. Net didžėjus."),
  ],
  mh_topic_hobby_home: [
    t("Deal. | But I want | my container back. | In person.", "Sutarta. | Bet noriu | savo dėžutės atgal. | Asmeniškai.", "Sutarta. Bet dėžutę grąžink. Asmeniškai."),
  ],
  mh_topic_hobby_seconds: [
    t("Good. | I was hoping | you'd stay | a little longer.", "Gerai. | Tikėjausi, | kad pasiliksi | truputį ilgiau.", "Gerai. Tikėjausi, kad pasiliksi truputį ilgiau."),
  ],
  mh_topic_hobby_back: [
    t("Something easy. | I may be | a little distracted.", "Ką nors paprasto. | Gal būsiu | truputį {sm:išsiblaškęs|sf:išsiblaškiusi}.", "Ką nors paprasto. Galiu būti truputį {sm:išsiblaškęs|sf:išsiblaškiusi}."),
  ],
  mh_topic_travel_snacks: [
    t("So we need | two bags. | Good to know.", "Vadinasi, mums reikia | dviejų krepšių. | Gerai žinoti.", "Reikia dviejų krepšių. Gerai žinoti."),
  ],
  mh_topic_travel_photos: [
    t("Good. | You can be | in one | of mine.", "Gerai. | Gali būti | vienoje | iš mano nuotraukų.", "Gerai. Vienoje iš mano nuotraukų galėtum būti ir tu."),
  ],
  mh_topic_travel_souvenir: [
    t("Get me | a fridge magnet. | The uglier, | the better.", "Parvežk man | magnetuką šaldytuvui. | Kuo bjauresnį, | tuo geriau.", "Parvežk man magnetuką ant šaldytuvo. Kuo bjauresnį, tuo geriau."),
  ],
  mh_topic_music_disco: [
    t("You pick | the song. | I'll embarrass myself.", "Tu išrink | dainą. | Aš apsijuoksiu.", "Tu išrink dainą. Apsijuokti palik man."),
  ],
  mh_topic_music_jazz: [
    t("Good. | It's easier | to hear you | say nice things.", "Gerai. | Lengviau | išgirsti, | kai sakai ką nors malonaus.", "Gerai. Lengviau išgirsti, kai sakai ką nors mielo."),
  ],
  // lightning_new
  mh_light_contact: [
    t("Goodnight text | or | a call?", "Žinutė prieš miegą | ar | skambutis?", "Žinutė prieš miegą ar skambutis?"),
  ],
  mh_light_sound: [
    t("Rain | on the roof | or waves | outside?", "Lietus | ant stogo | ar bangos | lauke?", "Lietaus barbenimas į stogą ar bangų ošimas už lango?"),
  ],
  mh_light_length: [
    t("One long date | or | two short ones?", "Vienas ilgas pasimatymas | ar | du trumpi?", "Vienas ilgas pasimatymas ar du trumpi?"),
  ],
  mh_light_text: [
    t("Good. | Gives me time | to delete | the third | exclamation point.", "Gerai. | Turėsiu laiko | ištrinti | trečią | šauktuką.", "Gerai. Turėsiu laiko ištrinti trečią šauktuką."),
  ],
  mh_light_call: [
    t("Good. | I like hearing | you laugh.", "Gerai. | Man patinka girdėti, | kaip juokiesi.", "Gerai. Man patinka girdėti, kaip juokiesi."),
  ],
  mh_light_contact_both: [
    t("Text first, | then call? | Look at you, | making plans.", "Pirma žinutė, | tada skambutis? | Oho, | jau planuoji.", "Pirma žinutė, tada skambutis? Oho, jau planuoji."),
  ],
  mh_light_rain: [
    t("Good. | You pick | the movie. | I always pause | to talk.", "Gerai. | Tu išrink | filmą. | Aš vis jį sustabdau | pasikalbėti.", "Gerai. Filmą išrink tu. Aš vis jį stabdau, kad galėtume pasikalbėti."),
  ],
  mh_light_waves: [
    t("Me too. | I sleep | with the window open | just to hear them.", "Aš irgi. | Miegu | prie atviro lango | vien tam, kad jas girdėčiau.", "Aš irgi. Miegu prie atviro lango vien tam, kad girdėčiau bangas."),
  ],
  mh_light_sound_both: [
    t("A cabin | on the beach? | That's a very ambitious | second date.", "Namelis | paplūdimyje? | Labai ambicingas | antras pasimatymas.", "Namelis paplūdimyje? Labai ambicingas antras pasimatymas."),
  ],
  mh_light_long: [
    t("Good. | I was hoping | you'd say that.", "Gerai. | Aš tikėjausi, | kad taip pasakysi.", "Gerai. Tikėjausi, kad taip pasakysi."),
  ],
  mh_light_short: [
    t("Two first impressions? | I could use | a spare.", "Du pirmi įspūdžiai? | Man praverstų | atsarginis.", "Du pirmi įspūdžiai? Atsarginis praverstų."),
  ],
  mh_light_length_both: [
    t("Three dates? | Now we're talking.", "Trys pasimatymai? | Štai čia tai suprantu!", "Trys pasimatymai? Štai čia tai suprantu!", { flags: { 1: "“Now we're talking” shows that you really like the suggestion." } }),
  ],
  // mishap_spill
  mh_spill_open: [
    t("Oh, no. | I was trying | to look cool.", "Oi, ne. | Stengiausi | gerai pasirodyti.", "Oi, ne. O aš taip stengiausi gerai pasirodyti."),
    t("Oh, no. | I swear | I can usually | drink water.", "Oi, ne. | Prisiekiu, | aš paprastai moku | gerti vandenį.", "Oi, ne. Prisiekiu, paprastai moku atsigerti vandens."),
  ],
  mh_spill_retry: [
    t("Okay, | dry table. | Can I try | that again?", "Gerai, | stalas sausas. | Ar galiu pabandyti | tai dar kartą?", "Gerai, stalas sausas. Galiu pabandyti dar kartą?"),
  ],
  mh_spill_kind: [
    t("Thanks. | You're being | really nice | about this.", "Ačiū. | Tu elgiesi | labai maloniai | dėl šito.", "Ačiū. Labai gražiai į tai reaguoji."),
  ],
  mh_spill_funny: [
    t("Wait till | you see me | with a fork.", "Palauk, kol | mane pamatysi | su šakute.", "Palauk, kol pamatysi mane su šakute."),
  ],
  mh_spill_practical: [
    t("Good call. | I'll grab | more napkins.", "Gera mintis. | Paimsiu | daugiau servetėlių.", "Gera mintis. Paimsiu daugiau servetėlių."),
  ],
  mh_spill_both: [
    t("Two hands. | Very romantic.", "Dvi rankos. | Labai romantiška.", "Dvi rankos. Labai romantiška."),
  ],
  mh_spill_hold: [
    t("See? | We make | a good team.", "Matai? | Mes sudarome | gerą komandą.", "Matai? Gera iš mūsų komanda."),
  ],
  // mishap_wrong
  mh_wrong_salad: [
    t("I ordered | cod. | Is it hiding | under the lettuce?", "Aš užsisakiau | menkę. | Ji slepiasi | po salotų lapais?", "Užsisakiau menkę. Gal ji slepiasi po salotų lapais?"),
  ],
  mh_wrong_fixed: [
    t("Here's the cod. | Want | the first bite?", "Štai menkė. | Nori | pirmojo kąsnio?", "Štai ir menkė. Nori paragauti pirmiau už mane?"),
  ],
  mh_wrong_kind: [
    t("That's sweet. | You make it | hard to | play it cool.", "Kaip miela. | Su tavimi | sunku | apsimesti, kad nesijaudinu.", "Kaip miela. Su tavimi sunku apsimesti, kad visai nesijaudinu.", { flags: { 3: "“Play it cool” means act relaxed even when you feel nervous or excited." } }),
  ],
  mh_wrong_swim: [
    t("I hope | it texts | when it gets | home.", "Tikiuosi, | ji parašys, | kai pareis | namo.", "Tikiuosi, parašys, kai pareis namo."),
  ],
  mh_wrong_server: [
    t("Good call. | I'll ask | when they | come by.", "Gera mintis. | Paklausiu, | kai | prieis.", "Gera mintis. Paklausiu, kai vėl prieis."),
  ],
  mh_wrong_share: [
    t("I insist. | I can always | order another salad.", "Tikrai siūlau. | Visada galiu | užsisakyti dar salotų.", "Tikrai siūlau. Visada galiu užsisakyti dar salotų."),
  ],
  mh_wrong_no: [
    t("Sure. | More for me. | We both win.", "Žinoma. | Man daugiau. | Abu laimime.", "Žinoma. Man daugiau lieka. Abu laimime."),
  ],
  // mishap_phone
  mh_phone_buzz: [
    t("You know, | I really like... | Oh. | That's Lou's camera.", "Žinai, | man labai patinka... | O. | Tai Lu kamera.", "Žinai, man labai patinka... O. Čia Lu kamera."),
  ],
  mh_phone_resume: [
    t("Lou's sitting | on my | clean shirt. | Anyway, | I really like | talking to you.", "Lu sėdi | ant mano | švarių marškinių. | Taigi | man labai patinka | kalbėtis su tavimi.", "Lu sėdi ant mano švarių marškinių. O aš norėjau pasakyti, kad man labai patinka su tavimi kalbėtis."),
  ],
  mh_phone_kind: [
    t("Yeah. | Lou just likes | to make sure | I'm never | too happy.", "Taip. | Lu tiesiog mėgsta | pasirūpinti, | kad niekada nebūčiau | per daug {sm:laimingas|sf:laiminga}.", "Taip. Lu tik rūpinasi, kad niekada nebūčiau per daug {sm:laimingas|sf:laiminga}."),
  ],
  mh_phone_trouble: [
    t("Probably. | I'll say | you were | very polite.", "Turbūt. | Pasakysiu, | kad buvai | labai {m:mandagus|f:mandagi}.", "Turbūt. Pasakysiu, kad buvai labai {m:mandagus|f:mandagi}."),
  ],
  mh_phone_check: [
    t("Thanks. | I'll just take | a quick look.", "Ačiū. | Aš tik | greitai žvilgtelėsiu.", "Ačiū. Tik greitai žvilgtelėsiu."),
  ],
  mh_phone_mutual: [
    t("Good. | I was hoping | it wasn't | just me.", "Gerai. | Aš tikėjausi, | kad ne | vien man.", "Gerai. Tikėjausi, kad ir tau."),
  ],
  mh_phone_final: [
    t("Lou's busy. | I'll risk | speaking for myself.", "Lu turi reikalų. | Surizikuosiu | kalbėti savo vardu.", "Lu turi reikalų. Surizikuosiu kalbėti savo vardu."),
  ],
  // awkward_pause
  mh_pause_open: [
    t("Wow. | Even the forks | are doing more talking | than we are.", "Oho. | Net šakutės | kalbasi daugiau | negu mes.", "Oho. Net šakutės kalbasi daugiau už mus."),
  ],
  mh_pause_self: [
    t("Okay, | my turn. | I almost canceled | because I was | nervous. | I'm really glad | I didn't.", "Gerai, | mano eilė. | Vos neatšaukiau, | nes buvau | {sm:susijaudinęs|sf:susijaudinusi}. | Labai džiaugiuosi, | kad neatšaukiau.", "Gerai, mano eilė. Taip jaudinausi, kad vos neatšaukiau pasimatymo. Labai džiaugiuosi, kad neatšaukiau."),
  ],
  mh_pause_cook: [
    t("Pancakes. | Just don't ask | for them | before ten.", "Blynus. | Tik neprašyk | jų | iki dešimtos.", "Blynus. Tik neprašyk jų anksčiau nei dešimtą."),
  ],
  mh_pause_compliment: [
    t("Good. | I was trying | to laugh less. | That was | exhausting.", "Gerai. | Stengiausi | mažiau juoktis. | Tai buvo | varginantis darbas.", "Gerai. Stengiausi mažiau juoktis. Kaip vargina."),
  ],
  mh_pause_secret: [
    t("Me too. | In the car. | I didn't practice | this part.", "Aš irgi. | Mašinoje. | Nerepetavau | šitos vietos.", "Aš irgi. Mašinoje. Šitos vietos nerepetavau."),
  ],
  // spicy_red_flag
  mh_red_ask: [
    t("What | would your ex | warn me about?", "Dėl ko | tavo buvusi antroji pusė | mane perspėtų?", "Dėl ko mane perspėtų žmogus, su kuriuo anksčiau draugavai?"),
  ],
  mh_red_own: [
    t("Mine would say | I try | to fix things | when I should | just listen.", "Apie mane pasakytų, | kad bandau | viską sutvarkyti, | kai turėčiau | tiesiog klausytis.", "Apie mane pasakytų, kad bandau viską sutvarkyti, kai reikėtų tiesiog išklausyti."),
  ],
  mh_red_jealous: [
    t("Thanks | for saying it. | That's hard | to say | out loud.", "Ačiū, | kad pasakei. | Tai sunku | pasakyti | garsiai.", "Ačiū, kad pasakei. Nelengva tai pasakyti garsiai."),
  ],
  mh_red_text: [
    t("I'm great | at waiting. | I check | my phone | very calmly | every six seconds.", "Aš puikiai moku | laukti. | Tikrinu | savo telefoną | labai ramiai | kas šešias sekundes.", "Aš puikiai moku laukti. Kas šešias sekundes labai ramiai patikrinu telefoną."),
  ],
  mh_red_pass: [
    t("Fair. | We can leave | a little mystery.", "Suprantama. | Galime palikti | truputį paslapties.", "Suprantama. Tegul lieka šiek tiek paslapties."),
  ],
  // spicy_first_move
  mh_sp_move_ask: [
    t("Who usually makes | the first move, | you or them?", "Kas paprastai žengia | pirmą žingsnį, | tu ar kitas žmogus?", "Kas paprastai žengia pirmą žingsnį – tu ar kitas žmogus?"),
  ],
  mh_sp_move_own: [
    t("Usually them. | I'm trying | something different | tonight.", "Paprastai kitas žmogus. | Bandau | ką nors kita | šįvakar.", "Paprastai kitas žmogus. Šįvakar bandau kitaip."),
  ],
  mh_sp_move_yes: [
    t("Good. | I like knowing | where I stand.", "Gerai. | Man patinka žinoti, | ko galiu tikėtis.", "Gerai. Man patinka aiškumas.", { flags: { 2: "“Where I stand” means how the other person feels about me or the situation." } }),
  ],
  mh_sp_move_sign: [
    t("I'm sitting | right here | hoping | this counts.", "Sėdžiu | čia pat | ir tikiuosi, | kad tai tinka.", "Sėdžiu čia pat ir tikiuosi, kad šito užtenka kaip ženklo."),
  ],
  mh_sp_move_depends: [
    t("Smart. | I'll let you | do the asking | next time.", "Gudru. | Leisiu tau | paklausti | kitą kartą.", "Gudru. Kitą kartą galėsi klausti tu."),
  ],
  // spicy_tomorrow_text
  mh_sp_text_ask: [
    t("What's the nicest | thing someone | could text you | tomorrow?", "Kokią maloniausią | žinutę kas nors | galėtų tau parašyti | rytoj?", "Kokią žinutę būtų maloniausia gauti rytoj?"),
  ],
  mh_sp_text_own: [
    t("“I wish | we'd stayed | longer.” | I'd read | that twice.", "„Norėčiau, | kad būtume pasilikę | ilgiau.“ | Perskaityčiau | tai dukart.", "„Gaila, kad nepasilikome ilgiau.“ Perskaityčiau dukart."),
  ],
  mh_sp_text_think: [
    t("Good one. | I'd have trouble | waiting until tomorrow.", "Geras atsakymas. | Man būtų sunku | laukti iki rytojaus.", "Geras. Man būtų sunku išlaukti iki rytojaus."),
  ],
  mh_sp_text_jokes: [
    t("I'd send that. | I might | even mean it.", "Aš tai parašyčiau. | Gal | net rimtai.", "Parašyčiau. Gal net rimtai."),
  ],
  mh_sp_text_pass: [
    t("Noted. | I'll leave | a little mystery | for tomorrow.", "Supratau. | Paliksiu | šiek tiek paslapties | rytojui.", "Supratau. Paliksiu truputį paslapties rytojui."),
  ],
  // spicy_romantic_gesture
  mh_sp_romance_ask: [
    t("What's the most | romantic thing | you've ever done?", "Koks pats | romantiškiausias dalykas, | kurį esi {m:padaręs|f:padariusi}?", "O ką romantiškiausio esi {m:padaręs|f:padariusi}?"),
  ],
  mh_sp_romance_own: [
    t("I made pancakes | at midnight. | I even used | the good plates.", "Kepiau blynus | vidurnaktį. | Net panaudojau | gražiąsias lėkštes.", "Vidurnaktį kepiau blynus. Net ištraukiau gražiąsias lėkštes."),
  ],
  mh_sp_romance_letter: [
    t("A real letter? | Careful. | I'd keep that.", "Tikras laiškas? | Atsargiai. | Aš jį pasilikčiau.", "Tikras laiškas? Atsargiai. Aš tokį pasilikčiau."),
  ],
  mh_sp_romance_plans: [
    t("Good one. | I'd clear | an evening | for you.", "Geras atsakymas. | Atlaisvinčiau | vakarą | dėl tavęs.", "Geras atsakymas. Dėl tavęs ir aš atlaisvinčiau vakarą."),
  ],
  mh_sp_romance_pass: [
    t("No problem. | You can | just judge | my pancakes.", "Nieko tokio. | Gali | tiesiog įvertinti | mano blynus.", "Nieko tokio. Gali tiesiog įvertinti mano blynus."),
  ],
  // looking_for
  mh_intent_ask: [
    t("Can I ask | you something real? | What are you | looking for?", "Ar galiu paklausti | tavęs kai ko rimto? | Ko tu | ieškai?", "Galiu paklausti kai ko rimto? Ko tu iš tikrųjų ieškai?"),
  ],
  mh_intent_admit: [
    t("I'm a little | out of practice. | I was with | someone | for years.", "Aš truputį | atpratau. | Aš buvau su | vienu žmogumi | daug metų.", "Aš truputį atpratau. Daug metų buvau su vienu žmogumi.", { flags: { 1: "“Out of practice” means you haven't done something for a while and feel a little rusty." } }),
  ],
  mh_intent_serious: [
    t("Me too. | Something that | still feels good | on a Tuesday.", "Aš irgi. | Ko nors, kas | vis dar džiugintų | antradienį.", "Aš irgi. Norėčiau ko nors, kas džiugintų ir eilinį antradienį."),
  ],
  mh_intent_see: [
    t("I can do | slow. | I'm enjoying | where we are | right now.", "Man tinka | lėtai. | Man patinka | kur esame | dabar.", "Galiu neskubėti. Man gera ir taip, kaip yra dabar."),
  ],
  mh_intent_casual: [
    t("Thanks | for telling me. | I'm looking for | something steady.", "Ačiū, | kad pasakei. | Aš ieškau | pastovių santykių.", "Ačiū, kad pasakei. Aš ieškau pastovių santykių."),
  ],
  mh_intent_unsure: [
    t("That's okay. | I'd rather hear | that | than a guess.", "Nieko tokio. | Verčiau išgirsiu | tai | nei spėjimą.", "Nieko tokio. Geriau jau pasakyti, kad dar nežinai, nei spėlioti."),
  ],
  // dessert
  mh_dessert_offer: [
    t("Want to split | the apple pie? | I'll pretend | I only wanted | half.", "Nori pasidalyti | obuolių pyragu? | Apsimesiu, | kad norėjau tik | pusės.", "Nori pasidalyti obuolių pyragu? Apsimesiu, kad norėjau tik pusės."),
    t("Pumpkin pie | to share? | I could go | for one bite. | Maybe six.", "Moliūgų pyragu | pasidalyti? | Užtektų | vieno kąsnio. | Gal šešių.", "Gal pasidalykime moliūgų pyragu? Man užtektų vieno kąsnio. Gal šešių."),
    t("Want to split | the chocolate cake? | You get | the first bite. | I'll time you.", "Nori pasidalyti | šokoladiniu tortu? | Tau tenka | pirmas kąsnis. | Matuosiu laiką.", "Gal pasidalykime šokoladiniu tortu? Pirmas kąsnis tavo. Žiūrėsiu, kiek užtruksi."),
  ],
  mh_dessert_spoons: [
    t("Two spoons. | Good. | I was hoping | to get | a little closer.", "Du šaukšteliai. | Gerai. | Tikėjausi | prisėsti | truputį arčiau.", "Du šaukšteliai. Gerai. Tikėjausi prisėsti truputį arčiau."),
  ],
  mh_dessert_own: [
    t("Good call. | I wouldn't share | with me | either.", "Protinga. | Nesidalyčiau | su manimi | irgi.", "Protinga. Su savimi ir aš nesidalyčiau."),
  ],
  mh_dessert_full: [
    t("Okay. | We can | just sit here | a little longer.", "Gerai. | Galime | tiesiog čia pasėdėti | truputį ilgiau.", "Gerai. Galime tiesiog dar truputį pasėdėti."),
  ],
  // check_negotiation
  mh_check_reach: [
    t("We both | reached for it. | I had | a whole speech | ready.", "Mes dviese | siekėme sąskaitos. | Aš turėjau | visą kalbą | {sm:paruošęs|sf:paruošusi}.", "Sąskaitos siekėme vienu metu. O aš visą kalbą buvau {sm:paruošęs|sf:paruošusi}."),
  ],
  mh_check_game: [
    t("Rock, paper, scissors? | Winner pays. | No, wait. | Loser pays.", "Akmuo, popierius, žirklės? | Moka laimėtojas. | Ne, palauk. | Moka pralaimėtojas.", "Akmuo, popierius, žirklės? Moka laimėtojas. Ne, palauk. Moka pralaimėtojas."),
  ],
  mh_check_insist: [
    t("No, I insist. | I even practiced | saying it | casually.", "Ne, aš primygtinai siūlau. | Net repetavau, | kaip tai pasakyti | nerūpestingai.", "Ne, aš tikrai noriu sumokėti. Net repetavau, kaip tai pasakyti lyg tarp kitko."),
  ],
  mh_check_partner_pays: [
    t("I'll get this. | You can get | the next one, | if you like.", "Aš sumokėsiu. | Galėsi sumokėti | kitą kartą, | jei norėsi.", "Šįkart sumokėsiu aš. Kitą kartą galėsi tu, jei norėsi."),
  ],
  mh_check_learner_pays: [
    t("You got me. | That was | my last argument.", "Įtikinai mane. | Tai buvo | paskutinis mano argumentas.", "Įtikinai. Daugiau argumentų nebeturiu."),
  ],
  mh_check_split: [
    t("Half each. | Look at us, | being reasonable.", "Po pusę. | Tik pažiūrėk į mus, | kaip protingai elgiamės.", "Po pusę. Tik pažiūrėk, kaip protingai susitarėme."),
  ],
  mh_check_pick_rock: [
    t("I picked rock.", "Aš rinkausi akmenį.", "Aš pasirinkau akmenį."),
  ],
  mh_check_pick_paper: [
    t("I picked paper.", "Aš rinkausi popierių.", "Aš pasirinkau popierių."),
  ],
  mh_check_pick_scissors: [
    t("I picked scissors.", "Aš rinkausi žirkles.", "Aš pasirinkau žirkles."),
  ],
  mh_check_win: [
    t("You win. | That means | I pay. | See? | I remembered.", "Tu laimėjai. | Vadinasi, | moku aš. | Matai? | Prisiminiau.", "Laimėjai. Vadinasi, moku aš. Matai? Prisiminiau."),
  ],
  mh_check_lose: [
    t("I win. | You pay. | I think | I've got | the rule now.", "Aš laimėjau. | Tu moki. | Manau, | supratau | taisyklę.", "Laimėjau aš. Moki tu. Dabar, manau, supratau taisyklę."),
  ],
  mh_check_tie: [
    t("A tie? | At this rate, | we'll be here | for breakfast. | Again?", "Lygiosios? | Tokiu tempu | čia būsime | iki pusryčių. | Dar kartą?", "Lygiosios? Tokiu tempu čia sulauksime pusryčių. Dar kartą?"),
  ],
  mh_check_again: [
    t("Okay. | Same rules. | I promise.", "Gerai. | Tos pačios taisyklės. | Pažadu.", "Gerai. Taisyklės tos pačios. Pažadu."),
  ],
  // outside
  mh_out_wind: [
    t("That fall wind | always gets | the last word.", "Tas rudens vėjas | visada taria | paskutinį žodį.", "Rudens vėjas visada taria paskutinį žodį."),
  ],
  mh_out_jacket: [
    t("Wait. | Is this | a move? | It's working.", "Palauk. | Ar tai | bandymas mane sužavėti? | Pavyksta.", "Palauk. Bandai mane sužavėti? Pavyksta.", { flags: { 2: "“A move” here is a small gesture meant to show romantic interest." } }),
  ],
  mh_out_walk: [
    t("I can | walk slowly. | Very slowly.", "Galiu | eiti lėtai. | Labai lėtai.", "Galiu eiti lėtai. Labai lėtai."),
  ],
  mh_out_linger: [
    t("Gladly. | I wasn't | in a hurry | to say goodnight.", "Mielai. | Aš | neskubėjau | atsisveikinti.", "Mielai. Aš ir taip neskubėjau atsisveikinti."),
  ],
  mh_out_fine: [
    t("Okay. | We can | say goodnight | right here.", "Gerai. | Galime | atsisveikinti | čia pat.", "Gerai. Galime atsisveikinti čia pat."),
  ],
  // endings
  mh_end_plan: [
    t("There's | live jazz | by the harbor | next week. | I'd like | to take you.", "Bus | gyvas džiazas | prie uosto | kitą savaitę. | Norėčiau | tave nusivesti.", "Kitą savaitę prie uosto gyvai gros džiazą. Norėčiau ten su tavimi nueiti."),
  ],
  mh_end_wait: [
    t("There's something | I almost asked.", "Yra kai kas, | ko vos nepaklausiau.", "Vos nepaklausiau tavęs kai ko."),
  ],
  mh_end_different: [
    t("I like you. | I think | we're looking for | different things | right now.", "Tu man patinki. | Manau, | kad ieškome | skirtingų dalykų | šiuo metu.", "Tu man patinki. Manau, šiuo metu ieškome skirtingų dalykų."),
  ],
  mh_end_coffee: [
    t("I'd still like | to get coffee | with you. | Would you?", "Vis tiek norėčiau | išgerti kavos | su tavimi. | O tu?", "Vis tiek norėčiau su tavimi išgerti kavos. O tu?"),
  ],
  mh_end_jazz_yes: [
    t("Good. | You pick | the table. | I promise | not to check | the light.", "Gerai. | Tu išrink | stalą. | Pažadu | netikrinti | apšvietimo.", "Gerai. Stalą rinksi tu. Pažadu nė netikrinti apšvietimo."),
  ],
  mh_end_asked: [
    t("Yes. | I was hoping | you'd ask.", "Taip. | Tikėjausi, | kad paklausi.", "Taip. Tikėjausi, kad paklausi."),
  ],
  mh_end_thanks: [
    t("Thank you too. | I'm glad | we did this.", "Ačiū tau irgi. | Džiaugiuosi, | kad susitikome.", "Tau irgi ačiū. Džiaugiuosi, kad susitikome."),
  ],
  mh_end_coffee_yes: [
    t("I'd like that. | We can | start there.", "Norėčiau. | Galime | nuo to pradėti.", "Norėčiau. Galime nuo to pradėti."),
  ],
  mh_end_coffee_later: [
    t("Of course. | You can | think about it.", "Žinoma. | Gali | apie tai pagalvoti.", "Žinoma. Gali apie tai pagalvoti."),
  ],
  mh_end_decline: [
    t("Thanks | for being honest. | I'm glad | I came.", "Ačiū, | kad kalbi atvirai. | Džiaugiuosi, | kad atėjau.", "Ačiū, kad kalbi atvirai. Džiaugiuosi, kad atėjau."),
  ],
};

export const eveningHints: Record<string, HintGroup> = {
  first_reply: {
    lt: "Atsakyti į paerzinimą",
    items: [
      { id: "fi_normal", s: t("Wait, | I'm normal?", "Palauk, | aš {m:normalus|f:normali}?", "Palauk, aš {m:normalus|f:normali}?") },
      { id: "fi_tease", s: t("You're | a little suspicious | too.", "Tu esi | truputį {sm:įtartinas|sf:įtartina} | irgi.", "Tu irgi truputį {sm:įtartinas|sf:įtartina}.") },
      { id: "fi_glad", s: t("I'm glad | we met.", "Džiaugiuosi, | kad susitikome.", "Džiaugiuosi, kad susitikome.") },
    ],
  },
  lou_reply: {
    lt: "Sureaguoti į Lu taisyklę",
    items: [
      { id: "fi_likes", s: t("What | does | Lou | like?", "Kas | — | Lu | patinka?", "Kas Lu patinka?", { flags: { 1: "Question “does” has no Lithuanian word (linked to “like”)." } }) },
      { id: "fi_treats", s: t("Should I bring | treats?", "Ar turėčiau atnešti | skanėstų?", "Gal atnešti skanėstų?") },
      { id: "fi_chances", s: t("I like | my chances.", "Man patinka | mano šansai.", "Manau, turiu šansų.") },
    ],
  },
  mh_drinks_reply: {
    lt: "Užsisakyti gėrimą arba atsisakyti alkoholio",
    items: [
      { id: "bd_water", s: t("A glass | of water | for me. | And you?", "Stiklinę | vandens | man. | O tu?", "Man stiklinę vandens. O tu?") },
      { id: "bd_wine", s: t("White wine, | please.", "Baltojo vyno, | prašau.", "Baltojo vyno, prašau.") },
      { id: "bd_no_alcohol", s: t("No alcohol | for me, | thanks.", "Be alkoholio | man, | ačiū.", "Man be alkoholio, ačiū.") },
    ],
  },
  mh_lou_play: {
    lt: "Pajuokauti apie Lu",
    items: [
      { id: "rl_lou_word", s: t("Tell Lou | I said hi.", "Pasakyk Lu, | kad perduodu linkėjimus.", "Perduok Lu linkėjimus.") },
      { id: "rl_lou_vote", s: t("Say something | nice about me.", "Pasakyk ką nors | gero apie mane.", "Pasakyk ką nors gero apie mane.") },
    ],
  },
  food: {
    lt: "Užsisakyti patiekalą",
    items: [
      { id: "fd_chowder", s: t("I'll have | the clam chowder.", "Imsiu | tirštą moliuskų sriubą.", "Imsiu tirštą moliuskų sriubą.") },
      { id: "fd_lobster", s: t("A lobster roll, | please.", "Omaro sumuštinį, | prašau.", "Omaro sumuštinį, prašau.") },
      { id: "fd_fish", s: t("Maybe | the fish | and chips.", "Gal | žuvį | su gruzdintomis bulvytėmis.", "Gal žuvį su gruzdintomis bulvytėmis.") },
    ],
  },
  share_starter: {
    lt: "Sutikti arba atsisakyti dalytis užkandžiu",
    items: [
      { id: "fd_share", s: t("Sure, | let's split them.", "Žinoma, | pasidalijame jais.", "Žinoma, pasidalijame.") },
      { id: "fd_skip", s: t("No, thanks. | I'm good.", "Ne, ačiū. | Man užtenka.", "Ne, ačiū, man užteks.", { flags: { 1: "“I'm good” politely declines an offer here." } }) },
    ],
  },
  mh_topic_job_reply: {
    lt: "Atsakyti apie vestuvių dainas",
    items: [
      { id: "bt_bad_song", s: t("A breakup song.", "Dainą apie išsiskyrimą.", "Dainą apie išsiskyrimą.") },
      { id: "bt_birthday", s: t("“Happy Birthday.”", "„Su gimimo diena.“", "„Ilgiausių metų“.") },
      { id: "bt_your_song", s: t("What's | your pick?", "Koks | tavo pasirinkimas?", "O ką tu rinktumeisi?") },
    ],
  },
  mh_topic_hobby_reply: {
    lt: "Atsakyti apie maisto likučius",
    items: [
      { id: "bt_take_home", s: t("I'd take them | home.", "Pasiimčiau juos | namo.", "Pasiimčiau namo.") },
      { id: "bt_seconds", s: t("I'd have | seconds.", "Valgyčiau | antrą porciją.", "Suvalgyčiau dar porciją.") },
      { id: "bt_what_cook", s: t("What are you | making?", "Ką tu | gamini?", "O ką gaminsi?") },
    ],
  },
  mh_topic_travel_reply: {
    lt: "Pasakyti, ką parsivežtum",
    items: [
      { id: "bt_snacks", s: t("Snacks, | too.", "Užkandžių | irgi.", "Irgi užkandžių.") },
      { id: "bt_photos", s: t("Photos, | mostly.", "Nuotraukų, | daugiausia.", "Daugiausia nuotraukų.") },
      { id: "bt_souvenir", s: t("A really bad | souvenir.", "Labai nevykusį | suvenyrą.", "Labai nevykusį suvenyrą.") },
    ],
  },
  mh_topic_music_reply: {
    lt: "Pasirinkti džiazą arba disko",
    items: [
      { id: "bt_disco", s: t("Disco's | my favorite.", "Disko | man labiausiai patinka.", "Man labiausiai patinka disko.") },
      { id: "bt_jazz", s: t("Put on | some jazz.", "Įjunk | džiazo.", "Paleisk džiazo.") },
    ],
  },
  mh_light_contact_reply: {
    lt: "Pasirinkti žinutę arba skambutį",
    items: [
      { id: "bl_text", s: t("A text.", "Žinutę.", "Žinutę.") },
      { id: "bl_call", s: t("A call.", "Skambutį.", "Skambutį.") },
    ],
  },
  mh_light_sound_reply: {
    lt: "Pasirinkti lietų arba bangas",
    items: [
      { id: "bl_rain", s: t("Rain | on the roof.", "Lietų | ant stogo.", "Lietų ant stogo.") },
      { id: "bl_waves", s: t("Waves, | for sure.", "Bangas, | tikrai.", "Tikrai bangas.") },
    ],
  },
  mh_light_length_reply: {
    lt: "Pasirinkti, kiek truks pasimatymas",
    items: [
      { id: "bl_long", s: t("One long date.", "Vieną ilgą pasimatymą.", "Vieną ilgą pasimatymą.") },
      { id: "bl_short", s: t("Two short ones.", "Du trumpus.", "Du trumpus.") },
    ],
  },
  spill_help: {
    lt: "Padėti arba pajuokauti",
    items: [
      { id: "sf_napkin", s: t("Here, | take my napkin.", "Še, | imk mano servetėlę.", "Še, imk mano servetėlę.") },
      { id: "sf_water", s: t("And that's | just the water.", "Ir tai | tik vanduo.", "Ir čia tik vanduo.") },
      { id: "sf_plates", s: t("I'll move | the plates.", "Patrauksiu | lėkštes.", "Patrauksiu lėkštes.") },
    ],
  },
  spill_retry: {
    lt: "Sureaguoti į antrą bandymą",
    items: [
      { id: "sf_hands", s: t("Use | both hands.", "Naudok | abi rankas.", "Imk abiem rankomis.") },
      { id: "sf_hold", s: t("I'll hold | the glass.", "Palaikysiu | stiklinę.", "Palaikysiu stiklinę.") },
    ],
  },
  mh_wrong_reply: {
    lt: "Padėti arba pajuokauti",
    items: [
      { id: "bw_offer", s: t("Want some | of mine?", "Nori šiek tiek | mano patiekalo?", "Nori paragauti mano patiekalo?") },
      { id: "bw_swim", s: t("Maybe | it swam away.", "Gal | ji nuplaukė.", "Gal ji nuplaukė.") },
      { id: "bw_server", s: t("Let's ask | the server.", "Paklauskime | padavėjo.", "Paklauskime padavėjo.") },
    ],
  },
  mh_wrong_taste: {
    lt: "Sutikti paragauti arba atsisakyti",
    items: [
      { id: "bw_taste", s: t("Only if | you insist.", "Tik jei | primygtinai siūlai.", "Tik jei jau taip siūlai.") },
      { id: "bw_no", s: t("No, | but thanks.", "Ne, | bet ačiū.", "Ne, bet ačiū.") },
    ],
  },
  mh_phone_reply: {
    lt: "Sureaguoti į Lu žinutę",
    items: [
      { id: "bp_ok", s: t("Is Lou okay?", "Ar Lu viskas gerai?", "Ar Lu viskas gerai?") },
      { id: "bp_trouble", s: t("Am I | in trouble?", "Ar man | gresia bėda?", "Ar man gresia bėda?") },
      { id: "bp_check", s: t("Go ahead, | check it.", "Pirmyn, | pažiūrėk.", "Pažiūrėk, nieko tokio.") },
    ],
  },
  mh_phone_resume_reply: {
    lt: "Atsakyti į komplimentą arba pajuokauti",
    items: [
      { id: "bp_mutual", s: t("I like talking | to you too.", "Man patinka kalbėtis | irgi su tavimi.", "Man irgi patinka su tavimi kalbėtis.") },
      { id: "bp_final", s: t("Is that | Lou's final answer?", "Ar tai | galutinis Lu atsakymas?", "Ar tai galutinis Lu atsakymas?") },
    ],
  },
  pause_rescue: {
    lt: "Pratęsti pokalbį",
    items: [
      { id: "pa_ask", s: t("What | do you cook | best?", "Ką | gamini | geriausiai?", "Ką geriausiai gamini?") },
      { id: "pa_laugh", s: t("I like | your laugh.", "Man patinka | tavo juokas.", "Man patinka, kaip juokiesi.") },
      { id: "pa_secret", s: t("I practiced | saying hello.", "Repetavau | kaip pasisveikinti.", "Repetavau, kaip pasisveikinsiu.") },
    ],
  },
  red_reply: {
    lt: "Atsakyti atvirai arba praleisti klausimą",
    items: [
      { id: "rf_jealous", s: t("I get jealous.", "Pavydžiu.", "Kartais pavydžiu.") },
      { id: "rf_text", s: t("I take forever | to text back.", "Aš užtrunku amžinybę, | kol atrašau.", "Aš amžinybę užtrunku, kol atrašau.", { flags: { 0: "“Take forever” means take a very long time." } }) },
      { id: "rf_pass", s: t("I'd rather | skip that one.", "Verčiau | praleisčiau šitą.", "Verčiau praleisčiau šitą klausimą.") },
    ],
  },
  mh_sp_move_reply: {
    lt: "Pasakyti, kas žengia pirmą žingsnį",
    items: [
      { id: "bm_first", s: t("I do, | if I like | someone.", "Aš, | jei man patinka | koks nors žmogus.", "Aš, jei man kas nors patinka.") },
      { id: "bm_sign", s: t("I wait | for a sign.", "Laukiu | ženklo.", "Laukiu ženklo.") },
      { id: "bm_depends", s: t("Depends | who's asking.", "Priklauso nuo to, | kas klausia.", "Žiūrint, kas klausia.") },
    ],
  },
  mh_sp_text_reply: {
    lt: "Pasakyti, kokia žinutė pradžiugintų",
    items: [
      { id: "bx_think", s: t("“I'm still | thinking about you.”", "„Aš vis dar | galvoju apie tave.“", "„Vis dar galvoju apie tave.“") },
      { id: "bx_jokes", s: t("“I miss | your jokes.”", "„Ilgiuosi | tavo juokelių.“", "„Pasiilgau tavo juokelių.“") },
      { id: "bx_secret", s: t("I'll keep that | a secret.", "Pasiliksiu tai | paslaptyje.", "Pasiliksiu tai sau.") },
    ],
  },
  mh_sp_romance_reply: {
    lt: "Papasakoti apie romantišką poelgį",
    items: [
      { id: "br_letter", s: t("I wrote | a love letter.", "Parašiau | meilės laišką.", "Parašiau meilės laišką.") },
      { id: "br_plans", s: t("I canceled plans | to see someone.", "Atšaukiau planus, | kad su kuo nors susitikčiau.", "Dėl vieno žmogaus atšaukiau visus planus.") },
      { id: "br_pass", s: t("Can we | skip this one?", "Ar galime | šitą praleisti?", "Galime šitą praleisti?") },
    ],
  },
  mh_intent_reply: {
    lt: "Pasakyti, ko tikiesi",
    items: [
      { id: "il_serious", s: t("I'm looking for | something serious.", "Ieškau | rimtų santykių.", "Ieškau rimtų santykių.") },
      { id: "il_see", s: t("Let's see | where it goes.", "Pažiūrėkime, | kaip viskas klostysis.", "Pažiūrėkime, kaip viskas klostysis.") },
      { id: "il_fun", s: t("Something fun. | Nothing serious.", "Ko nors smagaus. | Nieko rimto.", "Ko nors smagaus. Nieko rimto.") },
      { id: "il_unsure", s: t("I don't know | yet.", "Nežinau | dar.", "Dar nežinau.") },
    ],
  },
  mh_dessert_reply: {
    lt: "Pasidalyti desertu arba atsisakyti",
    items: [
      { id: "jd_spoons", s: t("Two spoons, | please.", "Du šaukštelius, | prašau.", "Du šaukštelius, prašau.") },
      { id: "jd_own", s: t("I want | my own.", "Noriu | atskiro deserto.", "Noriu atskiro deserto.") },
      { id: "jd_full", s: t("I'm full, | thanks.", "Aš {m:sotus|f:soti}, | ačiū.", "Ačiū, aš {m:sotus|f:soti}.") },
    ],
  },
  mh_check_open_reply: {
    lt: "Susitarti, kas mokės",
    items: [
      { id: "kc_insist", s: t("No, | I insist.", "Ne, | aš primygtinai siūlau.", "Ne, leisk man sumokėti.") },
      { id: "kc_split", s: t("Let's split | the check.", "Padalinkime | sąskaitą.", "Padalinkime sąskaitą.") },
      { id: "kc_accept", s: t("Thanks. | That's really sweet.", "Ačiū. | Kaip miela.", "Ačiū. Kaip miela.") },
      { id: "kc_game", s: t("Let's play | for it.", "Sužaiskime | dėl to.", "Sužaiskime ir paaiškės.") },
    ],
  },
  mh_check_counter_reply: {
    lt: "Dar sykį pasiūlyti mokėti arba susitarti",
    items: [
      { id: "kc_pay", s: t("Seriously, | let me | get it.", "Rimtai, | leisk man | sumokėti.", "Rimtai, leisk man sumokėti.") },
      { id: "kc_half", s: t("How about | we split it?", "Gal | padalinkime ją?", "Gal padalinkime sąskaitą?") },
      { id: "kc_let", s: t("Okay, | you can pay.", "Gerai, | gali sumokėti tu.", "Gerai, sumokėk tu.") },
      { id: "kc_throw", s: t("Rock, paper, scissors?", "Akmuo, popierius, žirklės?", "Akmuo, popierius, žirklės?") },
    ],
  },
  mh_check_throw: {
    lt: "Pasirinkti akmenį, popierių arba žirkles",
    items: [
      { id: "kc_rock", s: t("Rock.", "Akmenį.", "Akmenį.") },
      { id: "kc_paper", s: t("Paper.", "Popierių.", "Popierių.") },
      { id: "kc_scissors", s: t("Scissors.", "Žirkles.", "Žirkles.") },
    ],
  },
  mh_check_tie_reply: {
    lt: "Žaisti dar kartą arba dalytis sąskaita",
    items: [
      { id: "kc_again", s: t("Let's go | again.", "Žaiskime | dar kartą.", "Žaiskime dar kartą.") },
      { id: "kc_tie_split", s: t("Let's just | split it.", "Tiesiog | padalinkime ją.", "Tiesiog padalinkime sąskaitą.") },
    ],
  },
  mh_out_reply: {
    lt: "Pasiūlyti švarką, palydėti arba atsisveikinti",
    items: [
      { id: "ol_jacket", s: t("Here, | take my jacket.", "Še, | imk mano švarką.", "Še, imk mano švarką.") },
      { id: "ol_walk_home", s: t("Can I | walk you home?", "Ar galiu | palydėti tave namo?", "Galiu palydėti tave namo?") },
      { id: "ol_short_walk", s: t("Let's walk | a little.", "Pasivaikščiokime | truputį.", "Truputį pasivaikščiokime.") },
      { id: "ol_fine", s: t("I'm fine, | thanks.", "Man viskas gerai, | ačiū.", "Man viskas gerai, ačiū.") },
    ],
  },
  mh_end_jazz_reply: {
    lt: "Atsakyti į kvietimą paklausyti džiazo",
    items: [
      { id: "me_seat", s: t("Yes. | Save me | a seat.", "Taip. | Palik man | vietą.", "Taip. Palik man vietą.") },
      { id: "me_when", s: t("Yes. | When are you | free?", "Taip. | Kada turėsi | laiko?", "Taip. Kada turėsi laiko?") },
      { id: "me_jazz_no", s: t("Thanks, | but I'll pass.", "Ačiū, | bet atsisakysiu.", "Ačiū, bet šįkart atsisakysiu.") },
    ],
  },
  mh_end_wait_reply: {
    lt: "Pakviesti susitikti vėl arba atsisveikinti",
    items: [
      { id: "me_ask", s: t("Can I | see you again?", "Ar galiu | vėl tave pamatyti?", "Ar galiu tave vėl pamatyti?") },
      { id: "me_thanks", s: t("Thanks | for tonight.", "Ačiū | už šį vakarą.", "Ačiū už šį vakarą.") },
      { id: "me_wait_no", s: t("I don't think | we should.", "Nemanau, | kad turėtume.", "Nemanau, kad turėtume vėl susitikti.") },
    ],
  },
  mh_end_coffee_reply: {
    lt: "Atsakyti į kvietimą išgerti kavos",
    items: [
      { id: "me_coffee", s: t("Coffee sounds good.", "Kava skamba gerai.", "Mielai išgerčiau kavos.") },
      { id: "me_think", s: t("Can I | think about it?", "Ar galiu | apie tai pagalvoti?", "Ar galiu apie tai pagalvoti?") },
      { id: "me_coffee_no", s: t("No, | but thank you.", "Ne, | bet ačiū.", "Ne, bet ačiū.") },
    ],
  },
  mh_end_decline_reply: {
    lt: "Mandagiai atsisakyti susitikti dar kartą",
    items: [
      { id: "me_no", s: t("I'd rather not | meet again.", "Verčiau | daugiau nesusitikčiau.", "Verčiau daugiau nesusitikime.") },
      { id: "me_leave", s: t("Let's leave it | here.", "Tiesiog sustokime | čia.", "Gal tuo ir užbaikime.") },
    ],
  },
};

// The final source lists the food item twice. Show it once in the same window.
export const eveningMission = {
  food: { lt: "Užsisakyk patiekalą", optional: true },
  mishap: { lt: "Padėk, jei kas nors nutiks", optional: true },
  pause: { lt: "Pratęsk pokalbį po pauzės", optional: true },
  spicy: { lt: "Atsakyk į drąsų klausimą", optional: true },
};

// Multiword units whose English and Lithuanian chunks were checked together.
const checkedGlosses: Record<string, string> = {
  // b29 Claude: Astra's line fixes (28 Nov)
  "good choice": "Geras pasirinkimas.",
  "would it be weird": "Ar būtų keista,",
  "if i asked": "jei paprašyčiau",
  "for a second spoon": "antro šaukšto?",
  "my heart will go on": "„My Heart Will Go On“.",
  "everybody cries": "Visi verkia.",
  "even the dj": "Net didžėjus.",
  "get me": "Parvežk man",
  "a fridge magnet": "magnetuką šaldytuvui.",
  "the uglier": "Kuo bjauresnį,",
  "the better": "tuo geriau.",
  "i sleep": "Miegu",
  "with the window open": "prie atviro lango",
  "just to hear them": "vien tam, kad jas girdėčiau.",
  "at this rate": "Tokiu tempu",
  "we'll be here": "čia būsime",
  "i'd still like": "Vis tiek norėčiau",
  "to get coffee": "išgerti kavos",
  "would you": "O tu?",
  "oh, good": "O, gerai.",
  "you're real": "Tu tikrai egzistuoji.",
  "you seemed": "Tu atrodei",
  "suspiciously normal": "įtartinai {m:normalus|f:normali}",
  "i should": "Turėčiau",
  "warn you": "perspėti tave",
  "about lou": "dėl Lu,",
  "my cat": "savo katės.",
  "second dates": "Antri pasimatymai",
  "go through lou": "priklauso nuo Lu.",
  "tell you": "papasakoti tau",
  "lou gets": "Lu priklauso",
  "the final say": "paskutinis žodis",
  "on second dates": "dėl antro pasimatymo.",
  "we just": "Mes ką tik",
  "sat down": "atsisėdome.",
  "i did": "Aš tikrai",
  "the table": "stalą",
  "the best light": "geriausia šviesa.",
  "me too": "Aš irgi.",
  "i like": "Man patinka",
  "better than": "labiau nei",
  "sunny windows": "saulėtas palanges.",
  "lou has": "Lu turi",
  "expensive taste": "brangų skonį.",
  "i might be": "Galbūt esu",
  "now i can": "Dabar galiu",
  "i'm looking at": "kad žiūriu į",
  "your drink": "tavo gėrimą.",
  "i'm here": "Aš čia",
  "lou lets me": "Lu man leidžia",
  "pick my drink": "išsirinkti gėrimą.",
  "big night": "Svarbus vakaras",
  "i cook": "Aš gaminu.",
  "lou judges": "Lu vertina.",
  "nobody asks": "Niekas neklausia,",
  "who pays rent": "kas moka nuomą.",
  "lou would": "Lu",
  "sit on": "atsisėstų ant",
  "the check": "sąskaitos.",
  "problem solved": "Problema išspręsta.",
  "lou expects": "Lu laukia",
  "me home": "manęs namie.",
  "lou can wait": "Lu gali palaukti",
  "one more minute": "dar vieną minutę.",
  "i checked": "Pasitariau",
  "two slow blinks": "Du lėti mirktelėjimai.",
  "that's a yes": "Tai reiškia taip.",
  "i can": "Galiu",
  "talk you up": "tave pagirti.",
  "lou might": "Lu gal",
  "even listen": "net paklausys.",
  "looks good": "atrodo skaniai?",
  "see anything": "Matai ką nors,",
  "you like": "kas tau patinka?",
  "the cod": "menkę.",
  "i always get": "Aš visada imu",
  "very wild": "labai {sm:nenuspėjamas|sf:nenuspėjama}.",
  "want to split": "Nori pasidalyti",
  "some fried clams": "gruzdintais moliuskais?",
  "how about": "Gal",
  "fried clams": "gruzdintais moliuskais",
  "on a first date": "per pirmą pasimatymą?",
  "i like it": "Man patinka.",
  "a lobster roll": "Omaro sumuštinis.",
  "you came here": "kad čia atėjai",
  "to impress me": "padaryti man įspūdį.",
  "good call": "Geras pasirinkimas.",
  "i was hoping": "Tikėjausi",
  "a fry": "vieną bulvytę.",
  "look at you": "Tik pažiūrėk,",
  "making a decision": "kaip apsisprendi.",
  "i've read": "Perskaičiau",
  "the same page": "tą patį puslapį",
  "three times": "tris kartus.",
  "i make": "Neduodu",
  "no promises": "jokių pažadų",
  "the last one": "paskutinio moliusko.",
  "more room": "Daugiau vietos",
  "i hear": "prisiklausau",
  "what's the worst": "Kokia blogiausia",
  "when i cook": "Kai gaminu,",
  "i always make": "visada pagaminu",
  "too much": "per daug.",
  "what would": "Ką",
  "you do": "tu darytum",
  "i bought": "nusipirkau",
  "a bigger bag": "didesnį krepšį",
  "just for snacks": "vien užkandžiams.",
  "you bring": "tu parsivežtum",
  "are we": "mes",
  "putting on": "paleisime?",
  "though i've seen": "Nors esu {sm:matęs|sf:mačiusi},",
  "people dance": "kaip žmonės šoka",
  "good one": "Geras atsakymas.",
  "now i want": "Dabar noriu",
  "who starts singing": "kas pradės dainuoti.",
  "a slow one": "Lėtą.",
  "a chance": "progos",
  "but i want": "Bet noriu",
  "my container back": "savo dėžutės atgal.",
  "you'd stay": "kad pasiliksi",
  "a little longer": "truputį ilgiau.",
  "something easy": "Ką nors paprasto.",
  "i may be": "Gal būsiu",
  "a little distracted": "truputį {sm:išsiblaškęs|sf:išsiblaškiusi}.",
  "so we need": "Vadinasi, mums reikia",
  "two bags": "dviejų krepšių.",
  "good to know": "Gerai žinoti.",
  "you can be": "Gali būti",
  "now i'm curious": "Dabar man smalsu.",
  "what would you": "Ką tu",
  "pick for me": "man išrinktum?",
  "you pick": "Tu išrink",
  "the song": "dainą.",
  "i'll embarrass myself": "Aš apsijuoksiu.",
  "it's easier": "Lengviau",
  "to hear you": "išgirsti,",
  "say nice things": "kai sakai ką nors malonaus.",
  "goodnight text": "Žinutė prieš miegą",
  "a call": "skambutis?",
  "or waves": "ar bangos",
  "one long date": "Vienas ilgas pasimatymas",
  "two short ones": "du trumpi?",
  "gives me time": "Turėsiu laiko",
  "the third": "trečią",
  "exclamation point": "šauktuką.",
  "i like hearing": "Man patinka girdėti,",
  "you laugh": "kaip juokiesi.",
  "text first": "Pirma žinutė,",
  "then call": "tada skambutis?",
  "making plans": "jau planuoji.",
  "the movie": "filmą.",
  "i always pause": "Aš vis jį sustabdau",
  "my favorite sound": "Mano mėgstamiausias garsas.",
  "until you laughed": "kol nenusijuokei.",
  "a cabin": "Namelis",
  "that's a very ambitious": "Labai ambicingas",
  "second date": "antras pasimatymas.",
  "you'd say that": "kad taip pasakysi.",
  "two first impressions": "Du pirmi įspūdžiai?",
  "i could use": "Man praverstų",
  "a spare": "atsarginis.",
  "three dates": "Trys pasimatymai?",
  "now we're talking": "Štai čia tai suprantu!",
  "oh, no": "Oi, ne.",
  "i was trying": "Stengiausi",
  "to look cool": "gerai pasirodyti.",
  "i swear": "Prisiekiu,",
  "i can usually": "aš paprastai moku",
  "drink water": "gerti vandenį.",
  "dry table": "stalas sausas.",
  "can i try": "Ar galiu pabandyti",
  "that again": "tai dar kartą?",
  "really nice": "labai maloniai",
  "about this": "dėl šito.",
  "wait till": "Palauk, kol",
  "you see me": "mane pamatysi",
  "more napkins": "daugiau servetėlių.",
  "two hands": "Dvi rankos.",
  "very romantic": "Labai romantiška.",
  "we make": "Mes sudarome",
  "a good team": "gerą komandą.",
  "i ordered": "Aš užsisakiau",
  "is it hiding": "Ji slepiasi",
  "under the lettuce": "po salotų lapais?",
  "here's the cod": "Štai menkė.",
  "the first bite": "pirmojo kąsnio?",
  "that's sweet": "Kaip miela.",
  "you make it": "Su tavimi",
  "hard to": "sunku",
  "play it cool": "apsimesti, kad nesijaudinu.",
  "i hope": "Tikiuosi,",
  "it texts": "ji parašys,",
  "when it gets": "kai pareis",
  "when they": "kai",
  "come by": "prieis.",
  "i insist": "Tikrai siūlau.",
  "i can always": "Visada galiu",
  "order another salad": "užsisakyti dar salotų.",
  "more for me": "Man daugiau.",
  "we both win": "Abu laimime.",
  "you know": "Žinai,",
  "i really like": "man labai patinka...",
  "that's lou's camera": "Tai Lu kamera.",
  "lou's sitting": "Lu sėdi",
  "clean shirt": "švarių marškinių.",
  "talking to you": "kalbėtis su tavimi.",
  "lou just likes": "Lu tiesiog mėgsta",
  "to make sure": "pasirūpinti,",
  "i'm never": "kad niekada nebūčiau",
  "too happy": "per daug {sm:laimingas|sf:laiminga}.",
  "you were": "kad buvai",
  "very polite": "labai {m:mandagus|f:mandagi}.",
  "i'll just take": "Aš tik",
  "a quick look": "greitai žvilgtelėsiu.",
  "it wasn't": "kad ne",
  "just me": "vien man.",
  "lou's busy": "Lu turi reikalų.",
  "speaking for myself": "kalbėti savo vardu.",
  "even the forks": "Net šakutės",
  "are doing more talking": "kalbasi daugiau",
  "than we are": "negu mes.",
  "my turn": "mano eilė.",
  "i almost canceled": "Vos neatšaukiau,",
  "because i was": "nes buvau",
  "i'm really glad": "Labai džiaugiuosi,",
  "i didn't": "kad neatšaukiau.",
  "just don't ask": "Tik neprašyk",
  "before ten": "iki dešimtos.",
  "to laugh less": "mažiau juoktis.",
  "that was": "Tai buvo",
  "i didn't practice": "Nerepetavau",
  "this part": "šitos vietos.",
  "would your ex": "tavo buvusi antroji pusė",
  "warn me about": "mane perspėtų?",
  "mine would say": "Apie mane pasakytų,",
  "i try": "kad bandau",
  "to fix things": "viską sutvarkyti,",
  "when i should": "kai turėčiau",
  "just listen": "tiesiog klausytis.",
  "for saying it": "kad pasakei.",
  "that's hard": "Tai sunku",
  "out loud": "garsiai.",
  "i'm great": "Aš puikiai moku",
  "i check": "Tikrinu",
  "my phone": "savo telefoną",
  "very calmly": "labai ramiai",
  "every six seconds": "kas šešias sekundes.",
  "we can leave": "Galime palikti",
  "a little mystery": "truputį paslapties.",
  "who usually makes": "Kas paprastai žengia",
  "the first move": "pirmą žingsnį,",
  "you or them": "tu ar kitas žmogus?",
  "usually them": "Paprastai kitas žmogus.",
  "something different": "ką nors kita",
  "i like knowing": "Man patinka žinoti,",
  "where i stand": "ko galiu tikėtis.",
  "right here": "čia pat",
  "this counts": "kad tai tinka.",
  "i'll let you": "Leisiu tau",
  "do the asking": "paklausti",
  "next time": "kitą kartą.",
  "what's the nicest": "Kokią maloniausią",
  "thing someone": "žinutę kas nors",
  "could text you": "galėtų tau parašyti",
  "i wish": "„Norėčiau,",
  "we'd stayed": "kad būtume pasilikę",
  "i'd read": "Perskaityčiau",
  "that twice": "tai dukart.",
  "i'd have trouble": "Man būtų sunku",
  "waiting until tomorrow": "laukti iki rytojaus.",
  "i'd send that": "Aš tai parašyčiau.",
  "i might": "Gal",
  "even mean it": "net rimtai.",
  "what's the most": "Koks pats",
  "romantic thing": "romantiškiausias dalykas,",
  "you've ever done": "kurį esi {m:padaręs|f:padariusi}?",
  "i made pancakes": "Kepiau blynus",
  "i even used": "Net panaudojau",
  "the good plates": "gražiąsias lėkštes.",
  "a real letter": "Tikras laiškas?",
  "i'd keep that": "Aš jį pasilikčiau.",
  "i'd clear": "Atlaisvinčiau",
  "an evening": "vakarą",
  "no problem": "Nieko tokio.",
  "you can": "Gali",
  "just judge": "tiesiog įvertinti",
  "my pancakes": "mano blynus.",
  "can i ask": "Ar galiu paklausti",
  "you something real": "tavęs kai ko rimto?",
  "what are you": "Ko tu",
  "looking for": "ieškai?",
  "i'm a little": "Aš truputį",
  "out of practice": "atpratau.",
  "i was with": "Aš buvau su",
  "something that": "Ko nors, kas",
  "still feels good": "vis dar džiugintų",
  "i can do": "Man tinka",
  "where we are": "kur esame",
  "for telling me": "kad pasakei.",
  "i'm looking for": "Aš ieškau",
  "something steady": "pastovių santykių.",
  "that's okay": "Nieko tokio.",
  "i'd rather hear": "Verčiau išgirsiu",
  "than a guess": "nei spėjimą.",
  "the apple pie": "obuolių pyragu?",
  "i only wanted": "kad norėjau tik",
  "pumpkin pie": "Moliūgų pyragu",
  "i could go": "Užtektų",
  "for one bite": "vieno kąsnio.",
  "maybe six": "Gal šešių.",
  "the chocolate cake": "šokoladiniu tortu?",
  "you get": "Tau tenka",
  "i'll time you": "Matuosiu laiką.",
  "two spoons": "Du šaukšteliai.",
  "a little closer": "truputį arčiau.",
  "i wouldn't share": "Nesidalyčiau",
  "we can": "Galime",
  "just sit here": "tiesiog čia pasėdėti",
  "we both": "Mes dviese",
  "reached for it": "siekėme sąskaitos.",
  "i had": "Aš turėjau",
  "a whole speech": "visą kalbą",
  "rock, paper, scissors": "Akmuo, popierius, žirklės?",
  "winner pays": "Moka laimėtojas.",
  "no, wait": "Ne, palauk.",
  "loser pays": "Moka pralaimėtojas.",
  "no, i insist": "Ne, aš primygtinai siūlau.",
  "i even practiced": "Net repetavau,",
  "saying it": "kaip tai pasakyti",
  "i'll get this": "Aš sumokėsiu.",
  "you can get": "Galėsi sumokėti",
  "the next one": "kitą kartą,",
  "if you like": "jei norėsi.",
  "you got me": "Įtikinai mane.",
  "my last argument": "paskutinis mano argumentas.",
  "half each": "Po pusę.",
  "look at us": "Tik pažiūrėk į mus,",
  "being reasonable": "kaip protingai elgiamės.",
  "i picked rock": "Aš rinkausi akmenį.",
  "i picked paper": "Aš rinkausi popierių.",
  "i picked scissors": "Aš rinkausi žirkles.",
  "you win": "Tu laimėjai.",
  "that means": "Vadinasi,",
  "i pay": "moku aš.",
  "i remembered": "Prisiminiau.",
  "i win": "Aš laimėjau.",
  "you pay": "Tu moki.",
  "i think": "Manau,",
  "i've got": "supratau",
  "the rule now": "taisyklę.",
  "a tie": "Lygiosios.",
  "even our hands": "Net mūsų rankos",
  "same rules": "Tos pačios taisyklės.",
  "i promise": "Pažadu.",
  "that fall wind": "Tas rudens vėjas",
  "always gets": "visada taria",
  "the last word": "paskutinį žodį.",
  "is this": "Ar tai",
  "a move": "bandymas mane sužavėti?",
  "walk slowly": "eiti lėtai.",
  "very slowly": "Labai lėtai.",
  "i wasn't": "Aš",
  "to say goodnight": "atsisveikinti.",
  "say goodnight": "atsisveikinti",
  "live jazz": "gyvas džiazas",
  "next week": "kitą savaitę.",
  "to take you": "tave nusivesti.",
  "there's something": "Yra kai kas,",
  "i almost asked": "ko vos nepaklausiau.",
  "i like you": "Tu man patinki.",
  "we're looking for": "kad ieškome",
  "different things": "skirtingų dalykų",
  "coffee sometime": "Kada nors kavos?",
  "one cup": "Vienas puodelis",
  "not to check": "netikrinti",
  "the light": "apšvietimo.",
  "you'd ask": "kad paklausi.",
  "thank you too": "Ačiū tau irgi.",
  "i'm glad": "Džiaugiuosi,",
  "we did this": "kad susitikome.",
  "i'd like that": "Norėčiau.",
  "start there": "nuo to pradėti.",
  "think about it": "apie tai pagalvoti.",
  "for being honest": "kad kalbi atvirai.",
  "i came": "kad atėjau.",
  "i'm normal": "aš {m:normalus|f:normali}?",
  "a little suspicious": "truputį {sm:įtartinas|sf:įtartina}",
  "we met": "kad susitikome.",
  "should i bring": "Ar turėčiau atnešti",
  "my chances": "mano šansai.",
  "a glass": "Stiklinę",
  "and you": "O tu?",
  "white wine": "Baltojo vyno,",
  "no alcohol": "Be alkoholio",
  "tell lou": "Pasakyk Lu,",
  "i said hi": "kad perduodu linkėjimus.",
  "say something": "Pasakyk ką nors",
  "nice about me": "gero apie mane.",
  "the clam chowder": "tirštą moliuskų sriubą.",
  "the fish": "žuvį",
  "and chips": "su gruzdintomis bulvytėmis.",
  "let's split them": "pasidalijame jais.",
  "no, thanks": "Ne, ačiū.",
  "i'm good": "Man užtenka.",
  "a breakup song": "Dainą apie išsiskyrimą.",
  "happy birthday": "„Su gimimo diena.“",
  "your pick": "tavo pasirinkimas?",
  "i'd take them": "Pasiimčiau juos",
  "i'd have": "Valgyčiau",
  "a really bad": "Labai nevykusį",
  "my favorite": "man labiausiai patinka.",
  "put on": "Įjunk",
  "some jazz": "džiazo.",
  "a text": "Žinutę.",
  "take my napkin": "imk mano servetėlę.",
  "and that's": "Ir tai",
  "just the water": "tik vanduo.",
  "the plates": "lėkštes.",
  "both hands": "abi rankas.",
  "the glass": "stiklinę.",
  "want some": "Nori šiek tiek",
  "it swam away": "ji nuplaukė.",
  "let's ask": "Paklauskime",
  "the server": "padavėjo.",
  "only if": "Tik jei",
  "you insist": "primygtinai siūlai.",
  "but thanks": "bet ačiū.",
  "is lou okay": "Ar Lu viskas gerai?",
  "am i": "Ar man",
  "go ahead": "Pirmyn,",
  "check it": "pažiūrėk.",
  "i like talking": "Man patinka kalbėtis",
  "to you too": "irgi su tavimi.",
  "is that": "Ar tai",
  "lou's final answer": "galutinis Lu atsakymas?",
  "do you cook": "gamini",
  "your laugh": "tavo juokas.",
  "i practiced": "Repetavau",
  "saying hello": "kaip pasisveikinti.",
  "i get jealous": "Pavydžiu.",
  "i take forever": "Aš užtrunku amžinybę,",
  "to text back": "kol atrašau.",
  "i'd rather": "Verčiau",
  "skip that one": "praleisčiau šitą.",
  "i do": "Aš,",
  "if i like": "jei man patinka",
  "i wait": "Laukiu",
  "who's asking": "kas klausia.",
  "i'm still": "„Aš vis dar",
  "thinking about you": "galvoju apie tave.“",
  "i miss": "„Ilgiuosi",
  "your jokes": "tavo juokelių.“",
  "i'll keep that": "Pasiliksiu tai",
  "a secret": "paslaptyje.",
  "i wrote": "Parašiau",
  "a love letter": "meilės laišką.",
  "i canceled plans": "Atšaukiau planus,",
  "to see someone": "kad su kuo nors susitikčiau.",
  "can we": "Ar galime",
  "skip this one": "šitą praleisti?",
  "something serious": "rimtų santykių.",
  "let's see": "Pažiūrėkime,",
  "where it goes": "kaip viskas klostysis.",
  "something fun": "Ko nors smagaus.",
  "nothing serious": "Nieko rimto.",
  "i don't know": "Nežinau",
  "i want": "Noriu",
  "my own": "atskiro deserto.",
  "i'm full": "Aš {m:sotus|f:soti},",
  "let's split": "Padalinkime",
  "that's really sweet": "Kaip miela.",
  "let's play": "Sužaiskime",
  "let me": "leisk man",
  "get it": "sumokėti.",
  "we split it": "padalinkime ją?",
  "you can pay": "gali sumokėti tu.",
  "let's go": "Žaiskime",
  "let's just": "Tiesiog",
  "split it": "padalinkime ją.",
  "take my jacket": "imk mano švarką.",
  "can i": "Ar galiu",
  "walk you home": "palydėti tave namo?",
  "let's walk": "Pasivaikščiokime",
  "a little": "truputį.",
  "i'm fine": "Man viskas gerai,",
  "save me": "Palik man",
  "a seat": "vietą.",
  "when are you": "Kada turėsi",
  "but i'll pass": "bet atsisakysiu.",
  "see you again": "vėl tave pamatyti?",
  "i don't think": "Nemanau,",
  "we should": "kad turėtume.",
  "coffee sounds good": "Kava skamba gerai.",
  "but thank you": "bet ačiū.",
  "i'd rather not": "Verčiau",
  "meet again": "daugiau nesusitikčiau.",
  "let's leave it": "Tiesiog sustokime",
};

const idiomSplits: Record<string, string> = {
  "a little mystery": "The partitive sense of “a little” is carried by šiek tiek and the genitive.",
  "a spare": "The noun is an extra first impression, with the implied object carried by the Lithuanian adjective.",
  "go through lou": "A literal trip through a place loses the meaning of getting Lou's approval.",
  "good call": "“Call” means a decision here, rather than a phone call.",
  "i take forever": "“Forever” exaggerates a delay. It does not literally mean eternity.",
  "making plans": "“Make” here means planning, rather than making a physical object.",
  "now we're talking": "In this reply, “talking” expresses enthusiasm about a suggestion.",
  "out loud": "“Out” has no spatial meaning here. The phrase means audibly.",
  "play it cool": "“Play” and “cool” together describe acting relaxed. “It” has no referent.",
  "putting on": "The particle “on” changes “put” to playing music.",
  "sat down": "Lithuanian sėstis carries the change to a seated position in the verb.",
  "the final say": "“Say” is the deciding word or vote here, not the verb “sakyti”.",
  "the first move": "The noun describes taking the initiative in the relationship.",
  "the last one": "The prop-word “one” stands for one clam and is carried by the adjective in Lithuanian.",
  "to text back": "“Back” means replying. Translating it as a direction would change the meaning.",
  "where i stand": "This is about the other person's attitude, so the gloss gives the figurative sense of position.",
};

export const eveningMerges: NonNullable<SituationDef["merges"]> = Object.fromEntries(
  Object.entries(checkedGlosses).map(([en, lt]) => {
    const idiom = idiomSplits[en];
    return [en, {
      reason: idiom ? "lexical_expression" : "grammatical_fusion",
      split: idiom ?? `Splitting as “${en.replaceAll(" ", " | ")}” would require realigning the checked gloss „${lt}“.`,
      minimal: "The scope of the corresponding checked Lithuanian chunk.",
    }];
  }),
);

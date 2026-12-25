// Checked interlinear text from final-mh.json.
import { t } from "../dsl";
import type { HintGroup, SentSrc, SituationDef } from "../types";

export const eveningLines: Record<string, SentSrc[]> = {
  // first_impression
  mh_first_online: [
    t("Oh, | good. | You're | real. | You | seemed | suspiciously | normal | online.", "O, | gerai. | Tu esi | {m:tikras|f:tikra}. | Tu | atrodei | įtartinai | {m:normalus|f:normali} | internete.", "O, gerai. Pasirodo, tu tikrai egzistuoji. Internete atrodei įtartinai {m:normalus|f:normali}."),
  ],
  mh_first_lou: [
    t("I | should | warn | you | about | Lou, | my | cat. | Second | dates | go through | Lou.", "Aš | turėčiau | perspėti | tave | dėl | Lu, | savo | katės. | Antri | pasimatymai | priklauso nuo | Lu.", "Turiu tave perspėti dėl savo katės Lu. Dėl antro pasimatymo sprendžia Lu.", { flags: { 10: "“Go through” means Lou has to approve the second date." } }),
    t("I | should | tell | you | about | Lou, | my | cat. | Lou | gets | the | final | say | on | second | dates.", "Aš | turėčiau | papasakoti | tau | apie | Lu, | savo | katę. | Lu | taria | — | paskutinį | žodį | dėl | antrų | pasimatymų.", "Turėčiau papasakoti apie savo katę Lu. Dėl antro pasimatymo paskutinį žodį taria Lu."),
  ],
  mh_first_normal: [
    t("For now. | We | just | sat down.", "Kol kas. | Mes | ką tik | atsisėdome.", "Kol kas. Juk ką tik atsisėdome.", { flags: { 0: "“For now” means for the present, until something changes." } }),
  ],
  mh_first_tease: [
    t("Fair. | I | did | pick | the | table | with | the | best | light.", "Teisingai. | Aš | tikrai | pasirinkau | — | stalą | su | — | geriausia | šviesa.", "Tavo tiesa. Specialiai rinkausi stalą, kur geriausia šviesa."),
  ],
  mh_first_glad: [
    t("Me | too. | I | like | this | better | than | texting.", "Aš | irgi. | Man | patinka | tai | labiau | nei | susirašinėjimas žinutėmis.", "Aš irgi. Man taip labiau patinka nei susirašinėti."),
  ],
  mh_lou_likes: [
    t("Tuna. | Then | sunny | windows. | Then | me.", "Tuną. | Paskui | saulėtus | langus. | Paskui | mane.", "Tuną. Paskui saulėtas palanges. Tik tada mane."),
  ],
  mh_lou_treats: [
    t("Smart. | Lou | has | expensive | taste.", "Protinga. | Lu | turi | brangų | skonį.", "Protinga. Lu mėgsta brangius skanėstus."),
  ],
  mh_lou_chances: [
    t("Good. | I | might be | on your side.", "Gerai. | Aš | galėčiau būti | tavo pusėje.", "Gerai. Gal aš tavo pusėje.", { flags: { 3: "“On your side” means supporting you." } }),
  ],
  // drinks_banter
  mh_drinks_glance: [
    t("Good. | Now | I | can | pretend | I'm | looking | at | your | drink.", "Gerai. | Dabar | aš | galiu | apsimesti, | kad aš | žiūriu | į | tavo | gėrimą.", "Gerai. Dabar galiu apsimesti, kad žiūriu į tavo gėrimą."),
  ],
  mh_drinks_company: [
    t("Of course. | I'm | here | for | the | company.", "Žinoma. | Aš esu | čia | dėl | — | kompanijos.", "Žinoma. Aš čia dėl kompanijos.", { flags: { 0: "“Of course” is a fixed expression meaning certainly or naturally." } }),
  ],
  // running_joke
  mh_lou_drink_beat: [
    t("Lou | lets | me | pick | my | drink. | Big | night | for me.", "Lu | leidžia | man | išsirinkti | savo | gėrimą. | Svarbus | vakaras | man.", "Lu leidžia man {sm:pačiam|sf:pačiai} išsirinkti gėrimą. Nemažas įvykis."),
  ],
  mh_lou_kitchen: [
    t("I | cook. | Lou | judges. | Nobody | asks | who | pays | rent.", "Aš | gaminu. | Lu | vertina. | Niekas | neklausia, | kas | moka | nuomą.", "Aš gaminu. Lu vertina. Niekas neklausia, kas moka nuomą."),
  ],
  mh_lou_check: [
    t("Lou | would sit | on | the | check. | Problem | solved.", "Lu | atsisėstų | ant | — | sąskaitos. | Problema | išspręsta.", "Lu atsisėstų ant sąskaitos. Ir problemos nebėra."),
  ],
  mh_lou_walk: [
    t("Lou | expects | me | home. | Lou | can | wait | one more | minute.", "Lu | laukia | manęs | namie. | Lu | gali | palaukti | dar vieną | minutę.", "Lu laukia manęs namie. Gali palaukti dar minutę."),
  ],
  mh_lou_payoff: [
    t("I | checked | with | Lou. | Two | slow | blinks. | That's | a | yes.", "Aš | pasitariau | su | Lu. | Du | lėti | mirktelėjimai. | Tai | — | taip.", "Pasitariau su Lu. Dukart lėtai mirktelėjo. Vadinasi, sutinka."),
  ],
  mh_lou_word: [
    t("I | can | talk you up. | Lou | might | even | listen.", "Aš | galiu | tave pagirti. | Lu | gal | net | paklausys.", "Galiu Lu apie tave gerai atsiliepti. Gal Lu net paklausys.", { flags: { 2: "“Talk you up” means say good things about you so someone else will think well of you." } }),
  ],
  // food_order
  mh_food_ask: [
    t("So, | what | looks | good?", "Tai | kas | atrodo | skaniai?", "Na, kas tau atrodo skaniai?"),
    t("See | anything | you | like?", "Ar matai | ką nors, | kas tau | patinka?", "Matai ką nors, kas tau patinka?"),
  ],
  mh_food_cod: [
    t("I'm | getting | the | cod. | I | always | get | the | cod. | I'm | very | wild.", "Aš | imu | — | menkę. | Aš | visada | imu | — | menkę. | Aš esu | labai | {sm:nenuspėjamas|sf:nenuspėjama}.", "Imsiu menkę. Visada imu menkę. Štai {sm:koks|sf:kokia} aš {sm:nenuspėjamas|sf:nenuspėjama}."),
  ],
  mh_food_share: [
    t("Want | to | split | some | fried | clams?", "Ar nori | — | pasidalyti | keliais | gruzdintais | moliuskais?", "Nori pasidalyti gruzdintais moliuskais?"),
    t("How about | fried | clams | to | share?", "Gal | gruzdintais | moliuskais | — | pasidalyti?", "Gal pasidalykime gruzdintais moliuskais?", { flags: { 0: "“How about” introduces a suggestion. Lithuanian often uses gal." } }),
  ],
  mh_food_chowder: [
    t("Good | choice. | Would it be | weird | if | I | asked for | a | second | spoon?", "Geras | pasirinkimas. | Ar būtų | keista, | jei | aš | paprašyčiau | — | antro | šaukšto?", "Geras pasirinkimas. Ar būtų keista, jei paprašyčiau antro šaukšto?"),
  ],
  mh_food_lobster: [
    t("A | lobster | roll. | I | see | you | came | here | to impress | me.", "— | omaro | sumuštinis. | Aš | matau, | kad tu | atėjai | čia | sužavėti | manęs.", "Omaro sumuštinis. Matau, atėjai manęs sužavėti."),
  ],
  mh_food_fries: [
    t("Good call. | I | was hoping | to steal | a | fry.", "Geras pasirinkimas. | Aš | tikėjausi | nugvelbti | — | bulvytę.", "Geras pasirinkimas. Tikėjausi nugvelbti vieną bulvytę.", { flags: { 0: "“Good call” means that was a good choice or a good idea." } }),
  ],
  mh_food_decisive: [
    t("Look at you, | making | a | decision. | I've read | the | same | page | three | times.", "Oho, | priimi | — | sprendimą. | Aš perskaičiau | — | tą patį | puslapį | tris | kartus.", "O, jau išsirinkai. Aš tą patį puslapį perskaičiau tris kartus.", { flags: { 0: "“Look at you” is a playful reaction to what someone just did." } }),
  ],
  mh_food_yes: [
    t("Great. | I | make no | promises | about | the | last one.", "Puiku. | Aš | neduodu | pažadų | dėl | — | paskutinio.", "Puiku. Dėl paskutinio nieko nežadu."),
  ],
  mh_food_no: [
    t("Sure. | More | room | for | dessert.", "Gerai. | Daugiau | vietos | — | desertui.", "Gerai. Liks daugiau vietos desertui."),
  ],
  // topic_followups
  mh_topic_job: [
    t("At | weddings, | I | hear | everything. | What's | the | worst | song | to | play | at | one?", "Per | vestuves, | aš | girdžiu | viską. | Kokia yra | — | blogiausia | daina, | — | kurią galima paleisti | per | vestuves?", "Per vestuves visko prisiklausau. Kokios dainos ten geriau neleisti?"),
  ],
  mh_topic_hobby: [
    t("When | I | cook, | I | always | make | too | much. | What | would you do | with | the | leftovers?", "Kai | aš | gaminu, | aš | visada | pagaminu | per | daug. | Ką | tu darytum | su | — | likučiais?", "Kai gaminu, visada pagaminu per daug. Ką darytum su likučiais?"),
  ],
  mh_topic_travel: [
    t("In {C}, | I | bought | a | bigger | bag | just | for | snacks. | What | would you bring | home?", "{C:loc} | aš | nusipirkau | — | didesnį | krepšį | vien | — | užkandžiams. | Ką | tu parsivežtum | namo?", "{C:loc} nusipirkau didesnį krepšį vien užkandžiams. Ką tu parsivežtum namo?"),
  ],
  mh_topic_music: [
    t("Jazz | for | dinner. | Disco | for | the | dishes. | What | are | we | putting on?", "Džiazas | — | vakarienei. | Disko | — | — | indams. | Ką | — | mes | paleisime?", "Per vakarienę – džiazas. Plaunant indus – disko. Ką paleisime?", { flags: { 10: "“Putting on” music means starting to play it." } }),
  ],
  mh_topic_job_breakup: [
    t("Ouch. | Though | I've | seen | people | dance | to | worse.", "Oi. | Nors | aš esu | {sm:matęs|sf:mačiusi} | žmones | šokant | pagal | prastesnes.", "Oi. Nors esu {sm:matęs|sf:mačiusi}, kaip žmonės šoka ir pagal prastesnes."),
  ],
  mh_topic_job_birthday: [
    t("Good one. | Now | I | want | to see | who | starts | singing.", "Geras. | Dabar | aš | noriu | pamatyti, | kas | pradės | dainuoti.", "Geras. Dabar norėčiau pamatyti, kas pradės dainuoti."),
  ],
  mh_topic_job_back: [
    t("“My Heart Will Go On.” | Everybody | cries. | Even | the | DJ.", "„My Heart Will Go On“. | Visi | verkia. | Net | — | didžėjus.", "„My Heart Will Go On“. Visi apsiverkia. Net didžėjus."),
  ],
  mh_topic_hobby_home: [
    t("Deal. | But | I | want | my | container | back. | In person.", "Sutarta. | Bet | aš | noriu | savo | dėžutės | atgal. | Asmeniškai.", "Sutarta. Bet dėžutę grąžink. Asmeniškai.", { flags: { 7: "“In person” means meeting or doing something face to face." } }),
  ],
  mh_topic_hobby_seconds: [
    t("Good. | I | was hoping | you'd | stay | a little | longer.", "Gerai. | Aš | tikėjausi, | tu | pasiliksi | truputį | ilgiau.", "Gerai. Tikėjausi, kad pasiliksi truputį ilgiau."),
  ],
  mh_topic_hobby_back: [
    t("Something | easy. | I | may | be | a little | distracted.", "Ką nors | paprasto. | Aš | gal | būsiu | truputį | {sm:išsiblaškęs|sf:išsiblaškiusi}.", "Ką nors paprasto. Galiu būti truputį {sm:išsiblaškęs|sf:išsiblaškiusi}."),
  ],
  mh_topic_travel_snacks: [
    t("So | we | need | two | bags. | Good | to know.", "Vadinasi, | mums | reikia | dviejų | krepšių. | Gerai | žinoti.", "Reikia dviejų krepšių. Gerai žinoti."),
  ],
  mh_topic_travel_photos: [
    t("Good. | You | can | be | in | one | of | mine.", "Gerai. | Tu | gali | būti | — | vienoje | iš | maniškių.", "Gerai. Vienoje iš mano nuotraukų galėtum būti ir tu."),
  ],
  mh_topic_travel_souvenir: [
    t("Get | me | a | fridge | magnet. | The | uglier, | the | better.", "Parvežk | man | — | šaldytuvo | magnetuką. | Kuo | bjauresnį, | tuo | geriau.", "Parvežk man magnetuką ant šaldytuvo. Kuo bjauresnį, tuo geriau.", { flags: { 5: "“The …, the …” links two comparisons; Lithuanian says kuo …, tuo ….", 7: "“The …, the …” links two comparisons; Lithuanian says kuo …, tuo …." } }),
  ],
  mh_topic_music_disco: [
    t("You | pick | the | song. | I'll | embarrass myself.", "Tu | išrink | — | dainą. | Aš | apsijuoksiu.", "Tu išrink dainą. Apsijuokti palik man."),
  ],
  mh_topic_music_jazz: [
    t("Good. | It's | easier | to hear | you | say | nice | things.", "Gerai. | Tai yra | lengviau | išgirsti | tave | {m:sakantį|f:sakančią} | malonius | dalykus.", "Gerai. Lengviau išgirsti, kai sakai ką nors mielo."),
  ],
  // lightning_new
  mh_light_contact: [
    t("Goodnight | text | or | a | call?", "Prieš miegą | žinutė | ar | — | skambutis?", "Žinutė prieš miegą ar skambutis?"),
  ],
  mh_light_sound: [
    t("Rain | on | the | roof | or | waves | outside?", "Lietus | ant | — | stogo | ar | bangos | lauke?", "Lietaus barbenimas į stogą ar bangų ošimas už lango?"),
  ],
  mh_light_length: [
    t("One | long | date | or | two | short | ones?", "Vienas | ilgas | pasimatymas | ar | du | trumpi | pasimatymai?", "Vienas ilgas pasimatymas ar du trumpi?"),
  ],
  mh_light_text: [
    t("Good. | Gives | me | time | to delete | the | third | exclamation point.", "Gerai. | Suteikia | man | laiko | ištrinti | — | trečią | šauktuką.", "Gerai. Turėsiu laiko ištrinti trečią šauktuką."),
  ],
  mh_light_call: [
    t("Good. | I | like | hearing | you | laugh.", "Gerai. | Man | patinka | girdėti | tave | {m:besijuokiantį|f:besijuokiančią}.", "Gerai. Man patinka girdėti, kaip juokiesi."),
  ],
  mh_light_contact_both: [
    t("Text | first, | then | call? | Look at you, | making | plans.", "Ar žinutė | pirma, | tada | skambutis? | Oho, | kuri | planus.", "Pirma žinutė, tada skambutis? Oho, jau planuoji.", { flags: { 4: "“Look at you” is a playful reaction to what someone just did." } }),
  ],
  mh_light_rain: [
    t("Good. | You | pick | the | movie. | I | always | pause | to talk.", "Gerai. | Tu | išrink | — | filmą. | Aš | visada | sustabdau filmą, | kad pasikalbėtume.", "Gerai. Filmą išrink tu. Aš vis jį stabdau, kad galėtume pasikalbėti."),
  ],
  mh_light_waves: [
    t("Me | too. | I | sleep | with | the | window | open | just | to hear | them.", "Aš | irgi. | Aš | miegu | su | — | langu | atviru | vien tam, | kad girdėčiau | jas.", "Aš irgi. Miegu prie atviro lango vien tam, kad girdėčiau bangas."),
  ],
  mh_light_sound_both: [
    t("A | cabin | on | the | beach? | That's | a | very | ambitious | second | date.", "— | Namelis | — | — | paplūdimyje? | Tai | — | labai | ambicingas | antras | pasimatymas.", "Namelis paplūdimyje? Labai ambicingas antras pasimatymas."),
  ],
  mh_light_long: [
    t("Good. | I | was hoping | you'd | say | that.", "Gerai. | Aš | tikėjausi, | tu | pasakysi | tai.", "Gerai. Tikėjausi, kad taip pasakysi."),
  ],
  mh_light_short: [
    t("Two | first | impressions? | I | could use | a | spare.", "Ar du | pirmi | įspūdžiai? | Man | praverstų | — | atsarginis.", "Du pirmi įspūdžiai? Atsarginis praverstų."),
  ],
  mh_light_length_both: [
    t("Three | dates? | Now we're talking.", "Ar trys | pasimatymai? | Štai čia tai suprantu.", "Trys pasimatymai? Štai čia tai suprantu!", { flags: { 2: "“Now we're talking” shows that you really like the suggestion." } }),
  ],
  // mishap_spill
  mh_spill_open: [
    t("Oh, | no. | I | was trying | to look | cool.", "Oi, | ne. | Aš | stengiausi | atrodyti | {sm:kietas|sf:kieta}.", "Oi, ne. O aš taip stengiausi gerai pasirodyti."),
    t("Oh, | no. | I | swear | I | can | usually | drink | water.", "Oi, | ne. | Aš | prisiekiu, | aš | galiu | paprastai | gerti | vandenį.", "Oi, ne. Prisiekiu, paprastai moku atsigerti vandens."),
  ],
  mh_spill_retry: [
    t("Okay, | dry | table. | Can | I | try | that | again?", "Gerai, | sausas | stalas. | Ar galiu | aš | pabandyti | tai | dar kartą?", "Gerai, stalas sausas. Galiu pabandyti dar kartą?"),
  ],
  mh_spill_kind: [
    t("Thanks. | You're | being | really | nice | about | this.", "Ačiū. | Tu | elgiesi | tikrai | maloniai | dėl | šito.", "Ačiū. Labai gražiai į tai reaguoji."),
  ],
  mh_spill_funny: [
    t("Wait | till | you | see | me | with | a | fork.", "Palauk, | kol | tu | pamatysi | mane | su | — | šakute.", "Palauk, kol pamatysi mane su šakute."),
  ],
  mh_spill_practical: [
    t("Good call. | I'll grab | more | napkins.", "Gera mintis. | Aš paimsiu | daugiau | servetėlių.", "Gera mintis. Paimsiu daugiau servetėlių.", { flags: { 0: "“Good call” means that was a good choice or a good idea." } }),
  ],
  mh_spill_both: [
    t("Two | hands. | Very | romantic.", "Dvi | rankos. | Labai | romantiška.", "Dvi rankos. Labai romantiška."),
  ],
  mh_spill_hold: [
    t("See? | We | make | a | good | team.", "Ar matai? | Mes | sudarome | — | gerą | komandą.", "Matai? Gera iš mūsų komanda."),
  ],
  // mishap_wrong
  mh_wrong_salad: [
    t("I | ordered | cod. | Is | it | hiding | under | the | lettuce?", "Aš | užsisakiau | menkę. | Ar | ji | slepiasi | po | — | salotomis?", "Užsisakiau menkę. Gal ji slepiasi po salotų lapais?"),
  ],
  mh_wrong_fixed: [
    t("Here's | the | cod. | Want | the | first | bite?", "Štai | — | menkė. | Ar nori | — | pirmo | kąsnio?", "Štai ir menkė. Nori paragauti pirmiau už mane?"),
  ],
  mh_wrong_kind: [
    t("That's | sweet. | You | make it hard | to play it cool.", "Tai | miela. | Tu | trukdai | apsimesti, kad nesijaudinu.", "Kaip miela. Su tavimi sunku apsimesti, kad visai nesijaudinu.", { flags: { 4: "“Play it cool” means act relaxed even when you feel nervous or excited." } }),
  ],
  mh_wrong_swim: [
    t("I | hope | it | texts | when | it | gets | home.", "Aš | tikiuosi, | ji | parašys žinutę, | kai | ji | pareis | namo.", "Tikiuosi, parašys, kai pareis namo."),
  ],
  mh_wrong_server: [
    t("Good call. | I'll ask | when | they | come by.", "Gera mintis. | Aš paklausiu, | kai | jie | prieis.", "Gera mintis. Paklausiu, kai vėl prieis.", { flags: { 0: "“Good call” means that was a good choice or a good idea.", 4: "“Come by” here means come over to the table." } }),
  ],
  mh_wrong_share: [
    t("I | insist. | I | can | always | order | another | salad.", "Aš | reikalauju. | Aš | galiu | visada | užsisakyti | dar vienų | salotų.", "Tikrai siūlau. Visada galiu užsisakyti dar salotų."),
  ],
  mh_wrong_no: [
    t("Sure. | More | for | me. | We | both | win.", "Žinoma. | Daugiau | — | man. | Mes | dviese | laimime.", "Žinoma. Man daugiau lieka. Abu laimime."),
  ],
  // mishap_phone
  mh_phone_buzz: [
    t("You | know, | I | really | like... | Oh. | That's | Lou's | camera.", "Tu | žinai, | man | labai | patinka... | O. | Tai | Lu | kamera.", "Žinai, man labai patinka... O. Čia Lu kamera."),
  ],
  mh_phone_resume: [
    t("Lou's | sitting | on | my | clean | shirt. | Anyway, | I | really | like | talking | to | you.", "Lu | sėdi | ant | mano | švarių | marškinių. | Šiaip ar taip, | man | labai | patinka | kalbėtis | su | tavimi.", "Lu sėdi ant mano švarių marškinių. O aš norėjau pasakyti, kad man labai patinka su tavimi kalbėtis."),
  ],
  mh_phone_kind: [
    t("Yeah. | Lou | just | likes | to make sure | I'm never | too | happy.", "Taip. | Lu | tiesiog | mėgsta | pasirūpinti, | kad aš niekada nebūčiau | pernelyg | {sm:laimingas|sf:laiminga}.", "Taip. Lu tik rūpinasi, kad niekada nebūčiau per daug {sm:laimingas|sf:laiminga}.", { flags: { 4: "“Make sure” means check or see to it that something is true." } }),
  ],
  mh_phone_trouble: [
    t("Probably. | I'll say | you | were | very | polite.", "Turbūt. | Aš pasakysiu, | kad tu | buvai | labai | {m:mandagus|f:mandagi}.", "Turbūt. Pasakysiu, kad buvai labai {m:mandagus|f:mandagi}."),
  ],
  mh_phone_check: [
    t("Thanks. | I'll | just | take a quick look.", "Ačiū. | Aš | tik | greitai žvilgtelėsiu.", "Ačiū. Tik greitai žvilgtelėsiu.", { flags: { 3: "“Take a quick look” means look at something briefly." } }),
  ],
  mh_phone_mutual: [
    t("Good. | I | was hoping | it | wasn't | just | me.", "Gerai. | Aš | tikėjausi, | kad taip | buvo ne | vien | man.", "Gerai. Tikėjausi, kad ir tau."),
  ],
  mh_phone_final: [
    t("Lou's busy. | I'll risk | speaking | for | myself.", "Lu turi reikalų. | Aš surizikuosiu | kalbėti | už | save.", "Lu turi reikalų. Surizikuosiu kalbėti savo vardu."),
  ],
  // awkward_pause
  mh_pause_open: [
    t("Wow. | Even | the | forks | are | doing more talking | than | we | are.", "Oho. | Net | — | šakutės | — | daugiau kalbasi | negu | mes | kalbamės.", "Oho. Net šakutės kalbasi daugiau už mus."),
  ],
  mh_pause_self: [
    t("Okay, | my | turn. | I | almost canceled | because | I | was | nervous. | I'm | really | glad | I didn't.", "Gerai, | mano | eilė. | Aš | vos neatšaukiau, | nes | aš | buvau | {sm:susijaudinęs|sf:susijaudinusi}. | Aš | labai | džiaugiuosi, | kad neatšaukiau.", "Gerai, mano eilė. Taip jaudinausi, kad vos neatšaukiau pasimatymo. Labai džiaugiuosi, kad neatšaukiau."),
  ],
  mh_pause_cook: [
    t("Pancakes. | Just | don't ask | for them | before | ten.", "Blynus. | Tik | neprašyk | jų | iki | dešimtos.", "Blynus. Tik neprašyk jų anksčiau nei dešimtą."),
  ],
  mh_pause_compliment: [
    t("Good. | I | was trying | to laugh | less. | That | was | exhausting.", "Gerai. | Aš | stengiausi | juoktis | mažiau. | Tai | buvo | varginantis dalykas.", "Gerai. Stengiausi mažiau juoktis. Kaip mane tai išvargino!"),
  ],
  mh_pause_secret: [
    t("Me | too. | In | the | car. | I | didn't practice | this | part.", "Aš | irgi. | — | — | Mašinoje. | Aš | nerepetavau | šitos | vietos.", "Aš irgi. Mašinoje. Šitos vietos nerepetavau."),
  ],
  // spicy_red_flag
  mh_red_ask: [
    t("What | would your ex warn | me | about?", "Dėl ko | tavo buvusi antroji pusė perspėtų | mane | —?", "Dėl ko mane perspėtų žmogus, su kuriuo anksčiau draugavai?"),
  ],
  mh_red_own: [
    t("Mine | would say | I | try | to fix | things | when | I | should | just | listen.", "Mano buvusi antroji pusė | pasakytų, | kad aš | bandau | sutvarkyti | dalykus, | kai | aš | turėčiau | tiesiog | klausytis.", "Apie mane pasakytų, kad bandau viską sutvarkyti, kai reikėtų tiesiog išklausyti."),
  ],
  mh_red_jealous: [
    t("Thanks | for saying | it. | That's | hard | to say | out loud.", "Ačiū, | kad pasakei | tai. | Tai | sunku | pasakyti | garsiai.", "Ačiū, kad pasakei. Nelengva tai pasakyti garsiai.", { flags: { 6: "“Out loud” means in a voice that can be heard." } }),
  ],
  mh_red_text: [
    t("I'm great at | waiting. | I | check | my | phone | very | calmly | every | six | seconds.", "Aš puikiai moku | laukti. | Aš | tikrinu | savo | telefoną | labai | ramiai | kas | šešias | sekundes.", "Aš puikiai moku laukti. Kas šešias sekundes labai ramiai patikrinu telefoną."),
  ],
  mh_red_pass: [
    t("Fair. | We | can | leave | a little | mystery.", "Suprantama. | Mes | galime | palikti | truputį | paslapties.", "Suprantama. Tegul lieka šiek tiek paslapties."),
  ],
  // spicy_first_move
  mh_sp_move_ask: [
    t("Who | usually | makes | the | first | move, | you | or | them?", "Kas | paprastai | žengia | — | pirmą | žingsnį, | tu | ar | kitas žmogus?", "Kas paprastai žengia pirmą žingsnį – tu ar kitas žmogus?"),
  ],
  mh_sp_move_own: [
    t("Usually | them. | I'm | trying | something | different | tonight.", "Paprastai | kitas žmogus. | Aš | bandau | ką nors | kitokio | šįvakar.", "Paprastai kitas žmogus. Šįvakar bandau kitaip."),
  ],
  mh_sp_move_yes: [
    t("Good. | I | like | knowing | where I stand.", "Gerai. | Man | patinka | žinoti, | ko galiu tikėtis.", "Gerai. Man patinka aiškumas.", { flags: { 4: "“Where I stand” means how the other person feels about me or the situation." } }),
  ],
  mh_sp_move_sign: [
    t("I'm | sitting | right here | hoping | this | counts.", "Aš | sėdžiu | čia pat | ir tikiuosi, | kad tai | laikoma ženklu.", "Sėdžiu čia pat ir tikiuosi, kad šito užtenka kaip ženklo."),
  ],
  mh_sp_move_depends: [
    t("Smart. | I'll let | you | do the asking | next | time.", "Gudru. | Aš leisiu | tau | paklausti | kitą | kartą.", "Gudru. Kitą kartą galėsi klausti tu."),
  ],
  // spicy_tomorrow_text
  mh_sp_text_ask: [
    t("What's | the | nicest | thing | someone | could | text | you | tomorrow?", "Koks yra | — | maloniausias | dalykas, | kurį kas nors | galėtų | parašyti žinute | tau | rytoj?", "Kokią žinutę būtų maloniausia gauti rytoj?"),
  ],
  mh_sp_text_own: [
    t("“I | wish | we'd stayed | longer.” | I'd read | that | twice.", "„Aš | norėčiau, | kad būtume pasilikę | ilgiau.“ | Perskaityčiau | tai | dukart.", "„Gaila, kad nepasilikome ilgiau.“ Perskaityčiau dukart."),
  ],
  mh_sp_text_think: [
    t("Good one. | I'd have | trouble | waiting | until | tomorrow.", "Geras. | Man būtų | sunku | išlaukti | iki | rytojaus.", "Geras. Man būtų sunku išlaukti iki rytojaus."),
  ],
  mh_sp_text_jokes: [
    t("I'd send | that. | I | might | even | mean | it.", "Parašyčiau | tai. | Aš | gal | net | nuoširdžiai sakyčiau | tai.", "Parašyčiau. Gal net rimtai."),
  ],
  mh_sp_text_pass: [
    t("Noted. | I'll leave | a little | mystery | for | tomorrow.", "Supratau. | Aš paliksiu | truputį | paslapties | — | rytojui.", "Supratau. Paliksiu truputį paslapties rytojui."),
  ],
  // spicy_romantic_gesture
  mh_sp_romance_ask: [
    t("What's | the | most romantic | thing | you've | ever | done?", "Koks yra | — | romantiškiausias | dalykas, | kurį tu esi | kada nors | {m:padaręs|f:padariusi}?", "O ką romantiškiausio esi {m:padaręs|f:padariusi}?"),
  ],
  mh_sp_romance_own: [
    t("I | made | pancakes | at midnight. | I | even | used | the | good | plates.", "Aš | kepiau | blynus | vidurnaktį. | Aš | net | panaudojau | — | gerąsias | lėkštes.", "Vidurnaktį kepiau blynus. Net ištraukiau gražiąsias lėkštes."),
  ],
  mh_sp_romance_letter: [
    t("A | real | letter? | Careful. | I'd keep | that.", "— | Tikras | laiškas? | Atsargiai. | Pasilikčiau | tą laišką.", "Tikras laiškas? Atsargiai. Aš tokį pasilikčiau."),
  ],
  mh_sp_romance_plans: [
    t("Good one. | I'd clear | an | evening | for | you.", "Geras. | Atlaisvinčiau | — | vakarą | — | tau.", "Geras atsakymas. Dėl tavęs ir aš atlaisvinčiau vakarą."),
  ],
  mh_sp_romance_pass: [
    t("No problem. | You | can | just | judge | my | pancakes.", "Nieko tokio. | Tu | gali | tiesiog | įvertinti | mano | blynus.", "Nieko tokio. Gali tiesiog įvertinti mano blynus.", { flags: { 0: "“No problem” here means that's okay." } }),
  ],
  // looking_for
  mh_intent_ask: [
    t("Can | I | ask | you | something | real? | What | are | you | looking for?", "Ar galiu | aš | paklausti | tavęs | kai ko | rimto? | Ko | — | tu | ieškai?", "Galiu paklausti kai ko rimto? Ko tu iš tikrųjų ieškai?", { flags: { 9: "“Look for” means try to find something. Here it's about what you want from dating." } }),
  ],
  mh_intent_admit: [
    t("I'm | a little | out of practice. | I | was | with | someone | for years.", "Aš esu | truputį | {sm:atpratęs|sf:atpratusi}. | Aš | buvau | su | kažkuo | daug metų.", "Aš truputį atpratau. Daug metų buvau su vienu žmogumi.", { flags: { 2: "“Out of practice” means you haven't done something for a while and feel a little rusty." } }),
  ],
  mh_intent_serious: [
    t("Me | too. | Something | that | still | feels good | on | a | Tuesday.", "Aš | irgi. | Ko nors, | kas | vis dar | džiugina | — | — | antradienį.", "Aš irgi. Norėčiau ko nors, kas džiugintų ir eilinį antradienį."),
  ],
  mh_intent_see: [
    t("I | can do slow. | I'm | enjoying | where | we | are | right now.", "Aš | galiu neskubėti. | Aš | mėgaujuosi | tuo, kur | mes | esame | kaip tik dabar.", "Galiu neskubėti. Man gera ir taip, kaip yra dabar.", { flags: { 1: "“Can do slow” is a casual way of saying that taking things slowly is fine." } }),
  ],
  mh_intent_casual: [
    t("Thanks | for telling | me. | I'm | looking for | something | steady.", "Ačiū, | kad pasakei | man. | Aš | ieškau | ko nors | pastovaus.", "Ačiū, kad pasakei. Aš ieškau pastovių santykių.", { flags: { 4: "“Look for” means try to find something. Here it's about what you want from dating." } }),
  ],
  mh_intent_unsure: [
    t("That's okay. | I'd | rather | hear | that | than | a | guess.", "Nieko tokio. | Aš | verčiau | išgirsčiau | tai | negu | — | spėjimą.", "Nieko tokio. Man mieliau išgirsti „dar nežinau“ nei kokį nors spėjimą."),
  ],
  // dessert
  mh_dessert_offer: [
    t("Want | to | split | the | apple | pie? | I'll pretend | I | only | wanted | half.", "Ar nori | — | pasidalyti | — | obuolių | pyragu? | Apsimesiu, kad | aš | tik | norėjau | pusės.", "Nori pasidalyti obuolių pyragu? Apsimesiu, kad norėjau tik pusės."),
    t("Pumpkin | pie | to share? | I | could go for | one | bite. | Maybe | six.", "Ar moliūgų | pyragu | pasidalyti? | Man | visai norėtųsi | vieno | kąsnio. | Gal | šešių.", "Gal pasidalykime moliūgų pyragu? Man užtektų vieno kąsnio. Gal šešių.", { flags: { 4: "“Could go for” means would like something, often food or a drink." } }),
    t("Want | to | split | the | chocolate | cake? | You | get | the | first | bite. | I'll time | you.", "Ar nori | — | pasidalyti | — | šokoladiniu | tortu? | Tau | tenka | — | pirmas | kąsnis. | Aš matuosiu laiką | tau.", "Gal pasidalykime šokoladiniu tortu? Pirmas kąsnis tavo. Žiūrėsiu, kiek užtruksi."),
  ],
  mh_dessert_spoons: [
    t("Two | spoons. | Good. | I | was hoping | to get | a little | closer.", "Du | šaukštai. | Gerai. | Aš | tikėjausi | atsidurti | truputį | arčiau.", "Du šaukšteliai. Gerai. Tikėjausi prisėsti truputį arčiau."),
  ],
  mh_dessert_own: [
    t("Good call. | I | wouldn't share | with | me | either.", "Gera mintis. | Aš | nesidalyčiau | su | savimi | irgi.", "Protinga. Su savimi ir aš nesidalyčiau.", { flags: { 0: "“Good call” means that was a good choice or a good idea." } }),
  ],
  mh_dessert_full: [
    t("Okay. | We | can | just | sit | here | a little | longer.", "Gerai. | Mes | galime | tiesiog | sėdėti | čia | truputį | ilgiau.", "Gerai. Galime tiesiog dar truputį pasėdėti."),
  ],
  // check_negotiation
  mh_check_reach: [
    t("We | both | reached for | it. | I | had | a | whole | speech | ready.", "Mes | dviese | siekėme | jos. | Aš | turėjau | — | visą | kalbą | {sm:paruošęs|sf:paruošusi}.", "Sąskaitos siekėme vienu metu. O aš visą kalbą buvau {sm:paruošęs|sf:paruošusi}."),
  ],
  mh_check_game: [
    t("Rock, | paper, | scissors? | Winner | pays. | No, | wait. | Loser | pays.", "Akmuo, | popierius, | žirklės? | Laimėtojas | moka. | Ne, | palauk. | Pralaimėtojas | moka.", "Akmuo, popierius, žirklės? Moka laimėtojas. Ne, palauk. Moka pralaimėtojas."),
  ],
  mh_check_insist: [
    t("No, | I | insist. | I | even | practiced | saying | it | casually.", "Ne, | aš | reikalauju. | Aš | net | repetavau, | kaip pasakyti | tai | lyg tarp kitko.", "Ne, aš tikrai noriu sumokėti. Net repetavau, kaip tai pasakyti lyg tarp kitko."),
  ],
  mh_check_partner_pays: [
    t("I'll get | this. | You | can | get | the | next | one, | if | you | like.", "Aš sumokėsiu už | tai. | Tu | gali | sumokėti | — | kitą | kartą, | jei | tu | nori.", "Šįkart sumokėsiu aš. Kitą kartą galėsi tu, jei norėsi.", { flags: { 0: "“Get this” means pay this check." } }),
  ],
  mh_check_learner_pays: [
    t("You | got | me. | That | was | my | last | argument.", "Tu | įtikinai | mane. | Tai | buvo | mano | paskutinis | argumentas.", "Įtikinai. Daugiau argumentų nebeturiu."),
  ],
  mh_check_split: [
    t("Half | each. | Look | at | us, | being | reasonable.", "Pusę | kiekvienam. | Pažiūrėk | į | mus, | esančius | protingus.", "Po pusę. Tik pažiūrėk, kaip protingai susitarėme."),
  ],
  mh_check_pick_rock: [
    t("I | picked | rock.", "Aš | pasirinkau | akmenį.", "Aš pasirinkau akmenį."),
  ],
  mh_check_pick_paper: [
    t("I | picked | paper.", "Aš | pasirinkau | popierių.", "Aš pasirinkau popierių."),
  ],
  mh_check_pick_scissors: [
    t("I | picked | scissors.", "Aš | pasirinkau | žirkles.", "Aš pasirinkau žirkles."),
  ],
  mh_check_win: [
    t("You | win. | That | means | I | pay. | See? | I | remembered.", "Tu | laimėjai. | Tai | reiškia, kad | aš | moku. | Ar matai? | Aš | prisiminiau.", "Laimėjai. Vadinasi, moku aš. Matai? Prisiminiau."),
  ],
  mh_check_lose: [
    t("I | win. | You | pay. | I | think | I've got | the | rule | now.", "Aš | laimėjau. | Tu | moki. | Aš | manau, | supratau | — | taisyklę | dabar.", "Laimėjau aš. Moki tu. Dabar, manau, supratau taisyklę."),
  ],
  mh_check_tie: [
    t("A | tie? | At this rate, | we'll | be | here | for | breakfast. | Again?", "— | Lygiosios? | Jei taip ir toliau, | mes | būsime | čia | iki | pusryčių. | Ar dar kartą?", "Lygiosios? Tokiu tempu čia sulauksime pusryčių. Dar kartą?", { flags: { 2: "“At this rate” means if things keep going the way they are now." } }),
  ],
  mh_check_again: [
    t("Okay. | Same | rules. | I | promise.", "Gerai. | Tos pačios | taisyklės. | Aš | pažadu.", "Gerai. Taisyklės tos pačios. Pažadu."),
  ],
  // outside
  mh_out_wind: [
    t("That | fall | wind | always | gets | the | last | word.", "Tas | rudens | vėjas | visada | taria | — | paskutinį | žodį.", "Rudens vėjas visada taria paskutinį žodį.", { flags: { 4: "“Gets the last word” means has the final say." } }),
  ],
  mh_out_jacket: [
    t("Wait. | Is | this | a | move? | It's | working.", "Palauk. | Ar yra | tai | — | bandymas sužavėti? | Tai | pavyksta.", "Palauk. Bandai mane sužavėti? Pavyksta.", { flags: { 4: "“A move” here is a small gesture meant to show romantic interest." } }),
  ],
  mh_out_walk: [
    t("I | can | walk | slowly. | Very | slowly.", "Aš | galiu | eiti | lėtai. | Labai | lėtai.", "Galiu eiti lėtai. Labai lėtai."),
  ],
  mh_out_linger: [
    t("Gladly. | I | wasn't in a hurry | to say | goodnight.", "Mielai. | Aš | neskubėjau | pasakyti | labanakt.", "Mielai. Aš ir taip neskubėjau atsisveikinti.", { flags: { 2: "“Wasn't in a hurry” means didn't feel a need to rush." } }),
  ],
  mh_out_fine: [
    t("Okay. | We | can | say | goodnight | right here.", "Gerai. | Mes | galime | pasakyti | labanakt | čia pat.", "Gerai. Galime atsisveikinti čia pat."),
  ],
  // endings
  mh_end_plan: [
    t("There's | live | jazz | by | the | harbor | next | week. | I'd like | to take | you.", "Bus | gyvai atliekamas | džiazas | prie | — | uosto | kitą | savaitę. | Norėčiau | nusivesti | tave.", "Kitą savaitę prie uosto gyvai gros džiazą. Norėčiau ten su tavimi nueiti."),
  ],
  mh_end_wait: [
    t("There's | something | I | almost | asked.", "Yra | kai kas, ko | aš | beveik | paklausiau.", "Vos nepaklausiau tavęs kai ko."),
  ],
  mh_end_different: [
    t("I | like | you. | I | think | we're | looking for | different | things | right now.", "Man | patinki | tu. | Aš | manau, | mes | ieškome | skirtingų | dalykų | dabar.", "Tu man patinki. Manau, šiuo metu ieškome skirtingų dalykų.", { flags: { 6: "“Look for” means try to find something. Here it's about what you want from dating." } }),
  ],
  mh_end_coffee: [
    t("I'd | still | like | to get | coffee | with | you. | Would you?", "Aš | vis tiek | norėčiau | išgerti | kavos | su | tavimi. | Ar tu norėtum?", "Vis tiek norėčiau su tavimi išgerti kavos. O tu?"),
  ],
  mh_end_jazz_yes: [
    t("Good. | You | pick | the | table. | I | promise | not to check | the | light.", "Gerai. | Tu | išrink | — | stalą. | Aš | pažadu | netikrinti | — | apšvietimo.", "Gerai. Stalą rinksi tu. Pažadu nė netikrinti apšvietimo."),
  ],
  mh_end_asked: [
    t("Yes. | I | was hoping | you'd | ask.", "Taip. | Aš | tikėjausi, | tu | paklausi.", "Taip. Tikėjausi, kad paklausi."),
  ],
  mh_end_thanks: [
    t("Thank you | too. | I'm glad | we | did | this.", "Ačiū | irgi. | Aš džiaugiuosi, | kad mes | padarėme | tai.", "Tau irgi ačiū. Džiaugiuosi, kad susitikome.", { flags: { 0: "“Thank you” combines into the Lithuanian word ačiū." } }),
  ],
  mh_end_coffee_yes: [
    t("I'd like | that. | We | can | start | there.", "Aš norėčiau | to. | Mes | galime | pradėti | nuo to.", "Norėčiau. Galime nuo to pradėti."),
  ],
  mh_end_coffee_later: [
    t("Of course. | You | can | think | about | it.", "Žinoma. | Tu | gali | pagalvoti | apie | tai.", "Žinoma. Gali apie tai pagalvoti.", { flags: { 0: "“Of course” is a fixed expression meaning certainly or naturally." } }),
  ],
  mh_end_decline: [
    t("Thanks | for being | honest. | I'm | glad | I | came.", "Ačiū, | kad esi | {m:atviras|f:atvira}. | Aš | džiaugiuosi, | kad aš | atėjau.", "Ačiū, kad kalbi atvirai. Džiaugiuosi, kad atėjau."),
  ],
};

export const eveningHints: Record<string, HintGroup> = {
  first_reply: {
    lt: "Atsakyti į paerzinimą",
    items: [
      { id: "fi_normal", s: t("Wait, | I'm | normal?", "Palauk, | ar aš esu | {m:normalus|f:normali}?", "Palauk, aš {m:normalus|f:normali}?") },
      { id: "fi_tease", s: t("You're | a little | suspicious | too.", "Tu esi | truputį | {sm:įtartinas|sf:įtartina} | irgi.", "Tu irgi truputį {sm:įtartinas|sf:įtartina}.") },
      { id: "fi_glad", s: t("I'm glad | we | met.", "Aš džiaugiuosi, | kad mes | susitikome.", "Džiaugiuosi, kad susitikome.") },
    ],
  },
  lou_reply: {
    lt: "Sureaguoti į Lu taisyklę",
    items: [
      { id: "fi_likes", s: t("What | does | Lou | like?", "Kas | — | Lu | patinka?", "Ką mėgsta Lu?", { flags: { 1: "Question “does” has no Lithuanian word (linked to “like”)." } }) },
      { id: "fi_treats", s: t("Should | I | bring | treats?", "Ar turėčiau | aš | atnešti | skanėstų?", "Gal atnešti skanėstų?") },
      { id: "fi_chances", s: t("I | like | my | chances.", "Man | patinka | mano | šansai.", "Manau, turiu šansų.") },
    ],
  },
  mh_drinks_reply: {
    lt: "Užsisakyti gėrimą arba atsisakyti alkoholio",
    items: [
      { id: "bd_water", s: t("A | glass | of | water | for | me. | And | you?", "— | Stiklinę | — | vandens | — | man. | O | tu?", "Man stiklinę vandens. O tu?") },
      { id: "bd_wine", s: t("White | wine, | please.", "Baltojo | vyno, | prašau.", "Baltojo vyno, prašau.") },
      { id: "bd_no_alcohol", s: t("No | alcohol | for | me, | thanks.", "Jokio | alkoholio | — | man, | ačiū.", "Man be alkoholio, ačiū.") },
    ],
  },
  mh_lou_play: {
    lt: "Pajuokauti apie Lu",
    items: [
      { id: "rl_lou_word", s: t("Tell | Lou | I | said | hi.", "Pasakyk | Lu, | kad aš | pasakiau | „labas“.", "Perduok Lu linkėjimus.") },
      { id: "rl_lou_vote", s: t("Say | something | nice | about | me.", "Pasakyk | ką nors | gero | apie | mane.", "Pasakyk ką nors gero apie mane.") },
    ],
  },
  food: {
    lt: "Užsisakyti patiekalą",
    items: [
      { id: "fd_chowder", s: t("I'll have | the | clam chowder.", "Imsiu | — | tirštą moliuskų sriubą.", "Imsiu tirštą moliuskų sriubą.") },
      { id: "fd_lobster", s: t("A | lobster | roll, | please.", "— | omaro | sumuštinį, | prašau.", "Omaro sumuštinį, prašau.") },
      { id: "fd_fish", s: t("Maybe | the | fish | and | chips.", "Gal | — | žuvį | ir | gruzdintas bulvytes.", "Gal žuvį su gruzdintomis bulvytėmis.") },
    ],
  },
  share_starter: {
    lt: "Sutikti arba atsisakyti dalytis užkandžiu",
    items: [
      { id: "fd_share", s: t("Sure, | let's split | them.", "Žinoma, | pasidalykime | jais.", "Žinoma, pasidalijame.") },
      { id: "fd_skip", s: t("No, | thanks. | I'm good.", "Ne, | ačiū. | Man užtenka.", "Ne, ačiū, man užteks.", { flags: { 2: "“I'm good” politely declines an offer here." } }) },
    ],
  },
  mh_topic_job_reply: {
    lt: "Atsakyti apie vestuvių dainas",
    items: [
      { id: "bt_bad_song", s: t("A | breakup | song.", "— | išsiskyrimo | dainą.", "Dainą apie išsiskyrimą.") },
      { id: "bt_birthday", s: t("“Happy Birthday.”", "„Su gimimo diena.“", "„Ilgiausių metų“.") },
      { id: "bt_your_song", s: t("What's | your | pick?", "Koks yra | tavo | pasirinkimas?", "O ką tu rinktumeisi?") },
    ],
  },
  mh_topic_hobby_reply: {
    lt: "Atsakyti apie maisto likučius",
    items: [
      { id: "bt_take_home", s: t("I'd take | them | home.", "Pasiimčiau | juos | namo.", "Pasiimčiau namo.") },
      { id: "bt_seconds", s: t("I'd have | seconds.", "Aš suvalgyčiau | dar vieną porciją.", "Suvalgyčiau dar porciją.") },
      { id: "bt_what_cook", s: t("What | are | you | making?", "Ką | — | tu | gamini?", "O ką gaminsi?") },
    ],
  },
  mh_topic_travel_reply: {
    lt: "Pasakyti, ką parsivežtum",
    items: [
      { id: "bt_snacks", s: t("Snacks, | too.", "Užkandžių, | irgi.", "Irgi užkandžių.") },
      { id: "bt_photos", s: t("Photos, | mostly.", "Nuotraukų, | daugiausia.", "Daugiausia nuotraukų.") },
      { id: "bt_souvenir", s: t("A | really | bad | souvenir.", "— | labai | nevykusį | suvenyrą.", "Labai nevykusį suvenyrą.") },
    ],
  },
  mh_topic_music_reply: {
    lt: "Pasirinkti džiazą arba disko",
    items: [
      { id: "bt_disco", s: t("Disco's | my | favorite.", "Disko yra | mano | mėgstamiausia.", "Man labiausiai patinka disko.") },
      { id: "bt_jazz", s: t("Put on | some | jazz.", "Paleisk | šiek tiek | džiazo.", "Paleisk džiazo.", { flags: { 0: "“Put on” music means start playing it." } }) },
    ],
  },
  mh_light_contact_reply: {
    lt: "Pasirinkti žinutę arba skambutį",
    items: [
      { id: "bl_text", s: t("A | text.", "— | žinutę.", "Žinutę.") },
      { id: "bl_call", s: t("A | call.", "— | skambutį.", "Skambutį.") },
    ],
  },
  mh_light_sound_reply: {
    lt: "Pasirinkti lietų arba bangas",
    items: [
      { id: "bl_rain", s: t("Rain | on | the | roof.", "Lietų | ant | — | stogo.", "Lietų ant stogo.") },
      { id: "bl_waves", s: t("Waves, | for sure.", "Bangas, | tikrai.", "Tikrai bangas.", { flags: { 1: "“For sure” means definitely." } }) },
    ],
  },
  mh_light_length_reply: {
    lt: "Pasirinkti, kiek truks pasimatymas",
    items: [
      { id: "bl_long", s: t("One | long | date.", "Vieną | ilgą | pasimatymą.", "Vieną ilgą pasimatymą.") },
      { id: "bl_short", s: t("Two | short | ones.", "Du | trumpus | pasimatymus.", "Du trumpus.") },
    ],
  },
  spill_help: {
    lt: "Padėti arba pajuokauti",
    items: [
      { id: "sf_napkin", s: t("Here, | take | my | napkin.", "Še, | imk | mano | servetėlę.", "Še, imk mano servetėlę.") },
      { id: "sf_water", s: t("And | that's | just | the | water.", "Ir | tai yra | tik | — | vanduo.", "Ir čia tik vanduo.") },
      { id: "sf_plates", s: t("I'll move | the | plates.", "Patrauksiu | — | lėkštes.", "Patrauksiu lėkštes.") },
    ],
  },
  spill_retry: {
    lt: "Sureaguoti į antrą bandymą",
    items: [
      { id: "sf_hands", s: t("Use | both | hands.", "Naudok | abi | rankas.", "Imk abiem rankomis.") },
      { id: "sf_hold", s: t("I'll hold | the | glass.", "Palaikysiu | — | stiklinę.", "Aš prilaikysiu stiklinę.") },
    ],
  },
  mh_wrong_reply: {
    lt: "Padėti arba pajuokauti",
    items: [
      { id: "bw_offer", s: t("Want | some | of mine?", "Ar nori | šiek tiek | maniškio?", "Nori paragauti mano patiekalo?") },
      { id: "bw_swim", s: t("Maybe | it | swam away.", "Gal | ji | nuplaukė.", "Gal ji nuplaukė.") },
      { id: "bw_server", s: t("Let's ask | the | server.", "Paklauskime | — | padavėjo.", "Paklauskime padavėjo.") },
    ],
  },
  mh_wrong_taste: {
    lt: "Sutikti paragauti arba atsisakyti",
    items: [
      { id: "bw_taste", s: t("Only | if | you | insist.", "Tik | jei | tu | primygtinai siūlai.", "Tik jei jau taip siūlai.") },
      { id: "bw_no", s: t("No, | but | thanks.", "Ne, | bet | ačiū.", "Ne, bet ačiū.") },
    ],
  },
  mh_phone_reply: {
    lt: "Sureaguoti į Lu žinutę",
    items: [
      { id: "bp_ok", s: t("Is | Lou | okay?", "Ar yra | Lu | viskas gerai?", "Ar Lu viskas gerai?") },
      { id: "bp_trouble", s: t("Am | I | in trouble?", "Ar esu | aš | bėdoje?", "Ar man gresia bėda?") },
      { id: "bp_check", s: t("Go ahead, | check | it.", "Pirmyn, | patikrink | tai.", "Pažiūrėk, nieko tokio.", { flags: { 0: "“Go ahead” gives someone permission to do something." } }) },
    ],
  },
  mh_phone_resume_reply: {
    lt: "Atsakyti į komplimentą arba pajuokauti",
    items: [
      { id: "bp_mutual", s: t("I | like | talking | to | you | too.", "Man | patinka | kalbėtis | su | tavimi | irgi.", "Man irgi patinka su tavimi kalbėtis.") },
      { id: "bp_final", s: t("Is | that | Lou's | final | answer?", "Ar yra | tai | Lu | galutinis | atsakymas?", "Ar tai galutinis Lu atsakymas?") },
    ],
  },
  pause_rescue: {
    lt: "Pratęsti pokalbį",
    items: [
      { id: "pa_ask", s: t("What | do | you | cook | best?", "Ką | — | tu | gamini | geriausiai?", "Ką geriausiai gamini?") },
      { id: "pa_laugh", s: t("I | like | your | laugh.", "Man | patinka | tavo | juokas.", "Man patinka, kaip juokiesi.") },
      { id: "pa_secret", s: t("I | practiced | saying hello.", "Aš | repetavau | pasisveikinimą.", "Repetavau, kaip pasisveikinsiu.") },
    ],
  },
  red_reply: {
    lt: "Atsakyti atvirai arba praleisti klausimą",
    items: [
      { id: "rf_jealous", s: t("I | get jealous.", "Aš | pavydžiu.", "Kartais pavydžiu.") },
      { id: "rf_text", s: t("I | take forever | to | text back.", "Aš | užtrunku amžinybę, | kol | atrašau.", "Aš amžinybę užtrunku, kol atrašau.", { flags: { 1: "“Take forever” means take a very long time.", 2: "“Text back” means reply to a text message." } }) },
      { id: "rf_pass", s: t("I'd | rather | skip | that one.", "Aš | verčiau | praleisčiau | šitą.", "Verčiau praleisčiau šitą klausimą.") },
    ],
  },
  mh_sp_move_reply: {
    lt: "Pasakyti, kas žengia pirmą žingsnį",
    items: [
      { id: "bm_first", s: t("I | do, | if | I | like | someone.", "Aš | žengiu, | jei | man | patinka | kas nors.", "Aš, jei man kas nors patinka.") },
      { id: "bm_sign", s: t("I | wait | for | a | sign.", "Aš | laukiu | — | — | ženklo.", "Laukiu ženklo.") },
      { id: "bm_depends", s: t("Depends | who's | asking.", "Priklauso, | kas | klausia.", "Žiūrint, kas klausia.") },
    ],
  },
  mh_sp_text_reply: {
    lt: "Pasakyti, kokia žinutė pradžiugintų",
    items: [
      { id: "bx_think", s: t("“I'm | still | thinking | about | you.”", "„Aš | vis dar | galvoju | apie | tave.“", "„Vis dar galvoju apie tave.“") },
      { id: "bx_jokes", s: t("“I | miss | your | jokes.”", "„Aš | ilgiuosi | tavo | juokelių.“", "„Pasiilgau tavo juokelių.“") },
      { id: "bx_secret", s: t("I'll keep | that | a | secret.", "Pasiliksiu | tai | — | paslaptyje.", "Pasiliksiu tai sau.") },
    ],
  },
  mh_sp_romance_reply: {
    lt: "Papasakoti apie romantišką poelgį",
    items: [
      { id: "br_letter", s: t("I | wrote | a | love | letter.", "Aš | parašiau | — | meilės | laišką.", "Parašiau meilės laišką.") },
      { id: "br_plans", s: t("I | canceled | plans | to see | someone.", "Aš | atšaukiau | planus, | kad susitikčiau | su vienu žmogumi.", "Atšaukiau planus, kad galėčiau susitikti su vienu žmogumi.") },
      { id: "br_pass", s: t("Can | we | skip | this one?", "Ar galime | mes | praleisti | šitą?", "Galime šitą praleisti?") },
    ],
  },
  mh_intent_reply: {
    lt: "Pasakyti, ko tikiesi",
    items: [
      { id: "il_serious", s: t("I'm | looking for | something | serious.", "Aš | ieškau | ko nors | rimto.", "Ieškau rimtų santykių.", { flags: { 1: "“Look for” means try to find something. Here it's about what you want from dating." } }) },
      { id: "il_see", s: t("Let's see | where | it | goes.", "Pažiūrėkime, | kur | tai | nuves.", "Pažiūrėkime, kaip viskas klostysis.") },
      { id: "il_fun", s: t("Something | fun. | Nothing | serious.", "Ko nors | smagaus. | Nieko | rimto.", "Ko nors smagaus. Nieko rimto.") },
      { id: "il_unsure", s: t("I | don't know | yet.", "Aš | nežinau | dar.", "Dar nežinau.") },
    ],
  },
  mh_dessert_reply: {
    lt: "Pasidalyti desertu arba atsisakyti",
    items: [
      { id: "jd_spoons", s: t("Two | spoons, | please.", "Du | šaukštus, | prašau.", "Du šaukštelius, prašau.") },
      { id: "jd_own", s: t("I | want | my | own.", "Aš | noriu | savo | atskiro.", "Noriu atskiro deserto.") },
      { id: "jd_full", s: t("I'm | full, | thanks.", "Aš esu | {m:sotus|f:soti}, | ačiū.", "Ačiū, aš {m:sotus|f:soti}.") },
    ],
  },
  mh_check_open_reply: {
    lt: "Susitarti, kas mokės",
    items: [
      { id: "kc_insist", s: t("No, | I | insist.", "Ne, | aš | reikalauju.", "Ne, leisk man sumokėti.") },
      { id: "kc_split", s: t("Let's split | the | check.", "Padalinkime | — | sąskaitą.", "Padalinkime sąskaitą.") },
      { id: "kc_accept", s: t("Thanks. | That's | really | sweet.", "Ačiū. | Tai yra | labai | miela.", "Ačiū. Kaip miela.") },
      { id: "kc_game", s: t("Let's play | for | it.", "Sužaiskime | dėl | to.", "Sužaiskime ir paaiškės.") },
    ],
  },
  mh_check_counter_reply: {
    lt: "Dar sykį pasiūlyti mokėti arba susitarti",
    items: [
      { id: "kc_pay", s: t("Seriously, | let | me | get it.", "Rimtai, | leisk | man | sumokėti už tai.", "Rimtai, leisk man sumokėti.", { flags: { 3: "“Get it” here means pick up the check and pay it." } }) },
      { id: "kc_half", s: t("How about | we | split | it?", "Gal | mes | pasidalijame | ją?", "Gal padalinkime sąskaitą?", { flags: { 0: "“How about” introduces a suggestion. Lithuanian often uses gal." } }) },
      { id: "kc_let", s: t("Okay, | you | can | pay.", "Gerai, | tu | gali | sumokėti.", "Gerai, sumokėk tu.") },
      { id: "kc_throw", s: t("Rock, | paper, | scissors?", "Akmuo, | popierius, | žirklės?", "Akmuo, popierius, žirklės?") },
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
      { id: "kc_tie_split", s: t("Let's just split | it.", "Tiesiog padalykime | ją.", "Tiesiog padalinkime sąskaitą.") },
    ],
  },
  mh_out_reply: {
    lt: "Pasiūlyti švarką, palydėti arba atsisveikinti",
    items: [
      { id: "ol_jacket", s: t("Here, | take | my | jacket.", "Še, | imk | mano | švarką.", "Še, imk mano švarką.") },
      { id: "ol_walk_home", s: t("Can | I | walk | you | home?", "Ar galiu | aš | palydėti | tave | namo?", "Galiu palydėti tave namo?") },
      { id: "ol_short_walk", s: t("Let's walk | a little.", "Pasivaikščiokime | truputį.", "Truputį pasivaikščiokime.") },
      { id: "ol_fine", s: t("I'm fine, | thanks.", "Man viskas gerai, | ačiū.", "Man viskas gerai, ačiū.", { flags: { 0: "“I'm fine” can politely decline an offer in this context." } }) },
    ],
  },
  mh_end_jazz_reply: {
    lt: "Atsakyti į kvietimą paklausyti džiazo",
    items: [
      { id: "me_seat", s: t("Yes. | Save | me | a | seat.", "Taip. | Palik | man | — | vietą.", "Taip. Palik man vietą.") },
      { id: "me_when", s: t("Yes. | When | are | you | free?", "Taip. | Kada | esi | tu | {sm:laisvas|sf:laisva}?", "Taip. Kada turėsi laiko?") },
      { id: "me_jazz_no", s: t("Thanks, | but | I'll pass.", "Ačiū, | bet | atsisakysiu.", "Ačiū, bet šįkart atsisakysiu.") },
    ],
  },
  mh_end_wait_reply: {
    lt: "Pakviesti susitikti vėl arba atsisveikinti",
    items: [
      { id: "me_ask", s: t("Can | I | see | you | again?", "Ar galiu | aš | pamatyti | tave | vėl?", "Ar galiu tave vėl pamatyti?") },
      { id: "me_thanks", s: t("Thanks | for | tonight.", "Ačiū | už | šį vakarą.", "Ačiū už šį vakarą.") },
      { id: "me_wait_no", s: t("I | don't think | we | should.", "Aš | nemanau, | kad mes | turėtume.", "Nemanau, kad turėtume vėl susitikti.") },
    ],
  },
  mh_end_coffee_reply: {
    lt: "Atsakyti į kvietimą išgerti kavos",
    items: [
      { id: "me_coffee", s: t("Coffee | sounds | good.", "Kava | skamba | gerai.", "Mielai išgerčiau kavos.") },
      { id: "me_think", s: t("Can | I | think | about | it?", "Ar galiu | aš | pagalvoti | apie | tai?", "Ar galiu apie tai pagalvoti?") },
      { id: "me_coffee_no", s: t("No, | but | thank you.", "Ne, | bet | ačiū.", "Ne, bet ačiū.", { flags: { 2: "“Thank you” combines into the Lithuanian word ačiū." } }) },
    ],
  },
  mh_end_decline_reply: {
    lt: "Mandagiai atsisakyti susitikti dar kartą",
    items: [
      { id: "me_no", s: t("I'd | rather | not meet | again.", "Aš | verčiau | nesusitikčiau | vėl.", "Verčiau daugiau nesusitikime.") },
      { id: "me_leave", s: t("Let's leave | it | here.", "Palikime | tai | čia.", "Gal tuo ir užbaikime.") },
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
  "go through": "priklauso nuo",
  "for now": "Kol kas.",
  "sat down": "atsisėdome.",
  "on your side": "tavo pusėje.",
  "a little": "truputį",
  "i'm glad": "Džiaugiuosi,",
  "of course": "Žinoma.",
  "of water": "vandens",
  "for me": "man.",
  "would sit": "atsisėstų",
  "talk you up": "tave pagirti.",
  "to split": "pasidalyti",
  "how about": "Gal",
  "to share": "pasidalyti?",
  "would it be": "Ar būtų",
  "asked for": "paprašyčiau",
  "to impress": "sužavėti",
  "good call": "Geras pasirinkimas.",
  "was hoping": "tikėjausi",
  "to steal": "nugvelbti",
  "look at you": "Tik pažiūrėk,",
  "making a decision": "apsisprendi.",
  "i've read": "perskaičiau",
  "make no": "neduodu",
  "for dessert": "desertui.",
  "i'll have": "Imsiu",
  "clam chowder": "tirštą moliuskų sriubą.",
  "let's split": "pasidalykime",
  "i'm good": "Man užtenka.",
  "to play": "paleisti",
  "would you do": "tu darytum",
  "in {c}": "{C:loc},",
  "for snacks": "užkandžiams.",
  "would you bring": "tu parsivežtum",
  "for dinner": "vakarienei.",
  "for the dishes": "indams.",
  "putting on": "paleisime?",
  "to see": "pamatyti,",
  "my heart will go on": "„My Heart Will Go On“.",
  "in person": "Asmeniškai.",
  "to know": "žinoti.",
  "in one": "vienoje",
  "i'll embarrass myself": "apsijuoksiu.",
  "to hear": "išgirsti",
  "happy birthday": "„Su gimimo diena.“",
  "i'd take": "Pasiimčiau",
  "i'd have": "Suvalgyčiau",
  "put on": "Paleisk",
  "to delete": "ištrinti",
  "exclamation point": "šauktuką.",
  "to talk": "pasikalbėti.",
  "on the beach": "paplūdimyje?",
  "could use": "praverstų",
  "now we're talking": "Štai čia tai suprantu!",
  "for sure": "tikrai.",
  "was trying": "stengiausi",
  "to look": "atrodyti",
  "i'll grab": "Paimsiu",
  "i'll move": "Patrauksiu",
  "i'll hold": "Palaikysiu",
  "to play it cool": "apsimesti, kad nesijaudinu.",
  "i'll ask": "Paklausiu,",
  "come by": "prieis.",
  "of mine": "mano patiekalo?",
  "swam away": "nuplaukė.",
  "let's ask": "Paklauskime",
  "to make sure": "pasirūpinti,",
  "i'll say": "Pasakysiu,",
  "take a quick look": "greitai žvilgtelėsiu.",
  "i'll risk": "Surizikuosiu",
  "in trouble": "bėdoje?",
  "go ahead": "Pirmyn,",
  "doing more talking": "daugiau kalbasi",
  "almost canceled": "vos neatšaukiau,",
  "i didn't": "kad neatšaukiau.",
  "don't ask": "neprašyk",
  "for them": "jų",
  "to laugh": "juoktis",
  "in the car": "Mašinoje.",
  "didn't practice": "nerepetavau",
  "saying hello": "pasisveikinti.",
  "would your ex warn": "tavo buvusi antroji pusė perspėtų",
  "would say": "pasakytų,",
  "to fix": "sutvarkyti",
  "for saying": "kad pasakei",
  "to say": "pasakyti",
  "out loud": "garsiai.",
  "i'm great at": "Aš puikiai moku",
  "get jealous": "pavydžiu.",
  "take forever": "užtrunku amžinybę,",
  "to text back": "kol atrašau.",
  "where i stand": "ko galiu tikėtis.",
  "i'll let": "Leisiu",
  "do the asking": "paklausti",
  "for a sign": "ženklo.",
  "we'd stayed": "kad būtume pasilikę",
  "i'd read": "Perskaityčiau",
  "i'd send": "Parašyčiau",
  "i'll leave": "Paliksiu",
  "for tomorrow": "rytojui.",
  "i'll keep": "Pasiliksiu",
  "most romantic": "romantiškiausias",
  "at midnight": "vidurnaktį.",
  "i'd keep": "Pasilikčiau",
  "i'd clear": "Atlaisvinčiau",
  "for you": "tau.",
  "no problem": "Nieko tokio.",
  "looking for": "ieškai?",
  "out of practice": "{sm:atpratęs|sf:atpratusi}.",
  "for years": "daug metų.",
  "feels good": "džiugina",
  "on a tuesday": "antradienį.",
  "can do slow": "galiu neskubėti.",
  "for telling": "kad pasakei",
  "let's see": "Pažiūrėkime,",
  "don't know": "nežinau",
  "i'll pretend": "Apsimesiu,",
  "could go for": "visai norėtųsi",
  "i'll time": "Matuosiu laiką",
  "to get": "atsidurti",
  "wouldn't share": "nesidalyčiau",
  "reached for": "siekėme",
  "get this": "sumokėsiu už tai.",
  "i've got": "supratau",
  "at this rate": "Tokiu tempu,",
  "let's play": "Sužaiskime",
  "get it": "sumokėti.",
  "let's go": "Žaiskime",
  "let's just split": "Tiesiog padalinkime",
  "gets the last word": "taria paskutinį žodį.",
  "wasn't in a hurry": "neskubėjau",
  "let's walk": "Pasivaikščiokime",
  "i'm fine": "Man viskas gerai,",
  "i'd like": "Norėčiau",
  "to take": "nusivesti",
  "right now": "dabar.",
  "would you": "O tu?",
  "not to check": "netikrinti",
  "thank you": "Ačiū",
  "for being": "kad esi",
  "i'll pass": "atsisakysiu.",
  "don't think": "nemanau,",
  "not meet": "nesusitikčiau",
  "let's leave": "Palikime",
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

// Checked Puerto Colibrí copy from final-pc.json. Lithuanian lives in the s84-date learner table.
import { ent, t } from "@/content/dsl";
import type { EntityDef, HintGroup, SentSrc } from "@/content/types";

export const eveningLines: Record<string, SentSrc[]> = {
  // first_impression
  pc_first_photo: [
    t("En | tu | foto | pareces | muy | {m:serio|f:seria}. | ¿Aquí | también | te | tengo que | hablar | de usted?", "In | your | photo | you-look | very | serious. | Here | too | to-you | do-I-have-to | speak | formally?", "You look so serious in your photo. Do I have to call you usted here too?"),
  ],
  pc_first_abuela: [
    t("Mi | abuela | vive | aquí | cerca. | Le | dije: | “Voy a | cenar.” | Y | me | preguntó: | “¿Y | cómo | se llama?”", "My | grandmother | she-lives | here | near. | To-her | I-told: | “I’m-going-to | have-dinner.” | And | me | she-asked: | “And | how | are-they-called?”", "My grandma lives nearby. I told her, “I’m going to dinner.” And she asked, “So what’s their name?”", { spain: t("Mi | abuela | vive | aquí | cerca. | Le | he dicho: | “Voy a | cenar.” | Y | me | ha preguntado: | “¿Y | cómo | se llama?”", "My | grandmother | she-lives | here | near. | To-her | I’ve-told: | “I’m-going-to | have-dinner.” | And | me | she’s-asked: | “And | how | are-they-called?”", "My grandma lives nearby. I told her, “I’m going to dinner.” And she asked, “So what’s their name?”") }),
  ],
  pc_first_hola: [
    t("Menos mal. | A mí | se me da | mejor | el | “tú”.", "Thank-goodness. | As-for-me | it-comes-to-me | better | the | “you”.", "Good. I'm better at tú anyway."),
  ],
  pc_first_smile: [
    t("Qué | suerte. | Me gusta | más | cuando | te ríes.", "What | luck. | I-like-it | more | when | you-laugh.", "Lucky me. I like it better when you laugh."),
  ],
  pc_first_tease: [
    t("Es que | me gusta | hacerme | {sm:el interesante|sf:la interesante}.", "It's-just-that | I-like | to-make-myself | the-interesting-one.", "I just like to act mysterious."),
  ],
  pc_abuela_knows: [
    t("Aquí | se entera | de | todo. | A veces | antes | que | yo.", "Here | she-finds-out | about | everything. | Sometimes | before | than | me.", "She finds out about everything around here. Sometimes before I do."),
  ],
  pc_abuela_name: [
    t("Todavía | no. | Quiero | ver | cuánto | tarda | en | adivinarlo.", "Still | not. | I-want | to-see | how-much | she-takes | to | guess-it.", "Not yet. I want to see how long it takes her to guess."),
  ],
  pc_abuela_like: [
    t("Te | va a caer mejor | que | yo. | Ese | es | el | problema.", "To-you | she’ll-make-a-better-impression | than | I. | That | is | the | problem.", "You're gonna like her more than me. That's the problem."),
  ],
  // drinks_banter
  pc_drinks_toast: [
    t("Brindemos | por | conocernos | sin escribir | “ja, | ja”. | Y | por | ti, | claro.", "Let's-toast | to | meeting-each-other | without-writing | “ha, | ha”. | And | to | you, | of-course.", "Here's to meeting each other without typing “ha ha.” And to you, of course."),
  ],
  pc_drinks_company: [
    t("Claro. | Con que | te quedes | a | platicar, | yo | feliz.", "Of-course. | As-long-as | you-stay | to | chat, | I | happy.", "Of course. I'm happy as long as you stay and chat.", { spain: t("Claro. | Con que | te quedes | a | charlar, | yo | feliz.", "Of-course. | As-long-as | you-stay | to | chat, | I | happy.", "Of course. I'm happy as long as you stay and chat."), neutral: t("Claro. | Con que | te quedes | a | hablar, | yo | feliz.", "Of-course. | As-long-as | you-stay | to | talk, | I | happy.", "Of course. I'm happy as long as you stay and talk.") }),
  ],
  // running_joke
  pc_abuela_drinks_beat: [
    t("Mi | abuela | ya | se sabe | el | menú. | Yo | sigo | en | las | bebidas.", "My | grandmother | already | she-knows-by-heart | the | menu. | I | am-still | on | the | drinks.", "My grandma already knows the menu by heart. I'm still on the drinks."),
  ],
  pc_abuela_cook_beat: [
    t("Mi | abuela | dice | que | cocina | mejor | que | yo. | Tiene razón. | No le digas.", "My | grandmother | she-says | that | she-cooks | better | than | I. | She's-right. | Don’t-tell-her.", "My grandma says she cooks better than I do. She's right. Don't tell her."),
  ],
  pc_abuela_quick_beat: [
    t("Mi | abuela | siempre | pide | las | dos | cosas. | Luego | me organiza | el | día.", "My | grandmother | always | she-asks-for | the | two | things. | Then | she-plans-for-me | the | day.", "My grandma always wants both. Then she plans my day for me."),
  ],
  pc_abuela_check_beat: [
    t("Mi | abuela | dice | que | paga | quien | invita. | A ver | si | la | moneda | se atreve | a | decirle | que | no.", "My | grandmother | she-says | that | pays | whoever | invites. | Let's-see | if | the | coin | dares | to | say-to-her | that | no.", "My grandma says whoever does the inviting pays. Let's see if the coin dares to tell her no."),
  ],
  pc_abuela_payoff: [
    t("Ya | me imagino | a | mi | abuela: | “{m:Tráelo|f:Tráela} | a | comer”. | Seguro | ya | tiene | tres | platos | en | la | mesa.", "Already | I-imagine | — | my | grandmother: | “{m:Bring-him|f:Bring-her} | to | eat”. | For-sure | already | she-has | three | plates | on | the | table.", "I can already hear my grandma: “Bring {m:him|f:her} over for lunch.” I bet she already has three plates out."),
  ],
  pc_abuela_joke_reply: [
    t("Te entiendo. | Con | ella | siempre | conviene | tener | un | plan.", "I-understand-you. | With | her | always | it-helps | to-have | a | plan.", "I get it. With her, it's good to have a plan."),
  ],
  // food_order
  pc_food_ask: [
    t("A ver, | ¿qué | se te antoja?", "Let's-see, | what | do-you-feel-like?", "So, what looks good?", { spain: t("A ver, | ¿qué | te apetece?", "Let's-see, | what | do-you-feel-like?", "So, what looks good?") }),
  ],
  pc_food_fish: [
    t("Para | mí, | el | pescado | a la talla, | por favor. | En casa | se me rompe. | Le | digo | “estilo | rústico”.", "For | me, | the | fish | split-and-grilled, | please. | At-home | it-falls-apart-on-me. | It | I-call | “style | rustic”.", "I’ll have the pescado a la talla, please. Mine falls apart at home. I call it “rustic style.”"),
  ],
  pc_food_share: [
    t("¿Compartimos | una | entrada? | Las | tostadas | de | atún | se ven | bien.", "Shall-we-share | a | starter? | The | tostadas | with | tuna | they-look | good.", "Want to share an appetizer? The tuna tostadas look good.", { spain: t("¿Compartimos | un | entrante? | Las | tostadas | de | atún | tienen buena pinta.", "Shall-we-share | a | starter? | The | tostadas | with | tuna | they-look-good.", "Want to share an appetizer? The tuna tostadas look good.") }),
  ],
  pc_food_taste: [
    t("Buena | elección. | ¿Se vale | probar | de | tu | plato?", "Good | choice. | Is-it-okay | to-taste | from | your | plate?", "Good choice. Can I steal a bite?", { spain: t("Buena | elección. | ¿Puedo | probar | de | tu | plato?", "Good | choice. | Can-I | taste | from | your | plate?", "Good choice. Can I steal a bite?"), neutral: t("Buena | elección. | ¿Puedo | probar | de | tu | plato?", "Good | choice. | Can-I | taste | from | your | plate?", "Good choice. Can I steal a bite?") }),
  ],
  pc_food_tacos: [
    t("Tacos. | Buena | idea. | Yo | siempre | digo | “solo | uno” | y | pido | tres.", "Tacos. | Good | idea. | I | always | say | “just | one” | and | I-order | three.", "Tacos. Good idea. I always say “just one,” then order three."),
  ],
  pc_food_aguachile: [
    t("¿El | aguachile? | Qué | valor. | Yo | pido | agua | antes de | pedir | eso.", "The | aguachile? | What | courage. | I | order | water | before | ordering | that.", "The aguachile? Brave. I order water before I order that."),
  ],
  pc_food_try: [
    t("Buena | idea. | Yo | iba a | pedir | eso | con | la | excusa | de | darte | a probar.", "Good | idea. | I | was-going-to | order | that | with | the | excuse | of | giving-you | a-taste.", "Good idea. I was gonna get that and pretend it was so you could try it."),
  ],
  pc_food_yes: [
    t("Va. | Si | queda | una, | te aviso | antes de | hacer trampa.", "Okay. | If | is-left | one, | I-warn-you | before | cheating.", "Deal. If there's one left, I'll warn you before I cheat.", { spain: t("Vale. | Si | queda | una, | te aviso | antes de | hacer trampa.", "Okay. | If | is-left | one, | I-warn-you | before | cheating.", "Deal. If there's one left, I'll warn you before I cheat."), neutral: t("De acuerdo. | Si | queda | una, | te aviso | antes de | hacer trampa.", "Agreed. | If | is-left | one, | I-warn-you | before | cheating.", "Deal. If there's one left, I'll warn you before I cheat.") }),
  ],
  pc_food_no: [
    t("Está bien. | Nos queda | más | espacio | para | lo bueno.", "It's-fine. | We-have-left | more | space | for | the-good-stuff.", "Sure. More room for the good stuff."),
  ],
  // topic_followups
  pc_topic_job: [
    t("En | las | bodas | siempre | hay | alguien | que | huye | de | la | cámara. | ¿Tú | qué | haces?", "At | the | weddings | always | there-is | someone | who | runs-away | from | the | camera. | You | what | do?", "At weddings, somebody always runs away from the camera. What do you do?"),
  ],
  pc_topic_hobby: [
    t("Yo | cocino. | ¿Me ayudas | o | vienes | solo | a | cenar?", "I | cook. | Do-you-help-me | or | you-come | just | to | have-dinner?", "I'll cook. Are you helping, or just coming for dinner?"),
  ],
  pc_topic_travel: [
    t("En {C} | comí | muy | bien. | ¿Tú | viajas | por | la | comida | o | por | perderte?", "In-{C} | I-ate | very | well. | You | travel | for | the | food | or | for | getting-lost?", "I ate really well in {C}. Do you travel for the food or to get lost?"),
  ],
  pc_topic_music: [
    t("Con | jazz | puedo | platicar. | Con | cumbia | me levanto. | ¿Cuál | ponemos?", "With | jazz | I-can | chat. | With | cumbia | I-get-up. | Which-one | do-we-put-on?", "I can talk over jazz. Cumbia gets me up. Which should we put on?", { spain: t("Con | jazz | puedo | charlar. | Con | cumbia | me levanto. | ¿Cuál | ponemos?", "With | jazz | I-can | chat. | With | cumbia | I-get-up. | Which-one | do-we-put-on?", "I can talk over jazz. Cumbia gets me up. Which should we put on?"), neutral: t("Con | jazz | puedo | hablar. | Con | cumbia | me levanto. | ¿Cuál | ponemos?", "With | jazz | I-can | talk. | With | cumbia | I-get-up. | Which-one | do-we-put-on?", "I can talk over jazz. Cumbia gets me up. Which should we put on?") }),
  ],
  pc_topic_job_hide: [
    t("Entonces | empiezo | por | hacerte | reír.", "Then | I-start | by | making-you | laugh.", "Then I'll start by making you laugh."),
  ],
  pc_topic_job_more: [
    t("Eso | me gusta. | Casi | siempre | me piden | que | ya | pare.", "That | I-like. | Almost | always | they-ask-me | that | already | I-stop.", "I like that. Usually people are asking me to stop by now."),
  ],
  pc_topic_job_back: [
    t("Si | me | lo | pides | así, | sí.", "If | from-me | it | you-ask-for | so, | yes.", "If you ask me like that, yes."),
  ],
  pc_topic_hobby_help: [
    t("Te aviso: | en | mi | cocina | también | se baila.", "I-warn-you: | in | my | kitchen | also | people-dance.", "Fair warning, there's dancing in my kitchen too."),
  ],
  pc_topic_hobby_dishes: [
    t("Con | eso | ya | me impresionaste.", "With | that | already | you-impressed-me.", "You've already impressed me with that.", { spain: t("Con | eso | ya | me | has impresionado.", "With | that | already | me | you’ve-impressed.", "You've already impressed me with that.") }),
  ],
  pc_topic_hobby_back: [
    t("Algo | que | quieras | pedir | otra vez.", "Something | that | you’ll-want | to-order | again.", "Something you'll want to order again."),
  ],
  pc_topic_travel_food: [
    t("Bien. | Contigo | sí | me voy | de | viaje.", "Good. | With-you | indeed | I-go | on | a-trip.", "Good. I'd go on a trip with you."),
  ],
  pc_topic_travel_lost: [
    t("Si | te pierdes | conmigo, | no tengo | prisa | por | volver.", "If | you-get-lost | with-me, | I-don’t-have | a-hurry | to | return.", "If you get lost with me, I'm in no hurry to get back."),
  ],
  pc_topic_travel_back: [
    t("Por | la | comida. | En {C} | casi | me quedo | por | el | desayuno.", "For | the | food. | In-{C} | almost | I-stay | for | the | breakfast.", "For the food. I almost stayed in {C} for the breakfast alone."),
  ],
  pc_topic_music_jazz: [
    t("Perfecto. | Todavía | tengo ganas | de | escucharte.", "Perfect. | Still | I-feel-like | — | listening-to-you.", "Perfect. I'm still in the mood to listen to you."),
  ],
  pc_topic_music_cumbia: [
    t("Pon | una. | Yo | finjo | que | no estaba esperando.", "Put-on | one. | I | pretend | that | I-wasn’t-waiting.", "Put one on. I'll pretend I wasn't waiting for it."),
  ],
  // lightning_new
  pc_light_time: [
    t("¿Paseo | de noche | o | desayuno | con | café?", "Walk | at-night | or | breakfast | with | coffee?", "A nighttime walk or breakfast with coffee?"),
  ],
  pc_light_place: [
    t("¿Cenote | o | cine?", "Cenote | or | movies?", "A cenote or a movie?"),
  ],
  pc_light_romance: [
    t("¿Serenata | o | carta | de amor?", "Serenade | or | letter | of-love?", "A serenade or a love letter?"),
  ],
  pc_light_walk: [
    t("Qué | bien. | Si | vas | tú, | tomamos | el | camino | largo.", "How | good. | If | go | you, | we-take | the | route | long.", "Nice. If you're coming, we'll take the long way."),
  ],
  pc_light_breakfast: [
    t("Va. | Yo | hago | el | café. | Tú | solo | tienes que | venir.", "Okay. | I | make | the | coffee. | You | only | have-to | come.", "Deal. I'll make the coffee. All you have to do is show up.", { spain: t("Vale. | Yo | hago | el | café. | Tú | solo | tienes que | venir.", "Okay. | I | make | the | coffee. | You | only | have-to | come.", "Deal. I'll make the coffee. All you have to do is show up."), neutral: t("De acuerdo. | Yo | hago | el | café. | Tú | solo | tienes que | venir.", "Agreed. | I | make | the | coffee. | You | only | have-to | come.", "Deal. I'll make the coffee. All you have to do is show up.") }),
  ],
  pc_light_time_both: [
    t("¿Paseo | y | luego | desayuno? | Sí que | te gusta | hacer | planes.", "Walk | and | then | breakfast? | Really | you-like | making | plans.", "A walk and then breakfast? You really like making plans."),
  ],
  pc_light_cenote: [
    t("Cenote. | Ahí | sí | se me olvida | ver | la | hora.", "Cenote. | There | indeed | I-forget | to-check | the | time.", "A cenote. That's one place I forget to check the time."),
  ],
  pc_light_movie: [
    t("Cine. | Si | la | película | es | mala, | nos queda | la | plática.", "Movies. | If | the | movie | is | bad, | we-have-left | the | chat.", "A movie. If it's bad, we can still talk afterward.", { spain: t("Cine. | Si | la | película | es | mala, | nos queda | la | charla.", "Movies. | If | the | movie | is | bad, | we-have-left | the | chat.", "A movie. If it's bad, we can still talk afterward."), neutral: t("Cine. | Si | la | película | es | mala, | nos queda | la | conversación.", "Movies. | If | the | movie | is | bad, | we-have-left | the | conversation.", "A movie. If it's bad, we can still talk afterward.") }),
  ],
  pc_light_place_both: [
    t("Las | dos | cosas. | Vamos a necesitar | un | día | sin | reloj.", "The | two | things. | We’re-going-to-need | a | day | without | a-watch.", "Both. We'll need a day when we don't check the time."),
  ],
  pc_light_serenade: [
    t("Entonces | tengo que | buscar | a | alguien | que | sí | cante.", "Then | I-have-to | look-for | — | someone | who | indeed | sings.", "Then I've gotta find someone who can actually sing."),
  ],
  pc_light_letter: [
    t("Mejor | la | carta. | Si | me equivoco, | empiezo | de nuevo.", "Better | the | letter. | If | I-make-a-mistake, | I-start | again.", "Better make it a letter. If I mess up, I can start over."),
  ],
  pc_light_romance_both: [
    t("Las dos. | Está bien, | pero | la | carta | no la canto.", "Both. | All-right, | but | the | letter | I-won't-sing-it.", "Both. All right, but I'm not singing the letter."),
  ],
  // mishap_salsa
  pc_salsa_open: [
    t("La | salsa | habanera | no pica | tanto... | Ay, | pásame | el | agua.", "The | salsa | habanero | doesn’t-burn | that-much... | Oh, | pass-me | the | water.", "The habanero salsa isn't that hot... Oh, pass me the water."),
    t("¡Aguas! | Sí | pica. | ¿Me pasas | el | agua?", "Watch-out! | Indeed | it-burns. | Will-you-pass-me | the | water?", "Watch out! It is hot. Can you pass me the water?", { spain: t("¡Cuidado! | Sí que | pica. | ¿Me pasas | el | agua?", "Watch-out! | Indeed | it-burns. | Will-you-pass-me | the | water?", "Watch out! It is hot. Can you pass me the water?"), neutral: t("¡Cuidado! | Sí | pica. | ¿Me pasas | el | agua?", "Watch-out! | Indeed | it-burns. | Will-you-pass-me | the | water?", "Watch out! It is hot. Can you pass me the water?") }),
  ],
  pc_salsa_cover: [
    t("¿Me crees | si | te digo | que | son | lágrimas | de felicidad?", "Do-you-believe-me | if | I-tell-you | that | they-are | tears | of-happiness?", "Would you believe me if I told you these were tears of joy?"),
  ],
  pc_salsa_kind: [
    t("Sí. | Estoy llorando, | pero | me estoy riendo.", "Yes. | I'm-crying, | but | I'm-laughing.", "Yeah. I'm crying, but I'm laughing."),
  ],
  pc_salsa_water: [
    t("Gracias. | Qué | buen | momento | para | llorar.", "Thanks. | What | good | moment | for | crying.", "Thanks. Great time to start crying."),
  ],
  pc_salsa_more: [
    t("Sí, | pero | para | ti. | Yo | ya | hice | mi | parte.", "Yes, | but | for | you. | I | already | did | my | part.", "Sure, for you. I've done my part.", { spain: t("Sí, | pero | para | ti. | Yo | ya | he hecho | mi | parte.", "Yes, | but | for | you. | I | already | have-done | my | part.", "Sure, for you. I've done my part.") }),
  ],
  pc_salsa_flirt: [
    t("Contigo, | muy | bien. | Con | la | salsa, | ya | terminamos.", "With-you, | very | well. | With | the | salsa, | already | we-finished.", "With you, great. The salsa and I are done.", { spain: t("Contigo, | muy | bien. | Con | la | salsa, | ya | hemos terminado.", "With-you, | very | well. | With | the | salsa, | already | we've-finished.", "With you, great. The salsa and I are done.") }),
  ],
  pc_salsa_doubt: [
    t("Ni yo. | Pásame | otra | servilleta.", "Me-neither. | Pass-me | another | napkin.", "Neither do I. Pass me another napkin."),
  ],
  // mishap_mananitas
  pc_birthday_cake: [
    t("¿“Las Mañanitas”? | ¿Para | nosotros? | ¿Tú | pediste | el | pastel? | Yo | ya | iba a | pedir | un | deseo.", "“Las-Mañanitas”? | For | us? | You | ordered | the | cake? | I | already | was-going-to | make | a | wish.", "“Las Mañanitas”? For us? Did you order the cake? I was about to make a wish.", { spain: t("¿“Las Mañanitas”? | ¿Para | nosotros? | ¿Has pedido | la | tarta? | Yo | ya | iba a | pedir | un | deseo.", "“Las-Mañanitas”? | For | us? | Have-you-ordered | the | cake? | I | already | was-going-to | make | a | wish.", "“Las Mañanitas”? For us? Did you order the cake? I was about to make a wish.") }),
  ],
  pc_birthday_wish: [
    t("Adiós, | pastel. | ¿Te cuento | qué | iba a | pedir?", "Bye, | cake. | Shall-I-tell-you | what | I-was-going-to | ask-for?", "Bye, cake. Want to know what I was going to wish for?", { spain: t("Adiós, | tarta. | ¿Te cuento | qué | iba a | pedir?", "Bye, | cake. | Shall-I-tell-you | what | I-was-going-to | ask-for?", "Bye, cake. Want to know what I was going to wish for?") }),
  ],
  pc_birthday_kind: [
    t("Sí. | A cualquiera | le pasa.", "Yes. | To-anyone | it-happens-to-them.", "Yeah. Happens to anyone."),
  ],
  pc_birthday_two: [
    t("Dos | deseos. | Uno | ya | va | bastante | bien.", "Two | wishes. | One | already | is-going | pretty | well.", "Two wishes. One's already going pretty well."),
  ],
  pc_birthday_table: [
    t("Seguro. | Si | fuera | mío, | mi | abuela | habría llamado | al | restaurante.", "For-sure. | If | it-were | mine, | my | grandmother | would-have-called | to-the | restaurant.", "Right. If it were mine, my grandma would've called the restaurant."),
  ],
  pc_birthday_tell: [
    t("Que | no se acabe | tan | pronto | esta | noche.", "That | it-doesn’t-end | so | soon | this | night.", "That tonight won't be over so soon."),
  ],
  pc_birthday_later: [
    t("Está bien. | Lo guardo | para | luego.", "All-right. | I’ll-keep-it | for | later.", "All right. I'll save it for later."),
  ],
  // mishap_abuela_call
  pc_abuela_ring: [
    t("Te | voy a | decir | algo. | No te rías... | Ay. | Mi | abuela.", "To-you | I’m-going-to | tell | something. | Don’t-laugh... | Oh. | My | grandmother.", "I'm going to tell you something. Don't laugh... Oh. It's my grandma."),
  ],
  pc_abuela_speaker: [
    t("Cuando | quieras. | Ya | te escucha.", "When | you-want. | Already | she-hears-you.", "Whenever you're ready. She can hear you now."),
  ],
  pc_abuela_resume: [
    t("Ya | colgué. | ¿En qué iba?", "Already | I-hung-up. | Where-was-I?", "I hung up. Where was I?", { spain: t("Ya | he colgado. | ¿Por dónde iba?", "Already | I've-hung-up. | Where-was-I?", "I hung up. Where was I?") }),
  ],
  pc_abuela_offer: [
    t("Te aviso: | luego | va a | preguntar | qué tal | cocinas.", "I-warn-you: | later | she’s-going-to | ask | how-well | you-cook.", "Fair warning, she'll ask how well you cook."),
  ],
  pc_abuela_order: [
    t("Seguro. | A estas alturas | sabe | hasta | qué | pediste.", "For-sure. | By-now | she-knows | even | what | you-ordered.", "For sure. By now she even knows what you ordered.", { spain: t("Seguro. | A estas alturas | sabe | hasta | qué | has pedido.", "For-sure. | By-now | she-knows | even | what | you've-ordered.", "For sure. By now she even knows what you ordered.") }),
  ],
  pc_abuela_wait: [
    t("Gracias. | Le | digo | que | todo | va | bien. | Muy | bien.", "Thanks. | To-her | I-tell | that | everything | is-going | well. | Very | well.", "Thanks. I'll tell her it's going well. Very well."),
  ],
  pc_abuela_approve: [
    t("Dice | que | le | caíste bien. | Eso | ya | lo sabía | yo.", "She-says | that | to-her | you-made-a-good-impression. | That | already | knew-it | I.", "She says she likes you. I knew she would.", { spain: t("Dice | que | le | has caído bien. | Eso | ya | lo sabía | yo.", "She-says | that | to-her | you’ve-made-a-good-impression. | That | already | knew-it | I.", "She says she likes you. I knew she would.") }),
  ],
  pc_abuela_shy: [
    t("Claro. | Le | mandé | saludos. | Ahora | sí, | sin | testigos.", "Of-course. | To-her | I-sent | greetings. | Now | indeed, | without | witnesses.", "Of course. I said hi for you. Now, no witnesses.", { spain: t("Claro. | Le | he dado | recuerdos. | Ahora | sí, | sin | testigos.", "Of-course. | To-her | I’ve-given | regards. | Now | indeed, | without | witnesses.", "Of course. I said hi for you. Now, no witnesses.") }),
  ],
  pc_abuela_finish: [
    t("Sí. | Que | estaría | a gusto | contigo | hasta | en | la | fila | del banco.", "Yes. | That | I-would-be | comfortable | with-you | even | in | the | line | of-the-bank.", "Right. I'd have a good time with you even in line at the bank.", { spain: t("Sí. | Que | estaría | a gusto | contigo | hasta | en | la | cola | del banco.", "Yes. | That | I-would-be | comfortable | with-you | even | in | the | line | of-the-bank.", "Right. I'd have a good time with you even in line at the bank.") }),
  ],
  pc_abuela_later: [
    t("Está bien. | Espero | a que | no suene | nada.", "All-right. | I'll-wait | until | (not) rings | nothing.", "All right. I'll wait until nothing's ringing."),
  ],
  // awkward_pause
  pc_pause_open: [
    t("Qué | silencio. | Si | esto | fuera | una | foto, | ya | te | habría dicho | “sonríe”.", "What | silence. | If | this | were | a | photo, | already | to-you | I’d-have-told | “smile”.", "It's so quiet. If this were a photo, I'd have told you to smile by now."),
  ],
  pc_pause_self: [
    t("Te cuento | algo. | Siempre | hago reír | a | la | gente | en | las | bodas. | Contigo | sí | me pongo | {sm:nervioso|sf:nerviosa}.", "I’ll-tell-you | something. | Always | I-make-laugh | — | the | people | at | the | weddings. | With-you | indeed | I-get | nervous.", "I'll tell you something. I always make people laugh at weddings. With you, I get nervous."),
  ],
  pc_pause_music: [
    t("La que sea, | si | es | cumbia. | Pero | te aviso: | bailo | mejor | sin | público.", "Whichever-one, | if | it-is | cumbia. | But | I-warn-you: | I-dance | better | without | an-audience.", "Any song, if it’s cumbia. Fair warning, I dance better without an audience."),
  ],
  pc_pause_compliment: [
    t("¿Ah, | sí? | Pues | no pienso | dejar de | hacerlo.", "Oh, | yes? | Well | I-don’t-plan | to-stop | doing-it.", "Oh, really? Well, I don’t plan on stopping."),
  ],
  pc_pause_secret: [
    t("Yo | también. | Y | al final | me puse | lo de siempre.", "I | too. | And | in-the-end | I-put-on | the-usual-thing.", "Me too. I ended up wearing what I always wear.", { spain: t("Yo | también. | Y | al final | me he puesto | lo de siempre.", "I | too. | And | in-the-end | I’ve-put-on | the-usual-thing.", "Me too. I ended up wearing what I always wear.") }),
  ],
  // spicy_red_flag
  pc_red_ask: [
    t("¿Qué | haces | mal | cuando | alguien | te gusta | de verdad?", "What | do-you-do | wrong | when | someone | you-like | for-real?", "What do you do wrong when you really like someone?"),
  ],
  pc_red_own: [
    t("Yo | hago | demasiados | chistes. | Me cuesta | decir | “me gustas”.", "I | make | too-many | jokes. | It’s-hard-for-me | to-say | “I-like-you”.", "I make too many jokes. It's hard for me to say, “I like you.”"),
  ],
  pc_red_hard: [
    t("Uy. | Y | yo | que | pensaba | que | iba | bien.", "Oof. | And | I | who | thought | that | it-was-going | well.", "Oof. And here I thought I was doing well."),
  ],
  pc_red_talk: [
    t("Qué | suerte. | Así | me quedan | chistes | para | otro | día.", "What | luck. | That-way | I-have-left | jokes | for | another | day.", "Lucky me. That way I'll have some jokes left for another day."),
  ],
  pc_red_pass: [
    t("Está bien. | Me quedo | con | la | intriga.", "All-right. | I-stay | with | the | suspense.", "That's okay. I'll keep wondering."),
  ],
  // spicy_dance
  pc_sp_dance_ask: [
    t("Si | te saco | a | bailar, | ¿me dices | que | sí?", "If | I-take-you-out | to | dance, | do-you-tell-me | that | yes?", "If I ask you to dance, are you saying yes?"),
  ],
  pc_sp_dance_own: [
    t("Yo | digo | que | sí | antes de | preguntar | qué | canción.", "I | say | that | yes | before | asking | what | song.", "I say yes before I ask what song."),
  ],
  pc_sp_dance_cumbia: [
    t("Perfecto. | Con | cumbia | hasta | yo | parezco | {sm:bueno|sf:buena}.", "Perfect. | With | cumbia | even | I | seem | good.", "Perfect. With cumbia, even I look like I can dance."),
  ],
  pc_sp_dance_teach: [
    t("Sí. | Mi | primera | regla: | si | nos perdemos, | seguimos | bailando.", "Yes. | My | first | rule: | if | we-get-lost, | we-keep | dancing.", "Sure. My first rule is that if we get lost, we keep dancing."),
  ],
  pc_sp_dance_watch: [
    t("Está bien. | Entonces | me quedo | aquí | contigo.", "All-right. | Then | I-stay | here | with-you.", "That's fine. Then I'll stay here with you."),
  ],
  // spicy_profile
  pc_sp_profile_ask: [
    t("¿Cuántas | veces | viste | mi | perfil | antes de | venir?", "How-many | times | did-you-see | my | profile | before | coming?", "How many times did you look at my profile before you came?", { spain: t("¿Cuántas | veces | has mirado | mi | perfil | antes de | venir?", "How-many | times | have-you-looked-at | my | profile | before | coming?", "How many times did you look at my profile before you came?") }),
  ],
  pc_sp_profile_own: [
    t("Yo, | tres. | La última | ya | fue | por | gusto.", "I, | three. | The-last-one | already | it-was | for | pleasure.", "Three for me. The last time was just because I wanted to.", { spain: t("Yo, | tres. | La última | ha sido | porque sí.", "I, | three. | The-last-one | it-has-been | just-because.", "Three for me. The last time was just because I wanted to.") }),
  ],
  pc_sp_profile_number: [
    t("¿Nada | más? | Te sale | bien | hacerte | {m:el interesante|f:la interesante}.", "Nothing | more? | It-comes-to-you | well | to-make-yourself | the-interesting-one.", "That's all? You're good at keeping me guessing."),
  ],
  pc_sp_profile_often: [
    t("Bien. | Yo | también | quería | ver | si | me | ibas a gustar | tanto | en persona.", "Good. | I | also | wanted | to-see | if | to-me | you-were-going-to-be-pleasing | so-much | in-person.", "Good. I wanted to see if I'd like you this much in person, too."),
  ],
  pc_sp_profile_secret: [
    t("Está bien. | Me gusta | que | me dejes | con | la | duda.", "All-right. | I-like | that | you-leave-me | with | the | doubt.", "All right. I like that you're keeping me guessing."),
  ],
  // spicy_say_it
  pc_sp_say_ask: [
    t("¿Qué | me dirías | si | no te diera | pena?", "What | would-you-tell-me | if | it-didn’t-give-you | embarrassment?", "What would you tell me if you weren't shy?", { spain: t("¿Qué | me dirías | si | no te diera | vergüenza?", "What | would-you-tell-me | if | it-didn’t-give-you | embarrassment?", "What would you tell me if you weren't shy?"), neutral: t("¿Qué | me dirías | si | no te diera | vergüenza?", "What | would-you-tell-me | if | it-didn’t-give-you | embarrassment?", "What would you tell me if you weren't shy?") }),
  ],
  pc_sp_say_own: [
    t("Yo | diría | que | la | noche | se me está haciendo | corta.", "I | would-say | that | the | night | is-getting-for-me | short.", "I'd say tonight feels like it's going by too fast."),
  ],
  pc_sp_say_like: [
    t("Qué | bueno | que | lo | dijiste. | Tú | también | me gustas.", "How | good | that | it | you-said. | You | too | I-like-you.", "I'm glad you said it. I like you too.", { spain: t("Qué | bien | que | lo | hayas dicho. | Tú | también | me gustas.", "How | well | that | it | you’ve-said. | You | too | I-like-you.", "I'm glad you said it. I like you too.") }),
  ],
  pc_sp_say_nerves: [
    t("Yo | también. | Lo raro | sería | que | me | diera igual.", "I | too. | The-strange-thing | would-be | if | to-me | it-wouldn’t-matter.", "Me too. It would be weird if I didn't care."),
  ],
  pc_sp_say_pass: [
    t("Está bien. | No hay | prisa.", "All-right. | There-isn’t | hurry.", "That's okay. There's no rush."),
  ],
  // looking_for
  pc_intent_ask: [
    t("¿Te | puedo | preguntar | algo | en serio? | ¿Qué | buscas | cuando | sales | con | alguien?", "You | can-I | ask | something | seriously? | What | do-you-look-for | when | you-go-out | with | someone?", "Can I ask you something serious? What are you looking for when you date someone?"),
  ],
  pc_intent_admit: [
    t("Cuando | alguien | me gusta, | me | da miedo | decirlo | muy | pronto. | Hoy | me cuesta | esperar.", "When | someone | I-like, | to-me | it-causes-fear | to-say-it | very | soon. | Today | it-is-hard-for-me | to-wait.", "When I like someone, I worry about saying it too soon. Today it's hard to wait."),
  ],
  pc_intent_serious: [
    t("Yo | también. | Quiero | que | nos | podamos | ver | aunque | no haya | un | gran | plan.", "I | too. | I-want | that | each-other | we-can | see | even-if | there-isn’t | a | big | plan.", "Me too. I want us to be able to see each other even when there's nothing big planned."),
  ],
  pc_intent_see: [
    t("Me gusta. | Hasta ahora, | va | bastante | bien.", "I-like-it. | So-far, | it’s-going | pretty | well.", "I like that. It's going pretty well so far."),
  ],
  pc_intent_casual: [
    t("Gracias | por | decirlo. | Yo | sí | busco | algo | que | pueda | durar.", "Thanks | for | saying-it. | I | indeed | look-for | something | that | can | last.", "Thanks for telling me. I am looking for something that could last."),
  ],
  pc_intent_unsure: [
    t("Está bien. | Me basta | con que | me digas | la | verdad.", "All-right. | It’s-enough-for-me | that | you-tell-me | the | truth.", "That's fine. Just tell me the truth and we're good."),
  ],
  // dessert
  pc_dessert_offer: [
    t("¿Compartimos | un | flan? | Yo | solo | quiero | una | cucharada. | Eso | digo | ahora.", "Shall-we-share | a | flan? | I | only | want | one | spoonful. | That | I-say | now.", "Want to share a flan? I only want one spoonful. That's what I'm saying now."),
    t("¿Compartimos | un | pastel | de | tres | leches? | Puedo | pedir | dos | cucharas.", "Shall-we-share | a | cake | of | three | milks? | I-can | ask-for | two | spoons.", "Want to share some tres leches cake? I can ask for two spoons.", { spain: t("¿Compartimos | una | tarta | de | tres | leches? | Puedo | pedir | dos | cucharas.", "Shall-we-share | a | cake | of | three | milks? | I-can | ask-for | two | spoons.", "Want to share some tres leches cake? I can ask for two spoons.") }),
  ],
  pc_dessert_spoons: [
    t("Dos | cucharas. | Qué | buena | excusa | para | acercarme | un poquito.", "Two | spoons. | What | good | excuse | to | come-closer | a-little.", "Two spoons. That's a good excuse to sit a little closer."),
  ],
  pc_dessert_own: [
    t("Está bien. | Sabes | defender | tu | postre. | Eso | me gusta.", "All-right. | You-know-how | to-defend | your | dessert. | That | I-like.", "All right. You know how to defend your dessert. I like that."),
  ],
  pc_dessert_full: [
    t("Está bien. | Yo | tampoco | tengo prisa. | Qué | a gusto | se está | aquí.", "All-right. | I | neither | am-in-a-hurry. | How | comfortable | it-is | here.", "Sure. I'm in no rush either. It's so nice here."),
  ],
  // check_negotiation
  pc_check_reach: [
    t("Hasta | para | pagar | nos coordinamos. | ¿Lo | ensayaste?", "Even | to | pay | we-coordinate. | It | did-you-rehearse?", "We're even in sync about paying. Did you practice?", { spain: t("Hasta | para | pagar | nos coordinamos. | ¿Lo | has ensayado?", "Even | to | pay | we-coordinate. | It | have-you-rehearsed?", "We're even in sync about paying. Did you practice?") }),
  ],
  pc_check_coin: [
    t("¿Un | volado? | Tengo | una | moneda | de | un | peso. | Paga | quien | gane. | No, | espera. | Paga | quien | pierda.", "A | coin-toss? | I-have | a | coin | of | one | peso. | Pays | whoever | wins. | No, | wait. | Pays | whoever | loses.", "A coin toss? I've got a peso. Winner pays. No, wait. Loser pays.", { spain: t("¿Lo | echamos | a cara o cruz? | Tengo | una | moneda | de | un | peso. | Paga | quien | gane. | No, | espera. | Paga | quien | pierda.", "It | shall-we-decide | by-heads-or-tails? | I-have | a | coin | of | one | peso. | Pays | whoever | wins. | No, | wait. | Pays | whoever | loses.", "A coin toss? I've got a peso. Winner pays. No, wait. Loser pays."), neutral: t("¿Lanzamos | una | moneda? | Tengo | una | de | un | peso. | Paga | quien | gane. | No, | espera. | Paga | quien | pierda.", "Shall-we-toss | a | coin? | I-have | one | of | one | peso. | Pays | whoever | wins. | No, | wait. | Pays | whoever | loses.", "A coin toss? I've got a peso. Winner pays. No, wait. Loser pays.") }),
  ],
  pc_check_sides: [
    t("Entonces, | ¿águila | o | sol?", "So, | eagle | or | sun?", "So, heads or tails?"),
  ],
  pc_check_insist: [
    t("No, | yo | insisto. | Para | estas | cosas | tengo | voz | de | persona | seria.", "No, | I | insist. | For | these | things | I-have | a-voice | of | a-person | serious.", "No, I insist. I've got a very serious voice for this."),
  ],
  pc_check_partner_pays: [
    t("Invito | yo. | Si | quieres, | la próxima | te toca | a ti.", "Treat | I. | If | you-want, | next-time | it’s-your-turn | you-yourself.", "This one's on me. You can get the next one, if you like."),
  ],
  pc_check_learner_pays: [
    t("Está bien. | Tú | ganas. | Hasta | a mí | me sonaste | convincente.", "All-right. | You | win. | Even | to-me | you-sounded-to-me | convincing.", "All right. You win. Even I found you convincing.", { spain: t("Está bien. | Tú | ganas. | Hasta | a mí | me has sonado | convincente.", "All-right. | You | win. | Even | to-me | you’ve-sounded-to-me | convincing.", "All right. You win. Even I found you convincing.") }),
  ],
  pc_check_split: [
    t("Mitad y mitad. | Así | hasta | nos ahorramos | el | volado.", "Half-and-half. | That-way | even | we-spare-ourselves | the | toss.", "Fifty-fifty. Saves us the coin toss.", { spain: t("Mitad y mitad. | Así | hasta | nos ahorramos | lanzar | la | moneda.", "Half-and-half. | That-way | even | we-spare-ourselves | tossing | the | coin.", "Fifty-fifty. Saves us the coin toss."), neutral: t("Mitad y mitad. | Así | hasta | nos ahorramos | lanzar | la | moneda.", "Half-and-half. | That-way | even | we-spare-ourselves | tossing | the | coin.", "Fifty-fifty. Saves us the coin toss.") }),
  ],
  pc_check_eagle: [
    t("Salió | el | águila.", "Came-up | the | eagle.", "It came up heads.", { spain: t("Ha salido | el | águila.", "Has-come-up | the | eagle.", "It came up heads.") }),
  ],
  pc_check_sun: [
    t("Salió | el | sol.", "Came-up | the | sun.", "It came up tails.", { spain: t("Ha salido | el | sol.", "Has-come-up | the | sun.", "It came up tails.") }),
  ],
  pc_check_coin_win: [
    t("Ganaste. | Me toca | pagar | a mí. | Sí | me acuerdo.", "You-won. | It's-my-turn | to-pay | (me, emphatic). | Indeed | I-remember.", "You won. I pay. See? I remember the rule.", { spain: t("Has ganado. | Me toca | pagar | a mí. | Sí | me acuerdo.", "You’ve-won. | It's-my-turn | to-pay | (me, emphatic). | Indeed | I-remember.", "You won. I pay. See? I remember the rule.") }),
  ],
  pc_check_coin_lose: [
    t("Gané. | Te toca | pagar | a ti. | Ahora | sí | entendí | el | juego.", "I-won. | It's-your-turn | to-pay | you-yourself. | Now | indeed | I-understood | the | game.", "I won. You pay. Now I've got the game figured out.", { spain: t("He ganado. | Te toca | pagar | a ti. | Ahora | sí | entiendo | el | juego.", "I’ve-won. | It's-your-turn | to-pay | you-yourself. | Now | indeed | I-understand | the | game.", "I won. You pay. Now I've got the game figured out.") }),
  ],
  pc_check_under: [
    t("Debajo de | la | mesa. | Hasta | la | moneda | se hace la difícil. | ¿Otra vez?", "Under | the | table. | Even | the | coin | is-playing-hard-to-get. | Again?", "It's under the table. Even the coin is playing hard to get. Again?"),
  ],
  pc_check_again: [
    t("Otra vez. | Esta vez | tengo cuidado.", "Again. | This-time | I’m-careful.", "Again. I'll be careful this time."),
  ],
  // outside
  pc_out_breeze: [
    t("Este | viento | tiene prisa. | Yo | todavía | no.", "This | wind | is-in-a-hurry. | I | still | not.", "This wind's in a hurry. I'm not."),
  ],
  pc_out_loan: [
    t("Un | préstamo. | Ya | tengo | excusa | para | volver a | verte.", "A | loan. | Already | I-have | an-excuse | for | again | seeing-you.", "A loan. Now I've got an excuse to see you again."),
  ],
  pc_out_walk: [
    t("Todavía | me falta | una | historia. | Me | la | invento | en | el | camino.", "Still | I-am-missing | a | story. | For-myself | it | I-make-up | on | the | way.", "I'm still one story short. I'll make it up on the way."),
  ],
  pc_out_fine: [
    t("Está bien. | Aquí | podemos | despedirnos | sin | prisa.", "All-right. | Here | we-can | say-goodbye | without | hurry.", "All right. We can take our time saying goodbye here."),
  ],
  // endings
  pc_end_plan: [
    t("Hay | cumbia | en | el | malecón | el viernes. | ¿Vamos?", "There-is | cumbia | on | the | waterfront | on-Friday. | Shall-we-go?", "There's cumbia on the waterfront Friday. Want to go?"),
  ],
  pc_end_wait: [
    t("Ahora | viene | la | parte | que | nunca | me sale | bien. | Despedirme.", "Now | comes | the | part | that | never | it-goes-for-me | well. | Saying-goodbye.", "Now comes the part I'm never good at. Saying goodbye."),
  ],
  pc_end_different: [
    t("Sí | me gustas. | Creo | que | buscamos | cosas | distintas.", "Indeed | I-like-you. | I-think | that | we-look-for | things | different.", "I do like you. I think we're looking for different things."),
  ],
  pc_end_coffee: [
    t("¿Y | si | empezamos | con | un | café? | Uno | tranquilo, | sin | prisa.", "And | if | we-start | with | a | coffee? | One | quiet, | without | hurry.", "How about we start with coffee? A quiet one, no rush."),
  ],
  pc_end_cumbia_yes: [
    t("Perfecto. | Bailamos | o | miramos, | tú | decides.", "Perfect. | We-dance | or | we-watch, | you | decide.", "Perfect. We can dance or just watch. Your call."),
  ],
  pc_end_asked: [
    t("Sí. | Me ganaste | por poquito.", "Yes. | You-beat-me | by-a-little.", "Yes. You just beat me to it.", { spain: t("Sí. | Me | has ganado | por poco.", "Yes. | Me | you’ve-beaten | by-a-little.", "Yes. You just beat me to it.") }),
  ],
  pc_end_thanks: [
    t("Gracias | a ti. | Me alegra | que | hayamos cenado | juntos.", "Thanks | to-you. | I’m-glad | that | we’ve-had-dinner | together.", "Thank you. I'm glad we had dinner together."),
  ],
  pc_end_coffee_yes: [
    t("Me gusta. | Por ahí | podemos | empezar.", "I-like-it. | From-there | we-can | start.", "I like that. We can start there."),
  ],
  pc_end_coffee_later: [
    t("Claro. | Tómate | tu | tiempo.", "Of-course. | Take-for-yourself | your | time.", "Of course. Take your time."),
  ],
  pc_end_decline: [
    t("Gracias | por | hablar | claro. | Me gustó | cenar | contigo.", "Thanks | for | speaking | plainly. | I-liked | having-dinner | with-you.", "Thanks for being straight with me. I liked having dinner with you.", { spain: t("Gracias | por | hablar | claro. | Me | ha gustado | cenar | contigo.", "Thanks | for | speaking | plainly. | To-me | it’s-been-pleasing | having-dinner | with-you.", "Thanks for being straight with me. I liked having dinner with you.") }),
  ],
};

export const eveningHints: Record<string, HintGroup> = {
  first_reply: { lt: "Tease back", items: [
    { id: "fi_hola", s: t("No, | háblame | de tú.", "No, | speak-to-me | with-tú.", "No, call me tú.") },
    { id: "fi_photos", s: t("Solo | en | las | fotos.", "Only | in | the | photos.", "Only in photos.") },
    { id: "fi_tease", s: t("Tú | también | pareces | muy | {sm:serio|sf:seria}.", "You | too | you-look | very | serious.", "You look pretty serious too.") },
  ] },
  abuela_reply: { lt: "React to Grandma", items: [
    { id: "fi_how", s: t("¿Cómo | lo | supo?", "How | it | did-she-find-out?", "How did she know?", { spain: t("¿Cómo | lo | ha sabido?", "How | it | has-she-found-out?", "How did she know?") }) },
    { id: "fi_name", s: t("¿Ya | le dijiste | mi | nombre?", "Already | did-you-tell-her | my | name?", "Did you tell her my name already?", { spain: t("¿Ya | le | has dicho | mi | nombre?", "Already | to-her | have-you-told | my | name?", "Did you tell her my name already?") }) },
    { id: "fi_like", s: t("Me | cae bien | tu | abuela.", "To-me | makes-a-good-impression | your | grandmother.", "I like your grandma.") },
  ] },
  pc_drinks_reply: { lt: "Order a drink or decline alcohol", items: [
    { id: "bd_water", s: t("Agua | para mí. | ¿Y | tú?", "Water | for-me. | And | you?", "Water for me. How about you?") },
    { id: "bd_margarita", s: t("Una | margarita, | por favor.", "A | margarita, | please.", "A margarita, please.") },
    { id: "bd_no_alcohol", s: t("Sin | alcohol, | por favor.", "Without | alcohol, | please.", "Something without alcohol, please.") },
  ] },
  pc_abuela_play: { lt: "Tease about Grandma", items: [
    { id: "rl_abuela_win", s: t("Le | voy a caer bien.", "To-her | I'm-going-to-be-liked.", "She's going to like me.") },
    { id: "rl_abuela_hide", s: t("Yo | no le cuento.", "I | don’t-tell-her.", "I won't tell her.") },
  ] },
  food: { lt: "Order a dish", items: [
    { id: "fd_tacos", s: t("Los | tacos | de | camarón, | por favor.", "The | tacos | with | shrimp, | please.", "The shrimp tacos, please.", { spain: t("Los | tacos | de | gambas, | por favor.", "The | tacos | with | shrimp, | please.", "The shrimp tacos, please.") }) },
    { id: "fd_fish", s: t("Para | mí, | el | pescado | a la talla.", "For | me, | the | fish | split-and-grilled.", "I'll have the pescado a la talla."), note: "A la talla is a Mexican preparation. The fish is split open, seasoned, and grilled over coals." },
    { id: "fd_pulpo", s: t("Quiero | el | pulpo | a la parrilla.", "I-want | the | octopus | grilled.", "I'll have the grilled octopus.") },
  ] },
  share_starter: { lt: "Accept or decline the starter", items: [
    { id: "fd_share", s: t("Sí, | las | compartimos.", "Yes, | them | we-share.", "Sure, let's share them.") },
    { id: "fd_skip", s: t("No, | gracias. | Solo | el | plato fuerte.", "No, | thanks. | Only | the | main-course.", "No, thanks. Just the main course.", { spain: t("No, | gracias. | Solo | el | plato | principal.", "No, | thanks. | Only | the | course | main.", "No, thanks. Just the main course.") }) },
  ] },
  pc_topic_job_reply: { lt: "Say what you do in photos", items: [
    { id: "bt_hide", s: t("Me escondo.", "I-hide-myself.", "I hide.") },
    { id: "bt_more", s: t("Pido | otra | foto.", "I-ask-for | another | photo.", "I ask for another photo.") },
    { id: "bt_your_photo", s: t("¿La | tomas | tú?", "It | do-you-take | you?", "Are you taking it?", { spain: t("¿La | haces | tú?", "It | do-you-take | you?", "Are you taking it?") }) },
  ] },
  pc_topic_hobby_reply: { lt: "Talk about cooking together", items: [
    { id: "bt_help", s: t("Yo | te ayudo.", "I | help-you.", "I'll help you.") },
    { id: "bt_dishes", s: t("Yo | lavo | los | platos.", "I | wash | the | dishes.", "I'll do the dishes.", { spain: t("Yo | friego | los | platos.", "I | wash | the | dishes.", "I'll do the dishes.") }) },
    { id: "bt_what_cook", s: t("¿Qué | me | vas a | cocinar?", "What | for-me | are-you-going-to | cook?", "What are you going to make me?") },
  ] },
  pc_topic_travel_reply: { lt: "Say why you travel", items: [
    { id: "bt_food", s: t("Por | la | comida.", "For | the | food.", "For the food.") },
    { id: "bt_get_lost", s: t("Por | perderme.", "For | getting-lost.", "To get lost.") },
    { id: "bt_and_you", s: t("¿Y | tú?", "And | you?", "What about you?") },
  ] },
  pc_topic_music_reply: { lt: "Choose jazz or cumbia", items: [
    { id: "bt_jazz", s: t("Pon | jazz.", "Put-on | jazz.", "Put on some jazz.") },
    { id: "bt_cumbia", s: t("Pon | cumbia.", "Put-on | cumbia.", "Put on some cumbia.") },
  ] },
  pc_light_time_reply: { lt: "Choose a walk or breakfast", items: [
    { id: "bl_walk", s: t("Paseo | de noche.", "Walk | at-night.", "A nighttime walk.") },
    { id: "bl_breakfast", s: t("Desayuno | con | café.", "Breakfast | with | coffee.", "Breakfast with coffee.") },
  ] },
  pc_light_place_reply: { lt: "Choose a cenote or a movie", items: [
    { id: "bl_cenote", s: t("Un | cenote.", "A | cenote.", "A cenote.") },
    { id: "bl_movie", s: t("Ir | al | cine.", "To-go | to-the | movies.", "Go to the movies.") },
  ] },
  pc_light_romance_reply: { lt: "Choose a serenade or a letter", items: [
    { id: "bl_serenade", s: t("Una | serenata.", "A | serenade.", "A serenade.") },
    { id: "bl_letter", s: t("Una | carta | de amor.", "A | letter | of-love.", "A love letter.") },
  ] },
  salsa_help: { lt: "Help or make a joke", items: [
    { id: "sf_ok", s: t("¿Estás | bien?", "Are-you | well?", "Are you okay?") },
    { id: "sf_more", s: t("¿Te sirvo | más | salsa?", "Shall-I-serve-you | more | salsa?", "Want me to give you more salsa?") },
    { id: "sf_water", s: t("Toma, | aquí | tienes | agua.", "Here, | here | you-have | water.", "Here, have some water.") },
  ] },
  salsa_cover: { lt: "Play along with the excuse", items: [
    { id: "sf_flirt", s: t("¿Así de | bien | va | la | cita?", "That | well | is-going | the | date?", "The date's going that well?") },
    { id: "sf_doubt", s: t("No te creo | nada.", "I-don't-believe-you | at-all.", "I don't believe a word of it.") },
  ] },
  pc_birthday_reply: { lt: "Reassure, joke or help", items: [
    { id: "by_kind", s: t("No pasa nada. | Gracias.", "No-problem. | Thanks.", "No worries. Thank you.") },
    { id: "by_two", s: t("Pide | dos | deseos.", "Make | two | wishes.", "Make two wishes.") },
    { id: "by_table", s: t("Es | para | otra | mesa.", "It's | for | another | table.", "It's for another table.") },
  ] },
  pc_birthday_wish_reply: { lt: "Hear the wish or save it", items: [
    { id: "by_yes", s: t("Sí, | cuéntame.", "Yes, | tell-me.", "Yes, tell me.") },
    { id: "by_later", s: t("Guárdalo | para | luego.", "Save-it | for | later.", "Save it for later.") },
  ] },
  pc_abuela_ring_reply: { lt: "Offer to say hello, joke or wait", items: [
    { id: "ba_hello", s: t("¿Puedo | saludarla?", "Can-I | say-hello-to-her?", "Can I say hello to her?") },
    { id: "ba_name", s: t("¿Ya | sabe | mi | nombre?", "Already | she-knows | my | name?", "Does she already know my name?") },
    { id: "ba_wait", s: t("Contéstale | tú. | Te espero.", "Answer-her | you. | I’ll-wait-for-you.", "Go ahead and answer. I'll wait.") },
  ] },
  pc_abuela_speaker_reply: { lt: "Greet Grandma politely or pass", items: [
    { id: "ba_polite", s: t("Buenas noches. | ¿Cómo | está | usted?", "Good-evening. | How | are | you-formal?", "Good evening. How are you?"), note: "Usted addresses the grandmother politely. Use tú with your date." },
    { id: "ba_pass", s: t("Mejor | salúdala | de mi parte.", "Better | say-hi-to-her | on-my-behalf.", "Just say hi to her for me.") },
  ] },
  pc_abuela_resume_reply: { lt: "Return to the interrupted conversation", items: [
    { id: "ba_finish", s: t("Ibas a | decirme | algo.", "You-were-going-to | tell-me | something.", "You were going to tell me something.") },
    { id: "ba_later", s: t("Cuéntame | después.", "Tell-me | later.", "Tell me later.") },
  ] },
  pause_rescue: { lt: "Restart the conversation", items: [
    { id: "pa_ask", s: t("¿Qué | canción | te pone | a | bailar?", "What | song | gets-you | to | dance?", "What song gets you dancing?") },
    { id: "pa_look", s: t("Me gusta | cómo | me miras.", "I-like | how | you-look-at-me.", "I like the way you look at me.") },
    { id: "pa_secret", s: t("Me cambié de ropa | tres | veces.", "I-changed-clothes | three | times.", "I changed three times.", { spain: t("Me he cambiado de ropa | tres | veces.", "I’ve-changed-clothes | three | times.", "I changed three times.") }) },
  ] },
  red_reply: { lt: "Answer or pass", items: [
    { id: "rf_hard", s: t("Me hago | {m:el difícil|f:la difícil}.", "I-make-myself | the-difficult-one.", "I play hard to get.") },
    { id: "rf_talk", s: t("Hablo | demasiado.", "I-talk | too-much.", "I talk too much.") },
    { id: "rf_pass", s: t("Prefiero | no contestar.", "I-prefer | not-to-answer.", "I'd rather not answer.") },
  ] },
  pc_sp_dance_reply: { lt: "Say whether you would dance", items: [
    { id: "bn_cumbia", s: t("Si | es | cumbia, | sí.", "If | it-is | cumbia, | yes.", "If it's cumbia, yes.") },
    { id: "bn_teach", s: t("¿Me enseñas?", "Will-you-teach-me?", "Will you teach me?") },
    { id: "bn_watch", s: t("Yo | prefiero | mirar.", "I | prefer | to-watch.", "I'd rather watch.") },
  ] },
  pc_sp_profile_reply: { lt: "Say how many times or pass", items: [
    { id: "bi_twice", s: t("Dos | veces.", "Two | times.", "Twice.") },
    { id: "bi_often", s: t("Más | de | tres.", "More | than | three.", "More than three.") },
    { id: "bi_secret", s: t("Es | un | secreto.", "It-is | a | secret.", "It's a secret.") },
  ] },
  pc_sp_say_reply: { lt: "Say what you feel or pass", items: [
    { id: "bs_like", s: t("Que | me gustas.", "That | I-like-you.", "That I like you.") },
    { id: "bs_nerves", s: t("Me puse | muy | {m:nervioso|f:nerviosa}.", "I-got | very | nervous.", "I got really nervous.", { spain: t("Me he puesto | muy | {m:nervioso|f:nerviosa}.", "I’ve-gotten | very | nervous.", "I got really nervous.") }) },
    { id: "bs_pass", s: t("Me | lo | guardo.", "For-myself | it | I-keep.", "I'll keep it to myself.") },
  ] },
  pc_intent_reply: { lt: "Say what you are looking for", items: [
    { id: "il_serious", s: t("Busco | algo | serio.", "I-look-for | something | serious.", "I'm looking for something serious.") },
    { id: "il_see", s: t("Vamos a ver | qué | pasa.", "Let's-see | what | happens.", "Let's see what happens.") },
    { id: "il_fun", s: t("Algo | divertido. | Nada | serio.", "Something | fun. | Nothing | serious.", "Something fun. Nothing serious.") },
    { id: "il_unsure", s: t("Todavía | no sé.", "Still | I-don’t-know.", "I don't know yet.") },
  ] },
  pc_dessert_reply: { lt: "Share, order your own or decline", items: [
    { id: "jd_spoons", s: t("Dos | cucharas, | por favor.", "Two | spoons, | please.", "Two spoons, please.") },
    { id: "jd_own", s: t("Yo | quiero | uno | para mí.", "I | want | one | for-me.", "I want my own.") },
    { id: "jd_full", s: t("Estoy | {m:lleno|f:llena}, | gracias.", "I-am | full, | thanks.", "I'm full, thanks.", { spain: t("Ya | no puedo | más, | gracias.", "Already | I-can’t | anymore, | thanks.", "I'm full, thanks.") }) },
  ] },
  pc_check_open_reply: { lt: "Decide who pays", items: [
    { id: "kc_insist", s: t("No, | yo | insisto.", "No, | I | insist.", "No, I insist.") },
    { id: "kc_split", s: t("¿Dividimos | la | cuenta?", "Shall-we-split | the | check?", "Should we split the check?") },
    { id: "kc_accept", s: t("Gracias, | qué | amable.", "Thanks, | how | kind.", "Thanks. That's really kind.") },
    { id: "kc_game", s: t("¿Un | volado?", "A | coin-toss?", "A coin toss?", { spain: t("¿Lo | echamos | a cara o cruz?", "It | shall-we-decide | by-heads-or-tails?", "Should we flip for it?"), neutral: t("¿Lanzamos | una | moneda?", "Shall-we-toss | a | coin?", "Should we flip a coin?") }), note: "Un volado is a Mexican way to say a coin toss." },
  ] },
  pc_check_counter_reply: { lt: "Insist again or settle the check", items: [
    { id: "kc_pay", s: t("En serio, | pago | yo.", "Seriously, | pay | I.", "Seriously, I'll pay.") },
    { id: "kc_half", s: t("Mejor | a la mitad.", "Better | in-half.", "Let's split it instead.", { spain: t("Mejor | a medias.", "Better | half-and-half.", "Let's split it instead.") }) },
    { id: "kc_let", s: t("Está bien, | invitas | tú.", "All-right, | treat | you.", "All right, you can get this.", { spain: t("Vale, | invitas | tú.", "Okay, | treat | you.", "All right, you can get this.") }) },
    { id: "kc_volado_again", s: t("¿Un | volado?", "A | coin-toss?", "A coin toss?", { spain: t("¿Lo | echamos | a cara o cruz?", "It | shall-we-decide | by-heads-or-tails?", "Should we flip for it?"), neutral: t("¿Lanzamos | una | moneda?", "Shall-we-toss | a | coin?", "Should we flip a coin?") }), note: "Un volado is a Mexican way to say a coin toss." },
  ] },
  pc_check_coin_reply: { lt: "Pick a side of the peso", items: [
    { id: "kc_eagle", s: t("Elijo | águila.", "I-choose | eagle.", "I pick heads."), note: "Águila = heads, sol = tails (a Mexican coin)." },
    { id: "kc_sun", s: t("Elijo | sol.", "I-choose | sun.", "I pick tails.") },
  ] },
  pc_check_under_reply: { lt: "Toss again or split the check", items: [
    { id: "kc_again", s: t("Una vez más.", "One-more-time.", "One more time.") },
    { id: "kc_under_split", s: t("Mejor | la dividimos.", "Better | we-split-it.", "Let's just split it.") },
  ] },
  pc_out_reply: { lt: "Offer a sweater, a jacket or a walk", items: [
    { id: "ol_sweater", s: t("Toma, | ponte | mi | suéter.", "Here, | put-on | my | sweater.", "Here, put on my sweater.", { spain: t("Toma, | ponte | mi | jersey.", "Here, | put-on | my | sweater.", "Here, put on my sweater.") }) },
    { id: "ol_jacket", s: t("¿Quieres | mi | chamarra?", "Do-you-want | my | jacket?", "Want my jacket?", { spain: t("¿Quieres | mi | chaqueta?", "Do-you-want | my | jacket?", "Want my jacket?"), neutral: t("¿Quieres | mi | chaqueta?", "Do-you-want | my | jacket?", "Want my jacket?") }) },
    { id: "ol_walk_home", s: t("¿Te acompaño | a | tu | casa?", "Shall-I-accompany-you | to | your | house?", "Can I walk you home?") },
    { id: "ol_fine", s: t("Estoy | bien, | gracias.", "I-am | well, | thanks.", "I'm fine, thanks.") },
  ] },
  pc_end_cumbia_reply: { lt: "Answer the cumbia invitation", items: [
    { id: "me_dance", s: t("Sí. | Guárdame | un | baile.", "Yes. | Save-for-me | a | dance.", "Yes. Save me a dance.") },
    { id: "me_when", s: t("Sí. | ¿A qué | hora?", "Yes. | At-what | time?", "Yes. What time?") },
    { id: "me_cumbia_no", s: t("Gracias, | pero | prefiero | que | no.", "Thanks, | but | I-prefer | that | not.", "Thanks, but I'd rather not.") },
  ] },
  pc_end_wait_reply: { lt: "Ask to meet again or say goodbye", items: [
    { id: "me_ask", s: t("¿Te | puedo | volver a | ver?", "You | can-I | again | see?", "Can I see you again?") },
    { id: "me_thanks", s: t("Gracias | por | esta | noche.", "Thanks | for | this | night.", "Thanks for tonight.") },
    { id: "me_wait_no", s: t("Prefiero | dejarlo | aquí.", "I-prefer | to-leave-it | here.", "I'd rather leave it here.") },
  ] },
  pc_end_coffee_reply: { lt: "Answer the coffee invitation", items: [
    { id: "me_coffee", s: t("Sí, | un | café | suena | bien.", "Yes, | a | coffee | sounds | good.", "Yes, coffee sounds good.") },
    { id: "me_think", s: t("¿Lo | puedo | pensar?", "It | can-I | think-over?", "Can I think it over?") },
    { id: "me_coffee_no", s: t("No, | pero | gracias.", "No, | but | thanks.", "No, but thank you.") },
  ] },
  pc_end_decline_reply: { lt: "Politely decline to meet again", items: [
    { id: "me_no", s: t("Prefiero | que | no nos volvamos a ver.", "I-prefer | that | we-don’t-see-each-other-again.", "I'd rather we didn't see each other again.") },
    { id: "me_leave", s: t("Mejor | lo dejamos | aquí.", "Better | we-leave-it | here.", "Let's just leave it here.") },
  ] },
};

export const DISHES: EntityDef[] = [
  ent("fish", "pescado a la talla", "fish split open and grilled over coals", "m", { attrs: {"nat": "fish split open and grilled over coals"} }),
  ent("shrimp_tacos", "tacos de camarón", "shrimp tacos", "m", { art: "", attrs: {"nat": "shrimp tacos", "spain": "tacos de gambas"} }),
  ent("ceviche", "ceviche de pescado", "fish ceviche (fish marinated in citrus juice)", "m", { attrs: {"nat": "fish ceviche (fish marinated in citrus juice)"} }),
  ent("aguachile", "aguachile de camarón", "shrimp aguachile (shrimp in a hot chile-lime sauce)", "m", { attrs: {"nat": "shrimp aguachile (shrimp in a hot chile-lime sauce)", "spain": "aguachile de gambas"} }),
  ent("garlic_shrimp", "camarones al ajillo", "garlic shrimp", "m", { art: "", attrs: {"nat": "garlic shrimp", "spain": "gambas al ajillo"} }),
  ent("octopus", "pulpo a la parrilla", "grilled octopus", "m", { attrs: {"nat": "grilled octopus"} }),
  ent("tostadas", "tostadas de atún", "crisp tortillas topped with tuna", "f", { art: "", attrs: {"nat": "crisp tortillas topped with tuna"} }),
];

export const DESSERTS: EntityDef[] = [
  ent("flan", "flan", "caramel custard", "m", { attrs: {"nat": "caramel custard"} }),
  ent("tres_leches", "pastel de tres leches", "three-milk cake", "m", { attrs: {"nat": "three-milk cake"} }),
];

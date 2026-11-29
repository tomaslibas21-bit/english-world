import type { Ctx, Handler, IntentDef, NluTest, StepDef, Suggestion } from "@/content/types";
import { normalizedVariants } from "@/convo/normalize";
import { resolveTarget } from "@/convo/target";
import { eveningHints } from "./words";

export const TOPICS = ["job", "hobby", "travel", "music"] as const;
export type Topic = typeof TOPICS[number];
export const MISHAPS = ["salsa", "mananitas", "abuela_call"] as const;
export const LIGHTNING = ["lightning_time", "lightning_place", "lightning_romance"] as const;
export const SPICY = ["spicy_red_flag", "spicy_dance", "spicy_profile", "spicy_say_it"] as const;

export const inEvening = (c: Ctx) => !c.s.wrapUp && !c.s.declined;
export const SPARK_FOR_INVITATION = 5;
export function earnSpark(c: Ctx, moment: string) {
  if (!inEvening(c) || c.s.ending || c.s.sparkMoments.includes(moment)) return;
  c.s.sparkMoments.push(moment);
  c.s.spark++;
}

export function draw<T>(c: Ctx, pool: readonly T[], count: number): T[] {
  const left = [...pool];
  return Array.from({ length: count }, () => left.splice(Math.floor(c.rng() * left.length), 1)[0]);
}

const BACK = /\b(y tu|y a ti|y usted|y a usted|tu que|que tal tu)\b/;
const folded = (heard: string) => heard.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const asksBack = (c: Ctx) => BACK.test(folded(c.heard));
const lightningOn = (id: typeof LIGHTNING[number]) => (c: Ctx) => inEvening(c) && c.s.lightning.includes(id);
const BOTH = ["Las dos", "Los dos", "Ambas", "Ambos", "Las dos cosas"];
const PASS = ["Prefiero no contestar", "Prefiero no responder", "Mejor otra pregunta"];

export const eveningIntents: Record<string, IntentDef> = {};
export const eveningHandlers: Record<string, Handler> = {};
export const eveningTests: NluTest[] = [];
export const eveningAuto: Record<string, string> = {};
export const hint = (id: string): Suggestion => ({ hint: id, lt: eveningHints[id].lt });

type Reply = {
  id: string;
  item?: string;
  line?: string;
  phrases: string[];
  spark?: boolean;
};

export const reply = (id: string, item: string | undefined, line: string | undefined, phrases: string[], spark = false): Reply =>
  ({ id, item, line, phrases, spark });

interface Exchange {
  id: string;
  prompt: string | ((c: Ctx) => void);
  hint: string;
  replies: Reply[];
  when?: (c: Ctx) => boolean;
  after?: (c: Ctx, answer: string) => void;
  listenBack?: string;
  yes?: string;
  no?: string;
  silence?: string;
  auto?: string;
  extraHints?: string[];
}

export function exchange({ id, prompt, hint: group, replies, when = inEvening, after, listenBack, yes, no, silence, auto, extraHints = [] }: Exchange): StepDef {
  const answer = (c: Ctx, r: Reply) => {
    if (c.step !== id || c.s.eveningReplies[id] !== undefined) return;
    c.s.eveningReplies[id] = r.id;
    if (r.spark || (listenBack && asksBack(c))) earnSpark(c, listenBack ?? id);
    if (r.line) c.say(r.line, { C: c.s.country });
    after?.(c, r.id);
  };
  const expects = replies.map((r) => {
    const intent = `${id}_${r.id}_ctx`;
    const item = eveningHints[group].items.find((i) => i.id === r.item);
    const variants = item ? [item.s, item.s.spain, item.s.neutral].flatMap((s) => s ? (["m", "f"] as const).flatMap((g) =>
      (["m", "f"] as const).map((speaker) => resolveTarget(s.en, { player: g, speaker, formal: false }).replaceAll(" | ", " "))) : []) : [];
    const examples = [...new Set([...variants, ...r.phrases])];
    const patterns = new Set(examples.flatMap((say) => normalizedVariants(say, true).map((v) => v.join(" "))));
    const back = listenBack && r.id !== "back" ? " [@ab]" : "";
    const tag = item ? ` #h:${item.id}` : "";
    eveningIntents[intent] = { patterns: [...patterns].map((p) => p + back + tag) };
    eveningHandlers[intent] = (c) => answer(c, r);
    const not = replies.filter((other) => other !== r).map((other) => `${id}_${other.id}_ctx`);
    eveningTests.push(...examples.map((say) => ({ say, intent, step: id, not })));
    eveningAuto[id] ??= auto ?? examples[0];
    return intent;
  });
  const yesReply = replies.find((r) => r.id === yes);
  const noReply = replies.find((r) => r.id === no);
  const silenceReply = replies.find((r) => r.id === silence);
  return {
    id, when, expects,
    done: (c) => c.s.eveningReplies[id] !== undefined,
    ask: (c) => typeof prompt === "string" ? c.say(prompt, { C: c.s.country }) : prompt(c),
    suggest: [hint(group), ...extraHints.map(hint)],
    yes: yesReply && ((c) => answer(c, yesReply)),
    no: noReply && ((c) => answer(c, noReply)),
    onSilence: silenceReply && ((c) => answer(c, silenceReply)),
  };
}

/** The one Grandma reply can be used in any of the parent exchanges that offer it. */
export const abuelaReply = "pc_abuela_joke_ctx";
export function abuelaBeat(c: Ctx, line: string) {
  const beats: string[] = c.s.abuelaBeats;
  if (beats.includes(line)) return;
  beats.push(line);
  c.say(line);
}

export function canTeaseAbuela(c: Ctx) {
  if (!inEvening(c) || c.s.abuelaTeased) return false;
  const cue: Record<string, string> = {
    drinks_toast: "pc_abuela_drinks_beat", share_starter: "pc_abuela_cook_beat",
    topic_hobby: "pc_abuela_cook_beat", lightning_romance: "pc_abuela_quick_beat", check_coin: "pc_abuela_check_beat",
  };
  return c.s.abuelaBeats.includes(cue[c.step ?? ""]);
}
eveningIntents[abuelaReply] = {
  patterns: [
    "(le voy a caer bien | seguro le caigo bien) [@ab] #h:rl_abuela_win",
    "(yo no le cuento | no le voy a decir | no le digo nada | tu abuela ya sabe) [@ab] #h:rl_abuela_hide",
  ],
};
eveningHandlers[abuelaReply] = (c) => {
  if (!canTeaseAbuela(c)) return;
  c.s.abuelaTeased = true;
  if (asksBack(c)) {
    if (c.step === "drinks_toast") earnSpark(c, "drinks");
    if (c.step === "lightning_romance") earnSpark(c, c.step);
    if (c.step === "topic_hobby") earnSpark(c, "topic_hobby");
  }
  c.say("pc_abuela_joke_reply");
  if (c.step !== "drinks_toast") c.hold();
};
eveningTests.push(...["Le voy a caer bien", "Seguro le caigo bien", "Yo no le cuento", "No le voy a decir", "No le digo nada", "Tu abuela ya sabe"]
  .map((say) => ({ say, intent: abuelaReply, step: "share_starter" })));
export function withAbuelaReply(step: StepDef, when: (c: Ctx) => boolean): StepDef {
  const suggest = step.suggest;
  return {
    ...step, expects: [...step.expects ?? [], abuelaReply],
    suggest: (c) => {
      const groups = typeof suggest === "function" ? suggest(c) : suggest ?? [];
      return when(c) && canTeaseAbuela(c) ? [...groups, hint("pc_abuela_play")] : groups;
    },
  };
}

export const firstImpression = [
  exchange({ id: "first_impression", prompt: "pc_first_photo", hint: "first_reply", replies: [
    reply("tu", "fi_hola", "pc_first_hola", ["Con un hola basta", "Solo di hola", "Háblame de tú", "De tú, por favor"]),
    reply("photos", "fi_photos", "pc_first_smile", ["Solo en mi foto", "En las fotos nada más"]),
    reply("tease", "fi_tease", "pc_first_tease", ["Tú también pareces muy serio", "Tú también pareces muy seria", "Tú también pareces serio", "Tú también pareces seria"]),
  ] }),
  exchange({ id: "first_abuela", prompt: (c) => abuelaBeat(c, "pc_first_abuela"), hint: "abuela_reply", replies: [
    reply("how", "fi_how", "pc_abuela_knows", ["¿Cómo lo supo?", "¿Cómo lo ha sabido?", "¿Cómo se enteró?"]),
    reply("name", "fi_name", "pc_abuela_name", ["¿Ya le dijiste mi nombre?", "¿Ya le has dicho mi nombre?", "¿Sabe mi nombre?"]),
    reply("like", "fi_like", "pc_abuela_like", ["Ya me cae bien", "Tu abuela me cae bien"]),
  ] }),
];

export const food = [
  exchange({ id: "food_order", prompt: (c) => { c.s.foodShown = true; c.say("pc_food_ask"); }, hint: "food", replies: [
    reply("shrimp_tacos", "fd_tacos", "pc_food_tacos", ["Los tacos de camarón por favor", "Tacos de gambas", "Tacos de camarón", "Los tacos", "Quiero los tacos de camarón"]),
    reply("fish", "fd_fish", "pc_food_taste", ["Pescado a la talla", "Me da el pescado a la talla"]),
    reply("octopus", "fd_pulpo", "pc_food_taste", ["Pulpo a la parrilla", "El pulpo"]),
    reply("aguachile", undefined, "pc_food_aguachile", ["Aguachile de camarón", "Aguachile de gambas", "El aguachile", "Quiero un aguachile", "Me da el aguachile de camarón", "Me pone el aguachile de gambas"]),
    reply("ceviche", undefined, "pc_food_try", ["Me da el ceviche de pescado", "Ceviche de pescado", "El ceviche", "Para mí el ceviche"]),
    reply("garlic_shrimp", undefined, "pc_food_try", ["Los camarones al ajillo", "Gambas al ajillo", "Camarones al ajillo", "Quiero las gambas al ajillo"]),
  ], after: (c, answer) => {
    c.s.dish = answer;
    c.say("pc_food_fish");
    if (!c.s.topics.includes("hobby")) abuelaBeat(c, "pc_abuela_cook_beat");
  } }),
  withAbuelaReply(exchange({ id: "share_starter", prompt: "pc_food_share", hint: "share_starter", yes: "share", no: "skip", replies: [
    reply("share", "fd_share", "pc_food_yes", ["Sí, para compartir", "Claro", "Compartimos las tostadas", "Sí, las tostadas"]),
    reply("skip", "fd_skip", "pc_food_no", ["Solo el plato principal", "Sin entrada", "Sin entrante", "No quiero entrada"]),
  ], after: (c, answer) => { if (answer === "share") c.s.starter = "tostadas"; } }), (c) => !c.s.topics.includes("hobby")),
];

const topicReplies: Record<Topic, Reply[]> = {
  job: [
    reply("hide", "bt_hide", "pc_topic_job_hide", ["Me escondo de la cámara", "No salgo en la foto"]),
    reply("more", "bt_more", "pc_topic_job_more", ["Quiero otra foto", "Pido una foto más"]),
    reply("back", "bt_your_photo", "pc_topic_job_back", ["¿La tomas tú?", "¿La haces tú?", "¿Tú haces la foto?", "¿Y tú?"], true),
  ],
  hobby: [
    reply("help", "bt_help", "pc_topic_hobby_help", ["Te ayudo a cocinar", "Puedo ayudarte"]),
    reply("dishes", "bt_dishes", "pc_topic_hobby_dishes", ["Yo friego los platos", "Lavo los platos", "Friego los platos"]),
    reply("back", "bt_what_cook", "pc_topic_hobby_back", ["¿Qué me vas a cocinar?", "¿Qué vas a preparar?", "¿Y tú?"], true),
  ],
  travel: [
    reply("food", "bt_food", "pc_topic_travel_food", ["Viajo por la comida", "Para comer", "Viajo para comer"]),
    reply("lost", "bt_get_lost", "pc_topic_travel_lost", ["Viajo para perderme", "Me gusta perderme"]),
    reply("back", "bt_and_you", "pc_topic_travel_back", ["¿Y tú?", "¿Y a ti?", "¿Tú por qué viajas?"], true),
  ],
  music: [
    reply("jazz", "bt_jazz", "pc_topic_music_jazz", ["Jazz", "Pon algo de jazz", "Prefiero jazz"]),
    reply("cumbia", "bt_cumbia", "pc_topic_music_cumbia", ["Cumbia", "Pon una cumbia", "Prefiero cumbia"]),
  ],
};
export const topicFollowups = Object.fromEntries(TOPICS.map((topic) => {
  const id = `topic_${topic}`;
  const st = exchange({ id, prompt: (c) => {
    c.say(`pc_${id}`, { C: c.s.country });
    if (topic === "hobby") abuelaBeat(c, "pc_abuela_cook_beat");
  }, hint: `pc_${id}_reply`, replies: topicReplies[topic], listenBack: id, when: (c) => inEvening(c) && c.s.topics.includes(topic) });
  return [topic, topic === "hobby" ? withAbuelaReply(st, () => true) : st];
})) as Record<Topic, StepDef>;

export const lightning = [
  exchange({ id: "lightning_time", when: lightningOn("lightning_time"), prompt: "pc_light_time", hint: "pc_light_time_reply", listenBack: "lightning_time", replies: [
    reply("walk", "bl_walk", "pc_light_walk", ["Paseo", "Caminar de noche", "Prefiero el paseo"]),
    reply("breakfast", "bl_breakfast", "pc_light_breakfast", ["Desayuno", "Un café por la mañana"]),
    reply("both", undefined, "pc_light_time_both", BOTH),
    reply("back", undefined, "pc_light_walk", ["¿Y tú?", "¿Y a ti?"], true),
  ] }),
  exchange({ id: "lightning_place", when: lightningOn("lightning_place"), prompt: "pc_light_place", hint: "pc_light_place_reply", listenBack: "lightning_place", replies: [
    reply("cenote", "bl_cenote", "pc_light_cenote", ["Cenote", "Ir a un cenote", "Al cenote"]),
    reply("movie", "bl_movie", "pc_light_movie", ["Cine", "Al cine", "Una peli"]),
    reply("both", undefined, "pc_light_place_both", BOTH),
    reply("back", undefined, "pc_light_cenote", ["¿Y tú?", "¿Y a ti?"], true),
  ], after: (c) => { if (c.s.mishap !== "abuela_call") abuelaBeat(c, "pc_abuela_quick_beat"); } }),
  withAbuelaReply(exchange({ id: "lightning_romance", when: lightningOn("lightning_romance"), prompt: "pc_light_romance", hint: "pc_light_romance_reply", listenBack: "lightning_romance", replies: [
    reply("serenade", "bl_serenade", "pc_light_serenade", ["Serenata", "Prefiero una serenata"]),
    reply("letter", "bl_letter", "pc_light_letter", ["Carta de amor", "Una carta"]),
    reply("both", undefined, "pc_light_romance_both", BOTH),
    reply("back", undefined, "pc_light_letter", ["¿Y tú?", "¿Y a ti?"], true),
  ] }), (c) => c.s.mishap !== "abuela_call"),
];

const onMishap = (mishap: typeof MISHAPS[number]) => (c: Ctx) => inEvening(c) && c.s.mishap === mishap;
const salsa = onMishap("salsa");
const birthday = onMishap("mananitas");
const phone = onMishap("abuela_call");
export const mishaps = [
  exchange({ id: "mishap_salsa", prompt: "pc_salsa_open", hint: "salsa_help", when: salsa, replies: [
    reply("kind", "sf_ok", "pc_salsa_kind", ["¿Todo bien?", "¿Te encuentras bien?"], true),
    reply("more", "sf_more", "pc_salsa_more", ["¿Más salsa?", "¿Quieres más salsa?"]),
    reply("water", "sf_water", "pc_salsa_water", ["Aquí tienes agua", "Toma agua", "Te paso el agua"], true),
  ] }),
  exchange({ id: "mishap_salsa_cover", prompt: "pc_salsa_cover", hint: "salsa_cover", when: salsa, yes: "flirt", no: "doubt", replies: [
    reply("flirt", "sf_flirt", "pc_salsa_flirt", ["¿Va tan bien?", "¿Te gusta tanto la cita?"]),
    reply("doubt", "sf_doubt", "pc_salsa_doubt", ["No te creo", "Eso no me lo creo"]),
  ] }),
  exchange({ id: "mishap_mananitas", prompt: "pc_birthday_cake", hint: "pc_birthday_reply", when: birthday, replies: [
    reply("kind", "by_kind", "pc_birthday_kind", ["No pasa nada", "Gracias de todos modos", "No se preocupen"], true),
    reply("two", "by_two", "pc_birthday_two", ["Pide un deseo", "Tienes dos deseos"]),
    reply("table", "by_table", undefined, ["Creo que es de otra mesa", "Se equivocaron de mesa"], true),
  ], after: (c, answer) => { if (answer === "table") abuelaBeat(c, "pc_birthday_table"); } }),
  exchange({ id: "mishap_mananitas_wish", prompt: "pc_birthday_wish", hint: "pc_birthday_wish_reply", when: birthday, yes: "tell", no: "later", replies: [
    reply("tell", "by_yes", "pc_birthday_tell", ["¿Qué ibas a pedir?", "Cuéntame el deseo"]),
    reply("later", "by_later", "pc_birthday_later", ["Mejor luego", "Luego me cuentas"]),
  ] }),
  exchange({ id: "mishap_abuela_call", prompt: (c) => {
    if (!c.s.grandmaRang) {
      c.s.grandmaRang = true;
      c.event("phone-buzz", { afterMs: 800 });
    }
    if (c.s.abuelaBeats.includes("pc_abuela_ring")) c.say("pc_abuela_ring");
    else abuelaBeat(c, "pc_abuela_ring");
  }, hint: "pc_abuela_ring_reply", when: phone, no: "wait", replies: [
    reply("hello", "ba_hello", "pc_abuela_offer", ["Puedo saludar", "Quiero saludarla", "¿Puedo decirle hola?"]),
    reply("name", "ba_name", "pc_abuela_order", ["¿Ya sabe mi nombre?", "¿Ya le has dicho cómo me llamo?"]),
    reply("wait", "ba_wait", "pc_abuela_wait", ["Contéstale tú", "Te espero", "Tómate tu tiempo"], true),
  ] }),
  exchange({ id: "mishap_abuela_speaker", prompt: "pc_abuela_speaker", hint: "pc_abuela_speaker_reply",
    when: (c) => phone(c) && c.s.eveningReplies.mishap_abuela_call === "hello", no: "pass", listenBack: "mishap_abuela_call", replies: [
      reply("polite", "ba_polite", "pc_abuela_approve", ["¿Cómo está usted?", "Buenas noches señora", "Mucho gusto, señora"], true),
      reply("pass", "ba_pass", "pc_abuela_shy", ["Dale saludos", "Salúdala de mi parte"], true),
    ] }),
  exchange({ id: "mishap_abuela_resume", prompt: "pc_abuela_resume", hint: "pc_abuela_resume_reply",
    when: (c) => phone(c) && c.s.eveningReplies.mishap_abuela_call !== "hello", yes: "finish", no: "later", replies: [
      reply("finish", "ba_finish", "pc_abuela_finish", ["Sigue", "¿Qué me ibas a decir?"]),
      reply("later", "ba_later", "pc_abuela_later", ["Luego me cuentas", "Déjalo para después"]),
    ] }),
];

export const awkwardPause = exchange({ id: "awkward_pause", prompt: (c) => {
  if (!c.s.pauseShown) {
    c.s.pauseShown = true;
    c.event("dialogue-pause", { ms: 950 });
  }
  c.say("pc_pause_open");
}, hint: "pause_rescue", no: "pass", silence: "pass", replies: [
  reply("music", "pa_ask", "pc_pause_music", ["¿Qué música bailas?", "¿Qué te gusta bailar?"], true),
  reply("compliment", "pa_look", "pc_pause_compliment", ["Me gusta tu mirada", "Me encanta cómo me miras"], true),
  reply("secret", "pa_secret", "pc_pause_secret", ["Me cambié tres veces", "Me he cambiado tres veces", "Me probé tres cosas", "Me cambié de ropa tres veces", "Me he cambiado de ropa tres veces"], true),
  reply("pass", undefined, "pc_pause_self", ["No sé qué decir", "Cuéntame tú", "No se me ocurre nada"]),
] });

function spicyQuestion(id: typeof SPICY[number], ask: string, own: string, group: string, replies: Reply[]): StepDef {
  return exchange({ id, prompt: (c) => { c.say(ask); c.say(own); }, hint: group, replies, no: "pass",
    when: (c) => inEvening(c) && c.s.spicy.includes(id) });
}
export const spicy = {
  spicy_red_flag: spicyQuestion("spicy_red_flag", "pc_red_ask", "pc_red_own", "red_reply", [
    reply("hard", "rf_hard", "pc_red_hard", ["Finjo que no me interesa", "Me hago de rogar"], true),
    reply("talk", "rf_talk", "pc_red_talk", ["Hablo mucho", "No paro de hablar", "Hablo de más"], true),
    reply("pass", "rf_pass", "pc_red_pass", PASS),
  ]),
  spicy_dance: spicyQuestion("spicy_dance", "pc_sp_dance_ask", "pc_sp_dance_own", "pc_sp_dance_reply", [
    reply("cumbia", "bn_cumbia", "pc_sp_dance_cumbia", ["Sí claro", "Claro que bailo", "Bailo cumbia"], true),
    reply("teach", "bn_teach", "pc_sp_dance_teach", ["Si me enseñas", "¿Me puedes enseñar?"], true),
    reply("watch", "bn_watch", "pc_sp_dance_watch", ["Prefiero mirar", "No quiero bailar", "No bailo"], true),
    reply("pass", undefined, undefined, PASS),
  ]),
  spicy_profile: spicyQuestion("spicy_profile", "pc_sp_profile_ask", "pc_sp_profile_own", "pc_sp_profile_reply", [
    reply("number", "bi_twice", "pc_sp_profile_number", ["Dos veces", "Una vez", "Tres veces", "No lo vi", "Ni una vez", "Nunca lo miré",
      "Cuatro veces", "Cinco veces", "Seis veces", "Siete veces", "Ocho veces", "Nueve veces", "Diez veces"], true),
    reply("often", "bi_often", "pc_sp_profile_often", ["Más de tres", "Muchas veces", "Perdí la cuenta"], true),
    reply("pass", "bi_secret", "pc_sp_profile_secret", ["Es un secreto", "Prefiero no decir", ...PASS]),
  ]),
  spicy_say_it: spicyQuestion("spicy_say_it", "pc_sp_say_ask", "pc_sp_say_own", "pc_sp_say_reply", [
    reply("like", "bs_like", "pc_sp_say_like", ["Me gustas", "Me caes muy bien"], true),
    reply("nerves", "bs_nerves", "pc_sp_say_nerves", ["Estaba nervioso", "Estaba nerviosa", "Me puse nervioso", "Me puse nerviosa"], true),
    reply("pass", "bs_pass", "pc_sp_say_pass", ["Prefiero no decirlo", ...PASS]),
  ]),
};

export function admit(c: Ctx) {
  if (c.s.dateAdmitted) return;
  c.s.dateAdmitted = true;
  c.say("pc_intent_admit");
}
export const lookingFor = exchange({
  id: "looking_for", prompt: "pc_intent_ask", hint: "pc_intent_reply", listenBack: "looking_for", replies: [
    reply("serious", "il_serious", "pc_intent_serious", ["Quiero una relación", "Algo serio", "Quiero algo serio", "Busco pareja"]),
    reply("see", "il_see", "pc_intent_see", ["Quiero ver qué pasa", "A ver qué pasa", "Lo que surja", "Ver qué pasa"]),
    reply("casual", "il_fun", "pc_intent_casual", ["Nada serio", "Solo algo divertido", "Quiero algo casual", "No busco nada serio", "No quiero nada serio", "No busco una relación"]),
    reply("unsure", "il_unsure", "pc_intent_unsure", ["No estoy seguro", "No estoy segura", "No lo sé todavía", "Aún no sé", "No sé"]),
    reply("back", undefined, undefined, ["¿Y tú?", "¿Y a ti?", "¿Tú qué buscas?"], true),
  ], after: (c, answer) => {
    if (answer === "back") { admit(c); delete c.s.eveningReplies.looking_for; c.hold(); return; }
    c.s.lookingFor = answer;
  },
});

export const dessert = exchange({ id: "dessert", prompt: (c) => {
  c.s.dessertOffer ??= c.pick(["flan", "tres_leches"]);
  c.say("pc_dessert_offer", {}, c.s.dessertOffer === "flan" ? 0 : 1);
}, hint: "pc_dessert_reply", yes: "share", no: "full", replies: [
  reply("share", "jd_spoons", "pc_dessert_spoons", ["Dos cucharas por favor", "Compartimos", "Para compartir", "Compartimos el postre"], true),
  reply("own", "jd_own", "pc_dessert_own", ["Quiero mi propio postre", "Uno para mí", "Para mí solo", "Para mí sola", "No quiero compartir el postre", "Prefiero no compartir"]),
  reply("full", "jd_full", "pc_dessert_full", ["Estoy lleno", "Estoy llena", "Ya no puedo más", "Sin postre gracias", "No quiero postre"]),
], after: (c, answer) => {
  if (answer !== "full") c.s.dessert = { item: c.s.dessertOffer, shared: answer === "share" };
} });

export const checkRound = (c: Ctx) => c.step === "check_offer" || c.step === "check_counter" || c.step === "check_coin" || c.step === "check_under";

export function settleCheck(c: Ctx, payer: "learner" | "partner" | "split", direct = true) {
  if (c.s.checkDone) return;
  c.s.checkDone = payer;
  if (!direct) return;
  if (payer === "partner") c.say("pc_check_partner_pays");
  else if (payer === "split") {
    if (c.s.coinUnder) {
      c.s.coinUnder = false;
      c.s.coinRecovered = true;
    }
    c.say("pc_check_split");
    c.say("deal");
  }
  else {
    c.say("pc_check_learner_pays");
    c.say("if_you_insist");
  }
}

export function insist(c: Ctx) {
  if (c.s.checkDone) return;
  if (c.step === "check_offer") {
    if (c.s.checkInsisted) return;
    c.s.checkInsisted = true;
    c.say("pc_check_insist");
  } else if (c.step === "check_counter") settleCheck(c, "learner");
}

const coinWords = ["¿Lanzamos una moneda?", "A cara o cruz", "¿Lo echamos a cara o cruz?", "Tiremos una moneda", "¿Jugamos un volado?"];
const game = (c: Ctx) => {
  c.s.checkGame = true;
  // Leave room for the payoff if the mistaken cake already brought Grandma into the conversation.
  if (c.s.abuelaBeats.length < 5) abuelaBeat(c, "pc_abuela_check_beat");
  c.say("pc_check_coin");
};
const checkReply = (c: Ctx, answer: string) => {
  if (answer === "game") game(c);
  else if (answer === "pay") insist(c);
  else settleCheck(c, answer === "split" ? "split" : "partner");
};
const checkBasics = ["accept_offer", "split", "pay_all", "sure_ctx", "as_you_like_ctx"];
const openingCheck = exchange({
  id: "check_offer", prompt: (c) => {
    c.s.partnerOffered = true;
    c.say("partner_offers");
  }, hint: "pc_check_open_reply", replies: [
    reply("pay", "kc_insist", undefined, ["Yo insisto", "Insisto en pagar"]),
    reply("split", "kc_split", undefined, ["¿Dividimos la cuenta?"]),
    reply("accept", "kc_accept", undefined, ["Gracias, qué amable", "Qué amable, gracias"]),
    reply("game", "kc_game", undefined, coinWords),
  ], when: (c) => !!c.s.checkShown && !c.s.checkPlan && !c.s.checkInsisted && !c.s.checkGame,
  after: checkReply, auto: "Gracias, qué amable", yes: "accept", no: "split",
});
const counterCheck = exchange({
  id: "check_counter", prompt: "so_check", hint: "pc_check_counter_reply", replies: [
    reply("pay", "kc_pay", undefined, ["Pago yo", "Sigo insistiendo", "Déjame pagarlo"]),
    reply("split", "kc_half", undefined, ["Mejor a medias", "Mejor la dividimos"]),
    reply("accept", "kc_let", undefined, ["Vale, invitas tú", "Está bien, tú pagas", "De acuerdo, invitas tú"]),
    reply("game", "kc_volado_again", undefined, coinWords),
  ], when: (c) => !!c.s.checkInsisted && !c.s.checkGame,
  after: checkReply, yes: "accept", no: "split",
});
const coinCheck = withAbuelaReply(exchange({
  id: "check_coin", prompt: "pc_check_sides", hint: "pc_check_coin_reply", replies: [
    reply("eagle", "kc_eagle", undefined, ["Águila", "El águila", "Cara"]),
    reply("sun", "kc_sun", undefined, ["Sol", "El sol", "Cruz"]),
  ], when: (c) => !!c.s.checkGame && !c.s.coinUnder, after: (c, side) => {
    earnSpark(c, "check_coin");
    c.s.coinLearner = side;
    c.s.coinPartner = side === "eagle" ? "sun" : "eagle";
    if (!c.s.coinRecovered && (c.s.coinFalls ?? c.chance(0.24))) {
      c.s.coinUnder = true;
      return;
    }
    c.s.coinResult = c.s.coinLanding ?? c.pick(["eagle", "sun"]);
    const won = side === c.s.coinResult;
    c.say(c.s.coinResult === "eagle" ? "pc_check_eagle" : "pc_check_sun");
    c.say(won ? "pc_check_coin_win" : "pc_check_coin_lose");
    settleCheck(c, won ? "partner" : "learner", false);
  },
}), (c) => !c.s.coinRecovered);
const underCheck = exchange({
  id: "check_under", prompt: "pc_check_under", hint: "pc_check_under_reply", replies: [
    reply("again", "kc_again", "pc_check_again", ["Otra vez", "Tírala otra vez", "Repetimos"]),
    reply("split", "kc_under_split", undefined, ["Dividimos", "Mejor dividimos", "Mejor a medias"]),
  ], when: (c) => !!c.s.coinUnder, yes: "again", no: "split", after: (c, answer) => {
    c.s.coinUnder = false;
    c.s.coinRecovered = true;
    if (answer === "split") settleCheck(c, "split");
    else delete c.s.eveningReplies.check_coin;
  },
});
export const checkSteps = [openingCheck, counterCheck, coinCheck, underCheck].map((st) => ({
  ...st,
  when: (c: Ctx) => c.s.askCheck && !c.s.declined && !c.s.checkDone && !!st.when?.(c),
  done: (c: Ctx) => !!c.s.checkDone || st.done(c),
  expects: st === openingCheck || st === counterCheck ? [...st.expects!, ...checkBasics] : st.expects,
}));

export function outside(offerJacket: Handler, walkHome: Handler): StepDef {
  return exchange({
    id: "outside", prompt: "pc_out_breeze", hint: "pc_out_reply", no: "fine", replies: [
      reply("sweater", "ol_sweater", undefined, ["Ponte mi jersey", "Ponte mi suéter", "Te presto mi suéter"]),
      reply("jacket", "ol_jacket", undefined, ["¿Quieres mi chaqueta?", "Te presto mi chamarra"]),
      reply("walk", "ol_walk_home", undefined, ["¿Te acompaño?", "Te acompaño a casa", "¿Te llevo a casa?"]),
      reply("fine", "ol_fine", "pc_out_fine", ["Estoy bien gracias", "Así estoy bien"]),
      reply("leave", undefined, "pc_out_fine", ["Me voy a casa", "Ya me tengo que ir"]),
    ], after: (c, answer) => {
      if (answer === "sweater" || answer === "jacket") offerJacket(c, {}, { intent: "offer_jacket", slots: {}, tags: [] });
      if (answer === "walk") walkHome(c, {}, { intent: "walk_home", slots: {}, tags: [] });
      if (answer === "leave") { c.say("good_night"); c.end(); }
    }, auto: "Estoy bien, gracias.",
  });
}

export const endingMoment = (c: Ctx) => c.step === "again" || c.step === "ending_wait" || c.step === "ending_coffee";
function endingFor(c: Ctx) {
  if (!c.s.lookingFor) return undefined;
  return c.s.ending ?? (c.s.lookingFor === "casual" ? "different" : c.s.spark >= SPARK_FOR_INVITATION ? "lots" : "some");
}

function startEnding(c: Ctx, ending: "lots" | "some" | "different") {
  c.s.ending = ending;
  c.s.sparkAtEnding = c.s.spark;
}

export const invitingAgain = (c: Ctx) =>
  /\b(te puedo volver a ver|nos (vemos|volvemos a ver)|volver a verte|veamos de nuevo)\b/.test(folded(c.heard));
const NO_DATE = ["Prefiero que no nos volvamos a ver", "Mejor lo dejamos aquí", "Prefiero dejarlo aquí"];
export function endings(acceptCumbia: (c: Ctx) => void, acceptCoffee: (c: Ctx) => void, acceptInvite: (c: Ctx) => void, decline: (c: Ctx) => void) {
  const end = (c: Ctx) => { c.say("good_night"); c.end(); };
  const high = exchange({
    id: "again", prompt: (c) => {
      c.s.partnerAsked = true;
      startEnding(c, "lots");
      c.say("can_i_see_you");
      c.say("pc_end_plan");
    }, hint: "pc_end_cumbia_reply", extraHints: ["pc_end_decline_reply"], yes: "dance", no: "decline", replies: [
      reply("dance", "me_dance", "pc_end_cumbia_yes", ["Sí, quiero bailar", "Vamos a bailar", "Me encantaría bailar"]),
      reply("time", "me_when", "pc_end_cumbia_yes", ["¿A qué hora es la cumbia?", "¿A qué hora vamos a bailar?"]),
      reply("decline", "me_cumbia_no", undefined, ["Gracias, pero prefiero que no", "No quiero ir a bailar contigo"]),
    ], when: (c) => endingFor(c) === "lots", after: (c, answer) => {
      if (answer === "decline") decline(c);
      else {
        acceptCumbia(c);
        if (answer === "time" && !c.s.timeSaid) { c.s.timeSaid = true; c.say("time_by_text"); }
      }
    },
  });
  const wait = exchange({
    id: "ending_wait", prompt: (c) => { startEnding(c, "some"); c.s.niceSaid = true; c.say("nice_time"); c.say("pc_end_wait"); },
    hint: "pc_end_wait_reply", extraHints: ["pc_end_decline_reply"], no: "decline", replies: [
      reply("invite", "me_ask", "pc_end_asked", ["¿Nos vemos otra vez?", "¿Nos volvemos a ver?", "¿Quieres que nos veamos de nuevo?"]),
      reply("thanks", "me_thanks", undefined, ["Gracias por la velada", "Muchas gracias por esta noche"]),
      reply("decline", "me_wait_no", undefined, ["Mejor aquí lo dejamos", "Gracias, pero prefiero que no"]),
    ], when: (c) => endingFor(c) === "some", after: (c, answer) => {
      if (answer === "invite") acceptInvite(c);
      else if (answer === "decline") decline(c);
      else if (invitingAgain(c)) delete c.s.eveningReplies.ending_wait;
      else { c.say("pc_end_thanks"); end(c); }
    },
  });
  const coffee = exchange({
    id: "ending_coffee", prompt: (c) => { startEnding(c, "different"); c.say("pc_end_different"); c.say("pc_end_coffee"); },
    hint: "pc_end_coffee_reply", extraHints: ["pc_end_decline_reply"], no: "decline", replies: [
      reply("accept", "me_coffee", "pc_end_coffee_yes", ["Un café sí", "Sí a un café", "Me encantaría un café", "Me parece bien un café", "Sí, vamos a tomar un café"]),
      reply("think", "me_think", "pc_end_coffee_later", ["Déjame pensarlo", "¿Puedo pensarlo?", "Lo voy a pensar"]),
      reply("decline", "me_coffee_no", undefined, ["No gracias", "No quiero un café", "Prefiero que no"]),
    ], when: (c) => endingFor(c) === "different", after: (c, answer) => {
      if (answer === "accept") acceptCoffee(c);
      else if (answer === "decline") decline(c);
      else end(c);
    },
  });
  const no = "ending_decline_ctx";
  eveningIntents[no] = {
    patterns: NO_DATE.map((say, i) => normalizedVariants(say, true)[0].join(" ") + (i < 2 ? ` #h:${["me_no", "me_leave"][i]}` : "")),
  };
  eveningHandlers[no] = (c) => { if (endingMoment(c) || c.step === "day") decline(c); };
  for (const st of [high, wait, coffee]) {
    st.expects!.push(no);
    for (const say of NO_DATE) if (say !== "Prefiero dejarlo aquí" || st !== wait)
      eveningTests.push({ say, intent: no, step: st.id });
    const when = st.when!;
    st.when = (c) => !c.s.declined && !c.s.againOk && when(c);
  }
  return { high, wait, coffee };
}

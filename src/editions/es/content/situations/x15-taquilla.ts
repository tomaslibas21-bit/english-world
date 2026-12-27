import type { Ctx, SituationDef } from "@/content/types";
import { t } from "@/content/dsl";

const title = { en: "Dos para la función de las siete", lt: "Two for the Seven O’Clock Show" };
const topic = { en: "En la taquilla del cine", lt: "At the box office" };
const goal = "Buy two tickets for the seven o’clock show and choose seats together.";
const intro = "You and a friend are at the museum theater. Tonight’s short starts at seven.";
// The neutral text says „entradas“ (not „boletos“) and keeps „credencial“ and „función“; Spain's says „entradas“,
// „sesión“, „carné“, „vale“, „al fondo“ (b11, 27 Nov 2026: WORDS-accents.md). Prices stay in pesos: the town is in Mexico.
const CARNE = "carné: an ID card (student, library, membership).";
const label = {
  order: "Ask for two tickets",
  show: "Choose the seven o’clock show",
  seat: "Choose seats together",
  fare: "Choose a fare",
  id: "Answer about your student ID",
  snack: "Order popcorn or skip it",
  pay: "Pay for your tickets",
};

const lines = {
  hello: [t("¡Buenas tardes! | ¿Qué | le | doy?", "Good afternoon! | What | for-you | shall-I-get?", "Good afternoon! What can I get you?", {
    neutral: t("¡Buenas tardes! | ¿En qué | le | puedo | ayudar?", "Good afternoon! | With what | you | can-I | help?", "Good afternoon! How can I help you?"),
    spain: t("¡Buenas tardes! | ¿Qué | desea?", "Good afternoon! | What | would-you-like?", "Good afternoon! What would you like?") })],
  ask_show: [t("¿Para | cuál | función?", "For | which | show?", "Which show would you like?", {
    spain: t("¿Para | qué | sesión?", "For | which | showing?", "Which show would you like?") })],
  ask_seat: [t("¿En | medio | o | hasta | atrás?", "In | middle | or | all-the-way | in-back?", "In the middle or all the way in the back?", {
    neutral: t("¿En | el medio | o | atrás?", "In | the middle | or | in-back?", "In the middle or in the back?"),
    spain: t("¿En | el centro | o | al fondo?", "In | the center | or | at the back?", "In the middle or in the back?") })],
  ask_fare: [t("¿Los | dos | a | precio | normal?", "The | two | at | price | regular?", "Both at the regular price?", {
    neutral: t("¿Las | dos | a | precio | normal?", "The | two | at | price | regular?", "Both at the regular price?") })],
  ask_id: [t("Claro. | ¿Trae | su | credencial | de | estudiante?", "Of-course. | Do-you-have-with-you | your | ID | of | student?", "Sure. Do you have your student ID?", {
    spain: t("Claro. | ¿Tiene | el | carné | de | estudiante?", "Of-course. | Do-you-have | the | ID-card | of | student?", "Sure. Do you have your student ID?", { flags: { 3: CARNE } }) })],
  no_id: [t("Está bien. | Entonces | serían | dos | boletos | a | precio | normal.", "All right. | Then | that-would-be | two | tickets | at | price | regular.", "That's okay. Two regular tickets, then.", {
    neutral: t("Está bien. | Entonces | serían | dos | entradas | a | precio | normal.", "All right. | Then | that-would-be | two | tickets | at | price | regular.", "That's okay. Two regular tickets, then."),
    spain: t("Vale. | Entonces | serían | dos | entradas | a | precio | normal.", "Okay. | Then | that-would-be | two | tickets | at | price | regular.", "That's okay. Two regular tickets, then.") })],
  student_ok: [t("Con | su | credencial, | le | descontamos | quince | pesos.", "With | your | ID, | for-you | we-take-off | fifteen | pesos.", "With your student ID, you get fifteen pesos off.", {
    spain: t("Con | el | carné, | le | descontamos | quince | pesos.", "With | the | ID-card, | for-you | we-take-off | fifteen | pesos.", "With your student ID, you get fifteen pesos off.") })],
  // Spain keeps the Mexican „¿Le pongo…?“: an explicit twin, so it doesn't fall back to the neutral one
  ask_snack: [t("¿Le | pongo | unas | palomitas?", "For-you | shall-I-add | some | popcorn?", "Would you like some popcorn?", {
    neutral: t("¿Quiere | unas | palomitas?", "Do-you-want | some | popcorn?", "Would you like some popcorn?"),
    spain: t("¿Le | pongo | unas | palomitas?", "For-you | shall-I-add | some | popcorn?", "Would you like some popcorn?") })],
  total_regular: [t("Son | ciento veinte | pesos.", "They-are | one hundred twenty | pesos.", "That comes to one hundred twenty pesos.")],
  total_regular_snack: [t("Son | ciento cincuenta | pesos.", "They-are | one hundred fifty | pesos.", "That comes to one hundred fifty pesos.")],
  total_student: [t("Son | ciento cinco | pesos.", "They-are | one hundred five | pesos.", "That comes to one hundred five pesos.")],
  total_student_snack: [t("Son | ciento treinta y cinco | pesos.", "They-are | one hundred thirty-five | pesos.", "That comes to one hundred thirty-five pesos.")],
  tickets: [t("Aquí tiene | sus | boletos. | ¡Que disfrute | la | función!", "Here you go | your | tickets. | Enjoy | the | show!", "Here are your tickets. Enjoy the show!", { flags: { 0: "Aquí tiene is said when handing something over.", 3: "Que plus a subjunctive verb expresses a wish." },
    neutral: t("Aquí tiene | sus | entradas. | ¡Que disfrute | la | función!", "Here you go | your | tickets. | Enjoy | the | show!", "Here are your tickets. Enjoy the show!", { flags: { 0: "Aquí tiene is said when handing something over.", 3: "Que plus a subjunctive verb expresses a wish." } }),
    spain: t("Aquí tiene | sus | entradas. | ¡Que disfrute | de | la | película!", "Here you go | your | tickets. | Enjoy | — | the | movie!", "Here are your tickets. Enjoy the movie!", { flags: { 0: "Aquí tiene is said when handing something over.", 3: "Que plus a subjunctive verb expresses a wish." } }) })],
};

const hints = {
  order: { lt: label.order, items: [
    { id: "pair_show", s: t("¿Me | da | dos | boletos | para | la | función | de | las siete?", "To-me | would-you-give | two | tickets | for | the | show | at | seven?", "Could I get two tickets for the seven o'clock show?", {
      neutral: t("¿Me | da | dos | entradas | para | la | función | de | las siete?", "To-me | would-you-give | two | tickets | for | the | show | at | seven?", "Could I get two tickets for the seven o'clock show?"),
      spain: t("¿Me | da | dos | entradas | para | la | sesión | de | las siete?", "To-me | would-you-give | two | tickets | for | the | showing | at | seven?", "Could I get two tickets for the seven o'clock show?") }) },
    { id: "pair", s: t("Dos | boletos, | por favor.", "Two | tickets, | please.", "Two tickets, please.", {
      neutral: t("Dos | entradas, | por favor.", "Two | tickets, | please.", "Two tickets, please.") }) },
  ] },
  show: { lt: label.show, items: [
    { id: "seven", s: t("Para | la | de | las siete, | por favor.", "For | the-one | at | seven, | please.", "The seven o'clock show, please.") },
  ] },
  seat: { lt: label.seat, items: [
    { id: "middle", s: t("¿Nos | puede | dar | dos | asientos | juntos | en | medio?", "Us | could-you | give | two | seats | together | in | middle?", "Could you give us two seats together in the middle?", {
      spain: t("¿Nos | puede | dar | dos | asientos | juntos | en el | centro?", "Us | could-you | give | two | seats | together | in the | center?", "Could you give us two seats together in the middle?") }) },
    { id: "back", s: t("Dos | asientos | juntos | atrás, | por favor.", "Two | seats | together | in-back, | please.", "Two seats together in the back, please.", {
      spain: t("Dos | asientos | juntos | al fondo, | por favor.", "Two | seats | together | at the back, | please.", "Two seats together in the back, please.") }) },
  ] },
  fare: { lt: label.fare, items: [
    { id: "regular", s: t("Sí, | los | dos | a | precio | normal.", "Yes, | the | two | at | price | regular.", "Yes, both at the regular price.", {
      neutral: t("Sí, | las | dos | a | precio | normal.", "Yes, | the | two | at | price | regular.", "Yes, both at the regular price.") }) },
    { id: "student", s: t("¿Tiene | descuento | para | estudiantes?", "Do-you-have | discount | for | students?", "Do you have a student discount?") },
  ] },
  id: { lt: label.id, items: [
    { id: "proof", s: t("Aquí tiene | mi | credencial.", "Here you go | my | ID.", "Here's my student ID.", { flags: { 0: "Aquí tiene is said when handing something over." },
      spain: t("Aquí tiene | mi | carné.", "Here you go | my | ID-card.", "Here's my student ID.", { flags: { 2: CARNE, 0: "Aquí tiene is said when handing something over." } }) }) },
    { id: "forgot", s: t("La | dejé | en | casa.", "It | I-left | at | home.", "I left it at home.", {
      spain: t("Me lo he dejado | en | casa.", "I have left it | at | home.", "I left it at home.") }) },
  ] },
  snack: { lt: label.snack, items: [
    { id: "popcorn", s: t("Unas | palomitas | chicas, | por favor.", "Some | popcorn | small, | please.", "One small popcorn, please.", {
      neutral: t("Unas | palomitas | pequeñas, | por favor.", "Some | popcorn | small, | please.", "One small popcorn, please.") }) },
    { id: "plain", s: t("Nada más | los | boletos, | gracias.", "Just | the | tickets, | thanks.", "Just the tickets, thanks.", {
      neutral: t("Solo | las | entradas, | gracias.", "Just | the | tickets, | thanks.", "Just the tickets, thanks.") }) },
  ] },
  pay: { lt: label.pay, items: [
    { id: "card", s: t("Pago | con | tarjeta.", "I'll-pay | with | card.", "I'll pay with a card.") },
    { id: "cash", s: t("En | efectivo, | por favor.", "In | cash, | please.", "Cash, please.") },
  ] },
};

const intents = {
  // every Spanish's words in every Spanish: boletos / entradas, función / sesión, credencial / carné, chicas / pequeñas…
  pair_show: { patterns: ["[me da] (dos | 2) (boletos | entradas) para la (función | sesión) de las (siete | 7) [por favor] #h:pair_show"] },
  pair: { patterns: ["[me da] dos (boletos | entradas) [por favor] #h:pair"] },
  seven: { patterns: ["[para] [la [función | sesión] de] las (siete | 7) [por favor] #h:seven"] },
  middle: { patterns: ["[nos puede dar dos asientos juntos] (en medio | en el medio | en el centro) [por favor] #h:middle"] },
  back: { patterns: ["[dos asientos juntos] (atrás | al fondo) [por favor] #h:back"] },
  regular: { patterns: ["[sí] (los | las) dos a precio normal #h:regular"] },
  student: { patterns: ["(tiene descuento para estudiantes | hay descuento de estudiante) #h:student"] },
  proof: { patterns: ["(aquí tiene mi (credencial | carné | carnet | carne) | aquí está mi (credencial | carné | carnet | carne) | aquí tiene) #h:proof"] },
  forgot: { patterns: ["((la | lo) dejé en casa | me lo he dejado [en casa] | lo he dejado en casa | se me olvidó) #h:forgot"] },
  popcorn: { patterns: ["[unas] palomitas (chicas | pequeñas) [por favor] #h:popcorn"] },
  plain: { patterns: ["(nada más los boletos | solo los boletos | solo las entradas) [gracias] #h:plain"] },
  card: { patterns: ["[pago] con tarjeta #h:card"] },
  cash: { patterns: ["en efectivo [por favor] #h:cash"] },
};

const ask = (key: keyof typeof lines) => (c: Ctx) => c.say(key);
const guide = (hint: keyof typeof hints) => [{ lt: label[hint], hint }];
const totalKey = (c: Ctx) =>
  c.s.discount ? (c.s.popcorn ? "total_student_snack" : "total_student")
               : (c.s.popcorn ? "total_regular_snack" : "total_regular");
const example = (id: string) => Object.values(hints).flatMap(g => g.items)
  .find(item => item.id === id)!.s.en.split(" | ").join(" ");

const boxOffice: SituationDef = {
  id: "x15-taquilla", bonus: true, optionalVoice: true, song: "", songTitle: "",
  chapter: 9, order: 13, location: "museum", npc: "ben", mode: "talk",
  merges: {
    "que disfrute": {"reason": "grammatical_fusion", "split": "Que with a subjunctive expresses a wish, Lithuanian mėgaukitės.", "minimal": "The complete expression or fused form."},
  },

  title, topic, goal, intro, lines, hints, intents,
  mission: [
    { step: "show", lt: label.show }, { step: "seat", lt: label.seat },
    { step: "snack", lt: label.snack }, { step: "pay", lt: label.pay },
  ],
  start() {},
  steps: [
    { id: "order", done: c => c.s.count === 2, ask: ask("hello"),
      expects: ["pair_show", "pair"], suggest: guide("order") },
    { id: "show", done: c => !!c.s.seven, ask: ask("ask_show"),
      expects: ["seven", "pair_show"], suggest: guide("show") },
    { id: "seat", done: c => !!c.s.seat, ask: ask("ask_seat"),
      expects: ["middle", "back"], suggest: guide("seat") },
    { id: "fare", done: c => !!c.s.fare, ask: ask("ask_fare"),
      expects: ["regular", "student"], suggest: guide("fare"), yes: c => { c.s.fare = "regular"; } },
    { id: "id", when: c => c.s.fare === "student", done: c => c.s.discount !== undefined,
      ask: ask("ask_id"), expects: ["proof", "forgot"], suggest: guide("id"),
      no: c => { c.s.discount = false; c.say("no_id"); } },
    { id: "snack", done: c => c.s.popcorn !== undefined, ask: ask("ask_snack"),
      expects: ["popcorn", "plain"], suggest: guide("snack"),
      yes: c => { c.s.popcorn = true; }, no: c => { c.s.popcorn = false; } },
    { id: "pay", done: c => !!c.s.method, ask: c => c.say(totalKey(c)),
      expects: ["card", "cash"], suggest: guide("pay") },
  ],
  handlers: {
    pair_show(c) { c.s.count = 2; c.s.seven = true; }, pair(c) { c.s.count = 2; },
    seven(c) { c.s.seven = true; },
    middle(c) { c.s.seat = "middle"; }, back(c) { c.s.seat = "back"; },
    regular(c) { c.s.fare = "regular"; c.s.discount = false; },
    student(c) { c.s.fare = "student"; c.s.discount = undefined; },
    proof(c) { if (c.step === "id" && !c.s.discount) { c.s.discount = true; c.say("student_ok"); } },
    forgot(c) { if (c.step === "id") { c.s.discount = false; c.say("no_id"); } },
    popcorn(c) { c.s.popcorn = true; }, plain(c) { c.s.popcorn = false; },
    card(c) { if (c.step === "pay") c.s.method = "card"; },
    cash(c) { if (c.step === "pay") c.s.method = "cash"; },
  },
  finish(c) { c.say("tickets"); c.complete(); c.end(); },
  sims: [
    { name: "regular pair in the back", turns: ["pair_show", "back", "regular", "plain", "cash"].map(example),
      expect: { complete: true, state: { seat: "back", method: "cash", popcorn: false } } },
    { name: "student with ID and popcorn", turns: ["pair", "seven", "middle", "student", "proof", "popcorn", "card"].map(example),
      expect: { complete: true, state: { seat: "middle", discount: true, popcorn: true } } },
    { name: "forgotten ID", turns: ["pair_show", "middle", "student", "forgot", "popcorn", "card"].map(example),
      expect: { complete: true, state: { discount: false, popcorn: true } } },
    { name: "student skips the snack", turns: ["pair_show", "back", "student", "proof", "plain", "cash"].map(example),
      expect: { complete: true, state: { discount: true, popcorn: false } } },
  ],
};

export default boxOffice;

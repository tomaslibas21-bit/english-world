import type { Ctx, HintGroup, SituationDef, StepDef } from "@/content/types";
import { ent, t } from "@/content/dsl";
import { pick } from "../hint-pick";

const price = { small: 3500, large: 4500 } as const;
const sizes = [
  ent("small", "chico", "small", "m", { forms: ["pequeño", "chiquito"], attrs: { neutral: "pequeño", spain: "pequeño" } }),
  ent("large", "grande", "large", "m"),
];
const products = [ent("coco", "coco", "coconut", "m", { forms: ["cocos"] })];
const due = (c: Ctx) => c.s.size === "large" ? price.large : price.small;

const lines = {
  call: [t("¡Pásele, | pásele!", "Come-on-over, | come-on-over!", "Come on over!", { neutral: t("¡Adelante, | adelante!", "Come-in, | come-in!", "Come on over!"), spain: t("¡Pase, | pase!", "Come-in, | come-in!", "Come on over!") })],
  hello: [t("¡El | coco | más | frío | del | Caribe!", "The | coconut | most | cold | of-the | Caribbean!", "The coldest coconut in the Caribbean!")],
  prices: [t("El | chico | cuesta | treinta y cinco | pesos. | El | grande, | cuarenta y cinco.", "The | small-one | it-costs | thirty-five | pesos. | The | large-one, | forty-five.", "The small one is thirty-five pesos. The large one is forty-five.", { neutral: t("El | pequeño | cuesta | treinta y cinco | pesos. | El | grande, | cuarenta y cinco.", "The | small-one | it-costs | thirty-five | pesos. | The | large-one, | forty-five.", "The small one is thirty-five pesos. The large one is forty-five.") })],
  cold_joke: [t("¡Está | tan | frío | que | pidió | un | suéter!", "It-is | so | cold | that | it-asked-for | a | sweater!", "It's so cold it asked for a sweater!", { spain: t("¡Está | tan | frío | que | pidió | un | jersey!", "It-is | so | cold | that | it-asked-for | a | sweater!", "It's so cold it asked for a sweater!") })],
  size_ask: [t("¿Cuál | le | preparo?", "Which-one | for-you | shall-I-prepare?", "Which one can I get ready for you?")],
  last_large: [t("El | grande | es | el | último. | ¡Se | lo | guardé | a | usted!", "The | large-one | is | the | last-one. | For-you | it | I-saved | for | you!", "The large one is the last one. I saved it for you!")],
  lime_ask: [t("¿Le | pongo | limón?", "For-you | shall-I-put | lime?", "Would you like lime?", { spain: t("¿Le | pongo | lima?", "For-you | shall-I-put | lime?", "Would you like lime?") })],
  salt_ask: [t("¿Y | sal?", "And | salt?", "And salt?")],
  chile_ask: [t("¿Le | pongo | chilito?", "For-you | shall-I-put | a-little-chile?", "Would you like a little chile?", { neutral: t("¿Le | pongo | un poco | de | chile?", "For-you | shall-I-put | a-little | of | chile?", "Would you like a little chile?"), spain: t("¿Le | pongo | un poco | de | guindilla?", "For-you | shall-I-put | a-little | of | hot-pepper?", "Would you like a little chile?") })],
  straw_ask: [t("¿Quiere | un | popote?", "You-want | a | straw?", "Would you like a straw?", { neutral: t("¿Quiere | una | pajita?", "You-want | a | straw?", "Would you like a straw?"), spain: t("¿Quiere | una | pajita?", "You-want | a | straw?", "Would you like a straw?") })],
  total: [t("Son | {$price}.", "They-are | {$price}.", "That comes to {$price}.")],
  cash_ask: [t("¿Con | cuánto | paga?", "With | how-much | you-pay?", "How much are you paying with?")],
  short: [t("Falta | un poco. | Son | {$price}.", "It-is-short | a-little. | They-are | {$price}.", "That's a little short. It's {$price}.")],
  exact: [t("Justo. | ¡Gracias!", "Exactly. | Thanks!", "Exact change. Thanks!")],
  change: [t("Su | cambio: | {$amount}.", "Your | change: | {$amount}.", "Here's your change: {$amount}.")],
  any_change: [t("Aquí tiene | su | cambio.", "Here you have | your | change.", "Here's your change.")],
  big_bill: [t("¡Ese | billete | pesa | más | que | el | coco! | Aquí tiene | su | cambio.", "That | bill | weighs | more | than | the | coconut! | Here you have | your | change.", "That bill weighs more than the coconut! Here's your change.")],
  machete: [t("¡No se asuste! | El | machete | y | yo | somos | viejos | amigos.", "Don't-be-frightened! | The | machete | and | I | we-are | old | friends.", "Don't be scared! This machete and I are old friends.")],
  show: [t("¡Mire | cómo | baila | el | coco!", "Look | how | it-dances | the | coconut!", "Watch that coconut dance!")],
  chops: [t("¡Uno, | dos… | y | tres!", "One, | two… | and | three!", "One, two… and three!")],
  straw_show: [t("¡Popote | de lujo | para | cliente | de lujo!", "Straw | deluxe | for | customer | deluxe!", "A deluxe straw for a deluxe customer!", { neutral: t("¡Pajita | de lujo | para | cliente | de lujo!", "Straw | deluxe | for | customer | deluxe!", "A deluxe straw for a deluxe customer!"), spain: t("¡Pajita | de lujo | para | cliente | de lujo!", "Straw | deluxe | for | customer | deluxe!", "A deluxe straw for a deluxe customer!") })],
  named: [t("Se llama | Pancho. | ¡Ya | puede | tomar!", "His-name-is | Pancho. | Now | you-can | drink!", "His name is Pancho. You can take a sip now!")],
  pulp_ask: [t("Cuando | termine, | ¿se | lo | parto | para | sacar | la | pulpa?", "When | you-finish, | for-you | it | shall-I-split | to | take-out | the | meat?", "When you finish, want me to split it open for the coconut meat?")],
  pulp_yes: [t("Claro. | Con | limón, | sal | y | chile.", "Of-course. | With | lime, | salt | and | chile.", "Of course. With lime, salt, and chile.", { spain: t("Claro. | Con | lima, | sal | y | guindilla.", "Of-course. | With | lime, | salt | and | hot-pepper.", "Of course. With lime, salt, and chile.") })],
  bye: [t("¡Que disfrute | su | coco!", "Enjoy | your | coconut!", "Enjoy your coconut!")],
  bye_joke: [t("Si | le | gustó, | ¡cuénteles | a | todos! | Y | si | no… | ¡no le diga | a | nadie!", "If | to-you | it-was-pleasing, | tell-them | to | everyone! | And | if | not… | don't-tell-them | to | anyone!", "If you liked it, tell everyone! And if you didn't… don't tell anyone!")],
  later: [t("Claro. | ¡Aquí | {m:lo|f:la} | espero!", "Of-course. | Here | for-you | I'll-wait!", "Of course. I'll be right here!", { flags: { 2: "Lo or la refers to the customer being addressed." } })],
};

const answers = {
  small: t("¿Me | da | un | coco | chico?", "To-me | you-give | a | coconut | small?", "Could I get a small coconut?", { neutral: t("¿Me | da | un | coco | pequeño?", "To-me | you-give | a | coconut | small?", "Could I get a small coconut?") }),
  large: t("Uno | grande, | por favor.", "One | large, | please.", "A large one, please."),
  price_q: t("¿Cuánto | cuesta | el | coco?", "How-much | it-costs | the | coconut?", "How much is a coconut?"),
  decline: t("Otro | día, | gracias.", "Another | day, | thanks.", "Maybe another day, thanks."),
  with_lime: t("Sí, | con | limón, | por favor.", "Yes, | with | lime, | please.", "Yes, with lime, please.", { spain: t("Sí, | con | lima, | por favor.", "Yes, | with | lime, | please.", "Yes, with lime, please.") }),
  without_lime: t("Sin | limón, | gracias.", "Without | lime, | thanks.", "No lime, thanks.", { spain: t("Sin | lima, | gracias.", "Without | lime, | thanks.", "No lime, thanks.") }),
  with_salt: t("Solo | un poco | de | sal.", "Just | a-little | of | salt.", "Just a little salt."),
  without_salt: t("Sin | sal, | gracias.", "Without | salt, | thanks.", "No salt, thanks."),
  with_chile: t("Sí, | un poco, | por favor.", "Yes, | a-little, | please.", "Yes, a little, please."),
  without_chile: t("No, | sin | chile, | gracias.", "No, | without | chile, | thanks.", "No chile, thanks.", { spain: t("No, | sin | guindilla, | gracias.", "No, | without | hot-pepper, | thanks.", "No chile, thanks.") }),
  with_straw: t("¿Me | pone | un | popote, | por favor?", "For-me | you-put | a | straw, | please?", "Could you put in a straw, please?", { neutral: t("¿Me | pone | una | pajita, | por favor?", "For-me | you-put | a | straw, | please?", "Could you put in a straw, please?"), spain: t("¿Me | pone | una | pajita, | por favor?", "For-me | you-put | a | straw, | please?", "Could you put in a straw, please?") }),
  without_straw: t("Sin | popote, | gracias.", "Without | straw, | thanks.", "No straw, thanks.", { neutral: t("Sin | pajita, | gracias.", "Without | straw, | thanks.", "No straw, thanks."), spain: t("Sin | pajita, | gracias.", "Without | straw, | thanks.", "No straw, thanks.") }),
  fifty: t("Aquí tiene | cincuenta | pesos.", "Here you have | fifty | pesos.", "Here's fifty pesos."),
  hundred: t("Le | pago | con | cien | pesos.", "To-you | I-pay | with | one-hundred | pesos.", "I'll pay with a hundred pesos."),
  exact_pay: t("Aquí tiene | el | dinero | exacto.", "Here you have | the | money | exact.", "Here's the exact amount."),
  pulp_yes_answer: t("Sí, | con | todo, | por favor.", "Yes, | with | everything, | please.", "Yes, with everything, please."),
  pulp_no_answer: t("Así | está | bien, | gracias.", "Like-this | it-is | good, | thanks.", "It's fine as it is, thanks."),
};

const label = {
  size: "Small · 35 pesos / large · 45 pesos",
  lime: "With lime or without lime",
  salt: "A little salt or no salt",
  chile: "A little chile or no chile",
  straw: "A straw or no straw",
  pay: "Pay in pesos",
  pulp: "Optional: coconut meat, or no thanks",
};

const hints = {
  size: group(label.size, "small", "large", "price_q", "decline"),
  lime: group(label.lime, "with_lime", "without_lime"),
  salt: group(label.salt, "with_salt", "without_salt"),
  chile: group(label.chile, "with_chile", "without_chile"),
  straw: group(label.straw, "with_straw", "without_straw"),
  pay: group(label.pay, "fifty", "hundred", "exact_pay"),
  pulp: group(label.pulp, "pulp_yes_answer", "pulp_no_answer"),
};

type Answer = keyof typeof answers;
type Hint = keyof typeof hints;

function group(lt: string, ...ids: Answer[]): HintGroup {
  return { lt, items: ids.map(id => ({ id, s: answers[id] })) };
}

const choose = (hint: Hint) => [{ lt: label[hint], hint }];
const refuse = (c: Ctx) => { c.say("later"); c.end(); };

function option(id: "lime" | "salt" | "chile" | "straw"): StepDef {
  return {
    id, done: c => c.s[id] !== undefined, ask: c => c.say(`${id}_ask`),
    expects: [`with_${id}`, `without_${id}`, ...(id === "straw" ? [] : ["little"]), "decline"], suggest: choose(id),
    yes: c => { c.s[id] = true; }, no: c => { c.s[id] = false; },
  };
}

function pay(c: Ctx, given: number) {
  if (c.step !== "pay" || c.s.paid) return;
  const total = due(c);
  if (given < total) {
    c.say("short", { price: total });
    c.say("cash_ask");
    c.hold();
    return;
  }
  const change = given - total;
  c.event("cocos-mission", { phase: "pay" });
  if (!change) c.say("exact");
  else if (change <= 10_000 && change % 500 === 0) c.say("change", { amount: change });
  else if (given >= 50_000) c.say("big_bill");
  else c.say("any_change");
  c.s.paid = true;
  c.event("pay", { method: "cash", amount: total });
  const order = { straw: c.s.straw === true, large: c.s.size === "large" };
  for (const phase of ["machete", "show", "chops"]) {
    c.event("cocos-show", { phase, ...order });
    c.say(phase);
  }
  if (order.straw) {
    c.event("cocos-show", { phase: "straw_show", ...order });
    c.say("straw_show");
  }
  c.event("cocos-show", { phase: "named", ...order });
  c.say("named");
  c.event("cocos-show", { phase: "done" });
}

const ordering = "[me da | me vende | me puede dar | deme | quiero | quisiera]";
const examples = (...ids: Answer[]) => ids.map(id => answers[id].en.replaceAll(" | ", " "));

const cocos: SituationDef = {
  id: "x16-cocos", bonus: true, optionalVoice: true, minNpcLineMs: 5000, saveNpcPhrases: true, song: "", songTitle: "",
  chapter: 9, order: 14, location: "cocos", npc: "st_polo", mode: "talk",
  title: { en: "El coco más frío del Caribe", lt: "The coldest coconut in the Caribbean" },
  topic: { en: "En el puesto de cocos", lt: "At the coconut cart" },
  goal: "Order a cold coconut, choose what goes on it, and pay Don Polo.",
  intro: "Don Polo sells cold coconuts on the boardwalk. He puts on a little show every time he opens one. Choose your coconut and enjoy the show.",
  entities: { product: products, size: sizes },
  domains: {
    price: () => Object.values(price),
    amount: () => Array.from({ length: 20 }, (_, i) => (i + 1) * 500),
  },
  merges: {
    "treinta y cinco": { reason: "lexical_expression", split: "An amount.", minimal: "The complete expression." },
    "cuarenta y cinco": { reason: "lexical_expression", split: "An amount.", minimal: "The complete expression." },
    "un poco": { reason: "lexical_expression", split: "An amount.", minimal: "The complete expression." },
    "aquí tiene": { reason: "lexical_expression", split: "Used when handing something over.", minimal: "The complete expression." },
    "no se asuste": { reason: "grammatical_fusion", split: "A polite negative command.", minimal: "The complete expression." },
    "se llama": { reason: "lexical_expression", split: "His name is.", minimal: "The complete expression." },
    "de lujo": { reason: "lexical_expression", split: "Deluxe.", minimal: "The complete expression." },
    "no le diga": { reason: "grammatical_fusion", split: "A polite negative command.", minimal: "The complete expression." },
    "que disfrute": { reason: "grammatical_fusion", split: "A wish with que and a subjunctive.", minimal: "The complete expression." },
  },
  lines,
  hints: { ...hints, size_choice: pick(hints.size, ["small", "large", "decline"]) },
  intents: {
    order: { patterns: [`${ordering} [un | el | uno] {product} [{size}] [por favor]`,
      `${ordering} [el | uno] {size} [por favor]`, "(el | uno) {size} [por favor] #h:large", "{size} [por favor]",
      "[el | uno] de {price} [por favor]"] },
    prices: { patterns: ["(cuánto cuesta | a cómo está | cuánto vale) [el | un] {product} #h:price_q", "cuánto cuesta",
      "cuánto cuesta (el | uno) {size}", "qué tamaños tiene"] },
    decline: { patterns: ["otro día [gracias] #h:decline", "en otro rato [gracias]", "mejor no [gracias]", "no quiero [un] coco"] },
    with_lime: { patterns: ["[sí] con (limón | lima) [por favor] #h:with_lime"] },
    without_lime: { patterns: ["sin (limón | lima) [gracias] #h:without_lime"] },
    with_salt: { patterns: ["[sí] con sal [por favor]", "[solo] un poco de sal #h:with_salt"] },
    without_salt: { patterns: ["sin sal [gracias] #h:without_salt"] },
    with_chile: { patterns: ["[sí] con (chile | chilito | guindilla) [por favor]", "[sí] un poco de (chile | chilito | guindilla) [por favor]"] },
    without_chile: { patterns: ["[no] sin (chile | chilito | guindilla) [gracias] #h:without_chile"] },
    little: { patterns: ["[sí] (un poco | poquito | tantito) [por favor] #h:with_chile"] },
    with_straw: { patterns: ["[sí | me pone | me da | quiero | con] [un | una] (popote | pitillo | pajita | pajilla) [por favor] #h:with_straw"] },
    without_straw: { patterns: ["sin (popote | pitillo | pajita | pajilla) [gracias] #h:without_straw"] },
    cash: { patterns: ["(aquí tiene | tome | tenga) [un billete de] {price} #h:fifty",
      "[le] pago con [un billete de] {price} #h:hundred", "{price} [por favor]"] },
    cash_exact: { patterns: ["(aquí tiene | tome | tenga) [el dinero] exacto #h:exact_pay", "[aquí tiene] (justo | el importe exacto)", "aquí tiene"] },
    pulp_yes: { patterns: ["[sí] con todo [por favor] #h:pulp_yes_answer",
      "[sí] (con | póngale) (limón | lima) sal y (chile | guindilla) [por favor]", "[sí] (pártalo | ábralo) [por favor]"] },
    pulp_no: { patterns: ["así está bien [gracias] #h:pulp_no_answer", "sin [la] pulpa [gracias]"] },
  },
  mission: Object.entries(label).map(([step, lt]) => ({ step, lt, optional: step === "pulp",
    ...(step === "pulp" ? { when: (c: Ctx) => !!c.s.paid } : {}),
  })),
  start(c) { c.say("call"); c.say("hello"); },
  steps: [
    { id: "size", done: c => !!c.s.size, ask(c) { c.say("prices"); c.say("cold_joke"); c.say("size_ask"); },
      expects: ["order", "prices", "decline"], suggest: c => [{ lt: label.size, hint: c.s.askedPrice ? "size_choice" : "size" }], no: refuse },
    option("lime"), option("salt"), option("chile"), option("straw"),
    { id: "pay", done: c => !!c.s.paid, ask(c) { c.say("total", { price: due(c) }); c.say("cash_ask"); },
      expects: ["cash", "cash_exact", "decline"], suggest: choose("pay"), no: refuse },
    { id: "pulp", done: c => c.s.pulp !== undefined, ask(c) { c.event("cocos-mission", { phase: "pulp" }); c.say("pulp_ask"); },
      expects: ["pulp_yes", "pulp_no", "decline"], suggest: choose("pulp"),
      yes: c => { c.s.pulp = true; c.say("pulp_yes"); }, no: c => { c.s.pulp = false; } },
  ],
  handlers: {
    order(c, slots) {
      if (c.step !== "size") return;
      const size = slots.size ?? Object.keys(price).find(id => price[id as keyof typeof price] === slots.price);
      if (size) {
        c.s.size = size;
        if (size === "large") {
          c.twist("last_large");
          c.say("last_large");
        }
      }
      else { c.say("size_ask"); c.hold(); }
    },
    prices(c) { if (c.step === "size") { c.s.askedPrice = true; c.ask("size"); } },
    decline(c) {
      if (!c.s.paid) refuse(c);
      else if (c.step === "pulp") c.s.pulp = false;
    },
    with_lime(c) { if (c.step === "lime") c.s.lime = true; },
    without_lime(c) { if (c.step === "lime") c.s.lime = false; },
    with_salt(c) { if (c.step === "salt") c.s.salt = "little"; },
    without_salt(c) { if (c.step === "salt") c.s.salt = false; },
    with_chile(c) { if (c.step === "chile") c.s.chile = true; },
    without_chile(c) { if (c.step === "chile") c.s.chile = false; },
    little(c) { if (["lime", "salt", "chile"].includes(c.step ?? "")) c.s[c.step!] = "little"; },
    with_straw(c) { if (c.step === "straw") c.s.straw = true; },
    without_straw(c) { if (c.step === "straw") c.s.straw = false; },
    cash(c, slots) { if (typeof slots.price === "number") pay(c, slots.price); },
    cash_exact(c) { pay(c, due(c)); },
    pulp_yes(c) { if (c.step === "pulp") { c.s.pulp = true; c.say("pulp_yes"); } },
    pulp_no(c) { if (c.step === "pulp") c.s.pulp = false; },
  },
  finish(c) { c.say("bye"); c.say("bye_joke"); c.complete(); c.end(); },
  sims: [
    { name: "small with toppings, straw, change and pulp",
      turns: examples("small", "with_lime", "with_salt", "with_chile", "with_straw", "fifty", "pulp_yes_answer"),
      expect: { complete: true, state: { size: "small", paid: true, lime: true, salt: "little", chile: "little", straw: true, pulp: true } } },
    { name: "large and plain with no straw or pulp",
      turns: examples("large", "without_lime", "without_salt", "without_chile", "without_straw", "hundred", "pulp_no_answer"),
      expect: { complete: true, state: { size: "large", straw: false, pulp: false } } },
    { name: "price inquiry, underpayment then exact",
      turns: [...examples("price_q"), "El de treinta y cinco pesos", "No", "No", "No", "Sí", "Aquí tiene veinte pesos", ...examples("exact_pay"), "No"],
      expect: { complete: true, state: { size: "small", askedPrice: true, paid: true, pulp: false } } },
    { name: "pay with a large bill",
      turns: ["Un coco grande", "Sí", "No", "No", "Sí", "Le pago con quinientos pesos", "No, gracias"],
      expect: { complete: true, state: { size: "large", paid: true, pulp: false } } },
    { name: "return change in a non-five-peso amount",
      turns: ["Un coco chico", "No", "No", "No", "Sí", "Le pago con treinta y seis pesos", "No"],
      expect: { complete: true, state: { size: "small", paid: true } } },
    { name: "come back another day", turns: examples("decline"), expect: { complete: false } },
  ],
};

export default cocos;

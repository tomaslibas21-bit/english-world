import type { Ctx, SituationDef } from "../types";
import { t } from "../dsl";

const title = { en: "Two for the Seven O’Clock Show", lt: "Du bilietai į septintos valandos seansą" };
const topic = { en: "At the box office", lt: "Prie kino kasos" };
const goal = "Nusipirk du bilietus į septintos valandos seansą ir pasirink vietas greta.";
const intro = "Su draugu atėjai į muziejaus kino salę. Šio vakaro filmukas prasideda septintą.";
const label = {
  order: "Paprašyk dviejų bilietų",
  show: "Pasirink septintos valandos seansą",
  seat: "Pasirink dvi vietas greta",
  fare: "Pasirink bilietų kainą",
  id: "Atsakyk, ar turi studento pažymėjimą",
  snack: "Užsisakyk spragėsių arba jų atsisakyk",
  pay: "Susimokėk už bilietus",
};

const lines = {
  hello: [t("Hi! | What | can | I | get | you?", "Sveiki! | Ką | galiu | aš | pasiūlyti | Jums?", "Sveiki! Ką galėčiau Jums pasiūlyti?")],
  ask_show: [t("Which | show | would | you | like?", "Kurio | seanso | — | Jūs | norėtumėte?", "Į kurį seansą norėtumėte eiti?")],
  ask_seat: [t("In | the | middle | or | in | the | back?", "— | — | Viduryje | ar | — | — | gale?", "Viduryje ar gale?")],
  ask_fare: [t("Two | regular | tickets?", "Du | įprasti | bilietai?", "Du bilietai už visą kainą?")],
  ask_id: [t("Sure. | Do | you | have | your | student | ID?", "Žinoma. | Ar | Jūs | turite | savo | studento | pažymėjimą?", "Žinoma. Ar turite studento pažymėjimą?")],
  no_id: [t("That's | okay. | Two | regular | tickets, | then.", "Tai | nieko. | Du | įprasti | bilietai | tuomet.", "Nieko tokio. Tuomet abu bilietai už visą kainą.")],
  student_ok: [t("You | get | two | dollars | off | your | ticket.", "Jūs | gaunate | dviejų | dolerių | nuolaidą | savo | bilietui.", "Jūsų bilietas dviem doleriais pigesnis.")],
  ask_snack: [t("Would | you | like | some | popcorn?", "— | Jūs | norėtumėte | šiek tiek | spragėsių?", "Gal norėtumėte spragėsių?")],
  total_regular: [t("That'll be | sixteen | dollars.", "Bus | šešiolika | dolerių.", "Iš viso šešiolika dolerių.")],
  total_regular_snack: [t("That'll be | nineteen | dollars.", "Bus | devyniolika | dolerių.", "Iš viso devyniolika dolerių.")],
  total_student: [t("That'll be | fourteen | dollars.", "Bus | keturiolika | dolerių.", "Iš viso keturiolika dolerių.")],
  total_student_snack: [t("That'll be | seventeen | dollars.", "Bus | septyniolika | dolerių.", "Iš viso septyniolika dolerių.")],
  tickets: [t("Here | are | your | tickets. | Enjoy | the | show!", "Štai | — | Jūsų | bilietai. | Mėgaukitės | — | seansu!", "Štai Jūsų bilietai. Smagaus seanso!")],
};

const hints = {
  order: { lt: label.order, items: [
    { id: "pair_show", s: t("Two | tickets | for | the | seven | o'clock | show, | please.", "Du | bilietus | į | — | septintos | valandos | seansą, | prašau.", "Du bilietus į septintos valandos seansą, prašau.") },
    { id: "pair", s: t("Two | tickets, | please.", "Du | bilietus, | prašau.", "Du bilietus, prašau.") },
  ] },
  show: { lt: label.show, items: [
    { id: "seven", s: t("The | seven | o'clock | show, | please.", "— | Septintos | valandos | seansą, | prašau.", "Į septintos valandos seansą, prašau.") },
  ] },
  seat: { lt: label.seat, items: [
    { id: "middle", s: t("Could | we | sit | together | in | the | middle?", "Ar galėtume | mes | sėdėti | kartu | — | — | viduryje?", "Ar galėtume sėdėti kartu viduryje?") },
    { id: "back", s: t("Two | seats | together | in | the | back, | please.", "Dvi | vietas | greta | — | — | gale, | prašau.", "Dvi vietas greta salės gale, prašau.") },
  ] },
  fare: { lt: label.fare, items: [
    { id: "regular", s: t("Yes, | two | regular | tickets.", "Taip, | du | įprasti | bilietai.", "Taip, abu bilietai už visą kainą.") },
    { id: "student", s: t("Do | you | have | a | student | discount?", "Ar | Jūs | taikote | — | studentų | nuolaidą?", "Ar taikote nuolaidą studentams?") },
  ] },
  id: { lt: label.id, items: [
    { id: "proof", s: t("Here's | my | student | ID.", "Štai | mano | studento | pažymėjimas.", "Štai mano studento pažymėjimas.") },
    { id: "forgot", s: t("I | left | it | at home.", "Aš | palikau | jį | namie.", "Palikau jį namie.") },
  ] },
  snack: { lt: label.snack, items: [
    { id: "popcorn", s: t("One | small | popcorn, | please.", "Vieną | mažą | spragėsių porciją, | prašau.", "Vieną mažą porciją spragėsių, prašau.") },
    { id: "plain", s: t("Just | the | tickets, | thanks.", "Tik | — | bilietus, | ačiū.", "Tik bilietus, ačiū.") },
  ] },
  pay: { lt: label.pay, items: [
    { id: "card", s: t("I'll | pay | by | card.", "Aš | sumokėsiu | — | kortele.", "Mokėsiu kortele.") },
    { id: "cash", s: t("Cash, | please.", "Grynaisiais, | prašau.", "Grynaisiais, prašau.") },
  ] },
};

const intents = {
  pair_show: { patterns: ["[can i get] (two | 2) tickets for the (seven | 7) [o'clock] show [please] #h:pair_show"] },
  pair: { patterns: ["[can i get] two tickets [please] #h:pair"] },
  seven: { patterns: ["[the] (seven | 7) [o'clock] [show] [please] #h:seven"] },
  middle: { patterns: ["([could we sit together] in the middle | middle seats) [please] #h:middle"] },
  back: { patterns: ["[two seats together] in the back [please] #h:back"] },
  regular: { patterns: ["[yes] two regular tickets #h:regular"] },
  student: { patterns: ["(do you have a student discount | is there a student discount) #h:student"] },
  proof: { patterns: ["(here's my student id | here is my student id | here it is) #h:proof"] },
  forgot: { patterns: ["(i left it at home | i forgot it) #h:forgot"] },
  popcorn: { patterns: ["[one] small popcorn [please] #h:popcorn"] },
  plain: { patterns: ["just the tickets [thanks] #h:plain"] },
  card: { patterns: ["(i will pay by card | card [please]) #h:card"] },
  cash: { patterns: ["cash [please] #h:cash"] },
};

const ask = (key: keyof typeof lines) => (c: Ctx) => c.say(key);
const guide = (hint: keyof typeof hints) => [{ lt: label[hint], hint }];
const totalKey = (c: Ctx) =>
  c.s.discount ? (c.s.popcorn ? "total_student_snack" : "total_student")
               : (c.s.popcorn ? "total_regular_snack" : "total_regular");
const example = (id: string) => Object.values(hints).flatMap(g => g.items)
  .find(item => item.id === id)!.s.en.split(" | ").join(" ");

const boxOffice: SituationDef = {
  id: "x09-box-office", bonus: true, optionalVoice: true, song: "", songTitle: "",
  chapter: 9, order: 16, location: "museum", npc: "ben", mode: "talk",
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

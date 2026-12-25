// Song 84 "Can I See You Again?": a first date at The Pier restaurant.
// The partner is Sam or Emma (settings: player.datePartner; default Emma for a male player,
// Sam otherwise). English lines are gender-neutral; Lithuanian uses {sm:…|sf:…} for the
// partner's own gender and {m:…|f:…} for the player's. Informal "tu".
//
// Flow: hello → first impressions and Lou → drinks and food → three topics and lightning
// questions → one mishap → awkward pause → two spicy questions → intentions → dessert →
// the check → outside → a second-date invitation or a kind goodbye.

import type { Ctx, EntityDef, Handler, IntentDef, NluTest, Segment, SituationDef, StepDef, Suggestion } from "../types";
import { ent, t } from "../dsl";
import { GLOBAL_HANDLERS, LEAVING_PATTERNS } from "../global";
import { eveningHints, eveningLines, eveningMerges, eveningMission } from "./date-words";
import { normalizedVariants } from "../../convo/normalize";

// ---------------------------------------------------------------------------
// Entities

const VYNAS = "vynas/vyno/vynui/vyną/vynu/vyne";
const VANDUO = "vanduo/vandens/vandeniui/vandenį/vandeniu/vandenyje";
const DRINKS: EntityDef[] = [
  ent("white_wine", "white | wine", `baltasis/baltojo/baltajam/baltąjį/baltuoju/baltajame | ${VYNAS}`, "m",
    { art: "", forms: ["white", "a white wine", "glass of white", "a glass of white wine", "chardonnay", "pinot grigio", "sauvignon blanc", "wine", "a glass of wine", "some wine", "a bottle of wine"], chip: "baltojo vyno", attrs: { glass: true } }),
  ent("red_wine", "red | wine", `raudonasis/raudonojo/raudonajam/raudonąjį/raudonuoju/raudonajame | ${VYNAS}`, "m",
    { art: "", forms: ["red", "a red wine", "glass of red", "a glass of red wine", "merlot", "cabernet", "pinot noir"], chip: "raudonojo vyno", attrs: { glass: true } }),
  ent("beer", "beer", "alus/alaus/alui/alų/alumi/aluje", "m", { forms: ["beers", "a beer", "a cold beer", "lager", "an ipa", "ipa"], chip: "alaus" }),
  ent("sparkling_water", "sparkling | water", `gazuotas/gazuoto/gazuotam/gazuotą/gazuotu/gazuotame | ${VANDUO}`, "m",
    { art: "", forms: ["sparkling water", "soda water", "seltzer", "mineral water", "fizzy water"], chip: "gazuoto vandens", attrs: { glass: true } }),
  ent("water", "water", VANDUO, "m", { art: "", forms: ["just water", "still water", "tap water", "a glass of water"], chip: "vandens", attrs: { glass: true } }),
  ent("lemonade", "lemonade", "limonadas/limonado/limonadui/limonadą/limonadu/limonade", "m", { forms: ["a lemonade", "lemonades"], chip: "limonado" }),
  ent("iced_tea", "iced | tea", "šalta/šaltos/šaltai/šaltą/šalta/šaltoje | arbata/arbatos/arbatai/arbatą/arbata/arbatoje", "f", { forms: ["ice tea", "an iced tea"], chip: "šaltos arbatos" }),
  ent("coffee", "coffee", "kava/kavos/kavai/kavą/kava/kavoje", "f", { forms: ["a coffee", "coffees", "an espresso", "espresso", "a cappuccino", "cappuccino"], chip: "kavos" }),
  ent("tea", "tea", "arbata/arbatos/arbatai/arbatą/arbata/arbatoje", "f", { forms: ["a tea", "hot tea", "a cup of tea", "green tea"], chip: "arbatos" }),
  ent("cocktail", "cocktail", "kokteilis/kokteilio/kokteiliui/kokteilį/kokteiliu/kokteilyje", "m", { forms: ["cocktails", "a margarita", "margarita", "mojito", "a mojito"], chip: "kokteilio" }),
];

// Hobbies: Lithuanian "forms" are what you like (mėgstu …): an infinitive or a noun.
const INF = (x: string) => x; // indeclinable infinitive
const HOBBIES: EntityDef[] = [
  ent("cooking", "cooking", INF("gaminti"), "m", { forms: ["cook", "to cook", "cooking food", "making food"], chip: "gaminti", attrs: { mine: true } }),
  ent("baking", "baking", INF("kepti"), "m", { forms: ["bake", "to bake", "baking cakes"], chip: "kepti", attrs: { tryable: true } }),
  ent("traveling", "traveling", INF("keliauti"), "m", { forms: ["travel", "to travel", "travelling", "travelling abroad", "traveling abroad"], chip: "keliauti", attrs: { mine: true } }),
  ent("hiking", "hiking", INF("vaikščioti po gamtą"), "m", { forms: ["hike", "to hike", "walking in the mountains", "the mountains"], chip: "vaikščioti po gamtą", attrs: { mine: true } }),
  ent("reading", "reading", INF("skaityti"), "m", { forms: ["read", "to read", "books", "reading books"], chip: "skaityti" }),
  ent("walking", "walking", INF("vaikščioti"), "m", { forms: ["walk", "to walk", "walks", "long walks", "walking my dog", "walking with my dog", "walking the dog", "walking in the park", "going for walks"], chip: "vaikščioti" }),
  ent("dancing", "dancing", INF("šokti"), "m", { forms: ["dance", "to dance"], chip: "šokti", attrs: { tryable: true } }),
  ent("swimming", "swimming", INF("plaukioti"), "m", { forms: ["swim", "to swim", "the sea", "the beach"], chip: "plaukioti", attrs: { mine: true } }),
  ent("running", "running", INF("bėgioti"), "m", { forms: ["run", "to run", "jogging", "jog"], chip: "bėgioti" }),
  ent("cycling", "cycling", INF("važinėti dviračiu"), "m", { forms: ["biking", "bike", "riding my bike", "riding a bike", "bicycle"], chip: "važinėti dviračiu", attrs: { tryable: true } }),
  ent("yoga", "yoga", "joga/jogos/jogai/jogą/joga/jogoje", "f", { forms: ["doing yoga"], chip: "jogą", attrs: { tryable: true } }),
  ent("photography", "photography", INF("fotografuoti"), "m", { forms: ["taking photos", "taking pictures", "photos", "photo"], chip: "fotografuoti", attrs: { tryable: true, mine: true } }),
  ent("painting", "painting", INF("tapyti"), "m", { forms: ["paint", "to paint", "drawing", "draw", "art"], chip: "tapyti", attrs: { tryable: true } }),
  ent("gardening", "gardening", INF("sodininkauti"), "m", { forms: ["my garden", "working in the garden", "garden"], chip: "sodininkauti", attrs: { tryable: true } }),
  ent("fishing", "fishing", INF("žvejoti"), "m", { forms: ["fish", "to fish"], chip: "žvejoti", attrs: { tryable: true } }),
  ent("singing", "singing", INF("dainuoti"), "m", { forms: ["sing", "to sing", "karaoke"], chip: "dainuoti", attrs: { tryable: true } }),
  ent("guitar", "playing | the | guitar", "groti | — | gitara", "m", { forms: ["the guitar", "guitar", "play the guitar", "play guitar", "playing guitar"], chip: "groti gitara", attrs: { tryable: true } }),
  ent("movies", "movies", "filmai/filmų/filmams/filmus/filmais/filmuose", "m", { forms: ["films", "watching movies", "the movies", "cinema", "going to the movies"], chip: "filmus" }),
  ent("soccer", "soccer", "futbolas/futbolo/futbolui/futbolą/futbolu/futbole", "m", { forms: ["football", "playing soccer", "playing football"], chip: "futbolą" }),
  ent("basketball", "basketball", "krepšinis/krepšinio/krepšiniui/krepšinį/krepšiniu/krepšinyje", "m", { forms: ["playing basketball"], chip: "krepšinį" }),
  ent("tennis", "tennis", "tenisas/teniso/tenisui/tenisą/tenisu/tenise", "m", { forms: ["playing tennis"], chip: "tenisą", attrs: { tryable: true } }),
  ent("gym", "working | out", "sportuoti | —", "m", { forms: ["the gym", "going to the gym", "gym", "fitness", "work out", "working out", "sports", "sport"], chip: "sportuoti" }),
];

const GENRES: EntityDef[] = [
  ent("jazz", "jazz", "džiazas/džiazo/džiazui/džiazą/džiazu/džiaze", "m", { chip: "džiazą", attrs: { mine: true } }),
  ent("rock", "rock", "rokas/roko/rokui/roką/roku/roke", "m", { forms: ["rock and roll", "rock music"], chip: "roką" }),
  ent("pop", "pop", "popmuzika/popmuzikos/popmuzikai/popmuziką/popmuzika/popmuzikoje", "f", { forms: ["pop music"], chip: "popmuziką" }),
  ent("country", "country", "kantri muzika/kantri muzikos/kantri muzikai/kantri muziką/kantri muzika/kantri muzikoje", "f", { forms: ["country music"], chip: "kantri" }),
  ent("classical", "classical | music", "klasikinė/klasikinės/klasikinei/klasikinę/klasikine/klasikinėje | muzika/muzikos/muzikai/muziką/muzika/muzikoje", "f",
    { forms: ["classical", "classic music"], chip: "klasikinę muziką" }),
  ent("hiphop", "hip-hop", "hiphopas/hiphopo/hiphopui/hiphopą/hiphopu/hiphope", "m", { forms: ["hip hop", "rap"], chip: "hiphopą" }),
  ent("disco", "disco", "disko", "m", { forms: ["disco music", "eighties music", "the eighties", "80s", "80s music", "the 80s", "music from the 80s"], chip: "disko", attrs: { mine: true } }),
  ent("blues", "blues", "bliuzas/bliuzo/bliuzui/bliuzą/bliuzu/bliuze", "m", { chip: "bliuzą" }),
  ent("folk", "folk | music", "liaudies | muzika/muzikos/muzikai/muziką/muzika/muzikoje", "f", { forms: ["folk"], chip: "liaudies muziką" }),
  ent("electronic", "electronic | music", "elektroninė/elektroninės/elektroninei/elektroninę/elektronine/elektroninėje | muzika/muzikos/muzikai/muziką/muzika/muzikoje", "f",
    { forms: ["electronic", "techno", "house music", "dance music"], chip: "elektroninę muziką" }),
];

// Where the partner went last summer (one per visit), plus Lithuania for the learner's questions.
const COUNTRIES: EntityDef[] = [
  ent("italy", "Italy", "Italija/Italijos/Italijai/Italiją/Italija/Italijoje", "f", { forms: ["rome", "italia"] }),
  ent("spain", "Spain", "Ispanija/Ispanijos/Ispanijai/Ispaniją/Ispanija/Ispanijoje", "f", { forms: ["barcelona", "madrid"] }),
  ent("greece", "Greece", "Graikija/Graikijos/Graikijai/Graikiją/Graikija/Graikijoje", "f", { forms: ["athens"] }),
  ent("france", "France", "Prancūzija/Prancūzijos/Prancūzijai/Prancūziją/Prancūzija/Prancūzijoje", "f", { forms: ["paris"] }),
  ent("lithuania", "Lithuania", "Lietuva/Lietuvos/Lietuvai/Lietuvą/Lietuva/Lietuvoje", "f", { forms: ["vilnius", "the baltics"] }),
];
const TRIP = ["italy", "spain", "greece", "france"];

// Plans for the next date: EN verb phrase + LT verb phrase (unit by unit).
const ACTIVITIES: EntityDef[] = [
  ent("coffee", "get | coffee", "išgerti | kavos", "m", { forms: ["grab coffee", "grab a coffee", "have coffee", "get a coffee", "go for coffee", "coffee", "a coffee"], chip: "išgerti kavos" }),
  ent("dinner", "have | dinner", "valgyti | vakarienę", "m", { forms: ["get dinner", "go out for dinner", "go to dinner", "grab dinner", "dinner"], chip: "vakarieniauti" }),
  ent("movie", "see | a | movie", "pažiūrėti | — | filmą", "m", { forms: ["watch a movie", "go to the movies", "see a film", "the movies", "a movie", "movies"], chip: "pažiūrėti filmą" }),
  ent("beach", "go | to | the | beach", "nuvažiuoti | į | — | paplūdimį", "m", { forms: ["the beach", "walk on the beach", "a walk on the beach"], chip: "nuvažiuoti į paplūdimį" }),
  ent("museum", "go | to | the | museum", "nueiti | į | — | muziejų", "m", { forms: ["the museum", "the art museum", "visit the museum"], chip: "nueiti į muziejų" }),
  ent("dancing", "go | dancing", "eiti | šokti", "m", { forms: ["dancing", "go out dancing"], chip: "eiti šokti" }),
];

const WDAYS: EntityDef[] = [
  ent("monday", "Monday", "pirmadienis/pirmadienio/pirmadieniui/pirmadienį/pirmadieniu/pirmadienyje", "m"),
  ent("tuesday", "Tuesday", "antradienis/antradienio/antradieniui/antradienį/antradieniu/antradienyje", "m"),
  ent("wednesday", "Wednesday", "trečiadienis/trečiadienio/trečiadieniui/trečiadienį/trečiadieniu/trečiadienyje", "m"),
  ent("thursday", "Thursday", "ketvirtadienis/ketvirtadienio/ketvirtadieniui/ketvirtadienį/ketvirtadieniu/ketvirtadienyje", "m"),
  ent("friday", "Friday", "penktadienis/penktadienio/penktadieniui/penktadienį/penktadieniu/penktadienyje", "m"),
  ent("saturday", "Saturday", "šeštadienis/šeštadienio/šeštadieniui/šeštadienį/šeštadieniu/šeštadienyje", "m"),
  ent("sunday", "Sunday", "sekmadienis/sekmadienio/sekmadieniui/sekmadienį/sekmadieniu/sekmadienyje", "m"),
  ent("tomorrow", "tomorrow", "rytoj", "m"),
];
const DAY_IDS = new Set(WDAYS.map((d) => d.id));

// Jobs and fields: recognised only (no Lithuanian echo, so no gendered job nouns are needed).
const JOBS = ("nurse teacher engineer programmer developer doctor driver builder cook chef waiter waitress server accountant manager " +
  "salesperson designer photographer mechanic electrician hairdresser student nanny cleaner farmer lawyer dentist pharmacist " +
  "artist musician writer journalist scientist translator caregiver secretary assistant receptionist cashier carpenter plumber " +
  "architect painter baker barista bartender consultant analyst therapist tailor").split(" ");
const JOB_PHRASES = ["software developer", "software engineer", "web developer", "web designer", "graphic designer", "it specialist", "data analyst",
  "project manager", "sales manager", "office manager", "store manager", "bus driver", "truck driver", "taxi driver", "construction worker",
  "social worker", "police officer", "flight attendant", "real estate agent", "sales assistant", "shop assistant", "care worker",
  "kindergarten teacher", "english teacher", "music teacher", "personal trainer", "fitness trainer", "hotel receptionist", "factory worker"];
const FIELDS = ["it", "sales", "marketing", "finance", "a hospital", "a restaurant", "a hotel", "a bank", "a school", "an office", "a factory",
  "construction", "healthcare", "education", "tourism", "logistics", "retail", "a store", "a shop", "a warehouse", "an it company", "a café", "a bakery"];

// ---------------------------------------------------------------------------
// Helpers

const toArr = (x: any) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const turnId = (c: Ctx) => ((c as any).conv?.history?.length ?? 0) + "|" + c.heard;
function once(c: Ctx, key: string): boolean {
  const k = key + "@" + turnId(c);
  const seen: string[] = (c.s.__once ||= []);
  if (seen.includes(k)) return false;
  seen.push(k);
  if (seen.length > 30) seen.shift();
  return true;
}
/** The goal is reached. Optional checklist items still open at this moment leave the list
 *  (their `when` checks goalMet), so a completed conversation never shows an unticked item. */
function win(c: Ctx) { c.s.goalMet = true; c.complete(); }
const partnerOf = (c: Ctx) => (c.player.datePartner === "sam" || c.player.datePartner === "emma"
  ? c.player.datePartner : c.player.gender === "m" ? "emma" : "sam");
const askedBack = (seg: Segment) => seg.tags.includes("askback");
/** "…and you?" anywhere in the utterance (a job answer may come in two pieces). */
const backAll = (c: Ctx) => /\b(and you|what about you|how about you|and yourself|what about yourself|how about yourself)\b/i.test(c.heard || "");
const topicAt = (c: Ctx) => TOPICS.find((tp) => c.step === tp || c.step === "topic_" + tp);
const sparkMoment = (c: Ctx) => {
  const topic = topicAt(c);
  return topic ? "topic_" + topic : c.step ?? "greeting";
};

const asked = (c: Ctx, id: string) => (c.s.asks?.[id] ?? 0) as number;
const bump = (c: Ctx, id: string) => { c.s.asks ||= {}; c.s.asks[id] = asked(c, id) + 1; };

/** The selected small-talk topics are answered or the pair has started saying goodbye. */
const topicsDone = (c: Ctx) => !!c.s.declined || !!c.s.wrapUp || ((c.s.topics || []) as string[]).every((tp) => !!c.s.ans?.[tp] || asked(c, tp) >= 2);

/** Any learner turn counts as having said hello. */
const hi = (c: Ctx) => { c.s.greeted = true; };

/** The learner has ordered something: talk about the check is no longer "too early". */
const ordered = (c: Ctx) => !!c.s.drink || c.s.replies.food_order !== undefined;
/** Who pays, agreed before the check came ("Let's split it" after the drinks): settled at the check. */
function settlePlan(c: Ctx) {
  c.s.checkDone = c.s.checkPlan;
  c.say(c.s.checkPlan === "split" ? "deal" : "thanks_pay");
}

/** The partner answers a topic about themselves. */
function tell(c: Ctx, topic: Topic) {
  if (c.s.told[topic]) return;
  c.s.told[topic] = true;
  c.s.toldTurn = turnId(c);
  if (topic === "job") c.say("own_job");
  else if (topic === "hobby") c.say("own_hobby");
  else if (topic === "travel") c.say("own_travel", { C: c.s.country });
  else c.say("own_music");
}

/** "Yes! Have you?", "Yes. And you?" at the travel question: the yes/no layer takes the answer and
 *  only the question back is left as a piece, so the answer is handled first. */
function travelYnFirst(c: Ctx) {
  if (c.step !== "travel" || c.s.ans.travel) return;
  const h = (c.heard || "").toLowerCase();
  const st = date.steps.find((x) => x.id === "travel");
  if (/^\W*(yes|yeah|yep|yup|of course)\b/.test(h)) { st?.yes?.(c); c.s.toldTurn = turnId(c); }
  else if (/^\W*(no|nope|never|not yet)\b/.test(h)) st?.no?.(c);
}

/** Learner asked a topic question first: answer, then ask back ("What about you?"). */
function askedAbout(c: Ctx, topic: Topic) {
  hi(c);
  if (topic === "travel") travelYnFirst(c);
  c.s.lastTopic = topic;
  if (topicAt(c) === topic) spark(c, "topic_" + topic);
  const already = c.s.told[topic];
  if (already && c.s.toldTurn !== turnId(c)) c.say("told_you");
  tell(c, topic);
  if (!c.s.ans[topic]) { c.s.askBackShort = topic; c.ask(topic); }
}

/** The learner answered a topic: react (the caller says the reaction line), then tell ours if asked back. */
function answered(c: Ctx, topic: Topic) {
  hi(c);
  c.s.ans[topic] = true;
  c.s.lastTopic = topic;
  if (topicAt(c) === topic && (backAll(c) || topic === "travel" && /\b(have|did) you\b/i.test(c.heard))) spark(c, "topic_" + topic);
}
function afterReaction(c: Ctx, topic: Topic, seg: Segment | null) {
  if (seg && askedBack(seg)) tell(c, topic);
}

// New exchanges. Each reply has its own contextual intent, reaction and hint credit.

const PASS = ["Pass", "I'd rather skip", "Can we skip it", "I'd rather not answer"];
const TOPICS = ["job", "hobby", "travel", "music"] as const;
type Topic = typeof TOPICS[number];
const MISHAPS = ["spill", "wrong", "phone"] as const;
const SPICY = ["spicy_red_flag", "spicy_first_move", "spicy_tomorrow_text", "spicy_romantic_gesture"] as const;
const LIGHTNING = ["lightning_contact", "lightning_sound", "lightning_length"] as const;

const suggestHint = (hint: string): Suggestion => ({ hint, lt: eveningHints[hint].lt });

function spark(c: Ctx, moment: string) {
  if (c.s.ending || c.s.wrapUp) return;
  const earned: string[] = c.s.sparkMoments;
  if (!earned.includes(moment)) {
    earned.push(moment);
    c.s.spark++;
  }
}

function draw<T>(c: Ctx, pool: readonly T[], count: number): T[] {
  const left = [...pool];
  return Array.from({ length: count }, () => left.splice(Math.floor(c.rng() * left.length), 1)[0]);
}

function activeEvening(c: Ctx) {
  return !c.s.wrapUp && !c.s.declined;
}

const eveningIntents: Record<string, IntentDef> = {};
const eveningHandlers: Record<string, Handler> = {};
const eveningTests: NluTest[] = [];
const eveningAuto: Record<string, string> = {};

type Reply = {
  id: string;
  phrases: string[];
  line?: string;
  hintItem?: string;
  spark?: boolean;
};

interface Exchange {
  id: string;
  prompt: string | ((c: Ctx) => void);
  hint?: string;
  suggestions?: Suggestion[];
  replies: Reply[];
  auto?: string;
  sparkMoment?: string;
  askBack?: boolean;
  when?: (c: Ctx) => boolean;
  yes?: string;
  no?: string;
  silence?: string;
  after?: (c: Ctx, reply: string) => void;
}

const questionBack = ["And you", "What about you", "How about you", "And yourself"];
const noReply = ["No thanks", "I'm good", "That's okay, thanks", "I'd rather not"];

function patterns(phrases: string[]) {
  return [...new Set(phrases.flatMap((phrase) => normalizedVariants(phrase, true).map((v) => v.join(" "))))];
}

function exchange({ id, prompt, hint, suggestions, replies, auto, sparkMoment = id,
  askBack = sparkMoment.startsWith("topic_") || id.startsWith("lightning_"), when = activeEvening, yes, no, silence, after }: Exchange): StepDef {
  const answer = (c: Ctx, reply: Reply) => {
    if (c.step !== id || c.s.replies[id] !== undefined) return;
    c.s.replies[id] = reply.id;
    if (reply.spark || askBack && backAll(c)) spark(c, sparkMoment);
    if (reply.line) c.say(reply.line);
    after?.(c, reply.id);
  };
  const expects = replies.map((reply) => {
    const intent = `${id}_${reply.id}_ctx`;
    const item = hint && eveningHints[hint].items.find((i) => i.id === reply.hintItem);
    const examples = [...new Set(item ? [item.s.en.replaceAll(" | ", " "), ...reply.phrases] : reply.phrases)];
    const tag = item ? ` #h:${item.id}` : "";
    eveningIntents[intent] = {
      patterns: patterns(examples).map((p) =>
        askBack && reply.id !== "back" ? `${p} [@ab]${tag}` : p + tag),
    };
    eveningHandlers[intent] = (c) => answer(c, reply);
    eveningTests.push(...examples.map((say) => ({ say, intent, step: id })));
    return intent;
  });
  if (auto) eveningAuto[id] = auto;
  else {
    const first = replies[0];
    eveningAuto[id] = first.hintItem && hint
      ? eveningHints[hint].items.find((i) => i.id === first.hintItem)!.s.en.replaceAll(" | ", " ")
      : first.phrases[0];
  }
  const noAnswer = replies.find((r) => r.id === no);
  const yesAnswer = replies.find((r) => r.id === yes);
  const silenceAnswer = replies.find((r) => r.id === silence);
  return {
    id, when, expects,
    done: (c) => c.s.replies[id] !== undefined,
    ask: (c) => typeof prompt === "string" ? c.say(prompt) : prompt(c),
    suggest: suggestions ?? (hint ? [suggestHint(hint)] : []),
    yes: yesAnswer && ((c) => answer(c, yesAnswer)),
    no: noAnswer && ((c) => answer(c, noAnswer)),
    onSilence: silenceAnswer && ((c) => answer(c, silenceAnswer)),
  };
}

function contextReply(intent: string, steps: string[], phrases: string[], hints: [string, string][]) {
  const tagged = hints.map(([group, id]) => [eveningHints[group].items.find((item) => item.id === id)!.s.en.replaceAll(" | ", " "), id]);
  eveningIntents[intent] = {
    patterns: [...tagged.flatMap(([text, id]) => patterns([text]).map((pattern) => pattern + " #h:" + id)), ...patterns(phrases)],
  };
  for (const step of steps) for (const say of [...phrases, ...tagged.map(([text]) => text)]) eveningTests.push({ step, say, intent });
}

const reply = (id: string, hintItem: string | undefined, line: string | undefined, phrases: string[], earnsSpark = false): Reply => ({
  id, hintItem, line, phrases, spark: earnsSpark,
});

const firstImpression = [
  exchange({
    id: "first_impression", prompt: "mh_first_online", hint: "first_reply",
    replies: [
      reply("normal", "fi_normal", "mh_first_normal", ["Am I normal", "Do I look normal to you", "You think I'm normal"]),
      reply("tease", "fi_tease", "mh_first_tease", ["So are you", "You're suspicious too", "You seem a little suspicious yourself"]),
      reply("glad", "fi_glad", "mh_first_glad", ["I'm glad I'm here", "Glad to finally meet you", "I'm happy we met"]),
    ],
  }),
  exchange({
    id: "first_lou", prompt: (c) => {
      if (!c.s.louBeats.includes("seed")) louBeat(c, "mh_first_lou", "seed");
      else c.say("mh_first_lou");
    }, hint: "lou_reply",
    replies: [
      reply("likes", "fi_likes", "mh_lou_likes", ["Does Lou like treats", "What does your cat like", "What is Lou's favorite thing"]),
      reply("treats", "fi_treats", "mh_lou_treats", ["Can I bribe Lou", "I'll bring treats", "What if I bring tuna"]),
      reply("chances", "fi_chances", "mh_lou_chances", ["I think I have a chance", "I've got a chance", "I think Lou will like me"]),
    ],
  }),
];

const dishes: [string, string | undefined, string, string[]][] = [
  ["chowder", "fd_chowder", "mh_food_chowder", ["Chowder please", "Can I get the chowder", "Could I get the chowder", "Clam chowder for me"]],
  ["lobster", "fd_lobster", "mh_food_lobster", ["I'll get the lobster roll", "The lobster roll sounds good", "I'd like a lobster roll"]],
  ["fish", "fd_fish", "mh_food_fries", ["Fish and chips", "I'll have fish and chips", "The fish and chips for me"]],
  ["cod", undefined, "mh_food_decisive", ["Baked cod", "I'll have the cod", "I'd like baked cod"]],
  ["scallops", undefined, "mh_food_decisive", ["I'll have the scallops", "Seared scallops please", "The scallops for me"]],
  ["crab", undefined, "mh_food_decisive", ["Crab cakes please", "I'll take the crab cakes", "The crab cakes sound good"]],
  ["squash", undefined, "mh_food_decisive", ["I'd like the roasted squash", "Roasted squash for me", "Can I get the squash"]],
];

const food = [
  exchange({
    id: "food_order", prompt: "mh_food_ask", hint: "food",
    replies: dishes.map(([id, item, line, phrases]) => reply(id, item, line, phrases)),
  }),
  exchange({
    id: "share_starter", prompt: (c) => {
      c.say("mh_food_cod");
      if (!c.s.topics.includes("hobby")) louBeat(c, "mh_lou_kitchen");
      c.say("mh_food_share");
    }, hint: "share_starter",
    replies: [
      reply("yes", "fd_share", "mh_food_yes", ["Let's share", "Yes, please", "I'd love to split the clams"]),
      reply("no", "fd_skip", "mh_food_no", [...noReply, "Just the main", "No starter for me", "I don't want a starter", "Let's not split them"]),
    ],
    yes: "yes", no: "no",
  }),
];

const topicReplies: Record<Topic, Reply[]> = {
  job: [
    reply("breakup", "bt_bad_song", "mh_topic_job_breakup", ["A sad song", "A song about breaking up", "Something really sad"]),
    reply("birthday", "bt_birthday", "mh_topic_job_birthday", ["Happy Birthday", "We Wish You a Merry Christmas", "The birthday song"]),
    reply("back", "bt_your_song", "mh_topic_job_back", [...questionBack, "What song would you pick", "What would you play"], true),
  ],
  hobby: [
    reply("home", "bt_take_home", "mh_topic_hobby_home", ["I'd take the leftovers", "I'll take some home", "I'd save them for lunch"]),
    reply("seconds", "bt_seconds", "mh_topic_hobby_seconds", ["I'd eat more", "I'd go back for seconds", "I'd have another plate"]),
    reply("back", "bt_what_cook", "mh_topic_hobby_back", [...questionBack, "What are you cooking", "What would you make"], true),
  ],
  travel: [
    reply("snacks", "bt_snacks", "mh_topic_travel_snacks", ["Snacks", "I'd bring home snacks", "More snacks"]),
    reply("photos", "bt_photos", "mh_topic_travel_photos", ["Photos", "I'd take pictures", "Lots of pictures"]),
    reply("souvenir", "bt_souvenir", "mh_topic_travel_souvenir", ["A bad souvenir", "A silly souvenir", "A tacky magnet"]),
    reply("back", undefined, "mh_topic_travel_snacks", [...questionBack, "What would you take home", "What else would you bring"], true),
  ],
  music: [
    reply("disco", "bt_disco", "mh_topic_music_disco", ["Disco", "I vote for disco", "Let's put on disco"]),
    reply("jazz", "bt_jazz", "mh_topic_music_jazz", ["Jazz", "I'd pick jazz", "I'd rather listen to jazz"]),
    reply("back", undefined, "own_music", [...questionBack, "What would you put on", "What do you pick"], true),
  ],
};

const topicFollowups = Object.fromEntries(TOPICS.map((topic) => [topic, exchange({
  id: `topic_${topic}`, hint: `mh_topic_${topic}_reply`,
  prompt: (c) => c.say(`mh_topic_${topic}`, topic === "travel" ? { C: c.s.country } : undefined),
  when: (c) => activeEvening(c) && c.s.topics.includes(topic),
  replies: topicReplies[topic],
  after: topic === "hobby" ? (c) => louBeat(c, "mh_lou_kitchen") : undefined,
})])) as Record<Topic, StepDef>;

const lightning = [
  exchange({
    id: "lightning_contact", prompt: "mh_light_contact", hint: "mh_light_contact_reply",
    replies: [
      reply("text", "bl_text", "mh_light_text", ["Text", "A goodnight text", "I'd rather get a text", "Text me"]),
      reply("call", "bl_call", "mh_light_call", ["Call", "A phone call", "I'd rather call", "Call me"]),
      reply("both", undefined, "mh_light_contact_both", ["Both", "I like both", "Text and call", "Both are good"]),
      reply("back", undefined, "mh_light_contact_both", questionBack, true),
      reply("pass", undefined, "mh_red_pass", ["I don't want to call", "I don't want a call", "I'd rather not call", "I don't want to text", ...PASS]),
    ],
    when: (c) => activeEvening(c) && c.s.quick && c.s.lightning.includes("lightning_contact"),
  }),
  exchange({
    id: "lightning_sound", prompt: "mh_light_sound", hint: "mh_light_sound_reply",
    replies: [
      reply("rain", "bl_rain", "mh_light_rain", ["Rain", "The sound of rain", "I'd choose rain"]),
      reply("waves", "bl_waves", "mh_light_waves", ["Waves", "I'd pick the waves", "The ocean waves"]),
      reply("both", undefined, "mh_light_sound_both", ["Both", "I like both", "Rain and waves", "I'd take both"]),
      reply("back", undefined, "mh_light_sound_both", questionBack, true),
    ],
    when: (c) => activeEvening(c) && c.s.quick && c.s.lightning.includes("lightning_sound"),
  }),
  exchange({
    id: "lightning_length", prompt: "mh_light_length", hint: "mh_light_length_reply",
    replies: [
      reply("long", "bl_long", "mh_light_long", ["A long date", "One long one", "I'd choose one long date"]),
      reply("short", "bl_short", "mh_light_short", ["Two short dates", "I'd pick two dates", "Two shorter dates"]),
      reply("both", undefined, "mh_light_length_both", ["Both", "I like both", "Both sound good", "I'll take both"]),
      reply("back", undefined, "mh_light_length_both", questionBack, true),
    ],
    when: (c) => activeEvening(c) && c.s.quick && c.s.lightning.includes("lightning_length"),
  }),
];

const mishaps = [
  exchange({
    id: "mishap_spill", prompt: "mh_spill_open", hint: "spill_help", sparkMoment: "mishap",
    when: (c) => activeEvening(c) && c.s.mishap === "spill",
    replies: [
      reply("kind", "sf_napkin", "mh_spill_kind", ["Need a napkin", "It's only water", "Here, use my napkin"], true),
      reply("funny", "sf_water", "mh_spill_funny", ["At least it wasn't wine", "Good thing it was water", "So much for looking cool"]),
      reply("practical", "sf_plates", "mh_spill_practical", ["Let me move the plates", "I'll grab a napkin", "I'll help clean it up"], true),
    ],
  }),
  exchange({
    id: "spill_retry", prompt: "mh_spill_retry", hint: "spill_retry", sparkMoment: "mishap",
    when: (c) => activeEvening(c) && c.s.mishap === "spill",
    replies: [
      reply("hands", "sf_hands", "mh_spill_both", ["Two hands", "Try both hands", "Hold it with two hands"]),
      reply("hold", "sf_hold", "mh_spill_hold", ["Let me hold it", "I can hold the glass", "I can hold the glass for you", "I'll hold it for you"], true),
    ],
    yes: "hands",
  }),
  exchange({
    id: "mishap_wrong", prompt: "mh_wrong_salad", hint: "mh_wrong_reply", sparkMoment: "mishap",
    when: (c) => activeEvening(c) && c.s.mishap === "wrong",
    replies: [
      reply("kind", "bw_offer", "mh_wrong_kind", ["Try some of mine", "You can have some of my food", "We can share my plate"], true),
      reply("funny", "bw_swim", "mh_wrong_swim", ["It got away", "Maybe the fish escaped", "The cod must have swum away", "The cod must've swum away"]),
      reply("server", "bw_server", "mh_wrong_server", ["Ask the waiter", "I'll call the server", "Let's tell the waiter"], true),
    ],
  }),
  exchange({
    id: "wrong_taste", prompt: "mh_wrong_fixed", hint: "mh_wrong_taste",
    when: (c) => activeEvening(c) && c.s.mishap === "wrong",
    replies: [
      reply("yes", "bw_taste", "mh_wrong_share", ["Sure, I'll try it", "I'd love a bite", "I'll try some"]),
      reply("no", "bw_no", "mh_wrong_no", [...noReply, "I'll pass on the fish", "I don't want a bite"]),
    ],
    yes: "yes", no: "no",
  }),
  exchange({
    id: "mishap_phone", prompt: (c) => {
      if (!c.s.louBeats.includes("camera")) {
        c.event("phone-buzz", { afterMs: 800 });
        louBeat(c, "mh_phone_buzz", "camera");
      } else c.say("mh_phone_buzz");
    }, hint: "mh_phone_reply", sparkMoment: "mishap",
    when: (c) => activeEvening(c) && c.s.mishap === "phone",
    replies: [
      reply("kind", "bp_ok", "mh_phone_kind", ["Is everything okay", "Is your cat all right", "Is Lou doing okay"], true),
      reply("joke", "bp_trouble", "mh_phone_trouble", ["Is Lou mad", "Am I in Lou's bad books", "Is Lou watching us"]),
      reply("check", "bp_check", "mh_phone_check", ["Check your phone", "Go ahead and look", "Take a look, it's fine"], true),
    ],
  }),
  exchange({
    id: "phone_resume", prompt: "mh_phone_resume", hint: "mh_phone_resume_reply", sparkMoment: "mishap",
    when: (c) => activeEvening(c) && c.s.mishap === "phone",
    replies: [
      reply("mutual", "bp_mutual", "mh_phone_mutual", ["Me too", "I enjoy talking to you", "I like chatting with you too"], true),
      reply("lou", "bp_final", "mh_phone_final", ["What does Lou think", "Does Lou get the final say", "What did Lou decide"]),
    ],
  }),
];

const pause = exchange({
  id: "awkward_pause", prompt: (c) => {
    if (!c.s.pauseShown) {
      c.s.pauseShown = true;
      c.event("dialogue-pause", { ms: 950 });
    }
    c.say("mh_pause_open");
  }, hint: "pause_rescue",
  replies: [
    reply("cook", "pa_ask", "mh_pause_cook", ["What's your best dish", "What do you like to cook", "What's your favorite thing to cook"], true),
    reply("compliment", "pa_laugh", "mh_pause_compliment", ["You have a great laugh", "Your laugh is really cute", "I love your laugh"], true),
    reply("secret", "pa_secret", "mh_pause_secret", ["I practiced my hello", "I rehearsed my greeting", "I practiced what I'd say"], true),
    reply("pass", undefined, "mh_pause_self", [...PASS, "I don't know what to say", "You go first", "I don't know", "I'm not sure what to say"]),
  ],
  no: "pass", silence: "pass",
});

const spicyQuestion = (id: typeof SPICY[number], ask: string, own: string, hint: string, replies: Reply[]) =>
  exchange({
    id, prompt: (c) => { c.say(ask); c.say(own); }, hint, replies, no: "pass",
    when: (c) => activeEvening(c) && c.s.spicy.includes(id),
  });

const spicy = [
  spicyQuestion("spicy_red_flag", "mh_red_ask", "mh_red_own", "red_reply", [
    reply("jealous", "rf_jealous", "mh_red_jealous", ["I can be jealous", "Sometimes I get jealous", "I get jealous easily"], true),
    reply("text", "rf_text", "mh_red_text", ["I reply slowly", "I'm bad at texting back", "I take a long time to reply"], true),
    reply("other", undefined, "mh_red_jealous", ["I don't get jealous", "I'm always late", "I talk too much", "I work too much"], true),
    reply("pass", "rf_pass", "mh_red_pass", [...PASS, "I don't have an ex", "I've never dated anyone", "I don't know"]),
  ]),
  spicyQuestion("spicy_first_move", "mh_sp_move_ask", "mh_sp_move_own", "mh_sp_move_reply", [
    reply("first", "bm_first", "mh_sp_move_yes", ["I do", "I make the first move", "I usually ask first"], true),
    reply("sign", "bm_sign", "mh_sp_move_sign", ["I usually wait", "They do", "I let them ask first", "I don't make the first move"], true),
    reply("depends", "bm_depends", "mh_sp_move_depends", ["It depends", "Depends on the person", "Sometimes me, sometimes them"]),
    reply("pass", undefined, "mh_red_pass", [...PASS, "I'd like to skip that", "Skip this question"]),
  ]),
  spicyQuestion("spicy_tomorrow_text", "mh_sp_text_ask", "mh_sp_text_own", "mh_sp_text_reply", [
    reply("think", "bx_think", "mh_sp_text_think", ["Thinking of you", "I'm thinking about you", "Can't stop thinking about you"], true),
    reply("jokes", "bx_jokes", "mh_sp_text_jokes", ["I miss you", "You made me laugh", "I miss your laugh"], true),
    reply("other", undefined, "mh_sp_text_think", ["I had a great time", "I want to see you again", "Can we do this again", "I wish you were here"], true),
    reply("pass", "bx_secret", "mh_sp_text_pass", [...PASS, "That's a secret", "I'm keeping that to myself"]),
  ]),
  spicyQuestion("spicy_romantic_gesture", "mh_sp_romance_ask", "mh_sp_romance_own", "mh_sp_romance_reply", [
    reply("letter", "br_letter", "mh_sp_romance_letter", ["A love letter", "I sent them a love letter", "I wrote a letter to someone I loved"], true),
    reply("plans", "br_plans", "mh_sp_romance_plans", ["I changed my plans for someone", "I cleared my evening for them", "I took a day off to see someone"], true),
    reply("pass", "br_pass", "mh_sp_romance_pass", [...PASS, "I can't think of one", "I'll pass", "I don't know"]),
  ]),
];

const lookingFor = exchange({
  id: "looking_for", prompt: "mh_intent_ask", hint: "mh_intent_reply", askBack: true,
  suggestions: [suggestHint("mh_intent_reply"), { lt: "Paklausti to paties", hint: "ask_back" }],
  replies: [
    reply("serious", "il_serious", "mh_intent_serious", ["Something serious", "I want a relationship", "I'm looking for a serious relationship", "I want something real", "A long-term relationship"]),
    reply("open", "il_see", "mh_intent_see", ["See what happens", "I'm open to seeing what happens", "I'm taking it one day at a time"]),
    reply("casual", "il_fun", "mh_intent_casual", ["Nothing serious", "I'm not looking for anything serious", "I don't really want anything serious", "Just something fun", "I'd just want something fun", "I'm not looking for something serious", "I want to keep it casual", "I just want something casual", "Just for fun"]),
    reply("unsure", "il_unsure", "mh_intent_unsure", ["I'm not sure", "I'm not sure yet", "I haven't decided"]),
  ],
  auto: "Let's see where it goes",
  after: (c, id) => { c.s.lookingFor = id; },
});

const dessert = exchange({
  id: "dessert", hint: "mh_dessert_reply",
  prompt: (c) => {
    c.s.dessertOffer ??= c.pick([0, 1, 2]);
    c.say("mh_dessert_offer", {}, c.s.dessertOffer);
  },
  replies: [
    reply("share", "jd_spoons", "mh_dessert_spoons", ["Two spoons", "Let's share", "Yes, let's split it", "Let's share a dessert", "I want to share", "We can split dessert", "Let's split dessert"], true),
    reply("own", "jd_own", "mh_dessert_own", ["I'd like my own", "I'll have my own", "I'll have my own dessert", "Just one for me", "Separate desserts", "I don't want to share"]),
    reply("no", "jd_full", "mh_dessert_full", [...noReply, "I'm full", "I don't want dessert", "No dessert for me"]),
  ],
  yes: "share", no: "no", auto: "Two spoons",
  after: (c, id) => { c.s.dessert = id; },
});

const MOVES = ["rock", "paper", "scissors"] as const;
type Move = typeof MOVES[number];
const BEATS: Record<Move, Move> = { rock: "scissors", paper: "rock", scissors: "paper" };
const REVEAL: Record<Move, string> = { rock: "mh_check_pick_rock", paper: "mh_check_pick_paper", scissors: "mh_check_pick_scissors" };
const checkGame = exchange({
  id: "check_throw", hint: "mh_check_throw",
  prompt: (c) => {
    if (!c.s.checkGamePrompted) { c.s.checkGamePrompted = true; c.say("mh_check_game"); }
  },
  when: (c) => !!c.s.checkGame && !c.s.checkTied && !c.s.checkDone && !c.s.declined,
  replies: MOVES.map((move) => reply(move, `kc_${move}`, undefined, [`I pick ${move}`, `I'll go with ${move}`, `${move} for me`])),
  after: (c, id) => {
    const move = id as Move;
    const partner = (c.s.checkMove ?? c.pick(MOVES)) as Move;
    c.s.checkMove = undefined;
    c.s.checkThrow = { learner: move, partner };
    spark(c, "check");
    c.say(REVEAL[partner]);
    if (move === partner) {
      c.s.checkTied = true;
      c.s.checkDraws = (c.s.checkDraws ?? 0) + 1;
      return;
    }
    const won = BEATS[move] === partner;
    c.say(won ? "mh_check_win" : "mh_check_lose");
    c.s.checkResult = won ? "partner" : "learner";
    c.s.checkDone = c.s.checkResult;
  },
});

const checkTie = exchange({
  id: "check_tie", prompt: "mh_check_tie", hint: "mh_check_tie_reply",
  when: (c) => !!c.s.checkTied && !c.s.checkDone && !c.s.declined,
  replies: [
    reply("again", "kc_again", "mh_check_again", ["Again", "One more round", "Let's try again"]),
    reply("split", "kc_tie_split", undefined, ["Let's split it", "Let's split the check", "Half each", "We can split"]),
  ],
  yes: "again", no: "split",
  after: (c, id) => {
    c.s.checkTied = false;
    if (id === "split") settleNegotiation(c, "split");
  },
});

const PLAY_CHECK = ["Rock paper scissors", "Let's play rock paper scissors", "Rock paper scissors for the check", "How about rock paper scissors"];
contextReply("check_pay_ctx", ["check_negotiation", "check_counter"], ["No, let me pay", "I'm paying this time", "No, I've got this"], [
  ["mh_check_open_reply", "kc_insist"], ["mh_check_counter_reply", "kc_pay"],
]);
contextReply("check_split_ctx", ["check_negotiation", "check_counter"], ["Let's split", "We can go half and half", "I'll pay my half"], [
  ["mh_check_open_reply", "kc_split"], ["mh_check_counter_reply", "kc_half"],
]);
contextReply("check_accept_ctx", ["check_negotiation", "check_counter"], ["Thanks, that's really sweet", "If you want to pay", "If you want to pay, go ahead", "Go ahead, it's your treat"], [
  ["mh_check_open_reply", "kc_accept"], ["mh_check_counter_reply", "kc_let"],
]);
contextReply("outside_jacket_ctx", ["outside"], ["Want my jacket", "Would you like my jacket", "Here, you can wear my jacket"], [["mh_out_reply", "ol_jacket"]]);
contextReply("outside_walk_ctx", ["outside"], ["I'll walk you home", "Want me to walk you home", "I'll walk with you"], [["mh_out_reply", "ol_walk_home"]]);
contextReply("end_wait_ask_ctx", ["again_wait"], ["Want to go out again", "I'd like to see you again", "Can we do this again"], [["mh_end_wait_reply", "me_ask"]]);
contextReply("check_game_ctx", ["check_negotiation", "check_counter"], PLAY_CHECK, [
  ["mh_check_open_reply", "kc_game"], ["mh_check_counter_reply", "kc_throw"],
]);
contextReply("lou_fun_ctx", ["check_negotiation"], ["Say hi to Lou", "Put in a good word", "Tell Lou I'm nice", "Does Lou approve", "Ask Lou for me"], [
  ["mh_lou_play", "rl_lou_word"], ["mh_lou_play", "rl_lou_vote"],
]);
contextReply("end_jazz_yes_ctx", ["again"], ["I'd love to", "Save me a seat", "Jazz sounds good", "Yes, when is it", "What night is the jazz"], [
  ["mh_end_jazz_reply", "me_seat"], ["mh_end_jazz_reply", "me_when"],
]);
contextReply("end_wait_thanks_ctx", ["again_wait"], ["Thanks", "Thank you", "Thanks for a great evening", "Thanks for the evening"], [["mh_end_wait_reply", "me_thanks"]]);
contextReply("end_coffee_yes_ctx", ["again_coffee"], ["Yes to coffee", "I'd love coffee", "Let's get coffee", "I'd love that", "Yes, I'd like that"], [
  ["mh_end_coffee_reply", "me_coffee"],
]);
contextReply("end_coffee_later_ctx", ["again_coffee", "day"], ["I'd like to think about it", "I need some time to think", "Can I let you know"], [
  ["mh_end_coffee_reply", "me_think"],
]);
contextReply("end_decline_ctx", ["again", "again_wait", "again_coffee", "day"], ["No thanks", "No, but thanks", "I'd rather pass", "Let's just leave it here", "I don't want another date"], [
  ["mh_end_jazz_reply", "me_jazz_no"], ["mh_end_wait_reply", "me_wait_no"], ["mh_end_coffee_reply", "me_coffee_no"],
  ["mh_end_decline_reply", "me_no"], ["mh_end_decline_reply", "me_leave"],
]);

contextReply("end_coffee_no_ctx", ["again_coffee"], ["I don't want coffee", "No coffee for me", "I'd rather not get coffee"], []);

const outside = exchange({
  id: "outside", prompt: "mh_out_wind", hint: "mh_out_reply",
  replies: [
    reply("linger", "ol_short_walk", "mh_out_linger", ["Walk with me", "Want to walk a little", "Let's take a short walk"]),
    reply("fine", "ol_fine", "mh_out_fine", [...noReply, "I'm okay here", "I'm fine"]),
    reply("leave", undefined, undefined, ["I'm heading home", "I'm going home now", "I'd better head home"]),
  ],
  auto: "Let's walk a little", no: "fine",
  after: (c, id) => { if (id === "leave") closeWithoutBooking(c); },
});

for (const [step, say, positive] of [
  ["food_order", "I don't want the lobster roll", "food_order_lobster_ctx"],
  ["lightning_sound", "Not rain", "lightning_sound_rain_ctx"],
  ["lightning_length", "I don't want two short dates", "lightning_length_short_ctx"],
  ["awkward_pause", "I don't like your laugh", "awkward_pause_compliment_ctx"],
  ["spicy_tomorrow_text", "I don't miss your jokes", "spicy_tomorrow_text_jokes_ctx"],
  ["spicy_romantic_gesture", "I didn't write a love letter", "spicy_romantic_gesture_letter_ctx"],
  ["check_negotiation", "I don't want to play rock paper scissors", "check_game_ctx"],
  ["check_throw", "Not scissors", "check_throw_scissors_ctx"],
]) eveningTests.push({ step, say, intent: "none", not: [positive] });

eveningTests.push(
  { step: "lightning_contact", say: "I don't want a call", intent: "lightning_contact_pass_ctx", not: ["lightning_contact_call_ctx"] },
  { step: "lightning_contact", say: "I don't want to call", intent: "lightning_contact_pass_ctx", not: ["lightning_contact_call_ctx", "decline_again"] },
  { step: "spicy_red_flag", say: "I don't get jealous", intent: "spicy_red_flag_other_ctx", not: ["spicy_red_flag_jealous_ctx"] },
  { step: "share_starter", say: "Let's not split them", intent: "share_starter_no_ctx", not: ["share_starter_yes_ctx"] },
  { step: "wrong_taste", say: "I don't want a bite", intent: "wrong_taste_no_ctx", not: ["wrong_taste_yes_ctx"] },
  { step: "looking_for", say: "I'm not looking for anything serious", intent: "looking_for_casual_ctx", not: ["looking_for_serious_ctx", "no_date_ctx"] },
  { step: "dessert", say: "I don't want to share", intent: "dessert_own_ctx", not: ["dessert_share_ctx"] },
  { step: "dessert", say: "I don't want dessert", intent: "dessert_no_ctx", not: ["dessert_share_ctx"] },
);

// Automatic answers the simulation uses for the partner's optional questions.
/** "I don't want to see you again" (decline_again): a no to the date, not to the day offered. */
const NO_DATE = /\b(see you again|meet again|go out again|(a )?good idea|(a )?(good )?match|compatible)\b/i;
/** "That's okay, thanks" / "I'm fine, thanks" to an offer: a polite no (the engine hears "that's okay" as a yes). */
const POLITE_NO = /\b(that'?s|that is|it'?s|it is)\s+(ok|okay|fine|all right|alright)\b|\bi'?m\s+(fine|good|ok|okay)\b|\bi am\s+(fine|good|ok|okay)\b|\bno need\b/i;

const AUTO: Record<string, string> = {
  ...eveningAuto,
  drinks: "A glass of white wine, please", job: "I'm a nurse. And you?", hobby: "I love cooking. What about you?",
  travel: "No, never. But I'd love to go!", music: "Mostly jazz. And you?",
  check: "Let's split it", check_negotiation: "No, I insist.", check_counter: "Rock, paper, scissors?",
  check_tie: "Let's just split it.", check_result: "Okay",
  looking_reply: "Let's see where it goes", looking_vulnerable: "I'm a little nervous too.",
  again: "Yes, save me a seat.", again_wait: "Can I see you again?", again_coffee: "Coffee sounds good.",
  nice: "I had a really nice time too.",
  like_job: "Yes, I love it", cold: "Here, take my jacket", closing: "I will! Good night!", qf: "Both!", qf2: "Both!",
  day: "Sure, Sunday works!",
};

const FRIENDLY_AUTO = {
  ...AUTO,
  greet_late: "No worries. You look great!", greet_early: "You look great too!", greet_meet: "Nice to meet you. You look great!",
  drinks: "A glass of water for me. And you?", awkward_pause: "I like your laugh",
  looking_for: "I'm looking for something serious.",
};
const PASSIVE_AUTO = {
  ...AUTO,
  greet_late: "No worries.", greet_early: "Nice to meet you.", greet_meet: "Nice to meet you.",
  drinks: "I'm fine, thanks.", job: "I'm a nurse", hobby: "I love cooking", music: "Mostly jazz",
  mishap_spill: "And that's just the water", spill_retry: "Use both hands",
  mishap_wrong: "Maybe it swam away", wrong_taste: "No, but thanks.",
  mishap_phone: "Am I in trouble?", phone_resume: "What does Lou think?",
  awkward_pause: "I don't know what to say",
  spicy_red_flag: "I'd rather skip", spicy_first_move: "I'd rather skip", spicy_tomorrow_text: "I'd rather skip", spicy_romantic_gesture: "I'd rather skip",
  dessert: "I'm full, thanks.", check_negotiation: "Okay, you can pay.",
  cold: "No, thanks.", outside: "I'm fine, thanks.",
};

// ---------------------------------------------------------------------------
// Handlers

const H: Record<string, Handler> = {
  ...eveningHandlers,
  intro_ctx(c) { hi(c); },
  voc(c) { hi(c); },
  g_hello(c) { if (!c.s.greeted) { hi(c); return; } GLOBAL_HANDLERS.g_hello(c as any, {}); },
  g_howareyou(c, slots) { hi(c); GLOBAL_HANDLERS.g_howareyou(c as any, slots); },
  no_hobby(c, _slots, seg) { answered(c, "hobby"); if (once(c, "react")) { c.say("busy_life"); afterReaction(c, "hobby", seg); } },
  no_music(c, _slots, seg) { answered(c, "music"); if (once(c, "react")) { c.say("no_music_react"); afterReaction(c, "music", seg); } },
  greet_back(c) {
    hi(c);
    if (c.s.opening === "late" && !c.s.lateOk) { c.s.lateOk = true; }
  },
  sorry_late(c) {
    hi(c);
    if (once(c, "late")) c.say(c.s.opening === "late" ? "you_are_fine" : "just_got_here");
  },
  reassure(c) {
    hi(c);
    if (c.s.opening === "late" && !c.s.lateOk) { c.s.lateOk = true; if (once(c, "phew")) c.say("phew"); }
  },
  compliment(c) {
    hi(c);
    if (!once(c, "compliment")) return;
    spark(c, sparkMoment(c));
    if (c.step === "awkward_pause") c.s.replies.awkward_pause ??= "compliment";
    if (c.step === "first_impression") c.s.replies.first_impression ??= "compliment";
    if (c.s.complimented && !c.s.complimentBack) { c.s.complimentBack = true; c.say("aw"); return; }
    c.s.gotCompliment = true;
    c.say("thanks_compliment");
  },
  you_too(c) {
    hi(c);
    if (c.s.__finished) { c.s.textOk = true; return; }
    if (c.s.complimented && !c.s.complimentBack) { spark(c, "greeting"); c.s.complimentBack = true; c.say("aw"); }
  },
  view(c) { hi(c); if (once(c, "view")) c.say("view"); },
  come_here_often(c) { hi(c); c.say("not_often"); },
  // drinks
  drink_ans(c, slots) {
    hi(c);
    const d = toArr(slots.drink)[0] ?? (c.s.sameDrink ? "white_wine" : undefined);
    c.s.drink = d || "white_wine";
    if (c.step === "drinks" && backAll(c)) {
      spark(c, "drinks");
      if (!c.s.toldDrink) { c.s.toldDrink = true; c.say("own_drink"); }
    }
    if (!once(c, "drink")) return;
    c.say(c.s.drink === "white_wine" && c.s.toldDrink ? "same_drink" : "good_choice");
  },
  me_too_ctx(c, slots, seg) {
    if (c.step === "drinks") { H.same_drink_ans(c, slots, seg); return; }
    if (c.s.niceSaid && !c.s.niceTime) { H.nice_time(c, slots, seg); return; }
    hi(c);
  },
  same_drink_ans(c) { hi(c); c.s.drink = "white_wine"; if (!c.s.toldDrink) { c.s.toldDrink = true; c.say("own_drink"); } else if (once(c, "drink")) c.say("same_drink"); },
  no_alcohol(c) { hi(c); c.s.noAlcohol = true; if (once(c, "drink")) c.say("no_alcohol_ok"); },
  no_drink_ctx(c, sl, sg) { H.no_alcohol(c, sl, sg); },
  // "I'd rather not." / "Let's just be friends." at "Can I see you again?" or the day (they weren't understood)
  no_date_ctx(c) { declineDate(c); },
  ask_drink(c) {
    hi(c);
    if (c.step === "drinks") spark(c, "drinks");
    if (!c.s.toldDrink) { c.s.toldDrink = true; c.say("own_drink"); }
    if (c.step === "drinks" && !c.s.drink && !c.s.noAlcohol) { c.s.drinkBack = true; c.ask("drinks"); }
  },
  // topics
  job_ans(c, _slots, seg) {
    answered(c, "job");
    // a later piece of the same answer ("…I work at the hospital. And you?") may still ask back
    if (!once(c, "react")) { afterReaction(c, "job", seg); return; }
    if (seg.tags.includes("same_job")) { c.say("same_job"); c.s.told.job = true; c.s.toldTurn = turnId(c); return; }
    c.say("job_react");
    afterReaction(c, "job", seg);
    if (c.s.likeJobQ && !askedBack(seg) && !backAll(c)) likeJob(c);
  },
  // "I'm a little nervous.": said once; the open question comes again after it
  nervous(c) { hi(c); if (!c.s.nervousSaid) { c.s.nervousSaid = true; c.say("nervous_too"); } },
  job_ctx(c, slots, seg) {
    // "I'm a little nervous", "I'm a big fan of this place": not a job (the question stays open)
    if (/^(little|bit|lot|big fan|huge fan)\b|\b(late|tired|nervous|hungry|sorry|early)\b/.test(String(slots.w || ""))) { hi(c); return; }
    answered(c, "job"); if (once(c, "react")) c.say("job_react");
    afterReaction(c, "job", seg);
  },
  no_job(c, _slots, seg) { answered(c, "job"); if (once(c, "react")) { c.say(seg.tags.includes("retired") ? "retired_react" : "no_job_react"); afterReaction(c, "job", seg); } },
  ask_job(c) { askedAbout(c, "job"); },
  ask_like_job(c) {
    hi(c);
    // a bare "Do you like it?" is about the job only right after the job talk
    if (!c.s.told.job) { if (!/\b(job|work|photo\w*|weddings?)\b/i.test(c.heard || "") && c.s.lastTopic !== "job") return; tell(c, "job"); }
    if (once(c, "likeback")) c.say("own_like_job");
  },
  hobby_ans(c, slots, seg) {
    answered(c, "hobby");
    const hs = toArr(slots.hobby) as string[];
    if (!once(c, "react")) { afterReaction(c, "hobby", seg); return; }
    const mine = hs.find((h) => HOBBIES.find((e) => e.id === h)?.attrs?.mine);
    if (mine) { c.say("same_hobby", { H: mine }); c.s.told.hobby = true; c.s.toldTurn = turnId(c); return; }
    const tryable = hs.some((h) => HOBBIES.find((e) => e.id === h)?.attrs?.tryable);
    c.say(tryable ? "hobby_try" : "hobby_react");
    afterReaction(c, "hobby", seg);
  },
  ask_hobby(c) { askedAbout(c, "hobby"); },
  travel_yes_ctx(c) {
    answered(c, "travel");
    if (!once(c, "react")) return;
    c.say("travel_yes_react"); c.s.told.travel = true; c.s.toldTurn = turnId(c); // the reaction already says she was there
  },
  travel_no_ctx(c, _slots, seg) { answered(c, "travel"); if (once(c, "react")) { c.say("travel_no_react", { C: c.s.country }); afterReaction(c, "travel", seg); } },
  ask_travel(c, slots) {
    const ctry = toArr(slots.country)[0] as string | undefined;
    if (ctry === "lithuania") { hi(c); if (once(c, "lt")) c.say("never_lithuania"); return; }
    askedAbout(c, "travel");
  },
  ask_travel_general(c) { askedAbout(c, "travel"); },
  music_ans(c, slots, seg) {
    answered(c, "music");
    const gs = toArr(slots.genre) as string[];
    if (!once(c, "react")) { afterReaction(c, "music", seg); return; }
    const mine = gs.find((g) => GENRES.find((e) => e.id === g)?.attrs?.mine);
    if (mine) { c.say("same_music", { G: mine }); c.s.told.music = true; c.s.toldTurn = turnId(c); return; }
    c.say(gs.length || seg.tags.includes("anymusic") ? "music_react" : "music_react_all");
    afterReaction(c, "music", seg);
  },
  ask_music(c) { askedAbout(c, "music"); },
  and_you(c) {
    hi(c);
    if (c.step === "looking_for") {
      spark(c, "looking_for");
      admitIntentions(c);
      if (!c.s.lookingFor) {
        c.say("ask_back");
        const choices = [...lookingFor.expects!, "and_you"];
        c.expect({
          id: "looking_reply", expects: choices,
          on: Object.fromEntries(choices.map((intent) => [intent, H[intent]])),
          suggest: [suggestHint("mh_intent_reply")],
          ask: (cc) => cc.say("ask_back"),
        });
      }
      return;
    }
    if (c.step === "looking_vulnerable") return;
    if (c.step === "drinks") {
      spark(c, "drinks");
      if (!c.s.toldDrink || !c.s.drink && !c.s.noAlcohol) H.ask_drink(c, {}, { intent: "and_you", slots: {}, tags: [] });
      return;
    }
    travelYnFirst(c);
    const topic = topicAt(c);
    if (topic) spark(c, "topic_" + topic);
    const tp = c.s.lastTopic as Topic | undefined;
    if (tp && !c.s.told[tp]) { tell(c, tp); return; }
    if (c.s.toldTurn === turnId(c)) return; // a "me too" already answered it
    if (c.s.drinkBack === false && !c.s.toldDrink) { c.s.toldDrink = true; c.say("own_drink"); return; }
    if (once(c, "andyou")) c.say("me_generic");
  },
  // quick questions (twist)
  qf_ctx() { /* answered through the pending */ },
  like_it_ctx() { /* answered through the like_job pending */ },
  dislike_it_ctx() { /* answered through the like_job pending */ },
  // the check
  // Before the check comes: "We haven't even ordered yet!" only while nothing is ordered. After the drinks
  // the partner agrees for later, and the check then comes without an offer to pay (bug fix 27 Sep).
  pay_all(c) {
    hi(c);
    if (c.step === "check_throw" || c.step === "check_tie") return;
    if (c.s.checkDone) { if (once(c, "pay")) c.say("already_paid"); return; }
    if (!c.s.checkShown && !c.s.wrapUp) {
      if (ordered(c)) { c.s.checkPlan = "learner"; if (once(c, "pay")) c.say("if_you_insist"); }
      else if (once(c, "pay")) c.say("not_ordered_yet");
      return;
    }
    if (c.step === "check_negotiation" || c.step === "check_counter") {
      if (c.step === "check_negotiation" && /\binsist\b/i.test(c.heard)) {
        c.s.checkCounter = true;
      } else {
        settleNegotiation(c, "learner");
      }
      return;
    }
    c.s.checkDone = "learner";
    if (once(c, "pay")) c.say(c.s.partnerOffered ? "if_you_insist" : "thanks_pay");
  },
  split(c) {
    hi(c);
    if (c.s.checkDone) return;
    if (!c.s.checkShown && !c.s.wrapUp) {
      if (ordered(c)) { c.s.checkPlan = "split"; if (once(c, "pay")) c.say("when_it_comes"); }
      else if (once(c, "pay")) c.say("not_ordered_yet");
      return;
    }
    if (isCheckNegotiation(c.step)) { settleNegotiation(c, "split"); return; }
    c.s.checkDone = "split";
    if (once(c, "pay")) c.say("deal");
  },
  accept_offer(c, slots, seg) {
    hi(c);
    if (c.step === "check_throw" || c.step === "check_tie") return;
    if (c.step === "again_wait" && !c.s.againOk && /^\W*(thanks|thank you)\b/i.test(c.heard)) {
      H.end_wait_thanks_ctx(c, slots, seg); return;
    }
    if ((c.step === "check_negotiation" || c.step === "check_counter") && c.s.partnerOffered && !c.s.checkDone) { settleNegotiation(c, "partner"); return; }
    if (c.s.partnerOffered && !c.s.checkDone) { c.s.checkDone = "partner"; if (once(c, "pay")) c.say("my_pleasure"); return; }
    if (/^\W*(thank|thanks)\b/i.test(c.heard || "")) H.g_thanks(c, slots, seg);
  },
  ask_check(c) { hi(c); if (!c.s.checkShown) { c.s.checkShown = true; c.say("check_here"); } },
  check_pay_ctx(c, slots, seg) { H.pay_all(c, slots, seg); },
  check_split_ctx(c, slots, seg) { H.split(c, slots, seg); },
  check_accept_ctx(c, slots, seg) { H.accept_offer(c, slots, seg); },
  check_game_ctx(c) {
    if (c.s.checkDone || c.s.checkPlan || c.s.declined || c.s.checkGame) return;
    c.s.checkGame = true;
  },
  lou_fun_ctx(c) {
    if (!canJokeAboutLou(c)) return;
    louBeat(c, "mh_lou_word");
  },
  end_jazz_yes_ctx(c) { acceptInvitation(c, {}); },
  end_wait_ask_ctx(c, slots, seg) { H.see_again(c, slots, seg); },
  end_wait_thanks_ctx(c) {
    // A thanks can introduce the learner's invitation in the same utterance.
    if (!c.s.againOk && !/\b(see you again|go out again|meet again|do this again|are you free)\b/i.test(c.heard)) {
      closeWithoutBooking(c, "mh_end_thanks");
    }
  },
  end_coffee_yes_ctx(c) { acceptInvitation(c, {}); },
  end_coffee_later_ctx(c, slots, seg) {
    if (c.s.ending === "different") closeWithoutBooking(c, "mh_end_coffee_later");
    else H.hesitate(c, slots, seg);
  },
  end_decline_ctx(c) { declineDate(c); },
  end_coffee_no_ctx(c) { declineDate(c); },
  outside_jacket_ctx(c, slots, seg) { H.offer_jacket(c, slots, seg); },
  outside_walk_ctx(c, slots, seg) { H.walk_home(c, slots, seg); },
  // the end of the evening
  nice_time(c) {
    hi(c);
    c.s.niceTime = true; c.s.wrapUp = true;
    if (!once(c, "nice")) return;
    if (c.s.niceSaid) c.say("glad");
    else { c.s.niceSaid = true; c.say("me_too_nice"); }
  },
  see_again(c, slots) {
    hi(c);
    if (c.s.declined || c.s.endingClosed || !c.s.againOk && c.s.lookingFor === "casual") return;
    if (c.step === "again" || c.step === "again_wait") {
      c.s.learnerAsked = !c.s.partnerAsked;
      acceptInvitation(c, slots);
      return;
    }
    c.s.learnerAsked = true; c.s.wrapUp = true;
    if (!c.s.againOk) { c.s.againOk = true; c.say("id_like_that"); }
    proposeDay(c, slots);
  },
  agree_again(c, slots) {
    hi(c);
    // The yes to "Can I see you again?". Once that is agreed, a yes ("Sure, that works", "Yes, I'm free") answers
    // "How about Saturday? Are you free?" (owner, 15 Nov 2026: it only got the day question again).
    if (c.s.declined || c.s.endingClosed) return;
    if (!c.s.againOk && c.step === "again") { acceptInvitation(c, slots); return; }
    // "Sunday works for me": the day said wins over the one offered
    if (c.step === "day" || c.s.dayOffered) { if (toArr(slots?.day).length) { proposeDay(c, slots); return; } dayYes(c); return; }
    if (c.s.againOk) proposeDay(c, slots);
  },
  decline_again(c) {
    hi(c);
    // "I don't want to see you again" / "I don't think that's a good idea" after a first yes is a no to the date,
    // not to that day (it got "How about Sunday, then?")
    if (c.s.againOk && NO_DATE.test(c.heard)) { declineDate(c); return; }
    if (c.s.againOk) { // a day that doesn't work
      if (once(c, "dayno")) { c.say("how_about_sunday"); c.s.offerDay = "sunday"; }
      return;
    }
    declineDate(c);
  },
  propose_day(c, slots) {
    hi(c);
    if (c.s.declined || c.s.endingClosed || !c.s.againOk && c.s.lookingFor === "casual") return;
    if (!c.s.againOk && (c.step === "again" || c.step === "again_wait")) {
      c.s.learnerAsked = !c.s.partnerAsked;
      acceptInvitation(c, slots);
      return;
    }
    c.s.wrapUp = true;
    const concrete = toArr(slots.day).length || toArr(slots.activity).length;
    if (!c.s.againOk) {
      c.s.againOk = true; c.s.learnerAsked = true;
      if (!concrete) c.say("id_like_that");
    }
    proposeDay(c, slots);
  },
  walk_home(c) {
    hi(c);
    const atExit = c.step === "cold" || c.step === "outside";
    if (!atExit) c.s.wrapUp = true;
    if (c.step === "outside") c.s.replies.outside = "walk";
    if (!once(c, "walk")) return;
    c.s.walk = true;
    c.say(c.s.livesClose ? "live_close" : "id_like_walk");
    if (atExit && !c.s.livesClose) { c.say("mh_out_walk"); maybeLouWalk(c); }
  },
  offer_jacket(c) {
    hi(c);
    if (c.step === "outside") c.s.replies.outside = "jacket";
    if (once(c, "jacket")) c.say("so_sweet");
    if ((c.step === "cold" || c.step === "outside") && !c.s.coldDone) {
      c.say("mh_out_jacket");
      maybeLouWalk(c);
    }
    c.s.coldDone = true;
  },
  day_ctx(c, slots, seg) { H.propose_day(c, slots, seg); },
  thanks_compliment(c) { hi(c); c.s.thankedCompliment = true; },
  text_reply(c) { hi(c); c.s.textOk = true; },
  thanks_evening(c) { hi(c); c.s.niceTime = true; c.s.wrapUp = true; if (once(c, "nice")) c.say("thank_you_too"); },
  g_thanks(c) {
    // "Thank you!" after a compliment or a treat needs no "You're welcome".
    hi(c);
    if (c.step === "again_wait" && !c.s.againOk) { closeWithoutBooking(c, "mh_end_thanks"); return; }
    if (c.step === "check_throw" || c.step === "check_tie") return;
    if (c.s.gotCompliment && !c.s.thankedCompliment) { c.s.thankedCompliment = true; return; }
    if (c.s.partnerOffered && !c.s.checkDone) { c.s.checkDone = "partner"; if (once(c, "pay")) c.say("my_pleasure"); return; }
    // otherwise a smile is enough
  },
  g_ok(c) { hi(c); stepYes(c); },
  hesitate(c) {
    hi(c);
    if (c.s.ending === "different" && (c.step === "again_coffee" || c.step === "day")) {
      closeWithoutBooking(c, "mh_end_coffee_later"); return;
    }
    if ((c.step === "again" || c.s.partnerAsked) && !c.s.againOk) { if (once(c, "hes")) c.say("think_about_it"); c.hold(); return; }
    if (c.step === "day") { c.say("when_free"); c.hold(); }
  },
  no_sorry(c) {
    hi(c);
    const st = date.steps.find((x) => x.id === c.step);
    if (st?.no && !st.done(c)) st.no(c);
    else if (c.step === "again" || c.s.partnerAsked && !c.s.againOk) H.decline_again(c, {}, { intent: "decline_again", slots: {}, tags: [] });
  },
  agree(c) { hi(c); stepYes(c); },
  react_nice(c) { hi(c); },
  g_bye(c) {
    hi(c);
    // The date may end once the next one is agreed after the chat, or after the learner said no.
    if (c.s.endingClosed) return;
    const goal = !!c.s.dayAgreed && !c.s.declined;
    if (!goal && !c.s.declined && (c.step === "again_wait" || c.step === "cold" || c.step === "outside")) {
      closeWithoutBooking(c, c.step === "again_wait" ? "mh_end_thanks" : undefined);
      return;
    }
    if (!goal && !c.s.declined && !c.s.byeWarned) {
      c.s.byeWarned = true;
      c.say("leaving_already");
      // "Yes, sorry." ends the evening; "No, no!" (or any other answer) goes on with it
      c.expect({
        id: "leaving_q", optional: true, hints: ["g_yesno"], suggest: [{ lt: "Atsakyti, ar išeini", hint: "g_yesno" }],
        yes: (cc) => { if (once(cc, "bye")) cc.say("good_night"); cc.end(); },
        no: () => { /* staying: the open question comes again */ },
        on: { g_bye: (cc, sl, sg) => H.g_bye(cc, sl, sg) },
      });
      return;
    }
    if (goal) win(c);
    if (once(c, "bye")) c.say("good_night");
    c.end();
  },
};

// Quick questions (twist): two of three, each answered with one word.
const QF: { line: string; hint: string; pair: [string, string]; react: Record<string, string> }[] = [
  { line: "qf_coffee", hint: "quick_coffee", pair: ["coffee", "tea"], react: { coffee: "qf_me_too", tea: "qf_tea" } },
  { line: "qf_cats", hint: "quick_pets", pair: ["cats", "dogs"], react: { cats: "qf_cats_yes", dogs: "qf_dogs" } },
  { line: "qf_owl", hint: "quick_owl", pair: ["early_bird", "night_owl"], react: { early_bird: "qf_early", night_owl: "qf_owl_yes" } },
];
function quick(c: Ctx, n: number, repeat = false) {
  const q = QF[(c.s.qfOrder as number[])[n]];
  if (n > 0 || repeat) c.say(q.line);
  const answer = (cc: Ctx, pick?: string) => {
    const reaction = pick && q.react[pick] ? q.react[pick] : "qf_both";
    if (reaction === "qf_cats_yes" || reaction === "qf_dogs") louBeat(cc, reaction, "cats");
    else cc.say(reaction);
    if (n === 0) quick(cc, 1); else cc.s.qfDone = true;
  };
  c.expect({
    id: n === 0 ? "qf" : "qf2", expects: ["qf_ctx"], hints: [q.hint],
    suggest: [{ lt: "Greitai atsakyti", hint: q.hint }],
    on: {
      qf_ctx: (cc, sl, sg) => {
        const pick = toArr(sl.qf)[0];
        if (pick !== "both" && !q.pair.includes(pick)) { quick(cc, n, true); return; }
        if (askedBack(sg)) spark(cc, "qf" + n);
        answer(cc, pick);
      },
      me_too_ctx: (cc) => answer(cc),
      and_you: (cc) => { spark(cc, "qf" + n); answer(cc); },
      compliment: (cc) => { spark(cc, "qf" + n); cc.say("thanks_compliment"); quick(cc, n, true); },
    },
    ask: (cc) => cc.say(q.line),
  });
}

function likeJob(c: Ctx) {
  c.s.likeJobQ = false;
  c.say("like_job_q");
  c.expect({
    id: "like_job", expects: ["like_it_ctx", "dislike_it_ctx"], hints: ["like_job"], suggest: [{ lt: "Atsakyti, ar patinka darbas", hint: "like_job" }],
    yes: (cc) => cc.say("thats_great"), no: (cc) => cc.say("not_every_job"),
    on: {
      no_sorry: (cc) => cc.say("not_every_job"),
      g_ok: (cc) => cc.say("thats_great"), agree: (cc) => cc.say("thats_great"), like_it_ctx: (cc) => cc.say("thats_great"),
      dislike_it_ctx: (cc) => cc.say("not_every_job"), and_you: (cc, sl, sg) => { H.and_you(cc, sl, sg); },
    },
    ask: (cc) => cc.say("like_job_q"),
  });
}

/** A day in the learner's words ("How about Saturday?", "Would you like to see a movie on Sunday?"). */
function proposeDay(c: Ctx, slots: any) {
  const act = toArr(slots?.activity)[0];
  if (act && c.s.ending !== "different") c.s.activity = act;
  let day = toArr(slots?.day)[0] as string | undefined;
  if (day === "today" || day === "tonight") day = undefined;
  if (!day) return;
  if (day === "saturday" && c.s.busySat && !c.s.busySatDone && c.s.offerDay !== "saturday") {
    c.s.busySatDone = true; c.twist("busy_saturday");
    c.say("busy_saturday"); c.s.offerDay = "sunday"; c.s.dayOffered = true;
    c.hold();
    return;
  }
  if (DAY_IDS.has(day)) { c.s.day = day; agreeDay(c, day !== c.s.offerDay); }
}
/** byLearner: the learner named the day ("Saturday works for me!" from the partner);
 *  otherwise the learner accepted the partner's day ("Perfect! It's a date!"). */
function agreeDay(c: Ctx, byLearner = true) {
  if (c.s.dayAgreed) return;
  c.s.dayAgreed = true;
  if (c.s.activity && !c.s.loveSaid) { c.s.loveSaid = true; c.say("love_that"); }
  if (byLearner) c.say("day_works", { D: c.s.day });
  else if (!c.s.loveSaid) c.say("perfect");
  c.say("its_a_date");
}
function dayYes(c: Ctx) {
  if (c.s.offerDay) { c.s.day = c.s.offerDay; agreeDay(c, false); }
}

function admitIntentions(c: Ctx) {
  if (c.s.intentAdmitted) return;
  c.s.intentAdmitted = true;
  c.say("mh_intent_admit");
}

const CHECK_CHOICES = ["check_pay_ctx", "check_split_ctx", "check_accept_ctx", "pay_all", "split", "accept_offer", "check_game_ctx"];

function checkStillOpen(c: Ctx) {
  return c.s.askCheck && !c.s.checkPlan && !c.s.checkDone && !c.s.checkGame && !c.s.declined
    && !(c.s.againOk && !c.s.dayAgreed);
}

function showCheck(c: Ctx) {
  if (!c.s.checkShown) { c.s.checkShown = true; c.say("check_here"); }
}

function isCheckNegotiation(step: Ctx["step"]) {
  return step === "check_negotiation" || step === "check_counter" || step === "check_tie" || step === "check_throw";
}

function settleNegotiation(c: Ctx, payer: "learner" | "partner" | "split") {
  if (c.s.checkDone) return;
  c.s.checkDone = payer;
  if (payer === "learner") {
    if (c.step === "check_counter") c.say("mh_check_learner_pays");
    c.say(c.step === "check_counter" ? "if_you_insist" : "thanks_pay");
  } else if (payer === "partner") {
    c.say("mh_check_partner_pays");
  } else {
    c.say("mh_check_split");
    c.say("deal");
  }
}

function louBeat(c: Ctx, line: string, beat = line) {
  const seen: string[] = c.s.louBeats;
  if (seen.includes(beat)) return;
  seen.push(beat);
  c.say(line);
}

function canJokeAboutLou(c: Ctx) {
  return c.step === "check_negotiation" && !c.s.louBeats.includes("mh_lou_word") && c.s.louBeats.length < 5;
}

function maybeLouWalk(c: Ctx) {
  // Leave room for the payoff. The camera takes the outside callback's slot.
  if (c.s.mishap !== "phone" && c.s.louBeats.length < 5) louBeat(c, "mh_lou_walk");
}

function endingOf(c: Ctx): "lots" | "some" | "different" {
  if (c.s.lookingFor === "casual") return "different";
  return c.s.ending ?? (c.s.spark >= 5 ? "lots" : "some");
}

function startEnding(c: Ctx, branch: "lots" | "some" | "different") {
  c.s.ending = branch;
  c.s.sparkAtEnding ??= c.s.spark;
  c.s.partnerAsked = branch !== "some";
  if (branch !== "some") c.s.secondDatePlan = branch === "lots" ? "jazz" : "coffee";
}

function acceptInvitation(c: Ctx, slots: any) {
  if (c.s.againOk || c.s.declined || c.s.endingClosed) return;
  c.s.againOk = true;
  c.s.wrapUp = true;
  const branch = endingOf(c);
  if (branch === "different") {
    c.s.activity = "coffee";
    c.say("mh_end_coffee_yes");
  } else {
    if (branch === "lots") c.s.activity = "jazz";
    c.say(branch === "lots" ? "mh_end_jazz_yes" : "mh_end_asked");
    if (c.s.louBeats.includes("seed")) louBeat(c, "mh_lou_payoff");
  }
  proposeDay(c, slots);
}

function declineDate(c: Ctx) {
  if (c.s.endingClosed || c.s.declined) return;
  hi(c);
  c.s.againOk = false;
  c.s.dayAgreed = undefined;
  c.s.declined = true;
  c.s.wrapUp = true;
  c.say("no_pressure");
  c.say("mh_end_decline");
}

function closeWithoutBooking(c: Ctx, reaction?: string) {
  if (c.s.endingClosed || c.s.declined) return;
  c.s.endingClosed = true;
  if (reaction) c.say(reaction);
  c.say("good_night");
  c.end();
}

function stepYes(c: Ctx) {
  const st = date.steps.find((x) => x.id === c.step);
  if (st?.yes && !st.done(c)) st.yes(c);
}

// ---------------------------------------------------------------------------

export const date: SituationDef = {
  id: "s84-date",
  song: 84,
  songTitle: "Can I See You Again?",
  title: { en: "Can I See You Again?", lt: "Ar galiu tave vėl pamatyti?" },
  topic: { en: "A first date", lt: "Pirmasis pasimatymas" },
  chapter: 5,
  order: 5,
  location: "the-pier",
  npc: "sam",
  npcs: ["emma"],
  goal: "Pasikalbėk per pirmąjį pasimatymą ir susitarkite susitikti dar kartą.",
  intro: "Restoranas „The Pier“ prie jūros, saulėlydis. Čia tavo pirmasis pasimatymas – susipažinote internetu.",
  entities: { drink: DRINKS, hobby: HOBBIES, genre: GENRES, country: COUNTRIES, activity: ACTIVITIES, wday: WDAYS },

  grammar: {
    macros: {
      ab: "(and you | what about you | how about you | and yourself | how about yourself | what about yourself | you) #askback",
      // "No, never. Have you?", "Yes, I have. Have you been there?": the question back after a travel answer
      abt: "((and you | what about you | how about you | and yourself | how about yourself | what about yourself | you) | [and | but] (have | did) you [ever] [been there | gone there | been]) #askback",
      look: "(look | are looking | look really | look so)",
      nice_adj: "(great | amazing | beautiful | lovely | nice | wonderful | fantastic | stunning | gorgeous | handsome | good | pretty | cute | fabulous)",
      clothes: "(dress | jacket | shirt | top | shoes | earrings | scarf | outfit | style | hair | smile | glasses | watch | sweater)",
      drink_np: "[(a | an | one | a glass of | a bottle of | a pint of | some)] {drink}",
      have: "(i will have | i will get | i will take | i would like | i would love | can i get | could i get | can i have | could i have | i think i will (have | get) | i am going to (have | get) | maybe | i will go with | let me get | i want)",
      like: "(i love | i like | i really like | i really love | i enjoy | i really enjoy | i am into | i am really into | i am a big fan of | i like to | i love to)",
      when_d: "[on] {day} [(night | evening | afternoon | morning)]",
      sorry: "[(sorry | i am sorry | i am so sorry | oh no | unfortunately)]",
      isnice: "[is it (nice | beautiful | good | worth it)]",
      jacket: "(jacket | coat | sweater | scarf | hoodie)",
      hp: "(by | at | on | in | near | along) the (sea | seaside | beach | park | ocean | lake | river | forest | woods | harbor | pier | gym | pool | water)",
    },
    slots: {
      job: { lexicon: [...JOBS.map((j) => ({ id: j, forms: [j, j + "s"] })), ...JOB_PHRASES.map((j) => ({ id: j.replace(/ /g, "_"), forms: [j] }))] },
      field: { lexicon: FIELDS.map((f) => ({ id: f.replace(/^(a|an) /, "").replace(/ /g, "_"), forms: [f] })) },
      checkedWater: { lexicon: [{ id: "water", forms: ["water"] }] },
      checkedWhite: { lexicon: [{ id: "white_wine", forms: ["white wine"] }] },
      qf: { lexicon: [
        { id: "coffee", forms: ["coffee", "coffee person", "a coffee person"] }, { id: "tea", forms: ["tea", "tea person", "a tea person"] },
        { id: "cats", forms: ["cats", "cat", "a cat person", "cat person"] }, { id: "dogs", forms: ["dogs", "dog", "a dog person", "dog person"] },
        { id: "early_bird", forms: ["early bird", "an early bird", "morning person", "a morning person", "early riser"] },
        { id: "night_owl", forms: ["night owl", "a night owl", "night person", "a night person"] },
        { id: "both", forms: ["both", "both of them", "i like both", "i love both"] },
      ] },
    },
  },

  intents: {
    ...eveningIntents,
    voc: { patterns: ["(emma | em | sam | sammy)"] },
    intro_ctx: { patterns: ["[hi | hey | hello] (i am | my name is) {name} [nice to meet you [too]]", "(hi | hey | hello) {name} here", "[hi | hey | hello] it is me [{name}]"] },
    greet_back: { patterns: [
      "[it is | it is really] [so | really] (nice | great | good | lovely) to [finally] meet you [too] [in person] #h:gr_nice",
      "[(hi | hello)] nice to meet you [too] [in person] #h:gr_nice_too", "(finally | at last)", "(great | good | nice) to [finally] see you",
      "it is [so] (nice | great | good) to see you [in person]", "hi there", "(hello | hi) again",
      "[me too] i was [really] looking forward to (this | meeting you | tonight | it)",
    ] },
    sorry_late: { patterns: [
      "[i am] [so | really] sorry (i am | for being) late #h:gr_sorry_late", "sorry to keep you waiting", "sorry for the wait", "i am late sorry",
      "[i am] [so | really] sorry (i am | i was | for being) (a (little | bit) | so | a few minutes) late", "i (am | was) (a (little | bit) | a few minutes) late [sorry]",
      "[i am] [so | really] sorry i am late i (got lost | missed the bus | could not find parking | could not find the place)", "[sorry] am i late",
    ] },
    reassure: { patterns: [
      "no (worries | problem) [at all] #h:gr_no_worries", "(that is | it is) (okay | fine | all right | no problem) #h:gr_thats_ok", "do not worry [about it]",
      "(i | we) just got here [too | myself]", "no big deal", "it happens", "you are not late [at all]", "do not be sorry",
      "(i | we) just (arrived | came) [too | myself]", "(only | just) (five | ten | two | a few | {number}) minutes [no problem]", "i was [a bit | a little] early", "i was [a bit | a little] late too",
      "[it is okay] parking [here] is (terrible | a nightmare | difficult | hard | crazy) [here]",
    ] },
    compliment: { patterns: [
      "you @look @nice_adj [tonight | today] #h:cm_look", "you @look @nice_adj too", "wow you @look @nice_adj",
      "i (love | like | really like) your @clothes #h:cm_love", "(nice | great | beautiful | lovely | cool) @clothes",
      "you have a (beautiful | great | lovely | nice) (smile | laugh)", "you are [so] (funny | sweet | nice | kind | interesting | easy to talk to)",
      "you are [so | really | very] (beautiful | pretty | handsome | gorgeous | lovely | cute | charming)", "your @clothes (looks | look | is | are) [so | really | very] @nice_adj", "you look [just | exactly] like (your | in your) (photos | pictures | photo | picture | profile)", "[aw | oh | ah] (thank you | thanks) you @look @nice_adj [too]",
    ] },
    you_too: { patterns: ["[thanks | thank you] you too #h:cm_you_too", "(so | same) do you", "you do too", "same to you", "and you look @nice_adj [too]"] },
    view: { patterns: [
      "(this place | this restaurant | it) is (great | nice | beautiful | lovely | amazing | so nice | really nice) #h:cm_place",
      "the (view | sunset | sea | ocean | harbor) is (beautiful | amazing | great | gorgeous | so beautiful | incredible) #h:cm_view",
      "(what a | such a) (beautiful | nice | great | lovely | amazing) (view | sunset | place | evening)", "look at (the | that) (sunset | view)",
      "i love (this place | the view | the sunset)",
    ] },
    come_here_often: { patterns: ["do you come here (often | a lot)", "have you been here before"] },
    // drinks
    drink_ans: { patterns: [
      "@have @drink_np [for me] [please] #h:dr_have", "@drink_np [for me] [please] #h:dr_short", "[i will have | i would like] a glass of {drink} #h:dr_glass",
      "a glass of {drink:checkedWater} for me @ab #h:bd_water", "{drink:checkedWater} for me @ab #h:bd_water",
      "{drink:checkedWhite} [please] #h:bd_wine",
      "(just | only) @drink_np [for me]", "i think @drink_np", "[a] {drink} sounds (good | great | nice)",
      "(i am driving | i have to drive) [so] [just | only] @drink_np", "let us (order | get | have) @drink_np",
    ] },
    same_drink_ans: { patterns: ["[the] same (for me | as you) #h:dr_same", "the same", "i will (take | get | have) the same [as you | thing]", "i will have the same [please]", "make that two", "i will have (that | the same) too",
      "i will have what you are having", "whatever you are having", "(the | a) same thing [for me]"] },
    me_too_ctx: { patterns: ["me too #h:nt_me_too", "same here", "same", "so did i", "me too i had a (great | nice | lovely | wonderful) time", "[yes] same for me"] },
    no_alcohol: { patterns: ["i do not drink [alcohol]", "no alcohol for me [thanks] #h:bd_no_alcohol", "something without alcohol", "nothing with alcohol", "no booze for me", "i am not drinking [tonight]", "nothing [alcoholic] for me", "(i am driving | i have to drive) [tonight]",
      "no (alcohol | wine | beer | {drink}) for me [tonight | thanks]", "i do not want [any] (alcohol | wine | beer | {drink}) [tonight]"] },
    ask_drink: { patterns: [
      "what (are you | will you be) (having | drinking) #h:dr_ask", "what (would you like | do you want) to drink", "what can i get you [to drink]",
      "(can | could) i get you (a | something to) drink", "what do you [usually] drink", "what (do | would) you recommend",
    ] },
    // job
    job_ans: { patterns: [
      "i am [a | an] {job} [@ab] #h:job_im", "i work as [a | an] {job} [@ab]", "i work (in | at | for) {field} [@ab] #h:job_field",
      "i am [a | an] {job} (in | at) {field} [@ab]", "[a | an] {job} [@ab]", "i am a photographer too #same_job",
      "i (have | run) my own (business | company) [@ab]", "i work (from home | in an office | in town | at brightline) [@ab]",
      "i am working (as | like) [a | an] {job} [@ab]", "i work like [a | an] {job} [@ab]", "i work with (computers | children | kids | people | cars | animals | patients | clients) [@ab]",
      "my (job | profession | work) is [a | an] {job} [@ab]", "i am [a | an] {job} [and i (love | like | really like) it] [@ab]",
      "i work for a [big | small | large | international | local] (company | firm) [@ab]", "i am in {field} [@ab]", "i (study | am studying) [at (the | a) (university | college)] [@ab]",
      "i have a [small | little] (bakery | shop | cafe | restaurant | business | company | store) [@ab]",
      "i teach [english | math | music | art | history | science | languages | lithuanian | children | kids | students | adults] [(at | in) [a | the] (school | university | college | high school | kindergarten | language school)] [@ab]",
    ] },
    job_ctx: { patterns: ["i (am | work as) (a | an) {w:any} [@ab]", "i work (in | at | for) {w:any} [@ab]"] },
    // "I'm a little nervous." (the partner is too)
    nervous: { patterns: [
      "[sorry] (i am | i feel) [a (little | bit) | a little bit | so | really | very | kind of | super | pretty] (nervous | shy) [tonight | right now | now | today | too] [@ab]",
      "[sorry] (it is | this is) my first date [in (a long time | years | a while)] [@ab]",
      "i have not been on a date in (a long time | years | a while)",
    ] },
    no_job: { patterns: [
      "i am (retired #retired | between jobs | looking for a job | looking for work | not working right now | unemployed | a stay at home (mom | dad | parent) | a housewife) [at the moment | right now] [@ab]",
      "i do not have a job [yet | right now] [@ab]", "i am [still] learning english [and looking for a job] [@ab]", "i do not work [right now | at the moment] [@ab]",
    ] },
    ask_like_job: { patterns: [
      "do you (like | love | enjoy) (it | your job | your work | being a photographer | photography | taking (photos | pictures) | (doing | shooting) weddings) [too]",
      "(and) do you like yours", "is (it | your job | being a photographer) (fun | interesting | hard | difficult | stressful)",
    ] },
    ask_job: { patterns: [
      "what do you do [for a living | for work] #h:job_ask", "what is your job", "where do you work", "what kind of work do you do",
      "do you work (around here | here | nearby)", "what about your job", "and what do you do",
    ] },
    // hobbies
    hobby_ans: { patterns: [
      "@like {hobby} [and {hobby}] [@ab] #h:hb_like", "(mostly | mainly) {hobby} [and {hobby}] [@ab]", "{hobby} [and {hobby}] [@ab]",
      // "I like reading and walking by the sea." (not "bye" + swimming)
      "[@like | mostly | mainly] {hobby} [@hp] [and {hobby} [@hp]] [@ab]",
      "i (go | often go | usually go) {hobby} [and {hobby}] [@ab]", "i (play | do) {hobby} [@ab]", "my (hobby is | hobbies are) {hobby} [and {hobby}] [@ab]",
      "in my free time i [like | love] [to] {hobby} [and {hobby}] [@ab] #h:hb_free", "i am really into {hobby} [@ab]",
      "i (watch | like watching | love watching) {hobby} [@ab]", "i {hobby} [a lot | often | every day | every weekend | sometimes] [@ab]",
      "@like {hobby} (in the (sea | lake | pool | mountains | park) | in (summer | winter) | on weekends | at the weekend) [@ab]",
      "@like {hobby} [especially | mostly] (lithuanian | italian | french | asian | mexican | traditional | healthy) (food | dishes | cuisine | recipes) [@ab]", "@like [to] go {hobby} [@ab]",
      "i (play | do) {hobby} with (friends | my friends | my kids | my family) [@ab]", "@like good food [and wine] [@ab]",
      "@like (spend | spending | to spend) time with (my | the) (family | friends | kids | children) [@ab]", "@like (being outside | nature | being in nature | being outdoors) [in nature] [@ab]",
    ] },
    no_hobby: { patterns: [
      "i do not have [any | many] hobbies [@ab]", "i do not have (much | a lot of) free time [@ab]", "i (just | mostly) work [@ab]", "(work | my job) is my hobby [@ab]",
      "[not much] i work a lot [@ab]",
    ] },
    ask_hobby: { patterns: [
      "what do you (do | like to do) (for fun | in your free time) #h:hb_ask", "what are your hobbies", "do you have any hobbies",
      "what do you like doing", "what do you do on [the] weekends",
    ] },
    // travel
    travel_yes_ctx: { patterns: [
      "yes i have [been there] [@abt] #h:tr_yes", "i have (been there | been to {country}) [@abt]", "yes i went there [last (year | summer)] [@abt]",
      "yes i was there [last (year | summer)] [@abt]", "yes (once | twice | many times) [@abt]", "(i have | i went | i was there) (once | twice) [@abt]",
      "yes i loved it [@abt]", "(of course | yes) it was (amazing | beautiful | great | wonderful) [@abt]",
      "yes [i was there] (two | three | a few | {number}) years ago [@abt]", "(yes | yeah | yep) i (went | was) there [last (year | summer | month | spring) | (two | a few | {number}) years ago] [@abt]", "yes i (was | have been) (in | to) {country} [@abt]",
      "yes (on | for) (my | a) (vacation | holiday | honeymoon | business trip) [@abt]", "[yes] [only] (once | twice) [for work | on vacation | on holiday] [@abt]",
      "i was there when i was (young | a child | a kid | a student) [@abt]",
    ] },
    travel_no_ctx: { patterns: [
      "[no] i have not [been there] [yet] [@abt] #h:tr_no", "[no] never [@abt]", "[no] not yet [@abt] #h:tr_not_yet",
      "[no] (never | not yet) but i would (love | like) to (go | visit) [one day | someday] [@abt]",
      "[no] i have never been (there | to {country}) [@abt]", "[no] but i would (love | like) to [go] [@abt]", "no sadly [not]",
      "[no] [not yet] but i (want | really want | hope | plan) to [go | visit] [someday | one day | soon] [@abt]",
      "[no] i have not [been there] [yet] @isnice [@abt]", "[no] [not yet] [but] it is on my [bucket] list [@abt]", "[no] [never] but i (was | have been) (in | to) {country} [@abt]",
      "[no] i was not there [@abt]", "[no] @isnice [@abt]", "unfortunately not [@abt]", "i would (love | like) to go [there] [someday | one day] [@abt]", "[no] never but i dream about it [@abt]", "[no] never but i [really] (want | would love | would like) to [go] [@abt]",
    ] },
    ask_travel: { patterns: [
      "have you [ever] been to {country} #h:tr_ask", "do you (like | love) {country}", "have you ever been to lithuania",
    ] },
    ask_travel_general: { patterns: [
      "do you (like | love) (to travel | traveling | travelling)", "where have you (traveled | travelled | been)", "have you been there",
      "have you traveled a lot",
    ] },
    // music
    music_ans: { patterns: [
      "@like {genre} [and {genre}] [@ab] #h:mu_like", "(mostly | mainly | usually) {genre} [and {genre}] [@ab] #h:mu_mostly", "{genre} [and {genre}] [@ab]",
      "i (listen to | mostly listen to | usually listen to) {genre} [and {genre}] [@ab]", "(all kinds | all kinds of music | everything | a little bit of everything | a bit of everything | anything really) [@ab] #h:mu_all",
      "i like (all kinds of music | everything | a bit of everything) [@ab]", "i listen to (everything | all kinds of music | a bit of everything | anything) [@ab]",
      "{genre} (sometimes | or | but also) {genre} [@ab]", "i like everything but (mostly | especially) {genre} [@ab]", "@like (lithuanian | american | old | classic) {genre} [@ab]", "[@like] (lithuanian | local | old | good | live | new | modern | slow | quiet | happy) music #anymusic [@ab]",
    ] },
    no_music: { patterns: ["i do not [really] (like | listen to) music [much | very much] [@ab]", "i do not [really] listen to [much] music [@ab]", "not (really | much) [@ab]"] },
    ask_music: { patterns: [
      "what [kind of] music (do you like | are you into | do you listen to) #h:mu_ask", "do you like {genre} [music]", "what do you listen to",
      "who is your favorite (band | singer | artist)",
    ] },
    and_you: { patterns: [
      "(and you | what about you | how about you | and yourself | how about yourself | what about yourself) #h:ab_and_you", "you", "what about yours", "and yours", "same question",
      "[and] (have you | do you | did you | are you | were you) [@nice_adj]", "what about you [then]",
    ] },
    like_it_ctx: { patterns: ["[yes] i (love | like | really like | enjoy | really enjoy) it #h:lj_love", "[yes] i (love | like | really like) (my job | my work | my colleagues | the people | my team)",
      "(it is | it can be) (hard | difficult | tiring | stressful) but i (like | love | enjoy) it", "[yes] it is (great | fun | good | interesting | nice | a good job)", "it is okay #h:lj_okay", "[yes] very much"] },
    dislike_it_ctx: { patterns: ["[no] i do not (like | love | really like) it [much | very much]", "[no] (it is | it can be) (boring | hard | tiring | stressful | too much)", "i hate it", "[no] not (really | much | very much) #h:lj_not"] },
    // quick questions
    qf_ctx: { patterns: ["[definitely | probably | oh] {qf} [definitely | for sure | of course | obviously] [@ab] #h:qf_pick", "i am [a | an] {qf} #h:qf_pick", "i prefer {qf}", "{qf} i think"] },
    // the check
    pay_all: { patterns: [
      "let me (get | pay for | take care of) (this | it | the check | dinner) #h:ck_let_me", "(it is | this is | dinner is | tonight is) on me #h:ck_on_me",
      "i will (get | pay for | take care of) (this | it | the check | dinner | this one)", "(it is | this is) my treat", "my treat", "i insist",
      "i (would | would really) like to pay", "i will pay", "let me pay [for (it | this | dinner | everything)]", "i invite you [tonight]",
      "i (want | would like) to pay [for (you | us | dinner | this | everything)]", "[no] no (i will pay | let me (pay | get this))", "[no] let me [get it]", "(can | could | may) i pay [for (both of us | us | dinner | this | you | it | everything)] [tonight | this time]", "i (can | could) pay [for (both of us | us | dinner | this | you | it | everything)] [tonight | this time]",
    ] },
    split: { patterns: [
      "let us split (it | the check | the bill #tip:uk_bill) #h:ck_split", "(can | should | shall) we split [it | the check | the bill #tip:uk_bill]",
      "(let us | we can) pay half [each]", "half each", "(can | could | should) we pay separately", "let us pay separately", "let us share [it | the check]",
      "(we can | how about we) split (it | the check)", "[maybe] we [can | could] (split | share) [it | the check | the bill #tip:uk_bill]", "why do not we split [it | the check]", "fifty fifty", "half and half", "let us go dutch", "split it",
    ] },
    accept_offer: { patterns: ["are you sure [thank you | thanks] #h:ck_sure", "(thank you | thanks) [so much | very much] #h:ck_thanks", "that is [so] (sweet | kind | nice | generous) [of you] [thank you]", "okay [thank you] next time (it is | is) on me", "next time it is on me", "next time (i will pay | i pay | is on me)", "really [thank you | thanks]"] },
    ask_check: { patterns: ["(can | could) we (get | have) the (check | bill #tip:uk_bill)", "check please", "the check please", "where is the (check | waiter)"] },
    // the end
    nice_time: { patterns: [
      "i had a [really] (nice | great | wonderful | lovely | good | fun | amazing) (time | evening | night) [tonight] [too] #h:nt_had",
      "(this | tonight | it | the evening | the dinner) was [really] (nice | great | fun | lovely | wonderful | amazing | perfect)", "i [really] enjoyed (this | tonight | it | this evening | the evening) [very much | a lot | so much]",
      "(so did i | me too | same here) it was (fun | great | nice | lovely | wonderful | perfect)", "i am [so | really | very] (happy | glad) (we met | i came | to meet you | we did this)", "[yes] i had fun [too | tonight]", "i am glad you (liked it | had a nice time | enjoyed it)",
      "(so did i | me too | same here) i had a (great | nice | lovely | wonderful | really nice) time [too]",
    ] },
    thanks_evening: { patterns: ["thank you for [a | this | the] (lovely | great | nice | wonderful | fun | beautiful) (evening | night | time | dinner) #h:nt_thanks",
      "[me too | same here | so did i] (thank you | thanks) [so much] for [a | this | the] [lovely | great | nice | wonderful | fun | beautiful] (evening | night | dinner | company)", "thanks for (tonight | dinner | the drinks)"] },
    see_again: { patterns: [
      "(can | could | may) i see you again #h:ag_see", "(would you like to | do you want to) (see me again | go out again | do this again | meet again)",
      "(can | could) we (do this | meet | go out | see each other) again", "i would (love | like) to see you again #h:ag_love_to",
      "let us do this again", "when can i see you again", "i want to see you again", "(can | could) we meet again", "[yes] let us meet again",
    ] },
    propose_day: { patterns: [
      "(are you | would you be) free @when_d #h:ag_free", "(how about | what about | maybe) @when_d",
      "@when_d (is better | would be (better | great | perfect | good)) [for me]", "(i am | i will be) free @when_d", "@when_d sounds (good | great | perfect | fine | lovely) [for me]", "@sorry i (can not | am busy | work) [on] {nd:day} but @when_d (is fine | works | is good | is better | is perfect) [for me]", "@when_d (works | is good | is perfect | is fine) [for me] #h:ag_works",
      "(would you like to | do you want to | how about we | maybe we can | we could | let us) {activity} [@when_d] #h:ag_activity",
      "(how about | what about) [a | some] {activity} [@when_d]", "i would like to {activity} with you [@when_d]",
    ] },
    agree_again: { patterns: [
      "i would (love | like) that [very much | a lot | so much] #h:ag_id_love", "yes i would (love | like) (that | to) [@when_d] #h:ag_yes", "i would really (like | love) that", "(yes | sure) definitely",
      "(sure | yes | yeah) that works #h:dy_works", "[yes] i am free [(then | that day)] #h:dy_free",
      "i would love to [see you again]", "absolutely", "of course [i would love to]", "that would be (great | nice | lovely | wonderful)",
      "{day} (works | is good | is perfect | is fine) [for me]", "i was going to ask you (the same [thing] | that)", "[yes | sure] what time", "{day} (yes | sure) [great | perfect]",
      "[yes | sure] when [are you free]", "of course i want [to]", "[yes] very much", "{day} (works | is (good | great | perfect | fine)) what time",
    ] },
    // "Saturday evening?" (to "How about Saturday? Are you free?")
    day_ctx: { patterns: ["@when_d [at {time}]"] },
    // "Thank you for the compliment!"
    thanks_compliment: { patterns: ["(thank you | thanks) [so much] for the compliment"] },
    // "I'm fine, thanks" at "What would you like to drink?": no drink (it was a how-are-you answer and the question came again)
    no_drink_ctx: { patterns: ["[no] i am (fine | good | okay) [for now] [thanks | thank you]", "[no] nothing for me [thanks | thank you]", "[no] i am good with water"] },
    no_date_ctx: { patterns: [
      "[no] [sorry] i would rather not", "[no] [sorry] i do not want to", "[no] [sorry] i am not interested", "[no] [sorry] (let us | let's) just be friends", "[no] [sorry] i am not looking for anything serious",
      "[no] [sorry] i do not think (it will | this will | it would) work", "[no] [sorry] i do not think we are compatible", "[no] [sorry] i (do not | don't) feel (it | the chemistry | a connection)",
      "[no] [sorry] i (changed my mind | have changed my mind)", "[no] [sorry] i do not think (it is | this is | that is) a good idea",
    ] },
    decline_again: { patterns: [
      "@sorry i do not think (so | that is a good idea) #h:ag_no", "@sorry i can not [on {day}]", "@sorry i am busy [(on {day} | that day)] #h:dy_busy", "@sorry not on {day}",
      "@sorry i (have | have got) plans [on {day}]", "maybe not", "i do not think we are a [good] match",
      "@sorry i (work | am working | have to work) [on {day}]", "@sorry i am not free [(on {day} | that day)]", "[no] {day} i (can not | am busy | work)", "[no] i do not want to (see you again | meet again | go out again)", "[sorry] {day} (is not | does not) (good | work | okay | ok) [for me]",
    ] },
    walk_home: { patterns: [
      "(can | may | could) i walk you home #h:wk_walk", "(do you want | would you like) me to walk you home", "let me walk you home",
      "i can walk you home", "(can | may | could) i walk you to your car",
    ] },
    offer_jacket: { patterns: [
      "[here] take my jacket #h:jk_take", "(do you want | would you like) my jacket #h:jk_want", "you can have my jacket", "here you can wear my jacket",
      "[here] take my @jacket", "(do you want | would you like) my @jacket", "you can (take | have | wear) my @jacket",
    ] },
    text_reply: { patterns: [
      "i will [text you] [when i get home] #h:tx_will", "(sure | okay | of course) i will", "you too #h:tx_you_too", "text me too", "i will text you",
      "(okay | sure) [i will] you too", "[yes] i promise", "i will [text you] do not worry",
    ] },
    hesitate: { patterns: ["maybe", "perhaps", "i will think about it", "let me think about it", "we will see", "possibly"] },
    no_sorry: { patterns: ["(no | nope) sorry", "sorry no", "sorry not (really | this time)", "no i am sorry"] },
    // "That's interesting!", "Wow, how cool!": a reaction to what the partner said (no yes/no meaning)
    react_nice: { patterns: [
      "[oh | wow] (that is | that sounds | it sounds | sounds) [so | really | very | pretty | super] (interesting | fascinating | exciting | cool | amazing | awesome)",
      "[oh | wow] how (interesting | cool | exciting | fascinating)", "(wow | interesting | how interesting)",
    ] },
    agree: { patterns: [
      "(yes | yeah | yep | sure | okay) (sure | of course | definitely | absolutely | why not | sounds good | sounds great | that works | perfect | great | cool | awesome | please)",
      "that sounds (good | great | perfect | nice)", "works for me",
    ] },
    g_bye: { patterns: [
      "(bye | goodbye | bye bye | see you | see you later | see you soon | take care | good night | talk to you later) #h:tx_good_night",
      "have a (nice | good | great | lovely) (day | one | evening | night | weekend)", "sleep well", "sweet dreams", "(good night | bye) see you {day}",
      // "Sorry, I have to go.", "I'll call you later.": the shared leaving phrases (global.ts)
      ...LEAVING_PATTERNS,
    ] },
  },

  lines: {
    ...eveningLines,
    // hello
    open_late: [
      t("Hi! | Sorry | I'm | late! | I | turned | left | instead of | right!", "Labas! | Atsiprašau, | aš esu | {sm:pavėlavęs|sf:pavėlavusi}! | Aš | pasukau | į kairę, | o ne | į dešinę!",
        "Labas! Atsiprašau, kad vėluoju! Pasukau į kairę, o ne į dešinę!", { flags: { 2: "Word for word “aš esu” (I am); natural Lithuanian says “I'm late” with one verb: vėluoju." } }),
      t("Hey! | So | sorry | I'm | late! | Parking | was | a | nightmare.", "Labas! | Labai | atsiprašau, | aš esu | {sm:pavėlavęs|sf:pavėlavusi}! | Parkavimas | buvo | — | košmaras.",
        "Labas! Labai atsiprašau, kad vėluoju! Rasti vietą mašinai buvo tikras košmaras.", { flags: { 3: "Word for word “aš esu” (I am); natural Lithuanian says “I'm late” with one verb: vėluoju." } }),
    ],
    open_early: [
      t("Hi! | There you are! | Wow, | you | look | great!", "Labas! | Štai ir tu! | Oho, | tu | atrodai | puikiai!", "Labas! Štai ir tu! Oho, puikiai atrodai!"),
      t("Hey, | you're | here! | You | look | amazing.", "Labas, | tu esi | čia! | Tu | atrodai | nuostabiai.", "Labas, tu jau čia! Atrodai nuostabiai."),
    ],
    open_meet: [
      t("Hi! | It's | so | nice | to | meet | you | in person!", "Labas! | Tai yra | taip | malonu | — | susipažinti | su tavimi | gyvai!", "Labas! Taip malonu su tavimi susipažinti gyvai!"),
      t("Hi! | Finally! | It's | great | to | meet | you.", "Labas! | Pagaliau! | Tai yra | puiku | — | susipažinti | su tavimi.", "Labas! Pagaliau! Puiku su tavimi susipažinti."),
    ],
    hello_again: [
      t("So... | hi!", "Tai... | labas!", "Tai... labas!"),
    ],
    phew: [
      t("Phew! | Thanks | for | waiting.", "Uf! | Ačiū | už | laukimą.", "Uf! Ačiū, kad palaukei."),
      t("Oh, | good. | Thanks | for | waiting!", "O, | gerai. | Ačiū | už | laukimą!", "O, gerai. Ačiū, kad palaukei!"),
    ],
    you_are_fine: [
      t("No, | I'm | the | one | who's | late! | Thanks | for | waiting.", "Ne, | tai aš | — | {sm:tas,|sf:ta,} | {sm:kuris yra|sf:kuri yra} | {sm:pavėlavęs|sf:pavėlavusi}! | Ačiū | už | laukimą.",
        "Ne, tai aš vėluoju! Ačiū, kad palaukei."),
    ],
    just_got_here: [
      t("Don't worry! | I | just | got | here | myself.", "Nesijaudink! | Aš | ką tik | atėjau | čia | {sm:pats|sf:pati}.", "Nesijaudink! Aš ir {sm:pats|sf:pati} ką tik atėjau."),
    ],
    thanks_compliment: [
      t("Aw, | thank you! | You | look | great | too.", "Oi, | ačiū! | Tu | atrodai | puikiai | irgi.", "Oi, ačiū! Tu irgi puikiai atrodai."),
      t("Aw, | that's | so | sweet. | Thank you!", "Oi, | tai | taip | miela. | Ačiū!", "Oi, kaip miela. Ačiū!"),
    ],
    aw: [
      t("Aw, | thanks!", "Oi, | ačiū!", "Oi, ačiū!"),
    ],
    view: [
      t("Isn't it? | I | love | the | sunset | here.", "Ar ne? | Aš | dievinu | — | saulėlydį | čia.", "Ar ne? Dievinu saulėlydį čia."),
      t("I | know, | right? | The | view | is | amazing.", "Aš | žinau, | ar ne? | — | Vaizdas | yra | nuostabus.", "Tikrai! Vaizdas nuostabus."),
    ],
    not_often: [
      t("Ha! | Not | really. | But | I | love | the | view.", "Cha! | Ne | visai. | Bet | aš | dievinu | — | vaizdą.", "Cha! Ne itin. Bet dievinu šį vaizdą."),
    ],
    // drinks
    ask_drinks: [
      t("So, | what | would you like | to drink?", "Tai | ką | tu norėtum | išgerti?", "Tai ką norėtum išgerti?",
        { flags: { 2: "“would”: the conditional ending of norėtum carries it (linked to “like”)." } }),
      t("Should | we | get | some | drinks?", "Ar turėtume | mes | užsisakyti | šiek tiek | gėrimų?", "Gal užsisakome ko nors išgerti?",
        { flags: { 3: "Partitive: the genitive gėrimų carries “some”." } }),
    ],
    ask_drinks_back: [
      t("And | you?", "O | tu?", "O tu?"),
    ],
    own_drink: [
      t("I | think | I'll have | a | glass | of | white | wine.", "Aš | manau, | imsiu | — | taurę | — | baltojo | vyno.", "Manau, imsiu taurę baltojo vyno.",
        { flags: { 5: "“of”: the genitive ending of vyno carries it (white intervenes)." } }),
    ],
    good_choice: [
      t("Good | choice!", "Geras | pasirinkimas!", "Geras pasirinkimas!"),
      t("Nice!", "Šaunu!", "Šaunu!"),
    ],
    same_drink: [
      t("Perfect, | two | glasses | of | white, | then!", "Puiku, | dvi | taurės | — | baltojo, | tada!", "Puiku, tada dvi taurės baltojo!",
        { flags: { 3: "“of”: the genitive ending of baltojo carries it." } }),
    ],
    no_alcohol_ok: [
      t("Sure, | no problem! | They | have | great | lemonade | here.", "Žinoma, | jokių problemų! | Jie | turi | puikų | limonadą | čia.", "Žinoma, jokių problemų! Čia puikus limonadas."),
    ],
    // job
    ask_job: [
      t("So, | tell | me | about | yourself. | What | do | you | do?", "Na, | papasakok | man | apie | save. | Kuo | — | tu | užsiimi?", "Tai papasakok apie save. Kuo užsiimi?",
        { flags: { 6: "Question “do” has no Lithuanian word (linked to the second “do”, užsiimi)." } }),
      t("So, | what | do | you | do?", "Na, | kuo | — | tu | užsiimi?", "Tai kuo užsiimi?", { flags: { 2: "Question “do” has no Lithuanian word (linked to the second “do”, užsiimi)." } }),
    ],
    ask_back: [
      t("What about | you?", "O kaip | tu?", "O tu?"),
      t("How about | you?", "O kaip | tu?", "O tu?"),
    ],
    job_react: [
      t("Oh, | cool!", "O, | šaunu!", "O, šaunu!"),
      t("That | sounds | interesting!", "Tai | skamba | įdomiai!", "Skamba įdomiai!"),
      t("Wow, | that's | great!", "Oho, | tai | puiku!", "Oho, puiku!"),
    ],
    same_job: [
      t("No way! | Me | too!", "Negali būti! | Aš | irgi!", "Negali būti! Aš irgi!"),
    ],
    retired_react: [
      t("Oh, | nice! | So | you | have | time | for | fun | things.", "O, | šaunu! | Taigi | tu | turi | laiko | — | smagiems | dalykams.", "O, šaunu! Vadinasi, turi laiko smagiems dalykams.",
        { flags: { 6: "“for”: the dative ending of smagiems dalykams carries it." } }),
    ],
    no_job_react: [
      t("Good luck! | I'm | sure | you'll find | something | great.", "Sėkmės! | Aš esu | {sm:tikras|sf:tikra}, | tu rasi | ką nors | puikaus.", "Sėkmės! Esu {sm:tikras|sf:tikra}, kad rasi ką nors puikaus."),
    ],
    like_job_q: [
      t("Do | you | like | it?", "Ar | tau | patinka | tai?", "Ar tau patinka?", { flags: { 0: "Question “Do” = the particle ar." } }),
    ],
    thats_great: [
      t("That's | great!", "Tai | puiku!", "Puiku!"),
    ],
    not_every_job: [
      t("Oh well, | not | every | job | is | fun.", "Na, ką padarysi, | ne | kiekvienas | darbas | yra | smagus.", "Na, ne kiekvienas darbas būna smagus."),
    ],
    own_like_job: [
      t("I | love | it! | Every | wedding | is | different.", "Aš | dievinu | jį! | Kiekvienos | vestuvės | yra | kitokios.", "Dievinu jį! Kiekvienos vestuvės kitokios."),
    ],
    own_job: [
      t("I'm | a | photographer. | I | mostly | do | weddings.", "Aš esu | — | {sm:fotografas|sf:fotografė}. | Aš | daugiausia | fotografuoju | vestuves.",
        "Aš {sm:fotografas|sf:fotografė}. Daugiausia fotografuoju vestuves.", { flags: { 5: "“Do weddings”: a photographer “does” a wedding by photographing it." } }),
    ],
    told_you: [
      t("Ha, | I | told | you!", "Cha, | aš | sakiau | tau!", "Cha, juk sakiau!"),
    ],
    // hobbies
    ask_hobby: [
      t("What | do | you | do | for fun?", "Ką | — | tu | veiki | laisvalaikiu?", "Ką veiki laisvalaikiu?", { flags: { 1: "Question “do” has no Lithuanian word (linked to the second “do”, veiki)." } }),
      t("So, | what | are | your | hobbies?", "Tai | kokie | yra | tavo | pomėgiai?", "Tai kokie tavo pomėgiai?"),
    ],
    hobby_react: [
      t("Oh, | nice! | That | sounds | fun.", "O, | šaunu! | Tai | skamba | smagiai.", "O, šaunu! Skamba smagiai."),
      t("Cool! | I | like | that.", "Šaunu! | Man | patinka | tai.", "Šaunu! Man tai patinka."),
    ],
    hobby_try: [
      t("Cool! | I've | always | wanted | to try | that.", "Šaunu! | Aš | visada | norėjau | pabandyti | tai.", "Šaunu! Visada norėjau tai pabandyti.",
        { flags: { 1: "“’ve” (have): the past tense of norėjau carries the perfect." } }),
    ],
    same_hobby: [
      t("No way, | I | love | {H} | too!", "Negali būti, | aš | mėgstu | {H:acc} | irgi!", "Negali būti, aš irgi mėgstu {H:acc}!"),
    ],
    own_hobby: [
      t("I | love | to | cook, | and | I | love | the | sea.", "Aš | mėgstu | — | gaminti | ir | aš | myliu | — | jūrą.", "Mėgstu gaminti ir myliu jūrą."),
    ],
    busy_life: [
      t("Ha, | I | get | it. | Life | is | busy!", "Cha, | aš | suprantu | tai. | Gyvenimas | yra | įtemptas!", "Cha, suprantu. Gyvenimas įtemptas!"),
    ],
    no_music_react: [
      t("Really? | Wow, | that's | a | first!", "Ar tikrai? | Oho, | tai | — | pirmas kartas!", "Tikrai? Oho, tokio dar nesu {sm:girdėjęs|sf:girdėjusi}!",
        { flags: { 4: "“a first” (something new): pirmas kartas." } }),
    ],
    // travel
    ask_travel: [
      t("Have | you | ever | been | to {C}?", "Ar | tu | kada nors | {m:esi buvęs|f:esi buvusi} | {C:loc}?", "Ar kada nors {m:esi buvęs|f:esi buvusi} {C:loc}?",
        { flags: { 0: "“Have” in a yes/no question = the particle ar; the perfect sits on esi buvęs (linked to “been”)." } }),
    ],
    travel_yes_react: [
      t("Lucky you! | I | went | there | last | summer.", "Tau pasisekė! | Aš | nuvažiavau | ten | praėjusią | vasarą.", "Tau pasisekė! Aš ten buvau praėjusią vasarą."),
      t("Me | too! | Wasn't | it | amazing?", "Aš | irgi! | Argi nebuvo | tai | nuostabu?", "Aš irgi! Argi nebuvo nuostabu?"),
    ],
    travel_no_react: [
      t("Oh, | you | have to | go! | {C} | is | beautiful.", "O, | tu | privalai | nuvykti! | {C:nom} | yra | nuostabi.", "O, būtinai turi nuvažiuoti! {C:nom} nuostabi."),
    ],
    own_travel: [
      t("Yes! | I | went | to {C} | last | summer. | I | loved | it!", "Taip! | Aš | nuvykau | į {C:acc} | praėjusią | vasarą. | Man | labai patiko | tai!",
        "Taip! Praėjusią vasarą buvau {C:loc}. Labai patiko!"),
    ],
    never_lithuania: [
      t("Not | yet! | Maybe | you | can | show me around | someday.", "Dar | ne! | Gal | tu | galėsi | man viską aprodyti | kada nors.",
        "Dar ne! Gal kada nors galėsi man viską aprodyti.", { flags: { 5: "“around” (show around): Lithuanian adds viską (everything) to aprodyti." } }),
    ],
    // music
    ask_music: [
      t("What | music | do | you | like?", "Kokia | muzika | — | tau | patinka?", "Kokia muzika tau patinka?", { flags: { 2: "Question “do” has no Lithuanian word (linked to “like”)." } }),
      t("What | kind | of | music | do | you | like?", "Kokią | rūšį | — | muzikos | — | tu | mėgsti?", "Kokią muziką mėgsti?", { flags: { 4: "Question “do” has no Lithuanian word (linked to “like”)." } }),
    ],
    music_react: [
      t("Ooh, | nice | taste!", "O, | geras | skonis!", "O, geras skonis!"),
      t("Nice!", "Šaunu!", "Šaunu!"),
    ],
    music_react_all: [
      t("Ha, | good | answer!", "Cha, | geras | atsakymas!", "Cha, geras atsakymas!"),
    ],
    same_music: [
      t("Me | too! | I | love | {G}.", "Aš | irgi! | Aš | dievinu | {G:acc}.", "Aš irgi! Dievinu {G:acc}."),
    ],
    own_music: [
      t("Jazz, | mostly. | And | a | bit | of | disco!", "Džiazas, | daugiausia. | Ir | — | truputį | — | disko!", "Daugiausia džiazas. Ir truputį disko!"),
    ],
    me_generic: [
      t("Me? | I'm having | a | great | time!", "Aš? | Aš leidžiu | — | puikų | laiką!", "Aš? Puikiai leidžiu laiką!"),
    ],
    // quick questions
    qf_intro: [
      t("Okay, | quick | questions!", "Gerai, | greiti | klausimai!", "Gerai, keli greiti klausimai!"),
    ],
    qf_coffee: [
      t("Coffee | or | tea?", "Kava | ar | arbata?", "Kava ar arbata?"),
    ],
    qf_cats: [
      t("Cats | or | dogs?", "Katės | ar | šunys?", "Katės ar šunys?"),
    ],
    qf_owl: [
      t("Early bird | or | night owl?", "Vyturys | ar | pelėda?", "Vyturys ar pelėda?"),
    ],
    qf_me_too: [
      t("Me | too!", "Aš | irgi!", "Aš irgi!"),
    ],
    qf_tea: [
      t("Tea? | Okay, | I'll allow | it.", "Ar arbata? | Gerai, | aš leisiu | tai.", "Arbata? Gerai, atleisiu."),
    ],
    qf_dogs: [
      t("Oh | no... | I | have | a | cat | named | Lou!", "O | ne... | Aš | turiu | — | katę | vardu | Lu!", "O ne... Aš turiu katę, vardu Lu!"),
    ],
    qf_cats_yes: [
      t("Yes! | I | have | a | cat | named | Lou!", "Taip! | Aš | turiu | — | katę | vardu | Lu!", "Taip! Aš turiu katę, vardu Lu!"),
    ],
    qf_early: [
      t("Really? | I'm | never | up | before | ten!", "Ar tikrai? | Aš | niekada | nesikeliu | anksčiau | dešimtos!", "Tikrai? Aš niekada nesikeliu anksčiau nei dešimtą!",
        { flags: { 1: "“’m … up”: Lithuanian says nesikeliu (never get up); the negation comes from niekada (concord)." } }),
    ],
    qf_owl_yes: [
      t("Same! | Nobody's | perfect.", "Aš irgi! | Niekas nėra | tobulas.", "Aš irgi! Niekas nėra tobulas.", { flags: { 1: "“Nobody's” = nobody is: negative concord gives niekas nėra." } }),
    ],
    qf_both: [
      t("Ha, | good | answer!", "Cha, | geras | atsakymas!", "Cha, geras atsakymas!"),
    ],
    // the check
    not_ordered_yet: [
      t("Ha! | We | haven't even ordered | yet!", "Cha! | Mes | net neužsisakėme | dar!", "Cha! Mes dar net neužsisakėme!",
        { flags: { 2: "“Haven’t even ordered” is one unit. Net means “even” and ne- in neužsisakėme carries the negation." } }),
    ],
    // "Let's split the check." after ordering, before the check comes
    when_it_comes: [
      t("Sure, | when | it | comes!", "Žinoma, | kai | ji | atkeliaus!", "Žinoma, kai atneš sąskaitą!",
        { flags: { 2: "“it” = the check (sąskaita), so ji.", 3: "“comes” = atkeliaus: after kai the future is used for a future time." } }),
    ],
    so_check: [
      t("So, | what | do | you | think | about | the | check?", "Tai | ką | — | tu | manai | apie | — | sąskaitą?", "Tai ką manai dėl sąskaitos?",
        { flags: { 2: "Question “do” has no Lithuanian word (linked to “think”)." } }),
    ],
    check_here: [
      t("Oh, | here's | the | check.", "O, | štai | — | sąskaita.", "O, štai sąskaita."),
    ],
    partner_offers: [
      t("Let | me | get | this.", "Leisk | man | sumokėti | už tai.", "Leisk man sumokėti."),
    ],
    thanks_pay: [
      t("Are | you | sure? | Thank you! | Next | time | it's on me.", "Ar esi | tu | {m:tikras|f:tikra}? | Ačiū! | Kitą | kartą | aš vaišinu.", "Ar tikrai? Ačiū! Kitą kartą vaišinu aš."),
    ],
    already_paid: [
      t("Too | late, | it's | done!", "Per | vėlu, | tai yra | padaryta!", "Per vėlu – jau sumokėta!"),
    ],
    deal: [
      t("Deal!", "Sutarta!", "Sutarta!"),
      t("Sounds | fair!", "Skamba | sąžiningai!", "Sąžininga!"),
    ],
    my_pleasure: [
      t("My pleasure! | You | can | get | the | next | one.", "Mielai! | Tu | gali | sumokėti | — | kitą | kartą.", "Malonu! Kitą kartą galėsi sumokėti tu."),
    ],
    // the end of the evening
    cold: [
      t("Brr, | it's getting | cold.", "Brr, | darosi | šalta.", "Brr, darosi šalta."),
    ],
    so_sweet: [
      t("Aw, | you're | so | sweet!", "Oi, | tu esi | {m:toks|f:tokia} | {m:mielas|f:miela}!", "Oi, {m:toks mielas|f:tokia miela}!"),
    ],
    nice_time: [
      t("I | had | a | really | nice | time | tonight.", "Aš | praleidau | — | tikrai | malonų | laiką | šįvakar.", "Šįvakar tikrai puikiai praleidau laiką."),
    ],
    me_too_nice: [
      t("Me | too! | I | had | a | great | time.", "Aš | irgi! | Aš | praleidau | — | puikų | laiką.", "Aš irgi! Puikiai praleidau laiką."),
    ],
    glad: [
      t("I'm | so | glad.", "Aš | taip | {sm:džiaugiuosi|sf:džiaugiuosi}.", "Labai džiaugiuosi.", { flags: { 0: "“’m” (am) has no separate word: džiaugiuosi (be glad) is a verb." } }),
    ],
    thank_you_too: [
      t("Thank you! | I | had | a | great | time.", "Ačiū! | Aš | praleidau | — | puikų | laiką.", "Ačiū! Puikiai praleidau laiką."),
    ],
    can_i_see_you: [
      t("So... | can | I | see | you | again?", "Tai... | ar galiu | aš | pamatyti | tave | vėl?", "Tai... ar galiu tave vėl pamatyti?"),
    ],
    id_like_that: [
      t("I'd like | that. | I'd | really | like | that.", "Aš norėčiau | to. | Aš | tikrai | norėčiau | to.", "Norėčiau. Labai norėčiau.",
        { flags: { 2: "“’d” (would): the conditional ending of norėčiau carries it (linked to “like”)." } }),
    ],
    yay_great: [
      t("Yay! | Great!", "Valio! | Puiku!", "Valio! Puiku!"),
    ],
    are_you_free_on: [
      t("Are | you | free | on {D}?", "Ar esi | tu | {m:laisvas|f:laisva} | {D:acc}?", "Ar {D:acc} {m:esi laisvas|f:esi laisva}?"),
      t("How about | {D}? | Are | you | free?", "Gal | {D:acc}? | Ar esi | tu | {m:laisvas|f:laisva}?", "Gal {D:acc}? Ar {m:esi laisvas|f:esi laisva}?"),
    ],
    when_free: [
      t("When | are | you | free?", "Kada | esi | tu | {m:laisvas|f:laisva}?", "Kada {m:esi laisvas|f:esi laisva}?"),
    ],
    busy_saturday: [
      t("Oh, | I'm visiting | my | parents | on Saturday. | How about | Sunday?", "O, | aplankysiu | savo | tėvus | šeštadienį. | Gal | sekmadienį?", "O, šeštadienį aplankysiu tėvus. Gal sekmadienį?"),
    ],
    how_about_sunday: [
      t("Hmm, | how about | Sunday, | then?", "Hmm, | gal | sekmadienį, | tada?", "Hmm, tada gal sekmadienį?"),
    ],
    day_works: [
      t("Great, | {D} | works | for me!", "Puiku, | {D:nom} | tinka | man!", "Puiku, man tinka {D:nom}!"),
    ],
    love_that: [
      t("I'd love | that.", "Labai norėčiau | to.", "Labai norėčiau."),
    ],
    its_a_date: [
      t("It's | a | date!", "Tai yra | — | pasimatymas!", "Tai – pasimatymas!"),
    ],
    think_about_it: [
      t("No | pressure. | Think | about | it!", "Jokio | spaudimo. | Pagalvok | apie | tai!", "Jokio spaudimo – pagalvok!"),
    ],
    no_pressure: [
      t("Oh... | okay. | No | pressure. | It was | nice | to | meet | you.", "O... | gerai. | Jokio | spaudimo. | Buvo | malonu | — | susipažinti | su tavimi.",
        "O... gerai. Nieko tokio. Buvo malonu susipažinti."),
    ],
    id_like_walk: [
      t("I'd like | that. | It's | just | down | the | street.", "Norėčiau | to. | Tai yra | tik | toliau | — | gatve.", "Būtų malonu. Tai čia pat, šioje gatvėje.",
        { flags: { 4: "“down the street”: further along the street, toliau gatve." } }),
    ],
    live_close: [
      t("That's | so | sweet! | But | I | live | right | around | the | corner.", "Tai | taip | miela! | Bet | aš | gyvenu | visai | už | — | kampo.",
        "Kaip miela! Bet aš gyvenu visai čia pat, už kampo."),
    ],
    nervous_too: [
      t("Aw, | don't worry! | I'm | a little | nervous | too.", "Oi, | nesijaudink! | Aš esu | truputį | {sm:susijaudinęs|sf:susijaudinusi} | irgi.", "Oi, nesijaudink! Aš irgi truputį jaudinuosi."),
    ],
    leaving_already: [
      t("Wait, | are | you | leaving | already?", "Palauk, | ar | tu | išeini | jau?", "Palauk, tu jau išeini?",
        { flags: { 1: "Progressive “are” in a question = the particle ar; išeini carries the tense (linked to “leaving”)." } }),
    ],
    text_me: [
      t("Text | me | when | you | get | home, | okay?", "Parašyk žinutę | man, | kai | tu | pareisi | namo, | gerai?", "Parašyk, kai pareisi namo, gerai?"),
    ],
    good_night: [
      t("Good | night!", "Labos | nakties!", "Labos nakties!"),
      t("Good | night! | Get | home | safe.", "Labos | nakties! | Pareik | namo | saugiai.", "Labos nakties! Saugiai pareik namo."),
    ],
    will_too: [
      t("I | will. | Good | night!", "Aš | [parašysiu]. | Labos | nakties!", "Parašysiu. Labos nakties!", { flags: { 1: "Elliptical “will”: Lithuanian repeats the verb (parašysiu)." } }),
    ],
    perfect: [
      t("Perfect!", "Puiku!", "Puiku!"),
      t("Great!", "Puiku!", "Puiku!"),
    ],
    if_you_insist: [
      t("Okay, | if | you | insist! | Thank you!", "Gerai, | jei | tu | reikalauji! | Ačiū!", "Gerai, jei jau taip nori! Ačiū!"),
    ],
    anytime: [
      t("Anytime!", "Visada prašom!", "Visada prašom!"),
    ],
  },

  hints: {
    ...eveningHints,
    hello_late: {
      lt: "Pasakyti, kad nieko tokio",
      items: [
        { id: "gr_no_worries", s: t("No worries!", "Nieko tokio!", "Nieko tokio!") },
        { id: "gr_thats_ok", s: t("That's okay!", "Nieko tokio!", "Nieko tokio!") },
        { id: "gr_nice_too", s: t("Hi! | Nice | to | meet | you!", "Labas! | Malonu | — | susipažinti | su tavimi!", "Labas! Malonu susipažinti!") },
      ],
    },
    hello_early: {
      lt: "Padėkoti už komplimentą",
      items: [
        { id: "cm_you_too", s: t("Thanks! | You | too!", "Ačiū! | Tu | irgi!", "Ačiū! Tu irgi!") },
        { id: "gr_sorry_late", s: t("Sorry | I'm | late!", "Atsiprašau, | aš esu | {m:pavėlavęs|f:pavėlavusi}!", "Atsiprašau, kad vėluoju!",
          { flags: { 1: "Word for word “aš esu” (I am); natural Lithuanian says “I'm late” with one verb: vėluoju." } }) },
        { id: "gr_nice_too", s: t("Hi! | Nice | to | meet | you!", "Labas! | Malonu | — | susipažinti | su tavimi!", "Labas! Malonu susipažinti!") },
      ],
    },
    hello_meet: {
      lt: "Pasisveikinti",
      items: [
        { id: "gr_nice_too", s: t("Nice | to | meet | you | too!", "Malonu | — | susipažinti | su tavimi | irgi!", "Man irgi malonu susipažinti!") },
        { id: "cm_look", s: t("You | look | great!", "Tu | atrodai | puikiai!", "Puikiai atrodai!") },
        { id: "gr_nice", s: t("It's | so | nice | to | meet | you!", "Tai yra | taip | malonu | — | susipažinti | su tavimi!", "Taip malonu su tavimi susipažinti!") },
      ],
    },
    compliments: {
      lt: "Pasakyti ką nors malonaus",
      items: [
        { id: "cm_look", s: t("You | look | great!", "Tu | atrodai | puikiai!", "Puikiai atrodai!") },
        { id: "cm_love", s: t("I | love | your | jacket.", "Man | labai patinka | tavo | švarkas.", "Man labai patinka tavo švarkas.") },
        { id: "cm_view", s: t("The | view | is | beautiful!", "— | Vaizdas | yra | gražus!", "Vaizdas nuostabus!") },
        { id: "cm_place", s: t("This | place | is | great!", "Ši | vieta | yra | puiki!", "Puiki vieta!") },
      ],
    },
    drinks: {
      lt: "Pasirinkti gėrimą", slot: "drink", examples: ["white_wine", "red_wine", "beer", "lemonade"],
      items: [
        { id: "dr_short", s: t("{X.np}, | please.", "{X.np:acc}, | prašau.", "{X.np:acc}, prašau.") },
        { id: "dr_have", s: t("I'll have | {X.np}.", "Imsiu | {X.np:acc}.", "Imsiu {X.np:acc}.") },
        { id: "dr_same", choices: [], s: t("Same | for | me.", "Tą patį | — | man.", "Man tą patį.") },
        { id: "dr_glass", s: t("A | glass | of | {X}, | please.", "— | Taurę | — | {X:gen}, | prašau.", "Taurę {X:gen}, prašau.",
          { flags: { 2: "“of”: the genitive ending carries it." } }), only: (e) => !!e.attrs?.glass },
        { id: "dr_ask", s: t("What | are | you | having?", "Ką | — | tu | imsi?", "Ką imsi?", { flags: { 1: "Progressive “are” has no separate word; imsi (future) carries it (linked to “having”)." } }) },
      ],
    },
    job: {
      lt: "Papasakoti apie darbą",
      items: [
        { id: "job_im", s: t("I'm | a | nurse.", "Aš esu | — | {m:slaugytojas|f:slaugytoja}.", "Aš – {m:slaugytojas|f:slaugytoja}.") },
        { id: "job_field", s: t("I | work | in | IT.", "Aš | dirbu | — | informacinėse technologijose.", "Dirbu IT srityje.") },
        { id: "job_im", s: t("I'm | a | teacher. | And | you?", "Aš esu | — | {m:mokytojas|f:mokytoja}. | O | tu?", "Aš – {m:mokytojas|f:mokytoja}. O tu?") },
        { id: "job_field", s: t("I | work | at | a | hotel.", "Aš | dirbu | — | — | viešbutyje.", "Dirbu viešbutyje.") },
        { id: "job_ask", s: t("What | do | you | do?", "Ką | — | tu | veiki?", "Kuo užsiimi?", { flags: { 1: "Question “do” has no Lithuanian word (linked to the second “do”, veiki)." } }) },
      ],
    },
    hobbies: {
      lt: "Papasakoti apie pomėgius", slot: "hobby", examples: ["cooking", "hiking", "reading", "yoga"],
      items: [
        { id: "hb_like", s: t("I | love | {X}.", "Aš | labai mėgstu | {X:acc}.", "Mėgstu {X:acc}.") },
        { id: "hb_like", s: t("I | really | like | {X}. | And | you?", "Aš | labai | mėgstu | {X:acc}. | O | tu?", "Labai mėgstu {X:acc}. O tu?") },
        { id: "hb_free", s: t("In | my | free | time, | I | like | {X}.", "— | Savo | laisvu | laiku | aš | mėgstu | {X:acc}.", "Laisvalaikiu mėgstu {X:acc}.",
          { flags: { 0: "In the expression “in my free time”, Lithuanian uses the instrumental of time (laisvalaikiu or laisvu laiku)." } }) },
        { id: "hb_ask", s: t("What | do | you | do | for fun?", "Ką | — | tu | veiki | laisvalaikiu?", "Ką veiki laisvalaikiu?", { flags: { 1: "Question “do” has no Lithuanian word (linked to the second “do”, veiki)." } }) },
      ],
    },
    travel: {
      lt: "Atsakyti apie keliones",
      items: [
        { id: "tr_yes", s: t("Yes, | I | have! | And | you?", "Taip, | aš | [{m:esu buvęs|f:esu buvusi}]! | O | tu?", "Taip, {m:esu buvęs|f:esu buvusi}! O tu?",
          { flags: { 2: "Elliptical “have”: Lithuanian repeats the verb (esu buvęs)." } }) },
        { id: "tr_not_yet", s: t("Not | yet!", "Dar | ne!", "Dar ne!") },
        { id: "tr_no", s: t("No, | never. | But | I'd love | to | go!", "Ne, | niekada. | Bet | labai norėčiau | — | nuvykti!", "Ne, niekada. Bet labai norėčiau nuvažiuoti!") },
        { id: "tr_ask", s: t("Have | you | ever | been | to Lithuania?", "Ar | tu | kada nors | {sm:esi buvęs|sf:esi buvusi} | Lietuvoje?", "Ar kada nors {sm:esi buvęs|sf:esi buvusi} Lietuvoje?",
          { flags: { 0: "“Have” in a yes/no question = the particle ar; the perfect sits on esi buvęs (linked to “been”)." } }) },
      ],
    },
    music: {
      lt: "Papasakoti apie muziką", slot: "genre", examples: ["jazz", "rock", "pop", "classical"],
      items: [
        { id: "mu_like", s: t("I | love | {X}.", "Aš | dievinu | {X:acc}.", "Dievinu {X:acc}.") },
        { id: "mu_mostly", s: t("Mostly | {X}. | And | you?", "Daugiausia | {X:acc}. | O | tu?", "Daugiausia {X:acc}. O tu?") },
        { id: "mu_all", choices: [], s: t("A | bit | of | everything.", "— | Truputį | — | visko.", "Truputį visko.") },
        { id: "mu_ask", s: t("What | music | do | you | like?", "Kokia | muzika | — | tau | patinka?", "Kokia muzika tau patinka?", { flags: { 2: "Question “do” has no Lithuanian word (linked to “like”)." } }) },
      ],
    },
    ask_back: {
      lt: "Paklausti to paties",
      items: [
        { id: "ab_and_you", s: t("And | you?", "O | tu?", "O tu?") },
        { id: "ab_and_you", s: t("What about | you?", "O kaip | tu?", "O tu?") },
        { id: "ab_and_you", s: t("How about | you?", "O kaip | tu?", "O tu?") },
      ],
    },
    check: {
      lt: "Susitarti dėl sąskaitos",
      items: [
        { id: "ck_let_me", s: t("Let | me | get | this.", "Leisk | man | sumokėti | už tai.", "Leisk man sumokėti.") },
        { id: "ck_split", s: t("Let's split | it.", "Padalinkime | ją.", "Padalinkime sąskaitą.") },
        { id: "ck_on_me", s: t("It's on me.", "Aš vaišinu.", "Aš vaišinu.") },
        { id: "ck_sure", s: t("Are | you | sure? | Thank you!", "Ar esi | tu | {sm:tikras|sf:tikra}? | Ačiū!", "Ar tikrai? Ačiū!") },
      ],
    },
    nice_time: {
      lt: "Pasakyti, kad buvo smagu",
      items: [
        { id: "nt_me_too", s: t("Me | too!", "Aš | irgi!", "Aš irgi!") },
        { id: "nt_had", s: t("I | had | a | really | nice | time.", "Aš | praleidau | — | tikrai | malonų | laiką.", "Tikrai puikiai praleidau laiką.") },
        { id: "nt_thanks", s: t("Thank you | for | a | lovely | evening.", "Ačiū | už | — | nuostabų | vakarą.", "Ačiū už nuostabų vakarą.") },
      ],
    },
    again: {
      lt: "Pasiūlyti susitikti dar kartą", slot: "activity", examples: ["coffee", "movie", "dinner", "beach"],
      items: [
        { id: "ag_see", s: t("Can | I | see | you | again?", "Ar galiu | aš | pamatyti | tave | vėl?", "Ar galiu tave vėl pamatyti?") },
        { id: "ag_free", s: t("Are | you | free | on Saturday?", "Ar esi | tu | {sm:laisvas|sf:laisva} | šeštadienį?", "Ar šeštadienį {sm:esi laisvas|sf:esi laisva}?") },
        { id: "ag_activity", s: t("Would | you | like | to {X} | on Saturday?", "Ar | tu | norėtum | {X:acc} | šeštadienį?", "Ar norėtum šeštadienį {X:acc}?",
          { flags: { 0: "“Would” in a yes/no question = the particle ar; the conditional sits on norėtum (linked to “like”)." } }) },
        { id: "ag_id_love", s: t("I'd love | that!", "Labai norėčiau | to!", "Labai norėčiau!") },
        { id: "ag_works", s: t("Saturday | works | for me!", "Šeštadienis | tinka | man!", "Man tinka šeštadienis!") },
      ],
    },
    again_answer: {
      lt: "Sutikti susitikti vėl",
      items: [
        { id: "ag_id_love", s: t("I'd love | that!", "Labai norėčiau | to!", "Labai norėčiau!") },
        { id: "ag_yes", s: t("Yes, | I'd like | that.", "Taip, | norėčiau | to.", "Taip, norėčiau.") },
        { id: "ag_no", s: t("Sorry, | I | don't think | so.", "Atsiprašau, | aš | nemanau, | kad taip.", "Atsiprašau, nemanau.") },
      ],
    },
    day_answer: {
      lt: "Sutikti dėl dienos",
      items: [
        { id: "dy_works", s: t("Sure, | that | works!", "Žinoma, | tai | tinka!", "Žinoma, tinka!") },
        { id: "dy_free", s: t("Yes, | I'm | free!", "Taip, | aš esu | {m:laisvas|f:laisva}!", "Taip, esu {m:laisvas|f:laisva}!") },
        { id: "dy_busy", s: t("Sorry, | I'm | busy | that | day.", "Atsiprašau, | aš esu | {m:užimtas|f:užimta} | tą | dieną.", "Atsiprašau, tą dieną esu {m:užimtas|f:užimta}.") },
      ],
    },
    jacket: {
      lt: "Pasiūlyti savo švarką",
      items: [
        { id: "jk_take", s: t("Here, | take | my | jacket.", "Še, | imk | mano | švarką.", "Še, imk mano švarką.") },
        { id: "jk_want", s: t("Do | you | want | my | jacket?", "Ar | tu | nori | mano | švarko?", "Ar nori mano švarko?", { flags: { 0: "Question “Do” = the particle ar." } }) },
      ],
    },
    check_offer: {
      lt: "Padėkoti arba pasiūlyti pasidalinti",
      items: [
        { id: "ck_thanks", s: t("Thank you!", "Ačiū!", "Ačiū!") },
        { id: "ck_sure", s: t("Are | you | sure? | Thank you!", "Ar esi | tu | {sm:tikras|sf:tikra}? | Ačiū!", "Ar tikrai? Ačiū!") },
        { id: "ck_split", s: t("Let's split | it.", "Padalinkime | ją.", "Padalinkime sąskaitą.") },
      ],
    },
    quick_coffee: {
      lt: "Greitai atsakyti",
      items: [
        { id: "qf_pick", s: t("Coffee!", "Kava!", "Kava!") },
        { id: "qf_pick", s: t("Tea!", "Arbata!", "Arbata!") },
        { id: "qf_pick", s: t("Both!", "Abi!", "Abi!") },
      ],
    },
    quick_pets: {
      lt: "Greitai atsakyti",
      items: [
        { id: "qf_pick", s: t("Dogs!", "Šunys!", "Šunys!") },
        { id: "qf_pick", s: t("Cats!", "Katės!", "Katės!") },
        { id: "qf_pick", s: t("Both!", "Abu!", "Abu!") },
      ],
    },
    quick_owl: {
      lt: "Greitai atsakyti",
      items: [
        { id: "qf_pick", s: t("Night owl!", "Pelėda!", "Pelėda!") },
        { id: "qf_pick", s: t("Early bird!", "Vyturys!", "Vyturys!") },
      ],
    },
    like_job: {
      lt: "Atsakyti, ar patinka darbas",
      items: [
        { id: "lj_love", s: t("Yes, | I | love | it!", "Taip, | man | labai patinka | tai!", "Taip, labai patinka!") },
        { id: "lj_okay", s: t("It's okay.", "Nieko tokio.", "Normaliai.") },
        { id: "lj_not", s: t("Not | really.", "Ne | visai.", "Nelabai.") },
      ],
    },
    walk: {
      lt: "Pasiūlyti palydėti",
      items: [
        { id: "wk_walk", s: t("Can | I | walk | you | home?", "Ar galiu | aš | palydėti | tave | namo?", "Ar galiu palydėti tave namo?") },
        { id: "jk_take", s: t("Here, | take | my | jacket.", "Še, | imk | mano | švarką.", "Še, imk mano švarką.") },
      ],
    },
    goodbye: {
      lt: "Atsisveikinti",
      items: [
        { id: "tx_will", s: t("I | will!", "Aš | [parašysiu]!", "Parašysiu!", { flags: { 1: "Elliptical “will”: Lithuanian repeats the verb (parašysiu)." } }) },
        { id: "tx_good_night", s: t("Good | night!", "Labos | nakties!", "Labos nakties!") },
        { id: "tx_you_too", s: t("I | will! | You | too!", "Aš | [parašysiu]! | Tu | irgi!", "Parašysiu! Tu irgi!", { flags: { 1: "Elliptical “will”: Lithuanian repeats the verb (parašysiu)." } }) },
      ],
    },
  },

  tips: {
    uk_bill: { key: "uk_bill", lt: "Suprasta! Amerikoje restorane sakoma „the check“.", better: "Let's split the check." },
  },

  merges: {
    ...eveningMerges,
    "might be": { reason: "grammatical_fusion", split: "might → galbūt + be → esu gives a statement; the conditional galėčiau būti carries might + be.", minimal: "Two words." },
    "embarrass myself": { reason: "grammatical_fusion", split: "embarrass → sugėdinti + myself → save; the reflexive verb apsijuoksiu carries both.", minimal: "Two words." },
    "make it hard": { reason: "lexical_expression", split: "make → padaryti + it → tai + hard → sunku is a calque; = trukdyti.", minimal: "The complete expression." },
    "i'm never": { reason: "grammatical_fusion", split: "I'm → aš esu + never → niekada; Lithuanian needs the negative verb with niekada: kad aš niekada nebūčiau.", minimal: "Two words." },
    "lou's busy": { reason: "lexical_expression", split: "Lou's → Lu yra + busy → užimta; being busy = turėti reikalų.", minimal: "The name and the state." },
    "right here": { reason: "lexical_expression", split: "right → teisingai + here → čia is false; the place emphasis = čia pat.", minimal: "Two words." },
    "that's okay": { reason: "lexical_expression", split: "that's → tai yra + okay → gerai misses the reassurance; = nieko tokio.", minimal: "The complete reassurance." },
    "have to": { reason: "grammatical_fusion", split: "have → turėti + to → — ; the obligation verb privalai carries both.", minimal: "Two words." },
    "show me around": { reason: "lexical_expression", split: "show → parodyti + me → man + around → aplink is a spatial calque; = man viską aprodyti.", minimal: "The complete expression." },
    "my pleasure": { reason: "lexical_expression", split: "my → mano + pleasure → malonumas is a calque; the answer to thanks = mielai.", minimal: "The complete formula." },
    "text back": { reason: "grammatical_fusion", split: "text → parašyti žinutę + back → atgal is a direction; replying = atrašyti.", minimal: "Two words." },
    "no worries": { reason: "lexical_expression", split: "no → jokių + worries → rūpesčių is a calque; the reassurance = nieko tokio.", minimal: "The complete reassurance." },
    "good one": { reason: "lexical_expression", split: "good → geras + one → vienas gives “geras vienas”, not Lithuanian; the prop-word “one” has no Lithuanian word, the praise = geras.", minimal: "Two words." },
    "last one": { reason: "lexical_expression", split: "last → paskutinis + one → vienas gives “paskutinis vienas”; the prop-word “one” is carried by the adjective: paskutinis.", minimal: "Two words." },
    "that one": { reason: "lexical_expression", split: "that → tą + one → vieną gives “tą vieną”; the prop-word “one” is carried by the demonstrative: šitą/tą.", minimal: "Two words." },
    "this one": { reason: "lexical_expression", split: "this → šitą + one → vieną gives “šitą vieną”; the prop-word “one” is carried by the demonstrative: šitą.", minimal: "Two words." },
    "haven't even ordered": { reason: "grammatical_fusion", split: "haven't → — + even → net + ordered → užsisakėme hides the negation in the verb; Lithuanian puts it on the verb: net neužsisakėme.", minimal: "Three words." },
    "a little": { reason: "lexical_expression", split: "a → — + little → mažas gives “small”; the quantifier “a little” = truputį.", minimal: "Two words." },
    "instead of": { reason: "lexical_expression", split: "instead → vietoj + of → — leaves “of” without a word; contrast = o ne / vietoj.", minimal: "Two words." },
    "there you are": { reason: "lexical_expression", split: "there → ten, you → tu, are → esi is a literal location; greeting someone who arrives = štai ir tu.", minimal: "The whole greeting." },
    "in person": { reason: "lexical_expression", split: "in → į + person → asmuo is false; = gyvai.", minimal: "Two words." },
    "same here": { reason: "lexical_expression", split: "same → tas pats + here → čia is false; agreement = aš irgi.", minimal: "Two words." },
    "what about": { reason: "lexical_expression", split: "what → kas + about → apie is false; asking back = o kaip.", minimal: "The person stays outside." },
    "how about": { reason: "lexical_expression", split: "how → kaip + about → apie gives “kaip apie”, a calque; a suggestion or asking back = gal / o kaip.", minimal: "The suggested thing stays outside." },
    "no way": { reason: "lexical_expression", split: "no → ne + way → kelias is false; surprise = negali būti.", minimal: "Two words." },
    "lucky you": { reason: "lexical_expression", split: "lucky → laimingas + you → tu misses the set phrase; = tau pasisekė.", minimal: "Two words." },
    "isn't it": { reason: "grammatical_fusion", split: "isn't → nėra + it → tai: a tag question = ar ne.", minimal: "Two words." },
    "early bird": { reason: "lexical_expression", split: "early → ankstyvas + bird → paukštis is a literal bird; a morning person = vyturys.", minimal: "Two words." },
    "night owl": { reason: "lexical_expression", split: "night → naktinė + owl → pelėda loses the idiom; an evening person = pelėda.", minimal: "Two words." },
    "i'd love": { reason: "grammatical_fusion", split: "I'd → aš drops “would”; the conditional labai norėčiau carries would + love.", minimal: "The object stays outside." },
    "let's split": { reason: "lexical_expression", split: "let → leisk, 's (us) → mums, split → padalinti asks for permission; the proposal = padalinkime.", minimal: "The object stays outside." },
    "good luck": { reason: "lexical_expression", split: "good → geras + luck → sėkmė gives a noun phrase; the wish = sėkmės.", minimal: "Two words." },
    "oh well": { reason: "lexical_expression", split: "oh → o + well → gerai is false; resignation = na, ką padarysi.", minimal: "Two words." },
    "it's on me": { reason: "lexical_expression", split: "It's → tai yra + on → ant + me → manęs is false; paying for someone = aš vaišinu.", minimal: "The whole formula." },
    "it was": { reason: "grammatical_fusion", split: "it → tai + was → buvo: dummy “it” has no referent; the impersonal buvo absorbs it (C-DUMMY).", minimal: "Two words." },
    "i'll allow": { reason: "grammatical_fusion", split: "I'll → aš would drop “will”; the future ending of leisiu carries it.", minimal: "The object stays outside." },
  },

  // -------------------------------------------------------------------------

  mission: [
    { lt: "Pasisveikink", done: (c) => !!c.s.greeted },
    { lt: "Užsisakyk gėrimą", optional: true, when: (c) => asked(c, "drinks") > 0 && !c.s.goalMet, done: (c) => asked(c, "drinks") > 0 && (!!c.s.drink || !!c.s.noAlcohol || asked(c, "drinks") >= 2 || !!c.s.wrapUp) },
    { ...eveningMission.food, when: (c) => c.step === "food_order" && c.s.replies.food_order === undefined },
    { lt: "Papasakok apie save", done: (c) => topicsDone(c) },
    { lt: "Atsakyk į greitus klausimus", optional: true, when: (c) => !!c.s.qfStarted && !c.s.goalMet, done: (c) => !!c.s.qfStarted && !!c.s.qfDone },
    { ...eveningMission.mishap, when: (c) => mishaps.some((st) => st.id === c.step && !st.done(c)) },
    { ...eveningMission.pause, when: (c) => c.step === pause.id && !pause.done(c) },
    { ...eveningMission.spicy, when: (c) => spicy.some((st) => st.id === c.step && !st.done(c)) },
    { lt: "Susitark dėl sąskaitos", optional: true, when: (c) => !!c.s.checkShown && !c.s.goalMet, done: (c) => !!c.s.checkShown && (!!c.s.checkDone || asked(c, "check") >= 2 || !!c.s.checkPlan) },
    { lt: "Susitark vėl susitikti", done: (c) => !!c.s.dayAgreed },
  ],
  steps: [
    ...([
      ["late", [{ lt: "Pasakyti, kad nieko tokio", hint: "hello_late" }, { lt: "Pagirti", hint: "compliments" }]],
      ["early", [{ lt: "Padėkoti už komplimentą", hint: "hello_early" }, { lt: "Pagirti", hint: "compliments" }]],
      ["meet", [{ lt: "Pasisveikinti", hint: "hello_meet" }, { lt: "Pagirti", hint: "compliments" }]],
    ] as [string, { lt: string; hint: string }[]][]).map(([o, sug]) => ({
      id: "greet_" + o, when: (c: Ctx) => c.s.opening === o, done: (c: Ctx) => !!c.s.greeted,
      ask: (c: Ctx) => { if (c.s.greetSkip) { c.s.greetSkip = false; return; } c.say("hello_again"); },
      expects: ["greet_back", "compliment", "sorry_late", "reassure", "you_too", "intro_ctx"],
      suggest: sug,
      yes: (c: Ctx) => { hi(c); }, no: (c: Ctx) => { hi(c); },
    })),
    ...firstImpression,
    { id: "drinks", when: (c) => c.s.askDrinks && !c.s.wrapUp, done: (c) => !!c.s.drink || !!c.s.noAlcohol || asked(c, "drinks") >= 2,
      ask: (c) => { bump(c, "drinks"); if (c.s.drinkBack) { c.s.drinkBack = false; c.say("ask_drinks_back"); } else c.say("ask_drinks"); },
      expects: ["drink_ans", "same_drink_ans", "no_alcohol", "ask_drink", "me_too_ctx", "no_drink_ctx", "and_you"],
      suggest: [suggestHint("mh_drinks_reply"), { lt: "Pasirinkti gėrimą", hint: "drinks", options: "drink" }],
      no: (c) => { H.no_alcohol(c, {}, { intent: "no_alcohol", slots: {}, tags: [] }); },
      yes: (c) => { if (POLITE_NO.test(c.heard)) H.no_alcohol(c, {}, { intent: "no_alcohol", slots: {}, tags: [] }); } },
    ...food.map((st) => st.id !== "food_order" ? st : {
      ...st,
      ask: (c: Ctx) => {
        if (!c.s.drinksBanter) {
          if (c.s.noAlcohol || c.s.drink) c.say(c.s.noAlcohol ? "mh_drinks_company" : "mh_drinks_glance");
          if (asked(c, "drinks") > 0) louBeat(c, "mh_lou_drink_beat");
          c.s.drinksBanter = true;
        }
        st.ask(c);
      },
    }),
    ...TOPICS.flatMap((tp): StepDef[] => [{
      id: tp,
      when: (c: Ctx) => !c.s.wrapUp && ((c.s.topics as Topic[]).includes(tp) || c.s.askBackShort === tp),
      done: (c: Ctx) => !!c.s.ans[tp] || (asked(c, tp) >= 2 && c.s.askBackShort !== tp),
      ask: (c: Ctx) => {
        bump(c, tp);
        c.s.lastTopic = tp;
        if (c.s.told[tp] || c.s.askBackShort === tp) { c.s.askBackShort = undefined; c.say("ask_back"); return; }
        if (tp === "job") c.say("ask_job");
        else if (tp === "hobby") c.say("ask_hobby");
        else if (tp === "travel") c.say("ask_travel", { C: c.s.country });
        else c.say("ask_music");
      },
      expects: tp === "job" ? ["job_ans", "job_ctx", "no_job", "ask_job", "and_you"] : tp === "hobby" ? ["hobby_ans", "no_hobby", "ask_hobby", "and_you"]
        : tp === "travel" ? ["travel_yes_ctx", "travel_no_ctx", "ask_travel", "ask_travel_general", "and_you"] : ["music_ans", "no_music", "ask_music", "and_you"],
      suggest: tp === "job" ? [{ lt: "Papasakoti apie savo darbą", hint: "job" }, { lt: "Paklausti to paties", hint: "ask_back" }]
        : tp === "hobby" ? [{ lt: "Papasakoti apie pomėgius", hint: "hobbies", options: "hobby" }, { lt: "Paklausti to paties", hint: "ask_back" }]
        : tp === "travel" ? [{ lt: "Atsakyti, ar esi ten buvęs(-usi)", hint: "travel" }, { lt: "Paklausti to paties", hint: "ask_back" }]
        : [{ lt: "Papasakoti, kokią muziką mėgsti", hint: "music", options: "genre" }, { lt: "Paklausti to paties", hint: "ask_back" }],
      yes: tp === "travel" ? (c: Ctx) => { answered(c, "travel"); c.s.told.travel = true; c.say("travel_yes_react"); } : undefined,
      no: tp === "travel" ? (c: Ctx) => { answered(c, "travel"); c.say("travel_no_react", { C: c.s.country }); } : undefined,
    }, topicFollowups[tp]]),
    { id: "qf", when: (c) => !!c.s.quick && !c.s.wrapUp, done: (c) => !!c.s.qfDone,
      ask: (c) => {
        if (!c.s.qfStarted) {
          c.s.qfStarted = true;
          // The camera is Lou's lightning-round alternative on these visits.
          if (c.s.mishap === "phone" && c.s.qfOrder.includes(1)) {
            c.s.qfOrder = c.s.qfOrder.map((n: number) => n === 1 ? [0, 2].find((id) => !c.s.qfOrder.includes(id)) : n);
          }
          c.twist("quick_questions");
          c.say("qf_intro");
        }
        c.say(QF[(c.s.qfOrder as number[])[0]].line);
        quick(c, 0);
      }, expects: ["qf_ctx"],
      suggest: [{ lt: "Greitai atsakyti", hint: "quick_coffee" }] },
    ...lightning,
    ...mishaps,
    pause,
    ...spicy,
    { ...lookingFor, expects: [...lookingFor.expects!, "and_you"] },
    { id: "looking_vulnerable", when: (c) => activeEvening(c) && !!c.s.lookingFor && !c.s.intentAdmitted,
      done: (c) => !!c.s.intentAdmitted,
      ask: admitIntentions,
      expects: ["nervous", "react_nice", "and_you"], suggest: [{ lt: "Paklausti to paties", hint: "ask_back" }],
      yes: () => {}, no: () => {},
    },
    dessert,
    // An early agreement still skips the payment offer and the game.
    { id: "check", when: (c) => c.s.askCheck && !!c.s.checkPlan && !c.s.declined,
      done: (c) => !!c.s.checkDone,
      ask: (c) => {
        showCheck(c);
        c.say("mh_check_reach");
        louBeat(c, "mh_lou_check");
        settlePlan(c);
      },
      expects: ["pay_all", "split", "accept_offer"],
      suggest: [{ lt: "Pasiūlyti sumokėti arba pasidalinti", hint: "check" }],
      yes: () => {}, no: () => {},
    },
    { id: "check_negotiation", when: checkStillOpen,
      done: (c) => !!c.s.checkCounter,
      ask: (c) => {
        showCheck(c);
        if (!c.s.partnerOffered) {
          c.s.partnerOffered = true;
          c.say("mh_check_reach");
          c.say("partner_offers");
          louBeat(c, "mh_lou_check");
        } else c.say("so_check");
      },
      expects: [...CHECK_CHOICES, "lou_fun_ctx"],
      suggest: (c) => [suggestHint("mh_check_open_reply"), ...(canJokeAboutLou(c) ? [suggestHint("mh_lou_play")] : [])],
      yes: (c) => settleNegotiation(c, "partner"), no: (c) => settleNegotiation(c, "split"),
    },
    { id: "check_counter", when: (c) => checkStillOpen(c) && !!c.s.checkCounter,
      done: (c) => !!c.s.checkDone,
      ask: (c) => c.say("mh_check_insist"),
      expects: CHECK_CHOICES,
      suggest: [suggestHint("mh_check_counter_reply")],
      yes: (c) => settleNegotiation(c, "partner"), no: (c) => settleNegotiation(c, "split"),
    },
    {
      ...checkGame,
      done: (c) => !!c.s.checkDone,
      ask: (c) => { delete c.s.replies.check_throw; checkGame.ask(c); },
    },
    {
      ...checkTie,
      done: (c) => !!c.s.checkDone,
      ask: (c) => { delete c.s.replies.check_tie; checkTie.ask(c); },
    },
    { id: "check_result", when: (c) => !c.s.declined && !!c.s.checkResult,
      done: (c) => asked(c, "check_result") > 0,
      ask: (c) => { bump(c, "check_result"); c.say(c.s.checkResult === "partner" ? "my_pleasure" : "thanks_pay"); },
      expects: ["g_ok", "g_thanks"], suggest: [{ lt: "Atsakyti: taip arba ne", hint: "g_yesno" }],
      yes: () => {}, no: () => {},
    },
    { id: "cold", when: (c) => activeEvening(c) || !!c.s.coldTwist && !c.s.declined, done: (c) => !!c.s.coldAsked,
      ask: (c) => { c.s.coldAsked = true; if (c.s.coldTwist) c.twist("cold"); c.say("cold"); },
      expects: ["offer_jacket"], suggest: [{ lt: "Pasiūlyti savo švarką", hint: "jacket" }],
      yes: () => {}, no: () => {},
    },
    { ...outside, expects: [...outside.expects!, "outside_jacket_ctx", "outside_walk_ctx", "offer_jacket", "walk_home", "compliment"] },
    { id: "nice", when: (c) => !c.s.declined, done: (c) => !!c.s.niceTime || !!c.s.niceSaid,
      ask: (c) => { c.s.niceSaid = true; c.say("nice_time"); },
      expects: ["nice_time", "thanks_evening", "me_too_ctx"],
      suggest: [{ lt: "Pasakyti, kad ir tau buvo smagu", hint: "nice_time" }, { lt: "Paklausti, ar galite vėl susitikti", hint: "again", options: "activity" }],
      yes: (c) => { c.s.niceTime = true; } },
    { id: "again", when: (c) => !c.s.declined && endingOf(c) === "lots", done: (c) => !!c.s.againOk,
      ask: (c) => {
        startEnding(c, "lots");
        c.say("can_i_see_you");
        c.say("mh_end_plan");
      },
      expects: ["end_jazz_yes_ctx", "end_decline_ctx", "agree_again", "decline_again", "see_again", "propose_day", "me_too_ctx", "hesitate", "no_date_ctx"],
      suggest: [suggestHint("mh_end_jazz_reply"), suggestHint("mh_end_decline_reply")],
      yes: (c) => { if (POLITE_NO.test(c.heard)) declineDate(c); else acceptInvitation(c, {}); },
      no: declineDate,
      help: (c) => { c.say("think_about_it"); } },
    { id: "again_wait", when: (c) => !c.s.declined && endingOf(c) === "some", done: (c) => !!c.s.againOk,
      ask: (c) => {
        startEnding(c, "some");
        if (!c.s.niceSaid) { c.s.niceSaid = true; c.say("nice_time"); }
        c.say("mh_end_wait");
      },
      expects: ["end_wait_ask_ctx", "end_wait_thanks_ctx", "end_decline_ctx", "see_again", "propose_day", "no_date_ctx", "decline_again"],
      suggest: [suggestHint("mh_end_wait_reply"), suggestHint("mh_end_decline_reply")],
      no: declineDate,
    },
    { id: "again_coffee", when: (c) => !c.s.declined && endingOf(c) === "different", done: (c) => !!c.s.againOk,
      ask: (c) => {
        startEnding(c, "different");
        c.say("mh_end_different");
        c.say("mh_end_coffee");
      },
      expects: ["end_coffee_yes_ctx", "end_coffee_later_ctx", "end_decline_ctx", "end_coffee_no_ctx", "no_date_ctx", "decline_again", "hesitate"],
      suggest: [suggestHint("mh_end_coffee_reply"), suggestHint("mh_end_decline_reply")],
      yes: (c) => {
        if (POLITE_NO.test(c.heard)) declineDate(c);
        else if (/^\W*(yes|yeah|yep|yup|sure|absolutely|of course)\b/i.test(c.heard)) acceptInvitation(c, {});
      },
      no: declineDate,
    },
    { id: "day", when: (c) => !!c.s.againOk && !c.s.declined, done: (c) => !!c.s.dayAgreed,
      ask: (c) => {
        if (c.s.offerDay) { c.say("are_you_free_on", { D: c.s.offerDay }); return; }
        c.s.offerDay = c.s.busySat ? "sunday" : "saturday"; c.s.dayOffered = true;
        c.say("are_you_free_on", { D: c.s.offerDay });
      },
      expects: ["propose_day", "agree_again", "decline_again", "day_ctx", "no_date_ctx", "end_decline_ctx", "end_coffee_later_ctx"],
      suggest: (c) => [{ lt: "Sutikti dėl dienos", hint: "day_answer" },
        ...(c.s.ending === "different" ? [suggestHint("mh_end_decline_reply")] : [{ lt: "Pasiūlyti kitą dieną ar veiklą", hint: "again", options: "activity" }]),
      ],
      yes: (c) => dayYes(c),
      no: (c) => { if (c.s.offerDay === "saturday") { c.s.offerDay = "sunday"; c.say("how_about_sunday"); c.hold(); } else { c.s.offerDay = "friday"; c.say("when_free"); c.hold(); } } },
  ],

  init: (c) => {
    c.s.ans = {}; c.s.told = {}; c.s.replies = {};
    c.s.spark = 0; c.s.sparkMoments = []; c.s.louBeats = [];
    const r = c.rng();
    c.s.opening = r < 0.35 ? "late" : r < 0.7 ? "early" : "meet";
    c.s.topics = draw(c, TOPICS, 3);
    c.s.country = c.pick(TRIP);
    c.s.askDrinks = true;
    c.s.likeJobQ = c.chance(0.35);
    c.s.askCheck = true;
    c.s.quick = true;
    c.s.qfOrder = draw(c, [0, 1, 2], 2);
    c.s.lightning = draw(c, LIGHTNING, 2);
    c.s.mishap = c.pick(MISHAPS);
    c.s.spicy = draw(c, SPICY, 2);
    c.s.busySat = c.visits >= 1 && c.chance(0.4);
    c.s.coldTwist = c.visits >= 1 && c.chance(0.3);
    c.s.livesClose = c.chance(0.35);
  },

  start: (c) => {
    c.speaker(partnerOf(c));
    const o = c.s.opening;
    if (o === "late") c.say("open_late");
    else if (o === "early") { c.say("open_early"); c.s.complimented = true; }
    else c.say("open_meet");
    c.s.greetSkip = true;
  },

  handlers: H,

  finish: (c) => {
    if (c.s.declined) { c.say("good_night"); c.end(); return; }
    if (!c.s.dayAgreed) { closeWithoutBooking(c); return; }
    win(c);
    c.say("text_me");
    const bye = (cc: Ctx) => {
      if (once(cc, "bye")) cc.say(/\byou too\b|text me too/i.test(cc.heard || "") ? "will_too" : "good_night");
      cc.end();
    };
    // The evening is over: any friendly answer ends it with a goodbye.
    const on: Record<string, (cc: Ctx) => void> = {};
    for (const k of Object.keys(date.intents)) if (!k.endsWith("_ctx")) on[k] = bye;
    for (const k of ["g_bye", "g_thanks", "g_ok", "g_hello", "g_howareyou_answer", "g_sorry"]) on[k] = bye;
    c.expect({
      id: "closing", expects: ["text_reply"], hints: ["goodbye"], suggest: [{ lt: "Atsisveikinti", hint: "goodbye" }],
      on, yes: bye, no: bye,
    });
  },

  tests: [
    ...eveningTests,
    { say: "A glass of water for me. And you?", intent: "drink_ans", step: "drinks", slots: { drink: "water" } },
    { say: "White wine, please.", intent: "drink_ans", step: "drinks", slots: { drink: "white_wine" } },
    { say: "No alcohol for me, thanks.", intent: "no_alcohol", step: "drinks", not: ["drink_ans"] },
    { say: "Something without alcohol", intent: "no_alcohol", step: "drinks", not: ["drink_ans"] },
    { say: "No booze for me", intent: "no_alcohol", step: "drinks", not: ["drink_ans"] },
    // logic audit (5 Nov 2026): a no to the date itself; no drink
    { say: "I'd rather not.", intent: "no_date_ctx", step: "again" },
    { say: "Let's just be friends.", intent: "no_date_ctx", step: "again" },
    { say: "No, sorry, I don't think it's a good idea.", intent: "no_date_ctx", step: "day" },
    { say: "I'm fine, thanks.", intent: "no_drink_ctx", step: "drinks" },
    { say: "It's so nice to meet you!", intent: "greet_back", step: "greet" },
    { say: "Nice to meet you too!", intent: "greet_back", step: "greet" },
    { say: "You look great!", intent: "compliment", step: "greet" },
    { say: "Thanks, you too!", intent: "you_too", step: "greet", not: ["g_bye"] },
    { say: "Sorry I'm late!", intent: "sorry_late", step: "greet" },
    { say: "No worries!", intent: "reassure", step: "greet" },
    { say: "I love your jacket", intent: "compliment" },
    { say: "The view is beautiful!", intent: "view" },
    { say: "A glass of white wine, please", intent: "drink_ans", step: "drinks", slots: { drink: "white_wine" } },
    { say: "I'll have a beer", intent: "drink_ans", step: "drinks", slots: { drink: "beer" } },
    { say: "Same for me", intent: "same_drink_ans", step: "drinks" },
    { say: "I don't drink", intent: "no_alcohol", step: "drinks", not: ["drink_ans"] },
    { say: "What are you having?", intent: "ask_drink", step: "drinks" },
    { say: "I'm a nurse. And you?", intent: "job_ans", step: "job", slots: { job: "nurse" } },
    { say: "I work in IT", intent: "job_ans", step: "job" },
    { say: "I'm an astronaut", intent: "job_ctx", step: "job" },
    // "I'm a little nervous" gets a reaction (BUG-REVIEW, still open: s84)
    { say: "I'm a little nervous.", intent: "nervous", step: "job", not: ["job_ctx"] },
    { say: "Sorry, I'm a bit nervous.", intent: "nervous", step: "greet_early" },
    { say: "It's my first date in years.", intent: "nervous", step: "job" },
    { say: "I'm a little nervous. I'm a nurse.", intent: "nervous", step: "job" },
    { say: "I'm not nervous.", intent: "none", not: ["nervous"] },
    // the shared leaving phrases work here too (BUG-REVIEW, still open: s84 and s86)
    { say: "Sorry, I have to go.", intent: "g_bye", step: "job" },
    { say: "I'll call you later.", intent: "g_bye", step: "again" },
    { say: "I have to go, I'm driving.", intent: "g_bye", step: "job", not: ["no_alcohol"] },
    { say: "I don't have to go.", intent: "none" },
    { say: "I'm retired", intent: "no_job", step: "job" },
    { say: "What do you do?", intent: "ask_job" },
    { say: "I love cooking and hiking", intent: "hobby_ans", step: "hobby" },
    { say: "In my free time I like to read", intent: "hobby_ans", step: "hobby" },
    { say: "What do you do for fun?", intent: "ask_hobby" },
    { say: "No, never. But I'd love to go!", intent: "travel_no_ctx", step: "travel", not: ["travel_yes_ctx"] },
    { say: "I haven't been there yet", intent: "travel_no_ctx", step: "travel", not: ["travel_yes_ctx"] },
    { say: "Yes, I have! And you?", intent: "travel_yes_ctx", step: "travel" },
    { say: "Have you ever been to Lithuania?", intent: "ask_travel", slots: { country: "lithuania" } },
    { say: "Mostly jazz", intent: "music_ans", step: "music", slots: { genre: "jazz" } },
    { say: "A bit of everything", intent: "music_ans", step: "music" },
    { say: "What about you?", intent: "and_you" },
    { say: "Let me get this", intent: "pay_all", step: "check" },
    { say: "Let's split it", intent: "split", step: "check" },
    { say: "Can we split the bill?", intent: "split", step: "check" },
    { say: "I had a really nice time tonight", intent: "nice_time", step: "nice" },
    { say: "Can I see you again?", intent: "see_again" },
    { say: "Would you like to get coffee on Saturday?", intent: "propose_day", slots: { activity: "coffee", day: "saturday" } },
    { say: "I'd love that!", intent: "agree_again", step: "again" },
    { say: "Sorry, I don't think so", intent: "decline_again", step: "again", not: ["agree_again"] },
    { say: "Sorry, I'm busy on Saturday", intent: "decline_again", step: "day", not: ["agree_again"] },
    { say: "Saturday works for me", intent: "agree_again", step: "day" },
    { say: "Can I walk you home?", intent: "walk_home" },
    { say: "Here, take my jacket", intent: "offer_jacket" },
    { say: "Dogs, definitely", intent: "qf_ctx", step: "qf" },
    { say: "I will! You too!", intent: "text_reply" },
    { say: "the purple elephant sings loudly", intent: "none" },
    { say: "Pizza helicopter", intent: "none" },
    // wider phrasing (learner English and natural alternatives)
    { say: "Hello! You are very beautiful", intent: "compliment" },
    { say: "Hi! You look just like your photos", intent: "compliment" },
    { say: "Only five minutes, no problem", intent: "reassure" },
    { say: "I just arrived too", intent: "reassure" },
    { say: "A glass of wine, please", intent: "drink_ans", step: "drinks", slots: { drink: "white_wine" } },
    { say: "I'm driving, so just a lemonade", intent: "drink_ans", step: "drinks", slots: { drink: "lemonade" } },
    { say: "I am working like a driver", intent: "job_ans", step: "job", slots: { job: "driver" } },
    { say: "My job is nurse", intent: "job_ans", step: "job", slots: { job: "nurse" } },
    { say: "I like walking with my dog", intent: "hobby_ans", step: "hobby", slots: { hobby: "walking" } },
    { say: "Yes, two years ago", intent: "travel_yes_ctx", step: "travel" },
    { say: "Lithuanian music", intent: "music_ans", step: "music" },
    { say: "I invite you", intent: "pay_all", step: "check" },
    { say: "Can we pay separately?", intent: "split", step: "check" },
    { say: "Would you like my coat?", intent: "offer_jacket" },
    { say: "I enjoyed it very much", intent: "nice_time", step: "nice" },
    { say: "Saturday evening?", intent: "day_ctx", step: "day", slots: { day: "saturday" } },
    // meaning must not flip
    { say: "I can't on Saturday, but Sunday is fine", intent: "propose_day", step: "day", slots: { day: "sunday" }, not: ["agree_again"] },
    { say: "I'm free on Sunday", intent: "propose_day", step: "day", slots: { day: "sunday" }, not: ["agree_again"] },
    { say: "No wine for me", intent: "no_alcohol", step: "drinks", not: ["drink_ans"] },
    { say: "I'm not free on Saturday", intent: "decline_again", step: "day", not: ["agree_again"] },
    { say: "Not yet, but it's on my list", intent: "travel_no_ctx", step: "travel", not: ["travel_yes_ctx"] },
    { say: "No, I wasn't there", intent: "travel_no_ctx", step: "travel", not: ["travel_yes_ctx"] },
    { say: "I don't want to see you again", intent: "decline_again", step: "again", not: ["agree_again", "see_again"] },
    { say: "Sorry, I'm a little late.", intent: "sorry_late", not: ["job_ctx"] },
    { say: "I'm sorry, I was a little late.", intent: "sorry_late", step: "job", not: ["job_ctx"] },
    { say: "Can I pay?", intent: "pay_all", step: "check" },
    { say: "Maybe we split?", intent: "split", step: "check" },
    { say: "We can share.", intent: "split", step: "check" },
    { say: "I can't pay tonight, sorry.", intent: "none", step: "check" },
    { say: "Do you like your job?", intent: "ask_like_job" },
    { say: "Wow, that sounds interesting.", intent: "react_nice" },
    { say: "I like reading and walking by the sea.", intent: "hobby_ans", step: "hobby", not: ["g_bye"] },
    { say: "I teach English at a school.", intent: "job_ans" },
    // a travel answer with a question back ("Have you?" was lost or not understood)
    { say: "Yes, I have! Have you?", intent: "travel_yes_ctx", step: "travel", not: ["travel_no_ctx"] },
    { say: "Yes, I have. Have you been there?", intent: "travel_yes_ctx", step: "travel" },
    { say: "No, never. Have you?", intent: "travel_no_ctx", step: "travel", not: ["travel_yes_ctx"] },
    { say: "No, I haven't. Have you been there?", intent: "travel_no_ctx", step: "travel", not: ["travel_yes_ctx"] },
    { say: "Not yet. Have you?", intent: "travel_no_ctx", step: "travel", not: ["travel_yes_ctx"] },
    { say: "Have you?", intent: "and_you", step: "travel", not: ["travel_yes_ctx", "travel_no_ctx"] },
    // the check before it comes (during the small talk)
    { say: "Let's split the check.", intent: "split", step: "job" },
    { say: "Let's not split the check.", intent: "none", not: ["split"] },
  ],

  sims: [
    // Auto overrides answer their matching context while the earlier phases play normally.
    { name: "water spill: two offers of help count once",
      setup: (s) => { s.mishap = "spill"; }, turns: ["Nice to meet you too."],
      auto: { ...AUTO, mishap_spill: "I'll move the plates", spill_retry: "I'll hold the glass" },
      expect: { complete: true, state: { replies: { mishap_spill: "practical", spill_retry: "hold" } } } },
    { name: "wrong order: offer your meal and decline the cod",
      setup: (s) => { s.mishap = "wrong"; }, turns: ["Nice to meet you too."],
      auto: { ...AUTO, mishap_wrong: "Want some of mine?", wrong_taste: "No, but thanks." },
      expect: { complete: true, state: { replies: { mishap_wrong: "kind", wrong_taste: "no" } } } },
    { name: "Lou's camera: the phone goes down and the compliment is returned",
      setup: (s) => { s.mishap = "phone"; }, turns: ["Nice to meet you too."],
      auto: { ...AUTO, mishap_phone: "Go ahead, check it", phone_resume: "I like talking to you too" },
      expect: { complete: true, state: { replies: { mishap_phone: "check", phone_resume: "mutual" } } } },
    { name: "friendly date: the partner asks first with a jazz plan", turns: [], auto: FRIENDLY_AUTO,
      expect: { complete: true, state: { replies: { awkward_pause: "compliment" }, lookingFor: "serious", dessert: "share",
        ending: "lots", partnerAsked: true, secondDatePlan: "jazz", dayAgreed: true } } },
    { name: "quiet date: the partner rescues the pause and the learner asks", turns: [], auto: PASSIVE_AUTO,
      expect: { complete: true, state: { replies: { awkward_pause: "pass" }, dessert: "no", ending: "some",
        partnerAsked: false, learnerAsked: true, dayAgreed: true } } },
    { name: "different things: a casual answer leads to coffee despite spark", turns: [],
      auto: { ...FRIENDLY_AUTO, looking_for: "I'm not looking for anything serious", dessert: "I want my own." },
      expect: { complete: true, state: { lookingFor: "casual", dessert: "own", ending: "different", partnerAsked: true,
        secondDatePlan: "coffee", activity: "coffee", dayAgreed: true } } },
    { name: "ask back first at the intentions question, then answer",
      turns: [], auto: { ...FRIENDLY_AUTO, looking_for: "And you?", looking_reply: "Let's see where it goes." },
      expect: { complete: true, state: { lookingFor: "open", intentAdmitted: true, dayAgreed: true } } },
    { name: "unsure about intentions: still agree on another day",
      turns: ["Nice to meet you too."], auto: { ...AUTO, looking_for: "I don't know yet" },
      expect: { complete: true, state: { lookingFor: "unsure", dayAgreed: true } } },
    { name: "the first insist gets a friendly counter and the second settles for the learner",
      turns: [], auto: { ...FRIENDLY_AUTO, check_counter: "Seriously, let me get it." },
      expect: { complete: true, state: { checkCounter: true, checkDone: "learner", checkGame: undefined } } },
    { name: "rock beats scissors: the partner pays",
      setup: (s) => { s.checkMove = "scissors"; }, turns: [], auto: FRIENDLY_AUTO,
      expect: { complete: true, state: { checkThrow: { learner: "rock", partner: "scissors" }, checkResult: "partner", checkDone: "partner" } } },
    { name: "paper beats rock: the learner pays",
      setup: (s) => { s.checkMove = "paper"; }, turns: [], auto: FRIENDLY_AUTO,
      expect: { complete: true, state: { checkThrow: { learner: "rock", partner: "paper" }, checkResult: "learner", checkDone: "learner" } } },
    { name: "rock-paper-scissors draw: split the check",
      setup: (s) => { s.checkMove = "rock"; }, turns: [], auto: FRIENDLY_AUTO,
      expect: { complete: true, state: { checkDraws: 1, checkDone: "split", checkResult: undefined, dayAgreed: true } } },
    { name: "a graceful no to jazz",
      turns: [], auto: { ...FRIENDLY_AUTO, again: "Thanks, but I'll pass." },
      expect: { complete: false, state: { ending: "lots", declined: true, dayAgreed: undefined } } },
    { name: "a graceful no at the hopeful pause",
      turns: [], auto: { ...PASSIVE_AUTO, again_wait: "I don't think we should." },
      expect: { complete: false, state: { ending: "some", declined: true, dayAgreed: undefined } } },
    { name: "a graceful no to coffee",
      turns: [], auto: { ...FRIENDLY_AUTO, looking_for: "Nothing serious", again_coffee: "No, but thank you." },
      expect: { complete: false, state: { ending: "different", declined: true, dayAgreed: undefined } } },
    { name: "a graceful no to meeting at the scheduling prompt",
      turns: [], auto: { ...FRIENDLY_AUTO, day: "I'd rather not meet again." },
      expect: { complete: false, state: { declined: true, dayAgreed: undefined } } },
    { name: "coffee: the learner asks to think about it",
      turns: [], auto: { ...FRIENDLY_AUTO, looking_for: "Just something fun", again_coffee: "Can I think about it?" },
      expect: { complete: false, state: { ending: "different", endingClosed: true, dayAgreed: undefined } } },
    { name: "the hopeful pause: thanks alone is a warm close",
      turns: [], auto: { ...PASSIVE_AUTO, again_wait: "Thanks for tonight" },
      expect: { complete: false, state: { ending: "some", endingClosed: true, dayAgreed: undefined } } },
    { name: "alcohol declined even when water is ordered",
      turns: ["Nice to meet you too."], auto: { ...AUTO, drinks: "No alcohol for me, thanks. A glass of water for me. And you?" },
      expect: { complete: true, state: { noAlcohol: true, drink: "water" } } },
    { name: "short walk: the learner says they are heading home",
      turns: [], auto: { ...FRIENDLY_AUTO, outside: "I'm heading home" },
      expect: { complete: false, state: { replies: { outside: "leave" }, endingClosed: true, dayAgreed: undefined } } },
    { name: "warm first date", turns: [
      "Hi! It's so nice to meet you!", "Let's split it", "I had a really nice time too", "I'd love that!", "Saturday works for me!", "I will! Good night!",
    ], expect: { complete: true }, auto: AUTO },
    { name: "learner leads and asks back", turns: [
      "You look great! Sorry I'm late.", "What would you like to drink?", "Same for me", "Let me get this", "Thank you for a lovely evening",
      "Can I see you again?", "Would you like to get coffee on Sunday?", "You too! Good night!",
    ], expect: { complete: true }, auto: AUTO },
    // the whole date in short answers: the compliment, the drink, two topics, then the walk home and a plan
    { name: "short answers and a plan", turns: [
      "Hi! Thanks, you too!", "White wine, please.", "I'm a nurse.", "No, never.", "Can I walk you home?", "Let me get this.", "Me too!", "Yes!",
      "How about Friday?", "Good night!",
    ], expect: { complete: true }, auto: AUTO,
      setup: (s) => {
        s.opening = "early"; s.topics = ["job", "travel"]; s.askDrinks = true; s.likeJobQ = false; s.askCheck = true;
        s.quick = false; s.busySat = false; s.coldTwist = false; s.ending = "lots";
      } },
    { name: "nervous, then almost leaving", turns: [
      "Hi! Sorry, I'm a little nervous.", "Sorry, I have to go.", "No, no, sorry!", "Let's split it", "I had a really nice time too", "I'd love that!", "Saturday works for me!", "I will! Good night!",
    ], expect: { complete: true }, auto: AUTO },
    { name: "questions back on every topic", turns: [
      "Hi, nice to meet you too!", "What are you having?", "I'll have a lemonade", "Let's split the check", "Me too!", "Absolutely!", "Sure!", "Bye!",
    ], expect: { complete: true }, auto: { ...AUTO, job: "I work at a hotel. What do you do?", hobby: "I love yoga. What about you?", travel: "Yes, I have! Have you?", music: "A bit of everything. And you?" } },
    // "Yes! Have you?": the yes answers the travel question before the question back
    { name: "travel: yes, then a question back", setup: (s) => { s.topics = ["job", "travel"]; s.askDrinks = false; },
      turns: ["Hi! Nice to meet you!"],
      auto: { ...AUTO, job: "I'm a teacher. And you?", travel: "Yes! Have you?", check_negotiation: "Let's split it" },
      expect: { complete: true, state: { ans: { travel: true }, told: { travel: true } } } },
    // Splitting the check after the drinks, before it comes: "Sure, when it comes!", and when it comes the partner
    // doesn't offer to pay (bug fix 27 Sep: "Ha! We haven't even ordered yet!" after ordering). The partner would
    // offer on this visit (partnerPays).
    { name: "the check: splitting it before it comes", turns: [
      "Hi! It's so nice to meet you!", "A glass of white wine, please", "Can we split the check?", "I'm a teacher. And you?", "No, never. But I'd love to go!",
      "Let's split it", "I had a really nice time too", "I'd love that!", "Saturday works for me!", "I will! Good night!",
    ], expect: { complete: true, state: { checkPlan: "split", checkDone: "split", partnerOffered: undefined } }, auto: AUTO,
      setup: (s) => {
        s.topics = ["job", "travel"]; s.askDrinks = true; s.likeJobQ = false; s.askCheck = true;
        s.quick = false; s.busySat = false; s.coldTwist = false;
      } },
  ],
};

export default date;

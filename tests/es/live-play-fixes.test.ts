import { EDITION } from "../../src/edition";
import { gateAnswerEntry, gateOptions } from "../../src/game/road/phraseEntries";
import { standaloneGloss } from "../../src/content/phrase-context";
import { contextPair } from "../../src/content/phrase-context-key";
import { gateRecording, loadPhrasePool, phrasePrompt, warmGateRecordings } from "../../src/game/road/phrasePool";
import { motorboatGeometry, motorboatWaterMask } from "../../src/game/rides/shapes";
import { makeBoats, makeLanchas } from "../../src/game/world/town";
import { PropFader } from "../../src/game/fade";
import { cardKey, newCard, savedCaptionSentence, useCards } from "../../src/state/cards";
import { describe, expect, it } from "vitest";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { CueClock, GatePacer, FIRST_GATE_SECONDS } from "../../src/game/road/pacer";
import { keepRunPhrases, RunScore, SPEED_BONUS } from "../../src/game/road/run";
import { loadPool, wordPrompts, type Prompt } from "../../src/game/road/words";
import { wordKey } from "../../src/game/road/wordKinds";
import { Track } from "../../src/game/road/track";
import { palmFade } from "../../src/game/fade";
import { emptyProgress, sitProgress } from "../../src/state/progress";
import { loadSituation } from "../../src/content/situations/catalog";
import { GLOBAL } from "../../src/content/global";
import { NPCS } from "../../src/content/npcs";
import { Conversation } from "../../src/convo/dialogue";
import { specificOfferedAnswer } from "../../src/convo/specificForms";

const position = (x: number, y: number, z: number) => new Vector3(x, y, z);

describe("live word rides", () => {
  it("allows seven seconds for the first unhurried gate and keeps the later cue window", () => {
    const first = new GatePacer(12, 21, new CueClock(1), FIRST_GATE_SECONDS);
    const later = new GatePacer(first.distance, 21, new CueClock(1));
    expect(first.distance - 12).toBe(147);
    expect(later.distance - first.distance).toBe(84);
    first.step(6.99, first.distance);
    expect(first.crossed(first.distance)).toBe(false);
    first.step(0.01, first.distance);
    expect(first.crossed(first.distance)).toBe(true);
    later.step(3.99, later.distance);
    expect(later.crossed(later.distance)).toBe(false);
    later.step(0.01, later.distance);
    expect(later.crossed(later.distance)).toBe(true);
  });

  it("builds translation gates with three distinct options and no contextual gaps", async () => {
    const pool = await loadPool(emptyProgress(), [], () => true, true, true);
    expect(pool.gaps).toEqual([]);
    expect([...pool.words, ...pool.reserve ?? []].some(word => word.inContext)).toBe(false);
    const { listen } = wordPrompts(pool);
    expect(listen.length).toBeGreaterThan(2);
    for (const prompt of listen) {
      expect(new Set(prompt.options).size).toBe(3);
      expect(prompt.options[prompt.right]).toBe(prompt.word.lt);
    }
  });

  it("uses standalone Listo readings and excludes handover or acknowledgments from every board", async () => {
    const progress = emptyProgress();
    for (const id of ["s66-taxi", "s72-cafe", "s74-clothes"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const pool = await loadPool(progress, [], () => true, true, true);
    const lt = EDITION.helper === "lt";
    const blocked = new Set(lt ? ["štai", "aišku"] : ["there you go", "got it"]);
    const listo = (word: { en: string }) => wordKey(word.en) === "listo";
    expect(pool.words.filter(listo).map(({ lt }) => wordKey(lt)).some((lt) => blocked.has(lt))).toBe(false);
    const { listen, reserve } = wordPrompts(pool);
    const prompts = [...listen, ...reserve];
    const ready = prompts.find(({ word }) => listo(word) && word.situation === "s72-cafe")!;
    expect(ready.options[ready.right]).toBe(lt ? "Viskas paruošta" : "All set");
    const { sentence } = gateAnswerEntry(ready, "");
    expect(sentence.units).toEqual([{ en: "Listo.", lt: lt ? "Paruošta." : "All set." }]);
    expect([...prompts.flatMap(({ word, optionWords }) => [word, ...optionWords?.values() ?? []])]
      .filter(listo).some(({ lt }) => blocked.has(wordKey(lt)))).toBe(false);
  });

  it("keeps dialogue-only translations out of all boards and their review entries", async () => {
    const progress = emptyProgress();
    const lt = EDITION.helper === "lt";
    const contextual = [
      { en: "De tela.", lt: lt ? "Medžiaginis." : "Soft-sided.", situationId: "s65b-baggage" },
      { en: "Para comer.", lt: lt ? "Kur pavalgyti." : "Somewhere to eat.", situationId: "s69-local" },
      { en: "Un cuarto.", lt: lt ? "Ketvirtį kilogramo." : "A quarter kilo.", situationId: "s32-mercado" },
      { en: "¿A cuál?", lt: lt ? "Kokiems?" : "To what?", situationId: "s75-pharmacy" },
    ];
    for (const { situationId } of contextual) {
      progress.sits[situationId] = { ...sitProgress(progress, situationId), completions: 1 };
    }
    const cards = contextual.map((pair) => newCard({ ...pair, sentence: { en: pair.en, lt: pair.lt } }, 0));
    const pool = await loadPool(progress, cards, () => true, true, true);
    const { listen, reserve } = wordPrompts(pool);
    const prompts = [...listen, ...reserve];
    expect(prompts.length).toBeGreaterThan(2);
    const raw = new Set(pool.words.map(({ en, lt }) => contextPair(en, lt)));
    const boardPairs = new Set(prompts.flatMap(({ word, optionWords }) =>
      [word, ...optionWords?.values() ?? []].map(({ en, lt }) => contextPair(en, lt))));
    const reviewPairs = new Set(prompts.flatMap((prompt) => gateOptions(prompt, "")
      .map(({ sentence }) => contextPair(sentence.en, sentence.nat))));
    for (const { en, lt } of contextual) {
      const pair = contextPair(en, lt);
      expect(standaloneGloss(en, lt), pair).toBeNull();
      expect(raw.has(pair)).toBe(false);
      expect(boardPairs.has(pair)).toBe(false);
      expect(reviewPairs.has(pair)).toBe(false);
    }
  });

  it("uses standalone luck and baggage readings and blocks courtesy cards from re-entry", async () => {
    const progress = emptyProgress();
    for (const id of ["s33-small-talk", "s65b-baggage", "s74-clothes"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const lithuanian = EDITION.helper === "lt";
    const oldReadings = [
      { en: "¡Qué suerte!", lt: lithuanian ? "Jums pasisekė!" : "Lucky you!", situationId: "s33-small-talk" },
      { en: "Rígida.", lt: lithuanian ? "Kietas." : "Hard-shell.", situationId: "s65b-baggage" },
      { en: "¡Qué bueno!", lt: "Good for you!", situationId: "s33-small-talk" },
      { en: "¡Para servirle!", lt: lithuanian ? "Mielai!" : "My pleasure!", situationId: "s74-clothes" },
    ];
    const cards = oldReadings.map((pair) => newCard({ ...pair, sentence: { en: pair.en, lt: pair.lt } }, 0));
    const pool = await loadPool(progress, cards, () => true, true, true);
    const { listen, reserve } = wordPrompts(pool);
    const prompts = [...listen, ...reserve];
    const luck = prompts.find(({ word }) => wordKey(word.en) === "qué suerte")!;
    const rigid = prompts.find(({ word }) => wordKey(word.en) === "rígida")!;
    expect(luck.options[luck.right]).toBe(lithuanian ? "Kaip pasisekė" : "What luck");
    expect(rigid.options[rigid.right]).toBe(lithuanian ? "kieta" : "rigid");
    const options = new Set(prompts.flatMap(({ word, optionWords }) =>
      [word, ...optionWords?.values() ?? []].map(({ en, lt }) => contextPair(en, lt))));
    for (const { en, lt } of oldReadings) expect(options.has(contextPair(en, lt))).toBe(false);

    const { sentence } = gateAnswerEntry(luck, "");
    expect(sentence.units).toEqual(lithuanian
      ? [{ en: "¡Qué", lt: "Kokia" }, { en: "suerte!", lt: "sėkmė!" }]
      : [{ en: "¡Qué", lt: "What" }, { en: "suerte!", lt: "luck!" }]);
    const before = useCards.getState();
    try {
      useCards.setState({ cards: [], keys: new Set() });
      const score = new RunScore();
      score.answer(luck, luck.right);
      expect(keepRunPhrases(score)).toBe(1);
      expect(savedCaptionSentence(useCards.getState().cards[0])).toEqual(sentence);
    } finally { useCards.setState(before, true); }
  });

  it("aligns exclamations and swimming strokes even when the learner brings an earlier card", async () => {
    const lt = EDITION.helper === "lt";
    const examples = [
      { en: "¡Qué amable!", old: lt ? "Labai malonu iš Jūsų pusės!" : "That's so kind of you!",
        nat: lt ? "Kaip malonu!" : "How kind!", gloss: lt ? ["Kaip", "malonu!"] : ["How", "kind!"], sit: "s69-local" },
      { en: "¡Muy corto!", old: lt ? "Per trumpas!" : "Too short!", nat: lt ? "Labai trumpas!" : "Very short!",
        gloss: lt ? ["Labai", "trumpas!"] : ["Very", "short!"], sit: "s33-small-talk" },
      { en: "Brazadas largas.", old: lt ? "Ilgais mostais." : "Long strokes.", nat: lt ? "Ilgi mostai." : "Long strokes.",
        gloss: lt ? ["Mostai", "ilgi."] : ["Strokes", "long."], sit: "x01-surf" },
    ];
    if (!lt) examples.push({ en: "¡Qué emoción!", old: "I can't wait!", nat: "So exciting!",
      gloss: ["What", "excitement!"], sit: "s83-invite-call" });
    const progress = emptyProgress();
    const cards = examples.map(({ en, old, sit }) => {
      progress.sits[sit] = { ...sitProgress(progress, sit), completions: 1 };
      return newCard({ en, lt: old, sentence: { en, lt: old }, situationId: sit }, 0);
    });
    const pool = await loadPool(progress, cards, () => true, true, true);
    for (const { en, nat, gloss } of examples) {
      const matches = pool.words.filter(word => wordKey(word.en) === wordKey(en));
      expect(matches.length, en).toBeGreaterThan(0);
      for (const word of matches) {
        expect(word.sentence?.nat).toBe(nat);
        expect(word.sentence?.units.map(unit => unit.lt)).toEqual(gloss);
      }
    }
  });

  it("carries the standalone greeting and reaction from the winning board to the saved card", async () => {
    const lt = EDITION.helper === "lt";
    const progress = emptyProgress();
    for (const id of ["s33-small-talk", "s67b-bus", "s31-doctor", "s74-clothes"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const pool = await loadPool(progress, [], () => true, true, true);
    const { listen, reserve } = wordPrompts(pool);
    const prompts = [...listen, ...reserve];
    const expected = [
      { target: "Buenos días", nat: lt ? "Labas rytas!" : "Good morning!" },
      { target: "Qué bueno", nat: lt ? "Kaip gerai!" : "That’s great!" },
    ];
    const before = useCards.getState();
    try {
      useCards.setState({ cards: [], keys: new Set() });
      for (const { target, nat } of expected) {
        const readings = pool.words.filter(word => wordKey(word.en) === wordKey(target));
        expect(readings.length).toBeGreaterThan(0);
        for (const word of readings) {
          expect(word.sentence?.nat).toBe(nat);
          if (target === "Buenos días") {
            expect(word.sentence?.units).toEqual([{ en: "¡Buenos días!", lt: nat }]);
          } else {
            expect(word.sentence?.units.map(unit => unit.lt)).toEqual(lt ? ["Kaip", "gerai!"] : ["How", "good!"]);
          }
        }
        const prompt = prompts.find(({ word }) => wordKey(word.en) === wordKey(target))!;
        expect(prompt.options[prompt.right]).toBe(nat.slice(0, -1));
        const score = new RunScore();
        score.answer(prompt, prompt.right);
        expect(keepRunPhrases(score)).toBe(1);
        const card = useCards.getState().cards.find(card => cardKey(card.en) === cardKey(target))!;
        expect(savedCaptionSentence(card)).toEqual(prompt.word.sentence);
      }
    } finally { useCards.setState(before, true); }
  });

  it.skipIf(EDITION.helper !== "lt")("filters gender-assuming occupations even when an old card supplies them", async () => {
    const progress = emptyProgress();
    const situationId = "s87-interview";
    for (const id of [situationId, "s84-date"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const cards = [["Soy albañil.", "Esu mūrininkė."], ["Soy analista.", "Esu analitikė."]]
      .map(([en, lt]) => newCard({ en, lt, situationId, sentence: { en, lt } }, 0));
    const pool = await loadPool(progress, cards, () => true, true, true);
    const targets = [...pool.words, ...pool.borrowed ?? [], ...pool.reserve ?? []].map(word => wordKey(word.en));
    expect(targets).toContain("soy arquitecta");
    expect(targets).toContain("soy arquitecto");
    for (const card of cards) expect(targets).not.toContain(wordKey(card.en));
  });

  it("uses the complete payment, question and illness expressions for ride feedback and cards", async () => {
    const examples = EDITION.helper === "lt"
      ? [["Tengo influenza.", "Sergu gripu.", "s31-doctor"]]
      : [["¿Aceptas tarjeta?", "Do you take cards?", "x01-surf"], ["¿Alguna pregunta?", "Any questions?", "s35-gym"]];
    const progress = emptyProgress();
    for (const [, , id] of examples) progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    const pool = await loadPool(progress, [], () => true, true, true);
    const before = useCards.getState();
    try {
      useCards.setState({ cards: [], keys: new Set() });
      for (const [en, nat] of examples) {
        const word = pool.words.find(item => item.sentence?.en === en)!;
        const otherLabels = EDITION.helper === "lt" ? ["Du kvartalai", "Labas rytas"] : ["Two blocks", "Good morning"];
        const prompt = { word, options: [word.lt, ...otherLabels], right: 0 };
        expect(gateAnswerEntry(prompt, "").sentence).toMatchObject({ en, nat, units: [{ en, lt: nat }] });
        const score = new RunScore();
        score.answer(prompt, prompt.right);
        expect(keepRunPhrases(score)).toBe(1);
        const card = useCards.getState().cards.find(item => cardKey(item.en) === cardKey(en))!;
        expect(savedCaptionSentence(card)).toMatchObject({ en, nat, units: [{ en, lt: nat }] });
      }
    } finally { useCards.setState(before, true); }
  });

  it("keeps overlapping replies off each other’s boards in both directions", async () => {
    const progress = emptyProgress();
    for (const id of ["s65b-baggage", "s67b-bus", "s72-cafe", "s79-post"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const pool = await loadPool(progress, [], () => true, true, true);
    const { listen, reserve } = wordPrompts(pool);
    const glosses = EDITION.helper === "lt" ? ["gerai", "labai gerai"] : ["all right", "very well"];
    for (const [i, en] of ["de acuerdo", "muy bien"].entries()) {
      const prompts = [...listen, ...reserve].filter(({ word }) => wordKey(word.en) === en && wordKey(word.lt) === glosses[i]);
      expect(prompts.length, en).toBeGreaterThan(0);
      for (const prompt of prompts) {
        expect(prompt.options).toHaveLength(3);
        expect(prompt.alternatives?.map(wordKey)).not.toContain(glosses[1 - i]);
      }
    }
  });

  it("adds speed points to correct gates only", () => {
    const prompt: Prompt = { word: { en: "Buenos días", lt: "Good morning", situation: "",
      clip: { voice: "coach", speed: 1, male: false, say: "Buenos días" } },
      options: ["Good morning", "Good evening", "Good night"], right: 0 };
    const score = new RunScore();
    score.answer(prompt, 1, true);
    score.answer(prompt, 0);
    score.answer(prompt, 0, true);
    expect(score.speedBonus).toBe(SPEED_BONUS);
    expect(score.points).toBe(100 + 125 + SPEED_BONUS);
  });

  it("keeps solid cones and ramps off the route", () => {
    const track = new Track();
    track.stream(0);
    for (let gate = 0; gate < 8; gate++) track.scheduleFeedback(52 + 55 * gate, gate, 55 * gate);
    track.stream(145);
    const kinds = [...track.pieces.values()].flatMap(piece => piece.features.map(({ kind }) => kind));
    expect(kinds).toContain("boost");
    expect(kinds.every(kind => kind === "boost")).toBe(true);
    track.dispose();
  });
});

it("fades the palm that blocks the lens and leaves an adjacent palm whole", () => {
  const palms = new Float32Array([0, 0, 1, 3.5, 0, 1]);
  expect(palmFade(palms, 0, position(0.5, 2, 0.1), position(0, 1, -8))).toBe(1);
  expect(palmFade(palms, 1, position(0.5, 2, 0.1), position(0, 1, -8))).toBe(0);
  expect(palmFade(palms, 0, position(0, 6, 8), position(0, 3, -8))).toBeGreaterThan(0);
  expect(palmFade(palms, 0, position(0, 1, 8), position(0, 1, 4))).toBe(0);
});

describe("café speech transcripts", () => {
  async function café() {
    const sit = (await loadSituation("s72-cafe"))!;
    for (let seed = 0; seed < 100; seed++) {
      const conv = new Conversation(sit, { global: GLOBAL, npcs: NPCS,
        player: { name: "Test", surname: "", gender: "f" }, seed, visits: 0 });
      conv.start();
      if (conv.pending?.id === "howareyou") return conv;
    }
    throw new Error("The café greeting was not reached");
  }

  const model = "Bien, gracias. ¿Y usted?";
  const offered = [{ en: model, say: model, nat: "", units: [], repairable: true }];

  it.each([
    "también gracias si usted", "tambien gracias si usted",
    "también gracias y usted", "tambien gracias y usted", "tam bien gracias y usted",
  ])(
    "settles the recorded reading %s and replies to the offered greeting", async (heard) => {
      const conv = await café();
      expect(conv.probeSpeech(heard, offered, true)).toBe("complete");
      expect(conv.matchInput(heard, offered, true).text).toBe(model);
      expect(conv.input(heard, offered, true).lines.map(line => line.lineId)).toContain("g_asked_back");
    },
  );

  it("preserves explicit polarity, other meanings, and competing offered readings", async () => {
    const conv = await café();
    for (const text of ["No, también gracias y usted", "también, gracias, si usted me permite", "Estoy muy bien, gracias", "Mal, gracias, ¿y usted?"]) {
      expect(specificOfferedAnswer("s72-cafe", text, offered, true)).toBeUndefined();
    }
    expect(specificOfferedAnswer("s72-cafe", "también gracias y usted", [], true)).toBeUndefined();
    expect(specificOfferedAnswer("s72-cafe", "también gracias y usted", [...offered,
      { ...offered[0], en: "También, gracias. ¿Y usted?" }], true)).toBeUndefined();
  });
});

it("keeps literal units, the natural line, and the café source on a saved word-gate answer", () => {
  const lithuanian = EDITION.helper === "lt";
  const sentence = { en: "¿Hay autobús?", say: "¿Hay autobús?", nat: lithuanian ? "Ar čia važinėja autobusas?" : "Does a bus stop here?",
    units: [{ en: "¿Hay", lt: lithuanian ? "Ar yra" : "Is there" }, { en: "autobús?", lt: lithuanian ? "autobusas?" : "bus?", flag: "transport" }] };
  const prompt: Prompt = { word: { en: sentence.en, lt: sentence.nat, sentence, situation: "s72-cafe",
    clip: { voice: "coach", speed: 1, male: false, say: sentence.say } }, right: 0,
    options: [sentence.nat, "second", "third"] };
  const before = useCards.getState();
  const score = new RunScore();
  try {
    useCards.setState({ cards: [], keys: new Set() });
    expect(gateAnswerEntry(prompt, "").sentence).toEqual(sentence);
    score.answer(prompt, prompt.right);
    expect(keepRunPhrases(score)).toBe(1);
    const card = useCards.getState().cards.find((item) => cardKey(item.en) === cardKey(sentence.en))!;
    expect(card.situationId).toBe("s72-cafe");
    expect(card.sentence.units).toEqual(sentence.units);
    expect(card.sentence.lt).toBe(sentence.nat);
  } finally { useCards.setState(before, true); }
});

it("takes the aligned recording only for an exact spoken and displayed word sequence", async () => {
  const [phrase] = await warmGateRecordings();
  const pool = await loadPhrasePool();
  expect(pool.phrases?.some(({ f }) => f === "¿El coche también?")).toBe(false);
  const recorded = gateRecording(phrase.f, phrase.words);
  expect(recorded?.t).toEqual(phrase.t);
  expect(recorded?.fClip).toBe(phrase.fClip);
  expect(gateRecording(phrase.f, ["different", "word"])).toBeUndefined();
});

it.skipIf(EDITION.helper !== "lt").each([
  { id: "pc-lt-130", nat: "Tėtis niekada man apie tai nepasakojo.", units: [
    { en: "Papá", lt: "Tėtis" }, { en: "nunca me contó", lt: "niekada man nepasakojo" }, { en: "esto.", lt: "to." },
  ] },
  { id: "pc-lt-145", nat: "Apie tai pakalbėsime rytoj.", units: [
    { en: "Esto lo hablamos", lt: "Apie tai pakalbėsime" }, { en: "mañana.", lt: "rytoj." },
  ] },
])("saves the grouped Lithuanian reading for $id", async ({ id, nat, units }) => {
  const { phrases = [] } = await loadPhrasePool();
  const phrase = phrases.find(item => item.id === id)!;
  const prompt = phrasePrompt(phrase, phrases, () => 0.42)!;
  const { sentence } = gateAnswerEntry(prompt, "");
  expect(sentence).toMatchObject({ nat, units });
  const before = useCards.getState();
  try {
    useCards.setState({ cards: [], keys: new Set() });
    const score = new RunScore();
    score.answer(prompt, prompt.right);
    expect(keepRunPhrases(score)).toBe(1);
    expect(savedCaptionSentence(useCards.getState().cards[0])).toEqual(sentence);
  } finally { useCards.setState(before, true); }
});

it("keeps hulls opaque and maintains the cockpit depth through 240 bobbing and turning frames", () => {
  const motorboat = new Mesh(motorboatGeometry("#ca6c32"), new MeshBasicMaterial());
  motorboat.userData.opaqueBoat = true;
  motorboat.userData.fadeNearCamera = true;
  motorboat.add(motorboatWaterMask());
  const moored = makeBoats();
  const open = [motorboat, ...makeLanchas()];
  const eye = new Vector3(), down = new Vector3(0, -1, 0), ray = new Raycaster();
  for (const hull of [...open, ...moored]) {
    expect(hull.material).toMatchObject({ transparent: false, depthWrite: true, opacity: 1, alphaHash: false });
    const material = hull.material;
    new PropFader(hull).update(1 / 60, hull.position, hull.position);
    expect(hull.material).toBe(material);
    const mask = hull.getObjectByName("boat-water-depth") as Mesh | undefined;
    if (!mask) { expect(moored).toContain(hull); continue; }
    expect(mask.renderOrder).toBe(1);
    expect(mask.material).toMatchObject({ side: DoubleSide, transparent: false, depthWrite: true, colorWrite: false });
    for (let frame = 0; frame < 240; frame++) {
      const t = frame / 60;
      hull.position.y = Math.sin(t * 3.8) * 0.21;
      hull.rotation.set(0.16 * Math.sin(t * 2.8), t * 1.4, 0.24 * Math.cos(t * 4.1), "YXZ");
      hull.updateMatrixWorld(true);
      eye.set(0, 0, -1.7);
      hull.localToWorld(eye);
      eye.y += 3;
      ray.set(eye, down);
      expect(ray.intersectObject(mask, false)).not.toHaveLength(0);
    }
  }
});

import { gateWordEntry, resolvedGateWord } from "../src/game/road/phraseEntries";
import { standaloneGloss } from "../src/content/phrase-context";
import { contextPair } from "../src/content/phrase-context-key";
import { gateRecording, warmGateRecordings } from "../src/game/road/phrasePool";
import { motorboatGeometry, motorboatWaterMask } from "../src/game/rides/shapes";
import { makeBoats } from "../src/game/world/town";
import { PropFader } from "../src/game/fade";
import { cardKey, newCard, savedCaptionSentence, useCards } from "../src/state/cards";
import { describe, expect, it } from "vitest";
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { CueClock, GatePacer, FIRST_GATE_SECONDS } from "../src/game/road/pacer";
import { keepRunPhrases, RunScore, SPEED_BONUS } from "../src/game/road/run";
import { loadPool, wordPrompts, type Prompt } from "../src/game/road/words";
import { wordKey } from "../src/game/road/wordKinds";
import { Track } from "../src/game/road/track";
import { palmFade } from "../src/game/fade";
import { emptyProgress, sitProgress } from "../src/state/progress";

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
      const { sentence } = gateWordEntry(resolvedGateWord(prompt));
      expect(wordKey(sentence.nat || sentence.units.map(({ lt }) => lt).join(" "))).toBe(wordKey(prompt.word.lt));
    }
  });

  it("keeps context-dependent reciprocal replies out of answers and distractors", async () => {
    const progress = emptyProgress();
    for (const id of ["s82-neighbor", "s86-old-friend", "s66-taxi"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const previousCard = newCard({ en: "You too!", lt: "Man irgi!", situationId: "s82-neighbor",
      sentence: { en: "You too!", lt: "Man irgi!", units: [{ en: "You", lt: "Tau" }, { en: "too!", lt: "irgi!" }] } }, 0);
    const pool = await loadPool(progress, [previousCard], () => true, true, true);
    const { listen, reserve } = wordPrompts(pool);
    const pairs = new Set([...listen, ...reserve].flatMap(({ word, optionWords }) =>
      [word, ...optionWords?.values() ?? []].map(({ en, lt }) => contextPair(en, lt))));
    for (const helper of ["Man irgi!", "Tave irgi!"]) {
      expect(standaloneGloss("You too!", helper)).toBeNull();
      expect(pool.words.some(({ en, lt }) => contextPair(en, lt) === contextPair("You too!", helper))).toBe(false);
      expect(pairs.has(contextPair("You too!", helper))).toBe(false);
    }
    expect(standaloneGloss("You too!", "Jums taip pat!")).toBe("Jums taip pat!");
  });

  it("uses bare nouns for leather and scissors and removes the border-only bring distractor", async () => {
    const progress = emptyProgress();
    for (const id of ["s65b-baggage", "s84-date", "s65a-passport"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const pool = await loadPool(progress, [], () => true, true, true);
    for (const [en, lt] of [["Leather.", "Oda."], ["Scissors.", "Žirklės."]]) {
      const match = pool.words.find(word => wordKey(word.en) === wordKey(en));
      expect(match?.sentence).toMatchObject({ en, nat: lt, units: [{ en, lt }] });
    }
    expect(pool.borrowed).not.toContainEqual(expect.objectContaining({ en: "bring", lt: "įvežti" }));
  });

  it("uses standalone hotel and taxi readings even when older cards are present", async () => {
    const progress = emptyProgress();
    for (const id of ["s66-taxi", "s68-hotel"]) {
      progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    }
    const old = newCard({ en: "Three nights.", lt: "Trims naktims.", situationId: "s68-hotel",
      sentence: { en: "Three nights.", lt: "Trims naktims." } }, 0);
    const pool = await loadPool(progress, [old], () => true, true, true);
    const { listen, reserve } = wordPrompts(pool);
    const prompts = [...listen, ...reserve];
    expect(pool.borrowed).toContainEqual(expect.objectContaining({ en: "to stop", lt: "sustoti" }));
    expect(prompts.flatMap(({ options, alternatives }) => [...options, ...alternatives ?? []]))
      .not.toEqual(expect.arrayContaining(["sustočiau"]));

    const prompt = prompts.find(({ word }) => wordKey(word.en) === "three nights")!;
    expect(prompt.options[prompt.right]).toBe("Trys naktys");
    const { sentence } = gateWordEntry(resolvedGateWord(prompt));
    expect(sentence.units).toEqual([{ en: "Three", lt: "Trys" }, { en: "nights.", lt: "naktys." }]);
    const before = useCards.getState();
    try {
      useCards.setState({ cards: [], keys: new Set() });
      const score = new RunScore();
      score.answer(prompt, prompt.right);
      expect(keepRunPhrases(score)).toBe(1);
      expect(savedCaptionSentence(useCards.getState().cards[0])).toEqual(sentence);
    } finally { useCards.setState(before, true); }
  });

  it("adds speed points to correct gates only", () => {
    const prompt: Prompt = { word: { en: "Good morning", lt: "Labas rytas", situation: "",
      clip: { voice: "coach", speed: 1, male: false, say: "Good morning" } },
      options: ["Labas rytas", "Labas vakaras", "Labanakt"], right: 0 };
    const score = new RunScore();
    score.answer(prompt, 1, undefined, true);
    score.answer(prompt, 0);
    score.answer(prompt, 0, undefined, true);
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

it("keeps literal units, the natural line, and the café source on a saved word-gate answer", () => {
  const sentence = { en: "Good morning.", say: "Good morning.", nat: "Labas rytas.",
    units: [{ en: "Good", lt: "Labas" }, { en: "morning.", lt: "rytas." }] };
  const prompt: Prompt = { word: { en: sentence.en, lt: sentence.nat, sentence, situation: "s72-cafe",
    clip: { voice: "coach", speed: 1, male: false, say: sentence.say } }, right: 0,
    options: [sentence.nat, "second", "third"] };
  const before = useCards.getState();
  const score = new RunScore();
  try {
    useCards.setState({ cards: [], keys: new Set() });
    expect(gateWordEntry(resolvedGateWord(prompt)).sentence).toEqual(sentence);
    score.answer(prompt, prompt.right);
    expect(keepRunPhrases(score)).toBe(1);
    const card = useCards.getState().cards.find((item) => cardKey(item.en) === cardKey(sentence.en))!;
    expect(card.situationId).toBe("s72-cafe");
    expect(card.sentence.units).toEqual(sentence.units);
    expect(card.sentence.lt).toBe(sentence.nat);
  } finally { useCards.setState(before, true); }
});

it("keeps the passport source while saving a standalone nominative with its literal units", async () => {
  const pool = await loadPool(emptyProgress(), [], () => true, true, true);
  const { listen, reserve } = wordPrompts(pool);
  const prompt = [...listen, ...reserve].find(({ word }) =>
    word.en === "My friend" && word.situation === "s65a-passport")!;
  expect(prompt.options[prompt.right]).toBe("Mano draugas");
  expect(prompt.word.sentence?.nat).toBe("Mano draugas.");
  const { sentence } = gateWordEntry(resolvedGateWord(prompt));
  expect(sentence).toEqual({ en: "My friend.", say: "My friend.", nat: "Mano draugas.",
    units: [{ en: "My", lt: "Mano" }, { en: "friend.", lt: "draugas." }] });

  const before = useCards.getState();
  try {
    useCards.setState({ cards: [], keys: new Set() });
    const score = new RunScore();
    score.answer(prompt, prompt.right);
    expect(keepRunPhrases(score)).toBe(1);
    const [card] = useCards.getState().cards;
    expect(card).toMatchObject({ en: "My friend.", lt: "Mano draugas.", situationId: "s65a-passport" });
    expect(savedCaptionSentence(card)).toEqual(sentence);
  } finally { useCards.setState(before, true); }
});

it("takes the aligned recording only for an exact spoken and displayed word sequence", async () => {
  const [phrase] = await warmGateRecordings();
  const recorded = gateRecording(phrase.f, phrase.words);
  expect(recorded?.t).toEqual(phrase.t);
  expect(recorded?.fClip).toBe(phrase.fClip);
  expect(gateRecording(phrase.f, ["different", "word"])).toBeUndefined();
});

it("keeps hulls opaque and maintains the cockpit depth through 240 bobbing and turning frames", () => {
  const motorboat = new Mesh(motorboatGeometry("#ca6c32"), new MeshBasicMaterial());
  motorboat.userData.opaqueBoat = true;
  motorboat.userData.fadeNearCamera = true;
  motorboat.add(motorboatWaterMask());
  const moored = makeBoats();
  const open = [motorboat];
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

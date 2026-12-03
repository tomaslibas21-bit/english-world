import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { phraseContextHint } from "../src/content/phrase-card-ui";
import { phraseContext, standaloneGloss } from "../src/content/phrase-context";
import { contextPair } from "../src/content/phrase-context-key";
import { loadPhrasePool, phrasePrompt } from "../src/game/road/phrasePool";
import { RoadWordForms } from "../src/game/road/wordForms";
import { addCards, exportCards, fluentCard, mirrorToFluentSteps, parseCards } from "../src/state/cards";
import { ContextHint } from "../src/ui/kit/ContextHint";
import { auditContext } from "../tools/context-tags";
import { annotateGamePhraseDeck } from "../tools/export-game-phrase-context";
import { EDITION } from "../src/edition";
import { compose } from "../src/convo/compose";
import { loadSituation } from "../src/content/situations/catalog";
import reviewedEn from "../tools/context-reviewed/pc-en.json";
import reviewedLt from "../tools/context-reviewed/pc-lt.json";
import { clockHint } from "../tools/write-context-tags";
import ltContext from "../src/editions/es/content/phrases/context-tags.pc-lt.json";

const lt = EDITION.helper === "lt";
const edition = lt ? "pc-lt" : "pc-en";
const reviewedFine = new Set(lt ? reviewedLt : reviewedEn);
const tagged = lt ? { en: "A las nueve.", lt: "21 val." } : { en: "A la clínica, por favor.", lt: "To the family clinic, please." };
const hintText = lt ? "(pažod. 9 val.)" : "(lit. to the clinic, please.)";
const base = { en: "donas", lt: "spurgų", expected: "spurgos" };

describe("phrase context review", () => {
  it("uses Lithuanian infinitives for Spanish hobby verbs and preserves noun lookalikes", () => {
    if (!lt) return;
    const infinitives = [
      ["leer", "skaitymą", "skaityti"], ["bailar", "šokius", "šokti"],
      ["viajar", "keliones", "keliauti"], ["nadar", "plaukimą", "plaukti"],
      ["pescar", "žvejybą", "žvejoti"], ["pintar", "tapybą", "tapyti"],
      ["cantar", "dainavimą", "dainuoti"], ["caminar", "vaikščiojimą", "vaikščioti"],
      ["cocinar", "maisto gaminimą", "gaminti maistą"], ["correr", "bėgiojimą", "bėgioti"],
      ["dibujar", "piešimą", "piešti"], ["escribir", "rašymą", "rašyti"],
      ["hornear", "kepimą", "kepti"], ["tejer", "mezgimą", "megzti"],
      ["bucear", "nardymą", "nardyti"], ["acampar", "stovyklavimą", "stovyklauti"],
    ];
    const nouns = [
      ["azúcar", "cukraus", "cukrus"], ["celular", "telefono", "telefonas"],
      ["chofer", "vairuotojui", "vairuotojas"], ["súper", "parduotuvėlės", "parduotuvėlė"],
      ["Vancouver", "Vankuverio", "Vankuveris"], ["gobierno", "valstybės tarnyboje", "vyriausybė"],
    ];
    const forms = new RoadWordForms([], []);
    for (const [target, shown, expected] of [...infinitives, ...nouns]) {
      expect(forms.hear(target, shown, undefined, true), target).toBe(expected);
    }
    const reviewedVerbs = new Map(infinitives.map(([target, , expected]) => [target, expected]));
    const nounLookalikes = new Set(nouns.map(([target]) => target.toLowerCase()));
    for (const [pair, key] of Object.entries(ltContext.byPair)) {
      const [target, shown] = JSON.parse(pair) as string[];
      const decision = phraseContext(target, shown);
      if (decision && "base" in decision && /(?:ar|er|ir)$/.test(target) && !nounLookalikes.has(target)) {
        expect(decision.base, key).toBe(reviewedVerbs.get(target));
      }
    }
    expect(forms.hear("tranquilo", "ramiai", undefined, true)).toBe("ramiai");
    expect(forms.hear("escuchar", "klausymą", undefined, true)).toBeNull();
    expect(phraseContextHint("leer", "skaitymą")).toBe("(pažod. skaityti)");
  });

  it("composes the repaired content in the active helper layer", async () => {
    const visitor = (await loadSituation("s62-visitor-center"))!;
    const short = Object.values(visitor.hints).flatMap((group) => group.items).find(({ id }) => id === "q_short")!;
    const clinic = Object.values(visitor.entities ?? {}).flat().find(({ id }) => id === "clinic")!;
    const destination = compose(short.s, { X: clinic.id }, { look: (id) => id === clinic.id ? clinic : undefined });
    expect(destination.nat).toBe(lt ? "Į šeimos kliniką, prašau." : "To the family clinic, please.");
    if (!lt) return;

    const wallet = (await loadSituation("s91a-lost-wallet"))!;
    const opts = { look: () => undefined };
    expect(compose(wallet.lines.left_home[0], {}, opts).nat).toBe("Gal palikote jį namie!");
    expect(compose(wallet.lines.maybe_found[0], {}, opts).nat).toBe("Gal kas nors jį rado.");
    const dentist = (await loadSituation("s76-dentist-call"))!;
    const please = compose(dentist.lines.forms[0], {}, opts).units.find(({ en }) => en.startsWith("por favor"));
    expect(please?.lt).toBe("prašau.");
  });

  it("applies the Lithuanian clock and dropped-card decisions", async () => {
    if (!lt) return;
    expect(clockHint("A las cinco y cuarto.", "17.15 val.")).toBe("5.15 val.");
    expect(clockHint("Salgo a las nueve de la noche para tomar el último autobús.", "Išeinu 21 val., kad spėčiau į paskutinį autobusą.")).toBeUndefined();
    const drop = { en: "se le", lt: "Jums" };
    expect(standaloneGloss(drop.en, drop.lt)).toBeNull();
    expect(addCards([], [{ ...drop, situationId: "", sentence: drop }], 0).cards).toEqual([]);
    expect(parseCards([drop])).toEqual([]);
    const deck = await annotateGamePhraseDeck({ situations: { town: [{ items: [drop] }] } });
    expect(deck.situations.town).toEqual([]);
  });

  it("requires decisions for every flagged pair in the current content", async () => {
    const { hits, fastProblems } = await auditContext({ edition, variety: "default", scope: "content" });
    expect(fastProblems).toEqual([]);
    const unreviewed = hits.filter(({ score, key, target, shown }) => score >= 2
      && !phraseContext(target, shown) && !reviewedFine.has(contextPair(target, shown)) && !reviewedFine.has(key));
    expect(unreviewed.map(({ key, target, shown, reason }) => ({ key, target, shown, reason }))).toEqual([]);
  }, 180_000);

  it("uses the existing listening gloss path for substitutions and rejects contextual pairs", async () => {
    const forms = new RoadWordForms([], []);
    if (lt) expect(forms.hear(base.en, base.lt, undefined, true)).toBe(base.expected);
    expect(standaloneGloss(tagged.en, tagged.lt)).toBeNull();
    if (!lt) {
      expect(phraseContextHint("nos vemos", "do we meet")).toBe("(usually: see you)");
      expect(standaloneGloss("Puedes venir", "Could you come over")).toBe("Could you come over");
      expect(standaloneGloss("¿Puedes venir?", "Could you come over?")).toBeNull();
    }

    const { phrases = [] } = await loadPhrasePool();
    expect(phrases.length).toBeGreaterThanOrEqual(lt ? 108 : 124);
    for (const phrase of phrases) {
      expect(standaloneGloss(phrase.f, phrase.p, phrase.id)).toBe(phrase.p);
      const prompt = phrasePrompt(phrase, phrases, () => 0.5);
      for (const option of (prompt?.phrase ? prompt.optionPhrases?.values() : undefined) ?? []) {
        expect(standaloneGloss(option.f, option.p, option.id)).toBe(option.p);
      }
    }
  });

  it("keeps the translation in the saved card and includes the localized hint in the UI and exports", async () => {
    const markup = renderToStaticMarkup(createElement(ContextHint, tagged));
    expect(markup).toContain(hintText);
    const input = { ...tagged, situationId: "", sentence: tagged };
    const { cards } = addCards([], [input], 0);
    expect(cards[0].lt).toBe(tagged.lt);
    if (lt) expect(phraseContextHint(base.en, base.lt)).toContain(base.expected);
    expect(exportCards(parseCards(cards), 0).cards[0].contextHint).toBe(hintText);
    expect(fluentCard(cards[0], 0)).toMatchObject({ front: tagged.lt, note: hintText, contextHint: hintText });

    const storage = { getItem: () => null, setItem: (_key: string, value: string) => { mirrored = JSON.parse(value).cards; } };
    let mirrored: unknown[] = [];
    expect(mirrorToFluentSteps(cards, 0, storage)).toBe(1);
    expect(mirrored[0]).toMatchObject({ front: tagged.lt, note: hintText });

    const deck = await annotateGamePhraseDeck({ version: 2, situations: { town: [{ lt: "group", items: [{ ...tagged, id: "tagged", u: [] }] }] } });
    expect(deck.situations.town[0].items[0]).toMatchObject({ id: "tagged", lt: tagged.lt, contextHint: hintText, u: [] });
    expect(deck.situations.town[0].lt).toBe("group");
  });
});

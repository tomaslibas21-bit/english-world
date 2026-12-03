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
import reviewed from "../tools/context-reviewed/mh.json";

const edition = "mh";
const reviewedFine = new Set(reviewed);
const tagged = { en: "A cat is fine.", lt: "Katę laikyti galima." };
const hintText = "(pažod. katė tinka.)";
const base = { en: "vegetables", lt: "daržovių", expected: "daržovės" };

describe("phrase context review", () => {
  it("keeps English hobby nouns and the reviewed adverb senses", () => {
    const hobbies = [
      ["baking", "kepimą", "kepimas"], ["camping", "stovyklavimą", "stovyklavimas"],
      ["cooking", "maisto gaminimą", "maisto gaminimas"], ["cycling", "važinėjimą dviračiu", "važinėjimas dviračiu"],
      ["dancing", "šokius", "šokiai"], ["drawing", "piešimą", "piešimas"],
      ["fishing", "žvejybą", "žvejyba"], ["gardening", "sodininkystę", "sodininkystė"],
      ["hiking", "žygius", "žygis"], ["knitting", "mezgimą", "mezgimas"],
      ["painting", "tapybą", "tapyba"], ["reading", "skaitymą", "skaitymas"],
      ["running", "bėgiojimą", "bėgiojimas"], ["singing", "dainavimą", "dainavimas"],
      ["swimming", "plaukimą", "plaukimas"], ["traveling", "keliones", "kelionė"],
      ["walking", "pasivaikščiojimus", "pasivaikščiojimas"],
    ];
    const forms = new RoadWordForms([
      { id: "downtown", en: "downtown", lt: "centras/centro/centrui/centrą/centru/centre", g: "m" },
    ], []);
    for (const [target, shown, expected] of hobbies) {
      expect(forms.hear(target, shown, undefined, true), target).toBe(expected);
    }
    expect(forms.hear("downtown", "centre", undefined, true)).toBe("centre");
    expect(forms.hear("downtown", "centro", undefined, true)).toBe("centras");
    expect(forms.hear("calm", "ramiai", undefined, true)).toBe("ramiai");
    expect(forms.hear("calm", "ramybę", undefined, true)).toBe("ramybė");
    expect(forms.hear("tomorrow", "rytojaus", undefined, true)).toBe("rytoj");
    expect(phraseContextHint("dancing", "šokius")).toBe("(pažod. šokiai)");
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
    expect(forms.hear(base.en, base.lt, undefined, true)).toBe(base.expected);
    expect(standaloneGloss(tagged.en, tagged.lt)).toBeNull();
    expect(phraseContextHint("Got it", "supratote")).toBe("(įprastai: supratau)");
    expect(standaloneGloss("children", "vaikams")).toBe("vaikai");

    const { phrases = [] } = await loadPhrasePool();
    expect(phrases.length).toBeGreaterThanOrEqual(120);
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
    expect(phraseContextHint(base.en, base.lt)).toContain(base.expected);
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

import { describe, expect, it } from "vitest";
import { AD_VOICE, adRadioText, adSentences, loadAds } from "../src/content/ads";
import { AD_KINDS, COURSE_KINDS } from "../src/content/ads/types";
import { adPictureUrl } from "../src/content/ads/pictures";
import { LOCATIONS } from "../src/content/locations";
import { audioKey } from "../src/audio-key";
import { splitUnits } from "../src/convo/compose";
import { ipaForSentence } from "../src/convo/ipa";
import { AD_SPOTS } from "../src/game/ads/spots";
import { adUtterances } from "../tools/ad-utterances";
import { roleFor } from "../tools/casting";

const ads = await loadAds();
const british = /\b(?:colours?|coloured|colouring|centres?|favourites?|travelled|travelling|greys?|greyed|greying)\b/i;
const holidayAsVacation = /\b(?:on\s+(?:(?:a|my|your|our|their)\s+)?|summer\s+|for your\s+)holidays?\b/i;
const id = /^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/;

function checkLithuanian(text: string) {
  expect(text).toBeTypeOf("string");
  expect(text).not.toMatch(/[—"”]/);
  let quoted = false;
  for (const char of text) {
    if (char === "„") { expect(quoted, text).toBe(false); quoted = true; }
    else if (char === "“") { expect(quoted, text).toBe(true); quoted = false; }
  }
  expect(quoted, text).toBe(false);
}

function american(text: string) {
  expect(text).not.toMatch(british);
  expect(text).not.toMatch(holidayAsVacation);
}

describe("Maple Harbor ad data", () => {
  it("loads local render and illustration replacements from the same versioned WebP paths", async () => {
    const files = ads.filter((ad) => ad.picture.kind !== "cover");
    const versions = new Set<string>();
    for (const ad of files) {
      const [path, query] = (await adPictureUrl(ad))!.split("?");
      expect(path).toBe(`${import.meta.env.BASE_URL}ads/pictures/${ad.id}.webp`);
      expect(query).toMatch(/^v=[a-f0-9]{12}$/);
      versions.add(query);
    }
    expect(versions.size).toBe(1);
  });

  it("contains unique IDs and places, with real formats and valid course targets", () => {
    expect(ads.length).toBeGreaterThan(0);
    expect(new Set(ads.map((ad) => ad.id)).size).toBe(ads.length);
    expect(new Set(AD_SPOTS.map((spot) => spot.id)).size).toBe(AD_SPOTS.length);
    for (const spot of AD_SPOTS) {
      expect(AD_KINDS).toContain(spot.kind);
      if (spot.near) expect(LOCATIONS[spot.near]).toBeDefined();
      if (spot.zone) expect(LOCATIONS[spot.zone]).toBeDefined();
    }
    for (const ad of ads) {
      expect(ad.id).toMatch(/^mh-ad-\d+$/);
      expect(Object.hasOwn(LOCATIONS, ad.sponsor), ad.id).toBe(true);
      expect(ad.find === null || Object.hasOwn(LOCATIONS, ad.find), ad.id).toBe(true);
      expect(ad.spots.length).toBeGreaterThan(0);
      expect(new Set(ad.spots).size).toBe(ad.spots.length);
      expect(ad.spots.every((spot) => AD_KINDS.includes(spot)), ad.id).toBe(true);
      expect(["place", "content", "game", "fact", "tomas"]).toContain(ad.subject);
      expect(["fun", "curiosity", "fact"]).toContain(ad.tone);
      expect(ad.level).toMatch(/^[ABC][12]$/);
      if (ad.open !== null) {
        expect(Object.keys(ad.open).sort()).toEqual(["course", "id", "kind"]);
        expect(["em", "sm", "sme"]).toContain(ad.open.course);
        expect(COURSE_KINDS).toContain(ad.open.kind);
        expect(ad.open.id).toMatch(id);
      }
      if (ad.subject === "fact") {
        expect(Number.isInteger(ad.factSource?.card) && ad.factSource!.card > 0, ad.id).toBe(true);
        expect(ad.factSource?.source).toMatch(/\S/);
      }
      if (ad.picture.kind === "new") expect(ad.picture.prompt).toMatch(/\S/);
      else {
        expect(["render", "cover"]).toContain(ad.picture.kind);
        expect(ad.picture.ref).toMatch(/\S/);
      }
    }
  });

  it.each(ads)("validates interlinear text in $id", (ad) => {
    const headline = splitUnits(ad.headline.en).join(" ");
    expect(Array.from(headline).length).toBeLessThanOrEqual(ad.spots.includes("plane") ? 24 : 28);
    expect(ad.lines.length).toBeGreaterThan(0);
    for (const line of [ad.headline, ...ad.lines]) {
      const en = splitUnits(line.en), lt = splitUnits(line.lt);
      expect(en.length).toBe(lt.length);
      expect([...en, ...lt].every((word) => word && !word.includes("|")), line.en).toBe(true);
      checkLithuanian(lt.filter((unit) => unit !== "—").join(" "));
      american(line.en);
      for (const [index, note] of Object.entries(line.flags ?? {})) {
        expect(adSentences(ad)[[ad.headline, ...ad.lines].indexOf(line)].units[Number(index)]?.flag).toBe(note);
      }
    }
    for (const { nat } of ad.lines) {
      expect(nat).toMatch(/\S/);
      checkLithuanian(nat);
    }
    checkLithuanian(ad.signature.lt);
    american(ad.signature.en);
    for (const field of ["en", "lt"] as const) expect(ad.signature[field]).toMatch(/\S/);
    expect(adSentences(ad)[0].en).toBe(headline);
    if (ad.headline.nat !== undefined) {
      expect(adSentences(ad)[0].nat).toBe(ad.headline.nat);
      checkLithuanian(ad.headline.nat);
    }
    for (const line of adSentences(ad)) {
      expect(ipaForSentence(line.units.map((unit) => unit.en), line.say).every((unit) => !!unit.trim())).toBe(true);
    }
    expect(adSentences(ad).slice(1).map((line) => line.nat)).toEqual(ad.lines.map((line) => line.nat));
  });

  it("plans manifest keys for all reading lines and the complete radio take", () => {
    const clips = adUtterances();
    expect(roleFor(AD_VOICE)?.style).toContain("American");
    const keys = new Set(clips.map((clip) => audioKey(clip.voice, clip.speed, clip.say)));
    expect(keys.size).toBe(clips.length);
    for (const ad of ads) {
      for (const line of adSentences(ad)) expect(keys.has(audioKey(AD_VOICE, 1, line.say))).toBe(true);
      if (ad.spots.includes("radio")) {
        expect(adRadioText(ad)).toContain(ad.signature.en);
        expect(keys.has(audioKey(AD_VOICE, 1, adRadioText(ad)))).toBe(true);
      }
    }
  });
});

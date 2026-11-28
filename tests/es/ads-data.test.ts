import { expect, it } from "vitest";
import { AD_VOICE, adRadioText, adSentences, loadAds } from "../../src/content/ads";
import { adCourseHref } from "../../src/content/ads/course";
import { AD_KINDS, COURSE_KINDS } from "../../src/content/ads/types";
import { audioKey } from "../../src/audio-key";
import { LOCATIONS } from "../../src/content/locations";
import { ipaForSentence } from "../../src/convo/ipa";
import { setVariety, splitUnits, variety } from "../../src/convo/compose";
import { EDITION } from "../../src/edition";
import { AD_SPOTS } from "../../src/game/ads/spots";
import { courseProfile } from "../../src/passport/profile";
import { ads, adUtterances } from "../../tools/ad-utterances";

const lithuanianQuotes = /^(?:[^„“]|„[^„“]+“)*$/u;

it("loads the current edition and only its eligible ads", async () => {
  const course = EDITION.helper === "lt" ? "sm" : "sme";
  expect((await loadAds()).map((ad) => ad.id)).toEqual(ads.filter((ad) => ad.courses.includes(course)).map((ad) => ad.id));
  expect(ads.length).toBeGreaterThanOrEqual(100);
  expect(new Set(ads.map(({ id }) => id)).size).toBe(ads.length);
  expect(new Set(AD_SPOTS.map(({ id }) => id)).size).toBe(AD_SPOTS.length);
  for (const spot of AD_SPOTS) {
    expect(AD_KINDS).toContain(spot.kind);
    if (spot.near) expect(LOCATIONS[spot.near], spot.id).toBeDefined();
    if (spot.zone) expect(LOCATIONS[spot.zone], spot.id).toBeDefined();
  }
});

it.each(ads)("validates the supplied text and metadata for $id", (ad) => {
  expect(ad.id).toMatch(/^pc-ad-\d{3,}$/);
  expect(Object.hasOwn(LOCATIONS, ad.sponsor)).toBe(true);
  expect(ad.find === null || Object.hasOwn(LOCATIONS, ad.find)).toBe(true);
  expect(ad.spots.length).toBeGreaterThan(0);
  expect(new Set(ad.spots).size).toBe(ad.spots.length);
  expect(ad.spots.every((kind) => AD_KINDS.includes(kind))).toBe(true);
  expect(ad.courses.length).toBeGreaterThan(0);
  expect(new Set(ad.courses).size).toBe(ad.courses.length);
  expect(ad.courses.every((course) => course === "sm" || course === "sme")).toBe(true);
  expect(["place", "content", "game", "fact", "tomas"]).toContain(ad.subject);
  expect(["fun", "curiosity", "fact"]).toContain(ad.tone);
  expect(ad.level).toMatch(/^[ABC][12]$/);
  if (ad.open) {
    expect(Object.keys(ad.open).sort()).toEqual(["course", "id", "kind"]);
    expect(["sm", "sme"]).toContain(ad.open.course);
    expect(COURSE_KINDS).toContain(ad.open.kind);
    expect(ad.open.id).toMatch(/^[a-z\d]+(?:[-_][a-z\d]+)*$/i);
    expect(adCourseHref(ad.open, courseProfile("es", "en", "fluentsteps"))).toMatch(/^\//);
    expect(adCourseHref(ad.open, courseProfile("es", "lt", "fluentsteps"))).toMatch(/^\//);
  }
  if (ad.subject === "fact") {
    expect(ad.factSource?.card).toBeGreaterThan(0);
    expect(ad.factSource?.source).toMatch(/\S/);
  }
  expect(ad.picture.kind === "new" ? ad.picture.prompt : ad.picture.ref).toMatch(/\S/);
  expect(ad.lines.length).toBeGreaterThan(0);
  expect(Array.from(splitUnits(ad.headline.es).join(" ")).length).toBeLessThanOrEqual(ad.spots.includes("truck") ? 24 : 28);
  for (const line of [ad.headline, ad.signature, ...ad.lines]) {
    const chunks = [line.es, line.en, line.lt].map(splitUnits);
    expect(chunks.every((units) => units.length === chunks[0].length)).toBe(true);
    expect(chunks.flat().every((unit) => unit.trim() && !unit.includes("|"))).toBe(true);
  }
  for (const line of [ad.headline.lt, ad.signature.lt, ...ad.lines.flatMap(({ lt, natLt }) => [lt, natLt])]) {
    expect(line).toMatch(/\S/);
    expect(line).not.toMatch(/[—"”]/);
    expect(line).toMatch(lithuanianQuotes);
  }
  const lt = EDITION.helper === "lt";
  const [headline, ...lines] = adSentences(ad);
  expect(headline.units.map((unit) => unit.lt)).toEqual(splitUnits(lt ? ad.headline.lt : ad.headline.en));
  expect(lines.map((line) => line.nat)).toEqual(ad.lines.map((line) => lt ? line.natLt : line.natEn));
  for (const line of [headline, ...lines]) {
    expect(ipaForSentence(line.units.map((u) => u.en), line.say, true).every((unit) => unit.trim().length > 0)).toBe(true);
  }
});

it("plans one Mexican manifest clip per target line and continuous radio takes", () => {
  const clips = adUtterances();
  const keys = new Set(clips.map(({ voice, speed, say }) => audioKey(voice, speed, say)));
  expect(keys.size).toBe(clips.length);
  expect(new Set(clips.map(({ voice }) => voice))).toEqual(new Set(["es_ad"]));
  for (const ad of ads) {
    for (const { say } of adSentences(ad)) expect(keys.has(audioKey(AD_VOICE, 1, say))).toBe(true);
    if (ad.spots.includes("radio")) {
      expect(adRadioText(ad)).toContain(ad.signature.es);
      expect(keys.has(audioKey(AD_VOICE, 1, adRadioText(ad)))).toBe(true);
    }
  }
  const before = variety();
  try {
    setVariety("spain");
    expect(ipaForSentence(["cenote"], undefined, true)).not.toEqual(ipaForSentence(["cenote"]));
  } finally { setVariety(before); }
});

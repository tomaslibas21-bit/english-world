import { LOTERIA_ACCEPT } from "../src/editions/es/content/loteria-lines";
import { CENOTE_TOUR_ACCEPT } from "../src/editions/es/content/cenote-tour-lines";
import { NPCS } from "../src/content/npcs";
import { BARISTA_ACCEPT } from "../src/content/barista-lines";
import { PHOTO_WALK_ACCEPT, PHOTO_WALK_SITUATION } from "../src/content/photo-walk-lines";
import { ROAD_ACCEPT } from "../src/content/road-lines";
import { TAXI_ACCEPT } from "../src/content/taxi-lines";
import { MEETING_LINES } from "../src/content/phoneMeeting";
import { compose, placeholders } from "../src/convo/compose";
import type { SentSrc } from "../src/content/types";
import { learnerTurn } from "../src/game/kit/learnerTurn";
import { STREET_CHATTER, STREET_MOMENTS } from "../src/content/street";
import { ambientVoice, coachVoice } from "../src/content/voices";
import { byCast, resolveStreetLine, streetVoice, type Gender } from "../src/game/street/lines";
import type { StreetLine } from "../src/game/street/types";
import { EDITION } from "../src/edition";
import { addressInformal, type Sentence } from "../src/convo/compose";
import type { SituationDef } from "../src/content/types";
import { enumerateEs } from "./es-voices/lines-es";
import { loadAds, adRadioSentences, adSentences, AD_VOICE, adRadioText, adSentence } from "../src/content/ads";
import { loadStories, storySentence, storySteps } from "../src/ui/sceneStoryCore";

type Audit = {
  scope: SituationDef[];
  sentence(where: string, line: Sentence): void;
  clip(where: string, voice: string, speed: number, say: string, shown?: string): void;
  report(kind: string, where: string, detail: string): void;
  variety: string;
};

export const formalAddress = (npc?: { informal?: boolean; informalSpain?: boolean }) => !addressInformal(npc);
export async function learnerCoverage(scope: SituationDef[]): Promise<[string, string][]> {
  if (EDITION.helper !== "lt") return [];
  const { LEARNER_MISSING } = await import("../src/editions/es-lt/content/situations/index");
  return scope.flatMap(({ id }) => (LEARNER_MISSING[id] ?? ["(missing table check)"]).filter((entry) => entry.startsWith("sent ") || entry.startsWith("(")).map((entry) => [id, entry]));
}

const authoredCache = new Map<string, ReturnType<typeof enumerateEs>>();

export async function extraContent(audit: Audit) {
  const { scope, clip, sentence, report, variety } = audit;
  auditStreet(audit);
  auditKitLines(audit);
  const stories = await loadStories();
  for (const [id, lines] of Object.entries(stories)) {
    for (const gender of ["m", "f"] as const) {
      const sentences = lines.map((line, i) => {
        const s = storySentence(line, gender);
        sentence(`scene:${id}:${i}`, s);
        return s;
      });
      for (const step of storySteps(lines, "both", gender)) {
        const s = sentences[step.line];
        clip(`scene:${id}:${step.line}:${step.lang}`, step.voice, 1, step.text, step.lang === "target" ? s.en : s.nat);
      }
    }
  }
  for (const ad of await loadAds()) {
    const where = `ads/${ad.id}`;
    for (const [i, source] of [ad.headline, ...ad.lines, ad.signature].entries()) {
      const gloss = EDITION.helper === "lt" ? source.lt : source.en;
      if (source.es.split(" | ").length !== gloss.split(" | ").length) report("ad-column-count", `${where}:${i}`, source.es);
    }
    sentence(`${where}:signature`, adSentence(ad.signature));
    for (const [i, s] of adSentences(ad).entries()) {
      sentence(`${where}:${i}`, s);
      clip(`${where}:${i}`, AD_VOICE, 1, s.say, s.en);
    }
    if (ad.spots.includes("radio")) {
      adRadioSentences(ad).forEach((s, i) => sentence(`${where}:radio:${i}`, s));
      clip(`${where}:radio`, AD_VOICE, 1, adRadioText(ad));
    }
  }
  const only = [...new Set([...scope.map((s) => s.id), "s35", "s66", "s72", "s83", "x"])];
  const key = only.join(",");
  let authored = authoredCache.get(key);
  if (!authored) {
    authored = enumerateEs({ fuzzRuns: 0, probes: false, only });
    authoredCache.set(key, authored);
  }
  const { utts, errors } = authored;
  for (const error of errors) report("enumeration-error", "PC", error);
  const kit = /^(?:[^:]+:)(?:bl_|gf_|tx_|rd_|pw_|sg_|aw_|gy_|bs_|h_|ct_|bar_|lt_[ctv]_|pl_|pool_|cen_|phone_meet_)/;
  const voicePrefix = variety === "neutral" ? "esn_" : variety === "spain" ? "esp_" : "es_";
  for (const u of utts) {
    const literal = u.why === "line" || u.why === "line +code";
    if (u.voice.startsWith(voicePrefix) && (kit.test(u.where) || literal)) clip(u.where, u.voice, u.speed, u.say, u.shown);
  }
}

function auditStreet({ clip, sentence, report }: Audit) {
  const genders = ["m", "f"] as const;
  const add = (line: StreetLine, where: string, learner: Gender, speaker: Gender, voice?: string) => {
    const resolved = resolveStreetLine(line, learner, speaker);
    if (!resolved.en.trim()) report("empty-street-line", where, voice ?? "");
    if (!resolved.nat.trim()) report("missing-street-translation", where, resolved.en);
    // Street scenes render a whole-sentence translation and have no interlinear row.
    sentence(where, resolved);
    if (voice) clip(where, voice, 1, resolved.say, resolved.en);
  };
  for (const moment of STREET_MOMENTS) {
    for (const stage of moment.kind === "arc" ? ["first"] as const : ["first", "second", "familiar"] as const) {
      const script = moment[stage];
      if (!script) continue;
      for (const cast of moment.cast) for (const gender of genders) {
        const where = `street/${moment.id}/${stage}/${cast.id}`;
        const voice = streetVoice(cast.gender, cast.voice);
        const visit = (line: StreetLine, part: string, spokenBy = voice) => add(line, `${where}/${part}`, gender, cast.gender, spokenBy);
        const away = byCast(script.away, cast.id);
        if (away) visit(away, "away");
        const card = byCast(script.card, cast.id);
        if (card) visit(card, "card", coachVoice(gender));
        for (const [index, turn] of [script, script.then].entries()) {
          if (!turn) continue;
          const open = byCast(turn.open, cast.id);
          if (!open && turn.open) report("street-open-missing", where, `exchange ${index + 1}`);
          if (!turn.choices.length) report("street-no-options", where, `exchange ${index + 1}`);
          open?.forEach((line, i) => visit(line, `turn-${index + 1}/open-${i + 1}`));
          for (const [i, choice] of turn.choices.entries()) {
            const label = `turn-${index + 1}/choice-${i + 1}`;
            const answer = byCast(choice.say, cast.id);
            if (answer) visit(answer, label, coachVoice(gender));
            else report("street-option-missing", where, label);
            byCast(choice.reply ?? turn.reply, cast.id)?.forEach((line, j) => visit(line, `${label}/reply-${j + 1}`));
          }
        }
      }
    }
  }
  for (const chatter of STREET_CHATTER) for (const [i, line] of chatter.lines.entries()) {
    for (const gender of genders) for (const speaker of genders) {
      add(line, `street/chatter/${chatter.id}/${i + 1}`, gender, speaker, ambientVoice(speaker));
    }
  }
}

type KitSpec = {
  id: string;
  prefix: RegExp;
  accepts?: Readonly<Record<string, readonly string[]>>;
  extra?: Record<string, SentSrc[]>;
};

function kitSpecs(): KitSpec[] {
  return [
    { id: "s35-gym", prefix: /^gy_/ },
    { id: "s66-taxi", prefix: /^tx_/, accepts: TAXI_ACCEPT },
    { id: "s66-taxi", prefix: /^rd_/, accepts: ROAD_ACCEPT },
    { id: "s72-cafe", prefix: /^bs_/, accepts: BARISTA_ACCEPT },
    { id: "s83-invite-call", prefix: /^phone_meet_/, extra: MEETING_LINES },
    { id: PHOTO_WALK_SITUATION, prefix: /^pw_/, accepts: PHOTO_WALK_ACCEPT },

    { id: "x01-surf", prefix: /^sg_/ },
    { id: "x09-alberca", prefix: /^pl_/ },
    { id: "x10-loteria", prefix: /^lt_/, accepts: LOTERIA_ACCEPT },
    { id: "x11-billar", prefix: /^(bl_|h_)/ },
    { id: "x13-por-donde", prefix: /^aw_/ },
    { id: "x14-cenote", prefix: /^(ct_|see_)/, accepts: CENOTE_TOUR_ACCEPT },
  ];
}

function auditKitLines({ scope, sentence, clip, report }: Audit) {
  const specs = kitSpecs();
  for (const { id, prefix, accepts, extra } of specs) {
    const sit = scope.find((s) => s.id === id);
    if (!sit) continue;
    const lines = { ...extra, ...sit.lines };
    const npc = NPCS[sit.npc];
    for (const key of Object.keys(accepts ?? {})) {
      if (!lines[key]?.length) report("kit-answer", `${id}:${key}`, "The answer's authored sentence is absent.");
    }
    for (const [key, variants] of Object.entries(lines)) {
      if (!prefix.test(key)) continue;
      for (const [i, src] of variants.entries()) {
        const needs = placeholders(src);
        if (needs.entities.length || needs.values.length) continue;
        const where = `${id}:kit:${key}[${i}]`;
        for (const gender of ["m", "f"] as const) {
          try {
            const answerLine = Object.hasOwn(accepts ?? {}, key);
            const text = compose(src, {}, {
              look: () => undefined, formal: formalAddress(npc), addressee: answerLine ? npc?.gender : gender,
              speaker: answerLine ? gender : npc?.gender,
            });
            sentence(where, text);
            if (answerLine) {
              clip(where, coachVoice(gender), 1, text.say, text.en);
              const answer = { key, sentence: text };
              const matcher = learnerTurn([answer], accepts ?? {});
              if (matcher.read(text.en).answer?.key !== key) report("kit-answer", where, text.en);
            }
          } catch (error) { report("kit-answer", where, String(error)); }
        }
      }
    }
  }
}

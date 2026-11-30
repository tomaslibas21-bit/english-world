import { NPCS } from "../../src/content/npcs";
import { SITUATION_BY_ID } from "../../src/content/situations";
import type { SentSrc } from "../../src/content/types";
import { compose } from "../../src/convo/compose";
import { surfAnswer } from "../../src/game/kit/learnerTurn";
import { parseCall } from "../../src/game/billiards/calls";
import { POCKET_IDS } from "../../src/game/billiards/physics";
import { isBaristaCoachLine, BARISTA_ACCEPT, BARISTA_LINES } from "../../src/content/barista-lines";
import { BILLIARDS_LINES, BILLIARDS_SITUATION } from "../../src/content/billiards-lines";
import { MEETING_LINES } from "../../src/content/phoneMeeting";
import { PHOTO_WALK_ACCEPT, PHOTO_WALK_LINES, PHOTO_WALK_NPC, PHOTO_WALK_SITUATION } from "../../src/content/photo-walk-lines";
import { ROAD_ACCEPT, ROAD_LINES } from "../../src/content/road-lines";
import { TAXI_ACCEPT, TAXI_LINES } from "../../src/content/taxi-lines";
import { SURF_LINES } from "../../src/editions/es/content/surf-lines";
import { extraKitTurns, billiards, glyphs, surf, taxiNpc } from "./kit-edition";
import { formalFor } from "./edition";
import { genders, type Gender, type KitContext, type LearnerLine } from "./paths";

export interface KitTurn {
  situation: string;
  moment: string;
  npc: string;
  keys: readonly string[];
  lines?: Record<string, SentSrc[]>;
  accept?: KitContext["accept"];
  matcher?: KitContext["matcher"];
}

const singles = (situation: string, npc: string, lines: Record<string, SentSrc[]>, select: (key: string) => boolean,
  accept: KitContext["accept"]): KitTurn[] => Object.keys(lines).filter(select).map((key) => ({
    situation, moment: key, npc, keys: [key], lines, accept,
  }));

const surfChoices = [
  ["b_long", "b_short", "b_sup"],
  ["a_perfect", "a_ok"], ["a_understood", "a_ok"], ["a_ready", "a_ok"], ["a_coming", "a_vamos"],
  ["a_and_now", "a_far"], ["a_this"], ["a_this2"], ["a_go", "a_yours"], ["a_now"], ["a_allgood", "a_soso"],
  ["a_thanks", "a_fun"], ["a_fine", "a_water"], ["a_again", "a_enough"],
  ["a_late", "a_early", "a_nopaddle"],
];
const rideReasons = ["a_back", "a_knees", "a_feet", "a_lean", "a_side", "a_trick"];
for (const [i, first] of rideReasons.entries()) for (const [j, second] of rideReasons.entries()) {
  for (const third of rideReasons.slice(j + 1)) if (i < j) surfChoices.push([first, second, third]);
}

export function kitTurns(): KitTurn[] {
  const cafe = SITUATION_BY_ID["s72-cafe"];
  return [
    ...singles(cafe.id, cafe.npc, { ...BARISTA_LINES, ...cafe.lines }, isBaristaCoachLine, BARISTA_ACCEPT),
    ...singles("s66-taxi", taxiNpc, TAXI_LINES, (key) => /^tx_(r\d_)?a_/.test(key), TAXI_ACCEPT),
    ...singles(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, PHOTO_WALK_LINES, (key) => /^pw_a_/.test(key), PHOTO_WALK_ACCEPT),
    { situation: "s66-taxi", npc: taxiNpc, moment: "road", keys: ["rd_a_yes", "rd_a_no"], lines: ROAD_LINES, accept: ROAD_ACCEPT },
    { situation: "s83-invite-call", npc: "lizzie", moment: "meeting", keys: ["phone_meet_ready", "phone_meet_tickets"], lines: MEETING_LINES },
    { situation: BILLIARDS_SITUATION, npc: billiards.npc, moment: "group", keys: billiards.group, lines: BILLIARDS_LINES, accept: billiards.accept },
    { situation: BILLIARDS_SITUATION, npc: billiards.npc, moment: "reply", keys: billiards.reply, lines: BILLIARDS_LINES },
    ...surfChoices.map((keys, i): KitTurn => ({
      ...surf, moment: `surf-${i + 1}`, keys: keys.map((key) => "sg_" + key), lines: SURF_LINES, matcher: "surf",
    })),
    ...extraKitTurns(),
  ];
}

function sentence(situation: string, npcId: string, key: string, gender: Gender, fallback?: Record<string, SentSrc[]>) {
  const src = SITUATION_BY_ID[situation]?.lines[key]?.[0] ?? fallback?.[key]?.[0];
  if (!src) return;
  const npc = NPCS[npcId];
  return compose(src, {}, { look: () => undefined, addressee: npc?.gender ?? "f", speaker: gender, formal: formalFor(npc) });
}

export function visitKit(scope: (situation: string) => boolean, add: (
  situation: string, id: string, text: string, say: string, context: KitContext, options: string[], gender: Gender, pieces?: string[],
) => void) {
  for (const turn of kitTurns()) {
    if (!scope(turn.situation)) continue;
    for (const gender of genders) {
      const lines = turn.keys.flatMap((id) => {
        const model = sentence(turn.situation, turn.npc, id, gender, turn.lines);
        return model ? [{ id, text: model.en, say: model.say }] : [];
      });
      const options = lines.map(({ id, text }) => ({ id, text }));
      const accept = Object.fromEntries(turn.keys.flatMap((key) => turn.accept?.[key] ? [[key, turn.accept[key]]] : []));
      const context: KitContext = { matcher: turn.matcher ?? "kit", options, accept };
      for (const line of lines) add(turn.situation, `kit:${turn.moment}:${line.id}`, line.text, line.say, context, options.map((o) => o.text), gender);
    }
  }
  const cave = SITUATION_BY_ID[glyphs.situation];
  if (cave && scope(cave.id)) for (const [group, hint] of Object.entries(cave.hints)) {
    if (!group.startsWith("p_")) continue;
    for (const item of hint.items) {
      const s = compose(item.s, {}, { look: () => undefined, formal: glyphs.textIsPlayback ? undefined : false });
      const text = glyphs.textIsPlayback ? s.say : s.en;
      const context: KitContext = { matcher: "cave", options: [{ id: item.id, text }] };
      for (const gender of genders) add(cave.id, `kit:glyph:${item.id}`, text, text, context, [text], gender);
    }
  }
  if (!scope(BILLIARDS_SITUATION)) return;
  for (const gender of genders) for (const balls of [[1, 2, 3, 4, 5, 6, 7], [9, 10, 11, 12, 13, 14, 15], [8]]) {
    const lines = balls.flatMap((ball) => POCKET_IDS.flatMap((pocket) => {
      const b = sentence(BILLIARDS_SITUATION, billiards.npc, `bl_b${ball}`, gender, BILLIARDS_LINES);
      const p = sentence(BILLIARDS_SITUATION, billiards.npc, `bl_p_${pocket}`, gender, BILLIARDS_LINES);
      if (!b || !p) return [];
      return [{ id: `${ball}:${pocket}`, text: `${b.en} ${p.en}`, say: `${b.say} ${p.say}`, pieces: [b.say, p.say] }];
    }));
    const options = lines.map(({ id, text }) => ({ id, text }));
    for (const line of lines) add(BILLIARDS_SITUATION, `kit:call:${line.id}`, line.text, line.say,
      { matcher: "billiards", options }, options.map((o) => o.text), gender, line.pieces);
  }
}

export function hearSpecial(context: KitContext, row: LearnerLine, readings: string[], forms = true) {
  if (context.matcher === "cave") return readings.some((text) => glyphs.saidBack(text, row.text, forms)) ? "accepted" : "rejected";
  if (context.matcher === "billiards") {
    const calls = readings.map((text) => parseCall(text, forms)).flatMap((call) => call ? [`${call.ball}:${call.pocket}`] : []);
    const answer = calls.find((call) => context.options.some(({ id }) => id === call));
    if (!answer) return "rejected";
    return answer === context.options.find(({ text }) => text === row.text)?.id ? "accepted" : "different";
  }
  const answer = surfAnswer(context.options, (option) => option.text, readings, forms);
  if (!answer) return "rejected";
  return answer.text === row.text ? "accepted" : "different";
}

/** Read the current game accepts, so a saved inventory can be judged after content forms change. */
let cachedTurns: KitTurn[] | undefined;
export function currentKitAccept(row: LearnerLine, context: KitContext) {
  const turn = (cachedTurns ??= kitTurns()).find((turn) => turn.situation === row.situation && row.id.startsWith(`kit:${turn.moment}:`));
  return turn?.accept ?? context.accept ?? {};
}

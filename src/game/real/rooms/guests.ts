// Who is in a room of the realistic look: the guests where the game has them (plans.json), and, until somebody has a figure of
// their own (cast.ts `makeNpc`), a townsperson in their clothes for each one the learner can talk to.
import { NPCS } from "../../../content/npcs";
import { EDITION } from "../../../edition";
import plans from "./plans.json";
import type { Hold, Spot } from "../folk";
import { rng } from "../kit";
import type { Plan } from "./room";

// The two pool halls share a floor plan. Resolve its host before either the
// stand-in or the close-up cast is requested, keeping the table and approach.
if (EDITION.id === "en") {
  const host = plans["pool-hall"].npcs.find((n) => n.npc === "memo");
  if (host) { host.npc = "tina"; host.name = NPCS.tina.name; }
}

function dressed(id: string, who: string) {
  const { skin, hair, top, bottom } = NPCS[id].look;
  return { who, wear: { skin, hair: hair.color, top, bottom } };
}

const WOMEN = ["ana", "sophie", "pili", "ines", "lucy", "maggie"], MEN = ["luis", "mark", "rene", "beto", "frank", "gael"], TOPS = ["#e9e2cf", "#c8553d", "#3f7f83", "#e6b04a", "#7d9a6a", "#d98a9a", "#4a6d94", "#f2ead8"], LEGS = ["#35506e", "#efe4d2", "#4a3a30", "#2f4656", "#8a7a5c"], SKIN = ["#a8734b", "#c08a60", "#8a5a3c", "#d0a07c", "#6f4731"], HAIR = ["#1f1a17", "#2b1d16", "#3b2618", "#5e4a3a"];
/** The guests of a room as the game places them, each a different person. `clear`: where nobody may stand (the way to the counter). */
export function guestsOf(id: string, P: Plan): Spot[] { const r = rng(id.length * 131 + id.charCodeAt(0) * 7), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)]; let n = Math.floor(r() * 6); return P.people.filter((p) => !p.run).map((p): Spot => { const man = (n++ + (id.length % 2)) % 2 === 0, who = (man ? MEN : WOMEN)[(n * 5 + id.length) % 6], sit = p.sit !== undefined, hold: Hold | undefined = p.phone ? "phone" : p.carry === "cup" ? "cup" : undefined; return { who, x: p.x, z: p.z, rot: p.rot, ...(sit ? { seat: p.sit! - 0.035 } : {}), move: sit ? (p.chat ? "sitTalk" : "sit") : p.phone ? "shift" : hold === "cup" ? "drink" : "wait", hold: sit && hold === "cup" ? undefined : hold, t: r() * 9, wear: { top: pick(TOPS), bottom: pick(LEGS), skin: pick(SKIN), hair: pick(HAIR) } }; }); }
/** Stand-ins for those one talks to: who of the townspeople, and in which colours. */
export const STAND: Record<string, { who: string; wear?: Record<string, string>; print?: [number, number, string]; move?: string }> = {
  dot: { who: "dot" },
  whitaker: { who: "frank", wear: { top: "#f4f1ea", bottom: "#33383d", hair: "#77716b" } }, russo: { who: "ines", wear: { top: "#f6eadc", bottom: "#2e4255", hair: "#1f1a17" } }, emma: { who: "pili", wear: { top: "#9a3141", bottom: "#9a3141", hair: "#1f1a17" } }, sam: { who: "luis", wear: { top: "#4a5d86", bottom: "#3a3530" } }, marcus: { who: "dot", wear: { top: "#d9583f", bottom: "#2f6b4f" } }, tyler: { who: "luis", wear: { top: "#5d5c43", bottom: "#d8c4a2" } },
  mia: { who: "sophie", wear: { top: "#e8743b", bottom: "#35506e", hair: "#2b1d16" } }, marco_host: { who: "pili", wear: { skin: "#9a6949", hair: "#1f1a17", top: "#723e41", bottom: "#2e5459" } }, marco: { who: "luis", wear: { top: "#f4f1e8", bottom: "#26282c" } }, chloe: { who: "ana", wear: { top: "#5f4b8a" } }, okafor: { who: "rene", wear: { top: "#f4f6f5", bottom: "#3a4a55" } }, jessie: { who: "pili", wear: { top: "#d9527a", bottom: "#26282c" } }, aaron: { who: "luis", wear: { top: "#dfe7ee", bottom: "#26303a" } }, gloria: { who: "dot", wear: { top: "#2f6fa0", bottom: "#26303a" } }, olivia: { who: "lucy", wear: { top: "#1f6f8b", bottom: "#26303a" } }, memo: { who: "mark", wear: { top: "#2f6b4f", bottom: "#d8c9a6" } },
};
if (EDITION.id === "en") Object.assign(STAND, {
  tina: dressed("tina", "dot"), ben: dressed("ben", "luis"),
  earl: dressed("earl", "frank"), maren: dressed("maren", "surf"),
  lighthouse_keeper: dressed("lighthouse_keeper", "kiko"),
});
const HE = new Set("vinnie chuck memo ben harold marco okafor walter grant patel paul mark sam dan reyes frank greg whitaker tyler mr_grant custodio kyle harris kevin aaron jake diaz tienda beto st_polo alux_kin".split(" "));
export const standIn = (id: string) => STAND[id] ?? { who: HE.has(id) ? "luis" : "pili" };

// Something to do for everybody whose list doesn't say (`busy`): by what stands before them (places.json: a keyboard, a plate, a cup), by
// the kind of room, and by what their list calls their movement. Nobody stands about with empty hands.
import type { Spot } from "../folk";
import type { Busy, Place } from "./doing";

type Theme = { up: Busy[]; /** at a counter or a desk */ at?: Busy[]; sit: Busy[] };
const LEATHER = "#7a4a2c", CARD = "#efe9da", BLUE = "#3f5f78", GREEN = "#6e7f5c", RED = "#a8452e", SAND = "#d8c6a0";
const ALL: Theme = {
  up: [{ do: "phone" }, { do: "bag", tint: SAND }, { do: "call" }, { do: "drink" }, { do: "bag", tint: LEATHER }, { do: "phone", also: "bag", alsoTint: GREEN }, { do: "look", thing: "letter" }],
  at: [{ do: "pay" }, { do: "write" }, { do: "phone", also: "bag" }, { do: "look", thing: "letter" }], sit: [{ do: "phone" }, { do: "read" }, { do: "drink" }, { do: "paper" }, { do: "phone", left: true }],
};
/** papers and things to sign: banks, the police, the town hall, the post office */
const PAPERS: Theme = { up: [{ do: "look", thing: "letter", also: "bag", alsoTint: LEATHER }, { do: "phone" }, { do: "look", thing: "letter" }, { do: "call" }, { do: "bag", tint: LEATHER }], at: [{ do: "write" }, { do: "look", thing: "letter" }, { do: "pay", also: "bag", alsoTint: LEATHER }], sit: [{ do: "look", thing: "letter" }, { do: "phone" }, { do: "paper" }, { do: "read" }] };
/** on the way somewhere */
const AWAY: Theme = { up: [{ do: "case", tint: BLUE }, { do: "phone", also: "bag", alsoTint: LEATHER }, { do: "case", tint: RED }, { do: "look", thing: "letter", also: "bag", alsoTint: BLUE }, { do: "drink" }, { do: "case", tint: GREEN }, { do: "call" }, { do: "bag", tint: LEATHER }], at: [{ do: "look", thing: "letter", also: "bag", alsoTint: BLUE }, { do: "pay" }, { do: "look", thing: "letter" }], sit: [{ do: "phone" }, { do: "read" }, { do: "drink" }, { do: "paper" }, { do: "phone", left: true }, { do: "look", thing: "letter" }] };
/** between shelves */
const SHOP: Theme = { up: [{ do: "look", thing: "pack", also: "basket" }, { do: "look", thing: "jar", also: "basket" }, { do: "look", thing: "pack" }, { do: "phone", also: "basket" }, { do: "look", thing: "pack", also: "bag", alsoTint: GREEN }], at: [{ do: "pay", also: "bag" }, { do: "look", thing: "pack" }, { do: "pay" }], sit: ALL.sit };
/** sights */
const SIGHTS: Theme = { up: [{ do: "menu", tint: RED }, { do: "photo", thing: "camera" }, { do: "phone", also: "bag", alsoTint: SAND }, { do: "photo" }, { do: "look", thing: "menu", tint: BLUE }, { do: "bag", tint: LEATHER }], at: [{ do: "menu", tint: BLUE }, { do: "look", thing: "letter" }], sit: [{ do: "menu", tint: RED }, { do: "phone" }, { do: "drink" }] };
const ROOM: Record<string, Theme> = {
  airport: AWAY, station: AWAY, hotel: { ...AWAY, sit: [{ do: "drink", thing: "glass" }, { do: "read" }, { do: "phone" }, { do: "paper" }, { do: "drink" }] }, "car-rental": { ...AWAY, at: [{ do: "write" }, { do: "pay" }] },
  bank: PAPERS, police: PAPERS, "town-hall": PAPERS, "post-office": { up: [{ do: "parcel" }, { do: "look", thing: "letter", also: "bag" }, { do: "parcel" }, { do: "look", thing: "letter" }, { do: "phone" }], at: [{ do: "write" }, { do: "parcel" }, { do: "look", thing: "letter" }], sit: PAPERS.sit },
  museum: SIGHTS, "visitor-center": SIGHTS, pharmacy: { ...SHOP, up: [{ do: "look", thing: "pack" }, { do: "look", thing: "pack", also: "bag", alsoTint: CARD }, { do: "look", thing: "letter" }, { do: "phone" }] }, "gas-station": SHOP, threads: { up: [{ do: "bag", tint: CARD }, { do: "phone", also: "bag", alsoTint: CARD }, { do: "look", thing: "wallet", also: "bag", alsoTint: SAND }, { do: "bag", tint: RED }], at: [{ do: "pay", also: "bag", alsoTint: CARD }], sit: [{ do: "phone" }, { do: "drink" }] },
  market: { up: [{ do: "look", thing: "fruit", also: "basket" }, { do: "bag", tint: SAND }, { do: "basket" }, { do: "look", thing: "fruit", also: "bag", alsoTint: GREEN }, { do: "phone", also: "basket" }], at: [{ do: "pay", also: "bag" }, { do: "look", thing: "fruit", also: "basket" }], sit: ALL.sit },
  clinic: { up: [{ do: "look", thing: "letter" }, { do: "phone" }, { do: "bag", tint: LEATHER }], at: [{ do: "look", thing: "letter" }, { do: "write" }], sit: [{ do: "phone" }, { do: "menu", tint: BLUE }, { do: "paper" }, { do: "look", thing: "letter" }, { do: "read" }] }, salon: { up: [{ do: "phone" }, { do: "bag", tint: CARD }], at: [{ do: "pay" }], sit: [{ do: "menu", tint: "#b8486a" }, { do: "phone" }, { do: "drink" }, { do: "menu", tint: BLUE }] },
  office: { up: [{ do: "drink" }, { do: "look", thing: "letter" }, { do: "order" }, { do: "call" }, { do: "phone" }], at: [{ do: "drink" }, { do: "look", thing: "letter" }, { do: "write" }], sit: [{ do: "write" }, { do: "call" }, { do: "read" }, { do: "phone" }, { do: "drink" }] }, sproutly: { up: [{ do: "drink" }, { do: "phone" }, { do: "call" }], sit: [{ do: "phone" }, { do: "drink" }, { do: "read" }] },
  gym: { up: [{ do: "drink", thing: "glass" }, { do: "phone" }, { do: "bag", tint: BLUE }], sit: [{ do: "phone" }, { do: "drink", thing: "glass" }] }, "pool-hall": { up: [{ do: "cue" }, { do: "drink", thing: "glass" }], sit: [{ do: "drink", thing: "glass" }, { do: "phone" }] },
};
const WAY: Busy[] = [{ do: "free" }, { do: "bag", tint: SAND }, { do: "free" }, { do: "basket" }, { do: "phone" }, { do: "bag", tint: GREEN }, { do: "drink" }, { do: "bag", tint: LEATHER }, { do: "flowers" }, { do: "call" }], CHAT: Busy[] = [{ do: "bag", tint: SAND }, { do: "drink" }, { do: "basket" }, { do: "bag", tint: LEATHER }, { do: "drink", thing: "glass" }];
/** `r`, `r2`: two numbers from 0 to 1 that are this person's own */
export function pick(s: Spot, p: Place | undefined, r: number, r2: number): Busy {
  const one = (a: Busy[]): Busy => ({ ...a[Math.floor(r * a.length) % a.length] }), T = ROOM[p?.room ?? ""] ?? ALL, left = r2 < 0.22 ? true : undefined, lefty = (b: Busy): Busy => (left && !b.also ? { ...b, left } : b);
  if (s.mill) return { do: "free" }; if (s.way) return lefty(one(WAY)); if (s.hold) return s.hold === "phone" ? { do: "phone" } : { do: "drink", thing: s.hold };
  if (s.seat !== undefined) {
    const near = (p?.on ?? []).map((b) => ({ w: b[1] - b[0], l: b[3] - b[2], top: b[4], d: Math.hypot((b[0] + b[1]) / 2, (b[2] + b[3]) / 2 - 0.10) })).filter((b) => b.d < 0.60), cup = near.some((b) => Math.max(b.w, b.l) < 0.165 && Math.abs(b.w - b.l) < 0.045 && b.top > 0.055 && b.top < (Math.max(b.w, b.l) < 0.08 ? 0.27 : 0.19)), plate = near.some((b) => Math.min(b.w, b.l) > 0.17 && Math.max(b.w, b.l) < 0.34 && b.top < 0.10 && Math.abs(b.w - b.l) < 0.045), keys = near.some((b) => b.w > 0.26 && b.w < 0.50 && b.l > 0.10 && b.l < 0.36 && b.w > b.l * 1.15 && (b.top < 0.032 || b.top > 0.15) && b.top < 0.40);
    if (s.move === "sitTalk") return plate && r < 0.25 ? { do: "eat" } : cup && r < 0.62 ? { do: "round" } : { do: "talk" }; if (keys) return { do: "type" }; if (plate && r < 0.6) return { do: "eat" }; if (cup && r < 0.55) return { do: "round" }; if (s.move === "sitB") return { do: "phone" }; return lefty(one(T.sit));
  }
  if (s.move === "phone") return lefty({ do: "phone" }); if (s.move === "drink") return lefty({ do: "drink" }); if (s.move.startsWith("talk")) return lefty(one(p?.side?.some(Boolean) ? [{ do: "drink" }, { do: "drink", thing: "glass" }, { do: "phone" }] : CHAT)); const d = p?.desk, b = lefty(one(d && d[0] > 0.78 && d[1] < 0.52 && T.at ? T.at : T.up));
  // (nothing hangs where something stands already, a suitcase for example)
  const S = p?.side; if (S) { const hangs = b.also || b.do === "bag" || b.do === "basket" || b.do === "case", hand = b.also ? (b.left ? 1 : 0) : b.left ? 0 : 1; if (hangs && S[hand]) { if (!S[1 - hand]) b.left = b.left ? undefined : true; else if (b.also) delete b.also; else return { do: r2 < 0.5 ? "phone" : "drink" }; } }
  return b;
}

// Who is about west of the town: the game's own people at their places (src/editions/es/game/world/theme.ts), drawn as townspeople of the
// same age, build and colours, and a few visitors who look at the ruins.
import type { Spot } from "../folk";
import { RU } from "./plan";

const P = Math.PI, at = (x: number, z: number): { x: number; z: number } => ({ x: RU.x + x, z: RU.z + z });
export function westfolk(few: boolean): Spot[] {
  const L: Spot[] = [
    // Don Efraín, the keeper of the ruins: straw hat, white moustache, guayabera; Citlali before her easel, drawing; Doña Rosario by the bench with her thread; Inés at the cenote with her list
    { who: "nacho", x: -121.0, z: -65.7, rot: 2.34, move: "wait", t: 3, busy: { do: "drink" }, wear: { skin: "#a8734b", hair: "#9a958f", top: "#f4efe2", bottom: "#6b5a44" } },
    { who: "itzel", x: -129.84, z: -66.36, rot: P - 0.12, move: "shift", t: 2, busy: { do: "draw", at: [RU.x + RU.easel.x, 1.245, RU.z + RU.easel.z + 0.318], face: [0, 0.1] }, wear: { skin: "#b9814f", hair: "#1f1a17", top: "#e9f2f7", bottom: "#3a5a78" } },
    { who: "rosa", x: -135.7, z: -64.8, rot: P / 2, move: "wait", t: 6, size: 1.0, busy: { do: "basket" }, wear: { skin: "#a8734b", hair: "#e6e0d8", top: "#f9f3ee", bottom: "#f6f0ea" }, print: [2, 0, "#c8352a"] },
    { who: "surf", x: -122.4, z: -1.4, rot: P / 2, move: "hip", t: 1, busy: { do: "order" }, wear: { skin: "#a9704e", hair: "#372820", top: "#287e79", bottom: "#bf965f" } },
    // visitors
    { who: "mark", ...at(-1.3, 12.1), rot: P + 0.08, move: "shift", t: 4, busy: { do: "photo", thing: "camera" }, wear: { top: "#e9e2cf", bottom: "#5a6b52" } },
    { who: "lucy", ...at(-0.35, 12.5), rot: P + 0.45, move: "wait", t: 1, busy: { do: "menu", tint: "#a8452e" }, wear: { top: "#d9a24a", bottom: "#ece4d2" } },
  ];
  if (!few) L.push({ who: "gael", ...at(RU.stela.x + 0.1, RU.stela.z - 1.75), rot: 0.05, move: "hip", t: 5, busy: { do: "phone" }, wear: { top: "#2f6b6a", bottom: "#c4b08a" } }, { who: "ana", ...at(RU.platform.x - 0.4, RU.platform.z - RU.platform.w / 2 - 0.02), rot: P, seat: 0.5, move: "sit", t: 3, busy: { do: "drink", thing: "coconut" }, wear: { top: "#f4ead2" }, print: [2, 2, "#3f7f83"] });
  return L;
}

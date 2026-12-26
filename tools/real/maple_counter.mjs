// Build the real pastry props and try every English food choice, without WebGL.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple_counter.mjs
import { MeshBasicMaterial } from "three";
import { BARISTA_MENU, BARISTA_ORDERS } from "../../src/content/barista.ts";
import { baristaThings } from "../../src/game/real/games/barista-things.ts";
import { Things } from "../../src/game/real/games/things.ts";

const missing = new Set();
const ink = new Proxy({
  createRadialGradient: () => ({ addColorStop() {} }),
  createLinearGradient: () => ({ addColorStop() {} }),
  measureText: t => ({width: t.length * 6}),

}, {
  get: (o, k) => o[k] ?? (() => {}),
});
globalThis.document = { createElement: () => ({ getContext: () => ink }) };
const mat = new MeshBasicMaterial(), milk = Object.fromEntries(BARISTA_MENU.milk.map(m => [m,m]));
for (const pc of [false, true]) {
  const T = { pc, make: Things.prototype.make, mats: () => mat, made: [], from: 0,
    pic(w, h, draw, px) { draw(ink, w * px, h * px); return [0,0,1,1]; } };
  const B = baristaThings(T, {milk});
  const tris = g => { let n = 0; g.traverse(o => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count)/3; }); return n; };
  console.log(pc ? "pc" : "phone", "all props", T.made.reduce((n,g) => n + tris(g), 0),
    Object.fromEntries(Object.entries(B.food).map(([k, g]) => [k, tris(g)])), "board", tris(B.board));
  for (const id of BARISTA_MENU.food) {
    try { if (!tris(B.food[id].clone())) missing.add(id); }
    catch (e) { console.log(id, BARISTA_ORDERS.find(o => o.pieces.some(p => p.id === id))?.npc, e.message); missing.add(id); }
  }
}
if (missing.size) throw Error("Missing pastry " + [...missing]);

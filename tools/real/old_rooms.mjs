// What the game itself knows of its rooms, for whoever builds them in the realistic look:
//   node tools/real/old_rooms.mjs plans            writes src/game/real/rooms/plans.json: each room's size, its walls and furniture as
//                                                  the game keeps them (boxes x0 z0 x1 z1, rounds x z r), who stands or sits where
//   node tools/real/old_rooms.mjs OUT_DIR [id …]   pictures of the rooms as they look now: from the front, from above (north up, a metre
//                                                  grid) and from the learner's height in both directions
// The game's own server has to run in the Spanish edition: VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5201 (GAME_PORT)
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [what, ...only] = process.argv.slice(2), { page: p, close } = await open(`http://localhost:${process.env.GAME_PORT ?? 5201}/robots.txt`, { ready: null });
await p.evaluate(async () => { const T = await import("/node_modules/.vite/deps/three.js").catch(() => import("/node_modules/three/build/three.module.js")), I = await import("/src/game/world/interiors.ts"), P = await import("/src/game/world/roomPeople.ts"), N = await import("/src/editions/es/content/npcs.ts"); Object.assign(window, { T, I, P, N }); });
const ids = await p.evaluate(() => window.I.INTERIOR_IDS);
if (what === "plans") {
  const all = await p.evaluate(() => { const r = (v) => Math.round(v * 1000) / 1000, o = {}; for (const id of window.I.INTERIOR_IDS) { const it = window.I.getInterior(id), c = it.colliders; o[id] = { w: it.w, d: it.d, spawn: it.spawn, exit: it.exit, boxes: c.boxes.map((b) => [r(b.minX), r(b.minZ), r(b.maxX), r(b.maxZ), ...(b.tag ? [b.tag] : [])]), rounds: c.circles.map((q) => [r(q.x), r(q.z), r(q.r)]), npcs: it.npcs.map((n) => ({ ...n, name: window.N.NPCS[n.npc]?.name })), people: window.P.ROOM_PEOPLE[id] ?? [], spots: it.spots }; } return o; });
  fs.writeFileSync(new URL("../../src/game/real/rooms/plans.json", import.meta.url), "{\n" + Object.entries(all).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n"); console.log(Object.keys(all).length, "rooms");
} else {
  fs.mkdirSync(what, { recursive: true }); for (const id of ids) { if (only.length && !only.includes(id)) continue; const r = await p.evaluate(async (id) => {
    const { T, I } = window, it = I.getInterior(id), out = []; window.R ??= (() => { const c = document.createElement("canvas"), r = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); return r; })(); const R = window.R, s = new T.Scene(), W = 1400, H = 900, cam = new T.PerspectiveCamera(40, W / H, 0.1, 300); s.background = new T.Color("#cfe3ea"); s.add(new T.HemisphereLight("#ffffff", "#c9b89d", 2.4)); const d = new T.DirectionalLight("#fff4dd", 1.6); d.position.set(4, 9, 7); s.add(d, it.group); await new Promise((q) => setTimeout(q, 900)); it.update?.(0.5, 0.016); R.setSize(W, H, false);
    const grid = new T.GridHelper(60, 60, "#d03030", "#808080"); grid.position.y = 0.02;
    for (const v of ["front", "top", "in", "out"]) { cam.fov = v === "in" || v === "out" ? 62 : 40; if (v === "top") { cam.position.set(0, Math.max((it.w * 0.72) / (W / H), it.d * 0.72) / Math.tan(Math.PI / 9) * 0.98 + 2, 0.01); cam.lookAt(0, 0, 0); s.add(grid); } else if (v === "front") { cam.position.set(0, it.d * 0.62 + 2.2, it.d / 2 + it.w * 0.62); cam.lookAt(0, 1, -it.d * 0.12); } else { const q = v === "in" ? 1 : -1; cam.position.set(it.w * 0.3 * q, 2.0, (it.d / 2 - 0.6) * q); cam.lookAt(-it.w * 0.12 * q, 1.1, -it.d * 0.2 * q); } cam.updateProjectionMatrix(); R.render(s, cam); s.remove(grid); out.push([v, R.domElement.toDataURL("image/jpeg", 0.88)]); } s.remove(it.group); return out; }, id); for (const [v, u] of r) save(`${what}/${id}-${v}.jpg`, u); console.log(id); }
}
await close(); process.exit(0);

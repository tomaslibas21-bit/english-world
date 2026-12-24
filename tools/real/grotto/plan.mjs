// The grotto's plan as numbers, for the tools that shape and light its rock (shape.py, bake.py):
//   node tools/real/grotto/plan.mjs OUT.json
// Everything comes from the game's own plan and from what its simple look stands in the way (columns, crystals, posts).
import fs from "node:fs";
import { createServer } from "vite";
const s = await createServer({ configFile: false, root: new URL("../../../", import.meta.url).pathname, cacheDir: "/tmp/grotto/vite", server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", resolve: { alias: { "@": new URL("../../../src", import.meta.url).pathname } }, define: { "import.meta.env.VITE_EDITION": '"es"' }, logLevel: "error", optimizeDeps: { noDiscovery: true } });
// (the glyphs' drawing wants a canvas: any answer will do here)
const ctx = new Proxy({}, { get: (_, k) => (k === "getImageData" ? () => ({ data: [] }) : () => ctx), set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => ctx }) };
const P = await s.ssrLoadModule("/src/game/cave/plan.ts"), C = await s.ssrLoadModule("/src/game/cave/Cave.ts"), v = C.buildCave();
const out = { chambers: P.CHAMBERS.map(({ id, x, z, rx, rz, ceil, stones }) => ({ id, x, z, rx, rz, ceil, stones })) };
for (const k of ["PASSAGES", "GATES", "ALUXES", "POOLS", "BRIDGE", "ISLAND", "TREES", "EYE", "EYE2", "FALLS", "SACBE", "EXITS", "BOUNDS"]) out[k.toLowerCase()] = P[k];
const gates = new Set(); for (const g of P.GATES) { v.setGate(g.id, true, true); }
out.circles = v.colliders.circles.map((c) => ({ x: +c.x.toFixed(3), z: +c.z.toFixed(3), r: c.r }));
// (a few heights to check the C copy of the plan against)
out.check = []; for (let i = 0; i < 400; i++) { const x = -34 + 68 * ((i * 0.61803) % 1), z = -198 + 214 * ((i * 0.75487) % 1); out.check.push([x, z, P.inside(x, z), P.roofY(x, z)]); }
fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log("circles", out.circles.length); await s.close(); process.exit(0);

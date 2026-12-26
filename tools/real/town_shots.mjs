// Pictures from all over town at eye height, as a sheet to look at: node tools/real/town_shots.mjs OUT_DIR [name,name | live] [--phone] [--size=430x932] [--folk=0]
//   REAL_PORT=5402 … (on a computer with a graphics card a fraction of a second each)
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, names] = process.argv.slice(2).filter((a) => !a.startsWith("--")), has = (f) => process.argv.includes("--" + f), only = names === "live" ? null : names?.split(",");
/** The live English game only. heavy_places.mjs live uses these same cameras. */
export const LIVE = {
  "cove-hotel": [[-100, 1.7, -45], [-120, 2.4, -53], 60], "cove-ring": [[-121.4, 1.75, -48.6], [-129, 2.4, -53.5], 62], "cove-stair": [[-126, 5.3, -56.2], [-92, 3, -44], 60], "cove-mouths": [[-125, 1.75, -59.5], [-130, 2, -66], 62],
  "surf-school": [[-100, 1.7, -66], [-70, 1.8, -76], 60], "jetty": [[93, 2.5, -83.1], [107, 4, -87], 60], "keeper": [[106.5, 2.45, -82.6], [111, 2.4, -87], 60], "harbor-bend": [[-98, 1.7, -55], [-124, 2.2, -59], 60],
};
// The two entrances are too far apart to fit together on an upright phone close up.
const DOORS = {
  "cove-main": [[-131, 1.7, -63], [-135, 1.6, -63], 62],
  "cove-cleft": [[-121, 1.7, -61.5], [-121, 1.6, -65], 62],
};
// name: [camera], [looks at], angle
export const PLACES = {
  "airport": [[128, 1.75, -1], [146, 3.6, -8], 58], "taxi": [[116, 1.7, -3.2], [126, 1.7, 1.5], 55], "gas": [[100, 1.8, -3], [113, 2.6, 12], 58], "avenue-east": [[96, 1.8, -3.4], [60, 2.6, -1], 55],
  "bank": [[24, 1.7, -3], [12, 3, 7], 58], "avenue-centre": [[4, 1.8, 3.4], [-34, 2.8, 1], 55], "cafe": [[-46, 1.7, -3], [-58, 2.3, 6], 58], "pharmacy": [[-76, 1.7, -3.5], [-90, 2.8, 5], 58],
  "square": [[14, 1.8, -18], [31, 2.4, -32], 60], "bandstand": [[40, 1.7, -24], [28, 2.4, -36], 58], "museum": [[-9, 1.8, -9.5], [-27, 4, -20], 58], "market": [[-43, 1.75, -51], [-54, 2.4, -45], 60],
  "hotel": [[-72, 1.8, -20], [-88, 4, -30], 60], "police": [[46, 1.7, -14], [59, 3, -26], 58], "park": [[74, 1.8, -22], [98, 2, -34], 60], "beach": [[-14, 1.8, -58], [-32, 2.4, -78], 60],
  "sea": [[10, 1.8, -62], [60, 1.6, -80], 60], "lighthouse": [[84, 1.8, -66], [104, 7, -88], 58], "south": [[36, 1.8, 43], [-6, 2.8, 50], 55], "station": [[60, 1.7, 44], [45, 3.2, 56], 58],
  "sophie": [[-40, 1.7, 43], [-54, 3, 52], 58], "las-palmas": [[-72, 1.8, 43], [-86, 4.5, 54], 60], "side-street": [[-70.4, 1.8, 20], [-66, 2.4, 0], 58], "clinic": [[88, 1.7, 14], [98, 3, 21], 58],
  ...LIVE, ...DOORS,
};
if (process.argv[1]?.endsWith("town_shots.mjs")) {
  fs.mkdirSync(out, { recursive: true }); const folk = process.argv.find((a) => a.startsWith("--folk="))?.slice(7) ?? "1";
  const places = names === "live" ? LIVE : PLACES, west = !only || only.some((n) => n in LIVE || n in DOORS);
  const [w, h] = (process.argv.find((a) => a.startsWith("--size="))?.slice(7) ?? "1280x720").split("x").map(Number);
  const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-sample.html?who=none&folk=${folk}${has("phone") ? "&tier=phone&thrift=1" : ""}${west ? "&exits=1&cove=1" : ""}`, { width: w, height: h, wait: 400000 }); await page.waitForTimeout(2500);
  for (const [n, [p, a, f]] of Object.entries(places)) if (!only || only.includes(n)) { const r = await page.evaluate(async ([p, a, f, w, h, film]) => { await S.windows(p); S.shot(p, a, f, 160, 90, { run: 3 }); for (let i = 0; i < 3; i++) { await new Promise((ok) => setTimeout(ok, 600)); S.shot(p, a, f, 64, 36, { run: 0.1 }); } /* (the people near by get their finer shapes a moment after one has come up to them: without waiting they stand there in the simple ones for afar) */ return { ...S.shot(p, a, f, w, h, { film, run: 0.4 }), textures: S.renderer.info.memory.textures }; }, [p, a, f, w, h, !has("phone")]); save(`${out}/${n}.jpg`, r.url); console.log(n, r.tris, "triangles", r.calls, "calls", r.textures, "textures"); }
  await close();
}

// Longest uninterrupted work building each room's shapes. Compare digests of all attributes and indices across runs.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/room_times.mts [room ...] [--pc] [--sheets=/tmp/test] [--laps=2]
import { createHash } from "node:crypto";
import { MeshBasicMaterial, type Mesh } from "three";
import { ROOMS } from "../../src/game/real/rooms/index";
import plans from "../../src/game/real/rooms/plans.json";
import { RoomSet } from "../../src/game/real/rooms/set";

const phone = !process.argv.includes("--pc"), names = process.argv.slice(2).filter(s => !s.startsWith("--"));
const mat = new MeshBasicMaterial();
const sheets = process.argv.find(s => s.startsWith("--sheets="))?.slice(9);
const laps = +(process.argv.find(s => s.startsWith("--laps="))?.slice(7) ?? 1);
async function inspect(name: string) {
  const spec = await ROOMS[name](), p = plans[name as keyof typeof plans], set = new RoomSet(spec, p.w, p.d), size = spec.size ?? 1024;
  const times: string[] = [];
  function measure<T>(op: string, gen: Generator<void, T> | void) {
    if (!gen) return;
    let worst = 0, index = 0, count = 0, total = 0;
    for (;;) {
      const t = performance.now(), result = gen.next(), ms = performance.now() - t;
      if (ms > worst) { worst = ms; index = count; }
      total += ms; count++;
      if (result.done) { times.push(op + "=" + Math.round(total) + "/" + Math.round(worst) + "@" + index); return result.value; }
    }
  }
  measure("build", (function* () { const b = spec.build(set); if (b) yield* b; })());
  const pack = measure("pack", set.k.packing(size))!;
  if (sheets) {
    const { pieces } = set.k, sheet = Buffer.alloc(size * size);
    let attempts = 0, impossible = 0;
    for (let k = 1.7; k >= pack.scale; k *= 0.96) {
      let area = 0;
      for (const p of pieces) {
        const d = (p.o.lm ?? 8) * k;
        const w = Math.max(p.h > 0.5 ? 4 : 3, Math.min(size - 8, Math.ceil(p.w * d) + 1));
        const h = Math.max(p.w > 0.5 ? 4 : 3, Math.min(size - 8, Math.ceil(p.h * d) + 1));
        area += (w + 2) * (h + 2);
      }
      attempts++; if (area > (size - 2) ** 2) impossible++;
    }
    pieces.forEach(({x, y, pw, ph}, i) => {
      for (let j = 0; j < ph; j++) sheet.fill(40 + i % 215, (y + j) * size + x, (y + j) * size + x + pw);
    });
    console.log("atlas", name, pieces.length, "pieces", attempts, "tries", impossible, "too large", createHash("sha256").update(sheet).digest("hex"));
    await (await import("sharp")).default(sheet, { raw: {width: size, height: size, channels: 1} }).resize(512).png().toFile(sheets + "-" + name + ".png");
  }
  measure("details", set.detail?.(phone));
  const group = measure("make", set.k.making(() => mat, size, 0, phone, phone))!;
  const hash = createHash("sha256");
  let vertices = 0, triangles = 0;
  for (const o of group.children as Mesh[]) {
    const g = o.geometry; hash.update(o.name);
    for (const a of [...Object.values(g.attributes), g.index!]) hash.update(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength));
    vertices += g.attributes.position.count; triangles += g.index!.count / 3;
  }
  console.log(name, hash.digest("hex"), vertices, triangles, "scale", pack.scale.toFixed(3), ...times, group.children.length, "meshes");
  for (const m of group.children as Mesh[]) m.geometry.dispose();
  group.clear();
}

for (let lap = 1; lap <= laps; lap++) {
  for (const name of names.length ? names : Object.keys(ROOMS)) await inspect(name);
  if (global.gc) {
    global.gc(); const {heapUsed, arrayBuffers} = process.memoryUsage();
    console.log("shape builders after lap", lap, "heap", heapUsed, "arrays", arrayBuffers);
  }
}
mat.dispose();

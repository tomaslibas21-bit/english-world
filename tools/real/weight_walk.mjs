// Profile samples of 60 Hz walking in all the street views, and separate regular, moving and refreshed shadow drawings.
// GAME_PORT=5321 node tools/real/weight.mjs --walk=1 --laps=0 [--pc] [--dry]
import { PLACES } from "./town_shots.mjs";
const name = f => (f.functionName || "?") + " " + (f.url ?? "").split("/").pop().replace(/-[\w-]{8}\.js/, "") + ":" + (f.lineNumber + 1);
const top = (totals, n = 15) => [...totals].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + "=" + v.toFixed(2)).join(" | ");
export async function walk({ run, c, log, wait, measure, town }) {
  try {
    await run(() => {
      g.renderer.setAnimationLoop(null);
      g.clock.getDelta = () => 1 / 60;
      const r = g.renderer, f = r.renderBufferDirect;
      window.readView = () => {
        let skipped = 0;
        const by = new Map(), totals = [0, 0, 0, 0], shared = new Map();
        r.renderBufferDirect = function (cam, scene, geo, mat, o, group) {
          const d = geo.drawRange, max = geo.index?.count ?? geo.attributes.position.count;
          const n = Math.min(d.start + d.count, max, group ? group.start + group.count : Infinity) - Math.max(d.start, group?.start ?? 0);
          if (n < 0) skipped++;
          if (n > 0) {
            const i = cam.isPerspectiveCamera ? 0 : 2;
            totals[i]++; totals[i + 1] += n * (o.isInstancedMesh ? o.count : 1) / 3;
            let a = o; while (!a.name && a.parent) a = a.parent;
            const k = (i ? "shade/" : "") + (a.name || mat.name || "-").split("@")[0];
            by.set(k, (by.get(k) ?? 0) + 1);
            if (!i && !mat.transparent && !o.isSkinnedMesh && !o.isInstancedMesh) shared.set(mat.id, (shared.get(mat.id) ?? 0) + 1);
          }
          return f.call(this, cam, scene, geo, mat, o, group);
        };
        try { g.loop(); } finally { r.renderBufferDirect = f; }
        return { skipped, totals: totals.map(Math.round), by: [...by], repeated: [...shared.values()].reduce((s, n) => s + n - 1, 0) };
      };
    });
    const samples = [], time = new Map(), bytes = new Map(), add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);
    await c.send("Profiler.enable");
    await c.send("Profiler.setSamplingInterval", { interval: 1000 });
    for (const [place, [a, b]] of Object.entries(PLACES)) {
      const first = await run(([x, z, angle]) => {
        g.placeOnFoot(x, z, angle);
        g.heading = g.rig.yaw = g.player.root.rotation.y = angle;
        return readView();
      }, [a[0], a[2], Math.atan2(b[0] - a[0], b[2] - a[2])]);
      await wait(250);
      const settled = await run(() => { g.loop(); return readView(); });
      log("view", place, ...settled.totals, "first shade", ...first.totals.slice(2), "skipped", settled.skipped, "same material", settled.repeated, top(new Map(settled.by), 8));
      await c.send("HeapProfiler.startSampling", { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      await c.send("Profiler.start");
      const span = await run(() => {
        g.keys.add("w");
        const ms = [];
        try { for (let i = 0; i < (window.__quick ? 5 : 15); i++) { const t = performance.now(); g.loop(); ms.push(performance.now() - t); } }
        finally { g.keys.clear(); }
        return ms;
      });
      const { profile: cpu } = await c.send("Profiler.stop"), { profile: mem } = await c.send("HeapProfiler.stopSampling");
      const frames = new Map(cpu.nodes.map(n => [n.id, n.callFrame]));
      cpu.samples.forEach((id, i) => { const f = frames.get(id); if (!/^\((idle|program)/.test(f.functionName)) add(time, name(f), cpu.timeDeltas[i] / 1000); });
      function collect(n) { if (n.selfSize) add(bytes, name(n.callFrame), n.selfSize / 1024); n.children?.forEach(collect); }
      collect(mem.head);
      samples.push(...span);
      log("walk", place, "ms", span.map(Math.round).join(" "), top(time, 10), "KiB", top(bytes, 10));
    }
    for (const m of [time, bytes]) for (const [k, v] of m) m.set(k, v / samples.length);
    log("self ms/frame", top(time, 25));
    log("allocated KiB/frame", top(bytes, 25));
  } finally {
    await run(() => { g.clock.getDelta = () => 0.05; g.renderer.setAnimationLoop(g.loop); delete window.readView; });
    await town();
    await measure("walk");
  }
}

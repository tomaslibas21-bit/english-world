// Takes the stage's shapes out of the sample page (`npx vite --config tools/real/sample.config.ts` running, a Chrome
// with --remote-debugging-port=9333) for bake.py: node tools/real/export-bake.mjs out.npz-dir
import { chromium } from "playwright-core";
import fs from "node:fs";
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const b = await chromium.connectOverCDP("http://localhost:9333"), p = await b.contexts()[0].newPage(); p.setDefaultTimeout(280000);
await p.goto("http://localhost:5202/real-sample.html?tier=phone&light=0&w=64&h=64"); await p.waitForFunction(() => window.S, null, { timeout: 200000 });
const r = await p.evaluate(() => {
  const { stage, THREE, renderer } = window.S, P = stage.kit.pieces, S = 2048, mean = {};
  // each surface's average colour (the textures hold square roots)
  for (const [n, t] of Object.entries(stage.look.surfaces)) { const rt = new THREE.WebGLRenderTarget(32, 32), sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: t.map } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ vec3 c = textureLod(t, v, 4.).rgb; gl_FragColor = vec4(c * c, 1.); }", toneMapped: false })); sc.add(m); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); const d = new Uint8Array(32 * 32 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 32, 32, d); renderer.setRenderTarget(null); const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) s[c] += d[i + c] / 255 / 1024; mean[n] = s; }
  const surf = { steel: "paint", chrome: "plain", gloss: "plain", rubber: "plain" }, pos = [], uv = [], col = [], far = [];
  for (const q of P) { const m = q.mat === "glass" ? [0.03, 0.035, 0.035] : mean[surf[q.mat] ?? q.mat] ?? [0.8, 0.8, 0.8], t = q.o.tint ?? [1, 1, 1]; for (const i of q.idx) { pos.push(q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2]); uv.push((q.x + 0.5 + q.st[i * 2] * (q.pw - 1)) / S, (q.y + 0.5 + q.st[i * 2 + 1] * (q.ph - 1)) / S); } for (let i = 0; i < q.idx.length / 3; i++) { col.push(...m.map((c, k) => Math.min(0.85, c * (q.mat === "glass" ? 1 : t[k])))); far.push(q.o.far ? 1 : 0); } }
  // what else throws shade: plants and taxis
  const op = [], oc = [], v = new THREE.Vector3(), M = new THREE.Matrix4(); stage.group.traverse((o) => { if (!o.isInstancedMesh || !o.castShadow || /petal|grass/.test(o.name)) return; const g = o.geometry, ix = g.index.array, a = g.attributes.position, taxi = o.name.startsWith("taxi"), k = taxi ? 1 : 1; for (let n = 0; n < o.count; n += k) { o.getMatrixAt(n, M); for (const i of ix) { v.fromBufferAttribute(a, i).applyMatrix4(M); op.push(v.x, v.y, v.z); } const c = taxi ? (/paint/.test(o.name) ? [0.7, 0.7, 0.68] : [0.05, 0.05, 0.05]) : [0.12, 0.18, 0.05]; for (let i = 0; i < ix.length / 3; i++) oc.push(...c); } });
  const enc = (a) => { const u = new Uint8Array(new Float32Array(a).buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  return { mean, pos: enc(pos), uv: enc(uv), col: enc(col), far: enc(far), op: enc(op), oc: enc(oc), pieces: P.length, tris: pos.length / 9, otris: op.length / 9, pack: stage.kit.pack(2048) };
});
for (const k of ["pos", "uv", "col", "far", "op", "oc"]) fs.writeFileSync(`${out}/${k}.f32`, Buffer.from(r[k], "base64"));
console.log(JSON.stringify({ mean: r.mean, pieces: r.pieces, tris: r.tris, otris: r.otris, pack: r.pack })); await p.close(); process.exit(0);

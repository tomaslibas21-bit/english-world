// Takes the west's shapes out of its page for bake.py:  REAL_PORT=5211 node tools/real/west-export.mjs OUT_DIR
// Then:  ZONES=cenote,ruins python3 bake.py OUT_DIR clouds.f32 cenote.npy cenote 2048 40 ; python3 light.py cenote.npy OUT_DIR ../../public/real/west-cenote.webp 86
//        (the same for ruins), and the light over the ground:  ZONES=cenote,ruins FIELD=-164,-108,-90,22 python3 bake.py OUT_DIR clouds.f32 ../../public/real/west-field.webp field 0 96
// clouds.f32: python3 clouds.py (README).
import fs from "node:fs";
import { open } from "./browser.mjs";
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const { page: p, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-west.html?tier=phone&light=0&who=none`, { ready: "window.S" });
const mean = await p.evaluate(() => {
  const { look, THREE, renderer } = window.S, mean = {}; window.enc = (a) => { const u = new Uint8Array(new Float32Array(a).buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  for (const [n, t] of Object.entries({ ...look.surfaces, ...window.S.west.surfaces })) { const rt = new THREE.WebGLRenderTarget(32, 32), sc = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: t.map } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ vec3 c = textureLod(t, v, 4.).rgb; gl_FragColor = vec4(c * c, 1.); }", toneMapped: false })); sc.add(m); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); const d = new Uint8Array(32 * 32 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 32, 32, d); renderer.setRenderTarget(null); const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) s[c] += d[i + c] / 255 / 1024; mean[n] = s; }
  return mean; });
const save = (n, r) => { for (const k in r) if (k !== "info") fs.writeFileSync(`${out}/${n}.${k}.f32`, Buffer.from(r[k], "base64")); console.log(n, JSON.stringify(r.info)); };
for (const z of ["cenote", "ruins"]) save(z, await p.evaluate(([z, mean]) => {
  const { kits, west } = window.S, kit = kits[z], S = 2048, pos = [], uv = [], col = [], of = west.surfaceOf;
  for (const q of kit.pieces) { if (q.mat === "mark" || q.mat === "pane") continue; const m = q.mat === "w-ground" ? [0.17, 0.16, 0.08] : mean[of(q.mat)] ?? [0.7, 0.66, 0.58], t = q.o.tint ?? [1, 1, 1]; for (const i of q.idx) { pos.push(q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2]); uv.push((q.x + 0.5 + q.st[i * 2] * (q.pw - 1)) / S, (q.y + 0.5 + q.st[i * 2 + 1] * (q.ph - 1)) / S); } for (let i = 0; i < q.idx.length / 3; i++) col.push(...m.map((c, k) => Math.min(0.85, c * t[k]))); }
  return { pos: window.enc(pos), uv: window.enc(uv), col: window.enc(col), info: { pieces: kit.pieces.length, tris: pos.length / 9, pack: kit.pack(S) } }; }, [z, mean]));
const n = await p.evaluate(() => { const { plants, THREE } = window.S, op = [], oc = [], v = new THREE.Vector3(); for (const [g, m] of plants.all()) { const ix = g.index.array, a = g.attributes.position; for (const i of ix) { v.fromBufferAttribute(a, i).applyMatrix4(m); op.push(v.x, v.y, v.z); } for (let i = 0; i < ix.length / 3; i++) oc.push(0.1, 0.16, 0.045); } window.OP = new Float32Array(op); window.OC = new Float32Array(oc); return [window.OP.length, window.OC.length]; });
for (const [k, len] of [["OP", n[0]], ["OC", n[1]]]) { const f = fs.openSync(`${out}/loose.${k === "OP" ? "pos" : "col"}.f32`, "w"); for (let i = 0; i < len; i += 3e6) fs.writeSync(f, Buffer.from(await p.evaluate(([k, i]) => window.enc(window[k].subarray(i, i + 3e6)), [k, i]), "base64")); fs.closeSync(f); }
// how high one looks from over the ground, every half metre: a metre over the feet (on the stairs and the ledge too)
{ const [x0, x1, z0, z1] = [-164, -108, -90, 22], h = await p.evaluate(([x0, x1, z0, z1]) => { const o = []; for (let z = z0 + 0.25; z < z1; z += 0.5) for (let x = x0 + 0.25; x < x1; x += 0.5) o.push(Math.max(-0.2, window.S.y(x, z)) + 1.05); return window.enc(o); }, [x0, x1, z0, z1]); fs.writeFileSync(`${out}/field.y.f32`, Buffer.from(h, "base64")); }
console.log("plants", n[0] / 9, "triangles"); await close(); process.exit(0);

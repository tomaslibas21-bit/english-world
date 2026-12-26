// Which painted surfaces (surfaces.ts, west/) have a seam where their tile begins again: node tools/real/seams.mjs [name,name] [--all]
//   (the sample server's port in REAL_PORT). For each: the step across the tile's edge beside the steps inside it. 1 = as anywhere else; from 1.6 on one sees a straight line
//   every so many metres. What makes one: noise whose cells don't fit the tile (fbm(p * vec2(2., 9.), 9., 4) needs vec2(2., 9.) as its period).
import { open } from "./browser.mjs";
const names = process.argv.slice(2).find((a) => !a.startsWith("--"))?.split(","), all = process.argv.includes("--all"), { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=post-office&tier=phone&raw=1`, { width: 64, height: 64 });
const R = await page.evaluate(async (names) => {
  const T = await import("/src/game/real/surfaces.ts"); for (const f of ["/src/game/real/west/surfaces.ts", "/src/game/real/west/karst.ts"]) try { await import(f); } catch { /* (not there) */ }
  const from = (await (await fetch("/src/game/real/surfaces.ts")).text()).match(/from "([^"]*three[^"]*)"/)?.[1], THREE = from && await import(from), S = 1024, out = []; if (!THREE) return "no three";
  const r = new THREE.WebGLRenderer(), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const rt = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false }), px = new Uint8Array(S * S * 4);
  for (const n of names ?? Object.keys(T.SURFACES)) {
    const f = T.SURFACES[n]; if (!f) { out.push([n, "?"]); continue; } const res = [];
    quad.material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: "in vec3 position; out vec2 vP; void main(){ vP = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `precision highp float; precision highp int; in vec2 vP; out vec4 o; ${T.NOISE} void tex(vec2 p, out vec3 col, out float h, out float r){ ${f.glsl} } void main(){ vec3 c; float h, r; tex(vP, c, h, r); o = vec4(sqrt(clamp(c, 0., 1.)), clamp(h, 0., 1.)); }` });
    r.setRenderTarget(rt); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, S, S, px); quad.material.dispose();
    for (const [a, b] of [[4, S * 4], [S * 4, 4]]) { // a: one step on across the edge; b: along the edge
      const step = []; for (let i = 0; i < S; i++) { const j = (i + 1) % S; let s = 0; for (let q = 0; q < S; q++) for (let c = 0; c < 4; c++) s += Math.abs(px[i * a + q * b + c] - px[j * a + q * b + c]); step.push(s / S / 4); }
      const edge = step.pop(), sorted = [...step].sort((x, y) => x - y); res.push(edge / Math.max(sorted[Math.floor(S * 0.98)], 0.15), edge / Math.max(sorted[S >> 1], 0.15)); }
    out.push([n, f.s, ...res.map((v) => +v.toFixed(2))]);
  } return out; }, names);
await close(); if (typeof R === "string") { console.log(R); process.exit(1); }
const bad = R.filter((q) => all || q[1] === "?" || q[2] > 1.25 && q[3] > 1.6 || q[4] > 1.25 && q[5] > 1.6); for (const [n, s, x98, x50, y98, y50] of bad.sort((a, b) => Math.max(b[2], b[4]) - Math.max(a[2], a[4]))) console.log(`${String(n).padEnd(16)} every ${s} m   across: ${x98} of the strongest steps inside, ${x50} of the usual   up: ${y98}, ${y50}`);
console.log(`${R.length} surfaces, ${bad.length} ${all ? "listed" : "with a seam"}`);

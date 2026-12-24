// The talk of one person as the game draws it, and beside it what lies under each dot: for tools/real/head_light.py.
//   REAL_PORT=5202 node tools/real/moment.mjs ID OUT ROOM X Z ROT [ZOOM]
// writes OUT.png (the picture), OUT.f32 (for each dot: place on the head's sheet x, y, how much the sheet counts, what it is; then the place on the resting body x, y, z, how squarely one looks at it) and OUT.json.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [id, out, room, x, z, rot, zoom] = process.argv.slice(2), { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=${room}`, { width: 1280, height: 720 });
await page.evaluate(() => S.hero("man")); await page.evaluate(() => S.guests());
const r = await page.evaluate(({ id, x, z, rot, zoom }) => {
  const w = 1532, h = 1440, s = S.shot({ at: [x, z], rot, hero: true, talk: true, chat: id, w, h, t: 4, zoom }), T = S.THREE, R = S.renderer, png = R.domElement.toDataURL("image/png"), ev = R.toneMappingExposure, bright = S.talkers.get(id).bright, root = S.talkers.get(id).root;
  const kinds = { face: 1, skin: 1, clothes: 2, draped: 2, hair: 3, hairs: 0, under: 3, brows: 0, lashes: 0, beard: 0, tie: 3 }, chain = []; for (let o = root; o; o = o.parent) chain.push(o); const gone = [], put = [];
  S.scene.traverse((o) => { if (o.isMesh && o.visible) { let q = o, mine = false; for (; q; q = q.parent) if (q === root) mine = true; if (!mine) { gone.push(o); o.visible = false; } } });
  const make = (k, second, map) => new T.ShaderMaterial({ side: T.DoubleSide, toneMapped: false, uniforms: { uM: { value: map } }, vertexShader: `#include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      attribute vec4 aF; varying vec4 vF; varying vec2 vU; varying vec3 vB, vN, vP;
      void main(){
        #include <morphinstance_vertex>
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vF = aF; vU = uv; vB = position; vN = normalize(normalMatrix * objectNormal); vP = mvPosition.xyz; }`,
    fragmentShader: `varying vec4 vF; varying vec2 vU; varying vec3 vB, vN, vP; uniform sampler2D uM; void main(){ ${map ? "if (texture2D(uM, vU).a < .5) discard;" : ""} gl_FragColor = ${second ? "vec4(vB, abs(dot(normalize(vN), normalize(vP))))" : `vec4(${k === 1 ? "vF.xy, vF.z" : "0., 0., 0."}, ${k.toFixed(1)})`}; }` });
  root.traverse((o) => { if (!o.isMesh || !o.visible) return; const n = o.name.replace("cast-", ""), k = o.isSkinnedMesh ? kinds[n] ?? 4 : 5; put.push([o, o.material, k]); if (!k || (o.material.transparent && k !== 5)) { o.visible = false; gone.push(o); } });
  const tone = R.toneMapping, rt = new T.WebGLRenderTarget(w, h, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), bg = S.scene.background, files = []; R.toneMapping = T.NoToneMapping; S.scene.background = null; R.setClearColor(0, 0); const made = new Map(), keep = new Map(put.map(([o, m]) => [o, m]));
  for (const second of [false, true]) { for (const [o, , k] of put) { const map = k === 3 && keep.get(o).map ? keep.get(o).map : null, key = k + (second ? "b" : "a") + (map ? map.uuid : ""); if (!made.has(key)) made.set(key, make(k || 4, second, map)); o.material = made.get(key); } R.setRenderTarget(rt); R.clear(); R.render(S.scene, S.cam); const d = new Float32Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, d); files.push(d); }
  R.setRenderTarget(null); R.toneMapping = tone; S.scene.background = bg; for (const [o, m] of put) o.material = m; for (const o of gone) o.visible = true; rt.dispose();
  const b64 = (d) => { const u = new Uint8Array(d.buffer); let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); }; return { png, tris: s.tris, ev, bright, w, h, a: b64(files[0]), b: b64(files[1]) };
}, { id, x: +x, z: +z, rot: +rot, zoom: +(zoom ?? 2) });
save(`${out}.png`, r.png); fs.writeFileSync(`${out}.f32`, Buffer.concat([Buffer.from(r.a, "base64"), Buffer.from(r.b, "base64")])); fs.writeFileSync(`${out}.json`, JSON.stringify({ w: r.w, h: r.h, ev: r.ev, bright: r.bright })); console.log(id, r.tris, "triangles, exposure", r.ev); await close();

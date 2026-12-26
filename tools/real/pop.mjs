// Run at 5 m/s. At each metre redraw the previous state from the new eye, then advance detail and shadows. Both pictures have exactly the same projection, weather and exposure.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/pop.mjs [--pc] [--wide] [--trees] [--shadows] [--versions] [--way=park] [--metres=20] [--size=300x500] [--out=DIR]
import fs from "node:fs";
import { open, save } from "./browser.mjs";

const has = k => process.argv.includes("--" + k), get = k => process.argv.find(s => s.startsWith("--" + k + "="))?.split("=")[1];
const pc = has("pc"), trees = has("trees") || has("versions"), out = get("out"), [w, h] = (get("size") ?? (has("wide") ? "480x270" : "270x480")).split("x").map(Number);
const ways = { avenue: [94, -4, -1, 0], park: [76, -28, 1, 0], square: [4, -23, 1, 0] };
if (out) fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-sample.html?who=none&life=0&folk=${trees ? 0 : 1}&thrift=1&tier=${pc ? "pc" : "phone"}`, { width: w, height: h, wait: 450000 });
try {
  await page.evaluate(async ({ w, h, trees, pics, shadows }) => {
    const { THREE, scene, renderer: r, stage, cam } = S, { plants } = stage, group = plants.group;
    // The alpha byte names the tree, even when only a few of its branches show behind a house. One sample per point.
    const rt = new THREE.WebGLRenderTarget(w, h), names = ["other"], tags = new Map(), mats = new Set(), mark = [], key = (a, i) => a[i + 12].toFixed(2) + "," + a[i + 14].toFixed(2);
    rt.isXRRenderTarget = true; rt.texture.colorSpace = THREE.LinearSRGBColorSpace; r.setSize(w, h, false); r.toneMappingExposure = 1.2;
    for (const k of plants.kinds) if (k.big) for (const q of k.at) if (q.near === 1) {
      const p = key(q.m.elements, 0); tags.set(p, names.length); names.push(k.lod[0].mesh[0].name.slice(5, -2) + "@" + p);
    }
    if (names.length >= 254) throw Error("Too many trees for one byte");
    const from = { value: new THREE.Vector3() };
    for (const o of group.children) if (o.geometry?.attributes.aI && !o.castShadow) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count), 1);
      o.geometry.setAttribute("treeId", a);
      mark.push(() => { for (let i = 0; i < o.count; i++) a.setX(i, tags.get(key(o.instanceMatrix.array, i * 16)) ?? 254); a.needsUpdate = true; });
      const m = o.material;
      if (mats.has(m)) continue;
      mats.add(m);
      const edit = m.onBeforeCompile, id = m.customProgramCacheKey();
      m.customProgramCacheKey = () => id + ":pop"; m.needsUpdate = true;
      m.onBeforeCompile = function(sh, renderer) {
        edit.call(this, sh, renderer);
        sh.vertexShader = "attribute float treeId; varying float tag;\n" + sh.vertexShader.replace("void main() {", "void main() { tag = treeId;");
        // Project both billboards the same way, but count a switch between views in the atlas.
        if (sh.uniforms.uPic) {
          sh.uniforms.previousEye = from;
          sh.vertexShader = "uniform vec3 previousEye;\n" + sh.vertexShader.replace("vRow = vec4", "vec3 was = previousEye - foot; was.y = 0.; was.x += 1e-5; vRow = vec4").replace("atan(dot(d, lx), dot(d, lz))", "atan(dot(was, lx), dot(was, lz))");
        }
        sh.fragmentShader = "varying float tag;\n" + sh.fragmentShader.replace("#include <dithering_fragment>", "if (gl_FragColor.a < .5) discard; gl_FragColor.a = tag / 255.;");
      };
    }
    // Leave the entire town in both shadow maps. In --trees mode isolate the plants against a steady grey.
    if (trees) {
      (await import("/src/game/real/squares.ts")).WHOLE.hide = false;
      const draw = r.renderBufferDirect;
      r.renderBufferDirect = function(c, s, g, m, o, q) { if (c !== cam || mats.has(m)) draw.call(this, c, s, g, m, o, q); };
      r.setClearColor(0x808080);
    }
    // RGB is the whole street. Keep its alpha free for tags: grass writes coverage there and
    // windows would blend the labels. Opaque plants draw last, against the street's depth.
    if (!trees) {
      group.renderOrder = 1e6;
      const gl = r.getContext(), set = r.state.setMaterial.bind(r.state);
      r.state.setMaterial = (m, cw) => {
        set(m, cw);
        if (r.getRenderTarget() === rt && m.colorWrite) gl.colorMask(true, true, true, mats.has(m));
      };
    }
    const { AFAR } = await import("/src/game/real/folk.ts");
    const display = Array.from({ length: 256 }, (_, i) => Math.round(255 * new THREE.Color(i / 255, 0, 0).convertLinearToSRGB().r));
    const render = () => {
      for (const fill of mark) fill();
      r.setRenderTarget(rt); r.render(scene, cam); r.getContext().colorMask(true, true, true, true);
      const a = new Uint8Array(4 * w * h); r.readRenderTargetPixels(rt, 0, 0, w, h, a); r.setRenderTarget(null);
      for (let i = 0; i < a.length; i += 4) for (let j = i; j < i + 3; j++) a[j] = display[a[j]];
      return a;
    };
    const image = a => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d"), b = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) b.data.set(a.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
      for (let i = 3; i < b.data.length; i += 4) b.data[i] = 255;
      ctx.putImageData(b, 0, 0); return c.toDataURL();
    };
    const luma = (a, i) => .2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2];
    cam.aspect = w / h; cam.fov = 58; cam.updateProjectionMatrix();
    // Stop traffic, wind and the clock. Keep the actual .2 s change of shape (update(0) alone forces the last shape).
    const update = plants.update.bind(plants);
    let elapsed = 0;
    const start = new THREE.Vector3();
    plants.update = (eye, pos) => shadows ? update(eye, start, 0) : update(eye, pos, elapsed);
    // Keep the real placement, ground light and coarse shadows. Face each species from both sides,
    // with the sun on and off. Draw it alone so that another tree cannot bias the mean.
    window.versions = () => {
      cam.position.set(80, 2, -22); cam.lookAt(106, 3, -28); cam.updateMatrixWorld(true);
      stage.update(0, cam, new THREE.Vector3(80, 0, -22)); render();
      for (const o of group.children) if (/forest|scrub/.test(o.name)) o.visible = false;
      const all = plants.kinds, result = [], seen = new Set(), power = stage.sun.intensity;
      for (const k of all) { k.list = k.at; k.at = []; }
      for (const k of all) {
        const name = k.lod[0].mesh[0].name.slice(5, -2).replace(/\d+$/, ""), q = k.list.find(q => q.near === 1);
        if (!k.big || !q || k.pic < 0 || seen.has(name)) continue;
        seen.add(name); k.at = [q];
        for (const dx of [-1, 1]) {
          cam.position.copy(q.p); cam.position.x += 24 * dx; cam.position.y = 1.8;
          cam.lookAt(q.p); cam.updateMatrixWorld(true); from.value.copy(cam.position);
          for (let l = 0; l < 3; l++) {
            k.reach = [l ? -1 : 1000, l > 1 ? -1 : 1000]; update(cam, undefined, 0);
            for (const sun of [1, 0]) {
              stage.sun.intensity = sun * power;
              const a = render(), rgb = [0, 0, 0]; let n = 0;
              for (let i = 0; i < a.length; i += 4) if (a[i + 3] !== 255 && a[i + 3] !== 0) {
                for (let j = 0; j < 3; j++) rgb[j] += a[i + j];
                n++;
              }
              if (!n) throw Error("No pixels for " + name);
              result.push([name, dx, sun, l, n, ...rgb.map(c => +(c / n).toFixed(2))]);
            }
          }
        }
        k.at = [];
      }
      return result;
    };
    window.metre = ([x, z, dx, dz], n) => {
      x += n * dx; z += n * dz; cam.position.set(x, 1.85, z); cam.lookAt(x + dx * 20, 2.45, z + dz * 20); cam.updateMatrixWorld(true);
      if (!n) start.copy(cam.position); // --shadows keeps every tree in its first shape.
      if (shadows) from.value.copy(cam.position);
      const a = n && render(); from.value.copy(cam.position); elapsed = n ? .2 : 0;
      const me = new THREE.Vector3(x + dx * 3, 0, z + dz * 3);
      // As in the town sample, the separate close-up character needs a personal shadow texture.
      if (S.folk) {
        const p = S.rigo.root.position;
        S.rigo.root.visible = Math.hypot(p.x - x, p.z - z) < AFAR[stage.tier];
        S.folk.update(0, cam, me, [S.rigo.root]);
        if (S.rigo.root.visible) S.rigo.shadow(r);
      }
      stage.update(0, cam, me);
      const b = render();
      if (!a) return;
      const counts = new Map(), tag = t => t === 254 ? "bush" : names[t] ?? "other";
      let total = 0;
      for (let i = 0; i < a.length; i += 4) {
        const d = luma(b, i) - luma(a, i), jump = Math.abs(d) > 255 * .06, one = tag(a[i + 3]), two = tag(b[i + 3]);
        if (jump) total++;
        // Union of the two silhouettes. A point lost to the sky counts just like one gained.
        for (const k of one === two ? [one] : [one, two]) {
          if (k === "other" && one !== two) continue; // a leaf revealing the street already belongs to that plant
          if (!counts.has(k)) counts.set(k, [0, 0, 0]);
          const q = counts.get(k); q[0]++; if (jump) q[1]++; q[2] += d;
        }
      }
      const rows = [...counts].map(([k, [area, jumps, d]]) => [k, area, jumps, +(100 * jumps / area).toFixed(2), +(100 * d / (255 * area)).toFixed(2)]);
      return { total, rows, images: pics && [image(a), image(b)] };
    };
  }, { w, h, trees, pics: !!out, shadows: has("shadows") });
  if (has("versions")) {
    console.log("species, side, direct sun, model, pixels, mean red, green, blue");
    console.log("versions", JSON.stringify(await page.evaluate(() => window.versions())));
  } else {
    console.log("metre, changed pixels, then [plant, area, changed >6%, share %, mean change %]");
    for (const [name, path] of Object.entries(ways)) if (!get("way") || get("way") === name) {
      for (let i = 0; i <= +(get("metres") ?? 24); i++) {
        const result = await page.evaluate(([path, i]) => window.metre(path, i), [path, i]);
        if (!result) continue;
        const { total, rows, images } = result;
        console.log(name, i, total, JSON.stringify(rows));
        if (images) images.forEach((url, j) => save(`${out}/${name}-${i}-${j}.png`, url));
      }
    }
  }
} finally { await close(); }

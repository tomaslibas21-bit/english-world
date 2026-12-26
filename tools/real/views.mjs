// What one sees from a room's windows: pictures of the realistic town taken from just outside each wall, for the glass of the
// room (src/game/real/rooms/room.ts, viewMaterial). Half round from left to right, from 72 degrees down to 60 up.
//   REAL_PORT=5202 node tools/real/views.mjs ROOM BUILDING SIDES [OUT_DIR]     e.g.  sunny-cup cafe front,right,back
// HIDE=cloth+: without the washing on the lines, where some hangs right before a window.
// (OUT=6: taken from so many metres further out, past washing that hangs before the window)
// (BUILDING may be left out, or `-`: the house this room is in; SIDES too: all it has already.)
// (BUILDING: its name in src/game/real/town/plan.ts; SIDES as one sees them from inside, looking at the back wall.)
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { open } from "./browser.mjs";
const [id, building = "-", sides = ["front", "back", "left", "right"].filter((s) => fs.existsSync(`public/real/rooms/${process.argv[2]}-${s}.webp`)).join(","), out = "public/real/rooms"] = process.argv.slice(2), plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8")), P = plans[id]; if (!P) throw new Error("no room " + id); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-sample.html?who=none&folk=0&exits=1&cove=1`, { width: 960, height: 540, wait: 400000 });
for (const side of sides.split(",")) {
  const url = await page.evaluate(async ({ id, building, side, w, d, hide, more }) => {
    const { THREE, renderer, scene, stage, cam, rigo } = S, { LOTS } = await import("/src/game/real/town/plan.ts"), { BUILDINGS } = await import("/src/game/world/layout.ts"), name = building === "-" ? BUILDINGS.find((q) => q.loc === id)?.id ?? (id === "library" ? "house3" : "") : building, b = LOTS.find((l) => l.id === name); if (!b) throw new Error("no building " + building);
    // the room's own directions in the town: `front` is where the house looks
    const f = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.face], n = { front: f, back: [-f[0], -f[1]], right: [f[1], -f[0]], left: [-f[1], f[0]] }[side], r = [-n[1], n[0]]; void w; void d; // (r: to the right as one looks out)
    const cx = b.x, cz = b.z, dist = (Math.abs(n[0]) > 0.5 ? b.w : b.d) / 2 + 1.2 + more, at = new THREE.Vector3(cx + n[0] * dist, 1.9, cz + n[1] * dist); if (side === "front") { const W = Math.abs(n[1]) > 0.5 ? b.w : b.d, o = b.door - W / 2; at.x -= r[0] * o; at.z -= r[1] * o; } // (the door is measured from the left as one stands before the house)
    rigo.root.visible = false; cam.fov = 90; cam.aspect = 1; cam.position.copy(at); cam.lookAt(at.x + n[0] * 9, at.y, at.z + n[1] * 9); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); stage.update(0, cam, new THREE.Vector3(at.x + n[0] * 7, 0, at.z + n[1] * 7));
    const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const cube = new THREE.WebGLCubeRenderTarget(1536, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(0.1, 1200, cube); eye.position.copy(at); const off = []; if (hide) scene.traverse((o) => { if (o.isMesh && o.visible && o.name.startsWith("real-" + hide)) { o.visible = false; off.push(o); } }); scene.add(eye); eye.update(renderer, scene); scene.remove(eye); for (const o of off) o.visible = true;
    const W = 2048, H = 1280, sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: cube.texture }, n: { value: new THREE.Vector3(n[0], 0, n[1]) }, r: { value: new THREE.Vector3(r[0], 0, r[1]) } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: "varying vec2 v; uniform samplerCube t; uniform vec3 n, r; void main(){ float az = (v.x - .5) * 3.14159265, el = -1.25663706 + v.y * 2.30383461; vec3 d = n * cos(el) * cos(az) + r * cos(el) * sin(az) + vec3(0., sin(el), 0.); vec3 c = textureCube(t, d).rgb; gl_FragColor = vec4(sqrt(clamp(c / 4., 0., 1.)), 1.); }", depthTest: false, toneMapped: false })); q.frustumCulled = false; sc.add(q);
    renderer.setSize(W, H, false); renderer.setRenderTarget(null); renderer.render(sc, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.toneMapping = tone; const u = document.getElementById("c").toDataURL("image/png"); cube.dispose(); return u;
  }, { id, building, side, w: P.w, d: P.d, hide: process.env.HIDE, more: +(process.env.OUT ?? 0) });
  const png = `/tmp/view-${id}-${side}.png`; fs.writeFileSync(png, Buffer.from(url.split(",")[1], "base64")); execFileSync("python3", ["-c", `from PIL import Image, ImageFilter; import sys, os
im = Image.open(sys.argv[1]).convert("RGB"); im.filter(ImageFilter.UnsharpMask(1.1, 70, 1)).save(sys.argv[2] + ".webp", quality=72, method=6); im.resize((768, 512), Image.LANCZOS).save(sys.argv[2] + "-s.webp", quality=62, method=6); print(sys.argv[2], os.path.getsize(sys.argv[2] + ".webp") // 1024, "kB")`, png, `${out}/${id}-${side}`], { stdio: "inherit" });
}
await close();

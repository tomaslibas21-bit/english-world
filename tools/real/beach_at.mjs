// Puerto Colibrí's beach and eight boats in isolation, with flat water, plain materials and no baked lighting.
// CHROME=/usr/bin/chromium node tools/real/beach_at.mjs OUT '{"bow":[[16.407,1.48,-72.675],[17.021,0.45,-70.877],46]}' [--phone]
import fs from "node:fs";
import { buildSync } from "esbuild";
import { open, save } from "./browser.mjs";

const [out, json] = process.argv.slice(2), phone = process.argv.includes("--phone"), cameras = JSON.parse(json);
const root = process.cwd(), source = `
import * as T from "three";
import { Kit } from "./src/game/real/kit";
import { buildBeach } from "./src/game/real/town/beach";
import { buildGround, groundY, ZONES } from "./src/game/real/town/ground";
import { buildProps } from "./src/game/real/town/props";
import { makeSigns } from "./src/game/real/town/signs";
import { SIGNS } from "./src/game/real/town/parts";
import { Boats } from "./src/game/real/sea/boats";
import { THEME } from "./src/editions/es/game/world/theme";
import { RIDES } from "./src/editions/es/game/world/rides";
const phone = ${phone}, tier = phone ? "phone" : "pc", r = new T.WebGLRenderer({ preserveDrawingBuffer: true });
r.setSize(phone ? 640 : 864, phone ? 360 : 486, false);
const K = Object.fromEntries(ZONES.map(z => [z, new Kit()]));
buildGround(K); buildBeach(K.beach); buildProps(K);
const cam = new T.PerspectiveCamera(54, 16 / 9, 0.06, 110), scene = new T.Scene();
scene.background = new T.Color(0x9fd6ea); scene.fog = new T.Fog(0xc9dfeb, 16, 75);
const sun = new T.DirectionalLight(0xffebcc, 2.1); sun.position.set(-5, 5, 3);
scene.add(sun, new T.HemisphereLight(0xfff9f1, 0xcacdd7, 1.6));
const mat = {}, colors = { drift: 0x9d816b, deck: 0xad8460, wood: 0xf2d5b7, thatch: 0xba905e, sand: 0xe9d5a5, concrete: 0xdfdbca, stone: 0xd9cbb9, pavers: 0xc9bbab, asphalt: 0x696968, steel: 0xbababa };
function material(m) { m = m.replace("+", ""); return mat[m] ??= new T.MeshLambertMaterial({ vertexColors: true, color: colors[m] ?? 0xffffff }); }
scene.add(K.beach.build(material, 2048, 6, phone));
const signs = makeSigns(tier, SIGNS.filter(s => s.p[2] < -58), phone ? 1024 : 2048);
signs.material = new T.MeshBasicMaterial({ map: signs.material.map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -24 });
const water = new T.Mesh(new T.PlaneGeometry(340, 105), new T.MeshLambertMaterial({ color: 0x369bad, transparent: true }));
water.rotation.x = -Math.PI / 2; water.position.set(0, -0.146, -124); water.renderOrder = 2;
const boats = new Boats(tier);
for (const { x, z, rot, id } of RIDES.boats) {
  const b = boats.add("motor", id === "muelle" ? "#e39a1c" : "#c2246c");
  b.group.position.set(x, -0.146 - b.line, z); b.group.rotation.y = rot;
}
for (const beached of [false, true]) for (const [x, z, rot, c] of THEME.lanchas[beached ? "beached" : "afloat"]) {
  const b = boats.add("lancha", c);
  b.group.position.set(x, beached ? groundY(x, z) + 0.31 : -0.146 - b.line, z);
  b.group.rotation.set(0, rot, beached ? 0.09 : 0, "YXZ");
}
// Match the plain town lighting here. The usual boat material relies on the game's lighting setup.
const hull = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
boats.group.traverse(m => { if (m.material === boats.mat) m.material = hull; });
scene.add(signs, water, boats.group);
window.snap = ([p, a, f]) => {
  cam.position.set(...p); cam.lookAt(...a); cam.fov = f; cam.updateProjectionMatrix(); boats.update(cam.position);
  r.render(scene, cam); return r.domElement.toDataURL("image/jpeg", 0.92);
};`;
const bundle = buildSync({ stdin: { contents: source, resolveDir: root }, bundle: true, write: false,
  define: { "import.meta.env": JSON.stringify({ BASE_URL: "/", DEV: false, PROD: false }) },
  alias: { "@/edition": root + "/src/editions/es/edition.ts", "@": root + "/src" } });
fs.mkdirSync(out, { recursive: true });
const { page, close } = await open("about:blank", { ready: null });
try {
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const [name, camera] of Object.entries(cameras)) {
    if (!/^[\w-]+$/.test(name)) throw new Error("Use a short camera name with letters, numbers, - or _");
    save(`${out}/${name}.jpg`, await page.evaluate(c => window.snap(c), camera));
    console.log(name);
  }
} finally { await close(); }

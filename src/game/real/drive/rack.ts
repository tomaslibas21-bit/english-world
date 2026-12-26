// The old pickup's roof rack, a pair of spun aluminium horns and the painted boards on the bed.
// Everything hangs on the sprung body. The horns rock on their mounts while the driver speaks.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng, type V3 } from "../kit";
import { looseMaterial, type Tier } from "../materials";
import { SCRIPT, fit } from "../rooms/letters";

function boards() {
  const page = document.createElement("canvas"), g = page.getContext("2d")!, r = rng(467);
  page.width = 512; page.height = 256;
  g.fillStyle = "#ffdda0"; g.fillRect(0, 0, 512, 192);
  g.strokeStyle = "#9c3821"; g.lineWidth = 6; g.strokeRect(7, 7, 498, 178);
  g.fillStyle = "#164c50"; g.fillRect(12, 122, 488, 58);
  g.textAlign = "center"; g.textBaseline = "middle";
  const name = "La Voz del Sol";
  g.fillStyle = "#d88c4b"; fit(g, name, 259, 73, 367, 88, SCRIPT);
  g.fillStyle = "#9c3224"; fit(g, name, 256, 70, 367, 88, SCRIPT);
  g.fillStyle = "#ffedbb"; fit(g, "P U E R T O   C O L I B R Í", 256, 153, 435, 34, "Nunito, sans-serif", "900");
  for (const x of [44, 468]) {
    g.save(); g.translate(x, 68); g.fillStyle = "#da6e26";
    g.beginPath(); g.arc(0, 0, 15, 0, 2 * Math.PI); g.fill();
    for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.fillRect(-2, 19, 4, 9); }
    g.restore();
  }
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = i % 2 ? "#64311525" : "#ffedc33a"; g.fillRect(r() * 512, r() * 192, 1 + 18 * r() ** 3, 0.4 + r());
  }
  for (const x of [27, 485]) for (const y of [26, 166]) {
    g.fillStyle = "#613314"; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#b5ac96"; g.fillRect(x - 3, y - 4, 5, 5);
  }
  // The unpainted backs show from behind the truck. Three planks, sun-bleached along their upper edges.
  for (let j = 0; j < 3; j++) {
    const y = 192 + j * 21;
    g.fillStyle = ["#935834", "#a96e46", "#95613c"][j]; g.fillRect(0, y, 512, 22);
    g.fillStyle = "#e5aa6f"; g.fillRect(0, y, 512, 0.8);
    g.fillStyle = "#452413"; g.fillRect(0, y + 20, 512, 1);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = i % 2 ? "#491f1255" : "#ffd78b44";
      g.fillRect(r() * 512, y + r() * 20, 5 + 79 * r() ** 3, 0.3 + r() * 0.7);
    }
    for (const x of [25, 487]) {
      g.fillStyle = "#512a18"; g.fillRect(x - 5, y + 8, 10, 4);
      g.fillStyle = "#c8aa89"; g.fillRect(x - 4, y + 8, 7, 2);
    }
  }
  const map = new THREE.CanvasTexture(page); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

export function rack(tier: Tier, body: THREE.Group) {
  const pc = tier === "pc", n = pc ? 24 : 14, parts: THREE.BufferGeometry[] = [];
  const steel = "#4c5352", bolt = "#958f80", rust = "#9c5535", wire = "#22201c";
  const tint = (geo: THREE.BufferGeometry, color: string) => {
    const count = geo.attributes.position.count, c = new THREE.Color(color), rgb = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(rgb, i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    parts.push(geo);
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) =>
    tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  const cable = (points: V3[]) => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    tint(new THREE.TubeGeometry(curve, points.length * 2, 0.009, pc ? 6 : 4), wire);
  };
  const join = () => {
    const g = mergeGeometries(parts)!;
    for (const p of parts) p.dispose();
    parts.length = 0; return g;
  };
  // Two crossbars on rubber feet, two rails, rust at the welds and a cradle for each driver.
  for (const z of [-0.29, 0.21]) {
    box(0, 1.688, z, 1.51, 0.045, 0.052, steel);
    // The roof falls away more steeply at the front of the cab.
    const bottom = z > 0 ? 1.536 : 1.56;
    for (const s of [-1, 1]) {
      box(s * 0.55, (1.67 + bottom) / 2, z, 0.119, 1.67 - bottom, 0.115, wire);
      box(s * 0.55, 1.655, z, 0.126, 0.031, 0.117, bolt);
      box(s * 0.72, 1.69, z, 0.043, 0.049, 0.056, rust);
    }
  }
  for (const s of [-1, 1]) {
    box(s * 0.68, 1.73, -0.04, 0.034, 0.052, 0.68, steel);
    box(s * 0.35, 1.73, -0.04, 0.15, 0.045, 0.59, rust);
    box(s * 0.35, 1.84, -0.04, 0.065, 0.19, 0.08, steel);
    box(s * 0.35, 1.89, -0.04, 0.145, 0.028, 0.12, bolt);
    // The pair of boards sits inside the bed rail on uprights beside the factory tie-downs.
    for (const z of [-2.025, -0.92]) box(s * 0.752, 1.21, z, 0.054, 0.53, 0.065, rust);
    box(s * 0.8, 1.32, -1.47, 0.052, 0.54, 1.44, "#86502e");
    box(s * 0.8, 1.588, -1.47, 0.058, 0.018, 1.45, "#cc9256");
    cable([[s * 0.35, 2.0, -0.04 - s * 0.19], [s * 0.36, 1.83, -0.04 - s * 0.25], [0, 1.685, -0.27]]);
  }
  cable([[0, 1.685, -0.27], [-0.41, 1.64, -0.32], [-0.726, 1.61, -0.35], [-0.806, 1.435, -0.33],
    [-0.835, 1.245, -0.305], [-0.69, 1.09, -0.24], [-0.56, 1.01, 0.43], [-0.38, 0.93, 0.55]]);
  const frame = join();

  // Rolled lip, dark throat and return cone. One projects up the street, the other back towards the kerb.
  for (const s of [-1, 1]) {
    const spin = (profile: [number, number][], color: string, sides = n) => {
      const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), sides);
      g.rotateX(Math.PI / 2 - 0.08).rotateY((s > 0 ? 0 : Math.PI) + 0.23).translate(s * 0.35, 0, 0);
      tint(g, color);
    };
    spin([[0, -0.204], [0.09, -0.204], [0.112, -0.178], [0.112, 0.01], [0.091, 0.036]], "#595d5b", pc ? 16 : 10);
    spin([[0.111, -0.078], [0.119, -0.076], [0.119, -0.046], [0.111, -0.044]], bolt, pc ? 16 : 10);
    spin([[0.089, 0.032], [0.127, 0.151], [0.21, 0.314], [0.268, 0.374], [0.268, 0.386]], "#b3b6b3");
    spin([[0.256, 0.367], [0.279, 0.372], [0.279, 0.387], [0.268, 0.395], [0.252, 0.384]], "#737d7f");
    spin([[0.26, 0.388], [0.201, 0.321], [0.11, 0.153]], "#858985");
    spin([[0.11, 0.153], [0.074, 0.05], [0, 0.05]], "#363b3e");
    spin([[0.049, 0.049], [0.064, 0.245], [0.053, 0.272], [0, 0.281]], "#a7aba7", pc ? 14 : 9);
  }
  const bells = join(), map = boards();
  for (const s of [-1, 1]) for (const front of [true, false]) {
    const face = new THREE.PlaneGeometry(1.43, 0.526), uv = face.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, front ? 0.25 + 0.75 * uv.getY(i) : 0.25 * uv.getY(i));
    parts.push(face.rotateY(s * (front ? 1 : -1) * Math.PI / 2).translate(s * (front ? 0.828 : 0.772), 1.319, -1.47));
  }
  const signs = join();
  const metal = looseMaterial({ tier }, { vertexColors: true, roughness: 0.53, metalness: 0.25, transparent: true });
  const enamel = looseMaterial({ tier }, { map, roughness: 0.73, transparent: true });
  const horns = new THREE.Mesh(bells, metal), rails = new THREE.Mesh(frame, metal), paint = new THREE.Mesh(signs, enamel);
  horns.position.set(0, 2.0, -0.04);
  for (const m of [rails, horns, paint]) { m.receiveShadow = true; body.add(m); }
  let t = 0;
  return {
    casts: [rails, horns],
    update(dt: number, calling: boolean, fade: number) {
      t += dt;
      horns.rotation.x = calling ? Math.sin(t * 61) * 0.014 : 0;
      horns.rotation.z = calling ? Math.sin(t * 48) * 0.007 : 0;
      metal.opacity = enamel.opacity = fade;
    },
    dispose() { frame.dispose(); bells.dispose(); signs.dispose(); metal.dispose(); enamel.dispose(); map.dispose(); },
  };
}

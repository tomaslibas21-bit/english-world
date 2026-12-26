// The loose things at the back of the cart. The shell and its lid share the same uneven rim.
// All measurements are for the smaller order, in metres.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { looseMaterial, type Tier } from "../materials";
import { BOARD, CUT, EDGE, X, Z, type Polo } from "./polo";

type Profile = [number, number][];
const lathe = (points: Profile, n = 20) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n);
const skin = (points: Profile) => {
  const g = lathe(points), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.036 * Math.cos(3 * a) + 0.012 * Math.sin(5 * a);
    p.setXYZ(i, x * k, p.getY(i), z * k);
  }
  g.computeVertexNormals(); return g;
};

export class CocoProps {
  readonly root = new THREE.Group();
  private fruit = new THREE.Group(); private lid = new THREE.Group();
  private blade = new THREE.Group(); private straw = new THREE.Group(); private cup: THREE.Mesh;
  private wet = new THREE.Group(); private bits: THREE.Mesh[] = [];
  private shadow: THREE.Mesh; private lidShadow: THREE.Mesh;
  private bin: { dispose(): void }[] = [];

  constructor(tier: Tier) {
    this.root.name = "cocos"; this.root.add(this.fruit, this.lid, this.blade, this.straw); this.fruit.add(this.wet);
    const keep = <T extends { dispose(): void }>(x: T) => { this.bin.push(x); return x; };
    const add = (o: THREE.Group, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const a = new THREE.Mesh(keep(g), m); a.position.set(x, y, z); a.receiveShadow = !m.transparent; o.add(a); return a;
    };
    const mat = (color: string, roughness: number, map: THREE.Texture | null = null, metalness = 0) =>
      keep(looseMaterial({ tier }, { color, map, roughness, metalness }, undefined, map ? "giftm" : "gift"));
    const texture = (paint: (c: CanvasRenderingContext2D) => void) => {
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
      paint(canvas.getContext("2d")!); const t = keep(new THREE.CanvasTexture(canvas)); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    // Fibres, brown flecks on the husk, knife scores in the wood and along the steel.
    let seed = 41;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const grain = (base: string, husk = false) => texture(c => {
      c.fillStyle = base; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1450; i++) {
        const x = random() * 256, y = random() * 256, spot = husk && i < 170;
        c.fillStyle = spot ? "#5b3418" : i % 2 ? "#36231b" : "#ffefa1";
        c.globalAlpha = random() * (spot ? 0.74 : 0.17);
        c.fillRect(x, y, husk ? 0.5 + random() * 2 : 80 * random(), spot ? random() * 6 : husk ? random() * 50 : 1);
      }
    });
    const green = mat("#ffffff", 0.88, grain("#8eb73b", true)), white = mat("#fff8e4", 0.22), fibre = mat("#edd39a", 0.82);
    const water = mat("#a9e3ee", 0.08), wood = mat("#ffffff", 0.73, grain("#b27a4d")), end = mat("#683a25", 0.76);
    add(this.fruit, skin([[0, -0.084], [0.031, -0.084], [0.058, -0.065], [0.077, -0.042], [0.085, -0.008], [0.082, 0.024], [0.070, CUT]]), green);
    add(this.lid, skin([[0.070, 0], [0.059, 0.012], [0.043, 0.021], [0.023, 0.028], [0.012, 0.027]]), green);
    add(this.lid, lathe([[0.015, 0.026], [0.011, 0.032], [0.007, 0.035], [0, 0.031]], 9), fibre);
    add(this.lid, skin([[0, 0], [0.070, 0]]), white);
    add(this.wet, skin([[0.070, CUT], [0.053, CUT + 0.002], [0.042, CUT]]), fibre);
    add(this.wet, skin([[0.042, CUT], [0.032, CUT], [0.029, CUT - 0.003], [0.028, 0.033]]), white);
    add(this.wet, lathe([[0.031, 0.042], [0, 0.042]]), water);
    // A broad, clipped point. The polished bevel runs all the way out to it.
    const steel = mat("#ffffff", 0.44, grain("#a8afb4"), 0.46), edge = mat("#eff4fb", 0.26, null, 0.38);
    const outline = new THREE.Shape();
    outline.moveTo(0.062, -EDGE); outline.lineTo(0.336, -EDGE); outline.quadraticCurveTo(0.392, -EDGE, 0.406, 0.031);
    outline.lineTo(0.392, 0.049); outline.lineTo(0.091, 0.018); outline.lineTo(0.062, 0.014); outline.closePath();
    const iron = new THREE.ExtrudeGeometry(outline, { depth: 0.003, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.0015);
    const uv = iron.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 10 + 0.40);
    add(this.blade, iron, steel);
    add(this.blade, new THREE.BoxGeometry(0.269, 0.006, 0.0036), edge, 0.207, -EDGE + 0.003);
    add(this.blade, lathe([[0, -0.079], [0.019, -0.078], [0.021, -0.070], [0.016, -0.052], [0.016, 0.058], [0.019, 0.068], [0, 0.068]], 10).rotateZ(-Math.PI / 2), end);
    const brass = mat("#dbab56", 0.36, null, 0.5);
    for (const x of [-0.057, 0.052]) add(this.blade, new THREE.CylinderGeometry(0.004, 0.004, 0.034, 7).rotateX(Math.PI / 2), brass, x);
    add(this.blade, new THREE.CylinderGeometry(0.019, 0.019, 0.008, 10).rotateZ(Math.PI / 2), brass, 0.068);
    // A butcher's block on a stand between him and the tray. Its left end stops short of his knuckles.
    add(this.root, new RoundedBoxGeometry(0.717, 0.085, 0.244, 1, 0.009), wood, 0.087, BOARD - 0.0425, 0.331);
    for (const x of [-0.176, 0.36]) add(this.root, new THREE.BoxGeometry(0.068, BOARD - 0.085, 0.135), end, x, (BOARD - 0.085) / 2, 0.335);
    {
      this.cup = add(this.root, lathe([[0.025, 0], [0.026, 0.062], [0.023, 0.064], [0.020, 0.061], [0.018, 0.012]], 12), steel, 0.397, BOARD, 0.339);
      const pink = mat("#eb2861", 0.34);
      add(this.straw, lathe([[0.005, 0], [0.005, 0.176], [0.004, 0.176], [0.004, 0.164]], 8), pink);
      for (const y of [0.145, 0.153]) add(this.straw, lathe([[0.0052, y], [0.0052, y + 0.004]], 8), white);
    }
    const shade = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(c => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, "#1c0901ed"); g.addColorStop(0.40, "#311505ab"); g.addColorStop(1, "#31150500");
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    }) }));
    const disk = () => add(this.root, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shade);
    this.shadow = disk(); this.lidShadow = disk();
    for (let i = 0; i < 9; i++) this.bits.push(add(this.root, new THREE.OctahedronGeometry(1), [green, fibre, water][i % 3]));
  }

  // The town's shader watcher restores the masks together when all the materials are ready.
  get ready() { return this.shadow.layers.mask !== 0; }

  show(straw: boolean) {
    this.straw.visible = this.cup.visible = straw;
    this.root.visible = true;
  }

  update(m: Polo) {
    const k = m.scale;
    this.fruit.position.copy(m.fruit); this.fruit.quaternion.copy(m.spin); this.fruit.scale.setScalar(k); this.wet.visible = m.open;
    this.lid.position.copy(m.lid); this.lid.quaternion.copy(m.roll); this.lid.scale.setScalar(k);
    this.blade.position.copy(m.knife); this.blade.quaternion.copy(m.turn);
    this.straw.position.copy(m.straw); this.straw.quaternion.copy(m.tilt);
    this.shadow.position.set(X, BOARD + 0.0007, Z);
    this.shadow.scale.setScalar(0.21 * k * THREE.MathUtils.smoothstep(BOARD + 0.23 - m.fruit.y, 0, 0.12));
    this.lidShadow.visible = m.open;
    this.lidShadow.position.set(m.lid.x, BOARD + 0.0007, m.lid.z);
    this.lidShadow.scale.setScalar(0.15 * k * THREE.MathUtils.smoothstep(BOARD + 0.14 - m.lid.y, 0, 0.09));
    this.bits.forEach((b, i) => {
      const t = m.since, a = i * 2.4 + m.hit, drop = i % 3 === 2;
      const y = BOARD + k * (0.084 + CUT) + (0.78 + (i % 5) * 0.29) * t - 4.9 * t * t;
      b.visible = t >= 0 && y > BOARD + 0.007 && (m.open || !drop && i < 5);
      if (!b.visible) return;
      b.position.set(X + (0.05 + 0.5 * t) * Math.cos(a), y, Z + (0.03 + 0.17 * t) * Math.sin(a));
      b.rotation.set(a + 11 * t, i, 9 * t); b.scale.set(drop ? 0.005 : 0.009, drop ? 0.008 : 0.004, 0.004);
    });
  }

  dispose() { this.root.removeFromParent(); for (const b of this.bin) b.dispose(); }
}

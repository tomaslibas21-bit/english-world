// A small, strut-braced high wing, nose along +x. The dark blue belly turns up into the tail.
// All of the paint, including the pinstripes, is part of the skin.
import * as THREE from "three";
import { Kit, type RGB, type V3 } from "../kit";
import { materials, type Look } from "../materials";

const ivory: RGB = [0.97, 0.84, 0.59], blue: RGB = [0.018, 0.135, 0.26], sky: RGB = [0.12, 0.43, 0.58];
const ink: RGB = [0.015, 0.019, 0.025], brass: RGB = [0.93, 0.43, 0.058];
export const HITCH: V3 = [-2.32, 0.025, 0];
const AXLE = 1.84;

// Cross sections from tail post to engine, by height of keel, belt and roof and the two half widths.
const stations = [
  [-2.3, 0.06, 0.18, 0.29, 0.055, 0.034], [-2.18, 0.03, 0.17, 0.31, 0.095, 0.06],
  [-1.52, -0.12, 0.09, 0.38, 0.21, 0.12], [-0.74, -0.32, 0.04, 0.52, 0.36, 0.26],
  [-0.46, -0.4, 0.02, 0.67, 0.436, 0.319], [-0.08, -0.47, 0.01, 0.715, 0.49, 0.39],
  [-0.012, -0.47, 0.01, 0.715, 0.49, 0.39], [0.63, -0.46, 0.01, 0.715, 0.49, 0.39],
  [0.69, -0.45, 0.01, 0.705, 0.485, 0.38], [1.01, -0.4, 0.01, 0.31, 0.45, 0.31],
  [1.06, -0.39, 0.01, 0.29, 0.445, 0.3], [1.56, -0.32, 0.01, 0.26, 0.39, 0.27],
  [1.7, -0.26, 0.015, 0.222, 0.34, 0.225], [1.74, -0.19, 0.01, 0.17, 0.29, 0.2],
];
function body(k: Kit, s: number) {
  const section = stations.map(([x, bottom, belt, top, w, roof]): V3[] => {
    const p = (h: number, z: number): V3 => [x, h, z * s];
    const b = (f: number) => belt + (bottom - belt) * f;
    const a = (f: number) => belt + (top - belt) * f;
    return [
      p(bottom, 0), p(b(0.94), w * 0.61), p(b(0.73), w * 0.91), p(b(0.4), w),
      p(b(0.29), w), p(b(0.21), w), p(belt, w), p(a(0.15), w), p(a(0.84), roof),
      p(a(0.94), roof * 0.8), p(top, 0),
    ];
  });
  const panel = (from: number, to: number, low: number, high: number, tint: RGB, mat = "enamel") =>
    k.grid(mat, Array.from({ length: high - low + 1 }, (_, i) => section.slice(from, to + 1).map(row => row[low + i])),
      { tint, flip: s < 0 });
  const end = section.length - 1;
  panel(0, end, 0, 3, blue);
  panel(0, end, 3, 4, ivory);
  panel(0, end, 4, 5, sky);
  panel(0, end, 5, 6, blue);
  panel(0, end, 6, 7, ivory);
  panel(0, 4, 7, 10, ivory);
  panel(4, 8, 8, 10, ivory);
  for (const i of [4, 6, 8]) {
    panel(i, i + 1, 7, i === 8 ? 10 : 8, [0.026, 0.084, 0.124], "chrome");
    panel(i + 1, i + 2, 7, i === 8 ? 10 : 8, ivory);
  }
  panel(10, end, 7, 10, blue);
  for (const i of [0, end]) k.grid("enamel", section[i].map(([x, y, z]) => [[x, y, 0], [x, y, z]]),
    { tint: blue, flip: i === 0 ? s < 0 : s > 0 });
  // Cooling slots, steps, door handles and blisters on the cowling.
  for (let i = 0; i < 3; i++) k.tube("enamel", [[1.14 + i * 0.086, -0.104, (0.44 - i * 0.01) * s],
    [1.11 + i * 0.086, -0.015, (0.442 - i * 0.01) * s]], 0.018, 6, { tint: ink });
  k.tube("chrome", [[0.08, 0.033, 0.495 * s], [0.21, 0.033, 0.495 * s]], 0.014, 6, { tint: ivory });
  k.tube("enamel", [[0.25, -0.38, 0.32 * s], [0.25, -0.5, 0.59 * s], [0.51, -0.5, 0.59 * s]], 0.022, 6, { tint: ink });
}

// Rounded leading edge, nearly flat undersurface, a little dihedral and a rolled tip.
function wing(k: Kit, s: number, tail: boolean) {
  const profile = [[0, 0], [0.28, 0.05], [0.64, 0.085], [0.86, 0.075], [0.975, 0.04],
    [1, 0], [0.978, -0.032], [0.8, -0.046], [0.32, -0.028], [0, 0]];
  const station = (z: number, chord: number, thickness: number): V3[] => profile.map(([x, y]) =>
    [(tail ? -1.92 : 0.28) + (x - 0.5) * chord * (tail ? 0.81 : 1.46),
      (tail ? 0.221 : 0.732) + (tail ? 0.44 : 1.32) * y * thickness + z * (tail ? 0.01 : 0.046),
      z * s * (tail ? 1.46 : 4.32)]);
  const rows = [[0, 1, 1], [0.51, 1, 1], [0.852, 0.83, 0.9], [0.886, 0.813, 0.87],
    [0.915, 0.797, 0.858], [0.97, 0.753, 0.8], [0.99, 0.67, 0.56], [1, 0.53, 0.02], [1, 0, 0]]
    .map(([z, c, t]) => station(z, c, t));
  const paint = (a: number, b: number, tint: RGB) => k.grid("enamel", rows.slice(a, b + 1), { flip: s > 0, tint });
  paint(0, 2, ivory); paint(2, 3, sky); paint(3, 4, ivory); paint(4, 8, blue);
  if (!tail) {
    for (const x of [-0.14, 0.69]) k.tube("enamel", [[0.34, -0.29, s * 0.38], [x, 0.76, s * 2.67]], 0.033, 7, { tint: ivory });
    k.tube("enamel", [[-0.18, 0.744, s * 2.16], [-0.1, 0.765, s * 3.89]], 0.009, 5, { tint: ink });
    k.tube("glow", [[0.49, 0.79, 4.29 * s], [0.62, 0.79, 4.29 * s]], 0.043, 6, { tint: s > 0 ? [0.05, 2, 0.58] : [2, 0.04, 0.025] });
  }
}

function fin(k: Kit) {
  const edge: [number, number][] = [[-2.27, 0.18], [-1.17, 0.25], [-1.61, 0.54], [-1.99, 1.2],
    [-2.09, 1.25], [-2.39, 1.25], [-2.44, 1.18], [-2.36, 0.48]];
  const rim = (z: number): V3[] => [...edge, edge[0]].map(([x, y]) => [x, y, z]);
  k.grid("enamel", [rim(-0.049), rim(0.049)], { tint: blue });
  for (const s of [-1, 1]) {
    const side = (z: number, points: [number, number][], tint: RGB) =>
      k.poly("enamel", [0, 0, z * s], [1, 0, 0], [0, 1, 0], points, [], { tint, flip: s < 0 });
    side(0.049, edge, blue);
    side(0.051, [[-2.428, 1.09], [-1.88, 1.01], [-1.8, 0.88], [-2.42, 0.98]], ivory);
    side(0.051, [[-2.41, 0.92], [-1.768, 0.82], [-1.73, 0.76], [-2.404, 0.865]], sky);
  }
  k.tube("glow", [[-2.26, 1.245, 0], [-2.26, 1.307, 0]], 0.041, 8, { tint: [2, 0.06, 0.018] });
  k.tube("chrome", [[-2.15, 0.1, 0], HITCH], 0.036, 8, { tint: ivory });
}

function wheel(k: Kit, x: number, y: number, z: number, r: number) {
  const rows = [[-0.38, 0], [-0.38, 0.46], [-0.34, 0.81], [-0.21, 0.974], [0, 1],
    [0.21, 0.974], [0.34, 0.81], [0.38, 0.46], [0.38, 0]].map(([a, b]) =>
    Array.from({ length: 15 }, (_, i): V3 => [x + r * b * Math.cos(i * Math.PI / 7), y + r * b * Math.sin(i * Math.PI / 7), z + r * a]));
  k.grid("enamel", rows.slice(1, -1), { tint: ink });
  for (const i of [0, 7]) k.grid("enamel", rows.slice(i, i + 2), { tint: ivory });
}

// The shutter sees a blur, with just a hint of the two yellow tips.
function propeller() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!, gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of [[0, "#24252abb"], [0.29, "#34373b69"], [0.69, "#33373b30"],
    [0.84, "#41434a48"], [0.91, "#fabc5c5a"], [0.97, "#fabc5c2c"], [1, "#fabc5c00"]] as const) gradient.addColorStop(at, color);
  g.fillStyle = gradient; g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  material.forceSinglePass = true;
  const disk = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.86).rotateY(Math.PI / 2), material);
  disk.position.set(AXLE, -0.015, 0); disk.name = "propeller";
  return disk;
}

export function aeroplane(look: Look) {
  const k = new Kit();
  for (const s of [-1, 1]) {
    body(k, s); wing(k, s, false); wing(k, s, true);
    k.tube("enamel", [[0.15, -0.36, 0.29 * s], [-0.02, -0.87, 0.84 * s]], 0.058, 8, { tint: blue });
    wheel(k, -0.02, -0.88, 0.89 * s, 0.209);
  }
  k.tube("chrome", [[1.31, -0.29, 0], [1.43, -0.91, 0]], 0.051, 8, { tint: ivory });
  wheel(k, 1.43, -0.916, 0, 0.17);
  fin(k);
  k.tube("enamel", [[1.72, -0.015, 0], [1.85, -0.015, 0], [1.94, -0.015, 0], [2.043, -0.015, 0]],
    t => [0.138, 0.155, 0.137, 0][Math.round(t * 3)], 16, { tint: brass });
  const group = k.build(materials({ ...look, lightMap: null, open: true }));
  // The town's fixed shadow is cached. A separate silhouette travels with us.
  for (const part of group.children) part.castShadow = false;
  const disc = propeller();
  group.name = "beach-plane"; group.add(disc);
  return { group, disc };
}

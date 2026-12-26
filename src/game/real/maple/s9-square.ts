// The Heron Fountain. A separate kit: the square's light map belongs to the old paving.
import * as THREE from "three";
import { Kit, rng, type V3 } from "../kit";
import { materials, type Look } from "../materials";
import { hex, mul } from "../street";
import { WALK_Y } from "../town/ground";
import { hull, turned } from "../town/lived";
import { townWays } from "../town/solid";
import { CELL, REACH } from "../walkable";

export const HERON = { x: 25.8, y: 1.77, z: -20.4 };
const rim = 1.56, tau = Math.PI * 2;
const iron = hex("#24433e"), patina = hex("#477268"), brass = hex("#c09148");

// The unpacked map serves both Ground.move and the guide's pathfinding. Cut the
// round footprint into its distance field before either starts. Idempotent on reload.
function basinWall() {
  const m = townWays().m, reach = rim + REACH + CELL;
  const j0 = Math.floor((HERON.x - reach - m.x0) / CELL), k0 = Math.floor((HERON.z - reach - m.z0) / CELL);
  for (let k = k0; k <= k0 + Math.ceil(2 * reach / CELL); k++) {
    for (let j = j0; j <= j0 + Math.ceil(2 * reach / CELL); j++) {
      const x = m.x0 + (j + 0.5) * CELL, z = m.z0 + (k + 0.5) * CELL;
      const d = Math.hypot(x - HERON.x, z - HERON.z) - rim;
      const i = k * m.w + j;
      m.wall[i] = Math.min(m.wall[i], Math.max(0, Math.round(100 * d)));
    }
  }
}

function basin(k: Kit, n: number) {
  const rand = rng(1886);
  // A low plinth, twenty individual granite coping stones with eased edges,
  // a darker, wet return inside the lip and a shallow green-stained floor.
  k.lathe("granite", 0, 0, 0, [[1.57, -0.02], [1.57, 0.05], [1.53, 0.09], [1.51, 0.1],
    [1.49, 0.43], [1.31, 0.44], [1.31, 0.1], [0, 0.1]], n, { tint: [0.61, 0.64, 0.59] });
  for (let i = 0; i < 20; i++) {
    const stone = 0.93 + rand() * 0.18;
    const profile = [[1.47, 0.355], [1.535, 0.39], [rim, 0.405], [rim, 0.502], [1.544, 0.52],
      [1.365, 0.52], [1.344, 0.506], [1.34, 0.435]];
    k.grid("granite", profile.map(([r, h]) => Array.from({ length: n / 20 + 1 }, (_, j): V3 => {
      const a = -tau * (i + 0.004 + 0.992 * j * 20 / n) / 20;
      return [r * Math.cos(a), h, r * Math.sin(a)];
    })), { tint: [stone, stone, stone * 0.99], off: [rand(), rand()] });
  }
  k.lathe("gloss", 0, 0, 0, [[1.347, 0.508], [1.305, 0.46], [1.29, 0.13], [1.23, 0.108], [0, 0.108]], n,
    { tint: hex("#59766a") });
  for (let i = 0; i < 44; i++) {
    const r = 0.46 + rand() * 0.74, a = rand() * tau, s = 0.013 + rand() * 0.008;
    k.lathe("lampBrass", r * Math.cos(a), 0.108, r * Math.sin(a), [[s, 0], [s, 0.004], [s * 0.8, 0.005], [0, 0.005]], 8,
      { tint: i % 3 ? brass : hex("#d0d5c7"), fine: true, noCast: true });
  }
  k.lathe("pool", 0, 0, 0, [[1.32, 0.409], [0, 0.409]], n, { noCast: true });
}

// Scalloped lips with cast ribs beneath. Each spill starts flat, then turns
// down and narrows as it accelerates on its way into the bowl below.
function bowl(k: Kit, h: number, radius: number, bottom: number, lobes: number, pc: boolean) {
  const row = (r: number, y: number, flute: number): V3[] => {
    const n = lobes * (pc ? 6 : 4);
    return Array.from({ length: n + 1 }, (_, j) => {
      const a = -tau * j / n, d = radius * (r + flute * Math.cos(a * lobes));
      return [d * Math.cos(a), h + y * radius, d * Math.sin(a)];
    });
  };
  k.grid("steel", [[0.15,-0.43,0],[0.32,-0.365,0.008],[0.56,-0.32,0.019],[0.8,-0.2,0.026],
    [0.94,-0.075,0.032],[0.93,-0.042,0.032],[0.98,-0.038,0.032],[1,-0.018,0.032],
    [1,0,0.032],[0.957,0,0.032],[0.9,-0.07,0.03],[0.62,-0.23,0.02],[0.15,-0.3,0]].map(([r,y,f]) => row(r,y,f)), { tint: iron });
  k.grid("lampBrass", [row(1.002,-0.025,0.032), row(1.003,-0.006,0.032)], { tint: brass });
  k.grid("pool", [row(0.99,-0.004,0.032), row(0,-0.004,0)], { noCast: true });
  for (let i = 0; i < lobes; i++) {
    const a = tau * i / lobes;
    const pt = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
    k.tube("steel", [pt(radius * 0.21, h - radius * 0.41), pt(radius * 0.59, h - radius * 0.32),
      pt(radius * 0.825, h - radius * 0.2), pt(radius * 0.963, h - radius * 0.07)], 0.019, 6, { tint: patina });
    const stream = Array.from({ length: 10 }, (_, j) => {
      const t = j / 9;
      return pt(radius * (0.973 + 0.36 * t), h + 0.009 - (h - bottom + 0.019) * t * t);
    });
    k.tube("spill", stream, (t) => 0.032 - t * 0.017, pc ? 7 : 5, { noCast: true });
    const [x, , z] = stream[9];
    k.lathe("spill", x, bottom, z, [[0.075, 0.002], [0.04, 0.012], [0.016, 0.044]], 9, { noCast: true });
  }
}

function heron(k: Kit) {
  // Raised on a tuft of rushes, one leg bent. The long bill and folded
  // flight feathers read in profile from Main Street.
  const metal = { tint: patina };
  k.lathe("steel", 0, 2, 0, [[0.095, 0], [0.13, 0.07], [0.147, 0.08], [0.135, 0.11], [0, 0.14]], 16, { tint: iron });
  for (const s of [-1, 1]) {
    const x = s * 0.045;
    k.tube("lampBrass", [[x, 2.11, s * 0.042], [x + 0.06, 2.27, s * 0.05], [x - 0.012, 2.48, s * 0.047]], 0.017, 7, { tint: brass });
    for (let i = 0; i < 3; i++) k.tube("steel", [[0, 2.11, 0], [s * 0.061, 2.18, (i - 1) * 0.06],
      [s * (0.08 + i * 0.04), 2.23 + i * 0.034, (i - 1) * 0.085]], (t) => 0.029 * (1 - t), 6, metal);
  }
  hull(k, "steel", [[-0.218,2.52,2.69,0],[-0.168,2.436,2.718,0.105],[-0.033,2.411,2.717,0.14],
    [0.172,2.45,2.67,0.116],[0.347,2.476,2.585,0.07],[0.467,2.422,2.45,0]], { ...metal, e: 2 });
  const neck: V3[] = [[-0.11,2.54,0],[-0.215,2.598,0],[-0.252,2.69,0],[-0.235,2.752,0],
    [-0.12,2.853,0],[-0.068,2.949,0],[-0.077,3.015,0],[-0.14,3.09,0],[-0.22,3.109,0]];
  k.tube("steel", neck, (t) => 0.047 + 0.069 * (1 - t) ** 3, 12, metal);
  hull(k, "steel", [[-0.372,3.09,3.126,0],[-0.302,3.039,3.175,0.06],[-0.215,3.033,3.19,0.072],
    [-0.141,3.07,3.15,0.041],[-0.107,3.121,3.13,0]], { ...metal, e: 2 });
  turned(k, "lampBrass", [-0.326,3.105,0], [-0.67,3.043,0], [[0,0.037],[0.16,0.022],[0.346,0]], 8, { tint: brass });
  for (const s of [-1, 1]) {
    turned(k, "lampBrass", [-0.277,3.128,s * 0.059], [-0.277,3.128,s], [[0,0.016],[0.01,0.014],[0.014,0]], 9, { tint: brass });
    k.tube("steel", [[-0.244,3.157,s * 0.042],[-0.092,3.159,s * 0.055],[0.053,3.084,s * 0.063]], (t) => 0.022 * (1 - t), 6, { tint: iron });
    for (let i = 0; i < 5; i++) {
      const h = 2.496 + i * 0.038, z = s * (0.15 - (i - 2) ** 2 * 0.009);
      k.tube("steel", [[-0.137,h,z * 0.81],[-0.035,h + 0.021,z],[0.141,h,z * 0.91],
        [0.293,h - 0.05,z * 0.74],[0.432,2.43 + i * 0.013,z * 0.36]], (t) => 0.029 * (1 - t ** 3), 7, { tint: mul(iron, 1.1 + i * 0.18) });
    }
  }
}

function water(look: Look, falling: boolean) {
  const m = new THREE.MeshStandardMaterial({ color: falling ? 0xbfe9f3 : 0x509997, transparent: true,
    opacity: falling ? 0.68 : 0.43, depthWrite: false, roughness: 0.15, envMapIntensity: 1.4 });
  m.customProgramCacheKey = () => "heron-water-" + falling;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.clockTime = look.time;
    sh.vertexShader = "varying vec3 vFlow;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlow = position;");
    sh.fragmentShader = "varying vec3 vFlow; uniform float clockTime;\n" + sh.fragmentShader.replace("#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      vec2 p = vFlow.xz;
      float t = clockTime;
      ${falling ? `
        float rush = sin(vFlow.y * 57. + 13. * t + 14. * p.x) + 0.55 * sin(vFlow.y * 93. + 23. * t - p.y * 7.);
        diffuseColor.a = 0.68 + 0.18 * rush;
        normal = normalize(normal + vec3(0.13, 0.10, 0.) * rush);
      ` : `
        float r = length(p);
        float d = abs(r - (vFlow.y < 1. ? 1.067 : 0.56));
        float waves = sin(73. * d - 6. * t) * exp(-4. * d);
        vec2 slope = 0.09 * waves * p / max(0.01, r) + 0.024 * sin(p * 51. + t * vec2(3., -4.));
        normal = normalize(normal + mat3(viewMatrix) * vec3(slope.x, 0., slope.y));
        diffuseColor.a += 0.13 * waves;
      `}
    `);
  };
  return m;
}

export function photoSquare(look: Look) {
  const pc = look.tier === "pc", n = pc ? 80 : 40, k = new Kit();
  basin(k, n);
  k.lathe("steel", 0, 0, 0, [[0.42,0.1],[0.42,0.37],[0.39,0.44],[0.395,0.5],[0.35,0.54],[0.29,0.55],
    [0.25,0.62],[0.18,0.7],[0.146,0.84],[0.17,0.88],[0.2,0.9],[0.2,0.96],[0.14,1.08],
    [0.13,1.3],[0.16,1.34],[0.158,1.4],[0.098,1.48],[0.09,1.65],[0.13,1.76],[0.12,2.05]], n / 2, { tint: iron });
  for (const [y, r] of [[0.48,0.404],[0.894,0.2],[1.365,0.165],[1.758,0.135]])
    k.lathe("lampBrass", 0, y, 0, [[r-0.014,0],[r,0.01],[r,0.026],[r-0.014,0.032]], 28, { tint: brass });
  bowl(k, 1.27, 0.8, 0.409, 16, pc);
  bowl(k, 2.04, 0.42, 1.27, 10, pc);
  k.at(0, 0, 0, 0.25, () => heron(k));
  const mat = materials({ ...look, lightMap: null, open: true });
  const group = k.build((name) => name === "pool" || name === "spill" ? water(look, name === "spill") : mat(name), 2048, 0, !pc, !pc);
  group.name = "real-heron-fountain";
  group.position.set(HERON.x, WALK_Y, HERON.z);
  group.updateMatrixWorld(true);
  basinWall();
  return group;
}

import * as THREE from "three";
import { SURF_SPOT } from "../../world/surf";
import { rng } from "../kit";
import { looseMaterial, type Tier } from "../materials";
import { Shapes } from "../sea/boats";
import { hex, mul } from "../street";
import { FARO } from "../town/rocks";
import { seaY } from "../town/swell";

export const liveries = [
  ["#e45b4f", "#ffffff"], ["#f2c14e", "#2f6db5"], ["#6fbf73", "#f2c14e"],
  ["#ffffff", "#e45b4f"], ["#f08a3c", "#2b3338"],
];

// world/maple.ts addHarborGear: the same generator as rand. Draw the lean even
// for a skipped float, and keep the original index for the owner's paint.
function places() {
  const br = rng(511), spots = [];
  for (let i = 0; i < 44; i++) {
    const x = -100 + br() * 270, z = -79 - br() * 34, lean = (br() - .5) * .5;
    if (Math.hypot(x - FARO[0], z - FARO[1]) < 19 || (x > -48 && x < -12 && z > -92) || (Math.abs(x + 6.5) < 4 && z > -80)) continue;
    if (x > SURF_SPOT.x - 6 && x < SURF_SPOT.x + 8 && z < SURF_SPOT.z && z > SURF_SPOT.z - 31) continue;
    spots.push({ x, z, lean, i });
  }
  return spots;
}

// A turned cedar float, its paint darkened below the waterline. The shoulder
// and the stripe share their edge so the stripe holds even at a distance.
function spindle(body: string, band: string) {
  const s = new Shapes(false), a = hex(body), b = hex(band);
  s.lathe([0, 0, 0], [[0, -.26], [.065, -.235], [.125, -.055], [.125, .068]], mul(a, .46), .21, 8);
  s.lathe([0, 0, 0], [[.125, .068], [.125, .157]], b, .48, 8);
  s.lathe([0, 0, 0], [[.125, .157], [.118, .225], [.055, .301], [.021, .303]], a, .51, 8);
  s.lathe([0, 0, 0], [[.021, .303], [.018, .64], [0, .646]], hex("#e4d4b8"), .7, 5);
  return s.merged(0);
}

export function lobsterBuoys(tier: Tier) {
  const group = new THREE.Group(), spots = places();
  group.name = "lobster-buoys";
  const paint = looseMaterial({ tier }, { vertexColors: true, roughness: .5 }, sh => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aR; varying float vRough;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRough = aR.x;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vRough;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vRough;");
  }, "lobster-buoy");
  const sets = liveries.map(([a, b], owner) => {
    const at = spots.filter(p => p.i % liveries.length === owner);
    const floats = new THREE.InstancedMesh(spindle(a, b), paint, at.length);
    floats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(floats);
    return { at, floats };
  });
  const matrix = new THREE.Matrix4(), angles = new THREE.Euler();
  function update(t: number, surface?: (x: number, z: number) => number) {
    for (const { at, floats } of sets) {
      for (let k = 0; k < at.length; k++) {
        const { x, z, i, lean } = at[k], phase = i * 2.4;
        const y = surface ? surface(x, z) : seaY(x, z, t);
        angles.set(.11 * Math.sin(t * 1.36 + phase), .32 * Math.sin(t * .58 + phase),
          lean + .09 * Math.cos(t * 2.1 + x), "YXZ");
        floats.setMatrixAt(k, matrix.makeRotationFromEuler(angles).setPosition(x, y, z));
      }
      floats.instanceMatrix.needsUpdate = true;
    }
  }
  return { group, update };
}

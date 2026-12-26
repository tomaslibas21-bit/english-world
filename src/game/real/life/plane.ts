// BannerPlane flies the route and AdBoard paints the headline. Only the things seen and heard on that pass belong here.
import * as THREE from "three";
import { Kit } from "../kit";
import { looseMaterial, materials, type Look } from "../materials";
import { Drone } from "../sound/plane";
import type { Stage } from "../stage";
import { aeroplane, HITCH } from "./plane-shape";

export interface Tow {
  audible: boolean;
  position: THREE.Vector3;
  banner: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  size: readonly [number, number];
}

const across = 40, down = 8;
const { sin, cos } = Math, { smoothstep } = THREE.MathUtils;

function sail(look: Look, { banner, size: [w, h] }: Tow) {
  // Read the actual tile, half texel inset and all. The reverse side carries the same print, right way round.
  const source = banner.geometry.getAttribute("uv");
  let left = 1, right = 0, bottom = 1, top = 0;
  for (let i = 0; i < source.count; i++) {
    left = Math.min(left, source.getX(i)); right = Math.max(right, source.getX(i));
    bottom = Math.min(bottom, source.getY(i)); top = Math.max(top, source.getY(i));
  }
  const geo = new THREE.PlaneGeometry(w, h, across, down), uv = geo.getAttribute("uv");
  const color: number[] = [];
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, left + u * (right - left), bottom + v * (top - bottom));
    // The hem is folded back and sewn down.
    const edge = u === 0 || u === 1 || v === 0 || v === 1;
    color.push(...(edge ? [0.52, 0.46, 0.34] : [1, 1, 1]));
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  (geo.getAttribute("position") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  (geo.getAttribute("normal") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(w, h) / 2 + 0.55);
  const mat = looseMaterial(look, { map: banner.material.map, vertexColors: true, roughness: 1, envMapIntensity: 0.5,
    side: THREE.DoubleSide, transparent: true }, sh => {
    sh.uniforms.uFlipAt = { value: left + right };
    sh.fragmentShader = "uniform float uFlipAt;\n" + sh.fragmentShader
      .replace("#include <map_fragment>", `
        vec2 face = gl_FrontFacing ? vMapUv : vec2(uFlipAt - vMapUv.x, vMapUv.y);
        diffuseColor *= texture2D(map, face);`)
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
        // Daylight through the fabric, most noticeable looking back from a boat.
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.33, .32, .3);`);
  }, "beach-print");
  return new THREE.Mesh(geo, mat);
}

function spar(look: Look, h: number) {
  const k = new Kit();
  k.lathe("enamel", 0, 0, 0, [[0.048, -h / 2 - 0.21], [0.048, h / 2 + 0.075], [0, h / 2 + 0.081]], 10,
    { tint: [0.28, 0.18, 0.079] });
  for (const y of [-h / 2 - 0.32, -h / 2 - 0.16]) {
    k.lathe("enamel", 0, y, 0, [[0, 0], [0.086, 0.02], [0.086, 0.13], [0.056, 0.16], [0, 0.16]], 10,
      { tint: [0.043, 0.064, 0.084] });
  }
  for (const y of [-h / 2, 0, h / 2]) k.lathe("enamel", 0, y, 0, [[0.061, -0.042], [0.061, 0.042]], 8,
    { tint: [0.96, 0.52, 0.099] });
  const g = k.build(materials({ ...look, lightMap: null, open: true }));
  for (const part of g.children) part.castShadow = false;
  return g;
}

// Towline and three strands of the bridle. One screen pixel even when the real diameter is smaller.
function rope() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(24), 3).setUsage(THREE.DynamicDrawUsage));
  const line = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#635648", transparent: true }));
  line.frustumCulled = false;
  return line;
}

export class BeachPlane {
  private drone = new Drone();
  private root = new THREE.Group();
  private plane: ReturnType<typeof aeroplane>;
  private cloth: ReturnType<typeof sail>;
  private pole: THREE.Group;
  private line = rope();
  private tail = new THREE.Vector3();
  private knot = new THREE.Vector3();
  private end = new THREE.Vector3();
  private first = 0;
  private pitch = 0;
  private was = new THREE.Vector3();

  constructor(private stage: Stage, tow: Tow) {
    this.plane = aeroplane(stage.look);
    this.cloth = sail(stage.look, tow);
    this.pole = spar(stage.look, tow.size[1]);
    this.cloth.add(this.pole);
    this.root.name = "beach-tow";
    this.root.add(this.plane.group, this.cloth, this.line);
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh) o.material.transparent = true;
    });
    this.was.copy(tow.position);
    stage.group.add(this.root);
  }

  update({ audible, position, banner, size: [w, h] }: Tow, dt: number, cam: THREE.PerspectiveCamera) {
    const t = this.stage.time.value, body = this.plane.group, cloth = this.cloth;
    const dx = position.x - this.was.x;
    if (dx > 0) this.pitch += (Math.atan2(position.y - this.was.y, dx) - this.pitch) * (1 - Math.exp(-dt * 3.2));
    this.was.copy(position);
    body.position.copy(position);
    body.rotation.set(0.055 * sin(t * 1.16) + 0.024 * sin(t * 2.4), 0.018 * sin(t * 1.33), 0.033 + this.pitch * 0.74);
    cloth.position.copy(banner.position); cloth.quaternion.copy(banner.quaternion);
    cloth.material.map = banner.material.map;
    this.pole.position.x = w / 2;

    // Distance aft of the spar sets both travel time and slack. The bottom has more freedom than the top tape.
    const p = cloth.geometry.getAttribute("position");
    for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
      const v = j / down, u = 1 - i / across;
      const a = 2.75 * t - u * 8.6 - v * 0.86, b = 4.65 * t - u * 15.1 + v * 1.2;
      const z = u * ((0.19 + 0.11 * v) * sin(a) + 0.06 * sin(b) + 0.31 * v * v * sin(1.7 * t - u * 4.4));
      const y = u * (0.082 * cos(a) + v * v * (0.034 * sin(b) + 0.05 * sin(a * 2)));
      p.setXYZ(j * (across + 1) + i, w * (0.5 - u), h * (0.5 - v) + y, z);
    }
    p.needsUpdate = true; cloth.geometry.computeVertexNormals();
    this.tail.set(...HITCH).applyQuaternion(body.quaternion).add(position);
    const tie = (y: number) => this.end.set(w / 2, y, 0).applyQuaternion(cloth.quaternion).add(cloth.position);
    this.knot.lerpVectors(this.tail, tie(0), 0.42); this.knot.y -= 0.036;
    const thread = this.line.geometry.getAttribute("position");
    this.tail.toArray(thread.array, 0); this.knot.toArray(thread.array, 3);
    for (let i = 0; i < 3; i++) {
      this.knot.toArray(thread.array, 6 + 6 * i);
      tie((i - 1) * h / 2).toArray(thread.array, 9 + 6 * i);
    }
    thread.needsUpdate = true;

    // At the two ends of the game's run it melts into the haze. Also ease in a late first picture.
    this.first += dt;
    const alpha = smoothstep(this.first, 0, 0.38) * smoothstep(position.x, -155, -141) * (1 - smoothstep(position.x, 150, 165));
    this.root.traverse(o => { if (o instanceof THREE.Mesh) o.material.opacity = alpha; });
    this.drone.pass(position, cam, audible ? alpha : 0);
    this.line.material.opacity = alpha * Math.max(0.4, Math.min(1, 31 / cam.position.distanceTo(position)));
  }

  dispose() {
    this.drone.stop();
    this.root.removeFromParent();
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) { o.geometry.dispose(); o.material.dispose(); }
    });
    this.plane.disc.material.map?.dispose();
    // The atlas belongs to TownAds, including between passes.
  }
}

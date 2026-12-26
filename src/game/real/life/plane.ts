// BannerPlane flies the route and AdBoard paints the headline. Only the things seen and heard on that pass belong here.
import * as THREE from "three";
import { TOWN_SUN as SUN } from "../light";
import type { Hero } from "../hero";
import { castWalker } from "../play";
import { LEVEL, SAND, SWELL } from "../town/swell";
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
  readonly shadow: ReturnType<typeof shade>;
  private drone = new Drone();
  private root = new THREE.Group();
  private plane: ReturnType<typeof aeroplane>;
  private cloth: ReturnType<typeof sail>;
  private pole: THREE.Group;
  private line = rope();
  private tail = new THREE.Vector3();
  private knot = new THREE.Vector3();
  private end = new THREE.Vector3();
  private fading: THREE.Material[] = [];
  private view = new THREE.Frustum();
  private clip = new THREE.Matrix4();
  private bounds = new THREE.Sphere();
  private first = 0;
  private pitch = 0;
  private was = new THREE.Vector3();

  constructor(private stage: Stage, tow: Tow) {
    this.shadow = shade(stage, tow);
    this.plane = aeroplane(stage.look);
    this.cloth = sail(stage.look, tow);
    this.pole = spar(stage.look, tow.size[1]);
    this.cloth.add(this.pole);
    this.root.name = "beach-tow";
    this.root.add(this.plane.group, this.cloth, this.line);
    this.root.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      // The kit stores a visibility category (up to 2) in the fourth component.
      // In the film's floating point buffer alpha > 1 would subtract the sky.
      const color = o.geometry.getAttribute("color");
      if (color?.itemSize === 4) for (let i = 0; i < color.count; i++) color.setW(i, 1);
      o.material.transparent = true;
      this.fading.push(o.material);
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

    // At the two ends of the game's run it melts into the haze. Also ease in a late first picture.
    if (cloth.layers.mask) this.first += dt; // the town hides new shapes until their shaders are ready
    const alpha = smoothstep(this.first, 0, 0.38) * smoothstep(position.x, -155, -141) * (1 - smoothstep(position.x, 150, 165));
    this.shadow.move(position, alpha);
    this.drone.pass(position, cam, audible ? alpha : 0);
    // The listener and the shadow can still be near when the whole tow is behind the camera.
    this.bounds.center.lerpVectors(position, cloth.position, 0.5);
    this.bounds.radius = position.distanceTo(this.bounds.center) + cloth.geometry.boundingSphere!.radius;
    this.view.setFromProjectionMatrix(this.clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.root.visible = this.view.intersectsSphere(this.bounds);
    if (!this.root.visible) return;
    for (const mat of this.fading) mat.opacity = alpha;
    this.line.material.opacity = alpha * Math.max(0.4, Math.min(1, 31 / cam.position.distanceTo(position)));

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
  }

  dispose() {
    this.shadow.dispose();
    this.drone.stop();
    this.root.removeFromParent();
    this.root.traverse(o => {
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) { o.geometry.dispose(); o.material.dispose(); }
    });
    this.plane.disc.material.map?.dispose();
    // The atlas belongs to TownAds, including between passes.
  }
}

// The flight lane is far offshore. Move its moving-shadow pass inshore so the wingtip
// crosses the wet sand. Keep the town's sun slope, including when climbing over The Pier.
const beachOffset = 38;
function silhouette(tow: Tow) {
  const { position, banner, size: [w, h] } = tow;
  const dx = banner.position.x - position.x, dy = banner.position.y - position.y;
  const shape = (points: [number, number][], height = 0) => new THREE.Shape(points.map(([x, z]) =>
    new THREE.Vector2(x - height * SUN.x / SUN.y, z - height * SUN.z / SUN.y)));
  return [
    shape([[-2.35, -0.07], [0, -0.49], [1.64, -0.38], [2, 0], [1.64, 0.38], [0, 0.49], [-2.35, 0.07]]),
    shape([[-0.45, -2.2], [-0.23, -4.25], [0.71, -4.32], [1, -2.2], [1, 2.2], [0.71, 4.32], [-0.23, 4.25], [-0.45, 2.2]], 0.8),
    shape([[-2.31, 0], [-2.18, -1.45], [-1.64, -1.45], [-1.5, 0], [-1.64, 1.45], [-2.18, 1.45]], 0.22),
    new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
      const y = dy + j * h / 2;
      return new THREE.Vector2(dx + i * w / 2 - y * SUN.x / SUN.y, -y * SUN.z / SUN.y);
    })),
  ];
}

function shade(stage: Stage, tow: Tow) {
  const outline = silhouette(tow);
  const geometry = new THREE.ShapeGeometry(outline).rotateX(Math.PI / 2);
  const land = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ colorWrite: false }));
  stage.moving.add(land);

  // The learner's own shadow camera sees only a few metres. Flatten the same outline into
  // its near plane, sliding each point along a sun ray so it lands on exactly the same spot.
  const close = land.clone(), point = new THREE.Vector3(), origin = new THREE.Vector3();
  const screen = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0).addScaledVector(SUN, -SUN.x), SUN,
    new THREE.Vector3(0, 0, 1).addScaledVector(SUN, -SUN.z));
  close.matrixAutoUpdate = false;
  close.frustumCulled = false;

  // The bay has its own transparent shader. Lay the same outline over the moving surface,
  // letting the shadow on the bottom take over in ankle-deep water.
  const c = document.createElement("canvas"); c.width = 480; c.height = 288;
  const g = c.getContext("2d")!;
  g.scale(24, 24); g.translate(16, 6);
  for (const shape of outline) {
    g.beginPath();
    for (const p of shape.getPoints()) g.lineTo(p.x, p.y);
    g.fill();
  }
  const map = new THREE.CanvasTexture(c);
  const material = new THREE.ShaderMaterial({
    uniforms: { mask: { value: map }, time: stage.time, opacity: { value: 1 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float time;
      varying vec2 vUv;
      varying float wet;
      ${SAND}
      ${SWELL}
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.)).xyz;
        p.y = ${LEVEL} + swell(p.xz, time);
        wet = smoothstep(.015, .42, p.y - sandAt(p.z));
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(p + vec3(0., .026, 0.), 1.);
      }`,
    fragmentShader: `
      uniform sampler2D mask;
      uniform float opacity;
      varying vec2 vUv;
      varying float wet;
      void main() {
        gl_FragColor = vec4(0., 0., 0., texture2D(mask, vUv).a * opacity * wet);
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(20, 12, 50, 36).rotateX(-Math.PI / 2).translate(-6, 0, 0), material);
  sea.renderOrder = 3;
  stage.group.add(sea);
  return {
    move(at: THREE.Vector3, alpha: number) {
      origin.copy(at).addScaledVector(SUN, -at.y / SUN.y);
      origin.z += beachOffset;
      land.position.copy(origin).addScaledVector(SUN, 6);
      land.scale.setScalar(alpha);
      sea.position.copy(origin);
      material.uniforms.opacity.value = alpha * (stage.tier === "pc" ? 0.42 : 0.23);
    },
    walker(r: THREE.WebGLRenderer, hero: Hero) {
      const root = hero.root;
      root.getWorldPosition(point).sub(origin);
      if (point.x < -18 || point.x > 5 || Math.abs(point.z) > 8) return castWalker(r, hero);
      const along = point.dot(SUN) + SUN.y + 1.65;
      screen.setPosition(point.copy(origin).addScaledVector(SUN, along));
      close.matrix.copy(root.matrixWorld).invert().multiply(screen).scale(land.scale);
      root.add(close);
      try { castWalker(r, hero); } finally { close.removeFromParent(); }
    },
    dispose() {
      land.removeFromParent(); land.material.dispose(); geometry.dispose();
      sea.removeFromParent(); sea.geometry.dispose(); material.dispose(); map.dispose();
    },
  };
}

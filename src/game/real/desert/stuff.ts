// What people have put up along the road is built with the town's kit (../kit.ts: shapes in code, texture coordinates in
// metres); here are its materials for the desert: sunburnt, dusty at the foot, rusting where the paint has gone.
import * as THREE from "three";
import { Kit } from "../kit";
import { looseMaterial, type Tier } from "../materials";
import type { SurfaceTextures } from "../surfaces";
import { airy } from "./sky";

export const FADE = "fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))";
interface Make { surf: string; rough?: number; metal?: number; bump?: number; two?: boolean; /** how much of it has rusted */ rust?: number; /** how much dust lies on it */ dust?: number; glow?: boolean; soft?: boolean }
const DEFS: Record<string, Make> = {
  steel: { surf: "paint", rough: 0.62, metal: 0.55, rust: 0.18, dust: 0.5 }, iron: { surf: "paint", rough: 0.8, rust: 0.55, dust: 0.6 }, sheet: { surf: "paint", rough: 0.9, rust: 0.35, dust: 0.5, two: true }, rusty: { surf: "clay", rough: 1, dust: 0.3, two: true },
  wood: { surf: "wood", dust: 0.6, bump: 1.6 }, log: { surf: "barkRidged", dust: 0.4 }, concrete: { surf: "concrete", dust: 0.8 }, stucco: { surf: "stucco", dust: 1 }, plain: { surf: "plain", dust: 0.4 }, cloth: { surf: "plain", rough: 1.6, dust: 0.3, two: true }, deck: { surf: "wood", dust: 0.12, bump: 1.6, rough: 1.3 }, paint: { surf: "plain", dust: 0.1, rough: 1.5 }, rubber: { surf: "plain", rough: 1.6, dust: 0.9 }, glow: { surf: "plain", glow: true }, tejas: { surf: "clay", dust: 0.4 },
};
/** Lights that come on towards evening (0 to 1), how strongly what glows does, and how near things over the road go out. */
export const LAMPS = { value: 0 }, NEAR = { value: 0 };
export type Mats = (name: string) => THREE.Material;
/** `near`: goes out where the camera flies through it; `gone`: 1 there, 0 away (a gate's boards, all of a set together) */
export function stuff(tier: Tier, S: Record<string, SurfaceTextures>, near = false, gone?: { value: number }): Mats & { dispose(): void } {
  const made = new Map<string, THREE.Material>(), get = (name: string) => {
    const hit = made.get(name); if (hit) return hit; const d = DEFS[name] ?? DEFS.plain, t = S[d.surf] ?? S.plain; t.map.repeat.setScalar(1 / t.s); t.normal.repeat.setScalar(1 / t.s);
    const m = airy(looseMaterial({ tier }, { vertexColors: true, map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(d.bump ?? 1, d.bump ?? 1), roughness: d.rough ?? 1, metalness: d.metal ?? 0, side: d.two ? THREE.DoubleSide : THREE.FrontSide, shadowSide: THREE.DoubleSide, envMapIntensity: 1 }, (sh) => {
      Object.assign(sh.uniforms, { uGrain: { value: S.dGrain.map }, uLamps: LAMPS, uNear: NEAR, uGone: gone ?? { value: 1 } }); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vL; uniform sampler2D uGrain; uniform float uLamps, uNear, uGone; float gR, gRu;")
        .replace("#include <map_fragment>", `${near ? `if (uNear > 0. && ${FADE} > smoothstep(1.4, 1.4 + uNear, vViewPosition.z)) discard;` : ""}${gone ? `if (${FADE} >= uGone) discard;` : ""}
          vec4 tx = texture2D(map, vMapUv); vec3 alb = tx.rgb * tx.rgb * vColor.rgb; float gH = texture2D(normalMap, vNormalMapUv).a; gR = tx.a; gRu = 0.; vec4 w1 = texture2D(uGrain, vec2(vL.x + vL.z, vL.y) / 2.7), w2 = texture2D(uGrain, vec2(vL.x - vL.z, vL.y * .35) / .9);
          alb *= .86 + w1.r * .26; ${d.rust ? `{ float ru = smoothstep(${(0.92 - d.rust * 0.36).toFixed(3)}, ${(1.02 - d.rust * 0.36).toFixed(3)}, w1.g * .55 + w2.r * .3 + (1. - gH) * .1 + smoothstep(-.7,0.,-vL.y) * .12); vec3 rc = mix(vec3(.17, .062, .028), vec3(.38, .17, .07), w2.g) * (.7 + w2.a * .6); alb = mix(alb, rc, ru); gRu = ru; }` : ""}
          ${d.dust ? `{ float du = (smoothstep(-1.3,0.,-vL.y) * .75 + .16) * ${d.dust.toFixed(2)} * (.45 + .8 * w1.r); alb = mix(alb, vec3(.42, .27, .175), clamp(du, 0., .85)); gR = mix(gR, .95, du * .7); }` : ""}
          diffuseColor.rgb = ${d.glow ? "vColor.rgb" : "alb"};`).replace("#include <color_fragment>", "")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(mix(roughness * gR, .92, gRu), .05, 1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * (1. - gRu);")
        .replace("#include <emissivemap_fragment>", d.glow ? "totalEmissiveRadiance += vColor.rgb * uLamps * 7.; diffuseColor.rgb *= .5;" : "");
    }, `desert-${name}${near ? "-n" : ""}${gone ? "-g" : ""}`)); m.name = "desert-" + name; made.set(name, m); return m; };
  return Object.assign(get, { dispose() { for (const m of made.values()) m.dispose(); } });
}
/** One group of meshes from a kit; everything throws and takes shade. */
export function put(k: Kit, mats: Mats, name: string): THREE.Group { const g = k.build(mats, 1024); g.name = name; for (const o of g.children as THREE.Mesh[]) { o.geometry.deleteAttribute("uv1"); o.geometry.computeBoundingSphere(); o.name = name; } return g; }
export const drop = (g: THREE.Object3D) => { g.removeFromParent(); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); };

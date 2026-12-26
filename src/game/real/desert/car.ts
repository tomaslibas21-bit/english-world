// The learner's car on the desert road, and the ghost of the best run: the real cars (../cars/garage.ts), each fetched when it
// is first asked for; until it is there, or where there is none, the town's lighter ones stand in behind the same handle.
// Whoever sits in it: riders.ts puts them on `cockpit.driver` and `cockpit.passenger`, as children of `body`; from the
// game's camera one sees them from behind, through the rear window or over an open car's seats.
import * as THREE from "three";
import type { RoadView } from "../../road/view";
import { CONVERTIBLE, wornBy, type RealCar } from "../cars/types";
import { loadGarage, type FullGarage } from "../cars/garage";
import { Cars as TownCars } from "../taxi";
import type { Tier } from "../materials";
import { AIR_GLSL, AIR_U, airy } from "./sky";

export interface Cars { make(model: string, paint: THREE.ColorRepresentation): RealCar; /** the real one has come in the meantime */ better(c: RealCar): boolean; dispose(): void }
/** (its stripes are the car's own) */
export const TAXI_WHITE = "#e2dfd6";
/** `first`: the model that is waited for */
export async function carFor(tier: Tier, first?: string): Promise<Cars> {
  const at = `${import.meta.env.BASE_URL}real/`, have = new Map<string, FullGarage>(), asked = new Map<string, Promise<void>>(); let gone = false;
  const want = (m: string) => { let p = asked.get(m); if (!p) { p = loadGarage(tier, at, { models: [m] }).then((g) => { if (gone) g.dispose(); else have.set(m, g); }, () => {}); asked.set(m, p); } return p; };
  if (first) await Promise.race([want(first), new Promise((ok) => setTimeout(ok, 12000))]);
  return { better: (c) => c.root.name === "desert-car" && have.has(c.model), dispose() { gone = true; for (const g of have.values()) g.dispose(); have.clear(); },
    make(model, paint) { const g = have.get(model); if (!g) { void want(model); return standIn(tier, model, paint); } const c = g.make(model, model === "taxi" ? TAXI_WHITE : paint, "#e4d6b8"), seen = new Set<THREE.Material>(); c.wear?.(0.45, 0.45); c.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.isMeshStandardMaterial && !seen.has(m)) { seen.add(m); airy(m); cooler(m); } }); return c; } };
}

/** The red land all round throws so much of its colour on a car that a white one looked orange from behind: here it keeps more of its own. */
function cooler(m: THREE.MeshStandardMaterial) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + ":cooler";
  m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", `
    #if defined( RE_IndirectDiffuse )
    iblIrradiance = mix(vec3(dot(iblIrradiance, vec3(.3, .5, .2))), iblIrradiance, .35);
    #endif
    #if defined( RE_IndirectSpecular )
    radiance = mix(vec3(dot(radiance, vec3(.3, .5, .2))), radiance, .5);
    #endif
    #include <lights_fragment_end>`); };
}

/** Which car the game drives: its models by their file, the convertible is a shape of its own. */
export const modelOf = (view: RoadView): string => wornBy(view.car)?.model ?? ((view.car as THREE.Mesh).isMesh ? "convertible" : view.model.file.replace(/\.glb$/, "").replace(/^truck$/, "pickup"));
/** What colour it has: the one most of its body wears. */
export function paintOf(view: RoadView): THREE.Color {
  const worn = wornBy(view.car); if (worn) return new THREE.Color(worn.paint);
  const n = new Map<string, number>(), c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }; let best = "", most = 0;
  view.car.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined, a = g?.getAttribute("color"); if (!a || o.name.startsWith("wheel")) return; for (let i = 0; i < a.count; i += 3) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHSL(hsl); const k = c.getHexString(), w = (n.get(k) ?? 0) + 0.25 + hsl.s; n.set(k, w); if (w > most) { most = w; best = k; } } });
  return new THREE.Color(best ? "#" + best : "#a4402c");
}

/** The town's car (front = +x, all in one piece) as a RealCar (front = +z). */
function standIn(tier: Tier, model: string, paint: THREE.ColorRepresentation): RealCar {
  const kind = ["taxi", "hatchback", "suv", "pickup", "van"].includes(model) ? model : "sedan", c = new THREE.Color(paint), one = { model: kind, x: 0, z: 0, rot: 0, y: 0, color: [1, 1, 1] as [number, number, number] }, cars = new TownCars(tier, [one]), root = new THREE.Group(), body = new THREE.Group(), seen = new Set<THREE.Material>(); let tris = 0;
  const wear = (q: THREE.ColorRepresentation) => { c.set(q); one.color = kind === "taxi" ? [1, 1, 1] : [c.r, c.g, c.b]; cars.update(null, new THREE.Vector3()); }; wear(paint); cars.shade(0, 0, true); cars.group.rotation.y = -Math.PI / 2; body.add(cars.group); root.add(body); root.name = "desert-car";
  cars.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.material as THREE.Material; if (m.visible && !m.name.includes("shade") && !m.name.includes("far")) tris += (m.geometry.index?.count ?? 0) / 3; if (!seen.has(a)) { seen.add(a); if ((a as THREE.MeshStandardMaterial).isMeshStandardMaterial) airy(a); } });
  return { model, root, body, wheel: new THREE.Object3D(), cockpit: CONVERTIBLE, size: [2.14, 0.85, 1.43], roofed: true, tris, go() {}, paint: wear, dispose() { root.removeFromParent(); cars.group.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isMesh) return; m.geometry.dispose(); const a = m.material as THREE.MeshStandardMaterial; a.map?.dispose(); a.dispose(); if (m.isInstancedMesh) m.dispose(); }); } };
}

/** The best run's car: a shape of light, one sees the road through it. */
export function ghostly(car: RealCar): { car: RealCar; dispose(): void } {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { ...AIR_U }, vertexShader: "varying vec3 vN, vV; void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;\n#ifdef USE_INSTANCING\np = instanceMatrix * p; n = mat3(instanceMatrix) * n;\n#endif\nvec4 e = modelViewMatrix * p; vN = normalize(normalMatrix * n); vV = -e.xyz; gl_Position = projectionMatrix * e; }", fragmentShader: `varying vec3 vN, vV; ${AIR_GLSL} void main(){ float f=pow(max(1.-abs(dot(normalize(vN),normalize(vV))),0.),1.6); vec3 s = skyAt(vec3(0., .5, 1.)); gl_FragColor = vec4((s * 1.6 + vec3(.25, .4, .45)) * (.55 + f), .30 + .5 * f);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  car.root.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; if (q.name.includes("under") || (q.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) { q.visible = false; q.castShadow = false; return; } (q.material as THREE.Material).dispose(); q.material = m; q.castShadow = q.receiveShadow = false; q.renderOrder = 4; }); return { car, dispose() { m.dispose(); car.dispose(); } };
}

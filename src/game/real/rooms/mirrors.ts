// Mirrors that mirror: the room and everybody in it, from where the camera stands (computers; phones keep the picture of the room that all shiny things
// have, materials.ts `mirror`). A room says `mirrors(R)` once and hangs its glass with `glassIn`; mirrors that lie in one plane share one picture.
// Each picture is the room drawn once more, so: only while the mirror is in view and the camera before it, only as much of the room as is seen in it (whoever
// is not in the mirror isn't drawn), at half the picture's size, and where several planes are seen at once only one of them is new in a frame (the others keep
// theirs, with the place it was taken from).
import * as THREE from "three";
import type { Kit, PieceOpts, V3 } from "../kit";
import { afterwards } from "../glance";
import { SEE } from "../see";
import { halfSamples, slim } from "../thrift";
import type { RoomSet } from "./set";

const PART = "glass-", SIZE = [0.5, 0.62];
/** A mirror's glass on the wall or stand it is given in: a flat outline (metres, from `p` along `u` and `v`). `plane`: the same name for all that lie in one plane. */
export function glassIn(k: Kit, plane: string, p: V3, u: V3, v: V3, outline: [number, number][], o: PieceOpts = {}) { k.poly("mirror", p, u, v, outline, [], { lm: 2, noCast: true, ...o, part: PART + plane }); }

const field = new THREE.Frustum(), look3 = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1.15), FINE = 3.4;
/** People in a mirror's picture (folk.ts, cast.ts, the learner): whoever isn't in it is left out; whoever is, is shown, even if the camera itself has them behind it; from `FINE` metres on in
 *  their simpler shape. Gives back what puts everything as it was. */
function peopleIn(scene: THREE.Object3D, eye: THREE.PerspectiveCamera): () => void {
  const cut: THREE.BufferGeometry[] = [], back: [THREE.Object3D, boolean][] = [], set = (o: THREE.Object3D, v: boolean) => { if (o.visible !== v) { back.push([o, o.visible]); o.visible = v; } }; field.setFromProjectionMatrix(look3.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
  const each = (o: THREE.Object3D, deep: number) => { if (/^(folk|cast|hero)-/.test(o.name) && !(o as THREE.Mesh).isMesh) { ball.center.setFromMatrixPosition(o.matrixWorld); ball.center.y += 0.9; const seen = field.intersectsSphere(ball), folk = o.name[0] === "f"; if (!seen) return set(o, false); if (!folk) { for (const c of o.children) { const q = c as THREE.Mesh; if (/^hero-(hairs|fine)$/.test(c.name) && ball.center.distanceTo(eye.position) > 2.4) set(c, false); else if (q.isMesh && c.name === "cast-hair" && ball.center.distanceTo(eye.position) > 1.8) { const G = q.geometry, n = G.index?.count ?? 0; if (n > 30000) { cut.push(G); G.setDrawRange(0, Math.floor(n / 9) * 3); } } } return; } set(o, true); const S = o.children.filter((c): c is THREE.SkinnedMesh => (c as THREE.SkinnedMesh).isSkinnedMesh && !!(c as THREE.Mesh).geometry.index?.count).sort((a, b) => a.geometry.index!.count - b.geometry.index!.count); if (S.length > 1) { const close = ball.center.distanceTo(eye.position) < FINE; set(S[0], !close); set(S[S.length - 1], close); } return; } if (deep < 3) for (const c of o.children) each(c, deep + 1); };
  each(scene, 0); return () => { for (const G of cut) G.setDrawRange(0, Infinity); for (let i = back.length - 1; i >= 0; i--) back[i][0].visible = back[i][1]; };
}
/** (one mirror draws at a time: what another one shows meanwhile is the plain one) */
let busy = false;
/** Gives the room's mirrors their pictures. Call it once while the room is being built. */
export function mirrors(R: RoomSet) {
  const k = R.k, making = k.making.bind(k); /* (`build` goes this way too) */
  k.making = function* (mats, S, cell, phone, lean) { const g = yield* making(mats, S, cell, phone, lean); if (!phone) { const all = g.children.filter((o): o is THREE.Mesh => (o as THREE.Mesh).isMesh && o.name.includes("#" + PART)), own = g.children.filter((o) => !all.includes(o as THREE.Mesh)), thin = new THREE.Group();
    // (what a mirror shows of the room is the room as phones have it: its small things left out, its round ones with fewer points; in squares of three metres, so that only what lies in the mirror is drawn)
    for (const o of (yield* making(mats, S, 3, true, true)).children.slice()) { if (o.name.includes("#" + PART)) (o as THREE.Mesh).geometry.dispose(); else { o.castShadow = false; thin.add(o); } } slim(thin, true); thin.visible = false; for (const m of all) looking(m, all, own, thin); } return g; };
}
function looking(mesh: THREE.Mesh, all: THREE.Mesh[], own: THREE.Object3D[], thin: THREE.Group) {
  const pos = mesh.geometry.getAttribute("position"), nor = mesh.geometry.getAttribute("normal"), P = new THREE.Vector3().fromBufferAttribute(pos, 0), N = new THREE.Vector3().fromBufferAttribute(nor, 0).normalize();
  const plain = mesh.material as THREE.Material, eye = new THREE.PerspectiveCamera(), at = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), rot = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), v4 = new THREE.Vector4(), crop = new THREE.Matrix4(), inv = new THREE.Matrix4(), corners = (mesh.geometry.computeBoundingBox(), ((B) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z)))(mesh.geometry.boundingBox!)), was = new THREE.Vector3(1e6, 0, 0), wasTo = new THREE.Vector3(), way = new THREE.Vector3(); let rt: THREE.WebGLRenderTarget | null = null, n = all.indexOf(mesh), every = 1;
  // the glass: a hair darker than the room, a little green at the edge of one's look, finger marks and a veil of dust low down
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, at: { value: at }, n: { value: N } }, vertexShader: "uniform mat4 at; varying vec4 q; varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; q = at * p; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `uniform sampler2D t; uniform vec3 n; varying vec4 q; varying vec3 w; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float s(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
      void main(){ vec2 m = vec2(w.x * abs(n.z) + w.z * abs(n.x), w.y); vec2 wave = (vec2(s(m * 2.1), s(m * 2.1 + 9.)) - .5) * .0012; vec3 c = min(texture2D(t, q.xy / q.w + wave).rgb, vec3(24.)); float f = abs(dot(normalize(cameraPosition - w), n)); c *= mix(vec3(.80, .86, .83), vec3(.90, .915, .905), f);
        float dust = smoothstep(.45, .95, s(m * 3.7) * .6 + s(m * 17.) * .4) * .05 + smoothstep(.72, .86, s(m * vec2(31., 24.))) * smoothstep(.55, .75, s(m * 1.9 + 4.)) * .05; c = mix(c, vec3(dot(c, vec3(.33))) * 1.1 + .02, dust); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  Object.assign(m, { color: new THREE.Color(0.82, 0.84, 0.84) }); m.name = plain.name; m.addEventListener("dispose", () => { rt?.dispose(); rt = null; thin.removeFromParent(); for (const o of thin.children) (o as THREE.Mesh).geometry.dispose(); }); /* (`color`: what the baker takes it for, sample/room.ts) */
  mesh.onBeforeRender = (r, scene, cam) => {
    // (while the room is put together it is looked at from all sides for what shines: there and in another mirror the plain one will do)
    if (busy) return; if (cam.parent?.type === "CubeCamera") { if (mesh.material === plain) afterwards(() => { mesh.material = m; }); return; }
    if (!(cam as THREE.PerspectiveCamera).isPerspectiveCamera) return; b.setFromMatrixPosition(cam.matrixWorld); a.subVectors(P, b); if (a.dot(N) > -0.02) return;
    // (two planes in view: one of them now, the other in the next frame; a mirror far off, small in the picture, every third or eighth; unless the camera has jumped)
    const others = all.filter((o) => o !== mesh), both = others.some((o) => o.userData.seen); for (const o of others) o.userData.seen = false; mesh.userData.seen = true; cam.getWorldDirection(way); n++; if (rt && n % Math.max(both ? 2 : 1, every) && was.distanceTo(b) < (every > 3 ? 0.5 : 0.2) && way.dot(wasTo) > 0.99) return; was.copy(b); wasTo.copy(way);
    // where the eye would be behind the glass
    a.reflect(N).negate().add(P); rot.extractRotation(cam.matrixWorld); c.set(0, 0, -1).applyMatrix4(rot).add(b); const look = b.subVectors(P, c).reflect(N).negate().add(P); eye.position.copy(a); eye.up.set(0, 1, 0).applyMatrix4(rot).reflect(N); eye.lookAt(look); const from = cam as THREE.PerspectiveCamera; eye.near = from.near; eye.far = from.far; eye.projectionMatrix.copy(from.projectionMatrix); eye.updateMatrixWorld();
    // (only the part of the picture the glass takes up: from there on that is the whole picture)
    { let x0 = 1, x1 = -1, y0 = 1, y1 = -1; for (let i = 0; i < corners.length; i++) { v4.set(corners[i].x, corners[i].y, corners[i].z, 1).applyMatrix4(eye.matrixWorldInverse).applyMatrix4(eye.projectionMatrix); if (v4.w < 0.02) { x0 = y0 = -1; x1 = y1 = 1; break; } const X = v4.x / v4.w, Y = v4.y / v4.w; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } x0 = Math.max(-1, x0 - 0.01); y0 = Math.max(-1, y0 - 0.01); x1 = Math.min(1, x1 + 0.01); y1 = Math.min(1, y1 + 0.01); if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return; const share = ((x1 - x0) * (y1 - y0)) / 4; every = share < 0.012 ? 10 : share < 0.07 ? 5 : share < 0.25 ? 3 : 2; const sx = 2 / (x1 - x0), sy = 2 / (y1 - y0); eye.projectionMatrix.premultiply(crop.set(sx, 0, 0, (-(x0 + x1) / 2) * sx, 0, sy, 0, (-(y0 + y1) / 2) * sy, 0, 0, 1, 0, 0, 0, 0, 1)); }
    at.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    const whom = peopleIn(scene, eye);
    // (its picture begins at the glass: neither the wall nor what stands behind it is in the way)
    plane.setFromNormalAndCoplanarPoint(N, P).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = eye.projectionMatrix.elements; inv.copy(eye.projectionMatrix).invert(); let far = 1e-9; for (const i of [-1, 1]) for (const j of [-1, 1]) far = Math.max(far, clip.dot(q.set(i, j, 1, 1).applyMatrix4(inv))); clip.multiplyScalar(2 / far); /* (the far corner that lies deepest behind the glass still has to fit in: the cut-out picture isn't the same left and right) */ e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const to = r.getRenderTarget(), size = to ? { x: to.width, y: to.height } : r.getDrawingBufferSize(new THREE.Vector2()), W = Math.max(64, Math.round(size.x * SIZE[0])), H = Math.max(36, Math.round(size.y * SIZE[1])); rt ??= new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: halfSamples(r, 4) }); if (rt.width !== W || rt.height !== H) rt.setSize(W, H); m.uniforms.t.value = rt.texture;
    const face = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), sh = r.shadowMap.autoUpdate, see = SEE.a.value.w, clear = r.autoClear; busy = true; r.shadowMap.autoUpdate = false; r.autoClear = true; SEE.a.value.w = 0; const shown = all.map((o) => o.visible); for (const o of others) o.material = (o.userData.plain as THREE.Material) ?? o.material; mesh.visible = false; if (!thin.parent) { scene.add(thin); thin.updateMatrixWorld(true); } const was1 = own.map((o) => o.visible); for (const o of own) o.visible = false; thin.visible = true; 
    try { r.setRenderTarget(rt); r.state.buffers.depth.setMask(true); r.render(scene, eye); } finally { whom(); thin.visible = false; own.forEach((o, i) => { o.visible = was1[i]; }); all.forEach((o, i) => { o.visible = shown[i]; }); for (const o of others) if (o.userData.glass) o.material = o.userData.glass as THREE.Material; SEE.a.value.w = see; r.shadowMap.autoUpdate = sh; r.autoClear = clear; r.setRenderTarget(to, face, mip); busy = false; }
  };
  mesh.userData.plain = plain; mesh.userData.glass = m;
}

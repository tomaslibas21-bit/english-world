// The "cinematic" world style in the game itself (Settings → "Pasaulio stilius", in trial builds only; off unless
// chosen): round the taxi stand the town is drawn in the realistic look, with Don Rigo as he is there. Everywhere else,
// and in every other style, nothing changes: this only takes over the drawing of a frame, never the game's own state.
import * as THREE from "three";
import type { Speech } from "./person";
import { SEE } from "./materials";
import { makeRigo } from "./rigo";
import { Film, createStage } from "./stage";

/** What the drawing needs to know of the game. */
export interface TownView { renderer: THREE.WebGLRenderer; camera(): THREE.PerspectiveCamera; player(): THREE.Object3D; outside(): boolean; rigo(): object | undefined; talking(): boolean }
export interface Cinematic { draw(): boolean; dispose(): void }
/** The part of town built so far (x from, x to, z from, z to), and where Don Rigo stands. */
const AREA = [98, 132.5, -13, 4.5], HOME = new THREE.Vector3(124.5, 0.142, -1.4);

export async function cinematic(T: TownView): Promise<Cinematic> {
  const r = T.renderer, pc = !matchMedia("(pointer: coarse)").matches, tier = pc ? "pc" : "phone", s = pc ? "" : "-s", at = `${import.meta.env.BASE_URL}real/`, world = new THREE.Scene();
  const stage = await createStage(r, world, tier, { clouds: `${at}clouds${s}.webp`, light: (z) => `${at}light-${z}${s}.webp` }), rigo = await makeRigo(r, tier, { shape: `${at}rigo.bin`, skin: `${at}skin${s}.webp`, relief: `${at}skin-h${s}.webp` });
  rigo.root.position.copy(HOME); rigo.root.rotation.y = -Math.PI / 2; stage.group.add(rigo.root); rigo.root.updateMatrixWorld(true);
  // (the street's shadows are drawn once: the learner gets a soft one of his own)
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, "rgba(10,14,24,.62)"); g.addColorStop(1, "rgba(10,14,24,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); world.add(blob);
  const cam = new THREE.PerspectiveCamera(), film = pc ? new Film(r, 2, 2, 4) : null, size = new THREE.Vector2(), v = new THREE.Vector3(), face = new THREE.Vector3(HOME.x, 1.68, HOME.z), live: Speech = { rate: 0, n: 1, open: new Float32Array(1), wide: new Float32Array(1), round: new Float32Array(1), teeth: new Float32Array(1), loud: new Float32Array(1) };
  let last = 0, lift = 0.15, close = 0, first = true;
  return {
    draw() {
      if (!T.outside()) return false; const me = T.player(); me.getWorldPosition(v); if (v.x < AREA[0] || v.x > AREA[1] || v.z < AREA[2] || v.z > AREA[3]) return false;
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; let top = me; while (top.parent && !(top.parent as THREE.Scene).isScene) top = top.parent;
      // his voice: the same loudness and vowels that move the old figure's mouth
      const him = T.rigo() as { talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null; root?: THREE.Object3D } | undefined, says = (him?.talking ?? 0) > 0, o = him?.mouthOpen ?? 0, q = him?.vowel?.() ?? 0.4; live.open[0] = o * 0.95; live.loud[0] = o; live.round[0] = o * q * 0.8; live.wide[0] = o * (1 - q) * 0.7; rigo.say(says ? live : null, () => 0); if (him?.root) rigo.root.rotation.y = him.root.rotation.y;
      lift += ((v.z > -3.05 ? 0.152 : 0.02) - lift) * (1 - Math.exp(-dt * 10)); const talk = T.talking(); close += ((talk ? 1 : 0) - close) * (1 - Math.exp(-dt * 2.5));
      cam.copy(T.camera(), false); cam.position.y += lift; if (talk || close > 0.01) cam.position.lerp(face, 0.3 * close); cam.updateMatrixWorld(true); SEE.a.value.set(cam.position.x, cam.position.y, cam.position.z, talk ? 0 : 0.6); SEE.b.value.set(v.x, lift + 1.2, v.z); blob.position.set(v.x + 0.1, lift + 0.012, v.z - 0.08); blob.visible = me.visible && top.visible;
      const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(); r.getDrawingBufferSize(size); r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2; if (first) { stage.sun.shadow.needsUpdate = true; r.shadowMap.needsUpdate = true; first = false; }
      stage.update(dt); rigo.update(dt, cam, size.y); if (v.distanceTo(HOME) < 14) rigo.shadow(r);
      // (the learner is lent to the new street for this one picture)
      top.position.y += lift; world.children.push(top);
      try { if (film) { film.size(size.x, size.y); film.focus = close > 0.05 ? cam.position.distanceTo(face) : 0; film.aperture = 0.009 * close; film.render(world, cam, target); } else r.render(world, cam); }
      finally { world.children.pop(); top.position.y -= lift; r.toneMapping = tone; r.toneMappingExposure = ev; r.setRenderTarget(target); }
      return true;
    },
    dispose() { SEE.a.value.w = 0; rigo.dispose(); stage.dispose(); blob.geometry.dispose(); blob.material.dispose(); },
  };
}

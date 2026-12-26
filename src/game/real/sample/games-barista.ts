// The barista's shift for the page of the small games: the same moments as the game's, one after the other as asked.
import * as THREE from "three";
import { BARISTA_MENU, BARISTA_ORDERS } from "../../../content/barista";
import { counterDetails, counterShot, fitCounterView, welcomeDetails, welcomeShot } from "../../barista/framing";
import { BARISTA_MARKS as M, type BaristaView } from "../../barista/mode";
import type { Inside } from "../rooms/inside";
import type { Driver } from "./games";

export function baristaDriver(rooms: Inside, _hero: { height: number }): Driver & { menu: typeof BARISTA_MENU; orders: typeof BARISTA_ORDERS } {
  const V = (x: number, z: number) => new THREE.Vector3(x, 0, z), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100), STAFF = new THREE.Vector3(-1.2, 0, -4.2), DOOR = V(0, 5.8), AISLE = [V(1.72, 4.18), V(1.68, 1.28), V(0.63, -0.95)], QUEUE = V(0.5, -1.15), LEAVE = [V(-2.96, -1.68), V(-3.3, 0.7), V(-1.9, 4.46), DOOR], TOWARD = () => Math.atan2(STAFF.x - M.seat.x, STAFF.z - M.seat.z);
  type P = BaristaView["people"][number]; const one = (id: string, at: THREE.Vector3, rot: number): P & { way: THREE.Vector3[] } => { const root = new THREE.Object3D(); root.position.copy(at); root.rotation.y = rot; return { id, ch: { root, talking: 0, mouthOpen: 0 } as unknown as P["ch"], way: [], rot, leaving: false }; };
  void rooms; const mia = one("mia", M.intro, 0.5); let customer = one(BARISTA_ORDERS[0].npc, M.seat, 1.95), queued: ReturnType<typeof one> | null = null, all = [mia, customer], step: BaristaView["step"] = "intro", index = 0, built: BaristaView["built"] = { extras: [] }, slide = 0, taken = false, price: number | null = null, sliding = -1, talk: P | null = null, t = 0;
  return {
    menu: BARISTA_MENU, orders: BARISTA_ORDERS,
    get actors() { return [{ id: "mia", ch: mia.ch }]; },
    act(name, a, b) {
      if (name === "work") { step = "order"; customer.rot = TOWARD(); customer.ch.root.rotation.y = customer.rot; mia.rot = Math.atan2(STAFF.x - M.aside.x, STAFF.z - M.aside.z); mia.way.push(V(M.aside.x, M.intro.z), M.aside); }
      else if (name === "at") { index = +a; built = { extras: [] }; const id = BARISTA_ORDERS[index].npc; all = [mia]; customer = one(id, M.seat, TOWARD()); all.push(customer); step = "order"; slide = 0; taken = false; }
      else if (name === "pick") { if (a === "extras") built.extras = built.extras.includes(b) ? built.extras.filter((e) => e !== b) : [...built.extras, b]; else (built as unknown as Record<string, string>)[a] = b; }
      else if (name === "order") for (const p of BARISTA_ORDERS[index].pieces) this.act("pick", p.row, p.id);
      else if (name === "give") { step = "handover"; sliding = 0; const n = BARISTA_ORDERS[index + 1]; if (n) { queued = one(n.npc, DOOR, Math.PI); queued.way.push(...AISLE, QUEUE); queued.rot = TOWARD(); all.push(queued); } }
      else if (name === "price") { step = "price"; price = BARISTA_ORDERS[index].price; }
      else if (name === "next") { customer.way = [...LEAVE]; customer.leaving = true; price = null; if (queued) { queued.way.push(M.seat); customer = queued; queued = null; index++; built = { extras: [] }; step = "arrive"; slide = 0; taken = false; sliding = -1; } }
      else if (name === "says") talk = a === "mia" ? mia : a ? customer : null;
    },
    step(dt) {
      t += dt; for (const p of all) { (p.ch as unknown as { talking: number; mouthOpen: number }).talking = p === talk ? 1 : 0; (p.ch as unknown as { mouthOpen: number }).mouthOpen = p === talk ? 0.35 + 0.35 * Math.sin(t * 13) * Math.sin(t * 5) : 0; const w = p.way[0], r = p.ch.root; if (!w) continue; const d = Math.hypot(w.x - r.position.x, w.z - r.position.z), s = 2.75 * dt; if (d <= s) { r.position.copy(w); (p.way as THREE.Vector3[]).shift(); if (!p.way.length) r.rotation.y = p.rot; } else { r.position.x += ((w.x - r.position.x) / d) * s; r.position.z += ((w.z - r.position.z) / d) * s; r.rotation.y = Math.atan2(w.x - r.position.x, w.z - r.position.z); } }
      all = all.filter((p) => !p.leaving || p.way.length); if (sliding >= 0) { sliding += dt; slide = THREE.MathUtils.smoothstep(sliding, 0.28, 0.92); if (slide >= 1) taken = true; }
    },
    play: () => ({ id: "barista", now: { step, index, built, slide, taken, price, customer: customer.id, people: all } }),
    camera(w, h) { const intro = step === "intro", s = intro ? welcomeShot() : counterShot(STAFF, 1.7), portrait = w <= 600 && h >= w, bottom = intro ? h * 0.66 : h - (portrait ? 209 : h <= 520 ? 153 : 325); document.documentElement.dataset.free = String(bottom / h); cam.position.copy(s.pos); cam.lookAt(s.look); cam.fov = 50; cam.near = 0.1; cam.updateMatrixWorld(); fitCounterView(cam, w, h, bottom, intro ? welcomeDetails(1.5, 1.6, STAFF, 1.7) : counterDetails(1.5, 1.6, portrait, false), intro ? 1 : portrait ? 0.75 : 0); cam.updateMatrixWorld(); return cam; },
  };
}

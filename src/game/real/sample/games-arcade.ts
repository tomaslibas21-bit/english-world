// The arcade for the page of the small games: the same moments as the game's menu, as asked, and the panel it lays over the
// picture as a rectangle (`panel`: left, top, width, height in shares of the screen), so that the camera
// finds its place beside it. With `&ui` in the address the game's own panel lies there instead (to be seen in a picture of the page, not of the canvas).
import * as THREE from "three";
import { cabinetPose, TOWN_GAMES, type Cabinet, type TownGame } from "../../arcade/cabinets";
import type { ArcadeView } from "../../arcade/mode";
import type { Hero } from "../hero";
import type { Inside } from "../rooms/inside";
import type { Driver } from "./games";

export function arcadeDriver(rooms: Inside, hero: { height: number }): Driver {
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100), now: ArcadeView = { cabinet: "road", page: "featured", selected: null, count: 0, record: 1240, change: null, starting: false }, h = hero as unknown as Hero; let W = 1280, H = 720, share = [0.47, 0.06, 0.51, 0.88], lay = true; const el = document.createElement("div"); el.className = "arcade-panel"; el.style.position = "fixed"; document.body.append(el); const ui = new URLSearchParams(location.search).has("ui"); let tell = () => {};
  if (ui) { el.remove(); void Promise.all([import("react"), import("react-dom/client"), import("../../../ui/Arcade"), import("../../arcade/mode"), import("../../../ui/styles.css"), import("../ui/look.css")]).then(([R, D, A, M]) => { document.documentElement.dataset.look = "film"; const root = document.createElement("div"); root.style.cssText = "position:fixed;inset:0"; document.body.append(root); let was = ""; tell = () => { const k = JSON.stringify(now); if (k === was) return; was = k; M.useArcade.setState({ cabinet: now.starting ? null : now.cabinet, page: now.page, selected: now.selected, selection: now.count, change: now.change }); }; tell(); D.createRoot(root).render(R.createElement(A.default)); (window as unknown as { UI: boolean }).UI = true; }); }
  for (const [k, f] of [["innerWidth", () => W], ["innerHeight", () => H]] as const) Object.defineProperty(window, k, { get: f, configurable: true });
  const pick = (id: string) => { now.selected = id as TownGame; now.page = "detail"; now.count++; };
  return {
    actors: [],
    act(name, a = "", b = "") {
      if (name === "at") { now.cabinet = a as Cabinet; now.page = "featured"; now.selected = null; now.starting = false; }
      else if (name === "stand") { const p = cabinetPose(now.cabinet), q = b.split(",").map(Number); h.root.position.set(p.x + (q[0] || 0), 0, p.z + (q[1] || 0)); h.root.rotation.y = p.rot; }
      else if (name === "list") { now.page = "list"; now.selected ??= TOWN_GAMES[now.cabinet][0]; } else if (name === "select") pick(TOWN_GAMES[now.cabinet][+a]); else if (name === "back") now.page = now.page === "detail" ? "list" : "featured";
      else if (name === "drive") now.starting = a !== "off"; else if (name === "record") { now.record = +a; now.change = b ? { id: now.cabinet, previous: 100, value: +a, best: true } : null; } else if (name === "panel") { if (a === "off") lay = false; else { lay = true; share = a.split(",").map(Number); } }
    },
    step() { tell(); }, play: () => ({ id: "arcade", now }),
    camera(w, h2) { W = w; H = h2; const p = w < h2 ? (share[0] > 0.4 ? [0.03, 0.40, 0.94, 0.58] : share) : share; el.style.left = p[0] * w + "px"; el.style.top = p[1] * h2 + "px"; el.style.width = lay ? p[2] * w + "px" : "0"; el.style.height = p[3] * h2 + "px"; const q = cabinetPose(now.cabinet); cam.position.set(q.x - 1.4, 2.0, q.z + 0.9); cam.lookAt(q.x, 1.3, q.z - 0.8); cam.aspect = w / h2; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); return cam; },
  } as Driver & { rooms?: Inside };
  void rooms;
}

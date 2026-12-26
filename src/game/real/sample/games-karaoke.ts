// A song for the page of the small games: words, breaths, a clap and the end, as the game would tell them.
//   act("sing") the song begins · act("wait") between two lines · act("listen") the echo · act("clap") · act("end") · act("pick") back to the songs
import * as THREE from "three";
import type { KaraokeView } from "../../karaoke/mode";
import { karaokePreviewShot, karaokeShot, aimKaraokeShot } from "../../karaoke/stage";
import type { GameCharacter } from "../../characters";
import type { Driver } from "./games";

export function karaokeDriver(): Driver {
  const cam = new THREE.PerspectiveCamera(43, 1, 0.1, 100), n: KaraokeView = { staged: false, hand: 0.24, lift: 0, breath: 0, listening: 0, bow: 0, accent: 0, lead: 0, pickup: 0, mark: 0, clap: 0, singing: false, ended: false, glow: 0, applause: false, nods: 0 }; let t = 0, mode = "pick", since = 0;
  return {
    actors: [], act(name) { mode = name; since = 0; n.staged = name !== "pick"; },
    step(dt) { t += dt; since += dt; const s = mode === "sing", go = (v: number, to: number) => v + (to - v) * (1 - Math.exp(-dt / 0.045)); n.singing = s; n.accent = s ? Math.abs(Math.sin(t * 4.6)) ** 0.7 * (Math.sin(t * 1.1) > -0.7 ? 1 : 0.1) : 0; n.hand = go(n.hand, s ? 1 : mode === "listen" ? 0.11 : mode === "end" ? 0 : 0.24); n.lift = s ? Math.max(0, 1 - since / 0.24) : 0; n.listening = go(n.listening, mode === "listen" ? 1 : 0); n.lead = go(n.lead, mode === "lead" ? 1 : 0); n.clap = mode === "clap" && since < 0.25 ? 1 : 0; n.glow = n.clap || (mode === "lead" ? 0.4 : 0); n.ended = n.applause = mode === "end"; n.bow = n.ended ? Math.sin(Math.PI * Math.min(1, Math.max(0, (since - 0.06) / 0.82))) : 0; },
    play: () => ({ id: "karaoke", now: n }),
    camera(w, h) { const a = w / h, s = n.staged ? karaokeShot(a) : karaokePreviewShot(); if (n.staged) aimKaraokeShot(s, a, false, true, n.ended ? ({ root: cam } as unknown as GameCharacter) : undefined, n.ended, w >= 900 && h > 520 && !n.ended); cam.position.copy(s.pos); cam.lookAt(s.look); cam.fov = s.fov!; cam.aspect = a; cam.updateMatrixWorld(); if (n.staged && !n.ended && w >= 900) cam.setViewOffset(w, h, w * 0.25, 0, w, h); else if (n.staged && !n.ended) cam.setViewOffset(w, h, 0, h * 0.06, w, h); else cam.clearViewOffset(); return cam; },
  };
}

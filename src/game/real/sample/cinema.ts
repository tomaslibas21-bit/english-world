// A page for the museum's little cinema (games/cinema.ts): the hall with the game's own film in it, any second of it at once.
// (For building only: the game never loads it.)   REAL_PORT=5211 node tools/real/cinema.mjs OUT_DIR 0.4 9 40 [--phone]
import * as THREE from "three";
import { HALL } from "../../cinema/hall";
import { WaveFilm } from "../../cinema/film";
import { exposure } from "../../cinema/program";
import { openHall } from "../games/cinema";
import { installFilm } from "../light";
import { readyWalker } from "../materials";

const q = new URLSearchParams(location.search), tier = q.get("tier") === "phone" ? "phone" : "pc", canvas = document.getElementById("c") as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.info.autoReset = false; installFilm(); readyWalker(r); const film = new WaveFilm(); openHall(tier, "/real/");
/** The hall at second `t`, a while after the second before it (so that light and people have settled). */
async function shot(t: number, w: number, h: number) { r.setSize(w, h); const rect = HALL.rect!(w, h, false); film.pose(exposure(t, false), rect.aspect, undefined); let ms = 0; for (let i = 0; i < 24; i++) { r.info.reset(); const t0 = performance.now(); HALL.draw!({ renderer: r, width: w, height: h, rect, time: t + i / 200, still: false, film: (o, alone) => film.draw(r, w, h, o, alone) }); ms = performance.now() - t0; await new Promise((ok) => setTimeout(ok, i < 3 ? 400 : 60)); } return { url: canvas.toDataURL("image/jpeg", 0.92), triangles: r.info.render.triangles, calls: r.info.render.calls, ms }; }
(window as unknown as { S: unknown }).S = { shot };

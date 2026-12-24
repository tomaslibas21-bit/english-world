// The desert road on a page of its own: the game's own track, gates, car, camera and board labels (road/), driven by a
// script instead of the learner, so what is seen here is what the game shows. (For building only: the game never loads
// it.) `?style=cinematic` draws it in the realistic look, without it as the game always did. From the shell: desert.mjs.
//   D.at({ s, day, lane, gate, kind })   puts the car `s` metres along the road; `gate`: how far ahead of it the next one stands
//   D.run(seconds)                       drives on (the car, the camera, the dust)
//   D.answer(right)                      passes the gate there and then, in the right lane or in a wrong one
//   D.shot({ w, h })                     draws, with the labels over it
import "@fontsource/nunito/800.css";
import "../../../ui/styles.css";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import * as THREE from "three";
import { GateLabels } from "../../../ui/kit/WordGates";
import { preloadBoardFont } from "../../kit/boardFaces";
import { Gate, LANE_PAINT } from "../../road/gates";
import type { Pose } from "../../road/ghost";
import { DRIVE_SECONDS, ROAD_BOOST_SECONDS, roadCruise } from "../../road/pacer";
import { RoadLandmark } from "../../road/route";
import { RoadCar } from "../../road/steering";
import { laneOffset, Track, type Feature } from "../../road/track";
import { RoadView } from "../../road/view";
import type { Prompt } from "../../road/words";
import { carModelEntry, loadCarModel } from "../../world/carModels";
import type { CarModelName } from "../../world/carModels";

const q = new URLSearchParams(location.search), canvas = document.getElementById("c") as HTMLCanvasElement, phone = q.get("tier") === "phone";
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }); renderer.setPixelRatio(+(q.get("dpr") ?? 1)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.info.autoReset = false;
const kind = (q.get("car") ?? "sedan") as CarModelName, model = await loadCarModel(kind), mesh = model.createInstance(q.get("paint") ?? "#b9573f"), track = new Track(), size = carModelEntry(kind).collisionBox;
const view = new RoadView(mesh, size, model.entry), car = new RoadCar(), ui = createRoot(document.getElementById("ui")!); view.scene.add(track.group); track.setTier(phone ? "lite" : "rich"); view.setTier(phone ? "lite" : "rich");
const WORDS: [string, string, string][] = [["equipaje", "pasaporte", "vuelo"], ["el desayuno", "la cuenta, por favor", "una mesa"], ["¿Dónde está la playa?", "Quiero un taxi al centro", "¿Cuánto cuesta el helado?"], ["maleta", "sandía", "carretera"]];
let gate: Gate | undefined, passed: Gate | undefined, mark: RoadLandmark | undefined, day = 0, time = 0, answer: { lane: number; correct: boolean } | undefined, ghost: Pose | undefined, boosted = false, w = 640, h = 360;
const prompt = (i: number): Prompt => ({ options: WORDS[i % WORDS.length], right: 1, word: { en: "", lt: "", situation: "" }, ...(i % WORDS.length === 2 ? { phrase: { id: "", f: "", p: "", topic: "", words: [], t: [], fClip: "", pClip: "", src: "" } } : {}) } as unknown as Prompt);
function labels() { const g = gate ?? passed; flushSync(() => ui.render(g ? createElement("div", { className: "road-overlay" }, createElement(GateLabels, { key: g.id, mode: "road", prompt: g.prompt, gateId: g.id, early: true, steer: gate ? () => {} : undefined, roadAnswer: answer })) : null)); }
interface At { s?: number; day?: number; lane?: number; /** metres from the car's nose to the gate (0: none) */ gate?: number; words?: number; mark?: "checkpoint" | "finish"; markIn?: number; feature?: Feature["kind"]; ghost?: boolean; settle?: number }
const D = { THREE, view, car, track, renderer, get gate() { return gate; },
  at(o: At) {
    if (o.day !== undefined) day = o.day; if (o.s !== undefined) car.s = o.s; if (o.lane !== undefined) car.x = laneOffset(o.lane); car.speed = roadCruise(day * DRIVE_SECONDS); passed?.dispose(); passed = undefined; answer = undefined; mark?.dispose(); mark = undefined; gate?.dispose(); gate = undefined;
    view.stream(track, car.s, day * DRIVE_SECONDS, true); for (const p of track.pieces.values()) p.features.length = 0;
    if (o.gate) { gate = new Gate(car.s + view.bumperOffset + o.gate, prompt(o.words ?? 0), view.gateMaterial); view.scene.add(gate.mesh); void preloadBoardFont(gate.prompt.options); }
    if (o.mark) { mark = new RoadLandmark(car.s + (o.markIn ?? 40), o.mark, view.gateMaterial); view.scene.add(mark.mesh); }
    if (o.feature) { const s = car.s + (o.markIn ?? 25); [...track.pieces.values()].find((p) => p.index === Math.floor(s / 64))?.features.push({ kind: o.feature, s, x: laneOffset(1), hit: false, phase: 0.3 }); view.props.update(track, true, true); }
    ghost = o.ghost ? [car.s + 14, laneOffset(0), 0, 0] : undefined; view.startDrive(car, time); labels(); D.run(o.settle ?? 0.5); },
  run(t: number, o: { x?: number; brake?: boolean; target?: number; day?: boolean } = {}) { for (let i = 0, n = Math.max(1, Math.round(t * 30)); i < n; i++) { const dt = 1 / 30; time += dt; if (o.day !== false) day = Math.min(1, day + dt / DRIVE_SECONDS); const m = car.drive({ dt, time, x: o.x ?? 0, y: 0, brake: !!o.brake, blocked: false }, day * DRIVE_SECONDS, track, o.target === undefined || i ? undefined : laneOffset(o.target)); if (ghost) ghost[0] += car.speed * dt; if (passed) passed.animatePass(dt); view.stream(track, car.s, day * DRIVE_SECONDS, m.changed); view.pose(car, ghost, time, dt, 5, roadCruise(day * DRIVE_SECONDS), boosted || car.boosted); boosted = false; view.film?.advance(dt); } },
  answer(right: boolean) { if (!gate) return; const lane = right ? gate.prompt.right : (gate.prompt.right + 1) % 3; if (right) { car.boost = ROAD_BOOST_SECONDS; view.celebrate(time, gate.distance, lane, LANE_PAINT[lane]); boosted = true; } else { car.stumble(true); view.markMiss(time, lane); } gate.cross(lane, right); passed = gate; gate = undefined; answer = { lane, correct: right }; labels(); },
  celebrate(finish = false) { view.celebrate(time, car.s + 4, 1, undefined, finish); },
  shot(o: { w?: number; h?: number } = {}) { if (o.w && (o.w !== w || o.h !== h)) { w = o.w; h = o.h!; } renderer.setSize(w, h); renderer.info.reset(); const t0 = performance.now(); view.render(renderer, w, h, gate, undefined, undefined, passed); renderer.getContext().finish(); const i = renderer.info.render; return { tris: i.triangles, calls: i.calls, ms: Math.round(performance.now() - t0), s: car.s, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; },
  look(o: Record<string, unknown>) { return view.film?.look(o); },
};
await view.models; if (q.get("style") === "cinematic") { while (!view.film?.ready) { D.shot(); await new Promise((ok) => setTimeout(ok, 60)); } }
D.at({ s: +(q.get("s") ?? 200), day: +(q.get("day") ?? 0), gate: 45 }); (window as unknown as { D: typeof D; READY: boolean }).D = D; (window as unknown as { READY: boolean }).READY = true;

// The cars' own pictures, drawn when they are needed: number plates (every car another number), gauges, the radio, the badge of
// the marque (Garza, a heron: made up here), scripts, the taxi's and the colectivo's lettering. The places: UV in tools/real/cars.py.
import { sheetOnce } from "../thrift";
import * as THREE from "three";
import { rng } from "../kit";
import { atOnce } from "../turns";

const FONT = "'Nunito', 'Helvetica Neue', Arial, sans-serif", SCRIPT = "'Pacifico', 'Snell Roundhand', 'Brush Script MT', cursive";
type G = CanvasRenderingContext2D;
export const PLACES: Record<string, [number, number, number, number]> = { emblem: [0, 0, 128, 128], speedo: [128, 0, 192, 192], gauge1: [320, 0, 128, 128], gauge2: [448, 0, 128, 128], radio: [576, 0, 256, 96], blank: [1000, 100, 8, 8], map: [128, 192, 192, 64], cluster: [576, 96, 424, 160], script: [512, 256, 512, 160], taxi: [0, 512, 1024, 192], sign: [0, 704, 512, 160], route: [512, 704, 512, 160], police: [0, 864, 512, 96], routeside: [512, 864, 512, 96], boxside: [0, 256, 512, 192], busside: [512, 416, 512, 96], ambulance: [0, 448, 512, 64], bomberos: [0, 960, 512, 64], limpia: [512, 960, 512, 64] };
/** the cars' names, in bright script */
const NAMES: Record<string, string> = { bahia: "Bahía", brisa: "Brisa", manglar: "Manglar", costena: "Costeña", bodega: "Bodega", marque: "GARZA" }; Object.keys(NAMES).forEach((n, i) => (PLACES[n] = [832 + 84 * (i % 2), 24 * (i >> 1), 84, 24]));
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const texture = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** the heron's wing, for the badge */
function heron(x: G, s: number) { x.beginPath(); x.moveTo(-0.62 * s, 0.32 * s); x.bezierCurveTo(-0.3 * s, 0.1 * s, -0.2 * s, -0.5 * s, 0.55 * s, -0.62 * s); x.bezierCurveTo(0.3 * s, -0.4 * s, 0.34 * s, -0.3 * s, 0.5 * s, -0.28 * s); x.bezierCurveTo(0.24 * s, -0.16 * s, 0.2 * s, -0.08 * s, 0.34 * s, -0.02 * s); x.bezierCurveTo(0.08 * s, 0.05 * s, 0.02 * s, 0.14 * s, 0.12 * s, 0.22 * s); x.bezierCurveTo(-0.14 * s, 0.22 * s, -0.34 * s, 0.3 * s, -0.62 * s, 0.32 * s); x.fill(); }
function dial(x: G, r: number, from: number, to: number, n: number, small: number, label: (i: number) => string, needle: number, name: string) {
  x.fillStyle = "#14171a"; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.strokeStyle = "#e9e2cf"; x.fillStyle = "#e9e2cf"; x.textAlign = "center"; x.textBaseline = "middle"; const at = (t: number) => from + (to - from) * t;
  for (let i = 0; i <= n * small; i++) { const a = at(i / (n * small)), big = i % small === 0; x.lineWidth = r * (big ? 0.035 : 0.016); x.beginPath(); x.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); x.lineTo(Math.cos(a) * r * (big ? 0.76 : 0.83), Math.sin(a) * r * (big ? 0.76 : 0.83)); x.stroke(); if (big) { x.font = `700 ${r * 0.17}px ${FONT}`; x.fillText(label(i / small), Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); } }
  x.font = `600 ${r * 0.13}px ${FONT}`; x.fillText(name, 0, r * 0.36); const a = at(needle); x.strokeStyle = "#d8452e"; x.lineWidth = r * 0.04; x.beginPath(); x.moveTo(-Math.cos(a) * r * 0.16, -Math.sin(a) * r * 0.16); x.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78); x.stroke(); x.fillStyle = "#0a0b0c"; x.beginPath(); x.arc(0, 0, r * 0.09, 0, 7); x.fill();
}
export function sheet(k = 1): THREE.Texture {
  const [c, x] = canvas(1024 * k, 1024 * k); x.scale(k, k); const put = (n: string, f: (w: number, h: number) => void) => { const [a, b, w, h] = PLACES[n]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); f(w, h); x.restore(); };
  put("emblem", (w) => { x.fillStyle = "#cfd3d4"; x.fillRect(0, 0, w, w); x.fillStyle = "#17415a"; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.translate(64, 68); x.fillStyle = "#e8eaea"; heron(x, 62); });
  put("blank", () => { x.fillStyle = "#8a8378"; x.fillRect(0, 0, 9, 9); });
  put("speedo", (w) => { x.fillStyle = "#14171a"; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); dial(x, w / 2, 2.4, 7.02, 8, 4, (i) => String(i * 20), 0, "km/h"); x.fillStyle = "#e9e2cf"; x.fillRect(-26, 48, 52, 14); x.fillStyle = "#14171a"; x.font = `700 12px ${FONT}`; x.fillText("87 412", 0, 56); });
  put("gauge1", (w) => { x.fillStyle = "#14171a"; x.fillRect(0, 0, w, w); x.translate(64, 64); dial(x, 64, 3.6, 5.8, 2, 2, (i) => ["V", "½", "LL"][i], 0.62, "GASOLINA"); });
  put("gauge2", (w) => { x.fillStyle = "#14171a"; x.fillRect(0, 0, w, w); x.translate(64, 64); dial(x, 64, 3.6, 5.8, 2, 2, (i) => ["40", "80", "120"][i], 0.45, "AGUA °C"); });
  put("radio", (w, h) => { x.fillStyle = "#23272a"; x.fillRect(0, 0, w, h); x.fillStyle = "#ece2c4"; x.fillRect(18, 14, w - 36, 34); x.fillStyle = "#3a3226"; x.font = `700 13px ${FONT}`; x.textAlign = "center"; for (let i = 0; i < 7; i++) x.fillText(String([54, 60, 70, 80, 100, 130, 160][i]), 34 + i * 31, 30); x.fillStyle = "#c33a26"; x.fillRect(142, 14, 3, 34); for (let i = 0; i < 5; i++) { x.fillStyle = "#d9d5c9"; x.fillRect(34 + i * 39, 60, 32, 20); } });
  put("cluster", (w, h) => { x.fillStyle = "#101214"; x.fillRect(0, 0, w, h); x.save(); x.translate(150, 82); dial(x, 70, 2.4, 7.02, 9, 2, (i) => String(i * 20), 0, "km/h"); x.restore(); x.save(); x.translate(296, 82); dial(x, 62, 2.6, 6.8, 7, 2, (i) => String(i), 0, "x1000"); x.restore(); x.save(); x.translate(46, 100); dial(x, 36, 3.6, 5.8, 2, 2, (i) => ["C", "", "H"][i], 0.45, ""); x.restore(); x.save(); x.translate(388, 100); dial(x, 32, 3.6, 5.8, 2, 2, (i) => ["V", "", "LL"][i], 0.6, ""); x.restore(); });
  put("map", (w0, h0) => { // (a folded map of the coast, worn through at its folds)
    const w = 256, h = 128; x.scale(w0 / w, h0 / h);
    x.fillStyle = "#e9dfc3"; x.fillRect(0, 0, w, h); x.fillStyle = "#9cc4c6"; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, 30); x.bezierCurveTo(200, 62, 170, 20, 120, 48); x.bezierCurveTo(80, 70, 40, 44, 0, 62); x.fill(); x.lineWidth = 3; x.strokeStyle = "#c9553a"; x.beginPath(); x.moveTo(0, 84); x.bezierCurveTo(70, 66, 120, 92, 178, 60); x.lineTo(w, 52); x.stroke(); x.lineWidth = 1.4; x.strokeStyle = "#8a8064"; for (const [a, b, c, d] of [[30, 78, 60, 128], [120, 78, 96, 128], [178, 60, 214, 128], [60, 104, 206, 112], [120, 78, 150, 30]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    x.fillStyle = "#7f9a5c"; for (const [a, b, r] of [[40, 104, 11], [150, 98, 16], [226, 84, 12]]) { x.beginPath(); x.ellipse(a, b, r, r * 0.6, 0.3, 0, 7); x.fill(); } x.fillStyle = "#2f2a22"; x.font = `700 11px ${FONT}`; x.textAlign = "center"; x.fillText("PUERTO COLIBRÍ", 128, 74); x.font = `italic 600 10px ${FONT}`; x.fillText("Mar Caribe", 190, 18); x.fillText("Cenotes", 60, 122); x.fillStyle = "rgba(255,252,240,.75)"; for (const a of [w / 4, w / 2, (w * 3) / 4]) x.fillRect(a - 1, 0, 2, h); x.fillRect(0, h / 2 - 1, w, 2); x.fillStyle = "rgba(90,70,40,.12)"; x.fillRect(w / 4, 0, w / 4, h); x.fillRect((w * 3) / 4, 0, w / 4, h); });
  put("script", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#d6d9da"; x.font = `400 104px ${SCRIPT}`; x.textAlign = "center"; x.fillText("Caleta", w / 2, 112); });
  for (const n of Object.keys(NAMES)) put(n, (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#d9dcdd"; x.textAlign = "center"; x.font = n === "marque" ? `800 17px ${FONT}` : `400 19px ${SCRIPT}`; x.fillText(NAMES[n], w / 2, 18, w - 4); });
  put("busside", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#f6efdc"; x.textAlign = "center"; x.font = `400 60px ${SCRIPT}`; x.fillText("Costa Colibrí", w / 2, 64); });
  put("taxi", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#0f6a48"; x.textAlign = "center"; x.font = `900 118px ${FONT}`; x.textAlign = "right"; x.fillText("TAXI", 596, 112); x.textAlign = "center"; x.font = `700 42px ${FONT}`; x.fillText("SITIO AEROPUERTO · PUERTO COLIBRÍ", w / 2, 168, 940); });
  { /* the figures of the taxis' numbers, five in a row: paint.ts puts them on */ x.fillStyle = "#0f6a48"; x.textAlign = "center"; x.font = `900 70px ${FONT}`; for (let d = 0; d < 10; d++) x.fillText(String(d), 320 + (d % 5) * 51.2 + 25.6, 128 + Math.floor(d / 5) * 64 + 56, 49); }
  put("police", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#1d3f73"; x.textAlign = "center"; x.font = `900 66px ${FONT}`; x.fillText("POLICÍA MUNICIPAL", w / 2, 66, w - 16); });
  put("routeside", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#12464f"; x.textAlign = "center"; x.font = `900 46px ${FONT}`; x.fillText("COLECTIVOS DEL CARIBE", w / 2, 46, w - 12); x.font = `700 32px ${FONT}`; x.fillText("Centro · Playa · Muelle · Cenotes", w / 2, 84, w - 12); });
  put("boxside", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#1d5f6d"; x.textAlign = "center"; x.font = `400 78px ${SCRIPT}`; x.fillText("La Ola Fría", w / 2, 86); x.fillStyle = "#d6622e"; x.font = `800 30px ${FONT}`; x.fillText("HIELO · REFRESCOS · MARISCOS", w / 2, 134, w - 20); x.fillStyle = "#1d5f6d"; x.font = `700 24px ${FONT}`; x.fillText("Puerto Colibrí  Tel. 01 987 40 12", w / 2, 170); });
  // Raised letters for the sidewall, in the space below the badge.
  x.save(); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `700 18px ${FONT}`;
  ["185/65 R15", "215/70 R16", "245/70 R19", "RADIAL"].forEach((t, i) => x.fillText(t, 64, 150 + 30 * i, 116));
  x.restore();
  put("sign", (w, h) => { x.fillStyle = "#f3f1ea"; x.fillRect(0, 0, w, h); x.fillStyle = "#14704c"; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 20); x.fill(); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `900 112px ${FONT}`; x.fillText("TAXI", w / 2, 121); });
  put("route", (w, h) => { x.fillStyle = "#15181a"; x.fillRect(0, 0, w, h); x.fillStyle = "#ffc24a"; x.textAlign = "center"; x.font = `800 72px ${FONT}`; x.fillText("CENTRO · PLAYA", w / 2, 76, w - 40); x.font = `700 44px ${FONT}`; x.fillText("RUTA 5  MUELLE", w / 2, 134, w - 40); });
  for (const [n, t, ink] of [["ambulance", "AMBULANCIA", "#b3221c"], ["bomberos", "BOMBEROS", "#f3efe2"], ["limpia", "LIMPIA PÚBLICA", "#f3efe2"]]) put(n, (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = ink; x.textAlign = "center"; x.font = `900 54px ${FONT}`; x.fillText(t, w / 2, 50, w - 12); });
  return texture(c);
}
/** a number no other car has: letters, three figures, a letter */
export const plateText = (n: number) => { const r = rng(n * 7919 + 13), L = "ABCDEFGHJKLMNPRSTUVWXYZ"; for (let i = 0; i < 4; i++) r(); const l = () => L[Math.floor(r() * L.length)]; return `${l()}${l()}${l()}-${String(100 + Math.floor(r() * 899))}-${l()}`; };
function plate(x: G, w: number, h: number, text: string) {
  x.fillStyle = "#efece2"; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h * 0.24); g.addColorStop(0, "#15826f"); g.addColorStop(1, "#1f9a7f"); x.fillStyle = g; x.fillRect(0, 0, w, h * 0.23); x.fillStyle = "#e9a23a"; x.fillRect(0, h * 0.23, w, h * 0.022); x.fillStyle = "rgba(31,154,127,.10)"; x.save(); x.translate(w * 0.5, h * 0.62); heron(x, h * 0.42); x.restore();
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 ${h * 0.155}px ${FONT}`; x.fillText("PUERTO COLIBRÍ", w / 2, h * 0.125); x.fillStyle = "#1a2a33"; x.font = `900 ${h * 0.45}px ${FONT}`; x.fillText(text, w / 2, h * 0.57, w * 0.9); x.font = `700 ${h * 0.085}px ${FONT}`; x.fillText("COSTA DEL CARIBE · MÉXICO", w / 2, h * 0.88); x.strokeStyle = "#1a2a33"; x.lineWidth = h * 0.018; x.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
}
export function onePlate(n: number, k = 1, as = n): THREE.Texture { const [c, x] = canvas(512 * k, 256 * k); plate(x, 512 * k, 256 * k, plateText(as)); return texture(c); }
/** 32 plates on one sheet, for many cars at once */
export function plates(k = 1): THREE.Texture { const [c, x] = canvas(1024 * k, 1024 * k); for (let i = 0; i < 32; i++) { x.save(); x.translate((i % 4) * 256 * k, (7 - (i >> 2)) * 128 * k); plate(x, 256 * k, 128 * k, plateText(i + 101)); x.restore(); } return texture(c); }

/** Both, as every car on the road and every one that is driven shares them: drawn once for a town (`fresh`: a new one is being built; `drawn`: with a pause between the two). */
let kept: { k: number; sheet: THREE.Texture; plates: THREE.Texture } | null = null;
const forgetPictures = () => { kept = null; };
export const pictures = (k: number, fresh = false) => atOnce(drawn(k, fresh));
export function* drawn(k: number, fresh = true): Generator<void, NonNullable<typeof kept>> {
  // The town may already have uploaded the canvas and cut it back to one pixel.
  // Keep the lettering in the driving view, even when the town finished first.
  if (!fresh && kept?.k === k && (kept.sheet.image as HTMLCanvasElement).width !== 1) return kept;
  const labels = sheetOnce(sheet(k), forgetPictures); yield;
  // Each driven car has its own number. Only the street fleet needs the big sheet of plates.
  const numbers = !fresh && kept?.k === k ? kept.plates : sheetOnce(plates(k), forgetPictures);
  labels.addEventListener("dispose", () => { if (kept?.sheet === labels) forgetPictures(); });
  return kept = { k, sheet: labels, plates: numbers };
}

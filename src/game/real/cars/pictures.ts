// The cars' own pictures, drawn when they are needed: number plates (every car another number), gauges, the radio, the badge of
// the marque (Garza, a heron: made up here), scripts, the taxi's and the colectivo's lettering. The places: UV in tools/real/cars.py.
import * as THREE from "three";
import { rng } from "../kit";

const FONT = "'Nunito', 'Helvetica Neue', Arial, sans-serif", SCRIPT = "'Pacifico', 'Snell Roundhand', 'Brush Script MT', cursive";
type G = CanvasRenderingContext2D;
export const PLACES: Record<string, [number, number, number, number]> = { emblem: [0, 0, 128, 128], speedo: [128, 0, 192, 192], gauge1: [320, 0, 128, 128], gauge2: [448, 0, 128, 128], radio: [576, 0, 256, 96], blank: [1000, 100, 8, 8], cluster: [576, 96, 424, 160], script: [512, 256, 512, 160], script2: [512, 416, 512, 96], tyre: [0, 960, 1024, 64], taxi: [0, 512, 1024, 192], sign: [0, 704, 512, 160], route: [512, 704, 512, 160], police: [0, 864, 512, 96], routeside: [512, 864, 512, 96] };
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
  put("script", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#d6d9da"; x.font = `400 104px ${SCRIPT}`; x.textAlign = "center"; x.fillText("Caleta", w / 2, 112); });
  put("script2", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#d6d9da"; x.font = `800 58px ${FONT}`; x.textAlign = "center"; x.fillText("G A R Z A", w / 2, 66); });
  put("taxi", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#0f6a48"; x.textAlign = "center"; x.font = `900 118px ${FONT}`; x.fillText("TAXI  027", w / 2, 112, 900); x.font = `700 42px ${FONT}`; x.fillText("SITIO AEROPUERTO · PUERTO COLIBRÍ", w / 2, 168, 940); });
  put("police", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#f4f2ea"; x.textAlign = "center"; x.font = `900 66px ${FONT}`; x.fillText("POLICÍA MUNICIPAL", w / 2, 66, w - 16); });
  put("routeside", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#12464f"; x.textAlign = "center"; x.font = `900 46px ${FONT}`; x.fillText("COLECTIVOS DEL CARIBE", w / 2, 46, w - 12); x.font = `700 32px ${FONT}`; x.fillText("Centro · Playa · Muelle · Cenotes", w / 2, 84, w - 12); });
  put("sign", (w, h) => { x.fillStyle = "#f3f1ea"; x.fillRect(0, 0, w, h); x.fillStyle = "#14704c"; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 20); x.fill(); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `900 112px ${FONT}`; x.fillText("TAXI", w / 2, 121); });
  put("route", (w, h) => { x.fillStyle = "#15181a"; x.fillRect(0, 0, w, h); x.fillStyle = "#ffc24a"; x.textAlign = "center"; x.font = `800 72px ${FONT}`; x.fillText("CENTRO · PLAYA", w / 2, 76, w - 40); x.font = `700 44px ${FONT}`; x.fillText("RUTA 5  MUELLE", w / 2, 134, w - 40); });
  put("tyre", (w, h) => { x.fillStyle = "#26272a"; x.fillRect(0, 0, w, h); x.fillStyle = "#3b3c40"; x.font = `800 30px ${FONT}`; for (let i = 0; i < 2; i++) { x.fillText("LLANTERA DEL GOLFO", 40 + i * 512, 42); x.fillText("165 R 15", 390 + i * 512, 42, 90); } });
  return texture(c);
}
/** a number no other car has: letters, three figures, a letter */
export const plateText = (n: number) => { const r = rng(n * 7919 + 13), L = "ABCDEFGHJKLMNPRSTUVWXYZ"; for (let i = 0; i < 4; i++) r(); const l = () => L[Math.floor(r() * L.length)]; return `${l()}${l()}${l()}-${String(100 + Math.floor(r() * 899))}-${l()}`; };
function plate(x: G, w: number, h: number, text: string) {
  x.fillStyle = "#efece2"; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h * 0.24); g.addColorStop(0, "#15826f"); g.addColorStop(1, "#1f9a7f"); x.fillStyle = g; x.fillRect(0, 0, w, h * 0.23); x.fillStyle = "#e9a23a"; x.fillRect(0, h * 0.23, w, h * 0.022); x.fillStyle = "rgba(31,154,127,.10)"; x.save(); x.translate(w * 0.5, h * 0.62); heron(x, h * 0.42); x.restore();
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 ${h * 0.155}px ${FONT}`; x.fillText("PUERTO COLIBRÍ", w / 2, h * 0.125); x.fillStyle = "#1a2a33"; x.font = `900 ${h * 0.45}px ${FONT}`; x.fillText(text, w / 2, h * 0.57, w * 0.9); x.font = `700 ${h * 0.085}px ${FONT}`; x.fillText("COSTA DEL CARIBE · MÉXICO", w / 2, h * 0.88); x.strokeStyle = "#1a2a33"; x.lineWidth = h * 0.018; x.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
}
export function onePlate(n: number, k = 1): THREE.Texture { const [c, x] = canvas(512 * k, 256 * k); plate(x, 512 * k, 256 * k, plateText(n)); return texture(c); }
/** 32 plates on one sheet, for many cars at once */
export function plates(k = 1): THREE.Texture { const [c, x] = canvas(1024 * k, 1024 * k); for (let i = 0; i < 32; i++) { x.save(); x.translate((i % 4) * 256 * k, (7 - (i >> 2)) * 128 * k); plate(x, 256 * k, 128 * k, plateText(i + 101)); x.restore(); } return texture(c); }

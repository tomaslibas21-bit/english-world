// The cars' own pictures, drawn when they are needed: number plates (every car another number), gauges, the radio, the badge of
// the marque (Tern, a seabird: made up here), scripts, the taxi's and the colectivo's lettering. The places: UV in tools/real/cars.py.
import { sheetOnce } from "@/game/real/thrift";
import * as THREE from "three";
import { atOnce } from "@/game/real/turns";

const FONT = "'Nunito', 'Helvetica Neue', Arial, sans-serif", SCRIPT = "'Pacifico', 'Snell Roundhand', 'Brush Script MT', cursive";
type G = CanvasRenderingContext2D;
export const PLACES: Record<string, [number, number, number, number]> = { emblem: [0, 0, 128, 128], speedo: [128, 0, 192, 192], gauge1: [320, 0, 128, 128], gauge2: [448, 0, 128, 128], radio: [576, 0, 256, 96], blank: [1000, 100, 8, 8], map: [128, 192, 192, 64], cluster: [576, 96, 424, 160], script: [512, 256, 512, 160], taxi: [0, 512, 1024, 192], sign: [0, 704, 512, 160], route: [512, 704, 512, 160], police: [0, 864, 512, 96], routeside: [512, 864, 512, 96], boxside: [0, 256, 512, 192], busside: [512, 416, 512, 96], ambulance: [0, 448, 512, 64], bomberos: [0, 960, 512, 64], limpia: [512, 960, 512, 64] };
/** the cars' names, in bright script */
const NAMES: Record<string, string> = { bahia: "Quay", brisa: "Kite", manglar: "Tideway", costena: "Dory", bodega: "Wick", marque: "TERN" }; Object.keys(NAMES).forEach((n, i) => (PLACES[n] = [832 + 84 * (i % 2), 24 * (i >> 1), 84, 24]));
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const texture = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** the heron's wing, for the badge */
function heron(x: G, s: number) { x.beginPath(); x.moveTo(-0.62 * s, 0.32 * s); x.bezierCurveTo(-0.3 * s, 0.1 * s, -0.2 * s, -0.5 * s, 0.55 * s, -0.62 * s); x.bezierCurveTo(0.3 * s, -0.4 * s, 0.34 * s, -0.3 * s, 0.5 * s, -0.28 * s); x.bezierCurveTo(0.24 * s, -0.16 * s, 0.2 * s, -0.08 * s, 0.34 * s, -0.02 * s); x.bezierCurveTo(0.08 * s, 0.05 * s, 0.02 * s, 0.14 * s, 0.12 * s, 0.22 * s); x.bezierCurveTo(-0.14 * s, 0.22 * s, -0.34 * s, 0.3 * s, -0.62 * s, 0.32 * s); x.fill(); }
function dial(x: G, r: number, from: number, to: number, n: number, small: number, label: (i: number) => string, needle: number, name: string) {
  x.fillStyle = "#14171a"; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.strokeStyle = "#e9e2cf"; x.fillStyle = "#e9e2cf"; x.textAlign = "center"; x.textBaseline = "middle"; const at = (t: number) => from + (to - from) * t;
  for (let i = 0; i <= n * small; i++) { const a = at(i / (n * small)), big = i % small === 0; x.lineWidth = r * (big ? 0.035 : 0.016); x.beginPath(); x.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); x.lineTo(Math.cos(a) * r * (big ? 0.76 : 0.83), Math.sin(a) * r * (big ? 0.76 : 0.83)); x.stroke(); if (big) { x.font = `700 ${r * 0.17}px ${FONT}`; x.fillText(label(i / small), Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); } }
  x.font = `600 ${r * 0.13}px ${FONT}`; x.fillText(name, 0, r * 0.36); const a = at(needle); x.strokeStyle = "#d8452e"; x.lineWidth = r * 0.04; x.beginPath(); x.moveTo(-Math.cos(a) * r * 0.16, -Math.sin(a) * r * 0.16); x.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78); x.stroke(); x.fillStyle = "#0a0b0c"; x.beginPath(); x.arc(0, 0, r * 0.09, 0, 7); x.fill();
}
// Use both halves of the old ambulance print, so the unit stays on the
// sliding door and the town name stays on the rear panel on either side.
function rescue(g:G) {
  const navy="#153d6c", red="#ad211e";
  for(const side of [0,1]) {
    g.save();
    g.translate(side*256,0);
    const door=side?204:52, rear=side?76:180;
    g.textBaseline="middle"; g.textAlign="center";
    g.fillStyle=navy;
    g.font="900 19px Arial, sans-serif";
    g.fillText("MAPLE HARBOR",rear,18,139);
    g.fillRect(rear-68,29,136,2);
    g.fillStyle=red;
    g.font="900 25px Arial, sans-serif";
    g.fillText("AMBULANCE",rear,46,141);
    g.fillStyle=navy;
    g.font="900 38px Arial, sans-serif";
    g.fillText("12",door+26,34,41);
    // Star of Life and the staff with one serpent.
    g.translate(door-21,32);
    g.fillStyle="#115399";
    for(let i=0;i<3;i++) {
      g.fillRect(-6,-26,12,52);
      g.rotate(Math.PI/3);
    }
    g.rotate(Math.PI);
    g.lineCap="round";
    g.strokeStyle="#fff"; g.lineWidth=2.2;
    g.beginPath(); g.moveTo(0,-18); g.lineTo(0,18); g.stroke();
    g.beginPath(); g.moveTo(-2,-12);
    g.bezierCurveTo(8,-16,9,-7,0,-5);
    g.bezierCurveTo(-9,-3,-7,2,0,4);
    g.bezierCurveTo(8,6,6,10,-2,12);
    g.stroke();
    g.fillStyle="#fff"; g.beginPath(); g.ellipse(-2,-12,3,2,0,0,Math.PI*2); g.fill();
    g.restore();
  }
}

export function sheet(k = 1): THREE.Texture {
  const [c, x] = canvas(1024 * k, 1024 * k); x.scale(k, k); const put = (n: string, f: (w: number, h: number) => void) => { const [a, b, w, h] = PLACES[n]; x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); f(w, h); x.restore(); };
  put("emblem", (w) => { x.fillStyle = "#cfd3d4"; x.fillRect(0, 0, w, w); x.fillStyle = "#17415a"; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.translate(64, 68); x.fillStyle = "#e8eaea"; heron(x, 62); });
  put("blank", () => { x.fillStyle = "#8a8378"; x.fillRect(0, 0, 9, 9); });
  put("speedo", (w) => { x.fillStyle = "#14171a"; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); dial(x, w / 2, 2.4, 7.02, 8, 4, (i) => String(i * 20), 0, "MPH"); x.fillStyle = "#e9e2cf"; x.fillRect(-26, 48, 52, 14); x.fillStyle = "#14171a"; x.font = `700 12px ${FONT}`; x.fillText("87 412", 0, 56); });
  put("gauge1", (w) => { x.fillStyle = "#14171a"; x.fillRect(0, 0, w, w); x.translate(64, 64); dial(x, 64, 3.6, 5.8, 2, 2, (i) => ["E", "½", "F"][i], 0.62, "FUEL"); });
  put("gauge2", (w) => { x.fillStyle = "#14171a"; x.fillRect(0, 0, w, w); x.translate(64, 64); dial(x, 64, 3.6, 5.8, 2, 2, (i) => ["104", "176", "248"][i], 0.45, "TEMP °F"); });
  put("radio", (w, h) => { x.fillStyle = "#23272a"; x.fillRect(0, 0, w, h); x.fillStyle = "#ece2c4"; x.fillRect(18, 14, w - 36, 34); x.fillStyle = "#3a3226"; x.font = `700 13px ${FONT}`; x.textAlign = "center"; for (let i = 0; i < 7; i++) x.fillText(String([54, 60, 70, 80, 100, 130, 160][i]), 34 + i * 31, 30); x.fillStyle = "#c33a26"; x.fillRect(142, 14, 3, 34); for (let i = 0; i < 5; i++) { x.fillStyle = "#d9d5c9"; x.fillRect(34 + i * 39, 60, 32, 20); } });
  put("cluster", (w, h) => { x.fillStyle = "#101214"; x.fillRect(0, 0, w, h); x.save(); x.translate(150, 82); dial(x, 70, 2.4, 7.02, 9, 2, (i) => String(i * 20), 0, "MPH"); x.restore(); x.save(); x.translate(296, 82); dial(x, 62, 2.6, 6.8, 7, 2, (i) => String(i), 0, "x1000"); x.restore(); x.save(); x.translate(46, 100); dial(x, 36, 3.6, 5.8, 2, 2, (i) => ["C", "", "H"][i], 0.45, ""); x.restore(); x.save(); x.translate(388, 100); dial(x, 32, 3.6, 5.8, 2, 2, (i) => ["E", "", "F"][i], 0.6, ""); x.restore(); });
  put("map", (w0, h0) => { // (a folded map of the coast, worn through at its folds)
    const w = 256, h = 128; x.scale(w0 / w, h0 / h);
    x.fillStyle = "#e9dfc3"; x.fillRect(0, 0, w, h); x.fillStyle = "#9cc4c6"; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, 30); x.bezierCurveTo(200, 62, 170, 20, 120, 48); x.bezierCurveTo(80, 70, 40, 44, 0, 62); x.fill(); x.lineWidth = 3; x.strokeStyle = "#c9553a"; x.beginPath(); x.moveTo(0, 84); x.bezierCurveTo(70, 66, 120, 92, 178, 60); x.lineTo(w, 52); x.stroke(); x.lineWidth = 1.4; x.strokeStyle = "#8a8064"; for (const [a, b, c, d] of [[30, 78, 60, 128], [120, 78, 96, 128], [178, 60, 214, 128], [60, 104, 206, 112], [120, 78, 150, 30]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    x.fillStyle = "#7f9a5c"; for (const [a, b, r] of [[40, 104, 11], [150, 98, 16], [226, 84, 12]]) { x.beginPath(); x.ellipse(a, b, r, r * 0.6, 0.3, 0, 7); x.fill(); } x.fillStyle = "#2f2a22"; x.font = `700 11px ${FONT}`; x.textAlign = "center"; x.fillText("MAPLE HARBOR", 128, 74); x.font = `italic 600 10px ${FONT}`; x.fillText("Atlantic", 190, 18); x.fillText("Bay", 60, 122); x.fillStyle = "rgba(255,252,240,.75)"; for (const a of [w / 4, w / 2, (w * 3) / 4]) x.fillRect(a - 1, 0, 2, h); x.fillRect(0, h / 2 - 1, w, 2); x.fillStyle = "rgba(90,70,40,.12)"; x.fillRect(w / 4, 0, w / 4, h); x.fillRect((w * 3) / 4, 0, w / 4, h); });
  put("script", (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#d6d9da"; x.font = `400 104px ${SCRIPT}`; x.textAlign = "center"; x.fillText("Cape", w / 2, 112); });
  for (const n of Object.keys(NAMES)) put(n, (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#d9dcdd"; x.textAlign = "center"; x.font = n === "marque" ? `800 17px ${FONT}` : `400 19px ${SCRIPT}`; x.fillText(NAMES[n], w / 2, 18, w - 4); });
  // Paint on the bodywork. Leave the space round the lettering clear.
  const word = (name:string, text:string, color:string, size:number) => put(name,(w,h)=>{
    x.clearRect(0,0,w,h);
    x.textAlign="center"; x.textBaseline="middle";
    x.fillStyle=color; x.font=`900 ${size}px ${FONT}`;
    x.fillText(text,w/2,h*(name==="taxi"?.59:.54),w*.94);
  });
  word("busside","MAPLE HARBOR TRANSIT","#faf3df",78);
  word("taxi","Harbor Cab","#161915",154);
  put("police",()=>{
    // Navy on the white doors. Keep the town and the unit inside the handle at both ends.
    x.fillStyle="#101e34"; x.textAlign="center";
    x.font=`900 37px ${FONT}`; x.fillText("MAPLE HARBOR",211,33,296);
    x.font=`900 70px ${FONT}`; x.fillText("POLICE",211,89,296);
    x.fillStyle="#ac8038"; x.fillRect(373,9,6,78);
    x.fillStyle="#101e34"; x.font=`900 68px ${FONT}`; x.fillText("07",429,73,81);
  });
  word("routeside","HARBOR SHUTTLE","#1c3651",64);
  put("ambulance",()=>rescue(x));
  word("bomberos","FIRE DEPT.","#f3efe2",54);
  word("limpia","PUBLIC WORKS","#f3efe2",54);
  put("boxside",(w,h)=>{
    const blue="#17385d", red="#c63634";
    x.fillStyle=red; x.fillRect(0,h-13,w,10);
    // A letter in flight, big enough to see across Main Street.
    x.save(); x.translate(53,45); x.transform(1,0,-.17,1,0,0);
    x.fillStyle=blue; x.fillRect(16,0,134,91);
    x.strokeStyle="#fff"; x.lineWidth=8;
    x.beginPath(); x.moveTo(20,6); x.lineTo(83,51); x.lineTo(146,6); x.stroke();
    x.fillStyle=red; x.fillRect(-28,14,34,10); x.fillRect(-15,36,21,10);
    x.restore();
    x.fillStyle=blue; x.textAlign="center"; x.font=`900 115px ${FONT}`;
    x.fillText("MAIL",345,106,267);
    x.font=`900 34px ${FONT}`; x.fillText("MAPLE HARBOR",345,151,265);
  });
  // Raised letters for the sidewall, in the space below the badge.
  x.save(); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `700 18px ${FONT}`;
  ["185/65 R15", "215/70 R16", "245/70 R19", "RADIAL"].forEach((t, i) => x.fillText(t, 64, 150 + 30 * i, 116));
  x.restore();
  put("sign",(w,h)=>{
    const g=x.createLinearGradient(0,0,0,h);
    g.addColorStop(0,"#fff4c0"); g.addColorStop(.4,"#ffcf55"); g.addColorStop(1,"#e69923");
    x.fillStyle=g; x.fillRect(0,0,w,h);
    x.fillStyle="#141716"; x.textAlign="center"; x.font=`900 147px ${FONT}`;
    x.fillText("TAXI",w/2,132,w*.95);
  });
  put("route",(w,h)=>{
    x.fillStyle="#151919"; x.fillRect(0,0,w,h);
    x.fillStyle="#ffbe57"; x.textAlign="center"; x.font=`800 98px ${FONT}`;
    x.fillText("Downtown",w/2,116,w-32);
  });
  return texture(c);
}

// The first plate on the sheet belongs to the cab at the airport.
export function plateText(n:number) {
  const offset=(n-101)*193;
  return "MH "+(1000+((3821+offset)%9000+9000)%9000);
}
function plate(x:G, w:number, h:number, text:string) {
  x.save(); x.scale(w/512,h/256);
  const g=x.createLinearGradient(0,0,0,256);
  g.addColorStop(0,"#cfdeea"); g.addColorStop(.42,"#fcfaf0"); g.addColorStop(1,"#e5e9d8");
  x.fillStyle=g; x.fillRect(0,0,512,256);
  x.strokeStyle="#65737b"; x.lineWidth=6;
  x.beginPath(); x.roundRect(7,7,498,242,22); x.stroke();
  x.textAlign="center"; x.fillStyle="#243957";
  x.font="bold 44px Georgia, serif"; x.fillText("MAINE",256,52);
  x.font="900 142px Arial, sans-serif"; x.fillText(text,256,186,461);
  x.fillStyle="#245043"; x.font=`800 29px ${FONT}`; x.fillText("MAPLE HARBOR",256,230);
  for(const a of [85,427]) for(const b of [30,223]) {
    x.fillStyle="#414849"; x.beginPath(); x.arc(a,b,8,0,Math.PI*2); x.fill();
    x.fillStyle="#9fabae"; x.fillRect(a-5,b-2,10,3);
  }
  x.restore();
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

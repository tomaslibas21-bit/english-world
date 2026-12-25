// The houses across the street, for their reflections in glass. Each gets four small elevations on one sheet.
// The very same openings, arches and signboards that were put in the walls tell us where to paint them.
import * as THREE from "three";
import { rng } from "../kit";
import { sheetOnce } from "../thrift";
import { PANES, SIGNS } from "./lists";
import { LOTS } from "./plan";

const across = 8, down = Math.ceil(LOTS.length * 4 / across);
const boxes = LOTS.map((b) => new THREE.Vector4(b.x, b.z, b.w / 2, b.d / 2));
let fronts: THREE.CanvasTexture | undefined;

export function acrossTheStreet() {
  if (!fronts) {
    const paper = document.createElement("canvas"), W = 160, H = 80;
    paper.width = W * across; paper.height = H * down;
    const g = paper.getContext("2d")!, r = rng(345);
    LOTS.forEach((b, i) => {
      for (const [j, face] of (["n", "s", "w", "e"] as const).entries()) {
        const side = j > 1, dir = j % 2 ? 1 : -1, w = side ? b.d : b.w, h = b.h, tile = 4 * i + j;
        const along = (x: number, z: number) => w / 2 + (side ? z - b.z : x - b.x);
        const here = ({ p: [x, , z], rot }: { p: number[]; rot: number }) =>
          dir * (side ? Math.sin(rot) : Math.cos(rot)) > 0.94 && along(x, z) > 0 && along(x, z) < w &&
          Math.abs(dir * (side ? x - b.x : z - b.z) - (side ? b.w : b.d) / 2) < 1.65;
        g.save(); g.translate((tile % across) * W, Math.floor(tile / across) * H + H);
        g.scale(W / w, -H / h); g.beginPath(); g.rect(0, 0, w, h); g.clip();
        g.fillStyle = b.wall; g.fillRect(0, 0, w, h);
        g.fillStyle = b.trim; g.fillRect(0, 0, w, 0.86); g.fillRect(0, h - 0.36, w, 0.36);
        if (b.id === "museum" && face === "s") {
          g.fillRect(0, 5.73, w, 0.16); g.fillRect(0, 9.46, w, 0.68);
          g.fillStyle = b.wall;
          for (let x = 0; x < w; x += 1.25) { g.fillRect(x, 9.46, 0.4, 0.37); g.fillRect(x + 0.4, 9.77, 0.4, 0.37); }
          for (let j = 1; j < 7; j++) { const x = j * w / 7; g.fillStyle = "#b49a7e"; g.fillRect(x - 0.46, 0, 0.81, 5.68); g.fillStyle = "#eedbbd"; g.fillRect(x - 0.26, 0.93, 0.65, 4.75); }
        }
        for (const q of PANES) if (here(q)) {
          const x = along(q.p[0], q.p[2]) - q.w / 2, y = q.p[1];
          g.save(); g.translate(x, y); g.beginPath();
          const a = q.h - q.top;
          g.moveTo(0, 0); g.lineTo(q.w, 0); g.lineTo(q.w, q.top);
          if (a > 0.02) g.ellipse(q.w / 2, q.top, q.w / 2, a, 0, 0, Math.PI);
          else g.lineTo(0, q.h);
          g.closePath(); g.lineWidth = 0.3; g.strokeStyle = "#ad947a"; g.stroke(); g.clip();
          const pane = g.createLinearGradient(0, 0, 0, q.h);
          pane.addColorStop(0, r() < 0.35 ? "#89654b" : "#413732"); pane.addColorStop(1, r() < 0.5 ? "#566165" : "#29282a");
          g.fillStyle = pane; g.fillRect(0, 0, q.w, q.h); g.fillStyle = "#342d28";
          for (let s = 1; s < q.mx; s++) g.fillRect(q.w * s / q.mx - 0.05, 0, 0.1, q.h);
          for (let s = 1; s <= q.my; s++) g.fillRect(0, q.top * s / q.my - 0.05, q.w, 0.1);
          g.restore(); g.fillStyle = "#ebd9b8"; g.fillRect(x - 0.13, y - 0.1, q.w + 0.26, 0.1);
        }
        if (b.face === face && b.awning) { g.fillStyle = b.awning; g.fillRect(0, 2.85, w, 0.35); }
        for (const q of SIGNS) if (q.w > 0.9 && here(q)) {
          const x = along(q.p[0], q.p[2]); g.fillStyle = q.bg; g.fillRect(x - q.w / 2, q.p[1] - q.h / 2, q.w, q.h);
          g.fillStyle = q.fg; g.globalAlpha = 0.46; g.fillRect(x - q.w * 0.34, q.p[1], q.w * 0.68, q.h * 0.13); g.globalAlpha = 1;
        }
        const shade = g.createLinearGradient(0, 0, 0, h);
        shade.addColorStop(0, "#36221a80"); shade.addColorStop(0.35, "#4a28231b"); shade.addColorStop(1, "#412a1f07");
        g.fillStyle = shade; g.fillRect(0, 0, w, h); g.restore();
      }
    });
    fronts = sheetOnce(new THREE.CanvasTexture(paper), () => { fronts = undefined; }); fronts.flipY = false; fronts.name = "real-reflected-walls";
  }
  return { uFronts: { value: fronts }, uLots: { value: boxes } };
}

// The town map gives the house. Meet its wall exactly, so the bars of a window stay still as one walks.
export const FRONTS = `uniform sampler2D uFronts; uniform vec4 uLots[${LOTS.length}];
vec3 front(int i, vec3 w, vec3 r, float height, float blur){
  vec4 b = uLots[i]; vec2 ray = r.xz + 1e-6, t = (b.xy - w.xz - sign(ray) * b.zw) / ray;
  vec3 p = w + r * max(t.x, t.y); bool side = t.x > t.y;
  float slot = float(i * 4) + (side ? (r.x > 0. ? 2. : 3.) : (r.z > 0. ? 0. : 1.));
  vec2 u = vec2(.5 + .5 * (side ? (p.z - b.y) / b.w : (p.x - b.x) / b.z), 1. - p.y / height);
  vec2 size = vec2(${across}., ${down}.), tile = vec2(mod(slot, size.x), floor(slot / size.x));
  vec3 c = textureLod(uFronts, (tile + clamp(u, .018, .982)) / size, clamp(log2(max(1., blur * 11.)), 0., 1.6)).rgb;
  return c * c; }`;

// Shared reading room. Local +Z is the open front of each chair, shelf and book.
import * as THREE from "three";
import { THEME } from "./theme";
import { papelPicadoWall } from "./papelPicado";
import { LIBRARY_COPY } from "../../content/library";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildCaseBooks, buildDisplayPiles, buildDisplayShelf, buildDisplayStands, type BookCloth } from "../library/bookPiles";
import { libraryExtras } from "../library/tier";
import { mountLibraryJackets } from "../library/jackets";
import { chamferBox, hummingbirdShapes } from "./shapes";
import { colourMerge, type Colliders } from "./util";

export const LIBRARY_DISPLAY = { x: -2.58, z: -4.15, w: 5.4, d: 1.08, approach: { x: -2.58, z: -2.65 } };
export const LIBRARY_VIEW = {
  look: [0.2, 1.2, 0.15] as const, pitch: 0.74, distance: 15.2, halfWidth: 7.1,
  portrait: THEME.mexican ? {
    look: [-1.05, 1.2, -0.48] as const, pitch: 0.74, distance: 12.5, halfWidth: 3.88,
    wideAtX: [0.12, 1.27] as const, // Ease back to the full room before the chair aisle.
  } : undefined,
  display: THEME.mexican ? {
    approach: LIBRARY_DISPLAY.approach, span: LIBRARY_DISPLAY.w,
    look: [LIBRARY_DISPLAY.x, 1.16, LIBRARY_DISPLAY.z + 0.48] as const,
    pitch: Math.PI / 3, distance: 3.15, halfWidth: 3.57,
    portrait: {
      look: [LIBRARY_DISPLAY.x, 1.0, LIBRARY_DISPLAY.z + 0.36] as const,
      // b21: a front view from behind the reader (Claude tuned 56°/4.0 m on the 390×844 build; 104° looked back upside down)
      pitch: 56 * Math.PI / 180, distance: 4.0, halfWidth: 1.15, halfHeight: 1.84,
    },
  } : undefined,
};

export type LibraryAction = "browse" | "sit";
/** How far forward of the armchair's middle the reader sits (m), and how far they lean back into it (radians). */
const SIT_FORWARD = 0.18;
export const READER_RECLINE = 0.3;
function readingChair(x: number, z: number, rot: number, tableX: number, tableZ: number) {
  return { x, z, rot, seatY: 0.55, tableX, tableZ,
    // (where the reader sits: forward of the chair's middle, so the knees come over the cushion's front edge and the
    // shins hang in front of it, not through the deep armchair; owner, 27 Nov 2026)
    sit: { x: x + SIT_FORWARD * Math.sin(rot), z: z + SIT_FORWARD * Math.cos(rot) },
    approach: { x: x + 1.8 * Math.sin(rot), z: z + 1.8 * Math.cos(rot) } };
}
export const LIBRARY_CHAIRS = [
  readingChair(2.7, -1.6, -0.82, 3.98, -2.25),
  readingChair(4.1, 1.1, -1.95, 4.72, 2.33),
];
export const LIBRARY_PANEL = THEME.mexican ? {
  x: LIBRARY_CHAIRS[0].x + 0.5, y: 2.8, z: -4.96, w: 2.4, h: 1.2,
} : undefined;
export const LIBRARY_STOPS = [
  { id: "display", action: "browse", chairIndex: undefined, approach: LIBRARY_DISPLAY.approach, ...LIBRARY_COPY.browse },
  ...LIBRARY_CHAIRS.map(({ approach }, i) => ({
    id: "chair-" + i, action: "sit" as const, chairIndex: i, approach, ...LIBRARY_COPY.sit,
  })),
] satisfies { id: string; action: LibraryAction; chairIndex?: number; approach: { x: number; z: number }; label: string; lt: string }[];

type Pieces = [THREE.BufferGeometry, THREE.ColorRepresentation][];
const { shelf: SHELF, endGrain: END_GRAIN, upholstery } = THEME.library;
const WALNUT = "#684934", BRASS = "#bc9757";
const CLOTH: BookCloth = THEME.mexican ? {
  bindings: [THEME.library.fascia, THEME.library.surround, THEME.library.lettering, upholstery.seat, upholstery.arm],
  pages: THEME.library.lettering, warmPages: "#ffe6b2", ribbon: THEME.library.surround,
} : {
  bindings: ["#35485b", "#85473e", "#7b8364", "#b78960", "#536b72", "#745563", "#9e7b52", "#3b5255"],
  pages: "#eee0c2", warmPages: "#f8e6bf", ribbon: "#a44836",
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// Joinery is modelled in the case's local coordinates, then baked in world space.
function joinery(parts: Pieces, x: number, z: number, rot = 0) {
  const add = (g: THREE.BufferGeometry, color: string) => parts.push([g.rotateY(rot).translate(x, 0, z), color]);
  return { add, board: (w: number, h: number, d: number, u: number, y: number, v: number, color: string) =>
    add(box(w, h, d, u, y, v), color) };
}

function bookcase(parts: Pieces, col: Colliders, z: number, seed: number, extras: boolean) {
  const x = -5.57, w = 2.94;
  const c = joinery(parts, x, z, Math.PI / 2);
  c.board(w, 1.72, 0.08, 0, 1.01, -0.29, WALNUT);
  c.board(w - 0.12, 0.16, 0.52, 0, 0.08, -0.02, WALNUT);
  for (const side of [-1, 1]) c.board(0.1, 1.77, 0.64, side * (w / 2 - 0.05), 1.02, 0, END_GRAIN);
  for (let row = 0; row < 3; row++) {
    const y = 0.2 + row * 0.56;
    c.board(w - 0.2, 0.08, 0.59, 0, y, 0, SHELF);
    buildCaseBooks(c.add, CLOTH.bindings, w, row, y + 0.04, seed + 5 * row, extras);
  }
  c.board(w + 0.08, 0.11, 0.71, 0, 1.94, 0.015, SHELF);
  col.addBox(x, z, 0.71, w + 0.08);
}

function display(parts: Pieces, layers: THREE.BufferGeometry[], col: Colliders, extras: boolean) {
  const { x, z, w, d } = LIBRARY_DISPLAY, c = joinery(parts, x, z);
  for (const side of [-1, 1]) {
    c.board(0.13, 0.97, d - 0.14, side * (w / 2 - 0.13), 0.485, 0, END_GRAIN);
    c.board(w - 0.22, 0.19, 0.07, 0, 0.87, side * (d / 2 - 0.11), END_GRAIN);
  }
  c.board(w, 0.11, d, 0, 1.005, 0, SHELF);
  c.board(w - 0.28, 0.1, d - 0.16, 0, 0.23, 0, SHELF);
  buildDisplayShelf(c.add, CLOTH.bindings, 0.28);
  const addLayer = (layer: THREE.BufferGeometry) => { layers.push(layer.translate(x, 0, z)); };
  buildDisplayPiles(c.add, addLayer, CLOTH, extras);
  buildDisplayStands(c.add, addLayer, CLOTH, END_GRAIN);
  col.addBox(x, z, w, d);
}

function armchair(parts: Pieces, col: Colliders, chair: typeof LIBRARY_CHAIRS[number]) {
  const { x, z, rot, seatY } = chair, c = joinery(parts, x, z, rot);
  const cushion = (w: number, h: number, d: number, u: number, y: number, v: number, tilt: number, color: string) =>
    c.add(chamferBox(w, h, d, 0.085).rotateX(tilt).translate(u, y, v), color);
  for (const u of [-0.48, 0.48]) for (const v of [-0.42, 0.44])
    c.add(new THREE.CylinderGeometry(0.079, 0.052, 0.24, 6).translate(u, 0.145, v), WALNUT);
  cushion(1.28, 0.26, 1.18, 0, 0.3, 0, 0, upholstery.base);
  cushion(0.91, 0.18, 0.95, 0, seatY - 0.09, 0.085, 0, upholstery.seat);
  cushion(1.22, 0.96, 0.26, 0, 0.83, -0.48, -0.14, upholstery.back);
  cushion(0.92, 0.68, 0.19, 0, 0.89, -0.34, -0.14, upholstery.cushion);
  for (const side of [-1, 1]) cushion(0.21, 0.43, 1.07, side * 0.541, 0.565, 0, -0.045, upholstery.arm);
  // A turned seam along the front edge of the loose seat.
  c.board(0.74, 0.014, 0.012, 0, seatY - 0.08, 0.562, upholstery.seam);
  if (THEME.mexican) {
    // Warp and weft on the sloping back, baked into the same mesh as the upholstery.
    const yarn = (w: number, h: number, u: number, v: number, depth: number, color: string) =>
      c.add(box(w, h, 0.008, u, v, depth).rotateX(-0.14).translate(0, 0.89, -0.34), color);
    for (let i = -5; i <= 5; i++) yarn(0.019, 0.53, i * 0.068, 0, 0.097, upholstery.arm);
    for (let i = -3; i <= 3; i++) yarn(0.72, 0.015, 0, i * 0.072, 0.104, upholstery.seam);
  }
  col.addCircle(x, z, 0.76);
}

function readingLamp(parts: Pieces, lights: Pieces, col: Colliders, x: number, z: number) {
  const c = joinery(parts, x, z);
  const turned = (r1: number, r2: number, h: number, y: number, color: string) =>
    c.add(new THREE.CylinderGeometry(r1, r2, h, 12).translate(0, y, 0), color);
  turned(0.29, 0.35, 0.09, 0.075, WALNUT);
  turned(0.12, 0.17, 0.52, 0.38, END_GRAIN);
  turned(0.46, 0.43, 0.1, 0.69, SHELF);
  turned(0.21, 0.24, 0.065, 0.776, "#65513a");
  turned(0.055, 0.1, 0.24, 0.925, BRASS);
  turned(0.035, 0.042, 0.49, 1.28, BRASS);
  const shade = new THREE.CylinderGeometry(0.235, 0.438, 0.47, 12, 1, true).translate(x, 1.67, z);
  lights.push([shade, THEME.library.shade]);
  lights.push([new THREE.CircleGeometry(0.429, 12).rotateX(Math.PI / 2).translate(x, 1.442, z), "#fff1bf"]);
  turned(0.44, 0.443, 0.027, 1.437, "#ad8755");
  turned(0.237, 0.245, 0.023, 1.908, "#b4925e");
  turned(0.04, 0.052, 0.07, 1.951, BRASS);
  col.addCircle(x, z, 0.46);
}

// The rug carries both lamplight pools in its vertex colours. No transparent discs or per-frame lights.
function woolRug() {
  const w = 5.02, d = 6.32;
  const grid = new THREE.PlaneGeometry(w, d, 22, 28).rotateX(-Math.PI / 2).translate(3.12, 0.021, 0.06);
  const p = grid.attributes.position, colors = [], wool = new THREE.Color(), amber = new THREE.Color("#e8be82");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const edge = Math.min(w / 2 - Math.abs(x - 3.12), d / 2 - Math.abs(z - 0.06));
    wool.set(edge < 0.06 ? "#826554" : edge < 0.24 ? "#ae7b62" : edge < 0.48 ? "#d4b38a" : "#ba9e7e");
    wool.multiplyScalar(i % 2 ? 1 : 0.976);
    for (const { tableX, tableZ } of LIBRARY_CHAIRS)
      wool.lerp(amber, 0.81 * Math.exp(-((x - tableX) ** 2 + (z - tableZ) ** 2) / 1.35));
    colors.push(wool.r, wool.g, wool.b);
  }
  grid.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  grid.deleteAttribute("uv");
  const rug = grid.toNonIndexed(); grid.dispose();
  return rug;
}

function sashWindow(parts: Pieces) {
  // A broad fanlight above two divided sashes, set into the ivory back wall.
  const c = joinery(parts, 2.65, -4.96);
  const arch = (radius: number, rise: number, v: number, color: string) =>
    c.add(new THREE.CircleGeometry(1, 16, 0, Math.PI).scale(radius, rise, 1).translate(0, 2.95, v), color);
  c.board(3.52, 1.42, 0.12, 0, 2.24, 0.04, END_GRAIN);
  arch(1.76, 0.91, 0.094, END_GRAIN);
  arch(1.64, 0.78, 0.106, "#c2d5cc");
  for (const side of [-1, 1]) {
    c.board(1.57, 1.23, 0.045, side * 0.832, 2.25, 0.09, "#c2d5cc");
    c.board(1.57, 0.34, 0.022, side * 0.832, 1.81, 0.115, "#95b2ad");
    c.board(1.58, 0.045, 0.039, side * 0.832, 2.31, 0.144, "#ebdec5");
    c.board(0.047, 1.24, 0.042, side * 0.832, 2.25, 0.144, "#ebdec5");
    c.add(box(0.05, 1.12, 0.03, 0, 0, 0).rotateZ(side * 1.02).translate(-side * 0.47, 3.23, 0.135), "#ebdec5");
  }
  c.board(3.52, 0.09, 0.15, 0, 2.95, 0.12, SHELF);
  c.board(3.73, 0.115, 0.31, 0, 1.53, 0.12, SHELF);
}

function hummingbirdPanel(parts: Pieces, mural: NonNullable<typeof LIBRARY_PANEL>) {
  const panel = joinery(parts, mural.x, mural.z);
  const { fascia: teal, lettering: cream } = THEME.library;
  panel.board(mural.w, mural.h, 0.06, 0, mural.y, 0, teal);
  // A glazed cream field inside the teal rim. The grout crosses the bird as well as the field.
  const face = (w: number, h: number, x: number, y: number, depth: number, color: string) =>
    panel.add(new THREE.PlaneGeometry(w, h).translate(x, y, depth), color);
  face(2.32, 1.12, 0, 2.8, 0.032, cream);
  for (const shape of hummingbirdShapes()) {
    panel.add(new THREE.ShapeGeometry(shape, 10).scale(1.34, 1.04, 1).translate(-0.08, 2.86, 0.036), teal);
  }
  for (let i = -2; i <= 2; i++) face(0.012, 1.2, i * 0.4, 2.8, 0.04, "#c9bfa1");
  for (const y of [2.6, 3]) face(2.4, 0.012, 0, y, 0.042, "#c9bfa1");
}

export function furnishLibrary({ g, col }: { g: THREE.Group; col: Colliders }) {
  const parts: Pieces = [], lights: Pieces = [], layers: THREE.BufferGeometry[] = [];
  const extras = libraryExtras();
  bookcase(parts, col, -2.2, 2, extras);
  bookcase(parts, col, 0.98, 11, extras);
  display(parts, layers, col, extras);
  if (THEME.mexican) {
    if (LIBRARY_PANEL) hummingbirdPanel(parts, LIBRARY_PANEL);
    papelPicadoWall({ add: (g, color) => parts.push([g.translate(LIBRARY_DISPLAY.x, 0, 0), color]) },
      LIBRARY_DISPLAY.w + 1, 3.65, -4.90, 1);
    // A row of inset diamonds marks the threshold just inside the exit mat.
    const tiles = joinery(parts, 0, 3.86);
    tiles.board(4.2, 0.022, 0.24, 0, 0.013, 0, "#f4dfb3");
    for (let i = -9; i <= 9; i++) {
      tiles.add(box(0.115, 0.008, 0.115, 0, 0, 0).rotateY(Math.PI / 4).translate(i * 0.215, 0.03, 0),
        i % 2 ? THEME.library.fascia : THEME.library.surround);
    }
  } else sashWindow(parts);
  for (const chair of LIBRARY_CHAIRS) {
    armchair(parts, col, chair);
    readingLamp(parts, lights, col, chair.tableX, chair.tableZ);
  }
  const geometry = [colourMerge(parts), ...layers];
  if (!THEME.mexican) geometry.push(woolRug());
  const furniture = mergeGeometries(geometry, false)!;
  for (const piece of geometry) piece.dispose();
  const solid = new THREE.Mesh(furniture, new THREE.MeshLambertMaterial({ vertexColors: true }));
  solid.receiveShadow = true;
  solid.geometry.name = solid.material.name = solid.name = "library-furniture";
  const lamps = new THREE.Mesh(colourMerge(lights), new THREE.MeshLambertMaterial({
    vertexColors: true, emissive: "#b57a38", emissiveIntensity: 0.75,
  }));
  lamps.geometry.name = lamps.material.name = lamps.name = "library-lamps";
  g.add(solid, lamps);
  if (THEME.mexican) {
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.65, 36).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { warmth: { value: new THREE.Color("#ffbd59") }, strength: { value: 0 } },
      vertexShader: `
        varying vec2 vDisc;
        void main() {
          vDisc = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 warmth;
        uniform float strength;
        varying vec2 vDisc;
        void main() {
          float alpha = 0.76 * strength * (1.0 - smoothstep(0.28, 1.0, length(vDisc)));
          gl_FragColor = vec4(warmth, alpha);
          #include <colorspace_fragment>
        }`,
    }));
    glow.name = glow.geometry.name = glow.material.name = "library-chair-glow";
    glow.visible = false;
    g.add(glow);
  }
}

export function mountLibraryCovers(group: THREE.Group) {
  return mountLibraryJackets(group, LIBRARY_DISPLAY);
}

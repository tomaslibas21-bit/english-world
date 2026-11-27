import { BoxGeometry, BufferAttribute, Color, Float32BufferAttribute, type BufferGeometry } from "three";

type AddBookPart = (geometry: BufferGeometry, color: string) => void;

export interface BookCloth {
  bindings: readonly string[];
  pages: string;
  warmPages: string;
  ribbon: string;
}

const TABLE_TOP = 1.06;
const PILES = [
  { x: -2.20, z: -0.12, count: 4, turn: -0.07 },
  { x: -1.81, z: 0.12, count: 6, turn: 0.09 },
  { x: -1.05, z: -0.12, count: 3, turn: -0.06 },
  { x: -0.32, z: 0.16, count: 6, turn: 0.07 },
  { x: 0.30, z: 0.16, count: 4, turn: -0.09 },
  { x: 0.96, z: -0.12, count: 5, turn: 0.06 },
  { x: 1.77, z: 0.12, count: 6, turn: -0.08 },
  { x: 2.18, z: -0.12, count: 4, turn: 0.09 },
] as const;

function flatBook(pile: number, layer: number) {
  const seed = pile * 7 + layer;
  return { width: 0.202 + seed % 5 * 0.004, length: 0.282 + seed % 5 * 0.004, thickness: 0.036 + seed % 5 * 0.002 };
}

function pileBook(index: number, layer: number) {
  const pile = PILES[index], isTop = layer === pile.count - 1;
  let bottom = TABLE_TOP;
  for (let i = 0; i < layer; i++) bottom += flatBook(index, i).thickness;
  const size = flatBook(index, layer);
  return {
    ...size, x: pile.x + (isTop ? 0 : (layer % 3 - 1) * 0.008), z: pile.z - (isTop ? 0 : layer % 2 * 0.008),
    bottom, top: bottom + size.thickness, angle: isTop ? pile.turn : 0,
  };
}

const JACKET_TILT = -35 * Math.PI / 180;
const JACKET_THICKNESS = 0.034;
const STAND_FOOT_HEIGHT = 0.029;
const STAND_FOOT_BACK = -0.194;
const STAND_FOOT_FRONT = 0.022;

export const DISPLAY_JACKETS = [3, 4].map((index) => {
  const pile = pileBook(index, PILES[index].count - 1);
  return {
    width: 0.30, height: 0.44, x: pile.x, y: pile.top + 0.04, z: pile.z + 0.072,
    tilt: JACKET_TILT, pileTop: pile.top, binding: index * 3 + PILES[index].count - 1,
  };
});

/** Transforms from the upright front of the book, with its lower edge at y = 0. */
export function poseDisplayJacket(geometry: BufferGeometry, book: typeof DISPLAY_JACKETS[number]) {
  return geometry.rotateX(book.tilt).translate(book.x, book.y, book.z);
}

function omitFaces(box: BoxGeometry, ...faces: number[]) {
  // Three lists six indices per face, in +X, -X, +Y, -Y, +Z, -Z order.
  const indices = box.index!.array.filter((_, i) => !faces.includes(Math.floor(i / 6)));
  box.setIndex(new BufferAttribute(indices, 1));
  box.clearGroups();
  return box;
}

function colouredBook(width: number, thickness: number, length: number, spine: number, binding: string, pages: string) {
  const box = new BoxGeometry(width, thickness, length);
  const cloth = new Color(binding), ivory = new Color(pages);
  const shadedEdge = ivory.clone().lerp(cloth, 0.38);
  const positions = box.attributes.position, colors = [];
  for (let i = 0; i < positions.count; i++) {
    const face = Math.floor(i / 4);
    const color = face === spine || face === 2 || face === 3 ? cloth : positions.getY(i) > 0 ? ivory : shadedEdge;
    colors.push(color.r, color.g, color.b);
  }
  box.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const baked = box.toNonIndexed();
  box.dispose();
  baked.deleteAttribute("uv");
  baked.clearGroups();
  return baked;
}

export function buildDisplayPiles(add: AddBookPart, addLayer: (geometry: BufferGeometry) => void, cloth: BookCloth, extras: boolean) {
  PILES.forEach(({ count }, index) => {
    const spine = index % 2 ? 1 : -1;
    for (let layer = 0; layer < count; layer++) {
      const { width, length, thickness, x, z, bottom, top, angle } = pileBook(index, layer);
      const binding = cloth.bindings[(index * 3 + layer) % cloth.bindings.length];
      if (layer < count - 1) {
        addLayer(colouredBook(width, thickness, length, spine > 0 ? 0 : 1, binding, cloth.pages)
          .translate(x, bottom + thickness / 2, z));
        continue;
      }

      const board = 0.0035, back = 0.008, pageHeight = thickness - 2 * board;
      const box = (w: number, h: number, d: number, u: number, y: number, v: number, color: string, ...covered: number[]) => {
        const geometry = new BoxGeometry(w, h, d);
        if (covered.length) omitFaces(geometry, ...covered);
        add(geometry.translate(u, y, v).rotateY(angle).translate(x, 0, z), color);
      };

      box(width, board, length, 0, bottom + board / 2, 0, binding);
      box(width, board, length, 0, top - board / 2, 0, binding);
      box(back, pageHeight, length, spine * (width - back) / 2, bottom + thickness / 2, 0, binding, spine > 0 ? 1 : 0, 2, 3);
      const warm = extras ? 0.005 : 0;
      const pages = width - back - 0.004;
      const inner = spine > 0 ? 0 : 1;
      box(pages, pageHeight - warm, length - 0.008, -spine * 0.002, bottom + board + (pageHeight - warm) / 2,
        0, cloth.pages, inner, 2, 3);
      if (warm) box(pages, warm, length - 0.008, -spine * 0.002, top - board - warm / 2, 0, cloth.warmPages, inner, 2, 3);
      if (extras && (index === 1 || index === 6)) {
        box(0.014, 0.002, 0.047, 0.035, bottom + thickness / 2, length / 2 + 0.012, cloth.ribbon);
      }
    }
  });
}

export function buildDisplayStands(add: AddBookPart, addLayer: (geometry: BufferGeometry) => void, cloth: BookCloth, wood: string) {
  for (const book of DISPLAY_JACKETS) {
    const binding = cloth.bindings[book.binding % cloth.bindings.length];
    const copy = colouredBook(book.width, JACKET_THICKNESS, book.height, 1, binding, cloth.pages);
    addLayer(poseDisplayJacket(copy.rotateX(Math.PI / 2).translate(0, book.height / 2, -JACKET_THICKNESS / 2), book));

    // A low foot supports the binding. A short diagonal brace meets the rear cover.
    const footTop = book.pileTop + STAND_FOOT_HEIGHT;
    add(new BoxGeometry(0.188, STAND_FOOT_HEIGHT, STAND_FOOT_FRONT - STAND_FOOT_BACK)
      .translate(book.x, book.pileTop + STAND_FOOT_HEIGHT / 2, book.z + (STAND_FOOT_FRONT + STAND_FOOT_BACK) / 2), wood);

    const sin = Math.sin(book.tilt), cos = Math.cos(book.tilt);
    const contact = book.height * 0.51, heelZ = book.z + STAND_FOOT_BACK + 0.025;
    const contactY = book.y + contact * cos + JACKET_THICKNESS * sin;
    const contactZ = book.z + contact * sin - JACKET_THICKNESS * cos;
    const rise = contactY - footTop, run = contactZ - heelZ;
    add(new BoxGeometry(0.124, Math.hypot(rise, run), 0.018).rotateX(Math.atan2(run, rise))
      .translate(book.x, (footTop + contactY) / 2, (heelZ + contactZ) / 2), wood);
  }
}

function shelveVolumes(add: AddBookPart, bindings: readonly string[], count: number,
  start: number, span: number, y: number, face: number, seed: number) {
  const widths = Array.from({ length: count }, (_, i) => 0.063 + (seed + i) % 5 * 0.017);
  const gap = 0.004;
  const scale = (span - gap * (count - 1)) / widths.reduce((total, w) => total + w, 0);
  let x = start;
  for (let i = 0; i < count; i++) {
    const n = seed + i;
    const w = widths[i] * scale, h = 0.22 + n % 8 * 0.02, d = 0.15 + n % 4 * 0.014;
    add(omitFaces(new BoxGeometry(w, h, d), 3).translate(x + w / 2, y + h / 2, face - d / 2 + n % 4 * 0.008),
      bindings[n % bindings.length]);
    x += w + gap;
  }
}

export function buildDisplayShelf(add: AddBookPart, bindings: readonly string[], y: number) {
  for (let run = 0; run < 3; run++) {
    shelveVolumes(add, bindings, 12, -2.24 + run * 1.57, 1.34, y, 0.32, 5 + run * 12);
  }
}

export function buildCaseBooks(add: AddBookPart, bindings: readonly string[], width: number, row: number, y: number,
  seed: number, extras: boolean) {
  const total = width * 0.69, gap = row === 1 ? 0.34 : 0.23;
  let x = -total / 2 - gap;
  for (const [run, count] of [8, 7, 5].entries()) {
    const span = total * count / 20;
    shelveVolumes(add, bindings, count, x, span, y, 0.2, seed);
    x += span;
    if (row === 1 && run === 0) {
      let bottom = y;
      for (let i = 0; i < 3; i++) {
        const h = 0.031 + i * 0.004;
        add(new BoxGeometry(0.28 - i * 0.02, h, 0.19 - i * 0.008)
          .translate(x + gap / 2 + i * 0.011, bottom + h / 2, 0.07), bindings[(seed + i) % bindings.length]);
        bottom += h;
      }
    }
    if (extras && run === 1) shelveVolumes(add, bindings, 1, x + (gap - 0.07) / 2, 0.07, y, 0.2, seed + count);
    seed += count;
    x += gap;
  }
}

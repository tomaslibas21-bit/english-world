import { BoxGeometry, type BufferGeometry } from "three";

type AddBookPart = (geometry: BufferGeometry, color: string) => void;

export interface BookCloth {
  bindings: readonly string[];
  pages: string;
  warmPages: string;
  ribbon: string;
}

const TABLE_TOP = 1.06;
const PILES = [
  { x: -1.2, z: -0.11, count: 3, turn: -0.07 },
  { x: -0.43, z: 0.12, count: 5, turn: 0.07 },
  { x: 0.42, z: 0.16, count: 2, turn: -0.09 },
  { x: 1.2, z: -0.06, count: 4, turn: 0.06 },
] as const;

function flatBook(pile: number, layer: number) {
  const seed = pile * 5 + layer;
  return { width: 0.164 + seed % 5 * 0.008, length: 0.238 + seed % 6 * 0.01, thickness: 0.03 + seed % 4 * 0.004 };
}

function pileBook(index: number, layer: number) {
  const pile = PILES[index];
  let bottom = TABLE_TOP;
  for (let i = 0; i < layer; i++) bottom += flatBook(index, i).thickness;
  const size = flatBook(index, layer);
  return {
    ...size, x: pile.x + (layer % 3 - 1) * 0.006, z: pile.z - (layer % 2) * 0.006,
    bottom, top: bottom + size.thickness,
    angle: layer === pile.count - 1 ? pile.turn : 0,
  };
}

export const DISPLAY_JACKETS = [1, 2].map((i) => pileBook(i, PILES[i].count - 1));

export function buildDisplayPiles(add: AddBookPart, cloth: BookCloth, extras: boolean) {
  PILES.forEach(({ count }, index) => {
    for (let layer = 0; layer < count; layer++) {
      const { width, length, thickness, x, z, bottom, top, angle } = pileBook(index, layer);
      const binding = cloth.bindings[(index * 3 + layer) % cloth.bindings.length];
      const spine = index % 2 ? 1 : -1;
      const board = 0.0035, back = 0.008, pageHeight = thickness - 2 * board;
      const box = (w: number, h: number, d: number, u: number, y: number, v: number, color: string) =>
        add(new BoxGeometry(w, h, d).translate(u, y, v).rotateY(angle).translate(x, 0, z), color);

      box(width, board, length, 0, bottom + board / 2, 0, binding);
      box(width, board, length, 0, top - board / 2, 0, binding);
      box(back, pageHeight, length, spine * (width - back) / 2, bottom + thickness / 2, 0, binding);
      const warm = extras && layer === count - 1 ? 0.005 : 0;
      const pages = width - back - 0.004;
      box(pages, pageHeight - warm, length - 0.008, -spine * 0.002, bottom + board + (pageHeight - warm) / 2, 0, cloth.pages);
      if (warm) box(pages, warm, length - 0.008, -spine * 0.002, top - board - warm / 2, 0, cloth.warmPages);
      if (extras && layer === count - 1 && (index === 0 || index === 3)) {
        box(0.014, 0.002, 0.047, 0.035, bottom + thickness / 2, length / 2 + 0.012, cloth.ribbon);
      }
    }
  });
}

export function shelveVolumes(add: AddBookPart, bindings: readonly string[], count: number,
  start: number, y: number, face: number, seed: number) {
  let x = start;
  for (let i = 0; i < count; i++) {
    const n = seed + i;
    const w = 0.047 + n % 5 * 0.013, h = 0.22 + n % 8 * 0.02, d = 0.15 + n % 4 * 0.014;
    add(new BoxGeometry(w, h, d).translate(x + w / 2, y + h / 2, face - d / 2 + n % 4 * 0.008),
      bindings[n % bindings.length]);
    x += w + 0.012;
  }
}

export function buildCaseBooks(add: AddBookPart, bindings: readonly string[], row: number, y: number,
  seed: number, extras: boolean) {
  shelveVolumes(add, bindings, 5, -1.2, y, 0.21, seed);
  shelveVolumes(add, bindings, 3, 0.13, y, 0.2, seed + 5);
  if (extras) shelveVolumes(add, bindings, 1, -0.71, y, 0.2, seed + 8);
  if (row === 1) {
    let bottom = y;
    for (let i = 0; i < 3; i++) {
      const h = 0.031 + i * 0.004;
      add(new BoxGeometry(0.28 - i * 0.02, h, 0.19 - i * 0.008)
        .translate(0.99 + i * 0.011, bottom + h / 2, 0.07), bindings[(seed + i) % bindings.length]);
      bottom += h;
    }
  }
}

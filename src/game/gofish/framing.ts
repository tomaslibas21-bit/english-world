import { MathUtils, PerspectiveCamera, Vector3 } from "three";

export const DINING = { x: 1.5, z: -1.5, surface: 0.79, width: 2.6, depth: 1.2 };
export const TABLETOP_CORNERS = [-0.5, 0.5].flatMap((x) => [-0.5, 0.5].map((z) =>
  new Vector3(DINING.x + x * DINING.width, DINING.surface, DINING.z + z * DINING.depth)));
export const DINNER_PROPS = "dans-house-dinner-props";
export const DINING_SEATS = {
  dan: { x: 0.83, z: -2.43, rot: 0.16 },
  nora: { x: 2.17, z: -2.43, rot: -0.16 },
  learner: { x: 1.5, z: -0.54, rot: Math.PI },
  spare: { x: -0.19, z: -1.5, rot: Math.PI / 2 },
};
export const GOFISH_PROMPT = { x: 1.5, z: 0.25, rot: Math.PI };
export const SEAT_HEIGHT = 0.5;

export function diningShot(phone = false) {
  return {
    pos: new Vector3(DINING.x, phone ? 2.18 : 2.43, DINING.z + 3.1),
    look: new Vector3(DINING.x, 1.14, DINING.z),
  };
}

export function hostBounds(face: Vector3) {
  // Budget for shoulders, hair and the depth of the head as the hosts look around.
  return [-0.44, 0.44].flatMap((x) => [DINING.surface, face.y + 0.33].flatMap((y) =>
    [-0.34, 0.23].map((z) => new Vector3(face.x + x, y, face.z + z))));
}

export function diningArea(width: number, height: number, scale: number) {
  const side = width > height && height <= 560;
  const narrow = width < 600;
  const compact = narrow && height <= 700;
  const extra = Math.max(0, scale - 1);
  const left = side ? 10 : 0;
  // The landscape hand sits in the right column. Portrait reserves space for both hand rows.
  const right = side ? left + (width - 30) / 2.05 : width;
  const cueHeight = side ? 156 : compact ? 194 : narrow ? 178 : 144;
  const handHeight = side ? 60 : compact ? 280 : narrow ? 296 : 240;
  const top = cueHeight + (narrow && !side ? 70 : 55) * extra;
  const bottom = height - handHeight - (side ? 0 : 38 * extra);
  return { left, right, top: Math.min(top, bottom - 64), bottom, side };
}

type View = { zoom: number; x: number; y: number };
function fitDiningView(camera: PerspectiveCamera, width: number, height: number,
  free: ReturnType<typeof diningArea>, points: readonly Vector3[]): View {
  camera.zoom = 1;
  camera.aspect = width / height;
  camera.clearViewOffset();
  camera.updateMatrixWorld();
  const map = points.map((v) => v.clone().project(camera));
  const x = map.map((v) => v.x), y = map.map((v) => v.y);
  const left = Math.min(...x), right = Math.max(...x), low = Math.min(...y), high = Math.max(...y);
  const freeWidth = free.right - free.left;
  // The side column already has an outer gutter. Use its width for the table.
  const sideMargin = freeWidth < width ? 8 : Math.min(48, freeWidth * 0.1);
  const fittedZoom = Math.min(
    (freeWidth - 2 * sideMargin) / ((right - left) * width / 2),
    Math.max(32, free.bottom - free.top - 24) / ((high - low) * height / 2));
  const zoom = freeWidth < width ? fittedZoom : Math.min(1.25, fittedZoom);
  return {
    zoom, x: (width - free.left - free.right) / (2 * width) + (left + right) * zoom / 4,
    y: (height - free.top - free.bottom) / (2 * height) - (high + low) * zoom / 4,
  };
}

/** Cue length, chosen actions, and cards in hand all share this projection. */
export class DiningFrame {
  private width = 0;
  private height = 0;
  private scale = 0;
  private from?: View;
  private to?: View;
  private current?: View;
  private elapsed = 0;

  constructor(private readonly table: readonly Vector3[], private readonly wideTable: readonly Vector3[]) {}

  update(camera: PerspectiveCamera, width: number, height: number, scale: number, dt: number, still: boolean) {
    const area = diningArea(width, height, scale);
    if (width !== this.width || height !== this.height || scale !== this.scale) {
      this.width = width;
      this.height = height;
      this.scale = scale;
      this.to = fitDiningView(camera, width, height, area, area.side ? this.wideTable : this.table);
      this.from = this.current;
      this.elapsed = 0;
    }
    const to = this.to!;
    const t = still || !this.from ? 1 : MathUtils.smoothstep(this.elapsed += dt, 0, 0.22);
    if (this.current !== to || !camera.view?.enabled) {
      const from = this.from ?? to;
      this.current = t === 1 ? to : {
        zoom: MathUtils.lerp(from.zoom, to.zoom, t),
        x: MathUtils.lerp(from.x, to.x, t),
        y: MathUtils.lerp(from.y, to.y, t),
      };
      camera.zoom = this.current.zoom;
      camera.setViewOffset(width, height, this.current.x * width, this.current.y * height, width, height);
    }
    return area;
  }
}

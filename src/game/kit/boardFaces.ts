import { MathUtils, Matrix4, Vector4, type Camera } from "three";
import type { GatePreview } from "../road/pacer";

export const FACE_WIDTH = 128;
export const FACE_SIZES = { road: [3.8, 2.3, 0.47], sea: [6.144, 2.65, 0.25] } as const;
export type FaceMode = keyof typeof FACE_SIZES;
export const faceHeight = (mode: FaceMode) => FACE_WIDTH * FACE_SIZES[mode][1] / FACE_SIZES[mode][0];
export const WIDE_BOARD_VIEW = 900;
export const BOARD_FONT = "Nunito";
export const preloadBoardFont = (options: readonly string[]) =>
  globalThis.document?.fonts?.load(`800 32px "${BOARD_FONT}"`, options.join(" ")).catch(() => []);

let nextId = 0;
export const boardId = () => ++nextId;

export type BoardFace = { lane: number; world: Matrix4; opacity: number; interactive?: boolean };
export type GatePresentation = {
  preview?: { id: number; clock: GatePreview; canChoose: boolean };
  passing?: { id: number; faces: readonly BoardFace[] };
};
type Point = { x: number; y: number };
type Rect = { left: number; top: number; width: number; height: number };
type PreviewLayout = { headerBottom: number; cue?: Rect };

function overlapsCue(points: readonly Point[], cue: Rect) {
  return !points.every(({ x }) => x <= cue.left) && !points.every(({ x }) => x >= cue.left + cue.width)
    && !points.every(({ y }) => y <= cue.top) && !points.every(({ y }) => y >= cue.top + cue.height);
}

const makeQuad = () => Array.from({ length: 5 }, () => ({ x: 0, y: 0 }));
const probes = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]];
const clip = new Vector4();
const toClip = new Matrix4();
const plane = new Matrix4();

function project(mode: FaceMode, face: BoardFace, viewProjection: Matrix4, width: number, height: number, points: Point[]) {
  const [w, h, z] = FACE_SIZES[mode];
  const localHeight = faceHeight(mode);
  plane.set(w / FACE_WIDTH, 0, 0, -w / 2, 0, -h / localHeight, 0, h / 2, 0, 0, 1, z, 0, 0, 0, 1);
  toClip.multiplyMatrices(viewProjection, face.world).multiply(plane);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < probes.length; i++) {
    const [u, v] = probes[i];
    clip.set(u * FACE_WIDTH, v * localHeight, 0, 1).applyMatrix4(toClip);
    if (clip.w <= 0 || clip.z < -clip.w || clip.z >= clip.w) return false;
    const p = points[i];
    p.x = (1 + clip.x / clip.w) * width / 2;
    p.y = (1 - clip.y / clip.w) * height / 2;
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return maxX > 0 && minX < width && maxY > 0 && minY < height;
}

/** Homography from the label's local rectangle to the four screen-space corners. */
function quadTransform(points: Point[], w: number, h: number) {
  const [a, b, c, d] = points;
  const dx1 = b.x - d.x, dx2 = c.x - d.x, dx3 = a.x - b.x - c.x + d.x;
  const dy1 = b.y - d.y, dy2 = c.y - d.y, dy3 = a.y - b.y - c.y + d.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = Math.abs(det) > 1e-8 ? (dx3 * dy2 - dx2 * dy3) / det : 0;
  const k = Math.abs(det) > 1e-8 ? (dx1 * dy3 - dx3 * dy1) / det : 0;
  return `matrix3d(${(b.x - a.x + g * b.x) / w},${(b.y - a.y + g * b.y) / w},0,${g / w},${(c.x - a.x + k * c.x) / h},${(c.y - a.y + k * c.y) / h},0,${k / h},0,0,1,0,${a.x},${a.y},0,1)`;
}

/** Project the design rectangle with the render camera and CSS viewport. */
export function projectFace(mode: FaceMode, face: BoardFace, viewProjection: Matrix4, width: number, height: number) {
  const points = makeQuad();
  if (project(mode, face, viewProjection, width, height, points))
    return { points, transform: quadTransform(points, FACE_WIDTH, faceHeight(mode)) };
}

export const ROAD_CARD_CLEARANCE = 8;

export function roadCardDock(gap: number, reduced: boolean) {
  return reduced ? Number(gap <= ROAD_CARD_CLEARANCE + 8)
    : 1 - MathUtils.smoothstep(gap, ROAD_CARD_CLEARANCE + 8, 51);
}

export function roadPortraitCardOpacity(readableFor: number) {
  return 1 - MathUtils.smoothstep(readableFor, 0.25, 0.43);
}

type Lane = { cardDraw: Rect; cardState?: string; cardOpacity?: number; board?: HTMLElement; card?: HTMLElement;
  boardEm?: number; cardEm?: number; rect?: Rect; atRest?: string; dock: number; visible: boolean; wordInFrame?: boolean };
const laneState = (): Lane => ({ dock: 0, visible: false, cardDraw: { left: 0, top: 0, width: 0, height: 0 } });

class BoardFaces {
  private nodes = new Map<number, Lane[]>();
  private id?: number;
  private viewProjection = new Matrix4();
  private projection = new Matrix4();
  private view = new Matrix4();
  private faces: readonly BoardFace[] = [];
  private reduced?: MediaQueryList;
  private quad = makeQuad();
  private width = 0;
  private height = 0;
  private readableFor = 0;
  private wasReadable = false;
  private lastTime = 0;
  private open = true;
  private reducedMotion = false;
  private portraitOpacity = 1;
  private presentation?: GatePresentation;
  private previewCardOpacity = 1;
  private previewLayouts = new Map<number, PreviewLayout>();
  serial = 0;
  top = Infinity;

  constructor(private mode: FaceMode) {}

  private apply(node: HTMLElement | undefined, opacity: number, interactive = false, transform?: string) {
    if (!node) return;
    node.style.visibility = opacity > 0 ? "visible" : "hidden";
    node.style.pointerEvents = interactive ? "auto" : "none";
    node.style.opacity = String(opacity);
    if (transform) node.style.transform = transform;
    if (node instanceof HTMLButtonElement && node.disabled === interactive) node.disabled = !interactive;
  }

  private lanes(id: number) {
    let lanes = this.nodes.get(id);
    if (!lanes) this.nodes.set(id, lanes = Array.from({ length: 3 }, laneState));
    return lanes;
  }

  register(id: number, lane: number, node: HTMLElement | null, kind: "board" | "card" = "board") {
    if (node) this.reduced ??= globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    const lanes = node ? this.lanes(id) : this.nodes.get(id);
    if (!lanes) return;
    const entry = lanes[lane];
    if (kind === "card") entry.cardState = undefined;
    if (!node) entry[kind === "card" ? "cardEm" : "boardEm"] = undefined;
    entry[kind] = node ?? undefined;
    if (!node && lanes.every((entry) => !entry.board && !entry.card)) {
      this.nodes.delete(id);
      this.previewLayouts.delete(id);
    }
    if (node && id === this.id) this.present();
  }

  setFontSize(id: number, lane: number, kind: "board" | "card", em: number) {
    const entry = this.nodes.get(id)?.[lane];
    if (entry) entry[kind === "card" ? "cardEm" : "boardEm"] = em;
    if (id === this.id) this.present();
  }

  setCardRect(id: number, lane: number, rect: Rect) {
    const entry = this.lanes(id)[lane];
    entry.rect = rect;
    entry.atRest = `translate3d(${rect.left}px,${rect.top}px,0)`;
    // ResizeObserver can run between draws. Reproject layout with the last rendered camera.
    if (id === this.id) this.present();
  }

  presentPreviewLayout(id: number, headerBottom: number, cue?: Rect) {
    this.previewLayouts.set(id, { headerBottom, cue });
    // React can commit the next row after the crossing frame has already drawn.
    if (this.presentation?.preview?.id === id) this.presentPreview(this.presentation, 0);
  }

  cardRect(id: number, lane: number): Readonly<Rect> | undefined {
    const entry = this.nodes.get(id)?.[lane];
    return entry?.card && entry.dock < 1 ? entry.rect : undefined;
  }

  isWordInFrame(id: number, lane: number) {
    const entry = this.nodes.get(id)?.[lane];
    return !!entry?.board && !!entry.wordInFrame;
  }

  private readable(face: BoardFace, lane: Lane) {
    const h = faceHeight("road");
    if (!lane?.board || !lane.boardEm || !lane.cardEm || face.opacity < 0.97 ||
      !project("road", face, this.viewProjection, this.width, this.height, this.quad)) return false;
    for (const p of this.quad) {
      if (p.x < 1 || p.x > this.width - 1 || p.y < (lane.rect?.top ?? 0) || p.y > this.height - 1) return false;
    }
    clip.set(FACE_WIDTH / 2, h / 2 + lane.boardEm, 0, 1).applyMatrix4(toClip);
    return Math.abs((1 - clip.y / clip.w) * this.height / 2 - this.quad[4].y) >= lane.cardEm;
  }

  draw(camera: Camera, width: number, height: number, id?: number, faces: readonly BoardFace[] = [], open = true, reducedMotion = false, time = 0,
    presentation?: GatePresentation) {
    this.serial++;
    id = presentation?.preview?.id ?? id;
    const newView = this.id !== id || this.width !== width || this.height !== height;
    this.id = id;
    this.width = width;
    this.height = height;
    this.faces = faces;
    this.open = open;
    this.presentation = presentation;
    this.reducedMotion = reducedMotion;
    this.projection.copy(camera.projectionMatrix);
    this.view.copy(camera.matrixWorldInverse);
    this.viewProjection.multiplyMatrices(this.projection, this.view);
    if (presentation) {
      if (newView) this.previewCardOpacity = 1;
      this.presentPreview(presentation, MathUtils.clamp(time - this.lastTime, 0, 0.05));
      this.lastTime = time;
      return;
    }
    const portrait = this.mode === "road" && height > width;
    let readable = false;
    const showing = id === undefined ? undefined : this.nodes.get(id);
    if (portrait && open && showing && faces.length === 3) {
      readable = true;
      for (const face of faces) if (!this.readable(face, showing[face.lane])) { readable = false; break; }
    }
    this.readableFor = readable && this.wasReadable && !newView
      ? this.readableFor + MathUtils.clamp(time - this.lastTime, 0, 0.05) : 0;
    this.wasReadable = readable;
    this.lastTime = time;
    const reduced = reducedMotion || !!this.reduced?.matches;
    this.portraitOpacity = portrait ? (reduced ? Number(this.readableFor < 0.25) : roadPortraitCardOpacity(this.readableFor)) : 1;
    this.present(true);
  }

  private present(advanceDock = false) {
    // Ref and layout callbacks register the nodes. The next draw presents them with the current camera.
    if (this.presentation) return;
    const { width, height, faces, id } = this;
    const shortRoad = this.mode === "road" && width > height && height <= 520;
    this.top = Infinity;
    let roadTop = Infinity;
    if (shortRoad) for (const face of faces) {
      if (face.opacity > 0 && project("road", face, this.viewProjection, width, height, this.quad)) {
        for (const point of this.quad) roadTop = Math.min(roadTop, point.y);
      }
    }
    for (const [key, lanes] of this.nodes) for (let lane = 0; lane < lanes.length; lane++) {
      let projected: BoardFace | undefined;
      if (key === id) for (const face of faces) if (face.lane === lane) { projected = face; break; }
      this.drawLane(lanes[lane], projected, key === id && this.open,
        this.reducedMotion || !!this.reduced?.matches, shortRoad, roadTop, this.portraitOpacity, advanceDock);
    }
  }

  private presentPreview({ preview, passing }: GatePresentation, dt: number) {
    const { width, height, faces, id, quad } = this;
    const reduced = this.reducedMotion || !!this.reduced?.matches;
    const em = width >= WIDE_BOARD_VIEW ? 18 : 14;
    const lanes = preview && this.nodes.get(preview.id);
    const cardsFit = !!lanes && lanes.every(({ card, cardEm, rect }) => card && (cardEm ?? 0) >= em && rect &&
      rect.left >= 0 && rect.left + rect.width <= width + 1 && rect.top >= 0 && rect.top + rect.height <= height);
    const layout = preview && this.previewLayouts.get(preview.id);
    const cue = cardsFit ? layout?.cue : undefined;
    const boardsFit = !!lanes && faces.length === 3 && faces.every((face) =>
      this.previewBoardFits(face, lanes[face.lane], em, layout?.headerBottom ?? 0));
    // Keep the choice cards fully readable while the cue covers a projected sea label.
    if (cue && faces.some((face) =>
      face.opacity > 0 && project(this.mode, face, this.viewProjection, width, height, quad) && overlapsCue(quad, cue))) {
      this.previewCardOpacity = 1;
    }
    // Layout and scene callbacks for the same frame sample the same fade time.
    const frameTime = document.timeline?.currentTime;
    const now = typeof frameTime === "number" ? frameTime : performance.now();
    const opacity = preview?.clock.present(boardsFit || (cardsFit && this.previewCardOpacity === 1), reduced, now / 1000) ?? 1;
    const fadingPast = this.previewCardOpacity === 0 && faces.some(({ opacity }) => opacity < 0.97);
    if (opacity === 1 && !fadingPast) {
      const target = boardsFit ? 0 : 1;
      this.previewCardOpacity = reduced ? target : MathUtils.clamp(this.previewCardOpacity + (boardsFit ? -dt : dt) / 0.18, 0, 1);
    }
    this.top = Infinity;
    for (const [key, entries] of this.nodes) {
      const active = key === preview?.id;
      const row = active || key === id ? faces : key === passing?.id ? passing.faces : [];
      for (const [lane, entry] of entries.entries()) {
        const face = row.find((face) => face.lane === lane);
        const projected = !!face && face.opacity > 0 && project(this.mode, face, this.viewProjection, width, height, quad);
        const covered = active && projected && cue && overlapsCue(quad, cue);
        const alpha = projected && !covered ? face.opacity * (active ? opacity : 1) : 0;
        const cardAlpha = active ? opacity * this.previewCardOpacity : 0;
        entry.visible = alpha > 0;
        entry.wordInFrame = entry.visible && quad[4].x >= 16 && quad[4].x <= width - 16 && quad[4].y >= 16 && quad[4].y <= height - 16;
        entry.dock = 1 - this.previewCardOpacity;
        if (entry.rect) Object.assign(entry.cardDraw, entry.rect);
        this.apply(entry.board, alpha, active && !!preview?.canChoose && alpha > 0 && cardAlpha < 0.5,
          projected ? quadTransform(quad, FACE_WIDTH, faceHeight(this.mode)) : undefined);
        this.apply(entry.card, cardAlpha, active && !!preview?.canChoose && cardAlpha >= 0.5);
        if (active && projected) for (const point of quad) this.top = Math.min(this.top, point.y);
      }
    }
  }

  private previewBoardFits(face: BoardFace, lane: Lane, em: number, headerBottom: number) {
    const { width, height, quad } = this;
    if (!lane.board || !lane.boardEm || face.opacity < 0.97 ||
      !project(this.mode, face, this.viewProjection, width, height, quad)) return false;
    if (quad.some(({ x, y }) => x < 1 || x > width - 1 || y < Math.max(1, headerBottom) || y > height - 1)) return false;
    const [tl, tr, bl, br] = quad;
    const pixelsPerEm = Math.min(bl.y - tl.y, br.y - tr.y) * lane.boardEm / faceHeight(this.mode);
    return pixelsPerEm >= em;
  }

  private drawLane(lane: Lane, face: BoardFace | undefined, open: boolean, reducedMotion: boolean, shortRoad: boolean, roadTop: number, portraitOpacity: number, advanceDock: boolean) {
    const { quad } = this;
    const projected = !!face && face.opacity > 0 && project(this.mode, face, this.viewProjection, this.width, this.height, quad);
    const rect = lane.rect;
    const card = open && rect && lane.card;
    if (this.mode === "road") {
      if (rect) Object.assign(lane.cardDraw, rect);
      const opacity = projected ? face.opacity : 0;
      lane.visible = opacity > 0;
      this.apply(lane.board, opacity, open && projected,
        projected ? quadTransform(quad, FACE_WIDTH, faceHeight(this.mode)) : undefined);
      // Layout callbacks reuse the last camera. Only a rendered frame can advance the one-way fold.
      if (advanceDock) {
        if (!shortRoad) lane.dock = 0;
        else if (card) {
          const dock = roadCardDock(roadTop - rect.top - rect.height, reducedMotion);
          lane.dock = reducedMotion && lane.dock > 0 ? 1 : Math.max(lane.dock, dock);
        }
      }
      const visibleCard = !!card && lane.dock < 1;
      if (visibleCard && rect && lane.dock > 0) {
        const k = lane.dock, draw = lane.cardDraw;
        draw.width = rect.width * (1 - 0.55 * k);
        draw.height = rect.height * (1 - 0.53 * k);
        const min = rect.left, max = rect.left + rect.width - draw.width;
        const x = projected ? quad[4].x : rect.left + rect.width / 2;
        draw.left = MathUtils.clamp(MathUtils.lerp((min + max) / 2, x - draw.width / 2, k), min, max);
        const gap = Math.max(0, roadTop - rect.top - rect.height);
        const travel = Number.isFinite(gap) ? gap * 0.62 * k : 0;
        draw.top = Math.min(rect.top + (rect.height - draw.height) * 0.5 + travel,
          roadTop - ROAD_CARD_CLEARANCE - draw.height);
        this.apply(lane.card, 1 - MathUtils.smoothstep(k, 0.24, 1), k < 0.87,
          `translate3d(${draw.left}px,${draw.top}px,0) scale(${draw.width / rect.width},${draw.height / rect.height})`);
        lane.cardState = undefined;
      } else {
        const cardState = visibleCard ? lane.atRest : "";
        const cardOpacity = visibleCard ? portraitOpacity : 0;
        if (cardState !== lane.cardState || cardOpacity !== lane.cardOpacity) {
          this.apply(lane.card, cardOpacity, cardOpacity > 0.3, lane.atRest);
          lane.cardState = cardState;
          lane.cardOpacity = cardOpacity;
        }
      }
      if (projected) for (const point of quad) this.top = Math.min(this.top, point.y);
      return;
    }
    const opacity = projected ? face.opacity : 0;
    lane.dock = projected ? 1 : 0;
    lane.visible = opacity > 0;
    lane.wordInFrame = opacity > 0 && quad[4].x >= 16 && quad[4].x <= this.width - 16 && quad[4].y >= 16 && quad[4].y <= this.height - 16;
    this.apply(lane.board, opacity, open && projected,
      opacity > 0 ? quadTransform(quad, FACE_WIDTH, faceHeight(this.mode)) : undefined);
    if (projected) for (const point of quad) this.top = Math.min(this.top, point.y);
    this.apply(lane.card, 0);
  }

  debug() {
    const lanes = this.id === undefined ? undefined : this.nodes.get(this.id);
    return { renderSerial: this.serial, gateId: this.id, width: this.width, height: this.height,
      view: this.view.toArray(), projection: this.projection.toArray(), faceSize: FACE_SIZES[this.mode],
      boards: this.faces.map((face) => ({ lane: face.lane, world: face.world.toArray(), opacity: face.opacity,
        visible: lanes?.[face.lane].visible ?? (face.opacity > 0 && project(this.mode, face, this.viewProjection, this.width, this.height, this.quad)),
        dock: lanes?.[face.lane].dock ?? 0, card: lanes?.[face.lane].rect,
        cardDraw: this.mode === "road" && lanes?.[face.lane].rect
          ? { ...lanes[face.lane].cardDraw } : undefined })) };
  }
}

export const boardFaces = { road: new BoardFaces("road"), sea: new BoardFaces("sea") };

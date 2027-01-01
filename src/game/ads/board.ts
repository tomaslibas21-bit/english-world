import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { adPictureUrl, sponsorArt } from "../../content/ads/pictures";
import { adSentence } from "../../content/ads";
import type { Ad } from "../../content/ads/types";
import { fitNoticeboardHeadline } from "../noticeboard/prop";
import { BOARD_GUTTER as GUTTER, boardPrint, type BoardPrint, pictureContain, PRINT_HEIGHT, printWidth, type PrintRole } from "./printLayout";
import type { AdSpot } from "./spots";
import { drawAdIllustration } from "./illustration";

const FRAME = "#34444a", TRIM = "#a88963", INK = "#182e39";
export const PAPER = "#fff6e3", GLOSS_INK = "#34454a";
const LIGHTBOX_RIM = "#ecd9a4";

const GLOSS_FONT = '500 %px Nunito, "Segoe UI", system-ui, sans-serif';
const TARGET_FONT = "700 %px Arial, sans-serif";

interface PrintedLine {
  role: PrintRole; text: string; left: number; right: number; top: number; bottom: number; baseline: number; cap: number;
}

function capRatio(ctx: CanvasRenderingContext2D, font: string) {
  ctx.font = font.replace("%", "100");
  return ctx.measureText("H").actualBoundingBoxAscent / 100 || 0.716;
}
/** A change of font costs the browser as much as ten questions: each of the two has a ruler of its own, set once for a board. */
let rulers: CanvasRenderingContext2D[] | undefined;
function measures(atlas: CanvasRenderingContext2D) {
  rulers ??= [0, 1].map(() => document.createElement("canvas").getContext("2d") ?? atlas);
  const fonts = [TARGET_FONT, GLOSS_FONT].map((font, i) => {
    const ctx = rulers![i], ratio = capRatio(ctx, font);
    ctx.font = font.replace("%", (100 / ratio).toFixed(2));
    return { ctx, ratio };
  });
  return {
    width: (text: string, gloss: boolean) => fonts[+gloss].ctx.measureText(text).width / 100,
    font: (gloss: boolean, cap: number) => (gloss ? GLOSS_FONT : TARGET_FONT).replace("%", (cap / fonts[+gloss].ratio).toFixed(2)),
  };
}

/** Work in small steps; `true`: it waits for something, go on with the next picture. */
type Steps = Generator<boolean | void, void>;
const finish = (steps: Steps) => { while (!steps.next().done); };

export class BoardAtlas {
  readonly material: THREE.MeshBasicMaterial;
  readonly canvas = document.createElement("canvas");
  readonly ctx: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;
  disposed = false;

  constructor(readonly width: number, readonly height: number, count: number) {
    const columns = Math.min(count, 2);
    this.canvas.width = (width + GUTTER * 2) * columns;
    this.canvas.height = (height + GUTTER * 2) * Math.ceil(count / columns);
    this.ctx = this.canvas.getContext("2d")!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.anisotropy = 4;
    this.material = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false });
  }

  tile(i: number) {
    const columns = this.canvas.width / (this.width + GUTTER * 2);
    return { x: i % columns * (this.width + GUTTER * 2) + GUTTER, y: Math.floor(i / columns) * (this.height + GUTTER * 2) + GUTTER };
  }

  dispose() {
    this.disposed = true;
    this.material.dispose();
    this.texture.dispose();
  }
}

export class AdBoard {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  readonly center = new THREE.Vector3();
  readonly normal = new THREE.Vector3();
  readonly bounds = new THREE.Sphere();
  ad?: Ad;
  readonly faceDepth: number;
  readonly frameCorners: THREE.Vector3[];
  lines: PrintedLine[] = [];
  pictureReady = false;
  pictureSettled = true;
  private picture?: HTMLImageElement;
  private reading = false;
  private print?: BoardPrint;
  /** What it has to say stands on it. */
  printed = false;
  private job?: Steps;
  private tile: ReturnType<BoardAtlas["tile"]>;

  /** `inSteps`: a new advertisement is laid out and painted bit by bit (`work`), and shown when it is finished. All in one it was a stop
   *  of up to a third of a second on a busy laptop, for every board one came to. */
  constructor(readonly spot: AdSpot, private atlas: BoardAtlas, index: number, private readonly inSteps = false) {
    const [w, h] = spot.size;
    this.tile = atlas.tile(index);
    this.center.set(...spot.position);
    this.normal.set(Math.sin(spot.facing), 0, Math.cos(spot.facing));
    this.bounds.set(this.center, Math.hypot(w, h) / 2);
    const { x, y } = this.tile;
    const { canvas, width, height } = atlas;
    const uv = (geo: THREE.BufferGeometry, face: boolean, trim = false) => {
      const data = geo.getAttribute("uv");
      for (let i = 0; i < data.count; i++) {
        const px = face ? x + 0.5 + data.getX(i) * (width - 1) : x - 2;
        const py = face ? y + 0.5 + (1 - data.getY(i)) * (height - 1) : y + (trim ? 11 : 2);
        data.setXY(i, px / canvas.width, 1 - py / canvas.height);
      }
      return geo;
    };

    const banner = spot.kind === "plane";
    const thickness = banner ? 0.008 : 0.06, z = this.faceDepth = thickness / 2 + 0.003;
    const busBack = spot.kind === "bus-back";
    const frame = spot.lightbox ? 0.045 : busBack ? 0.026 : 0.055;
    const face = uv(new THREE.PlaneGeometry(w, h, banner ? 16 : 1).translate(0, 0, z), true);
    const parts: THREE.BufferGeometry[] = [face];
    if (banner) {
      parts.push(uv(new THREE.PlaneGeometry(w, h, 16).rotateY(Math.PI).translate(0, 0, -z), true));
    } else {
      parts.push(uv(new THREE.BoxGeometry(w + frame * 2, h + frame * 2, thickness), false),
        uv(new THREE.BoxGeometry(w + frame * 2.4, frame, thickness * 1.3).translate(0, -h / 2 - frame * 0.65, 0), false, true));
      if (spot.lightbox) {
        const rim = 0.022;
        for (const side of [-1, 1]) {
          parts.push(uv(new THREE.BoxGeometry(w + rim * 2, rim, 0.034).translate(0, side * (h + rim) / 2, z), false, true),
            uv(new THREE.BoxGeometry(rim, h, 0.034).translate(side * (w + rim) / 2, 0, z), false, true));
        }
      }
    }
    const frameBounds = new THREE.Box3();
    for (const part of parts) {
      part.computeBoundingBox();
      frameBounds.union(part.boundingBox!);
    }
    const { min, max } = frameBounds;
    this.frameCorners = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) =>
      new THREE.Vector3(x, y, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, spot.facing).add(this.center))));
    if (!banner && spot.stand) {
      const floor = spot.floor ?? 0;
      const length = Math.max(0.1, spot.position[1] - h / 2 - floor);
      for (const sign of [-1, 1]) {
        parts.push(uv(new THREE.BoxGeometry(0.12, length, 0.13)
          .translate(sign * w * 0.35, -(h + length) / 2, -thickness / 2), false));
      }
    }
    const geometry = mergeGeometries(parts)!;
    parts.forEach((part) => part.dispose());
    this.mesh = new THREE.Mesh(geometry, atlas.material);
    this.mesh.name = "ad:" + spot.id;
    this.mesh.visible = false;
    this.mesh.position.copy(this.center);
    this.mesh.rotation.y = spot.facing;
  }

  set(ad: Ad | undefined) {
    if (this.ad === ad) return;
    if (this.picture) { this.picture.onload = null; this.picture.onerror = null; }
    this.picture = undefined;
    this.ad = ad;
    this.lines = [];
    this.pictureReady = false;
    this.pictureSettled = !ad || this.spot.kind === "plane";
    this.job?.return();
    this.job = undefined;
    this.printed = !!ad && (!this.inSteps || this.spot.kind === "plane");
    this.mesh.visible = this.printed;
    if (!ad) return;
    if (this.spot.kind === "plane") {
      this.paintBanner(ad);
      return;
    }
    if (this.inSteps) this.job = this.printing(ad);
    else {
      finish(this.layoutPrint(ad));
      finish(this.paint(ad));
    }
    void adPictureUrl(ad).then((url) => {
      if (this.atlas.disposed || this.ad !== ad) return;
      if (!url) { this.pictureSettled = true; return; }
      const image = this.picture = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (this.atlas.disposed || this.picture !== image) return;
        this.pictureReady = this.pictureSettled = true;
        if (!this.inSteps) finish(this.paint(ad, image));
        else if (this.printed && !this.job) this.job = this.paint(ad, image);
      };
      image.onerror = () => { if (this.picture === image) this.pictureSettled = true; };
      image.src = url;
    }).catch(() => { if (this.ad === ad) this.pictureSettled = true; });
  }

  /** The words, then all of it with its picture; where that is late, with a drawing first. */
  private *printing(ad: Ad): Steps {
    yield* this.layoutPrint(ad);
    const late = performance.now() + 700;
    while (!this.pictureSettled && performance.now() < late) yield true;
    const image = this.pictureReady ? this.picture : undefined;
    yield* this.paint(ad, image);
    this.printed = true;
    if (!image && this.pictureReady) yield* this.paint(ad, this.picture);
  }

  /** Some milliseconds of what is still to be done on it. False: nothing is. */
  work(ms: number) {
    if (!this.job) return false;
    const from = performance.now();
    for (let step = this.job.next(); ; step = this.job.next()) {
      if (step.done) { this.job = undefined; break; }
      if (step.value || performance.now() - from >= ms) break;
    }
    return true;
  }

  /** Reuse the close-up tile while leaving this board's normal print resident. */
  useAtlas(atlas: BoardAtlas, reading: boolean) {
    if (atlas === this.atlas) return;
    const previous = this.atlas, from = this.tile, to = atlas.tile(0);
    const uv = this.mesh.geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i) * previous.canvas.width - from.x;
      const y = (1 - uv.getY(i)) * previous.canvas.height - from.y;
      // The first four vertices are the printed face. The frame samples fixed swatches in the gutter.
      const u = i < 4 ? 0.5 + (x - 0.5) * (atlas.width - 1) / (previous.width - 1) : x;
      const v = i < 4 ? 0.5 + (y - 0.5) * (atlas.height - 1) / (previous.height - 1) : y;
      uv.setXY(i, (to.x + u) / atlas.canvas.width, 1 - (to.y + v) / atlas.canvas.height);
    }
    uv.needsUpdate = true;
    this.tile = to;
    this.atlas = atlas;
    this.reading = reading;
    this.mesh.material = atlas.material;
    if (this.ad) {
      this.job?.return();
      this.job = undefined;
      finish(this.layoutPrint(this.ad));
      finish(this.paint(this.ad, this.pictureReady ? this.picture : undefined));
      this.printed = true;
    }
  }

  private *layoutPrint(ad: Ad): Steps {
    this.print = yield* boardPrint(this.spot, ad, !this.reading, measures(this.atlas.ctx).width);
  }

  private paintPaper(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = this.spot.id === "cinema-entrance" ? "#272945" : FRAME;
    ctx.fillRect(-GUTTER, -GUTTER, w + 2 * GUTTER, h + 2 * GUTTER);
    ctx.fillStyle = this.spot.lightbox ? LIGHTBOX_RIM : TRIM;
    ctx.fillRect(-GUTTER, 7, GUTTER, 8);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, h);
  }

  private paintBanner(ad: Ad) {
    const { ctx, width: w, height: h, texture } = this.atlas;
    ctx.save();
    ctx.translate(this.tile.x, this.tile.y);
    this.paintPaper(ctx, w, h);
    const headline = adSentence(ad.headline).en;
    const titleHeight = h * 0.92;
    const fit = fitNoticeboardHeadline(ctx, headline, { width: w * 0.91, height: titleHeight * 0.92, top: h * 0.04,
      max: Math.round(titleHeight * 1.1), min: 10, oneLineAt: Math.round(titleHeight * 0.28),
      twoLines: false, punctuationBreak: false });
    if (fit) {
      const cap = ctx.measureText("H").actualBoundingBoxAscent / h;
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      this.lines = fit.lines.map((text, index) => {
        const baseline = fit.baseline + index * fit.leading;
        const ink = ctx.measureText(text);
        ctx.fillText(text, w / 2, baseline);
        return { role: "headline", text, left: (w / 2 - ink.actualBoundingBoxLeft) / w, right: (w / 2 + ink.actualBoundingBoxRight) / w,
          top: (baseline - ink.actualBoundingBoxAscent) / h, bottom: (baseline + ink.actualBoundingBoxDescent) / h,
          baseline: baseline / h, cap };
      });
    }
    ctx.restore();
    texture.needsUpdate = true;
  }

  private *paint(ad: Ad, image?: HTMLImageElement): Steps {
    const { ctx, width: w, height: h, texture } = this.atlas;
    const { x, y } = this.tile;
    const { color } = sponsorArt(ad);
    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.clearRect(-GUTTER, -GUTTER, w + 2 * GUTTER, h + 2 * GUTTER);
      this.paintPaper(ctx, w, h);

      const layoutWidth = printWidth(this.spot);
      const { font } = measures(ctx);
      const { words, pictureArea, signature } = this.print!;
      ctx.scale(w / layoutWidth, h / PRINT_HEIGHT);
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const lines: PrintedLine[] = [];
      for (const word of words) {
        yield;
        const { text, x, baseline, cap, role, scale } = word;
        const gloss = role === "headlineGloss" || role === "sublineGloss";
        ctx.font = font(gloss, cap);
        const ink = ctx.measureText(text);
        const inkWidth = ink.width * scale;
        ctx.save();
        ctx.translate(x, baseline);
        ctx.scale(scale, 1);
        ctx.fillStyle = gloss ? GLOSS_INK : INK;
        ctx.fillText(text, 0, 0);
        ctx.restore();
        lines.push({ role, text, left: (x - inkWidth / 2) / layoutWidth, right: (x + inkWidth / 2) / layoutWidth,
          top: (baseline - (ink.actualBoundingBoxAscent || cap)) / PRINT_HEIGHT,
          bottom: (baseline + (ink.actualBoundingBoxDescent || 0)) / PRINT_HEIGHT,
          baseline: baseline / PRINT_HEIGHT, cap: cap / PRINT_HEIGHT });
      }
      this.lines = lines;
      yield;

      ctx.fillStyle = "#f4ebd9";
      ctx.fillRect(pictureArea.x, pictureArea.y, pictureArea.width, pictureArea.height);
      if (image) {
        const { source, destination } = pictureContain(image.naturalWidth, image.naturalHeight, pictureArea);
        const [x, y, w, h] = destination;
        ctx.strokeStyle = "#d9ccb4";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
        ctx.drawImage(image, ...source, ...destination);
      } else {
        const aspect = this.spot.id === "library-door" && ad.open?.kind === "book" ? 0.65 : 1;
        const { destination: [x, y, w, h] } = pictureContain(aspect, 1, pictureArea);
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.clip();
        drawAdIllustration(ctx, ad, w, h);
        ctx.restore();
      }

      ctx.fillStyle = color;
      ctx.fillRect(signature.x, signature.y, signature.width, signature.height);
      const signOff = adSentence(ad.signature);
      const signed = signOff.en;
      const meaning = signOff.units.map((unit) => unit.lt).filter((gloss) => gloss && gloss !== "—").join(" ");
      const translation = meaning.toLocaleLowerCase() === signed.toLocaleLowerCase() ? "" : meaning;
      ctx.fillStyle = PAPER;
      ctx.textBaseline = "middle";
      ctx.font = `700 ${signature.height * (translation ? 0.43 : 0.52)}px Arial, sans-serif`;
      ctx.fillText(signed, layoutWidth / 2, signature.y + signature.height * (translation ? 0.31 : 0.50), signature.width * 0.88);
      if (translation) {
        ctx.font = GLOSS_FONT.replace("%", String(signature.height * 0.31));
        ctx.fillText(translation, layoutWidth / 2, signature.y + signature.height * 0.73, signature.width * 0.88);
      }
    } finally { ctx.restore(); }
    texture.needsUpdate = true;
  }

  dispose() {
    this.set(undefined);
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}

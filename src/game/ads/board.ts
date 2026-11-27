import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { adPictureUrl, sponsorArt } from "../../content/ads/pictures";
import { adSentence } from "../../content/ads";
import type { Ad } from "../../content/ads/types";
import { fitNoticeboardHeadline } from "../noticeboard/prop";
import type { AdSpot } from "./spots";
import { drawAdIllustration } from "./illustration";

const FRAME = "#34444a", TRIM = "#a88963", PAPER = "#fff6e3", INK = "#182e39";
const GUTTER = 4;
const LIGHTBOX_RIM = "#ecd9a4";

interface PrintedLine { text: string; left: number; right: number; top: number; bottom: number }

const coverFocus: Record<string, readonly [number, number]> = {
  "TOM-012": [0.5, 0.23], // Face at the top of the doorway.
  G01: [0.43, 0.38], // Couple and moon.
  G09: [0.54, 0.33], // Traveler's face against the train.
};

function fillPicture(ctx: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number,
  [fx, fy]: readonly [number, number] = [0.5, 0.5], pixelAspect = 1) {
  const { naturalWidth: iw, naturalHeight: ih } = image;
  const scale = Math.max(w * pixelAspect / iw, h / ih);
  const sw = w * pixelAspect / scale, sh = h / scale;
  ctx.drawImage(image, THREE.MathUtils.clamp(iw * fx - sw / 2, 0, iw - sw),
    THREE.MathUtils.clamp(ih * fy - sh / 2, 0, ih - sh), sw, sh, 0, 0, w, h);
}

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
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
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
  cap = 0;
  lines: PrintedLine[] = [];
  pictureReady = false;
  pictureSettled = true;
  private picture?: HTMLImageElement;
  private readonly tile: ReturnType<BoardAtlas["tile"]>;

  constructor(readonly spot: AdSpot, private atlas: BoardAtlas, index: number) {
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
    const thickness = banner ? 0.008 : 0.06, z = thickness / 2 + 0.003;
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
      if (spot.stand) {
        const floor = spot.id === "surf-school" ? spot.position[1] - 1.36 : 0;
        const length = Math.max(0.1, spot.position[1] - h / 2 - floor);
        for (const sign of [-1, 1]) {
          parts.push(uv(new THREE.BoxGeometry(0.12, length, 0.13)
            .translate(sign * w * 0.35, -(h + length) / 2, -thickness / 2), false));
        }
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
    this.cap = 0;
    this.pictureReady = false;
    this.pictureSettled = !ad || this.spot.kind === "plane";
    this.mesh.visible = !!ad;
    if (!ad) return;
    this.paint(ad);
    if (this.spot.kind === "plane") return;
    void adPictureUrl(ad).then((url) => {
      if (this.atlas.disposed || this.ad !== ad) return;
      if (!url) { this.pictureSettled = true; return; }
      const image = this.picture = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (this.atlas.disposed || this.picture !== image) return;
        this.pictureReady = this.pictureSettled = true;
        this.paint(ad, image);
      };
      image.onerror = () => { if (this.picture === image) this.pictureSettled = true; };
      image.src = url;
    }).catch(() => { if (this.ad === ad) this.pictureSettled = true; });
  }

  private paint(ad: Ad, image?: HTMLImageElement) {
    const { ctx, width: w, height: h, texture } = this.atlas;
    const { x, y } = this.tile;
    const banner = this.spot.kind === "plane";
    const { color } = sponsorArt(ad);
    const billboard = this.spot.kind === "billboard", busBack = this.spot.kind === "bus-back";
    const karaoke = this.spot.id === "karaoke-booth";
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = this.spot.id === "cinema-entrance" ? "#272945" : FRAME;
    ctx.fillRect(-GUTTER, -GUTTER, w + 2 * GUTTER, h + 2 * GUTTER);
    ctx.fillStyle = this.spot.lightbox ? LIGHTBOX_RIM : TRIM;
    ctx.fillRect(-GUTTER, 7, GUTTER, 8);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, h);

    const headline = adSentence(ad.headline).en;
    const cover = ad.picture.kind === "cover";
    const faceAspect = this.spot.size[0] / this.spot.size[1];
    const hotel = this.spot.id === "hotel-lobby", airport = this.spot.id === "airport-lightbox";
    const sideArt = !banner && cover && faceAspect >= 1.3 && !hotel && !this.spot.signature;
    const signatureTop = this.spot.signature === "top";
    const signatureAbove = this.spot.signature === "above-picture";
    const compact = !banner && !billboard && headline.length <= 12;
    const band = h * (billboard ? 0.16 : 0.13);
    const titleHeight = h * (banner ? 0.92 : sideArt ? 0.84 : billboard ? 0.5 : compact ? 0.39
      : hotel || airport || signatureTop ? 0.40
      : busBack ? 0.48 : cover ? (karaoke ? 0.46 : 0.37) : karaoke ? 0.58 : 0.55);
    const textX = sideArt ? w * 0.47 : 0;
    const textW = w - textX;
    const textCenter = textX + textW / 2;
    const width = textW * (billboard && !sideArt ? 0.77 : busBack || this.spot.lightbox ? 0.83 : karaoke ? 0.93 : 0.91);
    const fit = fitNoticeboardHeadline(ctx, headline, { width, height: titleHeight * (karaoke ? 1 : 0.92),
      top: signatureTop ? band + h * 0.005 : h * (banner ? 0.04 : karaoke ? 0 : 0.02),
      max: compact ? Math.round(h * 0.168) : sideArt ? Math.round(h * 0.18) : Math.round(titleHeight * 1.1), min: 10,
      oneLineAt: Math.round(h * (sideArt ? 0.094 : titleHeight / h * 0.28)),
      twoLines: billboard || busBack || !!this.spot.lightbox,
      punctuationBreak: billboard });
    if (fit) {
      this.cap = ctx.measureText("H").actualBoundingBoxAscent / h;
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      this.lines = fit.lines.map((line, i) => {
        const baseline = fit.baseline + i * fit.leading;
        const ink = ctx.measureText(line);
        ctx.fillText(line, textCenter, baseline);
        return { text: line, left: (textCenter - ink.actualBoundingBoxLeft) / w, right: (textCenter + ink.actualBoundingBoxRight) / w,
          top: (baseline - ink.actualBoundingBoxAscent) / h, bottom: (baseline + ink.actualBoundingBoxDescent) / h };
      });
    }

    if (!banner) {
      const signatureY = signatureTop ? 0 : signatureAbove && !sideArt ? titleHeight : h - band;
      const pictureY = sideArt ? 0 : titleHeight + (signatureTop || signatureAbove ? band : 0);
      const pictureW = sideArt ? textX : w;
      const pictureH = sideArt ? h : h - titleHeight - band;
      ctx.save();
      ctx.translate(0, pictureY);
      ctx.beginPath();
      ctx.rect(0, 0, pictureW, pictureH);
      ctx.clip();
      if (!image) drawAdIllustration(ctx, ad, pictureW, pictureH);
      else if (ad.picture.kind === "cover") {
        fillPicture(ctx, image, pictureW, pictureH, coverFocus[ad.picture.ref], faceAspect * h / w);
      } else {
        const focus = airport && ad.id === "mh-ad-002" ? [0.5, 0.60] as const
          : ad.picture.kind === "render" && ad.picture.ref === "lighthouse"
          ? [ad.id === "mh-ad-008" ? 0.76 : 0.53, 0.27] as const : undefined;
        fillPicture(ctx, image, pictureW, pictureH, focus);
      }
      ctx.restore();
      ctx.fillStyle = color;
      ctx.fillRect(textX, signatureY, textW, band);
      // Fit at native glyph proportions, accounting for the atlas pixels stretched across the physical board.
      const pixelAspect = faceAspect * h / w;
      const fontSize = band * 0.65;
      ctx.fillStyle = PAPER;
      ctx.font = `700 ${fontSize}px Arial, sans-serif`;
      const signatureWidth = ctx.measureText(ad.signature.en).width;
      const fittedSize = Math.floor(fontSize * Math.min(1, textW * pixelAspect * 0.87 / signatureWidth));
      ctx.font = `700 ${fittedSize}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.translate(textCenter, signatureY + band / 2);
      ctx.scale(1 / pixelAspect, 1);
      ctx.fillText(ad.signature.en, 0, 0);
    }
    ctx.restore();
    texture.needsUpdate = true;
  }

  dispose() {
    this.set(undefined);
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}

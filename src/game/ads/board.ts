import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { adPictureUrl, sponsorArt } from "../../content/ads/pictures";
import { splitUnits } from "../../convo/compose";
import type { Ad } from "../../content/ads/types";
import { fitAdHeadline } from "./headline";
import type { AdSpot } from "./spots";
import { drawAdIllustration } from "./illustration";

const FRAME = "#34444a", TRIM = "#a88963", PAPER = "#fff6e3", INK = "#182e39";
const GUTTER = 4;
const LIGHTBOX_RIM = "#ecd9a4";

interface PrintedLine { text: string; left: number; right: number; top: number; bottom: number }

function fillPicture(ctx: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number,
  pixelAspect: number, [fx, fy]: readonly [number, number] = [0.5, 0.5]) {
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

  constructor(readonly width: number, readonly height: number, count: number, painted = false) {
    const columns = Math.min(count, 2);
    this.canvas.width = (width + GUTTER * 2) * columns;
    this.canvas.height = (height + GUTTER * 2) * Math.ceil(count / columns);
    this.ctx = this.canvas.getContext("2d")!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.material = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false, alphaTest: painted ? 0.35 : 0 });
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

    const wall = spot.kind === "wall", decal = spot.kind === "bus-back";
    const thickness = 0.06;
    const z = this.faceDepth = wall || decal ? 0 : thickness / 2 + 0.003;
    const frame = spot.lightbox ? 0.045 : 0.055;
    const face = uv(new THREE.PlaneGeometry(w, h).translate(0, 0, z), true);
    const parts: THREE.BufferGeometry[] = [face];
    if (!wall && !decal) {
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
        const floor = spot.floor ?? 0;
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
    this.pictureSettled = !ad || this.spot.kind === "wall";
    this.mesh.visible = !!ad;
    if (!ad) return;
    this.paint(ad);
    if (this.spot.kind === "wall") return;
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
    const wall = this.spot.kind === "wall";
    const { color } = sponsorArt(ad);
    const wallInk = this.spot.wallPaint?.ink ?? color;
    const billboard = this.spot.kind === "billboard" && this.spot.size[0] >= 5;
    const karaoke = this.spot.id === "karaoke-booth";
    ctx.save();
    ctx.translate(x, y);
    ctx.clearRect(-GUTTER, -GUTTER, w + 2 * GUTTER, h + 2 * GUTTER);
    if (!wall) {
      ctx.fillStyle = this.spot.id === "cinema-entrance" ? "#272945" : FRAME;
      ctx.fillRect(-GUTTER, -GUTTER, w + 2 * GUTTER, h + 2 * GUTTER);
      ctx.fillStyle = this.spot.lightbox ? LIGHTBOX_RIM : TRIM;
      ctx.fillRect(-GUTTER, 7, GUTTER, 8);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, w, h);
    }

    const headline = splitUnits(ad.headline.es).join(" ");
    const cover = ad.picture.kind === "cover";
    const pixelAspect = (this.spot.size[0] / this.spot.size[1]) * h / w;
    const characters = Array.from(headline).length;
    const sideArt = karaoke && cover && characters <= 16;
    const topSignature = this.spot.signature === "top" || sideArt;
    const compact = !billboard && characters <= 12;
    const band = h * (billboard ? 0.16 : 0.105);
    const titleHeight = h * (wall ? 0.74 : billboard ? 0.60 : sideArt ? 0.87
      : compact ? 0.31 : cover ? 0.40 : 0.49);
    const textX = sideArt ? w * 0.39 : 0;
    const textWidth = w - textX;
    const textCenter = textX + textWidth / 2;
    const width = textWidth * (wall || billboard ? 0.85 : 0.90);
    const fit = fitAdHeadline(ctx, headline, { width, height: titleHeight * 0.93,
      top: (topSignature ? band : 0) + h * 0.02,
      max: Math.round(h * (wall ? 0.285 : compact ? 0.168 : sideArt ? 0.205 : titleHeight / h * 1.18)),
      slanted: wall });
    if (fit) {
      this.cap = ctx.measureText("H").actualBoundingBoxAscent / h;
      ctx.fillStyle = wall ? wallInk : INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      this.lines = fit.lines.map((line, i) => {
        const baseline = fit.baseline + i * fit.leading;
        const ink = ctx.measureText(line);
        if (wall) {
          ctx.strokeStyle = this.spot.wallPaint?.shadow ?? "#fff0c9";
          ctx.lineWidth = 5;
          ctx.strokeText(line, w / 2 + 2, baseline + 2);
        }
        ctx.fillText(line, textCenter, baseline);
        return { text: line, left: (textCenter - ink.actualBoundingBoxLeft) / w, right: (textCenter + ink.actualBoundingBoxRight) / w,
          top: (baseline - ink.actualBoundingBoxAscent) / h, bottom: (baseline + ink.actualBoundingBoxDescent) / h };
      });
    }

    if (wall) {
      ctx.fillStyle = wallInk;
      ctx.font = `italic 900 ${Math.round(h * 0.09)}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ad.signature.es, w / 2, h * 0.87, w * 0.8);
      for (const side of [0.075, 0.925]) {
        ctx.beginPath();
        ctx.ellipse(w * side, h * 0.87, w * 0.026, h * 0.009, 0, 0, 2 * Math.PI);
        ctx.fill();
      }
      // Dry flecks break up the paint and let the underlying stucco show through.
      for (let i = 0; i < 1900; i++) ctx.clearRect((i * 71) % w, (i * i * 13 + i * 37) % h, 1.5, 1);
    } else {
      const pictureW = sideArt ? textX : w;
      const pictureH = sideArt ? h - band : h - titleHeight - band;
      const pictureY = sideArt ? band : titleHeight + band;
      const signatureY = topSignature ? 0 : titleHeight;
      const signatureW = sideArt ? w : textWidth;
      ctx.save();
      ctx.translate(0, pictureY);
      ctx.beginPath();
      ctx.rect(0, 0, pictureW, pictureH);
      ctx.clip();
      if (!image) drawAdIllustration(ctx, ad, pictureW, pictureH);
      else if (this.spot.id === "library-door" && cover && ad.open?.kind === "book") {
        // Show a full-height portrait jacket on a solid backing.
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, pictureW, pictureH);
        const scale = Math.min(pictureW * pixelAspect / image.naturalWidth, pictureH * 0.96 / image.naturalHeight);
        const jacketW = image.naturalWidth * scale / pixelAspect, jacketH = image.naturalHeight * scale;
        ctx.drawImage(image, (pictureW - jacketW) / 2, (pictureH - jacketH) / 2, jacketW, jacketH);
      } else fillPicture(ctx, image, pictureW, pictureH, pixelAspect,
        cover ? [0.5, 0.44] : undefined);
      ctx.restore();
      ctx.fillStyle = color;
      ctx.fillRect(0, signatureY, signatureW, band);
      const fontSize = band * 0.63;
      ctx.font = `700 ${fontSize}px Arial, sans-serif`;
      const width = ctx.measureText(ad.signature.es).width;
      const fitted = Math.floor(fontSize * Math.min(1, signatureW * pixelAspect * 0.90 / width));
      ctx.font = `700 ${fitted}px Arial, sans-serif`;
      ctx.fillStyle = PAPER;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.translate(signatureW / 2, signatureY + band / 2);
      ctx.scale(1 / pixelAspect, 1);
      ctx.fillText(ad.signature.es, 0, 0);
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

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

function fillPicture(ctx: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale, sh = h / scale;
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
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
    const frame = banner ? 0.02 : spot.lightbox ? 0.045 : 0.055;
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
    const titleHeight = h * (banner ? 0.92 : billboard ? 0.5 : busBack ? 0.48 : karaoke ? 0.58 : 0.55);
    const width = w * (billboard ? 0.77 : busBack || this.spot.lightbox ? 0.83 : karaoke ? 0.93 : 0.91);
    const fit = fitNoticeboardHeadline(ctx, headline, { width, height: titleHeight * (karaoke ? 1 : 0.92),
      top: h * (banner ? 0.04 : karaoke ? 0 : 0.02), max: Math.round(titleHeight * 1.1), min: 10,
      oneLineAt: Math.round(titleHeight * 0.28), twoLines: billboard || busBack || !!this.spot.lightbox,
      punctuationBreak: billboard });
    if (fit) {
      this.cap = ctx.measureText("H").actualBoundingBoxAscent / h;
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      this.lines = fit.lines.map((line, i) => {
        const baseline = fit.baseline + i * fit.leading;
        const ink = ctx.measureText(line);
        ctx.fillText(line, w / 2, baseline);
        return { text: line, left: 0.5 - ink.actualBoundingBoxLeft / w, right: 0.5 + ink.actualBoundingBoxRight / w,
          top: (baseline - ink.actualBoundingBoxAscent) / h, bottom: (baseline + ink.actualBoundingBoxDescent) / h };
      });
    }

    if (!banner) {
      const band = h * (billboard ? 0.16 : 0.13), bottom = h - band;
      const pictureH = bottom - titleHeight;
      ctx.save();
      ctx.translate(0, titleHeight);
      ctx.beginPath();
      ctx.rect(0, 0, w, pictureH);
      ctx.clip();
      if (!image) drawAdIllustration(ctx, ad, w, pictureH);
      else if (ad.picture.kind === "cover") {
        // Leave the whole jacket visible, with its own softened colors extending to the panel edges.
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, w, pictureH);
        ctx.filter = "blur(14px)";
        ctx.globalAlpha = 0.55;
        fillPicture(ctx, image, w, pictureH);
        ctx.filter = "none";
        ctx.globalAlpha = 1;
        const scale = Math.min(w / image.naturalWidth, pictureH / image.naturalHeight);
        const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
        ctx.drawImage(image, (w - iw) / 2, (pictureH - ih) / 2, iw, ih);
      } else fillPicture(ctx, image, w, pictureH);
      ctx.restore();
      ctx.fillStyle = color;
      ctx.fillRect(0, bottom, w, band);
      ctx.fillStyle = PAPER;
      ctx.font = `700 ${Math.round(band * 0.65)}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ad.signature.en, w / 2, (bottom + h) / 2, w * 0.81);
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

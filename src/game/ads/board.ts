import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { adPictureUrl, sponsorArt } from "../../content/ads/pictures";
import { adSentence } from "../../content/ads";
import type { Ad } from "../../content/ads/types";
import { fitNoticeboardHeadline } from "../noticeboard/prop";
import type { AdSpot } from "./spots";

const FRAME = "#34444a", TRIM = "#a88963", PAPER = "#fff6e3", INK = "#182e39";
const GUTTER = 4;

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
  baseline = 0;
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
    const frame = banner ? 0.02 : 0.055;
    const face = uv(new THREE.PlaneGeometry(w, h, banner ? 16 : 1).translate(0, 0, z), true);
    const parts: THREE.BufferGeometry[] = [face];
    if (banner) {
      parts.push(uv(new THREE.PlaneGeometry(w, h, 16).rotateY(Math.PI).translate(0, 0, -z), true));
    } else {
      parts.push(uv(new THREE.BoxGeometry(w + frame * 2, h + frame * 2, thickness), false),
        uv(new THREE.BoxGeometry(w + frame * 2.4, frame, thickness * 1.3).translate(0, -h / 2 - frame * 0.65, 0), false, true));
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
    if (this.picture) this.picture.onload = null;
    this.picture = undefined;
    this.ad = ad;
    this.mesh.visible = !!ad;
    if (!ad) return;
    this.paint(ad);
    if (this.spot.kind === "plane") return;
    void adPictureUrl(ad).then((url) => {
      if (!url || this.atlas.disposed || this.ad !== ad) return;
      const image = this.picture = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => { if (!this.atlas.disposed && this.picture === image) this.paint(ad, image); };
      image.src = url;
    }).catch(() => {});
  }

  private paint(ad: Ad, image?: HTMLImageElement) {
    const { ctx, width: w, height: h, texture } = this.atlas;
    const { x, y } = this.tile;
    const banner = this.spot.kind === "plane";
    const { color, icon } = sponsorArt(ad);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = FRAME;
    ctx.fillRect(-GUTTER, -GUTTER, w + 2 * GUTTER, h + 2 * GUTTER);
    ctx.fillStyle = TRIM;
    ctx.fillRect(-GUTTER, 7, GUTTER, 8);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, w, h);

    const headline = adSentence(ad.headline).en;
    const titleHeight = banner ? h * 0.88 : h * 0.58;
    const fit = fitNoticeboardHeadline(ctx, headline, { width: w * 0.93, height: titleHeight,
      top: banner ? h * 0.06 : 0, max: Math.round(titleHeight * 1.1), min: 10, oneLineAt: Math.round(titleHeight * 0.28) });
    if (fit) {
      this.cap = ctx.measureText("H").actualBoundingBoxAscent / h;
      this.baseline = fit.baseline / h;
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      fit.lines.forEach((line, i) => ctx.fillText(line, w / 2, fit.baseline + i * fit.leading));
    }

    if (!banner) {
      const band = h * 0.13, bottom = h - band, pictureH = bottom - titleHeight;
      ctx.fillStyle = color;
      ctx.fillRect(0, titleHeight, w, h - titleHeight);
      if (image) {
        // Keep the subject in frame, including square book and song jackets.
        const pictureW = w * 0.8;
        const scale = Math.max(pictureW / image.naturalWidth, pictureH / image.naturalHeight);
        const sw = pictureW / scale, sh = pictureH / scale;
        ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh,
          (w - pictureW) / 2, titleHeight, pictureW, pictureH);
      } else {
        ctx.font = `${Math.round(pictureH * 0.63)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = PAPER;
        ctx.fillText(icon, w / 2, titleHeight + pictureH / 2);
      }
      ctx.fillStyle = PAPER;
      ctx.font = `700 ${Math.round(band * 0.62)}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ad.signature.en, w / 2, (bottom + h) / 2, w * 0.95);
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

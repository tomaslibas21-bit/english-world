import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Just inside the south edge, clear of the Main Street sidewalk and east of the post office approach.
const pose = { x: 36.25, z: -17.25, rot: -Math.PI / 2 };
const front = { x: Math.sin(pose.rot), z: Math.cos(pose.rot) };
const readingDistance = 1.6;
export const BOARD = {
  ...pose, front, width: 1.83, depth: 0.14,
  read: { x: pose.x + front.x * readingDistance, z: pose.z + front.z * readingDistance, rot: pose.rot + Math.PI },
} as const;

const SHEET_WIDTH = 384, SHEET_HEIGHT = 256;

/** Keep short phrases together when they can fill the width at a comfortable size. */
export function fitNoticeboardHeadline(ctx: Pick<CanvasRenderingContext2D, "font" | "measureText">, phrase: string,
  { width = SHEET_WIDTH - 40, height = 180, top = 52, max = 96, min = 18, oneLineAt = 52, twoLines = false, punctuationBreak = false } = {}) {
  const words = phrase.trim().split(/\s+/);
  const font = (size: number) => `900 ${size}px "Arial Black", "DejaVu Sans", Arial, sans-serif`;
  ctx.font = font(oneLineAt);
  const forceWrap = twoLines && words.length > 1;
  const singleLine = !forceWrap && ctx.measureText(phrase).width <= width;
  const breaks = words.slice(0, -1).flatMap((word, index) => punctuationBreak && /[,;:]$/.test(word) ? [index + 1] : []);
  const splits = breaks.length ? breaks : words.slice(0, -1).map((_, index) => index + 1);
  for (let size = max; size >= min; size -= 2) {
    ctx.font = font(size);
    const metrics = ctx.measureText(phrase);
    const ascent = metrics.actualBoundingBoxAscent;
    const descent = metrics.actualBoundingBoxDescent;
    const leading = Math.max(size * 0.92, ascent + descent + 2);
    const inkHeight = ascent + descent;
    if (!forceWrap && metrics.width <= width && inkHeight <= height) {
      return { lines: [phrase], size, leading, baseline: top + (height - inkHeight) / 2 + ascent };
    }
    if (singleLine || inkHeight + leading > height) continue;
    // Prefer the break with the narrowest longest line.
    let lines: string[] | undefined;
    let bestWidth = width;
    for (const i of splits) {
      const first = words.slice(0, i).join(" "), second = words.slice(i).join(" ");
      const widest = Math.max(ctx.measureText(first).width, ctx.measureText(second).width);
      if (widest > bestWidth) continue;
      bestWidth = widest;
      lines = [first, second];
    }
    if (lines) return { lines, size, leading, baseline: top + (height - inkHeight - leading) / 2 + ascent };
  }
}

/** Three boxes in one mesh. The sheet is on local +Z. The other faces sample maple at the atlas edge. */
export function makeNoticeboard() {
  const canvas = document.createElement("canvas");
  canvas.width = 2 * SHEET_WIDTH;
  canvas.height = 2 * SHEET_HEIGHT;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  function paint(phrase: string) {
    // Mitered maple rails. Keep the grain at the edges where it can survive the walking camera.
    const maple = ctx.createLinearGradient(0, 0, SHEET_WIDTH - 10, SHEET_HEIGHT);
    maple.addColorStop(0, "#d19b62");
    maple.addColorStop(0.45, "#996039");
    maple.addColorStop(1, "#744b31");
    ctx.fillStyle = maple;
    ctx.fillRect(0, 0, SHEET_WIDTH, SHEET_HEIGHT);
    ctx.strokeStyle = "#663f2966";
    ctx.lineWidth = 1;
    for (let inset = 2; inset <= 8; inset += 3) ctx.strokeRect(inset, inset, SHEET_WIDTH - 2 * inset, SHEET_HEIGHT - 2 * inset);
    for (const x of [0, SHEET_WIDTH]) {
      for (const y of [0, SHEET_HEIGHT]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x === 0 ? 10 : SHEET_WIDTH - 10, y === 0 ? 10 : SHEET_HEIGHT - 10);
        ctx.stroke();
      }
    }

    ctx.fillStyle = "#604930";
    ctx.fillRect(9, 9, SHEET_WIDTH - 18, SHEET_HEIGHT - 18);
    const paper = ctx.createLinearGradient(38, 11, SHEET_WIDTH - 44, 245);
    paper.addColorStop(0, "#fff6dd");
    paper.addColorStop(0.68, "#fff9e9");
    paper.addColorStop(1, "#ebe0c1");
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.lineTo(SHEET_WIDTH - 13, 11);
    ctx.lineTo(SHEET_WIDTH - 12, 237);
    ctx.lineTo(SHEET_WIDTH - 17, 243);
    ctx.lineTo(232, 242);
    ctx.lineTo(134, 244);
    ctx.lineTo(12, 242);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d3c39e";
    ctx.beginPath();
    ctx.moveTo(SHEET_WIDTH - 17, 243);
    ctx.lineTo(SHEET_WIDTH - 18, 236);
    ctx.lineTo(SHEET_WIDTH - 12, 237);
    ctx.fill();
    // Short fibers in the stock, in the same places after each change of posting.
    ctx.fillStyle = "#76583014";
    for (let i = 0; i < 255; i++) {
      const x = 14 + ((i * 71) % (SHEET_WIDTH - 29));
      const y = 14 + ((i * i * 13 + i * 37) % 223);
      ctx.fillRect(x, y, 1 + i % 3, 0.7);
    }
    for (const x of [22, SHEET_WIDTH - 22]) {
      ctx.fillStyle = "#62451d66";
      ctx.beginPath();
      ctx.arc(x + 1, 23, 5, 0, 2 * Math.PI);
      ctx.fill();
      const brass = ctx.createRadialGradient(x - 2, 19, 0, x, 21, 5);
      brass.addColorStop(0, "#fff1b4");
      brass.addColorStop(0.55, "#cba058");
      brass.addColorStop(1, "#806133");
      ctx.fillStyle = brass;
      ctx.beginPath();
      ctx.arc(x, 21, 4.5, 0, 2 * Math.PI);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#315440";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText("Phrase of the day", SHEET_WIDTH / 2, 38);
    ctx.fillStyle = "#b69c65";
    ctx.fillRect(40, 46, SHEET_WIDTH - 80, 1);

    const headline = phrase && fitNoticeboardHeadline(ctx, phrase);
    if (headline) {
      ctx.fillStyle = "#103d2a";
      headline.lines.forEach((line, i) => ctx.fillText(line, SHEET_WIDTH / 2, headline.baseline + i * headline.leading));
    }
    // A short highlight on the glazing leaves the ink clear from the square.
    ctx.strokeStyle = "#fffdf09c";
    ctx.beginPath();
    ctx.moveTo(10, 73);
    ctx.lineTo(10, 10);
    ctx.lineTo(62, 10);
    ctx.stroke();
    texture.needsUpdate = true;
  }
  paint("");

  function box(w: number, h: number, d: number, x: number, y: number, sheet = false) {
    const geometry = new THREE.BoxGeometry(w, h, d).translate(x, y, 0);
    const uv = geometry.getAttribute("uv");
    const normal = geometry.getAttribute("normal");
    for (let i = 0; i < uv.count; i++) {
      if (!sheet || normal.getZ(i) !== 1) uv.setXY(i, 0.012, 0.5);
    }
    return geometry;
  }
  const postX = BOARD.width * 0.36;
  const parts = [box(BOARD.width, 1.22, BOARD.depth, 0, 1.63, true),
    box(0.09, 1.04, 0.10, -postX, 0.52), box(0.09, 1.04, 0.10, postX, 0.52)];
  const geometry = mergeGeometries(parts)!;
  parts.forEach((part) => part.dispose());
  const material = new THREE.MeshLambertMaterial({ map: texture });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "phrase-noticeboard";
  mesh.userData.thin = true;
  mesh.position.set(BOARD.x, 0, BOARD.z);
  mesh.rotation.y = BOARD.rot;
  const footprint = new THREE.Box3().setFromObject(mesh);
  const bounds = footprint.clone().expandByScalar(0.28);
  return { mesh, footprint, bounds, paint, dispose() { geometry.dispose(); material.dispose(); texture.dispose(); } };
}

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Beside the east banca, angled toward the square and the approaches from Juárez.
const x = 44.2, z = -27.7, rot = -1.25, readDistance = 1.6;
const frontX = Math.sin(rot), frontZ = Math.cos(rot);
export const BOARD = {
  x, z, rot, frontX, frontZ,
  readX: x + frontX * readDistance, readZ: z + frontZ * readDistance,
  width: 1.9, depth: 0.14, postSpacing: 1.36, postWidth: 0.11,
} as const;

const WIDTH = 336, HEIGHT = 256, CENTER = WIDTH / 2;

/** Keep articles and short connectors with the words they introduce. */
export function noticeboardHeadline(ctx: Pick<CanvasRenderingContext2D, "font" | "measureText">, phrase: string) {
  const width = WIDTH - 36, height = 180;
  const words = phrase.split(/\s+/);
  const splits = words.flatMap((word, i) => i < words.length - 1 && !/^(?:[¿¡])?(?:a|al|de|del|el|en|la|las|los|o|por|un|una|y)$/i.test(word) ? [i + 1] : []);
  const short = [[phrase], ...splits.map(i => [words.slice(0, i).join(" "), words.slice(i).join(" ")])];
  const fit = (candidates: string[][], maxSize: number, minSize: number) => {
    for (let size = maxSize; size >= minSize; size -= 2) {
      ctx.font = `900 ${size}px "Arial Black", "DejaVu Sans", Arial, sans-serif`;
      const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } = ctx.measureText(phrase);
      const leading = Math.max(size * 0.92, ascent + descent + 2);
      let best: { lines: string[]; leading: number; baseline: number } | undefined;
      let bestWidth = width;
      for (const lines of candidates) {
        const inkHeight = ascent + descent + (lines.length - 1) * leading;
        if (inkHeight > height || (best && lines.length > best.lines.length)) continue;
        const widest = Math.max(...lines.map(line => ctx.measureText(line).width));
        if (widest <= bestWidth) {
          best = { lines, leading, baseline: 52 + (height - inkHeight) / 2 + ascent };
          bestWidth = widest;
        }
      }
      if (best) return best;
    }
  };
  const compact = fit([[phrase]], 108, 40) ?? fit(short, 108, 24);
  if (compact) return compact;
  const long = splits.flatMap((i, k) => splits.slice(k + 1).map(j =>
    [words.slice(0, i).join(" "), words.slice(i, j).join(" "), words.slice(j).join(" ")]));
  return fit(long, 108, 24) ?? fit([...short, ...long], 22, 18);
}

/** Three boxes in one mesh. All faces sample the painted rail at the atlas edge except the south-facing sheet. */
export function makeNoticeboard() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  function paint(phrase: string) {
    // Painted blue-green rails and a narrow glazed tile border, all on the same atlas.
    const rail = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    rail.addColorStop(0, "#398d89");
    rail.addColorStop(0.55, "#226e70");
    rail.addColorStop(1, "#155559");
    ctx.fillStyle = rail;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let side = 0; side < 4; side++) {
      const [halfWidth, halfHeight] = side % 2 ? [HEIGHT / 2, CENTER] : [CENTER, HEIGHT / 2];
      ctx.save();
      ctx.translate(CENTER, HEIGHT / 2);
      ctx.rotate(side * Math.PI / 2);
      const start = -halfWidth + 5;
      for (let x = start; x + 9 <= halfWidth - 5; x += 10) {
        ctx.fillStyle = "#f4e2ba";
        ctx.fillRect(x, 4 - halfHeight, 9, 5);
        ctx.fillStyle = (x - start) % 20 === 0 ? "#ae5437" : "#2c7180";
        ctx.fillRect(x + 3, 5 - halfHeight, 3, 3);
      }
      ctx.restore();
    }

    ctx.fillStyle = "#125458";
    ctx.fillRect(9, 9, WIDTH - 18, HEIGHT - 18);
    const paper = ctx.createLinearGradient(38, 11, WIDTH - 44, 245);
    paper.addColorStop(0, "#fff6dd");
    paper.addColorStop(0.68, "#fff9e9");
    paper.addColorStop(1, "#ebe0c1");
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.lineTo(WIDTH - 13, 11);
    ctx.lineTo(WIDTH - 12, 237);
    ctx.lineTo(WIDTH - 17, 243);
    ctx.lineTo(CENTER + 26, 242);
    ctx.lineTo(CENTER - 39, 244);
    ctx.lineTo(12, 242);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d3c39e";
    ctx.beginPath();
    ctx.moveTo(WIDTH - 17, 243);
    ctx.lineTo(WIDTH - 18, 236);
    ctx.lineTo(WIDTH - 12, 237);
    ctx.fill();
    // Short fibers in the stock, in the same places after each change of posting.
    ctx.fillStyle = "#76583014";
    for (let i = 0; i < 220; i++) {
      const x = 14 + ((i * 71) % (WIDTH - 29));
      const y = 14 + ((i * i * 13 + i * 37) % 223);
      ctx.fillRect(x, y, 1 + i % 3, 0.7);
    }
    for (const x of [22, WIDTH - 22]) {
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
    ctx.fillStyle = "#215e5d";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText("Frase del día", CENTER, 38);
    ctx.fillStyle = "#bd7751";
    ctx.fillRect(40, 46, WIDTH - 80, 1);

    const headline = phrase && noticeboardHeadline(ctx, phrase);
    if (headline) {
      ctx.fillStyle = "#134749";
      headline.lines.forEach((text, i) => ctx.fillText(text, CENTER, headline.baseline + i * headline.leading));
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
  const parts = [box(BOARD.width, 1.22, BOARD.depth, 0, 1.63, true),
    box(BOARD.postWidth, 1.04, 0.10, -BOARD.postSpacing / 2, 0.52),
    box(BOARD.postWidth, 1.04, 0.10, BOARD.postSpacing / 2, 0.52)];
  const geometry = mergeGeometries(parts)!;
  parts.forEach((part) => part.dispose());
  const material = new THREE.MeshLambertMaterial({ map: texture });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "phrase-noticeboard";
  mesh.userData.thin = mesh.userData.wholeBoard = true;
  mesh.position.set(BOARD.x, 0, BOARD.z);
  mesh.rotation.y = BOARD.rot;
  const bounds = new THREE.Box3().setFromObject(mesh).expandByScalar(0.28);
  return { mesh, bounds, paint, dispose() { geometry.dispose(); material.dispose(); texture.dispose(); } };
}

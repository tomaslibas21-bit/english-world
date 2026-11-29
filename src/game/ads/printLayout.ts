import { PerspectiveCamera, Vector3 } from "three";
import { adGloss } from "../../content/ads";
import type { Ad, AdText } from "../../content/ads/types";
import { splitUnits } from "../../convo/compose";
import { adView, type AdSpot } from "./spots";

export const PRINT_HEIGHT = 1000;
export const BOARD_GUTTER = 8;
export const PHONE_VIEW = { width: 390, height: 844, fov: 50, dpr: 3 };
export const PRINT_TARGETS = { headline: 18, headlineGloss: 11, subline: 12, sublineGloss: 9 } as const;
export type PrintRole = keyof typeof PRINT_TARGETS;

interface Rect { x: number; y: number; width: number; height: number }
interface PrintWord { role: PrintRole; text: string; x: number; baseline: number; width: number; cap: number }

export const printWidth = (spot: AdSpot) => PRINT_HEIGHT * spot.size[0] / spot.size[1];

// Nominal Arial Bold advances in thousandths of an em, in printable ASCII order. Latin accents
// keep their base letter's advance. Canvas fits the final font into these deterministic columns.
const ADVANCE = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];
function textWidth(text: string, cap: number) {
  let units = 0;
  for (const char of text.normalize("NFD").replace(/\p{M}/gu, "")) {
    const code = char.codePointAt(0)!;
    units += ADVANCE[code - 32] ?? ("«»¿¡‘’“”„".includes(char) ? 470 : 740);
  }
  return units * cap / 716;
}

export function pictureContain(width: number, height: number, area: Rect) {
  const scale = Math.min(area.width / width, area.height / height);
  const w = width * scale, h = height * scale;
  return { source: [0, 0, width, height] as const,
    destination: [area.x + (area.width - w) / 2, area.y + (area.height - h) / 2, w, h] as const };
}

function interlinear(line: AdText | undefined, target: "es" | "en", gloss: (line: AdText) => string) {
  if (!line) return [];
  const meanings = splitUnits(gloss(line));
  return splitUnits(line[target]).map((text, index) => ({
    text, gloss: meanings[index] === "—" ? "" : meanings[index] ?? "",
  }));
}

function rows(words: ReturnType<typeof interlinear>, role: "headline" | "subline", cap: number, maxWidth: number) {
  const glossCap = cap * (role === "headline" ? 0.66 : 0.74);
  const gap = cap * 0.38;
  const result: PrintWord[] = [];
  let columns: { text: string; gloss: string; width: number }[] = [];
  let width = 0;
  let y = 0;
  function finish() {
    let x = (maxWidth - width) / 2;
    const hasGloss = columns.some((column) => column.gloss);
    for (const column of columns) {
      const center = x + column.width / 2;
      result.push({ role, text: column.text, x: center, baseline: y + cap * 1.32, width: column.width, cap });
      if (column.gloss) result.push({ role: role === "headline" ? "headlineGloss" : "sublineGloss",
        text: column.gloss, x: center, baseline: y + cap * 1.63 + glossCap * 1.18, width: column.width, cap: glossCap });
      x += column.width + gap;
    }
    y += hasGloss ? cap * 1.79 + glossCap * 1.5 : cap * 1.68;
    columns = [];
    width = 0;
  }
  for (const word of words) {
    const w = Math.min(maxWidth, Math.max(textWidth(word.text, cap), textWidth(word.gloss, glossCap)) + cap * 0.10);
    if (columns.length && width + gap + w > maxWidth) finish();
    width += (columns.length ? gap : 0) + w;
    columns.push({ ...word, width: w });
  }
  if (columns.length) finish();
  return { words: result, height: y };
}

function projection(spot: AdSpot, fov: number, distance: number, viewportHeight: number) {
  const eye = adView(spot, distance);
  const lens = new PerspectiveCamera(fov, PHONE_VIEW.width / viewportHeight, 0.1, 900);
  lens.position.set(eye.x, eye.y, eye.z);
  lens.lookAt(...spot.position);
  lens.updateMatrixWorld(true);
  const point = new Vector3();
  const project = (x: number, y: number) => {
    const tx = (x / printWidth(spot) - 0.5) * spot.size[0];
    const ty = (0.5 - y / PRINT_HEIGHT) * spot.size[1];
    return point.set(spot.position[0] + tx * Math.cos(spot.facing), spot.position[1] + ty,
      spot.position[2] - tx * Math.sin(spot.facing)).project(lens);
  };
  return { lens, project, cap: (x: number, y: number, cap: number) => {
    const baseline = project(x, y).y;
    return Math.abs(project(x, y - cap).y - baseline) * viewportHeight / 2;
  } };
}

function referenceProjection(spot: AdSpot, fov = PHONE_VIEW.fov, distance = spot.distance ?? 5, viewportHeight = PHONE_VIEW.height) {
  const view = projection(spot, fov, distance, viewportHeight);
  const corners = [0, printWidth(spot)].flatMap((x) => [0, PRINT_HEIGHT].map((y) => view.project(x, y).clone()));
  const span = (values: number[]) => Math.max(...values) - Math.min(...values);
  const width = span(corners.map((p) => p.x)) * PHONE_VIEW.width / 2;
  const height = span(corners.map((p) => p.y)) * viewportHeight / 2;
  // The reading probe widens the lens as needed to show the full board on a portrait phone.
  const scale = Math.max(1, width / (PHONE_VIEW.width - 18), height / (viewportHeight - 18));
  if (scale > 1) {
    view.lens.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * scale) * 180 / Math.PI;
    view.lens.updateProjectionMatrix();
  }
  return { ...view, width: width / scale, height: height / scale };
}

/** CSS-pixel cap heights at the board's normal eye position, independent of texture resolution or DPR. */
export function printReadability(spot: AdSpot, words: readonly PrintWord[],
  { fov = PHONE_VIEW.fov, distance = spot.distance ?? 5, height = PHONE_VIEW.height } = {}) {
  return measurePrint(words, referenceProjection(spot, fov, distance, height).cap);
}

function measurePrint(words: readonly PrintWord[], cap: ReturnType<typeof projection>["cap"]) {
  const result: Record<PrintRole, number | null> = { headline: null, headlineGloss: null, subline: null, sublineGloss: null };
  for (const word of words) {
    const pixels = cap(word.x, word.baseline, word.cap);
    result[word.role] = Math.min(result[word.role] ?? Infinity, pixels);
  }
  return result;
}

export function layoutBoardPrint(spot: AdSpot, ad: Ad, target: "es" | "en", gloss = adGloss) {
  const width = printWidth(spot);
  const view = referenceProjection(spot);
  const capPx = view.cap(width / 2, PRINT_HEIGHT / 2, 1);
  const headline = interlinear(ad.headline, target, gloss);
  const subline = interlinear(ad.lines[0], target, gloss);
  const pad = PRINT_HEIGHT * 0.027;
  const band = PRINT_HEIGHT * (spot.kind === "wall" ? 0.082 : 0.102);
  const top = spot.signature === "top" ? band + pad : pad;
  const bottom = spot.signature === "top" ? PRINT_HEIGHT - pad : PRINT_HEIGHT - band - pad;
  const pictureAspect = spot.id === "library-door" && ad.open?.kind === "book" ? 0.65 : 1;

  function candidate(side: number, scale: number, squeeze: number) {
    const available = width - 2 * pad;
    const textW = side ? available * (1 - side) - pad : available;
    const title = rows(headline, "headline", 19.2 * scale / capPx, textW / squeeze);
    const copy = rows(subline, "subline", 13.2 * scale / capPx, textW / squeeze);
    const copyTop = title.height + pad * 0.6;
    const textHeight = copyTop + copy.height;
    const room = bottom - top;
    const left = pad + (side ? available - textW : 0);
    const y = side ? top + Math.max(0, (room - textHeight) / 2) : top;
    const abovePicture = !side && spot.signature === "above-picture";
    const pictureTop = y + textHeight + pad * 0.65;
    const pictureArea = side
      ? { x: pad, y: top, width: available * side, height: room }
      : { x: pad, y: pictureTop + (abovePicture ? band : 0), width: available, height: room - textHeight - pad * 0.65 };
    const [, , w, h] = pictureContain(pictureAspect, 1, pictureArea).destination;
    const fits = textHeight <= room && h >= PRINT_HEIGHT * 0.18 && w >= width * 0.13;
    const score = fits ? Math.min(w, h * pictureAspect) / width + scale * 0.38 - (1 - squeeze) * 0.7 : -Infinity;
    const words = title.words.map((word) => ({ ...word, x: left + word.x * squeeze, width: word.width * squeeze, baseline: y + word.baseline }))
      .concat(copy.words.map((word) => ({ ...word, x: left + word.x * squeeze, width: word.width * squeeze, baseline: y + copyTop + word.baseline })));
    return { words, pictureArea, score, signature: { x: 0, y: spot.signature === "top" ? 0 : abovePicture ? pictureTop : PRINT_HEIGHT - band, width, height: band } };
  }

  let best = candidate(0, 0.5, 0.84);
  for (const scale of [1.3, 1.2, 1.1, 1, 0.98, 0.96, 0.94, 0.92, 0.84, 0.76, 0.66, 0.58]) {
    for (const side of [0, 0.22, 0.28, 0.34, 0.40]) for (const squeeze of [1, 0.88, 0.78, 0.70]) {
      const layout = candidate(side, scale, squeeze);
      const sizes = measurePrint(layout.words, view.cap);
      const readable = (Object.keys(PRINT_TARGETS) as PrintRole[]).every((role) => sizes[role] === null || sizes[role] >= PRINT_TARGETS[role]);
      const score = layout.score + (readable ? 2 : scale);
      if (score > best.score) best = { ...layout, score };
    }
  }
  return best;
}

export function boardTextureSizes(spots: readonly AdSpot[]) {
  const tiles = spots.map((spot) => {
    const view = referenceProjection(spot);
    // Keep square physical texels, even on a sign viewed at an angle.
    const height = Math.min(1152, 1280 * spot.size[1] / spot.size[0],
      PHONE_VIEW.dpr * Math.max(view.height, view.width * spot.size[1] / spot.size[0]));
    return { width: height * spot.size[0] / spot.size[1], height };
  });
  const scale = Math.min(1, Math.sqrt(38_500_000 / boardTextureBytes(tiles)));
  return tiles.map(({ width, height }) => ({ width: Math.ceil(width * scale), height: Math.ceil(height * scale) }));
}

export function boardTextureBytes(tiles: readonly { width: number; height: number }[]) {
  return tiles.reduce((sum, { width, height }) => sum + (width + 2 * BOARD_GUTTER) * (height + 2 * BOARD_GUTTER) * 4 * 4 / 3, 0);
}

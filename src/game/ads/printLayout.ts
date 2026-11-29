import { PerspectiveCamera, Vector2, Vector3 } from "three";
import { adGloss } from "../../content/ads";
import type { Ad, AdText } from "../../content/ads/types";
import { splitUnits } from "../../convo/compose";
import { FOLLOW } from "../camera";
import type { AdSpot } from "./spots";
import { adPrintPoint, READING_VIEWPORTS } from "./readingView";

export const PRINT_HEIGHT = 1000;
export const BOARD_GUTTER = 8;
const PHONE_VIEW = READING_VIEWPORTS.portrait;
export const READING_TEXTURE = { width: 2032, height: 1856 };
export const NORMAL_HEADLINE_PX = 14;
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
  })).map((word) => ({ ...word, advance: Math.max(textWidth(word.text, 1), textWidth(word.gloss, 0.65)) + 0.06 }));
}

function rows(words: ReturnType<typeof interlinear>, role: "headline" | "subline", cap: number, maxWidth: number) {
  const glossCap = cap * 0.65;
  const gap = cap * 0.16;
  const result: PrintWord[] = [];
  let columns: { text: string; gloss: string; width: number }[] = [];
  let width = 0, y = 0, count = 0;
  function finish() {
    let x = (maxWidth - width) / 2;
    const hasGloss = columns.some((column) => column.gloss);
    for (const column of columns) {
      const center = x + column.width / 2;
      result.push({ role, text: column.text, x: center, baseline: y + cap * 1.15, width: column.width, cap });
      if (column.gloss) result.push({ role: role === "headline" ? "headlineGloss" : "sublineGloss",
        text: column.gloss, x: center, baseline: y + cap * 1.98, width: column.width, cap: glossCap });
      x += column.width + gap;
    }
    y += hasGloss ? cap * 2.19 : cap * 1.40;
    count++;
    columns = [];
    width = 0;
  }
  for (const word of words) {
    const w = Math.min(maxWidth, word.advance * cap);
    if (columns.length && width + gap + w > maxWidth) finish();
    width += (columns.length ? gap : 0) + w;
    columns.push({ ...word, width: w });
  }
  if (columns.length) finish();
  return { words: result, height: y, count };
}

/** Resting portrait-phone follow arm from the playable approach, on level ground. */
export function normalPhoneCamera(spot: AdSpot) {
  const [x, , z] = spot.position;
  const [px, pz] = spot.approach?.[1] ?? [x, z];
  const heading = Math.atan2(x - px, z - pz);
  // The 11.5 m arm starts at the chest, leaving the eye about 12.2 m from the player's feet.
  const { pitch, dist: distance } = FOLLOW;
  const ground = spot.floor ?? 0;
  const camera = new PerspectiveCamera(50, PHONE_VIEW.width / PHONE_VIEW.height, 0.1, 900);
  camera.position.set(px - Math.sin(heading) * Math.cos(pitch) * distance, ground + 1.35 + Math.sin(pitch) * distance,
    pz - Math.cos(heading) * Math.cos(pitch) * distance);
  camera.lookAt(px, ground + 1.45, pz);
  camera.setViewOffset(PHONE_VIEW.width, PHONE_VIEW.height, 0, -PHONE_VIEW.height * 0.12, PHONE_VIEW.width, PHONE_VIEW.height);
  camera.updateMatrixWorld(true);
  return camera;
}

/** Minimum CSS-pixel cap height of each text role under the given lens. */
export function printReadability(spot: AdSpot, words: readonly PrintWord[], camera: PerspectiveCamera,
  { width, height }: { width: number; height: number } = PHONE_VIEW) {
  const pw = printWidth(spot);
  const project = (x: number, y: number) => {
    const p = adPrintPoint(spot, x / pw, y / PRINT_HEIGHT).project(camera);
    return new Vector2(p.x * width / 2, p.y * height / 2);
  };
  const result: Record<PrintRole, number | null> = { headline: null, headlineGloss: null, subline: null, sublineGloss: null };
  for (const { role, x, baseline, cap } of words) {
    const pixels = Math.abs(project(x, baseline - cap).y - project(x, baseline).y);
    result[role] = Math.min(result[role] ?? Infinity, pixels);
  }
  return result;
}

export function layoutBoardPrint(spot: AdSpot, ad: Ad, target: "es" | "en", gloss = adGloss, walking = false) {
  const width = printWidth(spot);
  const follow = normalPhoneCamera(spot);
  const pxPerCap = printReadability(spot, [{ role: "headline", text: "H", x: width / 2,
    baseline: PRINT_HEIGHT / 2, width: 0, cap: 1 }], follow).headline!;
  const headline = interlinear(ad.headline, target, gloss);
  const subline = interlinear(ad.lines[0], target, gloss);
  const titleRows = new Map<string, ReturnType<typeof rows>>();
  const copyRows = new Map<string, ReturnType<typeof rows>>();
  const pad = PRINT_HEIGHT * 0.018;
  const band = PRINT_HEIGHT * 0.067;
  const top = spot.signature === "top" ? band + pad : pad;
  const bottom = spot.signature === "top" ? PRINT_HEIGHT - pad : PRINT_HEIGHT - band - pad;
  const pictureAspect = spot.id === "library-door" && ad.open?.kind === "book" ? 0.65 : 1;
  const minimumPicture = spot.stand || spot.kind === "poster" ? 0.40 : spot.kind === "wall" ? 0.25 : 0.31;

  function candidate(side: number, hybrid: boolean, cap: number, ratio: number, squeeze: number) {
    const available = width - 2 * pad;
    const sideWidth = side ? available * (1 - side) - pad : available;
    const titleW = hybrid ? available : sideWidth;
    const titleKey = `${cap}:${titleW / squeeze}`;
    const copyKey = `${cap * ratio}:${sideWidth / squeeze}`;
    let title = titleRows.get(titleKey);
    let copy = copyRows.get(copyKey);
    if (!title) titleRows.set(titleKey, title = rows(headline, "headline", cap, titleW / squeeze));
    if (!copy) copyRows.set(copyKey, copy = rows(subline, "subline", cap * ratio, sideWidth / squeeze));
    const copyTop = title.height + pad * 0.38;
    const textHeight = copyTop + copy.height;
    const room = bottom - top;
    const left = pad + available - sideWidth;
    const y = side && !hybrid ? top + Math.max(0, (room - textHeight) / 2) : top;
    const abovePicture = !side && spot.signature === "above-picture";
    const pictureTop = side ? (hybrid ? y + copyTop : top) : y + textHeight + pad * 0.63;
    const pictureArea = { x: pad, y: pictureTop + (abovePicture ? band : 0),
      width: side ? available * side : available, height: bottom - pictureTop };
    const [, , , pictureHeight] = pictureContain(pictureAspect, 1, pictureArea).destination;
    const fits = textHeight <= room && copy.count <= 2 && pictureHeight >= PRINT_HEIGHT * minimumPicture;
    const normalCap = cap * pxPerCap;
    const readingCap = PHONE_VIEW.width * 0.7 / width * cap;
    const titleRead = Math.min(readingCap / 19.2, 1), copyRead = Math.min(readingCap * ratio / 15.0, 1);
    const readingScore = titleRead + copyRead + Math.min(titleRead, copyRead);
    const score = !fits ? -Infinity : walking
      ? Math.min(normalCap / (NORMAL_HEADLINE_PX + 0.9), 1) * 28 + squeeze * 1.1 + ratio * 1.8 + pictureHeight / 1700
      : readingScore * 7 + cap / 1000 * 8 + cap * ratio / 1000 * 9 + squeeze * 0.65 + pictureHeight / 2100 + ratio * 0.7;
    const position = (word: PrintWord, rowLeft: number, rowTop: number) => ({ ...word, x: rowLeft + word.x * squeeze,
      width: word.width * squeeze, baseline: rowTop + word.baseline });
    const words = title.words.map((word) => position(word, hybrid ? pad : left, y))
      .concat(copy.words.map((word) => position(word, left, y + copyTop)));
    return { words, pictureArea, score, signature: { x: 0, y: spot.signature === "top" ? 0 : abovePicture ? pictureTop : PRINT_HEIGHT - band, width, height: band } };
  }

  let best = candidate(0, false, 25, 0.6, 0.67);
  const ratios = walking ? [0.80, 0.70, 0.60, 0.50, 0.42, 0.35] : [0.85, 0.80, 0.74, 0.70, 0.65, 0.60];
  const squeezes = walking ? [1, 0.85, 0.70, 0.58, 0.48, 0.41] : [1, 0.87, 0.74, 0.64, 0.55, 0.49];
  for (const cap of [190, 180, 170, 161, 155, 150, 145, 141, 136, 132, 128, 124, 120, 117, 113, 110, 106, 103, 97, 91, 85, 79, 73, 66, 59, 52, 45]) {
    for (const side of [0, 0.36, 0.43, 0.50, 0.58]) for (const squeeze of squeezes) {
      for (const ratio of ratios) for (const hybrid of side ? [false, true] : [false]) {
        const layout = candidate(side, hybrid, cap, ratio, squeeze);
        if (layout.score > best.score) best = layout;
      }
    }
  }
  return best;
}

export function boardTextureSizes(spots: readonly AdSpot[]) {
  const tiles = spots.map((spot) => {
    const aspect = spot.size[0] / spot.size[1];
    const height = Math.min(690, 1050 / aspect, spot.size[0] >= 5 ? 420 : 690);
    return { width: height * aspect, height };
  });
  const scale = Math.min(1, Math.sqrt((39_300_000 - boardTextureBytes([READING_TEXTURE])) / boardTextureBytes(tiles)));
  return tiles.map(({ width, height }) => ({ width: Math.ceil(width * scale), height: Math.ceil(height * scale) }));
}

export function boardTextureBytes(tiles: readonly { width: number; height: number }[]) {
  return tiles.reduce((sum, { width, height }) => sum + (width + 2 * BOARD_GUTTER) * (height + 2 * BOARD_GUTTER) * 4 * 4 / 3, 0);
}

import { PerspectiveCamera, Vector2, Vector3 } from "three";
import { adGloss } from "../../content/ads";
import type { Ad, AdText } from "../../content/ads/types";
import { splitUnits } from "../../convo/compose";
import { FOLLOW } from "../camera";
import type { AdSpot } from "./spots";
import { adPrintPoint, readingFrameSize, READING_VIEWPORTS } from "./readingView";

export const PRINT_HEIGHT = 1000;
export const BOARD_GUTTER = 8;
const PHONE_VIEW = READING_VIEWPORTS.portrait;
export const READING_TEXTURE = { width: 2032, height: 1856 };
export const NORMAL_HEADLINE_PX = 14;
export const PRINT_TARGETS = { headline: 18, headlineGloss: 11, subline: 12, sublineGloss: 9 } as const;
export const MIN_PRINT_SCALE = 0.92;
// A cap is about 0.716 em. Keep a little extra room for painted outlines.
export const MIN_WORD_GAP = 0.3 / 0.716;
export const MURAL_GLOSS_CAP_PX = 14 * 0.716;
export const MURAL_TARGET_GAP_PX = 4.5;
export const MURAL_ROW_GAP_PX = 8.5;
export type PrintRole = keyof typeof PRINT_TARGETS;

interface Rect { x: number; y: number; width: number; height: number }
interface PrintWord { role: PrintRole; text: string; x: number; baseline: number; width: number; cap: number; scale: number }
type Measure = (text: string, gloss: boolean) => number;

// The trattoria's window band needs shorter copy for these two exchanges.
const TRATTORIA_SHORT_COPY: Record<string, AdText> = {
  "pc-ad-003": { es: "Viene | con | tortillas.", en: "Comes | with | tortillas.", lt: "Ateina | su | tortilijomis." },
  "pc-ad-013": { es: "Más despacio, | por favor.", en: "More slowly, | please.", lt: "Lėčiau, | prašau." },
};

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

function interlinear(line: AdText | undefined, target: "es" | "en", gloss: (line: AdText) => string, measure: Measure) {
  if (!line) return [];
  const meanings = splitUnits(gloss(line));
  return splitUnits(line[target]).map((text, index) => {
    const meaning = meanings[index] === "—" ? "" : (meanings[index] ?? "").replace(/\s+/g, " ");
    return { text, gloss: meaning, glued: meanings[index] === "—",
      advance: Math.max(measure(text, false), measure(meaning, true) * 0.65) + 0.08 };
  });
}

function rows(words: ReturnType<typeof interlinear>, role: "headline" | "subline", cap: number, maxWidth: number,
  muralPixels = 0) {
  const mural = muralPixels > 0;
  const glossCap = cap * 0.65;
  const gap = cap * MIN_WORD_GAP / MIN_PRINT_SCALE;
  const result: PrintWord[] = [];
  const strips: Rect[] = [];
  let columns: { text: string; gloss: string; width: number }[] = [];
  let width = 0, y = 0, count = 0;
  function finish() {
    let x = (maxWidth - width) / 2;
    const hasGloss = columns.some((column) => column.gloss);
    const targetBaseline = y + cap * 1.10;
    // Include descenders and half the target stroke before the clear strip gap.
    const stripTop = mural ? targetBaseline + cap * 0.28 + (MURAL_TARGET_GAP_PX + 0.5) / muralPixels : 0;
    const glossBaseline = mural ? stripTop + glossCap * 1.26 : y + cap * 1.93;
    if (mural && hasGloss) {
      const stripWidth = Math.min(maxWidth, width + glossCap * 0.36);
      strips.push({ x: (maxWidth - stripWidth) / 2, y: glossBaseline - glossCap * 1.26,
        width: stripWidth, height: glossCap * 1.60 });
    }
    for (const column of columns) {
      const center = x + column.width / 2;
      result.push({ role, text: column.text, x: center, baseline: targetBaseline, width: column.width, cap, scale: 1 });
      if (column.gloss) result.push({ role: role === "headline" ? "headlineGloss" : "sublineGloss",
        text: column.gloss, x: center, baseline: glossBaseline, width: column.width, cap: glossCap, scale: 1 });
      x += column.width + gap;
    }
    y = mural && hasGloss ? stripTop + glossCap * 1.60 + MURAL_ROW_GAP_PX / muralPixels :
      y + (hasGloss ? cap * 2.13 : cap * 1.36);
    count++;
    columns = [];
    width = 0;
  }
  for (let index = 0; index < words.length;) {
    const start = index++;
    while (words[index - 1].glued && index < words.length) index++;
    const group = words.slice(start, index);
    const groupWidth = group.reduce((sum, word) => sum + word.advance * cap, (group.length - 1) * gap);
    if (groupWidth > maxWidth) return { words: [], strips: [], height: Infinity, count: Infinity };
    if (columns.length && width + gap + groupWidth > maxWidth) finish();
    width += (columns.length ? gap : 0) + groupWidth;
    columns.push(...group.map((word) => ({ ...word, width: word.advance * cap })));
  }
  if (columns.length) finish();
  return { words: result, strips, height: y - (mural && strips.length ? MURAL_ROW_GAP_PX / muralPixels : 0), count };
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

export function layoutBoardPrint(...board: Parameters<typeof boardPrint>): BoardPrint {
  const steps = boardPrint(...board);
  for (;;) { const step = steps.next(); if (step.done) return step.value; }
}
export type BoardPrint = ReturnType<typeof boardPrint> extends Generator<void, infer Print> ? Print : never;

/** The same in small steps, one for each size that is tried. */
export function* boardPrint(spot: AdSpot, ad: Ad, target: "es" | "en", gloss = adGloss, walking = false,
  measure: Measure = (text) => textWidth(text, 1)) {
  const width = printWidth(spot);
  const pxPerCap = walking ? printReadability(spot, [{ role: "headline", text: "H", x: width / 2,
    baseline: PRINT_HEIGHT / 2, width: 0, cap: 1, scale: 1 }], normalPhoneCamera(spot)).headline! : 0;
  const headline = interlinear(ad.headline, target, gloss, measure);
  const copyLine = spot.id === "trattoria-wall" ? TRATTORIA_SHORT_COPY[ad.id] ?? ad.lines[0] : ad.lines[0];
  const subline = interlinear(copyLine, target, gloss, measure);
  const titleRows = new Map<string, ReturnType<typeof rows>>();
  const copyRows = new Map<string, ReturnType<typeof rows>>();
  const pad = PRINT_HEIGHT * 0.018;
  const textWidth = !walking ? spot.readingTextWidth : undefined;
  const mural = spot.kind === "wall";
  const band = PRINT_HEIGHT * 0.067;
  const top = spot.signature === "top" ? band + pad : pad;
  const bottom = spot.signature === "top" ? PRINT_HEIGHT - pad : PRINT_HEIGHT - band - pad;
  const pictureAspect = spot.id === "library-door" && ad.open?.kind === "book" ? 0.65 : 1;
  const minimumPicture = mural ? 0.28 : walking ? 0.24 : spot.stand || spot.kind === "poster" ? 0.40 : 0.31;
  const { maxWidth, maxHeight } = readingFrameSize(spot, PHONE_VIEW);
  const readingPxPerCap = Math.min(PHONE_VIEW.width * maxWidth / width, PHONE_VIEW.height * maxHeight / PRINT_HEIGHT);

  function candidate(side: number, hybrid: boolean, cap: number, ratio: number, squeeze: number) {
    const available = width - 2 * pad;
    const textArea = textWidth ? width * textWidth : available;
    const sideWidth = side ? available * (1 - side) - pad : textArea;
    const titleW = hybrid ? textArea : sideWidth;
    const titleKey = `${cap}:${titleW / squeeze}`;
    const copyKey = `${cap * ratio}:${sideWidth / squeeze}`;
    let title = titleRows.get(titleKey);
    let copy = copyRows.get(copyKey);
    if (!title) titleRows.set(titleKey, title = rows(headline, "headline", cap, titleW / squeeze, mural ? readingPxPerCap : 0));
    if (!copy) copyRows.set(copyKey, copy = rows(subline, "subline", cap * ratio, sideWidth / squeeze, mural ? readingPxPerCap : 0));
    const copyTop = title.height + (mural ? MURAL_ROW_GAP_PX / readingPxPerCap : pad * 0.38);
    const textHeight = copyTop + copy.height;
    const room = bottom - top;
    const left = side ? pad + available - sideWidth : (width - sideWidth) / 2;
    const y = side && !hybrid ? top + Math.max(0, (room - textHeight) / 2) : top;
    const abovePicture = !side && spot.signature === "above-picture";
    const pictureTop = side ? (hybrid ? y + copyTop : top) : y + textHeight + pad * 0.63;
    const pictureArea = { x: pad, y: pictureTop + (abovePicture ? band : 0),
      width: side ? available * side : available, height: bottom - pictureTop - (abovePicture ? band : 0) };
    const [, , , pictureHeight] = pictureContain(pictureAspect, 1, pictureArea).destination;
    const fits = textHeight <= room && pictureHeight >= PRINT_HEIGHT * minimumPicture;
    const normalCap = cap * pxPerCap;
    const readingCap = readingPxPerCap * cap;
    const titleRead = Math.min(readingCap / (mural ? 22 : 21.5), 1);
    const copyRead = Math.min(readingCap * ratio / (mural ? 22 : 17), 1);
    const readingScore = titleRead + copyRead + 3 * Math.min(titleRead, copyRead);
    const score = !fits ? -Infinity : walking
      ? Math.min(normalCap / (NORMAL_HEADLINE_PX + 0.9), 1) * 28 + squeeze * 1.1 + ratio * 1.8 + pictureHeight / 1700
      : readingScore * 7 + cap / 1000 * 8 + cap * ratio / 1000 * 9 + squeeze * 1.4 + pictureHeight / 2100
        + ratio * 0.7 - Math.max(0, copy.count - 2) * 0.24;
    return { title, copy, titleX: hybrid ? pad : left, copyX: left, titleY: y, copyY: y + copyTop, squeeze,
      pictureArea, score, signature: { x: 0, y: spot.signature === "top" ? 0 : abovePicture ? pictureTop : PRINT_HEIGHT - band, width, height: band } };
  }

  let best = candidate(mural ? 0.28 : 0, false, 12, 0.6, 1);
  const ratios = walking ? [0.80, 0.70, 0.60, 0.50, 0.42, 0.35, 0.28] : [0.90, 0.85, 0.80, 0.74, 0.70, 0.65, 0.60];
  const sides = mural ? [0.16, 0.18, 0.20, 0.24, 0.28] : textWidth ? [0] : [0, 0.34, 0.36, 0.43, 0.50, 0.58];
  // No layout with this cap or a smaller one can be better than this: both terms only fall with the cap.
  const most = (cap: number) => {
    if (walking) return Math.min(cap * pxPerCap / (NORMAL_HEADLINE_PX + 0.9), 1) * 28 + 1.1 + ratios[0] * 1.8 + PRINT_HEIGHT / 1700;
    const title = Math.min(readingPxPerCap * cap / (mural ? 22 : 21.5), 1), copy = Math.min(readingPxPerCap * cap * ratios[0] / (mural ? 22 : 17), 1);
    return (title + copy + 3 * Math.min(title, copy)) * 7 + cap / 1000 * 8 + cap * ratios[0] / 1000 * 9 + 1.4 + PRINT_HEIGHT / 2100 + ratios[0] * 0.7;
  };
  for (let cap = walking ? 238 : 194; cap >= 40 && most(cap) + 1e-9 > best.score; cap -= walking ? 4 : 2) {
    yield;
    for (const side of sides) for (const squeeze of [1, MIN_PRINT_SCALE]) {
      for (const ratio of ratios) for (const hybrid of side && (!mural || !walking) ? [false, true] : [false]) {
        const layout = candidate(side, hybrid, cap, ratio, squeeze);
        if (layout.score > best.score) best = layout;
      }
    }
  }
  const place = (word: PrintWord, x: number, y: number) => ({ ...word, x: x + word.x * best.squeeze,
    width: word.width * best.squeeze, baseline: y + word.baseline, scale: best.squeeze });
  const placeStrip = (strip: Rect, x: number, y: number) => ({ ...strip, x: x + strip.x * best.squeeze,
    y: y + strip.y, width: strip.width * best.squeeze });
  return {
    words: best.title.words.map((word) => place(word, best.titleX, best.titleY))
      .concat(best.copy.words.map((word) => place(word, best.copyX, best.copyY))),
    glossStrips: best.title.strips.map((strip) => placeStrip(strip, best.titleX, best.titleY))
      .concat(best.copy.strips.map((strip) => placeStrip(strip, best.copyX, best.copyY))),
    targetOutline: mural ? 1 / readingPxPerCap : 0,
    pictureArea: best.pictureArea,
    signature: best.signature,
  };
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

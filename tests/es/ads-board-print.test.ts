import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { expect, it, vi } from "vitest";
import { townCanvasDocument } from "../../tools/town-canvas-stub";
import { adSentences, loadAds } from "../../src/content/ads";
import { EDITION } from "../../src/edition";
import { boardTextureBytes, boardTextureSizes, layoutBoardPrint, normalPhoneCamera, pictureContain, printReadability, PRINT_HEIGHT,
  printWidth, PRINT_TARGETS, READING_TEXTURE, MIN_PRINT_SCALE, MIN_WORD_GAP, MURAL_GLOSS_CAP_PX, type PrintRole } from "../../src/game/ads/printLayout";
import { AD_SPOTS } from "../../src/game/ads/spots";
import { AdBoard, BoardAtlas, GLOSS_INK, MURAL_GLOSS_BACKING, MURAL_GLOSS_INK, PAPER } from "../../src/game/ads/board";
import { adFrameRect, adHeadlineView, clearReadingView, opaqueAdScenery } from "../../src/game/ads/audit";
import { adPrintPoint, readingFrameSize, READING_VIEWPORTS } from "../../src/game/ads/readingView";
import { covers } from "../../src/game/talkShot";
import { ROOM_PEOPLE } from "../../src/game/world/roomPeople";
import { buildTown } from "../../src/game/world/town";
import { buildTownField } from "../../src/game/townCollision";
import { getInterior } from "../../src/game/world/interiors";
import { floorY } from "../../src/game/water";

const boards = AD_SPOTS.filter(({ kind }) => kind !== "radio" && kind !== "truck");
const roles = Object.keys(PRINT_TARGETS) as PrintRole[];
let readingFrames: ReturnType<typeof captureReadingFrames> | undefined;

async function captureReadingFrames() {
  const cameras = new Map<string, PerspectiveCamera>();
  const desktopCameras = new Map<string, PerspectiveCamera>();
  vi.stubGlobal("document", townCanvasDocument());
  vi.stubGlobal("HTMLCanvasElement", class {});
  try {
    const town = buildTown();
    const field = buildTownField(town);
    const deck = await loadAds();
    const atlas = new BoardAtlas(600, 600, 1);
    const outdoor = opaqueAdScenery(town.group, new PerspectiveCamera());
    const report = [], problems = [];
    for (const spot of boards) {
      const room = spot.zone ? getInterior(spot.zone) : undefined;
      const meshes = room ? opaqueAdScenery(room.group, new PerspectiveCamera()) : outdoor;
      const [x, z] = spot.approach![1];
      const player = new Vector3(x, room ? 0 : floorY(x, z), z);
      const board = new AdBoard(spot, atlas, 0);
      board.set(deck.find(({ spots }) => spots.includes(spot.kind)));
      for (const [device, viewport] of Object.entries(READING_VIEWPORTS)) {
        const { width, height } = viewport;
        const camera = clearReadingView(board, player, viewport, meshes,
          (p) => room ? Math.abs(p.x) >= room.w / 2 || Math.abs(p.z) >= room.d / 2 : field.solidAt(p.x, p.y, p.z, 0.15));
        if (!camera) { problems.push(`${spot.id} ${device}: no clear shot`); continue; }
        if (device === "portrait") cameras.set(spot.id, camera);
        if (device === "desktop") desktopCameras.set(spot.id, camera);
        const frame = adFrameRect(board, camera, width, height);
        if (!frame.inDepth || Math.min(frame.left, width - frame.right) < width * 0.05 - 1e-6) {
          problems.push(`${spot.id} ${device}: outer frame margins ${frame.left.toFixed(1)}, ${(width - frame.right).toFixed(1)} CSS px`);
        }
        if (device === "portrait" && spot.portraitCentered) expect((frame.left + frame.right) / 2).toBeCloseTo(width / 2, 6);
        const { face, lines } = adHeadlineView(board, camera, width, height, meshes);
        if (!face.inFrame || face.blocked.length || lines.some((line) => !line.inFrame || line.blocked.length)) {
          problems.push(`${spot.id} ${device}: ${[...face.blocked, ...lines.flatMap((line) => line.blocked)].join(", ")}`);
        }
        const density = printTexelDensity(spot, camera, viewport);
        if (density < 1) problems.push(`${spot.id} ${device}: ${density.toFixed(2)} texels/device px`);
        const span = { width: face.right - face.left, height: face.bottom - face.top };
        const { maxWidth, maxHeight } = readingFrameSize(spot, viewport);
        const fill = Math.max(span.width / (width * maxWidth), span.height / (height * maxHeight));
        if (fill < 0.95 || fill > 1.05) problems.push(`${spot.id} ${device}: ${(fill * 100).toFixed(1)}% of target`);
        if (device === "desktop" && (face.left + face.right) / 2 <= width / 2) problems.push(`${spot.id}: desktop print is left of the HUD-safe center`);
        if (device === "portrait" && face.top < height * 0.18) problems.push(`${spot.id}: print is under the phone HUD`);
        if ((device === "portrait" && spot.id === "library-door") || (device === "desktop" && spot.id === "terminal-lightbox")) {
          const eye = camera.position.clone().sub(adPrintPoint(spot, 0.5, 0.5));
          const normal = new Vector3(Math.sin(spot.facing), 0, Math.cos(spot.facing));
          expect(MathUtils.radToDeg(normal.angleTo(eye))).toBeLessThanOrEqual(10);
        }
        if (spot.id === "karaoke-booth") {
          for (const { x, z, sit } of ROOM_PEOPLE["sunny-cup"]) {
            const body = { x, y: 0, z, top: sit === undefined ? 1.95 : sit + 1.19, r: 0.40 };
            const blocked = [0, 0.2, 0.4, 0.6, 0.8, 1].some((u) => [0, 0.25, 0.5, 0.75, 1].some((v) =>
              covers(camera.position, adPrintPoint(spot, u, v), body)));
            if (blocked) problems.push(`${spot.id} ${device}: café guest at ${x}, ${z} covers the print`);
          }
        }
        report.push({ spot: spot.id, device, width: span.width.toFixed(1), height: span.height.toFixed(1), density: density.toFixed(2),
          margin: Math.min(frame.left, width - frame.right).toFixed(1),
          eye: camera.position.toArray().map((value) => value.toFixed(2)).join(", ") });
      }
      board.dispose();
    }
    atlas.dispose();
    return { cameras, desktopCameras, report, problems };
  } finally { vi.unstubAllGlobals(); }
}

it("frames the complete print with clear sight lines at every reading spot", async () => {
  const { report, problems } = await (readingFrames ??= captureReadingFrames());
  console.table(report);
  expect(problems).toEqual([]);
}, 30000);

it("uses the full copy area and keeps both glosses at least 16 CSS px on desktop", async () => {
  const { desktopCameras } = await (readingFrames ??= captureReadingFrames());
  const deck = await loadAds();
  const misses: string[] = [];
  for (const id of ["cenote-hut", "terminal-lightbox"]) {
    const spot = boards.find((board) => board.id === id)!;
    const camera = desktopCameras.get(id)!;
    expect(camera, id).toBeDefined();
    const width = printWidth(spot);
    let smallest = Infinity;
    for (const ad of deck.filter(({ spots }) => spots.includes(spot.kind))) {
      const { words, pictureArea } = layoutBoardPrint(spot, ad, EDITION.id);
      for (const { x, width: column, baseline } of words) {
        expect(x - column / 2).toBeGreaterThanOrEqual(width * 0.03 - 1e-6);
        expect(x + column / 2).toBeLessThanOrEqual(width * 0.97 + 1e-6);
        expect(baseline).toBeLessThan(pictureArea.y);
      }
      const { headlineGloss, sublineGloss } = printReadability(spot, words, camera, READING_VIEWPORTS.desktop);
      const gloss = Math.min(headlineGloss ?? Infinity, sublineGloss ?? Infinity);
      if (gloss < 16) misses.push(`${id} ${ad.id}: ${gloss.toFixed(2)}`);
      smallest = Math.min(smallest, gloss);
    }
    console.log(`${id}: minimum desktop gloss ${smallest.toFixed(2)} CSS px`);
  }
  expect(misses).toEqual([]);
}, 30000);

it("separates mural target ink, gloss strips and bilingual rows in the settled phone view", async () => {
  const { cameras } = await (readingFrames ??= captureReadingFrames());
  const report = [];
  for (const spot of boards.filter(({ kind }) => kind === "wall")) {
    const camera = cameras.get(spot.id)!;
    let targetGap = Infinity, rowGap = Infinity, outlineMin = Infinity, outlineMax = 0;
    const pixels = (x: number, y: number) => {
      const p = adPrintPoint(spot, x / printWidth(spot), y / PRINT_HEIGHT).project(camera);
      return (1 - p.y) * READING_VIEWPORTS.portrait.height / 2;
    };
    for (const ad of (await loadAds()).filter(({ spots }) => spots.includes(spot.kind))) {
      const print = layoutBoardPrint(spot, ad, EDITION.id);
      const targets = print.words.filter(({ role }) => role === "headline" || role === "subline");
      for (const strip of print.glossStrips) {
        const row = targets.filter(({ baseline }) => baseline < strip.y).sort((a, b) => b.baseline - a.baseline)[0];
        const bottom = row.baseline + row.cap * 0.28 + print.targetOutline / 2;
        for (const x of [strip.x, strip.x + strip.width]) targetGap = Math.min(targetGap, pixels(x, strip.y) - pixels(x, bottom));
        const next = targets.filter(({ baseline, cap }) => baseline - cap > strip.y + strip.height)
          .sort((a, b) => a.baseline - a.cap - (b.baseline - b.cap))[0];
        if (next) for (const x of [strip.x, strip.x + strip.width]) rowGap = Math.min(rowGap,
          pixels(x, next.baseline - next.cap - print.targetOutline / 2) - pixels(x, strip.y + strip.height));
      }
      for (const word of targets) {
        const outline = pixels(word.x, word.baseline + print.targetOutline) - pixels(word.x, word.baseline);
        outlineMin = Math.min(outlineMin, outline);
        outlineMax = Math.max(outlineMax, outline);
      }
    }
    report.push({ spot: spot.id, targetGap, rowGap, outlineMin, outlineMax });
    expect(targetGap, spot.id).toBeGreaterThanOrEqual(4);
    expect(rowGap, spot.id).toBeGreaterThanOrEqual(8);
    expect(outlineMin, spot.id).toBeGreaterThanOrEqual(0.8);
    expect(outlineMax, spot.id).toBeLessThanOrEqual(1.2);
  }
  console.table(report);
}, 30000);

function printTexelDensity(spot: typeof boards[number], camera: PerspectiveCamera, { width, height, dpr }: typeof READING_VIEWPORTS.portrait) {
  const project = (u: number, v: number) => {
    const p = adPrintPoint(spot, u, v).project(camera);
    return p.set(p.x * width * dpr / 2, p.y * height * dpr / 2, 0);
  };
  let density = Infinity;
  const { width: tw, height: th } = READING_TEXTURE;
  for (const u of [0, 0.25, 0.5, 0.75, 1]) for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    const p = project(u, v);
    const x = project(u + 1 / (tw - 1), v).sub(p);
    const y = project(u, v + 1 / (th - 1)).sub(p);
    const a = x.lengthSq(), b = y.lengthSq();
    density = Math.min(density, 1 / Math.sqrt((a + b + Math.hypot(a - b, 2 * x.dot(y))) / 2));
  }
  return density;
}

it("prints readable interlinear text for every eligible board ad on a portrait phone", async () => {
  const { cameras } = await (readingFrames ??= captureReadingFrames());
  const deck = await loadAds();
  expect(boards.length).toBeGreaterThan(0);
  const misses: string[] = [];
  const report = [];
  for (const spot of boards) {
    const reading = cameras.get(spot.id);
    expect(reading, spot.id).toBeDefined();
    if (!reading) continue;
    const follow = normalPhoneCamera(spot);
    let normal = Infinity;
    const ads = deck.filter((ad) => ad.spots.includes(spot.kind));
    expect(ads.length, spot.id).toBeGreaterThan(0);
    const worst = new Map<PrintRole, { pixels: number; ad: string }>();
    for (const ad of ads) {
      const layout = layoutBoardPrint(spot, ad, EDITION.id);
      const sizes = printReadability(spot, layout.words, reading);
      const walkingLayout = layoutBoardPrint(spot, ad, EDITION.id, undefined, true);
      const normalCap = printReadability(spot, walkingLayout.words, follow).headline!;
      normal = Math.min(normal, normalCap);
      for (const [role, pixels] of Object.entries(sizes) as [PrintRole, number | null][]) {
        if (pixels === null) continue;
        const muralGloss = spot.kind === "wall" && role.endsWith("Gloss");
        const minimum = muralGloss ? Math.max(MURAL_GLOSS_CAP_PX, PRINT_TARGETS[role]) : PRINT_TARGETS[role];
        if (pixels < minimum) misses.push(`${spot.id} ${ad.id} ${role}: ${pixels.toFixed(2)}`);
        if (pixels < (worst.get(role)?.pixels ?? Infinity)) worst.set(role, { pixels, ad: ad.id });
      }
      const sentences = adSentences(ad);
      const shortCopy = spot.id === "trattoria-wall" ? {
        "pc-ad-003": { es: "Viene | con | tortillas.", en: "Comes | with | tortillas.", lt: "Ateina | su | tortilijomis." },
        "pc-ad-013": { es: "Más despacio, | por favor.", en: "More slowly, | please.", lt: "Lėčiau, | prašau." },
      }[ad.id] : undefined;
      const printed = [sentences[0], shortCopy ? adSentences({ ...ad, lines: [{ ...ad.lines[0], ...shortCopy }] })[1] : sentences[1]];
      if (shortCopy) expect(new Set(layout.words.filter(({ role }) => role === "subline").map(({ baseline }) => baseline)).size).toBe(1);
      printed.forEach(({ units }, index) => {
        const role = index === 0 ? "headline" : "subline";
        const target = layout.words.filter((word) => word.role === role);
        expect(target.map(({ text }) => text)).toEqual(units.map(({ en }) => en));
        const glosses = layout.words.filter((word) => word.role === `${role}Gloss`);
        let glossIndex = 0;
        units.forEach(({ lt }, i) => {
          if (lt === "—" && i + 1 < target.length) expect(target[i].baseline).toBe(target[i + 1].baseline);
          if (!lt || lt === "—") return;
          const gloss = glosses[glossIndex++];
          expect(gloss?.text).toBe(lt);
          expect(gloss.x).toBe(target[i].x);
          expect(gloss.baseline).toBeGreaterThan(target[i].baseline);
          expect(gloss.cap / target[i].cap).toBeCloseTo(0.65, 6);
        });
        expect(glosses.length).toBe(glossIndex);
      });
      for (const print of [layout, walkingLayout]) {
        const glossRows = new Set(print.words.filter(({ role }) => role.endsWith("Gloss")).map(({ baseline }) => baseline));
        expect(print.glossStrips.length).toBe(spot.kind === "wall" ? glossRows.size : 0);
        if (spot.kind === "wall") for (const gloss of print.words.filter(({ role }) => role.endsWith("Gloss"))) {
          const role = gloss.role === "headlineGloss" ? "headline" : "subline";
          const target = print.words.filter((word) => word.role === role && word.x === gloss.x && word.baseline < gloss.baseline)
            .sort((a, b) => b.baseline - a.baseline)[0];
          expect(target).toBeDefined();
          expect(print.glossStrips.some(({ x, y, width, height }) => x <= gloss.x - gloss.width / 2 + 1e-6 &&
            x + width >= gloss.x + gloss.width / 2 - 1e-6 && y <= gloss.baseline - gloss.cap && y + height >= gloss.baseline)).toBe(true);
        }
        for (const role of ["headline", "subline"]) {
          const words = print.words.filter((word) => word.role === role);
          words.forEach(({ x, width, cap, baseline, scale }, i) => {
            const previous = words[i - 1];
            expect(scale).toBeGreaterThanOrEqual(MIN_PRINT_SCALE);
            if (previous?.baseline === baseline) {
              expect(x - previous.x - (width + previous.width) / 2).toBeGreaterThanOrEqual(cap * MIN_WORD_GAP - 1e-8);
            }
          });
        }
      }
      const title = layout.words.find(({ role }) => role === "headline")!;
      const copy = layout.words.filter(({ role }) => role === "subline");
      for (const word of copy) expect(word.cap / title.cap).toBeGreaterThanOrEqual(0.6 - 1e-6);
    }
    report.push({ spot: spot.id, ads: ads.length, normal: normal.toFixed(2), ...Object.fromEntries(roles.map((role) => {
      const item = worst.get(role);
      return [role, item ? `${item.pixels.toFixed(2)} (${item.ad})` : "—"];
    })) });
  }
  console.table(report);
  expect(misses, `${misses.length} cases below cap-height targets`).toEqual([]);
}, 30000);

it("keeps the whole source image inside the picture area on every board layout", async () => {
  for (const spot of boards) for (const ad of await loadAds()) {
    if (!ad.spots.includes(spot.kind)) continue;
    const { pictureArea } = layoutBoardPrint(spot, ad, EDITION.id);
    const faceW = printWidth(spot);
    expect(pictureArea.x).toBeGreaterThanOrEqual(0);
    expect(pictureArea.y).toBeGreaterThanOrEqual(0);
    expect(pictureArea.x + pictureArea.width).toBeLessThanOrEqual(faceW + 1e-6);
    expect(pictureArea.y + pictureArea.height).toBeLessThanOrEqual(PRINT_HEIGHT);
    if (spot.stand || spot.kind === "poster") {
      const jacket = spot.id === "library-door" && ad.open?.kind === "book";
      expect(pictureContain(jacket ? 0.65 : 1, 1, pictureArea).destination[3]).toBeGreaterThanOrEqual(PRINT_HEIGHT * 0.40 - 1e-6);
    }
    for (const [iw, ih] of [[1024, 1024], [320, 480], [1200, 800]]) {
      const { source, destination: [x, y, w, h] } = pictureContain(iw, ih, pictureArea);
      expect(source).toEqual([0, 0, iw, ih]);
      expect(w / h).toBeCloseTo(iw / ih, 9);
      expect(w).toBeGreaterThan(0);
      expect(h).toBeGreaterThan(0);
      expect(x).toBeGreaterThanOrEqual(pictureArea.x - 1e-9);
      expect(y).toBeGreaterThanOrEqual(pictureArea.y - 1e-9);
      expect(x + w).toBeLessThanOrEqual(pictureArea.x + pictureArea.width + 1e-9);
      expect(y + h).toBeLessThanOrEqual(pictureArea.y + pictureArea.height + 1e-9);
    }
  }
}, 30000);

it("fits the town's board atlases, including mipmaps, within 40 MB", () => {
  const bytes = boardTextureBytes([...boardTextureSizes(boards), READING_TEXTURE]);
  console.log(`${EDITION.town}: ${(bytes / 1e6).toFixed(2)} MB of board textures with mipmaps`);
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThanOrEqual(40_000_000);
});

it("gives the medium-weight gloss ink at least 7:1 contrast on the paper", () => {
  const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return sum + weight * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  }, 0);
  expect((luminance(PAPER) + 0.05) / (luminance(GLOSS_INK) + 0.05)).toBeGreaterThanOrEqual(7);
  expect((luminance(MURAL_GLOSS_INK) + 0.05) / (luminance(MURAL_GLOSS_BACKING) + 0.05)).toBeGreaterThanOrEqual(7);
});

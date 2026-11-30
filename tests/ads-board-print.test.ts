import { Mesh, PerspectiveCamera, Vector3 } from "three";
import { expect, it, vi } from "vitest";
import { townCanvasDocument } from "../tools/town-canvas-stub";
import { adSentences, loadAds } from "../src/content/ads";
import { boardTextureBytes, boardTextureSizes, layoutBoardPrint, normalPhoneCamera, pictureContain, printReadability, PRINT_HEIGHT,
  printWidth, PRINT_TARGETS, READING_TEXTURE, MIN_PRINT_SCALE, MIN_WORD_GAP, type PrintRole } from "../src/game/ads/printLayout";
import { AD_SPOTS } from "../src/game/ads/spots";
import { AdBoard, BoardAtlas, GLOSS_INK, PAPER } from "../src/game/ads/board";
import { adFrameRect, adHeadlineView, clearReadingView, opaqueAdScenery } from "../src/game/ads/audit";
import { adPrintPoint, readingFrameSize, READING_VIEWPORTS } from "../src/game/ads/readingView";
import { covers } from "../src/game/talkShot";
import { ROOM_PEOPLE } from "../src/game/world/roomPeople";
import { buildTown } from "../src/game/world/town";
import { buildTownField } from "../src/game/townCollision";
import { CINEMA_SCREEN_FRAME, getInterior } from "../src/game/world/interiors";
import { floorY } from "../src/game/water";

const mounts = AD_SPOTS.filter(({ kind }) => kind !== "radio" && kind !== "truck");
const boards = mounts.filter(({ kind }) => kind !== "plane");
const roles = Object.keys(PRINT_TARGETS) as PrintRole[];
let readingFrames: ReturnType<typeof captureReadingFrames> | undefined;

async function captureReadingFrames() {
  const cameras = new Map<string, PerspectiveCamera>();
  vi.stubGlobal("document", townCanvasDocument());
  vi.stubGlobal("HTMLCanvasElement", class {});
  try {
    const town = buildTown();
    const field = buildTownField(town);
    const deck = await loadAds();
    const atlas = new BoardAtlas(600, 600, 1);
    const outdoor = opaqueAdScenery(town.group, new PerspectiveCamera());
    const report = [], problems = [];
    const bunting = town.group.getObjectByName("bunting") as Mesh;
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
        const frame = adFrameRect(board, camera, width, height);
        const margin = Math.min(frame.left, width - frame.right);
        if (!frame.inDepth || margin < width * 0.05 - 1e-6) {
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
        if (device === "portrait" && spot.id === "cinema-entrance") {
          const { x, y, z, w, h, d } = CINEMA_SCREEN_FRAME;
          const screenCorners = [x - w / 2, x + w / 2].flatMap((x) => [y - h / 2, y + h / 2].flatMap((y) =>
            [z - d / 2, z + d / 2].map((z) => new Vector3(x, y, z).project(camera))));
          const screenRight = (Math.max(...screenCorners.map(({ x }) => x)) + 1) * width / 2;
          const gap = (frame.left - screenRight) / (frame.right - frame.left);
          console.log(`cinema-entrance: adjacent display clears the frame by ${(gap * 100).toFixed(1)}% of its width`);
          expect(gap).toBeGreaterThanOrEqual(0.05);
        }
        if (device === "portrait" && spot.id === "main-street-billboard") {
          const edge = buntingRightEdge(bunting, board, camera, viewport, face);
          // The face is wider and starts farther left than any of the contained pictures.
          const gap = (face.left - edge) / span.width;
          console.log(`main-street-billboard: foreground pennants clear the print by ${(gap * 100).toFixed(1)}% of its width`);
          expect(gap).toBeGreaterThanOrEqual(0.05);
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
          margin: margin.toFixed(1),
          eye: camera.position.toArray().map((value) => value.toFixed(2)).join(", ") });
      }
      board.dispose();
    }
    atlas.dispose();
    return { cameras, report, problems };
  } finally { vi.unstubAllGlobals(); }
}

// Building the town and raycasting every reading view can exceed 30 seconds with two test workers.
it("frames the complete print with clear sight lines at every reading spot", async () => {
  const { report, problems } = await (readingFrames ??= captureReadingFrames());
  console.table(report);
  expect(problems).toEqual([]);
}, 90_000);

function buntingRightEdge(bunting: Mesh, board: AdBoard, camera: PerspectiveCamera,
  { width, height }: typeof READING_VIEWPORTS.portrait, { top, bottom }: { top: number; bottom: number }) {
  const position = bunting.geometry.getAttribute("position"), sway = bunting.geometry.getAttribute("sway");
  let right = -Infinity;
  for (let i = 0; i < position.count; i += 3) {
    // Each flag's tip can move up to 0.17 m along its sway vector in the wind shader.
    const corners = [i, i + 1, i + 2].flatMap((vertex) => [-0.17, 0.17].map((wind) =>
      bunting.localToWorld(new Vector3().fromBufferAttribute(position, vertex)
        .addScaledVector(new Vector3().fromBufferAttribute(sway, vertex), wind))));
    if (corners.every((p) => p.clone().sub(board.center).dot(board.normal) <= board.faceDepth)) continue;
    const projected = corners.map((p) => p.project(camera)).filter(({ z }) => z >= -1 && z <= 1);
    const rows = projected.map(({ y }) => (1 - y) * height / 2);
    if (!projected.length || Math.min(...rows) > bottom || Math.max(...rows) < top) continue;
    right = Math.max(right, ...projected.map(({ x }) => (x + 1) * width / 2));
  }
  expect(right).toBeGreaterThan(-Infinity);
  return right;
}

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
      const layout = layoutBoardPrint(spot, ad);
      const sizes = printReadability(spot, layout.words, reading);
      const walkingLayout = layoutBoardPrint(spot, ad, true);
      const normalCap = printReadability(spot, walkingLayout.words, follow).headline!;
      normal = Math.min(normal, normalCap);
      for (const [role, pixels] of Object.entries(sizes) as [PrintRole, number | null][]) {
        if (pixels === null) continue;
        const minimum = spot.id === "main-street-billboard" && role === "headline" ? 21.5 : PRINT_TARGETS[role];
        if (pixels < minimum) misses.push(`${spot.id} ${ad.id} ${role}: ${pixels.toFixed(2)}`);
        if (pixels < (worst.get(role)?.pixels ?? Infinity)) worst.set(role, { pixels, ad: ad.id });
      }
      const printed = adSentences(ad).slice(0, 2);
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
    const { pictureArea } = layoutBoardPrint(spot, ad);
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
  const bytes = boardTextureBytes([...boardTextureSizes(mounts), READING_TEXTURE]);
  console.log(`Maple Harbor: ${(bytes / 1e6).toFixed(2)} MB of board textures with mipmaps`);
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThanOrEqual(40_000_000);
});

it("gives the medium-weight gloss ink at least 7:1 contrast on the paper", () => {
  const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return sum + weight * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  }, 0);
  expect((luminance(PAPER) + 0.05) / (luminance(GLOSS_INK) + 0.05)).toBeGreaterThanOrEqual(7);
});

import { expect, it } from "vitest";
import { adSentences, loadAds } from "../../src/content/ads";
import { EDITION } from "../../src/edition";
import { boardTextureBytes, boardTextureSizes, layoutBoardPrint, pictureContain, printReadability, PRINT_HEIGHT,
  printWidth, PRINT_TARGETS, type PrintRole } from "../../src/game/ads/printLayout";
import { AD_SPOTS } from "../../src/game/ads/spots";

const boards = AD_SPOTS.filter(({ kind }) => kind !== "radio" && kind !== "truck");
const roles = Object.keys(PRINT_TARGETS) as PrintRole[];

it("prints readable interlinear text for every eligible board ad on a portrait phone", async () => {
  const deck = await loadAds();
  expect(boards.length).toBeGreaterThan(0);
  const misses: string[] = [];
  const report = [];
  for (const spot of boards) {
    const ads = deck.filter((ad) => ad.spots.includes(spot.kind));
    expect(ads.length, spot.id).toBeGreaterThan(0);
    const worst = new Map<PrintRole, { pixels: number; ad: string }>();
    for (const ad of ads) {
      const layout = layoutBoardPrint(spot, ad, EDITION.id);
      const sizes = printReadability(spot, layout.words);
      for (const [role, pixels] of Object.entries(sizes) as [PrintRole, number | null][]) {
        if (pixels === null) continue;
        if (pixels < PRINT_TARGETS[role]) misses.push(`${spot.id} ${ad.id} ${role}: ${pixels.toFixed(2)}`);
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
          if (!lt || lt === "—") return;
          const gloss = glosses[glossIndex++];
          expect(gloss?.text).toBe(lt);
          expect(gloss.x).toBe(target[i].x);
          expect(gloss.baseline).toBeGreaterThan(target[i].baseline);
          expect(gloss.cap / target[i].cap).toBeGreaterThanOrEqual(0.55);
        });
        expect(glosses.length).toBe(glossIndex);
      });
    }
    report.push({ spot: spot.id, ads: ads.length, ...Object.fromEntries(roles.map((role) => {
      const item = worst.get(role);
      return [role, item ? `${item.pixels.toFixed(2)} (${item.ad})` : "—"];
    })) });
  }
  console.table(report);
  expect(misses).toEqual([]);
});

it("keeps the whole source image inside the picture area on every board layout", async () => {
  for (const spot of boards) for (const ad of await loadAds()) {
    if (!ad.spots.includes(spot.kind)) continue;
    const { pictureArea } = layoutBoardPrint(spot, ad, EDITION.id);
    const faceW = printWidth(spot);
    expect(pictureArea.x).toBeGreaterThanOrEqual(0);
    expect(pictureArea.y).toBeGreaterThanOrEqual(0);
    expect(pictureArea.x + pictureArea.width).toBeLessThanOrEqual(faceW + 1e-6);
    expect(pictureArea.y + pictureArea.height).toBeLessThanOrEqual(PRINT_HEIGHT);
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
});

it("fits the town's board atlases, including mipmaps, within 40 MB", () => {
  const bytes = boardTextureBytes(boardTextureSizes(boards));
  console.log(`${EDITION.town}: ${(bytes / 1e6).toFixed(2)} MB of board textures with mipmaps`);
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThanOrEqual(40_000_000);
});

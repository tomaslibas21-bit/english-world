// WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs WORLD_TEST_URL=http://127.0.0.1:5188/
// node tools/ads-render.mjs [--check-views] [--only=pc-ad-075,pc-ad-055] [--views=/path/to/views.json]
import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { adsPage, enterAdsZone, launchAdsBrowser } from "./ads-browser.mjs";
import { adRenderOverrides, adRenderViews } from "./ads-render-views.mjs";

const ads = JSON.parse(await readFile(new URL("../src/editions/es/content/ads/ads-pc.json", import.meta.url), "utf8"));
const viewsFile = process.argv.find((arg) => arg.startsWith("--views="))?.slice("--views=".length);
const custom = viewsFile ? JSON.parse(await readFile(viewsFile, "utf8")) : {};
const renders = ads.filter(({ picture }) => picture.kind === "render");
const sponsors = new Set(ads.map(({ sponsor }) => sponsor));
const refs = new Set(renders.map(({ picture }) => picture.ref));
for (const ref of new Set([...sponsors, ...refs])) {
  if (!Object.hasOwn(custom, ref) && !Object.hasOwn(adRenderViews, ref)) throw new Error(`Missing ad render view “${ref}”`);
}
if (process.argv.includes("--check-views")) {
  console.log(`${sponsors.size} sponsors and ${renders.length} render ads (${refs.size} picture refs) have views.`);
  process.exit(0);
}
const requested = process.argv.find((arg) => arg.startsWith("--only="))?.slice("--only=".length).split(",");
const selected = requested ? requested.map((id) => {
  const ad = renders.find((entry) => entry.id === id);
  if (!ad) throw new Error(`No render ad with id “${id}”`);
  return ad;
}) : renders;
const out = new URL("../public/ads/pictures/", import.meta.url);
await mkdir(out, { recursive: true });
const sharp = await import("sharp").then((module) => module.default).catch(() => undefined);
const browser = await launchAdsBrowser();
let missing = false;

async function capturePlace(page, view) {
  const { eye, look, zone = "town" } = view;
  // Enter from the room's ordinary spawn. The capture camera may be above stairs, furniture or the water.
  const spawn = view.spawn ?? await page.evaluate((zone) => {
    const room = window.__ew.game.getZone(zone)?.interior;
    return room ? [room.spawn.x, room.spawn.z] : [130, -8];
  }, zone);
  if (!await enterAdsZone(page, zone, spawn, Math.atan2(look[0] - eye[0], look[2] - eye[2]))) {
    if (!view.fallback) throw new Error(`Room “${zone}” is unavailable`);
    return capturePlace(page, { ...view.fallback, songCard: view.songCard });
  }
  await page.evaluate(async ({ eye, look, fov, songCard }) => {
    const { game } = window.__ew;
    const { renderer, rig } = game;
    renderer.setAnimationLoop(null);
    const visibility = new Map([[game.player.root, game.player.root.visible],
      [game.guidance.group, game.guidance.group.visible]]);
    game.scene.traverseVisible((object) => {
      if (object.name.startsWith("ad:") || object.name === "desert-road-sign") visibility.set(object, object.visible);
    });
    visibility.forEach((_, object) => { object.visible = false; });
    const originalFov = rig.cam.fov;
    game.resetAdCapture = () => {
      visibility.forEach((visible, object) => { object.visible = visible; });
      rig.cam.fov = originalFov;
      rig.cam.updateProjectionMatrix();
      document.querySelector("[data-ad-capture-card]")?.remove();
    };
    if (songCard) {
      const card = document.createElement("div");
      card.dataset.adCaptureCard = "";
      const cover = new Image();
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#2b736f";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#fff3d2";
      ctx.font = "bold 128px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("♪", size / 2, size / 2);
      cover.src = "/art/s/songs/SG01.50df7d56.320.webp";
      try { await cover.decode(); ctx.drawImage(cover, 0, 0, size, size); } catch { /* use the local music glyph */ }
      Object.assign(card.style, {
        position: "fixed", left: "13%", bottom: "12%", width: "23%", aspectRatio: "4 / 5",
        padding: "10px", boxSizing: "border-box", background: "#fff3d2", borderRadius: "12px",
        boxShadow: "0 12px 25px #2228", transform: "rotate(-10deg)", zIndex: "10",
        display: "grid", gridTemplateRows: "auto 1fr", placeItems: "center",
        color: "#214644", font: "900 3.2vw sans-serif",
      });
      canvas.style.width = "100%";
      card.append(canvas, "♪");
      document.body.append(card);
    }
    rig.cam.clearViewOffset();
    rig.cam.position.set(...eye);
    rig.cam.fov = fov ?? 42;
    rig.cam.updateProjectionMatrix();
    rig.cam.lookAt(...look);
    game.updateViewLights();
    game.drawTown();
    renderer.setAnimationLoop(() => game.drawTown());
  }, view);
  return page.locator(".stage canvas").screenshot();
}

async function captureRadio(page, ad) {
  const ready = await page.evaluate(() => {
    const { radio } = window.__ew;
    if (!radio.store.getState().available) return false;
    radio.setOpen(true);
    return true;
  });
  if (ready) return page.locator(".radio-set").screenshot({ animations: "disabled" });
  // A standalone build can omit the tabletop player. Render the same sponsor artwork used by the boards.
  const image = await page.evaluate(async (ad) => {
    const { drawAdIllustration } = await import(new URL("src/game/ads/illustration.ts", document.baseURI).href);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const context = canvas.getContext("2d");
    drawAdIllustration(context, ad, 1024, 1024);
    return canvas.toDataURL().split(",")[1];
  }, ad);
  return Buffer.from(image, "base64");
}

async function capture(page, view, ad) {
  if (view.radio) return captureRadio(page, ad);
  return capturePlace(page, view);
}

try {
  const { page } = await adsPage(browser, 1024, 1024);
  await page.addStyleTag({ content: `
    .hud, .tag-layer, .convo, .overlay, .ad-overlay, .toasts, .road-mode, .sea-mode, .truck-ad-strip { visibility: hidden !important }
    .radio-set, .radio-set * { visibility: visible !important }
  ` });
  for (const ad of selected) {
    const ref = ad.picture.ref;
    const view = custom[ad.id] ?? custom[ref] ?? adRenderOverrides[ad.id] ?? adRenderViews[ref];
    try {
      if (!view) throw new Error("missing view");
      const png = await capture(page, view, ad);
      const file = fileURLToPath(new URL(`${ad.id}.webp`, out));
      if (sharp) await sharp(png).resize(1024, 1024, { fit: "contain", background: "#24384d" }).webp({ quality: 86 }).toFile(file);
      else execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", "pipe:0", "-vf",
        "scale=1024:1024:force_original_aspect_ratio=decrease,pad=1024:1024:(ow-iw)/2:(oh-ih)/2:color=0x24384d",
        "-c:v", "libwebp", "-quality", "86", file], { input: png });
      console.log(`${ad.id} → ${file}`);
    } catch (error) {
      console.error(`${ad.id}: could not frame “${ref}”. ${error.message}`);
      missing = true;
    } finally {
      await page.evaluate(() => {
        const { game, radio } = window.__ew;
        game.resetAdCapture?.();
        game.resetAdCapture = undefined;
        radio.setOpen(false);
        game.renderer.setAnimationLoop(game.loop);
      });
    }
  }
} finally {
  await browser.close();
}
if (missing) process.exitCode = 1;

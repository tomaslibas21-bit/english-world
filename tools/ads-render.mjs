// WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs WORLD_TEST_URL=http://127.0.0.1:5188/
// node tools/ads-render.mjs [--views=/path/to/additional-views.json]
import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { adsPage, enterAdsZone, launchAdsBrowser } from "./ads-browser.mjs";
import { adRenderViews } from "./ads-render-views.mjs";

const ads = JSON.parse(await readFile(new URL("../src/content/ads/ads-mh.json", import.meta.url), "utf8"));
const views = { ...adRenderViews };
const viewsFile = process.argv.find((arg) => arg.startsWith("--views="))?.slice("--views=".length);
if (viewsFile) Object.assign(views, JSON.parse(await readFile(viewsFile, "utf8")));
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
    return capturePlace(page, view.fallback);
  }
  await page.evaluate(async ({ eye, look, fov, island }) => {
    const { game } = window.__ew;
    if (island) await game.loadIsland();
    const { renderer, rig } = game;
    game.captureHidden = [game.player.root];
    game.scene.traverseVisible((object) => {
      if (object.name.startsWith("ad:") || object.name === "desert-road-sign") game.captureHidden.push(object);
    });
    game.captureHidden.forEach((object) => { object.visible = false; });
    rig.cam.clearViewOffset();
    rig.cam.position.set(...eye);
    rig.cam.fov = fov ?? 42;
    rig.cam.updateProjectionMatrix();
    rig.cam.lookAt(...look);
    game.updateViewLights();
    game.drawTown();
    renderer.setAnimationLoop(() => game.drawTown());
  }, view);
  if (view.card) {
    await page.evaluate(async (card) => {
      const image = new Image();
      image.src = new URL(`gofish/${card}.webp`, document.baseURI).href;
      Object.assign(image.style, { position: "fixed", left: "42%", top: "56%", width: "17%", transform: "rotate(-8deg)",
        border: "8px solid #ffedcd", borderRadius: "12px", boxShadow: "0 7px 14px #30251f66", zIndex: "1" });
      image.dataset.adsCapture = "card";
      await image.decode();
      document.body.append(image);
    }, view.card);
    return page.screenshot();
  }
  return page.locator(".stage canvas").screenshot();
}

async function captureFilm(page) {
  await page.evaluate(async () => {
    const { game } = window.__ew;
    const cinema = new URL("src/game/cinema/", document.baseURI);
    const [{ HarborFilm }, { exposure }] = await Promise.all([
      import(new URL("film.ts", cinema).href), import(new URL("program.ts", cinema).href),
    ]);
    const film = new HarborFilm();
    const { time, shot } = exposure(19, false);
    film.pose(time, shot, 0);
    film.frame(1, false);
    const draw = () => game.renderer.render(film.scene, film.camera);
    draw();
    game.renderer.setAnimationLoop(draw);
    game.captureFilm = film;
  });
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
  if (view.film) return captureFilm(page);
  if (view.radio) return captureRadio(page, ad);
  return capturePlace(page, view);
}

try {
  const { page } = await adsPage(browser, 1024, 1024);
  await page.addStyleTag({ content: `
    .hud, .tag-layer, .convo, .overlay, .ad-overlay, .toasts, .road-mode, .sea-mode { visibility: hidden !important }
    .radio-set, .radio-set * { visibility: visible !important }
  ` });
  for (const ad of ads.filter(({ picture }) => picture.kind === "render")) {
    const ref = ad.picture.ref, view = views[ref];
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
        game.captureFilm?.dispose();
        game.captureFilm = undefined;
        game.captureHidden?.forEach((object) => { object.visible = true; });
        game.captureHidden = undefined;
        document.querySelector("[data-ads-capture]")?.remove();
        radio.setOpen(false);
        game.renderer.setAnimationLoop(game.loop);
      });
    }
  }
} finally {
  await browser.close();
}
if (missing) process.exitCode = 1;

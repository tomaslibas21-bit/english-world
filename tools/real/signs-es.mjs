// The Spanish lettering a player sees, including computed prices, theme lookups and repeated labels. Run with the ES sample server:
// CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/signs-es.mjs [room-id ...] > signs.md
import fs from "node:fs";
import { SourceMap } from "node:module";
import { open } from "./browser.mjs";

const base = "http://localhost:" + (process.env.REAL_PORT ?? 5211);
const { page, close } = await open(base + "/real/fonts/next-LICENSE.txt", { ready: "document.readyState === 'complete'" });
const plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8"));
let rows;
try {
  // Use the same Latin faces as main.tsx unless checking the fallback.
  if (!process.env.FALLBACK) for (const [family, weights] of [["Nunito", [600, 700, 800, 900]], ["EB Garamond", [400, 500, 600]]]) {
    const id = family.toLowerCase().replace(" ", "-");
    for (const weight of weights) {
      const file = `node_modules/@fontsource/${id}/files/${id}-latin-${weight}-normal.woff2`;
      const url = "data:font/woff2;base64," + fs.readFileSync(file).toString("base64");
      await page.addStyleTag({ content: `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url(${url}) }` });
    }
  }
  rows = await page.evaluate(async ({ plans, only }) => {
    const load = (name) => import("/src/game/real/" + name + ".ts");
    const { RoomSet, fill } = await load("rooms/set"), { ROOMS } = await load("rooms/index");
    await (await load("rooms/letters")).letters("/real/");
    const out = [], want = (id) => !only.length || only.includes(id);
    const stack = () => [...new Error().stack.matchAll(/\/src\/game\/real\/([\w/-]+\.ts)(?:\?[^:]*)?:(\d+):(\d+)/g)].map(m => m.slice(1));
    if (want("town")) {
      const { SIGNS } = await load("town/lists"), { buildTown } = await load("town/build");
      SIGNS.push = function (...signs) {
        const at = stack().filter(([f]) => !/^(kit|town\/(parts|lived|things))\.ts$/.test(f));
        for (const s of signs) out.push({ at, place: "town " + [s.p[0], s.p[2]].map(Math.round).join(", "), words: [s.text, s.sub].filter(Boolean) });
        return Array.prototype.push.apply(this, signs);
      };
      buildTown();
      const add = (place, file, words) => out.push({ place, file, words });
      for (const s of (await load("town/town")).AIRPORT_SIGNS) add("airport forecourt", "town/town.ts", [s.text, s.sub].filter(Boolean));
      for (const ink of (await load("town/patina")).INKS) add("wall posters", "town/patina.ts", ink);
      add("street covers and paint", "town/streets.ts", (await load("town/streets")).WORDS);
    }
    let place, at, words, prev;
    const start = (where, from) => { place = where; at = from; words = []; prev = {}; };
    const proto = CanvasRenderingContext2D.prototype, rect = proto.rect;
    let tile;
    proto.rect = function (x, y, w, h) {
      if (place === "street boards") tile = { x, y, w, h };
      rect.call(this, x, y, w, h);
    };
    for (const fn of ["fillText", "strokeText"]) {
      const draw = proto[fn];
      proto[fn] = function (t, x, y, ...args) {
        const text = String(t).trim();
        if (text) {
          if (place === "street boards") {
            const m = this.measureText(t), q = this.getTransform();
            if (tile && q.e === tile.x && q.f === tile.y && q.a === 1 &&
                (x - m.actualBoundingBoxLeft < -1 || x + m.actualBoundingBoxRight > tile.w + 1 ||
                 y - m.actualBoundingBoxAscent < -1 || y + m.actualBoundingBoxDescent > tile.h + 1))
              out.push({ place, at: stack(), clip: [text, tile.w, tile.h] });
          } else if (at) {
            // Read the split-flap board in runs. Outlined type has two passes.
            if (place === "station" && words[0] === "SALIDAS" && text.length === 1 && prev.y === y && x - prev.x < 1.6 * args[0])
              words[words.length - 1] += text;
            else if (!(prev.fn === "strokeText" && prev.text === text && prev.x === x && prev.y === y)) words.push(text);
            prev = { x, y, text, fn };
          } else if (place === "shop windows" || place === "delivery bikes")
            out.push({ place, file: place === "shop windows" ? "town/decals.ts" : "life/wheel-names.ts", words: [text] });
          else out.push({ place, at: stack().filter(([f]) => f !== "rooms/letters.ts"), words: [text] });
          if (at) {
            const m = this.measureText(t), q = this.getTransform(), { width: w, height: h } = this.canvas;
            const left = x - m.actualBoundingBoxLeft, right = x + m.actualBoundingBoxRight;
            const top = y - m.actualBoundingBoxAscent, bottom = y + m.actualBoundingBoxDescent;
            if (q.isIdentity && !args.length && (left < -1 || right > w + 1 || top < -1 || bottom > h + 1))
              out.push({ place, at, clip: [text, ...[left, top, right, bottom, w, h].map(Math.round)] });
          }
        }
        draw.call(this, t, x, y, ...args);
      };
    }
    if (want("town")) {
      start("street boards");
      const { makeSigns } = await load("town/signs"), { AIRPORT_SIGNS } = await load("town/town");
      for (const tier of ["phone", "pc"]) makeSigns(tier, AIRPORT_SIGNS);
      start("shop windows");
      (await load("town/decals")).makeDecals("phone");
      start("murals");
      const { paintMural, MURALS } = await load("town/murals");
      for (const m of MURALS) paintMural(m);
      start("delivery bikes");
      (await load("life/wheel-names")).names("phone");
    }
    for (const [id, spec] of Object.entries(ROOMS)) if (want(id)) {
      const { w, d } = plans[id], R = new RoomSet(await spec(), w, d), pic = R.pic;
      R.pic = function (...args) {
        const n = R.pics.length, uv = pic.apply(this, args);
        if (R.pics.length > n) R.pics[n].at = stack().filter(([f]) => f !== "rooms/set.ts");
        return uv;
      };
      fill(R.spec, R);
      const canvas = document.createElement("canvas");
      for (const p of R.pics) {
        start(id, p.at);
        canvas.width = p.w; canvas.height = p.h;
        p.draw(canvas.getContext("2d"), p.w, p.h);
        if (words.length) out.push({ place, at, words });
      }
    }
    if (want("arcade")) {
      const { Tube, marquee } = await load("games/arcade-things");
      for (const id of ["road", "billiards"]) {
        start("arcade " + id);
        const t = new Tube(id);
        const board = document.createElement("canvas");
        board.width = 768; board.height = 192;
        marquee(id)(board.getContext("2d"), board.width, board.height);
        t.draw(0, null);
        t.draw(1, { page: "list" });
        t.draw(1.1, { page: "featured", record: 1, change: { best: true } });
        if (id === "road") {
          // One second at unit speed, useful for checking the distance and speed scales.
          t.drive = { t: 1, wheel: 0, x: 0, fast: 1, far: 1.15 };
          t.draw(2, { starting: true });
        }
        t.dispose();
      }
    }
    if (want("cars")) {
      start("cars");
      const cars = await load("cars/pictures");
      cars.sheet(); cars.plates();
    }
    if (want("west")) {
      start("cenote");
      const hut = await load("west/hut");
      hut.buildHut(new (await load("kit")).Kit()); hut.boards("phone");
    }
    if (want("far")) {
      start("outskirts");
      for (const _ of (await load("far/sheets")).paintSheets("phone", 1)) { /* draw every layer */ }
    }
    return out;
  }, { plans, only: process.argv.slice(2) });
} finally { await close(); }

// Translate the sample server's stack locations back to the original TypeScript.
const maps = new Map(), grouped = new Map();
async function locate({ file: path, words, at }) {
  if (path) {
    const src = fs.readFileSync("src/game/real/" + path, "utf8").split("\n");
    const n = src.findIndex(l => !l.trim().startsWith("//") && l.includes(JSON.stringify(words[0])));
    if (n < 0) throw Error(path + " missing " + words[0]);
    return path + ":" + (n + 1);
  }
  const [file, l, c] = at[0];
  if (!maps.has(file)) {
    const js = await (await fetch(base + "/src/game/real/" + file)).text();
    const raw = js.match(/sourceMappingURL=data:.*?base64,(\S+)/)[1];
    maps.set(file, new SourceMap(JSON.parse(Buffer.from(raw, "base64").toString())));
  }
  const line = maps.get(file).findEntry(+l - 1, +c - 1).originalLine + 1;
  return file + ":" + line;
}
for (const row of rows) {
  const { place, words, clip } = row;
  const source = await locate(row);
  const key = "| " + place + " | " + source + " | ";
  if (clip) { console.error(key, clip.join(" ")); continue; }
  if (!words.some(t => t.trim())) continue;
  if (!grouped.has(key)) grouped.set(key, new Set());
  grouped.get(key).add(words.join(" / ").replaceAll("|", "\\|").replaceAll("\n", " / "));
}
console.log("| Place | File and line | Lettering |\n|---|---|---|");
for (const [key, words] of grouped) console.log(key + [...words].join(" • ") + " |");
// Both street faces and the shop must still match s71b, including diesel.
if (process.argv.length === 2) {
  for (const room of Object.keys(plans)) {
    if (!rows.some(r => r.place === room)) throw Error("No lettering for " + room);
  }
  // The four morning departures in s67a and their shared afternoon time.
  const board = rows.find(r => r.place === "station" && r.words?.[0] === "SALIDAS")?.words.join(" ");
  for (const trip of ["10:15 TULUM 2", "10:40 PLAYA DEL CARMEN 3", "11:05 CANCÚN 1", "11:30 MÉRIDA 4", "17:15 Todos los destinos · mismos andenes"]) {
    if (!board?.includes(trip)) throw Error("Check bus departure: " + trip);
  }
  // The two-word lane name is taught explicitly in s65b.
  const lanes = rows.find(r => r.place === "airport" && r.words?.includes("ADUANA · CUSTOMS"));
  for (const name of ["Nada que declarar", "Nothing to declare", "Auto declaración", "Self-declaration"]) {
    if (!lanes?.words.includes(name)) throw Error("Check customs lane: " + name);
  }
  for (const room of ["207", "305", "412", "518"]) {
    if (!rows.some(r => r.place === "hotel" && r.words?.includes(room))) throw Error("Missing Hotel Mar Azul key label: " + room);
  }
  for (const sample of ["10 m", "37 km/h"]) {
    if (!rows.some(r => r.place === "arcade road" && r.words?.includes(sample))) throw Error("Check arcade units: " + sample);
  }
  for (const price of ["23.89", "25.99", "26.79"]) {
    const seen = (p, t) => rows.filter(r => r.place.startsWith(p) && r.words?.includes(t)).length;
    if (seen("town ", price) !== 2 || !seen("gas-station", "$" + price)) throw Error("Check El Faro: " + price);
  }
  for (const [i, x] of [106, 110, 116].entries()) {
    if (!rows.some(r => r.place === "town " + x + ", 7" && r.words?.[0] === String(i + 1))) throw Error("Check pump at " + x);
  }
}
if (rows.some(r => r.clip)) process.exitCode = 1;

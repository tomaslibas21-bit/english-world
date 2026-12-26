// English in-world lettering with source locations, including shared drawing code. Start the sample with REAL_EDITION=en.
// CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/signs-en.mjs [town|cars|props|arcade|room-id ...] > signs.md
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { SourceMap } from "node:module";
import { open } from "./browser.mjs";

const base = "http://localhost:" + (process.env.REAL_PORT ?? 5211);
const only = process.argv.slice(2);
// To audit which painters ship (including workers): VITE_EDITION=en VITE_WORLD_STYLES=1 tools/real/heavy.sh node tools/real/signs-en.mjs --graph
if (only.includes("--graph")) {
  const { build } = await import("vite"), used = new Set();
  const probe = () => ({ name: "lettering", generateBundle(_, b) {
    for (const c of Object.values(b)) if (c.type === "chunk")
      for (const [file, m] of Object.entries(c.modules)) if (file.startsWith(process.cwd() + "/src/") && m.renderedLength)
        used.add(file.slice(process.cwd().length + 1));
  } });
  // Edition cleanup hooks still run on a no-write build. Keep them away from any existing dist.
  const outDir = "node_modules/.vite/lettering-" + randomUUID();
  await build({ logLevel: "error", plugins: [probe()], worker: { plugins: () => [probe()] },
    build: { outDir, write: false, copyPublicDir: false, minify: false } });
  console.log([...used].sort().join("\n"));
  process.exit(0);
}
const plans = JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8"));
const own = fs.readdirSync("src/editions/en/game/real", { recursive: true });
const { page, close } = await open(base + "/real/fonts/next-LICENSE.txt", { ready: "document.readyState === 'complete'" });
let rows;
try {
  // Same Latin faces as the game. FALLBACK=1 for the sample page fonts.
  if (!process.env.FALLBACK) for (const [family, weights] of [["Nunito", [600, 700, 800, 900]], ["EB Garamond", [400, 500, 600]]]) {
    const id = family.toLowerCase().replace(" ", "-");
    for (const weight of weights) {
      const file = 'node_modules/@fontsource/' + id + '/files/' + id + '-latin-' + weight + '-normal.woff2';
      await page.addStyleTag({ content: '@font-face{font-family:"' + family + '";font-weight:' + weight +
        ';src:url(data:font/woff2;base64,' + fs.readFileSync(file).toString("base64") + ')}' });
    }
  }
  // Expose the private canvas painters for this page only, keeping Vite's line numbers.
  if (!only.length || only.includes("props")) {
    for (const [file, names] of Object.entries({ "desert/things": "sheet", "games/reading": "page", "games/billiards-things": "numbers", phone: "Screen", gifts: "Maker, MAKE" })) {
      await page.route("**/src/game/real/" + file + ".ts*", async route => {
        const response = await route.fetch();
        await route.fulfill({ response, body: await response.text() + "\nexport { " + names + " };\n" });
      });
    }
  }
  rows = await page.evaluate(async ({ plans, own, only }) => {
    const load = n => import("/src/" + (own.includes(n + ".ts") ? "editions/en/" : "") + "game/real/" + n + ".ts");
    const { RoomSet, fill } = await load("rooms/set"), { ROOMS } = await load("rooms/index");
    await (await load("rooms/letters")).letters("/real/");
    if (!(await load("town/plan")).LOTS.some(l => l.name === "Gas & Go")) throw Error("Use REAL_EDITION=en");
    const out = [], want = id => !only.length || only.includes(id);
    Error.stackTraceLimit = 25;
    const source = () => [...new Error().stack.matchAll(/\/src\/((?:editions\/en\/)?game\/real\/[\w/-]+\.ts)(?:\?[^:]*)?:(\d+):(\d+)/g)]
      .map(m => m.slice(1)).filter(([f]) => !/\/(kit|rooms\/(set|letters)|town\/(parts|lived|things))\.ts$/.test(f));
    let place, tile, item;
    const start = (where, at) => {
      place = where;
      tile = null;
      item = at && { place, at, words: [] };
      if (item) out.push(item);
    };
    const proto = CanvasRenderingContext2D.prototype, rect = proto.rect, draw = proto.fillText;
    proto.rect = function (x, y, w, h) {
      if (place === "street boards") tile = { x, y, w, h };
      rect.call(this, x, y, w, h);
    };
    proto.fillText = function (t, x, y, ...args) {
      draw.call(this, t, x, y, ...args);
      const text = String(t).trim();
      if (!text || x < -1000 || !place) return;
      const at = item?.at ?? source();
      if (item) item.words.push(text);
      else out.push({ place, at, words: [text] });
      const logo = place.startsWith("arcade ") && text === "Arcade";
      if (!item && !tile && place !== "coffee shift" && !logo) return;
      const q = this.getTransform(), m = this.measureText(t);
      const { w, h } = tile ?? { w: this.canvas.width, h: this.canvas.height };
      if (tile && (q.e !== tile.x || q.f !== tile.y || q.a !== 1)) return;
      let box = [x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent];
      if (item && !q.isIdentity) {
        const points = [box[0], box[2]].flatMap(x => [box[1], box[3]].map(y => q.transformPoint({ x, y })));
        box = [Math.min(...points.map(p => p.x)), Math.min(...points.map(p => p.y)),
          Math.max(...points.map(p => p.x)), Math.max(...points.map(p => p.y))];
        if (q.a * q.d < q.b * q.c) out.push({ place, at, clip: ["reflected", text] });
      }
      // Cabinet front spans y=.06 to .80 m. The coin plate reaches .67 m and the inner rule is .075 of the width.
      if (logo && (box[1] < w * .075 || box[3] > h * .13 / .74))
        out.push({ place, at, clip: [text, "ink / available", ...[box[1], box[3], w * .075, h * .13 / .74].map(Math.round)] });
      if ((!args.length && (box[0] < -1 || box[2] > w + 1)) || box[1] < -1 || box[3] > h + 1)
        out.push({ place, at, clip: [text, ...box.map(Math.round), w, h] });
    };
    if (want("town")) {
      const { SIGNS } = await load("town/lists"), { buildTown } = await load("town/build");
      const { townSigns } = await load("maple/s6-words");
      SIGNS.push = function (...signs) {
        const at = source();
        for (const s of signs) s.at = at;
        return Array.prototype.push.apply(this, signs);
      };
      buildTown();
      const { ROADS } = await import("/src/game/world/layout.ts");
      const blades = SIGNS.filter(s => s.at?.some(([f]) => f.endsWith("maple/street.ts")) && / (St|Rd|Ave)$/.test(s.text));
      if (blades.length !== 48) throw Error("Expected both faces of 24 street blades, got " + blades.length);
      for (const { p: [x, , z], rot, text } of blades) {
        const eastWest = Math.abs(Math.sin(rot)) < 0.5;
        const road = ROADS.find(r => eastWest ? r.z1 === r.z2 && Math.abs(z - r.z1) < 8 : r.x1 === r.x2 && Math.abs(x - r.x1) < 8);
        const expected = road?.name.replace("Street", "St").replace("Avenue", "Ave").replace("Road", "Rd");
        if (text !== expected) throw Error("Street at " + [x, z] + ": " + text + " should be " + expected);
      }
      const names = ["Regular", "Plus", "Premium", "Diesel"];
      const pairs = SIGNS.flatMap((s, i) => names.includes(s.text) && /^\d\.\d\d$/.test(SIGNS[i + 1]?.text)
        ? [{ place: "Gas & Go · " + (s.p[2] < SIGNS[i + 1].p[2] ? "west" : "east"),
          at: s.at, words: [s.text, SIGNS[i + 1].text] }] : []);
      out.push(...pairs);
      for (const s of townSigns(SIGNS)) out.push({ place: "town " + [s.p[0], s.p[2]].map(Math.round).join(", "),
        at: s.at, words: [s.text, s.sub].filter(Boolean) });
      start("street boards");
      const { makeSigns } = await load("town/signs"), { AIRPORT_SIGNS } = await load("town/town");
      for (const tier of ["phone", "pc"]) makeSigns(tier, AIRPORT_SIGNS);
      start("windows");
      (await load("town/decals")).makeDecals("phone");
      start("wall posters");
      (await load("town/patina")).makePatina("phone");
      start("murals");
      const { paintMural, MURALS } = await load("town/murals");
      for (const m of MURALS) paintMural(m);
      start("delivery bikes");
      (await load("life/wheel-names")).names("phone");
      out.push({ place: "street covers and paint", at: [["editions/en/game/real/town/streets.ts"]], words: (await load("town/streets")).WORDS });
    }
    const canvas = document.createElement("canvas");
    function paint(w, h, draw) {
      canvas.width = w; canvas.height = h;
      draw(canvas.getContext("2d"), w, h);
    }
    // Town hall is Puerto Colibrí only (src/content/locations.ts).
    for (const [id, spec] of Object.entries(ROOMS)) if (id !== "town-hall" && want(id)) {
      const { w, d } = plans[id], R = new RoomSet(await spec(), w, d), pic = R.pic;
      R.pic = function (...args) {
        const n = R.pics.length, uv = pic.apply(this, args);
        if (R.pics.length > n) R.pics[n].at = source();
        return uv;
      };
      fill(R.spec, R);
      for (const p of R.pics) {
        start(id, p.at);
        paint(p.w, p.h, p.draw);
      }
    }
    if (want("props")) {
      const library = await load("games/reading");
      for (let n = 1; n <= 4; n++) {
        start("library page " + (59 + n));
        paint(392, 586, library.page(n));
      }
      start("boats");
      const { Fleet } = await load("sea/shore"), fleet = new Fleet("phone", () => 0);
      const { RIDES } = await import("/src/game/world/rides.ts");
      const { makeBoats } = await import("/src/game/world/town.ts");
      // The game adds the boats at anchor after those at the pier and beach.
      for (const r of RIDES.boats) fleet.of(r);
      for (const b of makeBoats()) {
        const townBoat = b.userData.rideBoat;
        fleet.of({ id: townBoat.id, townBoat });
      }
      const labels = out.filter(r => r.place === "boats").flatMap(r => r.words);
      if (new Set(labels.filter(t => /^MH-\d{4}$/.test(t))).size !== fleet.boats.list.length ||
        new Set(labels).size !== fleet.boats.list.length * 2) throw Error("Check boat names and numbers");
      start("desert road");
      (await load("desert/things")).sheet();
      start("video call");
      const { NPCS } = await import("/src/content/npcs.ts");
      const { loadSituation } = await import("/src/content/situations/catalog.ts");
      const call = await loadSituation("s89-video-call");
      const who = [call.npc, ...call.npcs].map(id => NPCS[id]);
      (await load("phone")).Screen.prototype.card.call({}, { who });
      // Clothing belongs to the cast team. Include name tags for handoff, even tiny ones.
      const { PEOPLE } = await load("cast/people");
      for (const [id, person] of Object.entries(PEOPLE)) {
        for (const e of person.wear.with ?? []) if (["tag", "lanyard"].includes(e.kind))
          out.push({ place: "cast " + id + " (" + (NPCS[id]?.name ?? "extra") + ")",
            at: [["game/real/cast/people.ts"]], words: [e.name] });
      }
      const { Maker, MAKE } = await load("gifts");
      for (const [id, make] of Object.entries(MAKE)) if (id !== "loteria_card") {
        start("keepsake " + id);
        const maker = new Maker("phone");
        make(maker, {});
        maker.dispose();
      }
      start("pool balls");
      (await load("games/billiards-things")).numbers(false);
      start("coffee shift");
      const { baristaThings } = await load("games/barista-things");
      const { BARISTA_ORDERS, BARISTA_CONVERSATION, BARISTA_MENU, priceText } = await import("/src/content/barista.ts");
      const { baristaMenu } = await import("/src/game/barista/menu.ts");
      const { milk } = baristaMenu(await loadSituation(BARISTA_CONVERSATION.situation));
      const b = baristaThings({ pic(w, h, draw, px) {
        paint(Math.round(w * px), Math.round(h * px), draw);
        return [0, 0, 1, 1];
      }, make() { return { add() {} }; } }, { milk: Object.fromEntries(BARISTA_MENU.milk.map(id => [id, milk.find(m => m.id === id).en])) });
      for (const order of BARISTA_ORDERS) b.show.set(priceText(order.price));
      b.show.dispose();
    }
    if (want("arcade")) {
      const { Tube, marquee, body } = await load("games/arcade-things"), { Kit } = await load("kit");
      for (const id of ["road", "billiards"]) {
        start("arcade " + id);
        body(new Kit(), id, { pic(w, h, draw, px) {
          paint(Math.round(w * px), Math.round(h * px), draw);
          return [0, 0, 1, 1];
        } });
        paint(960, 490, marquee(id));
        const t = new Tube(id);
        t.draw(0, null);
        t.draw(1, { page: "list" });
        t.draw(1.1, { page: "featured", record: 1, change: { best: true } });
        if (id === "road") {
          t.drive = { t: 1, wheel: 0, x: 0, fast: 1, far: 1.15 };
          t.draw(2, { starting: true });
        }
        t.dispose();
      }
    }
    if (want("cars")) {
      start("cars in fallback fleet");
      const { Cars } = await load("taxi");
      new Cars("phone", [{ model: "taxi", x: 0, z: 0, rot: 0, y: 0, color: [1, 1, 1] }]);
      start("cars");
      const cars = await load("cars/pictures");
      cars.sheet(); cars.plates();
    }
    return out;
  }, { plans, own, only });
} finally { await close(); }

// Translate Vite stack positions back to TypeScript. For rooms keep the caller that places the sign.
const maps = new Map(), grouped = new Map();
async function locate({ at, words }) {
  const [file, l, c] = at.find(([f]) => f.startsWith("editions/en/") && !f.endsWith("maple/house.ts")) ?? at[0];
  const path = file.replace("editions/en/game/real/", "").replace("game/real/", "shared/");
  if (!l) return path + ":" + (fs.readFileSync("src/" + file, "utf8").split("\n").findIndex(s => s.includes(JSON.stringify(words[0]))) + 1);
  if (!maps.has(file)) {
    const js = await (await fetch(base + "/src/" + file)).text();
    const raw = js.match(/sourceMappingURL=data:.*?base64,(\S+)/)[1];
    maps.set(file, new SourceMap(JSON.parse(Buffer.from(raw, "base64").toString())));
  }
  return path + ":" + (maps.get(file).findEntry(+l - 1, +c - 1).originalLine + 1);
}
for (const row of rows) {
  const { place, words, clip } = row;
  if (!clip && !words.length) continue;
  if (!row.at?.length) throw Error(JSON.stringify(row));
  const key = "| " + place + " | " + await locate(row) + " | ";
  if (clip) { console.error(key, clip.join(" ")); continue; }
  if (!grouped.has(key)) grouped.set(key, new Set());
  grouped.get(key).add(words.join(" / ").replaceAll("|", "\\|").replaceAll("\n", " / "));
}
console.log("| Place | File and line | Lettering |\n|---|---|---|");
for (const [key, words] of grouped) console.log(key + [...words].join(" • ") + " |");
if (!only.length) {
  const seen = (p, t) => rows.filter(r => r.place.startsWith(p) && r.words?.includes(t)).length;
  for (const room of Object.keys(plans)) if (room !== "town-hall" && !rows.some(r => r.place === room))
    throw Error("No lettering for " + room);
  for (const [grade, price] of [["Regular", "3.49"], ["Plus", "3.89"], ["Premium", "4.19"], ["Diesel", "3.89"]]) {
    const faces = rows.filter(r => r.place.startsWith("Gas & Go · ") && r.words.join(":") === grade + ":" + price);
    if (new Set(faces.map(r => r.place)).size !== 2 ||
      (grade !== "Plus" && !rows.some(r => r.place === "gas-station" && r.words?.join(":").includes(grade + ":$" + price))))
      throw Error("Check Gas & Go: " + grade);
  }
  for (const [place, word] of [["visitor-center", "Lobster Buoys"], ["office", "←  Kitchen"], ["hotel", "2 blocks away"], ["cars in fallback fleet", "Harbor Cab"],
    ["video call", "BRIGHTLINE"], ["coffee shift", "Sunny Cup"], ["library page", "Chapter Five"], ["boats", "Blue Heron"],
    ["station", "11:05 a.m."], ["airport", "Flights 117 & 482"], ["pharmacy", "39.6°F"], ["clinic", "39.6°F"]])
    if (!rows.some(r => r.place.startsWith(place) && r.words?.some(w => w.includes(word)))) throw Error("Check " + place + ": " + word);
  const old = /carretera|maquinitas|desierto|billar\b|\bkm\b|km\/h|°C\b|la ceiba|línea clara|puerto colibrí|\bcapítulo\b|\bTACOS\b/i;
  for (const r of rows) if (r.words?.some(w => old.test(w))) throw Error("Check localization: " + r.place + " " + r.words);
  for (const t of ["DESERT", "ROAD", "Arcade", "33 ft", "23 mph"]) if (!seen("arcade road", t)) throw Error("Check arcade: " + t);
  if (!seen("cars", "MAPLE HARBOR POLICE") || !seen("cars", "TEMP °F")) throw Error("Check car sheet");
}
if (rows.some(r => r.clip)) process.exitCode = 1;

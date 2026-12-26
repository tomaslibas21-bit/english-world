// Call the Spanish street moments on the development server and keep one game open for the whole set.
// GAME_PORT=5311 CHROME=/usr/bin/chromium node tools/real/strangers.mjs OUT [--phone] [r_elotes:a i_wind:c ...]
import fs from "node:fs";
import { open } from "./browser.mjs";
const [out, ...args] = process.argv.slice(2), phone = args.includes("--phone"), ids = args.filter(a => !a.startsWith("--"));
const { page, close } = await open("about:blank", { width: phone ? 428 : 960, height: phone ? 926 : 540, mobile: phone, ready: null, wait: 2700000 });
const t = Date.now(), log = (...a) => console.log(Math.round((Date.now() - t) / 1000), ...a);
fs.mkdirSync(out, { recursive: true });
try {
  page.on("console", m => { if (/^look:|startup|^townspeople|^small life|^cinematic /.test(m.text())) log(m.text().slice(0, 200)); });
  await page.addInitScript(() => {
    new PerformanceObserver(entries=>{ for(const q of entries.getEntries()) if(q.name.startsWith("look:")) console.log(q.name); }).observe({entryTypes:["mark"]});
    localStorage.setItem("puerto-colibri-progress-v1", JSON.stringify({
      version: 1, profile: { name: "Test", gender: "m", lookId: "m1", look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
      settings: { v: 6, play: "town", volume: 0, sounds: 0, phoneCalls: false, scenes: false },
      sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: 17, z: -21.5, rot: 2.9 }, coach: { done: true, view: true }
    }));
    sessionStorage.setItem("ew-play-now", "1");
  });
  await page.goto(`http://localhost:${process.env.GAME_PORT ?? 5311}/?style=cinematic`, { waitUntil: "commit" });
  await page.waitForFunction(() => window.__ew?.game || document.querySelector("button.ts-go"));
  if (!await page.evaluate(() => !!window.__ew?.game)) await page.locator("button.ts-go").click();
  log("loaded");
  // As in through.mjs, save software rasterisation of the frames behind the loading screen.
  await page.evaluate(() => {
    const g = window.__ew.game, r = g.renderer, render = r.render;
    r.render = function(scene,cam) {
      const t = r.getRenderTarget();
      if (g.lookWaits && !t?.isWebGLCubeRenderTarget && (cam.isPerspectiveCamera || !t)) return;
      return render.call(r,scene,cam);
    };
    window.restoreDraw = () => { r.render = render; };
  });
  await page.waitForFunction(() => {
    const g = window.__ew.game;
    if (!g.lookWaits && !g.cinematic) throw Error("Cinematic startup failed");
    return !!g.streetWorld?.sight?.eye() && !g.lookWaits;
  });
  log("ready", await page.evaluate(()=>[window.__ew.game.zone.id,window.__ew.game.streetWorld.sight.T.tier]));
  await page.waitForFunction(()=>!window.__ew.game.streetSnapshot().transition && !window.__ew.game.streetSnapshot().banner);
  const cases = await page.evaluate(async () => {
    window.restoreDraw();
    const { STREET_MOMENTS } = await import("/src/editions/es/content/street.ts");
    const g = window.__ew.game, r = g.renderer, render = r.render.bind(r);
    r.setAnimationLoop(null);
    g.clock.getDelta = () => 0.05;
    window.step = (n, picture = false) => {
      // As in through.mjs only draw the last frame. Keep the camera and animations running.
      r.render = () => {};
      try { for (let i = 0; i < n; i++) g.runFrame(); } finally { r.render = render; }
      if (picture) {
        window.tri = 0;
        r.render = (sc, cam) => {
          render(sc, cam);
          if (cam.isPerspectiveCamera) window.tri = Math.max(window.tri, r.info.render.triangles);
        };
        try { g.runFrame(); } finally { r.render = render; }
      }
    };
    window.moments = STREET_MOMENTS;
    window.step(3);
    return STREET_MOMENTS.map(m => m.id);
  });
  log(cases.length, "moments");
  for (const test of ids.length ? ids : cases) {
    const [id, cast = "a"] = test.split(":");
    log("calling",test);
    const result = await page.evaluate(async ([id, cast]) => {
      const g = window.__ew.game, L = g.streetLife, W = g.streetWorld, s = W.sight;
      if (L.active) L.finishMoment(false);
      L.clearChatter(); W.tick(20, false);
      const m = window.moments.find(m => m.id === id);
      if (!m) throw Error(id);
      const movedTo = m.movedTo;
      // r_cocos moved to a lesson. Allow the development call in this page only.
      if (movedTo) delete m.movedTo;
      try {
        for (const [x,z,yaw] of m.near === "water" ? [[20,-62,1.57],[0,-62,-1.57],[21,-62,3.14],[13,-60,1.57],[12,-42,0.2]] :
          [[24,-22,1.5],[30,-36,-1.6],[18,-25,0],[17,-21.5,2.9],[18,-24,-1.5],[20,-40,1.2],[32,-38,0],[24,-38,0.4],[37,-37,1.57],[19,-27,1.1]]) {
          const moved = Math.hypot(g.player.root.position.x-x,g.player.root.position.z-z)>0.12 || Math.abs(g.rig.yaw-yaw)>0.15;
          g.player.root.position.set(x,0,z);
          g.heading = g.player.root.rotation.y = g.rig.yaw = yaw;
          window.step(moved ? 14 : 2);
          if (!g.streetNow(id,cast)) continue;
          const a = L.active.actor;
          for (let i=0; i<36; i++) a.tick(0.05, true);
          window.step(7);
          const o = [...s.all.values()].find(q=>q?.of===a.person.root)?.o;
          if (!L.active || !W.strangers.includes(a) || !o) {
            if (L.active) L.finishMoment(false);
            L.clearChatter(); W.tick(20, false);
            continue;
          }
          const items = s.T.group.children;
          // watch() removes a new mesh from the camera's layers while its material compiles.
          const limit = performance.now() + 120000;
          while (!o.far.layers.mask || o.life?.things.some(h=>!h.m.layers.mask) ||
                 items.some(m=>m.name.startsWith("street-") && !m.layers.mask) ||
                 (a.cast.prop === "dog" && !window.__animals?.length)) {
            if (performance.now() > limit) throw Error("Materials not ready");
            await new Promise(done => setTimeout(done, 100));
          }
          window.step(5,true);
          g.renderer.getContext().finish();
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
          // Match the pictures to the visible actor. The game also keeps a hidden version of its own.
          const check = () => {
            const prop = a.cast.prop, familiar = a.draw.scriptName === "familiar";
            const absent = familiar && (id === "i_dropped" || id === "i_wind");
            const has = name => items.some(m => m.visible && m.name === "street-" + name);
            if (!(window.tri > 2)) return "empty camera pass";
            if (prop === "hat" && o.s.who !== "frank") return "second hat";
            if (!absent && ["cart","hammocks","bike","shoeshine_box","fish_bucket","wallet","keys","sunglasses","hat","scarf","cap"].includes(prop) && !has(prop)) return prop;
            if (prop === "fruit" && (!has("torn") || items.filter(m=>m.visible && m.name==="street-fruit").length !== 6)) return "spill";
            if (prop === "chair_fan" && !has("seat")) return "chair";
            if (prop === "kite" && (!has("sail") || !has("thread"))) return "kite";
            if (["chair_fan","net","kite","microphone","map","bracelet","fruit_cup","cake_box","tablet","water_jug","watering_can"].includes(prop) &&
                !o?.life?.things.some(h=>h.m.visible && h.m.name==="street-"+prop)) return "missing " + prop;
            if (a.cast.prop === "chair_fan" && o?.s.seat === undefined) return "standing";
            if (a.cast.prop === "dog" && (!s.dogs.length || !!s.dogs[0].o !== (id === "r_dogwalker" || familiar))) return "lead";
            if (a.cast.propKind === "newspaper" && o?.busy.do !== "paper") return "paper";
            if (["a_cafe","a_pulsera","a_mango"].includes(id)) {
              const gift = o?.life?.things[0]?.m;
              if (!gift?.visible) return "missing gift";
              // The frame is already drawn. Advance the handoff without drawing over it.
              a.answer(true);
              for (let i=0; i<10; i++) a.tick(0.05, true);
              s.update(W.strangers, g.player.root.position);
              if (gift.visible) return "kept gift";
            }
          };
          return { id, cast, x,z,yaw, tier:s.T.tier, tri:window.tri, fail:check(), who:o?.s.who, visible:o?.root.visible, seat:o?.s.seat, held:o?.life?.things.map(h=>h.m.name), dogs:s.dogs.map(l=>[l.coat, !!l.o]),
            things:items.filter(i=>i.visible && i.name.startsWith("street-")).map(i=>i.name), pos:a.projection() };
        }
        window.step(0,true);
        return { id, cast, fail:true, can:L.canStart(), snap:JSON.stringify(L.snapshot,(k,v)=>typeof v==="object" && k ? undefined:v), at:g.player.root.position.toArray() };
      } finally { if (movedTo) m.movedTo = movedTo; }
    },[id,cast]).catch(e => ({fail:true, error:String(e).slice(0,400)}));
    log(JSON.stringify(result));
    if (result.fail) { log(await page.evaluate(()=>window.__ew.game.streetSnapshot())); }
    await page.screenshot({path:`${out}/${id}-${cast}.jpg`, type:"jpeg", quality:94});
    if (result.fail || !result.who || !result.visible || result.tri > (phone ? 515000 : 1600000)) process.exitCode = 1;
  }
} finally { await close(); }

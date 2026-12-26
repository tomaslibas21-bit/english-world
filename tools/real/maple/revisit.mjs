// Repeat the 26 door attempts and 200 conversations, logging first frames and memory on returning to the same street.
// GAME_PORT=5312 node tools/real/maple/revisit.mjs   (English game server, VITE_WORLD_STYLES=1)
import fs from "node:fs";
import { open } from "../browser.mjs";
import { blind } from "../weigh.mjs";
const rooms = [...fs.readFileSync("src/game/real/rooms/index.ts", "utf8").matchAll(/^  "?([\w-]+)"?: \(\) => import/gm)].map(x => x[1]);
const {page, close} = await open("about:blank", {width:430, height:932, mobile:true, ready:null});
const c = await page.context().newCDPSession(page);
async function memory(place) {
  await c.send("HeapProfiler.collectGarbage"); await page.waitForTimeout(80);
  const h = await c.send("Runtime.getHeapUsage"), d = await c.send("Memory.getDOMCounters");
  const live = await page.evaluate(() => {
    const info = q.renderer.info;
    sources = sources.filter(r => r.deref());
    return {...info.memory, programs:info.programs.length, seconds:Math.round(q.t - startTime), talks, sources:sources.length,
      lost:q.renderer.getContext().isContextLost()};
  });
  console.log(JSON.stringify({place,...live,heapMiB:h.usedSize / 1048576, backingMiB:h.backingStorageSize / 1048576,...d}));
}
try {
  await page.addInitScript(() => {
    window.sources = [];
    for (const key of ["createBufferSource","createOscillator","createConstantSource"]) {
      const f = BaseAudioContext.prototype[key];
      BaseAudioContext.prototype[key] = function(...args) {
        const s = f.apply(this,args); sources.push(new WeakRef(s)); return s;
      };
    }
  });
  await page.addInitScript(blind);
  await page.addInitScript(() => {
    window.__mute = true;
    sessionStorage.setItem("ew-play-now","1");
    localStorage.setItem("english-world-progress-v1", JSON.stringify({
      version:1, profile:{name:"Ryan",surname:"Miller",gender:"m",lookId:"m1",look:{skin:"#f2d3bd",hair:{style:"short",color:"#5a3a25"},top:"#2a9d8f",bottom:"#264653"}},
      settings:{v:6,play:"town",volume:.5,sounds:.5,phoneCalls:false,scenes:false}, sits:{},phrases:{},seenIntro:{},started:1,
      place:{zone:"town",x:84,z:-3,rot:-1.57},coach:{done:true,view:true,run:true}
    }));
  });
  await page.goto("http://localhost:" + process.env.GAME_PORT + "/?style=cinematic", {waitUntil:"commit"});
  await page.waitForTimeout(6000);
  if (await page.locator("button.ts-go").count()) await page.locator("button.ts-go").click({timeout:4000}).catch(() => {});
  await page.waitForFunction(() => window.__ew?.game?.cinematic && !window.__ew.game.lookWaits, null, {timeout:650000});
  await page.waitForTimeout(6000);
  await page.evaluate(() => {
    window.q = window.__ew.game; window.startTime = q.t; window.talks = 0;
    q.renderer.setAnimationLoop(null); q.clock.getDelta = () => .05;
    q.renderer.debug.checkShaderErrors = false;
    const gl = q.renderer.getContext(); gl.drawArrays = gl.drawArraysInstanced = () => {};
    const draw = q.cinematic.draw, skip = () => true;
    window.step = (n, stride) => {
      try { for (let i=0; i<n; i++) { q.cinematic.draw = i % stride ? skip : draw; q.loop(); } }
      finally { q.cinematic.draw = draw; }
    };
  });
  await memory("start");
  for (let lap = 1; lap <= 2; lap++) for (const id of rooms) {
    const ready = await page.evaluate(id => q.cinematic.prepare(id,true), id);
    if (!ready) { console.log("could not prepare",id); continue; }
    const result = await page.evaluate(async id => {
      await q.enterZone(id,undefined,true,"in");
      if (q.zone.id !== id) return {missing:id};
      const t = performance.now(); step(1,1);
      const firstMs = Math.round(performance.now()-t), state = () => window.__ew.store.getState().conv.active;
      const candidates = q.npcs.filter(a => q.pickSituation(a.id));
      for (let i=0; i<10 && talks<200 && candidates.length; i++) {
        q.talkTo(candidates[i%candidates.length].id);
        for (let j=0; j<90 && !state(); j++) await new Promise(ok => setTimeout(ok,20));
        if (!state()) break;
        step(4,3); q.closeConversation(); await new Promise(ok => setTimeout(ok,16));
        if (state()) break;
        step(4,3); talks++;
      }
      step(1300,150);
      q.enterZone("town",{x:84,z:-3,rot:-1.57},true); step(60,4);
      return {firstMs,talks};
    },id);
    console.log(lap,id,result); await memory(lap + " " + id);
  }
  for (let i=0; i<72 && await page.evaluate(() => q.t-startTime < 3600); i++) await page.evaluate(() => step(1000,100));
  await page.waitForTimeout(4000); await page.evaluate(() => step(50,5)); await memory("finish");
} finally { await close(); }

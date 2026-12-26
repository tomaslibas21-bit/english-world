// Sample the cinematic code during one hour on Maple Harbor's game clock. Counts CPU samples, without timing the GPU.
// GAME_PORT=5312 node tools/real/maple/walking.mjs [minutes]   (English game server with VITE_WORLD_STYLES=1)
import { open } from "../browser.mjs";
import { blind } from "../weigh.mjs";

const minutes = +(process.argv[2] ?? 60), {page, close} = await open("about:blank", {width:430, height:932, mobile:true, ready:null});
const c = await page.context().newCDPSession(page), self = new Map();
let cpu = 0, gc = 0, distance = 0, frames = 0;
function count({nodes, samples, timeDeltas}) {
  const by = new Map(nodes.map(n => [n.id, n]));
  function visit(id, drawing) {
    const n = by.get(id);
    n.drawing = drawing || n.callFrame.functionName === "profileFrame";
    for (const j of n.children ?? []) visit(j, n.drawing);
  }
  visit(1, false);
  samples.forEach((id, i) => {
    const {drawing, callFrame: f} = by.get(id), dt = timeDeltas[i] / 1000;
    if (f.functionName === "(garbage collector)") gc += dt;
    if (!drawing) return;
    cpu += dt;
    if (!f.url.includes("/game/real/")) return;
    const k = f.url.split("/game/real/")[1].split("?")[0] + ":" + (1+f.lineNumber) + " " + f.functionName;
    self.set(k, (self.get(k) ?? 0) + dt);
  });
}
try {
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
    const q = window.__ew.game, draw = q.cinematic.draw, skip = () => true;
    q.renderer.setAnimationLoop(null); q.clock.getDelta = () => 1 / 60;
    const stops = [[90,-3.3,-1.57],[5,3.3,-1.57],[-60,-3.3,1.57],[33,43,-1.57],[-40,-58,1.57],[15,-18,1.57]];
    let ticks = 0;
    window.walk = stride => {
      let m = 0;
      function profileFrame() { q.loop(); }
      for (let i = 0; i < 300; i++, ticks++) {
        if (ticks % 1200 === 0) {
          const [x,z,r] = stops[(ticks / 1200) % stops.length];
          q.placeOnFoot(x,z,r); q.heading = q.rig.yaw = q.player.root.rotation.y = r; q.keys.add("w");
        }
        const p = q.player.root.position, x = p.x, z = p.z;
        if (ticks % stride === 0) { q.cinematic.draw = draw; profileFrame(); }
        else { q.cinematic.draw = skip; q.loop(); }
        m += Math.hypot(p.x - x, p.z - z);
      }
      q.cinematic.draw = draw;
      return m;
    };
  });
  await c.send("Profiler.enable"); await c.send("Profiler.setSamplingInterval", {interval:500});
  for (let i = 0; i < minutes; i++) {
    if (i % 5 === 0) await c.send("Profiler.start");
    const stride = i === 0 ? 10 : i < 20 ? 20 : 60;
    for (let j = 0; j < 12; j++) distance += await page.evaluate(s => window.walk(s), stride);
    frames += 3600 / stride;
    if (i % 5 === 4 || i + 1 === minutes) {
      count((await c.send("Profiler.stop")).profile);
      console.log({minutes:i+1, frames, distance, sampledMs:cpu, wholeRunGcMs:gc});
      console.table([...self].sort((a,b) => b[1] - a[1]).slice(0,10).map(([fn, ms]) => ({fn, ms, perPicture:ms / frames})));
    }
  }
} finally { await close(); }

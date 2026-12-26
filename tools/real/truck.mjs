// Step a complete loudspeaker round through the live game. Save the front, back, bends and both sides from the pavement.
// CHROME=/usr/bin/chromium GAME=http://localhost:5311/ [PHONE=1] node tools/real/truck.mjs OUT
const phone = !!process.env.PHONE;
const shots = [24, 132, 199, 278, 647, 944, 955, 967];
function lighter() {
  const g = window.__ew.game, d = window.__drive, scene = g.cinematic, quick = window.QUICK;
  // Still advance the game, driver, tyres, suspension and horn mounts on every tick.
  // Between photographs we can leave the rest of the town out of the picture.
  window.QUICK = n => {
    const draw = scene.draw;
    scene.draw = () => {
      const cam = scene.eye(), p = g.player.root.position;
      if (!cam) return draw.call(scene);
      d.begin(0.05, cam, g.player.root.rotation.y, p);
      d.end(0.05, cam, p, false);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      return true;
    };
    try { quick(n); } finally { scene.draw = draw; }
  };
  const r = g.renderer, render = r.render;
  r.render = function (...args) {
    const result = render.apply(this, args);
    if (window.truckLap) {
      const field = args[1].isPerspectiveCamera ? "largestView" : "largestOtherPass";
      window.truckLap[field] = Math.max(window.truckLap[field] ?? 0, r.info.render.triangles);
    }
    return result;
  };
}
function begin(phone) {
  const d = window.__drive, g = window.__ew.game, a = window.__ads;
  if (!a?.truckNow()) throw Error("No Spanish truck");
  const step = window.STEP;
  let i = 0, rear;
  const stats = window.truckLap = { frames: 0, calls: 0, driver: 0, turn: 0, roll: 0, travel: 0, error: 0, tremble: 0 };
  window.STEP = n => {
    for (let j = 0; j < n; j++, i++) {
      const o = d.fleet?.live.find(l => l.truck);
      if (o?.shown) {
        const { x, z, h } = o.truck.pose, s = Math.sin(h), c = Math.cos(h);
        // Keep the learner beside the active street. Look up or down it at eye height.
        const side = i === 199 || i === 647;
        const ahead = side ? 0 : (i < 110 || i === 278 || i === 763 || i === 884) ? 1 : -1;
        const u = ahead * (phone ? 7.4 : 5.2), w = side ? (i === 199 ? -3.1 : 3.25) : (phone ? 2.8 : 3.1);
        d.from = [x + s*u + c*w, 1.73, z + c*u - s*w, x, 1.08, z, side ? (phone ? 126 : 55) : (phone ? 70 : 46)];
        if (i % 60 === 0 && i > 145) {
          if (Math.abs(s) > 0.9) g.placeOnFoot(x, s > 0 ? 44 : -14.6, s > 0 ? Math.PI : 0);
          else if (Math.abs(c) > 0.9) g.placeOnFoot(c > 0 ? -75.4 : 5.4, z, c > 0 ? Math.PI/2 : -Math.PI/2);
        }
      }
      step(1);
      const m = g.ads.truck.mesh, l = d.fleet?.live.find(l => l.truck);
      if (m.visible) {
        if (!l?.shown) throw Error("missing at " + i);
        const b = l.stance, p = m.position;
        stats.error = Math.max(stats.error, Math.abs(b.heading - m.rotation.y), Math.hypot(p.x - b.at.x, p.z - b.at.z));
        // The mean of the two rear tyres follows the centreline even in a bend. Their local axes are opposite.
        const wheel = n => l.car.wheels[n].children[0].children[0].rotation.x;
        const angles = [wheel(2), wheel(3)];
        if (rear) {
          const arc = n => Math.atan2(Math.sin(angles[n] - rear[n]), Math.cos(angles[n] - rear[n]));
          stats.travel += (arc(0) - arc(1)) * l.W.r / 2;
        }
        rear = angles;
        stats.roll = Math.max(stats.roll, Math.abs(b.body.roll));
        stats.turn = Math.max(stats.turn, Math.abs(l.going.steer));
        stats.frames++;
        if (l.crew.length) stats.driver++;
        if (g.ads.truckCall) {
          stats.calls++;
          stats.tremble = Math.max(stats.tremble, Math.abs(l.truck.rack.casts[1].rotation.x));
        }
      }
      stats.shown = !!l?.shown;
    }
  };
  return [d.stage.tier, !!d.fleet, !!d.crowd];
}
function finish() {
  const l = window.truckLap;
  if (l.frames < 949 || Math.abs(l.travel - 246.74) > 0.3 || l.shown || l.error > 1e-5 || l.driver < 1 || !l.tremble || !l.roll || !l.turn)
    throw Error("Incomplete round " + JSON.stringify(l));
  return l;
}
Object.assign(process.env, {
  START_TIMEOUT: "2400000", READY: "window.__ew.game.cinematic && !window.__ew.game.lookWaits && window.__ads && window.__drive?.fleet && window.__drive.crowd",
  X: "-25", Z: "-14.9", CAR: "none", HZ: "20", UI: "0", DO: "n968", SAY: "1",
  RANGES: shots.map(i => i + "-" + (i + 1)).join(","),
  RUN0: "(" + lighter.toString() + ")(); (" + begin.toString() + ")(" + phone + ")", END: "(" + finish.toString() + ")()",
});
await import("./drive.mjs");

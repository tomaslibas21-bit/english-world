// Run the gate and taxi clocks at full throttle without a steering assist. Interrupt the taxi in each phase.
// VITE_EDITION=es node tools/real/wheels_check.mjs taxi_time (en has gates only)
import { Group } from "three";
import { TAXI_CONVERSATION, TAXI_ROUTES } from "../../src/content/taxi";
import { TAXI_LINES } from "../../src/content/taxi-lines";
import { conversationLine } from "../../src/game/kit/lines";
import type { ModeHost } from "../../src/game/kit/host";
import { CueClock, GatePacer, FIRST_GATE_SECONDS, roadCruise } from "../../src/game/road/pacer";
import { approach, approachDistance, cueDue, listeningSpeed, TAXI_LISTEN_MARGIN } from "../../src/game/taxi/route";
import { createTaxiMode } from "../../src/game/taxi/mode";
import { useTaxi } from "../../src/game/taxi/store";

for (const hz of [20, 60]) {
  const dt = 1/hz;
  let shortest = Infinity;
  for (const pace of [roadCruise(0), roadCruise(150)]) for (const estimate of [0.8, 2, 4.5, 7]) for (const lead of [FIRST_GATE_SECONDS, 0]) {
    const gate = new GatePacer(0, pace, new CueClock(estimate), lead);
    let at = 0, t = 0;
    while (!gate.crossed(at) && t < 30) {
      gate.step(dt, at);
      at += dt * gate.limit;
      t += dt;
    }
    if (t >= 30 || t < lead - 0.001) throw Error("gate");
    shortest = Math.min(shortest, t - estimate);
  }
  console.log("gates", hz, shortest);
  if (shortest < 2.999) throw Error("short gate");
  for (const route of TAXI_ROUTES) {
    let length = 0, least = Infinity, tight = "", early = Infinity;
    for (const [i, step] of route.decisions.entries()) {
      const path = approach(route, i), prev = route.decisions[i-1];
      const { situation, npc } = TAXI_CONVERSATION;
      const line = conversationLine(situation, npc, step.key, TAXI_LINES, false)!;
      const seconds = Math.min(4, 0.5 + 0.06 * line.say.length);
      let left = approachDistance(path, path[0]).remaining, t = 0, start = Infinity;
      length += left;
      // The next instruction opens when the previous turn has been followed for 7 m.
      if (prev?.action === "left" || prev?.action === "right") left -= 7;
      while (left > 5 && t < 60) {
        if (start === Infinity && cueDue(step, left, 5, seconds)) {
          start = t;
          early = Math.min(early, left);
        }
        const wait = start === Infinity ? 0 : Math.max(0, seconds + TAXI_LISTEN_MARGIN - (t-start));
        left -= dt * listeningSpeed(left, 5, wait, dt);
        t += dt;
      }
      if (t >= 60 || start === Infinity) throw Error(step.key);
      if (t-start-seconds < least) { least = t-start-seconds; tight = step.key; }
    }
    console.log(route.id, hz, { length, least, tight, early });
    if (least < TAXI_LISTEN_MARGIN - dt) throw Error(tight);
  }
}
if (TAXI_ROUTES.length) {
  let left = 0, out = 0, seen = 0, parked = 0;
  const mode = createTaxiMode({
    rides: { createModeCar: () => ({}), resetPosition: () => parked++ },
    add() {}, standTaxi: { root: new Group() }, rig: { snap() {} },
    hideNpc: () => seen++, dismount: () => out++, left: () => left++,
    fade: (f: () => void) => { f(); return true; },
  } as unknown as ModeHost)!;
  for (const phase of ["opening", "drive", "wrong", "passed", "closing", "result"]) for (const force of [false, true]) {
    useTaxi.setState({ action:"left", total:6 });
    Object.assign(mode, { run: { phase }, passenger: { root: new Group() } });
    mode.exit(force);
    mode.exit(force);
    if (mode.active || mode.padDriving || useTaxi.getState().total) throw Error(phase);
  }
  console.log({ left, out, parked, seen });
  if (left !== 12 || seen !== 12 || out !== 10 || parked !== 2) throw Error("exit");
}

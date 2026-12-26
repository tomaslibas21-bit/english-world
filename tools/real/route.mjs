// The way of a new learner's first minutes, for the tools that need one: [what, with what, seconds]. The officer, out to the taxis, the talk with Don Rigo, the
// avenue, the square, a café, the sea and a swim, the market. In the development server (`__ew`).
export const ROUTE = [["wait", 0, 6], ["key", "w", 3], ["out", 0, 7], ["key", "w", 5], ["talk", ["vinnie"], 14], ["close", 0, 4], ["at", [60, -9, -1.57], 3], ["key", "w", 6], ["tp", "square", 6], ["key", "w", 6], ["in", "sunny-cup", 12], ["key", "w", 2], ["out", 0, 6], ["tp", "beach", 7], ["key", "w", 6], ["at", [3, -78, 3.14], 3], ["key", "w", 6], ["at", [3, -60, 0], 3], ["tp", "market", 6], ["in", "market", 12], ["out", 0, 5]];
/** Goes it. `say`: what it is doing now. */
export async function go(p, steps, say = async () => {}) {
  const g = (f, x) => p.evaluate(f, x).catch((e) => console.log(String(e).slice(0, 160)));
  for (const [what, a, wait = 5] of steps) { await say(`${what} ${JSON.stringify(a ?? "")}`);
    if (what === "in") await g((x) => { window.__ew.game.enterZone(x, undefined, false, "in"); }, a); else if (what === "out") await g(() => { window.__ew.game.exitInterior(); }); else if (what === "tp") await g((x) => window.__ew.game.teleportTo(x), a);
    else if (what === "at") await g(([x, z, yaw]) => { const q = window.__ew.game; q.player.root.position.set(x, q.player.root.position.y, z); q.heading = q.player.root.rotation.y = yaw; q.rig.yaw = yaw; }, a); else if (what === "talk") await g((x) => window.__ew.game.talkTo(...x), a); else if (what === "close") { await g(() => window.__ew.game.session?.end?.()); await p.keyboard.press("Escape"); }
    if (what === "key") { await p.keyboard.down(a); await p.waitForTimeout(wait * 1000); await p.keyboard.up(a); await p.waitForTimeout(400); } else await p.waitForTimeout(wait * 1000); }
}

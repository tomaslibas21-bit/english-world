// Can one walk from each room's door to everybody in it and out again, by the game's own way-finding? Where not: the walking grid as text.
//   GAME_PORT=5311 node tools/real/reach.mjs [sunny-cup,market]      (the game's development server has to run; without names: every room of the new look)
import fs from "node:fs";
import { open } from "./browser.mjs";
const { page: p, close } = await open(`http://localhost:${process.env.GAME_PORT ?? 5311}/?style=cinematic`, { width: 640, height: 360, ready: null }), wait = (ms) => p.waitForTimeout(ms);
await wait(2500); if (await p.locator("input").count()) { await p.locator("input").first().fill("Tomas"); await p.getByText("Woman", { exact: true }).first().click().catch(() => {}); } await p.locator("button.ts-go").click({ timeout: 20000 }).catch(() => {});
await p.waitForFunction(() => !!window.__ew?.game?.scene?.children?.length, null, { timeout: 190000 }); await wait(2500); await p.evaluate(() => window.__ew.game.endFlight?.()).catch(() => {}); await wait(1500);
await p.evaluate(() => window.__ew.game.exitInterior()).catch(() => {}); for (let i = 0; i < 200; i++) { await wait(500); if (await p.evaluate(() => !!window.__ew?.game.cinematic)) break; } await wait(3000);
let bad = 0;
for (const room of process.argv[2] ? process.argv[2].split(",") : Object.keys(JSON.parse(fs.readFileSync("src/game/real/rooms/plans.json", "utf8")))) {
  if (!await p.evaluate((r) => !!window.__ew.game.cinematic?.room(r), room)) { console.log(room, "- not in the new look yet"); continue; }
  await p.evaluate((r) => window.__ew.game.enterZone(r, undefined, false, "in"), room);
  if (!await p.waitForFunction((r) => window.__ew.game.zone.id === r, room, { timeout: 180000 }).then(() => 1).catch(() => 0)) { console.log(room, "!! doesn't open"); bad++; continue; } await wait(1200);
  const s = await p.evaluate(() => {
    const g = window.__ew.game, n = g.zone.nav, P = g.player.root.position, bad = [], all = [], end = (x, z, toward) => { const w = n.path(P.x, P.z, x, z, toward), e = w?.at(-1); return w ? Math.hypot(e[0] - x, e[1] - z) : Infinity; };
    for (const q of g.npcs) { const t = q.approach ?? q.home, d = end(t.x, t.z, false); all.push(q.id); if (d > 0.75) bad.push(`${q.id}: ${d < 1e3 ? `one stops ${d.toFixed(1)} m before` : "no way"} (${t.x}, ${t.z})`); }
    const x = g.zone.interior?.exit; if (x && end(x.x, x.z, true) > 1.1) bad.push("no way out"); if (!bad.length) return `ok: ${all.join(", ")}`;
    const S = new Map([[n.idx(P.x, P.z), "P"], ...g.npcs.map((q) => { const t = q.approach ?? q.home; return [n.idx(t.x, t.z), "T"]; })]); let s = "!! " + bad.join("; ") + `\n(P: the learner, T: where one talks, #: closed; ${n.cell} m a sign, the first at ${n.center(0).map((v) => v.toFixed(1))})\n`;
    for (let r = 0; r < n.rows; r++) { for (let c = 0; c < n.cols; c++) { const i = r * n.cols + c; s += S.get(i) ?? (n.blocked[i] ? "#" : n.dynamicBlocked?.[i] ? "o" : "."); } s += "\n"; } return s;
  });
  if (s.startsWith("!!")) bad++; console.log(room, s); await p.evaluate(() => window.__ew.game.exitInterior()); await wait(700);
}
await close(); process.exit(bad ? 1 : 0);

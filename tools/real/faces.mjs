// The townspeople's faces side by side: each in turn stands at the same place of a room, in the same light, and looks into the camera.
//   REAL_PORT=5202 node tools/real/faces.mjs OUT.jpg [--phone] [--who=ana,luis] [--room=sunny-cup] [--at=X,Z,ROT] [--from=METRES,DEGREES,FOV] [--low=METRES] [--size=W,H] [--row=7]
// `from`: how far the camera is, how far beside, how wide it looks; `low`: how far under the eyes the picture's middle is; `size`: of each picture.
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, ...rest] = process.argv.slice(2), opt = (k, d) => rest.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, num = (k, d) => opt(k, d).split(",").map(Number), phone = rest.includes("--phone"), room = opt("room", "sunny-cup");
const all = "ana sophie lucy ines pili surf itzel vera dot maggie mrs_lee rosa tona luis mark teo rene kiko gael st_polo beto chema vinnie frank nacho", who = opt("who", all.replaceAll(" ", ",")).split(","), [x, z, rot] = num("at", "0.2,2.7,0.15"), [far, turn, fov] = num("from", "1,16,24"), low = +opt("low", "0.03"), [w, h] = num("size", "360,460"), row = Math.min(who.length, +opt("row", "7"));
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=${room}${phone ? "&tier=phone" : ""}`, { width: 1280, height: 720 });
const r = await page.evaluate(async ({ who, x, z, rot, far, turn, fov, low, w, h, row }) => {
  const S = window.S, a = rot + (turn * Math.PI) / 180, cam = [x + Math.sin(a) * (far + 0.1), 1.5, z + Math.cos(a) * (far + 0.1)], list = who.map((q, i) => ({ who: q, x: x + i * 1e-4, z, rot, move: "wait", t: 3 + i, calm: 0.9, busy: { do: "rest", with: [cam[0], cam[2], 1.5] } })); await S.guests(list); const P = S.folk.people, c = document.createElement("canvas"); c.width = w * row; c.height = h * Math.ceil(who.length / row); const g = c.getContext("2d"), tris = [];
  for (const [i, q] of who.entries()) {
    const o = P.find((p) => p.s === list[i]); for (const p of P) p.x = p === o ? x : 90; const eye = o.f.eye * (o.size ?? 1); cam[1] = eye + 0.03; o.s.busy.with[2] = eye; const one = { cam: [...cam], look: [x + Math.sin(rot) * 0.04, eye - low, z + Math.cos(rot) * 0.04], fov, w, h, t: 2.5 }; S.shot(one); await new Promise((ok) => setTimeout(ok, 1500)); if (o.life) o.life.wink = { t: 99, u: 0 }; /* (nobody blinks) */ const s = S.shot(one); tris.push(`${q} ${s.tris}`);
    const im = new Image(); await new Promise((ok) => { im.onload = ok; im.src = s.url; }); const X = (i % row) * w, Y = Math.floor(i / row) * h; g.drawImage(im, X, Y); g.font = "bold 20px sans-serif"; g.fillStyle = "#c22"; g.fillText(q, X + 8, Y + 22);
  }
  return { url: c.toDataURL("image/jpeg", 0.92), tris };
}, { who, x, z, rot, far, turn, fov, low, w, h, row });
save(out, r.url); console.log(r.tris.join(", ")); await close();

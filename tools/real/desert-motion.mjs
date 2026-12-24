// The desert road picture after picture (for flicker, things that pop up, films):
//   REAL_PORT=5221 node tools/real/desert-motion.mjs OUT_DIR s=600 day=0.2 n=90      then make a film of OUT_DIR/f*.webp, or look at the pairs
import fs from "node:fs";
import { open } from "./browser.mjs";
const [dir, ...rest] = process.argv.slice(2), o = Object.fromEntries(rest.map((a) => a.split("=")).map(([k, v]) => [k, +v])), E = process.env, [w, h] = (E.SIZE ?? "640x360").split("x").map(Number); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${E.REAL_PORT ?? 5221}/real-desert.html?style=cinematic${E.TIER ? "&tier=" + E.TIER : ""}`, { width: w, height: h, dpr: 1, mobile: E.TIER === "phone", ready: "window.READY", wait: 90000 });
await page.evaluate(({ o, w, h }) => { const D = window.D; D.at({ s: o.s ?? 600, day: o.day ?? 0.2, ...(o.gate ? { gate: o.gate } : {}) }); D.shot({ w, h }); }, { o, w, h });
for (let i = 0; i < (o.n ?? 90); i++) { const u = await page.evaluate(({ w, h }) => { const D = window.D; D.run(1 / 30); D.shot({ w, h }); return document.getElementById("c").toDataURL("image/webp", 0.95); }, { w, h }); fs.writeFileSync(`${dir}/f${String(i).padStart(4, "0")}.webp`, Buffer.from(u.split(",")[1], "base64")); }
await close(); process.exit(0);

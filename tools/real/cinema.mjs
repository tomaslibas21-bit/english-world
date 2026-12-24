// Pictures of the museum's little cinema: REAL_PORT=5211 node tools/real/cinema.mjs OUT_DIR SECOND... [--phone]   (the film has 81 seconds; 0.3: curtain closed, 0.8: it opens, 80.6: the end)
import fs from "node:fs";
import { open } from "./browser.mjs";
const [out, ...rest] = process.argv.slice(2), phone = rest.includes("--phone"), w = phone ? 428 : 1280, h = phone ? 926 : 720; fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-cinema.html${phone ? "?tier=phone" : ""}`, { width: w, height: h });
for (const t of rest.filter((a) => !a.startsWith("--"))) { const o = await page.evaluate(([t, w, h]) => window.S.shot(t, w, h), [+t, w, h]); fs.writeFileSync(`${out}/${phone ? "p" : "c"}${t}.jpg`, Buffer.from(o.url.split(",")[1], "base64")); console.log(t, o.triangles, "triangles", o.calls, "calls"); }
await close();

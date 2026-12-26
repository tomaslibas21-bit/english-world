// Paired views of a finder's targets on the phone tier, then their absolute RGB difference.
// CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/flicker-views.mjs OUT es hits.jsonl [how many]
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, ed, file, count = 20] = process.argv.slice(2);
const hits = fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse)
  .filter(h => h.edition === ed).slice(0, +count);
fs.mkdirSync(out, { recursive: true });
for (const place of new Set(hits.map(h => h.place))) {
  const town = place === "town", url = town ? "sample.html?who=none&folk=0&thrift=1" : "room.html?room=" + place;
  const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-${url}&tier=phone`, { wait: 400000 });
  try {
    for (const [i,h] of hits.entries()) if (h.place === place) {
      const result = await page.evaluate(async ({ eye, at, score, town, angle }) => {
        const w = 360, h = 216, fov = angle ?? Math.max(12, Math.min(60, Math.sqrt(score)*175));
        const c = document.createElement("canvas"); c.width = 3*w; c.height = h;
        const g = c.getContext("2d", { willReadFrequently:true }), src = document.getElementById("c");
        if (town) await S.windows(eye);
        let peak = 0;
        for (let j = 0; j < 2; j++) {
          const cam = eye.slice();
          if (j) cam[Math.abs(eye[0]-at[0]) > Math.abs(eye[2]-at[2]) ? 2 : 0] += .01;
          const r = town ? S.shot(cam,at,fov,w,h,{settle:0}) : S.shot({cam,look:at,fov,w,h,t:0});
          peak = Math.max(peak,r.tris);
          g.drawImage(src,j*w,0,w,h);
        }
        const a = g.getImageData(0,0,w,h), b = g.getImageData(w,0,w,h);
        let changed = 0;
        for (let i=0; i<a.data.length; i+=4) {
          let d = 0;
          for (let k=i; k<i+3; k++) { a.data[k] = Math.abs(a.data[k]-b.data[k]); d += a.data[k]; }
          if (d>3*25 && Math.abs(i/4%w-w/2)<w/4 && Math.abs(Math.floor(i/4/w)-h/2)<h/4) changed++;
        }
        g.putImageData(a,2*w,0);
        return { url:c.toDataURL(), changed, peak };
      },{...h,town});
      const name = `${ed}-${h.rank ?? i+1}-${place}`;
      save(`${out}/${name}.png`,result.url);
      console.log(name, result.changed, "central pixels changed by >10%", result.peak, "triangles");
    }
  } finally { await close(); }
}

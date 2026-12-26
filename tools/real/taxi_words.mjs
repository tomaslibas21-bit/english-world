// Measure the Spanish taxi cues, replies and exit at phone and PC sizes without rendering the town.
// GAME=http://localhost:5311/ node tools/real/taxi_words.mjs OUT
import { open } from "./browser.mjs";
const { page, close } = await open("about:blank", { ready: null });
try {
  await page.route("**/src/main.tsx*", route => route.fulfill({ contentType:"application/javascript",body:'import "/tools/real/taxi_words.tsx";' }));
  await page.goto(process.env.GAME, { waitUntil:"commit" });
  await page.waitForFunction(() => window.words, null, {timeout:300000});
  for (const [width, height] of [[844,390],[390,844],[1280,720]]) {
    await page.setViewportSize({ width, height });
    const data = await page.evaluate(async () => {
      window.show("tx_hello");
      await document.fonts.ready;
      const scroll = [], problems = [], cues = [];
      for (const [k,text] of window.words) {
        window.show(k);
        const box = s => document.querySelector(s)?.getBoundingClientRect();
        const exit = box(".game-exit"), cue = box(".taxi-instruction"), choice = box(".taxi-choices"), action = box(".taxi-action");
        const inside = r => r && r.left >= -1 && r.top >= -1 && r.right <= innerWidth+1 && r.bottom <= innerHeight+1;
        const overlaps = (a,b) => a && b && a.right>b.left && b.right>a.left && a.bottom>b.top && b.bottom>a.top;
        if (!inside(exit) || !inside(cue ?? choice) || action && !inside(action) || overlaps(exit, cue) || overlaps(cue,action)) problems.push(k);
        const caption = document.querySelector(".npc-caption-scroll");
        if (caption && caption.scrollHeight > caption.clientHeight + 1) scroll.push(k);
        if (action) cues.push([k,text.length]);
      }
      window.show(cues.sort((a,b) => b[1]-a[1])[0][0]);
      return { total: window.words.length, scroll, problems, longest:cues[0] };
    });
    console.log(width, data);
    if (data.problems.length) process.exitCode = 1;
    if (process.argv[2]) await page.screenshot({path:process.argv[2]+"/"+width+".png", animations:"disabled", timeout:90000});
  }
} finally { await close(); }

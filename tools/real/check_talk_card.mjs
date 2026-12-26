// Can a learner scroll through the answers and reach the microphone, typing field and Send at double size?
// VITE_EDITION=en VITE_WORLD_STYLES=1 npx vite --port 5312   then   GAME_PORT=5312 node tools/real/check_talk_card.mjs
import assert from "node:assert/strict";
import { open } from "./browser.mjs";

const { page, close } = await open("about:blank", { ready: null, mobile: true });
try {
  // Use the game's component and styles without waiting for a flight or a microphone.
  await page.route("**/src/ui/App.tsx*", route => route.fulfill({ contentType: "text/javascript", body: 'export { Conversation as App } from "/src/ui/Conversation.tsx";' }));
  await page.goto(`http://localhost:${process.env.GAME_PORT ?? 5312}/`);
  await page.evaluate(async () => {
    const { useStore } = await import("/src/state/store.ts"), { Session } = await import("/src/game/session.ts");
    const { loadSituation } = await import("/src/content/situations/catalog.ts");
    await import("/src/game/real/ui/look.ts");
    (await import("/src/game/real/ui/letters.ts")).letters("/real/");
    document.documentElement.dataset.look = "film";
    const id = "s72-cafe";
    await loadSituation(id);
    const session = new Session(id, { npcTalk() {}, onEvent() {}, onEnd() {} });
    await session.begin(true);
    window.turn = (textSize, typing) => {
      document.documentElement.style.setProperty("--scale", textSize);
      useStore.getState().setSettings({ play: "town", textSize, lt: true, ipa: true, sayLt: true, sayIpa: true });
      useStore.getState().setConv({ typing });
    };
  });
  await page.locator(".convo .yt-bottom").waitFor({ timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[360,740],[390,844],[430,932],[844,390],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080],[2560,1080]]) {
    await page.setViewportSize({ width, height });
    for (const scale of [1,2]) for (const typing of [false,true]) {
      const result = await page.evaluate(async ([scale, typing]) => {
        window.turn(scale, typing);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const get = selector => document.querySelector(".convo " + selector);
        const bad = [];
        for (const selector of typing ? [".typebox input", ".typebox button"] : [".mic", ".type-toggle"]) {
          const button = get(selector);
          button.scrollIntoView({ block: "nearest", behavior: "instant" });
          const r = button.getBoundingClientRect();
          if (!button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) bad.push(selector);
        }
        for (const label of document.querySelectorAll(".convo-head .toggle, .inputbar .mic > span")) {
          const box = label.closest("button").getBoundingClientRect(), r = label.getBoundingClientRect();
          if (r.y < box.y - 1 || r.bottom > box.bottom + 1 || label.scrollWidth > label.clientWidth + 1) bad.push(label.textContent);
        }
        const height = get(".yt-scroll").clientHeight;
        if (typing && innerWidth <= 900) {
          // Simulate the visual viewport left by a keyboard without resizing the layout viewport.
          const visible = Math.round(innerHeight * (innerHeight < 521 ? .56 : .6));
          Object.defineProperty(visualViewport, "height", { configurable: true, value: visible });
          visualViewport.dispatchEvent(new Event("resize"));
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          for (const selector of [".typebox input", ".typebox button"]) {
            const field = get(selector), r = field.getBoundingClientRect();
            if (r.bottom > visible || r.top < 0 || !field.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))) bad.push("keyboard " + selector);
          }
          delete visualViewport.height;
          visualViewport.dispatchEvent(new Event("resize"));
        }
        return { bad, height };
      }, [scale, typing]);
      const name = `${width}×${height} ×${scale} ${typing ? "typing" : "speaking"}`;
      assert.deepEqual(result.bad, [], name);
      assert(result.height >= 44, name + " leaves only " + result.height + " px for answers");
    }
    console.log(width, height, "OK");
  }
} finally { await close(); }

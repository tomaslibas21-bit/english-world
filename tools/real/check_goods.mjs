// Check the Gas & Go cashier and that labels survive leaving a shop and coming back after the game releases the canvas.
// With the Maple Harbor sample running: REAL_PORT=5212 CHROME=/usr/bin/chromium node tools/real/check_goods.mjs
import { open } from "./browser.mjs";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5202}/real-room.html?room=gas-station&tier=phone`);
try {
  console.log(await page.evaluate(async () => {
    const till = S.room.plan.npcs.find((n) => n.x === -3 && n.z === -3.8);
    if (till?.npc !== "dot") throw Error("No matching cashier for s71b-gas at the Gas & Go till");
    const { goodsSheet, labels, LABELS } = await import("/src/game/real/rooms/goods.ts");
    const { THRIFT, sheetOnce } = await import("/src/game/real/thrift.ts");
    THRIFT.on = true;
    const result = [];
    for (const size of [1024, 2048]) {
      const first = goodsSheet(size), before = first.getContext("2d").getImageData(0, 0, size, size).data;
      const map = sheetOnce(new S.THREE.CanvasTexture(first));
      S.renderer.initTexture(map);
      map.dispose();
      if (first.width !== 1) throw Error("The first sheet was never released");
      const next = goodsSheet(size);
      if (next.width !== size || next.height !== size) throw Error("The next room got the empty sheet");
      const after = next.getContext("2d").getImageData(0, 0, size, size).data;
      for (let i = 0; i < after.length; i++) if (after[i] !== before[i]) throw Error(`The ${size} sheet changed at byte ${i}`);
      for (const i of labels("box")) {
        const x = (i % 8 + 0.5) * size / 8, y = (Math.floor(i / 8) + 0.5) * size / 8;
        if (!after[4 * (y * size + x) + 3]) throw Error(`Empty box front for ${LABELS[i].name}`);
      }
      result.push(`${size}: ${LABELS.length} labels match after upload, including ${LABELS[labels("box")[0]].name}`);
    }
    return result;
  }));
} finally { await close(); }

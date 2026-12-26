// Take every pastry, also those not in the six orders, and mix every milk on the current edition's menu.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check-tray.mjs [pc] [man] (sample server, REAL_EDITION=en or es)
import { open } from "./browser.mjs";
const tier = process.argv.includes("pc") ? "pc" : "phone", who = process.argv.includes("man") ? "man" : "woman";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-games.html?game=barista&tier=${tier}&who=${who}`);
try {
  console.log(await page.evaluate(async tier => {
    if (!S.scene()) throw Error("counter unavailable: " + [...S.rooms.unavailable]);
    const { menu, orders } = S.D;
    const { drinkTop } = await import("/src/game/real/games/barista-things.ts");
    for (const drink of menu.drink) for (const milk of menu.milk) drinkTop(drink, milk, false);
    const index = orders.findIndex(o => o.pieces.some(p => p.row === "extras" && menu.food.includes(p.id) && p.id !== "croissant"));
    S.act("at", String(index)); await S.run(1); S.act("order"); await S.run(9, 1 / 15);
    const tray = () => S.scene().who().order;
    const served = [...tray().food.keys()];
    let triangles = 0;
    for (const id of menu.food) tray().T.food[id].traverse(o => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
    if (triangles > (tier === "phone" ? 560 : 3776)) throw Error("more pastry triangles: " + triangles);
    if (!tray().bag.visible || !orders[index].pieces.every(p => p.row !== "extras" || served.includes(p.id))) throw Error("missing pastry in bag: " + JSON.stringify({ served, bag: tray().bag.visible, menu }));
    for (const id of menu.food) {
      S.rooms.unplay(); S.act("at", "0"); await S.run(0.5); S.act("pick", "extras", id); await S.run(4, 1 / 15);
      if (!tray().food.get(id)?.visible) throw Error("missing pastry on tray: " + id);
    }
    for (const [row, value, count] of [["extras", "iced", 3], ["dine", "togo", 1]]) {
      S.rooms.unplay(); S.act("at", "0"); await S.run(0.5);
      const root = tray().root.parent, before = new Set(root.children);
      if (row === "dine") { S.act("pick", "drink", menu.drink[0]); S.act("pick", "milk", "none"); }
      S.act("pick", row, value);
      const loose = () => root.children.filter(c => !before.has(c));
      for (let i = 0; i < 15 * 10 && !loose().length; i++) await S.run(1 / 15, 1 / 15);
      if (loose().length !== count) throw Error(value + " never lifted");
      S.rooms.unplay();
      if (loose().length) throw Error(value + " still in the air");
    }
    if (!S.hero.things || document.documentElement.hasAttribute("data-hand")) throw Error("counter still active");
    return { served, triangles, tray: menu.food, drinks: menu.drink.length, milks: menu.milk.length };
  }, tier));
} finally { await close(); }

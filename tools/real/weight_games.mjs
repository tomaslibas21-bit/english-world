// Exercise the games via their real mode entry and exit, reporting failures separately from resource figures.
// GAME_PORT=5321 node tools/real/weight.mjs --games=1 --laps=1 --rooms=sunny-cup,pool-hall,library,gym
const selection = process.argv.find(s => s.startsWith("--games="))?.slice(8) ?? "1";
const selected = id => selection === "1" || selection.split(",").includes(id);
async function play({ run, log, wait, measure }, id, option, place) {
  try {
    if (place) {
      await run(id => {
        if (id === "cenote-tour") return g.enterZone("town", g.cenoteTour?.home, true);
        if (id !== "glyph") g.visitArcadeGame(id, true);
      }, id);
      await wait(1000);
    }
    const ok = await run(([id, option]) => {
      __ew.store.getState().setHud({ panel: null });
      if (id === "photowalk") g.modes.event(id, undefined);
      if (id === "barista") __ew.store.getState().updateProgress(s => { s.sits[g.barista.conversation.situation] = { visits: 1, completions: 1 }; });
      if (id === "arcade" || id === "road") g.player.root.position.set(3.01, 0, 3.61);
      if (id === "road") {
        if (!g.modes.start("arcade")) return false;
        g.arcade.action("play");
        return g.modes.active?.id === id;
      }
      if (id === "karaoke" && !g.karaoke?.available()) return "music unavailable";
      if (id === "cenote-tour") { g.startReviewGame({kind: "cenote", id, option, situation: "x14-cenote"}); return "boarding"; }
      if (id === "glyph") { g.reviewGrotto(); return "opening"; }
      if (id === "sea") { g.reviewSea(id); return "boarding"; }
      return g.modes.start(id, option);
    }, [id, option]);
    await wait(["sea", "surf", "glyph", "cenote-tour"].includes(id) ? 8000 : 2400);
    if (ok && ["sea", "glyph", "library-reading", "cenote-tour"].includes(id)) {
      for (let i = 0; i < 40; i++) {
        if (await run(id => g.modes.active?.id === id || (id === "glyph" && !!__ew.store.getState().hud.glyph), id)) break;
        await wait(500);
      }
    }
    log("game", id, ok, await run(() => [g.modes.active?.id ?? __ew.store.getState().hud.glyph?.id, g.zone.id, !!g.cinematic?.eye()]));
    await measure(id);
  } catch (e) { log(id, String(e)); }
  finally {
    await run(() => { g.closeConversation(); g.arcade?.forgetReturn(); g.modes.exit(true); g.cancelRide?.(); if (g.cave) g.exitCaveExpedition(); });
    await wait(900);
  }
}
export async function outside(test) {
  for (const [id, option] of [["taxi"], ["photowalk", "visit"], ["loteria"], ["pool"], ["surf", "beginner"], ["cenote-tour", "board"], ["sea"], ["glyph"]]) {
    if (!selected(id)) continue;
    await play(test, id, option, true);
    await test.town();
  }
}
export async function inside(test, room) {
  const games = { "sunny-cup": [["barista", "conversation"], ["karaoke"]], "pool-hall": [["arcade"], ["billiards", "solids"], ["road", "cabinet"]], gym: [["gym"]], library: [["library-reading", "0"]] };
  for (const [id, option] of games[room] ?? []) if (selected(id)) await play(test, id, option, false);
}

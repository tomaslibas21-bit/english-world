import assert from "node:assert/strict";

export function sampleLanding(page) {
  return page.evaluate(() => {
    const { player, surf, rig } = window.__ew.game;
    const { logic, scene } = surf;
    const board = scene.boards.get(logic.board);
    const { left, right } = player.surf.step;
    const inView = (point) => {
      const { x, y, z } = point.project(rig.cam);
      return Math.abs(x) < 0.98 && Math.abs(y) < 0.98 && Math.abs(z) < 1;
    };
    const soles = ["shinL", "shinR"].map((side) => {
      const shin = player.joint(side);
      return shin.localToWorld(left.clone().set(0, shin.position.y - 0.05, 0.05));
    });
    board.geometry.computeBoundingBox();
    const { min, max } = board.geometry.boundingBox;
    const boardEnds = [min.z, max.z].map((z) => board.localToWorld(left.clone().set(0, max.y, z)));
    const waves = scene.waves.filter(({ mesh }) => mesh.visible);
    const footError = [soles[0].distanceTo(left), soles[1].distanceTo(right)];
    return {
      feetInView: soles.every(inView),
      footError,
      rearOnDeck: Math.abs(board.worldToLocal(left.clone()).y - max.y) < 0.025,
      boardInView: board.visible && boardEnds.every(inView),
      headInView: inView(player.headJoint.getWorldPosition(left.clone())),
      shoulder: rig.cam.position.x - player.root.position.x,
      crest: Math.max(...waves.map(({ u }) => u.uH.value)),
      wash: Math.max(...waves.map(({ u }) => u.uWash.value)),
      roll: board.rotation.z,
      card: !!document.querySelector(".surf-card"),
    };
  });
}

export async function tapAdvancedReplay(page, button, phone, label, storage) {
  const previous = await page.evaluateHandle(() => window.__ew.game.surf.logic);
  const read = () => page.evaluate(({ previous, storage }) => {
    const { game, store, surf } = window.__ew;
    const { hud, progress } = store.getState();
    const round = game.surf.logic;
    const fade = document.querySelector(".fade");
    const opacity = fade ? Number(getComputedStyle(fade).opacity) : 0;
    const fresh = round !== previous;
    const ready = fresh && round?.level === "advanced" && round.phase === "intro" && !surf.getState().over
      && hud.ride === "surf" && !game.transitioning && hud.fade === 0 && opacity < 0.01;
    if (!fresh || ready || game.transitioning) window.__step(1);
    return { ready, level: round?.level, phase: round?.phase, fade: hud.fade, opacity,
      transitioning: game.transitioning, events: window.__surfReplayEvents, progress: progress.surf,
      saved: JSON.parse(localStorage.getItem(storage + "-progress-v1") || "{}").surf };
  }, { previous, storage });
  let target, state;
  try {
    await button.scrollIntoViewIfNeeded({ timeout: 5000 });
    target = await button.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const top = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      const events = window.__surfReplayEvents = [];
      for (const type of ["pointerdown", "pointerup", "click"]) {
        element.addEventListener(type, (event) => events.push({ type, trusted: event.isTrusted, pointer: event.pointerType }), { once: true });
      }
      return { bounds: bounds.toJSON(), hit: top?.className?.baseVal ?? top?.className, ownsHit: element.contains(top) };
    });
    if (phone) await button.tap({ timeout: 5000 });
    else await button.click({ timeout: 5000 });
    const deadline = Date.now() + 12000;
    do {
      state = await read();
      if (state.ready) break;
      await new Promise((resolve) => setTimeout(resolve, 30));
    } while (Date.now() < deadline);
    assert(target.bounds.width >= 44 && target.bounds.height >= 44 && state?.ready
      && state.events.filter((event) => event.type === "click" && event.trusted).length === 1,
    "replay must deliver one trusted click and open advanced surf");
    return state;
  } catch (cause) {
    state = await read().catch(() => state);
    throw new Error(`${label}: advanced replay stalled ${JSON.stringify({ target, state })}`, { cause });
  } finally {
    await previous.dispose();
  }
}

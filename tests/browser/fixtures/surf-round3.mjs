import assert from "node:assert/strict";

export const sampleSurfLanding = (page) => page.evaluate(() => {
  const { game } = window.__ew, { surf, player, rig } = game;
  const { scene, logic } = surf;
  const board = scene.boards.get(logic.board);
  const { left, right, blend } = player.surf.step;
  const feet = ["shinL", "shinR"].map((side) => {
    const shin = player.joint(side);
    const p = left.clone().set(0, shin.position.y - 0.05, 0.05);
    return shin.localToWorld(p);
  });
  const inView = (point) => {
    const p = point.clone().project(rig.cam);
    return Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.98 && Math.abs(p.z) < 1;
  };
  board.geometry.computeBoundingBox();
  const { min, max } = board.geometry.boundingBox;
  const deckPoint = (z) => board.localToWorld(left.clone().set(0, max.y, z));
  const water = scene.waves.filter(({ mesh }) => mesh.visible);
  return {
    feetInView: feet.every(inView),
    footError: [feet[0].distanceTo(left), feet[1].distanceTo(right)],
    rearOnDeck: board.worldToLocal(left.clone()).y >= max.y - 0.025
      && board.worldToLocal(left.clone()).y <= max.y + 0.025,
    boardInView: board.visible && inView(deckPoint(min.z)) && inView(deckPoint(max.z)),
    headInView: inView(player.headJoint.getWorldPosition(left.clone())),
    shoulder: rig.cam.position.x - player.root.position.x,
    crest: Math.max(...water.map(({ u }) => u.uH.value)),
    wash: Math.max(...water.map(({ u }) => u.uWash.value)),
    roll: board.rotation.z,
    blend,
    card: !!document.querySelector(".surf-card"),
  };
});

export const sampleSurfWake = (page) => page.evaluate(() => {
  const { scene, logic, spot } = window.__ew.game.surf;
  const uniform = scene.waves.find(({ mesh, u }) => mesh.visible && u.uWake.value.w > 0)?.u.uWake.value;
  const cross = logic.crossing;
  return cross && uniform ? {
    x: cross.x, d: cross.d, alpha: uniform.w,
    anchored: Math.abs(spot.x + uniform.x - (spot.x - cross.x)) < 1e-6
      && Math.abs(uniform.y - (spot.z - cross.d + 0.25)) < 1e-6,
  } : null;
});

/** A single trusted pointer interaction, with enough hit-test information to diagnose a stalled fade. */
export async function replaySurfResult(page, button, phone, label, level, storage) {
  const previous = await page.evaluateHandle(() => window.__ew.game.surf.logic);
  let target, state;
  try {
    await button.scrollIntoViewIfNeeded({ timeout: 5000 });
    target = await button.evaluate((el) => {
      const bounds = el.getBoundingClientRect();
      const hit = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      const events = window.__surfReplayEvents = [];
      for (const type of ["pointerdown", "pointerup", "click"]) {
        el.addEventListener(type, (event) => events.push({ type, trusted: event.isTrusted, pointer: event.pointerType }), { once: true });
      }
      return { bounds: bounds.toJSON(), hit: hit?.className?.baseVal ?? hit?.className ?? null, ownsHit: el.contains(hit) };
    });
    if (phone) await button.tap({ timeout: 5000 });
    else await button.click({ timeout: 5000 });
    const until = Date.now() + 12000;
    do {
      state = await page.evaluate(({ old, key }) => {
        const { game, store, surf } = window.__ew;
        const round = game.surf.logic, { hud, progress } = store.getState();
        const fade = document.querySelector(".fade");
        const opacity = fade ? Number(getComputedStyle(fade).opacity) : 0;
        const saved = JSON.parse(localStorage.getItem(key) || "{}").surf;
        const events = window.__surfReplayEvents;
        const ready = round !== old && round?.phase === "intro" && surf.getState().over === false
          && hud.ride === "surf" && hud.fade === 0 && opacity < 0.01 && !game.transitioning;
        // Keep the new opening line in place until the covering fade has cleared.
        if (ready || round === old || game.transitioning) window.__step(1);
        return { ready, level: round?.level, phase: round?.phase, fade: hud.fade, opacity,
          transitioning: game.transitioning, events, saved, progress: progress.surf };
      }, { old: previous, key: `${storage}-progress-v1` });
      if (state.ready && state.level === level) break;
      await new Promise((resolve) => setTimeout(resolve, 30));
    } while (Date.now() < until);
    assert(state?.ready && state.level === level && target.bounds.width >= 44 && target.bounds.height >= 44
      && state.events.filter((event) => event.type === "click" && event.trusted).length === 1,
    "replay must deliver one trusted click and open the chosen lesson");
    return state;
  } catch (error) {
    const stalled = await page.evaluate(() => {
      const { game, store } = window.__ew;
      const fade = document.querySelector(".fade");
      return { delivered: window.__surfReplayEvents, fade: store.getState().hud.fade,
        opacity: fade && getComputedStyle(fade).opacity, transitioning: game.transitioning,
        phase: game.surf.logic?.phase, level: game.surf.logic?.level };
    }).catch(() => null);
    throw new Error(`${label} ${level} replay stalled ${JSON.stringify({ target, state, stalled })}`, { cause: error });
  } finally {
    await previous.dispose();
  }
}

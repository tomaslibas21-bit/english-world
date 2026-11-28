// Puerto Colibrí's ruins are walked into (the owner, 18 Nov 2026: "mayan ruins just walkable with a few people you
// may chit chat with, no elder"), in the real game: from the beach's west end the way to Don Efraín leads through the
// gateway; arriving starts his chat (x06-custodio) and it is talked through; the castillo's stairs are walked up to the
// landing before the temple's doorways; Citlali at her easel (x07-pintora) and Doña Rosario in the shade (x08-rosario)
// have their chats; nobody gets out of the precinct but through the gateway (a dev server only: dev/climbAudit.ts).
// A computer and a phone. Playwright's own Chromium, time stepped by hand, against a dev server or a built game of
// the Spanish edition:
// WORLD_TEST_URL=http://127.0.0.1:8186 WORLD_PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node tests/browser/ruins.mjs [--shots=<dir>]
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
if (process.env.B22_TAG?.startsWith("pc-ruins")) process.env.B22_EVERY ??= "60";
const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8186";
const storage = process.env.WORLD_STORAGE || "puerto-colibri";
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const progress = {
  version: 1,
  profile: { name: "Test", surname: "Tester", gender: "f", lookId: "f1", look: { skin: "#f2d3bd", hair: { style: "long", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
  settings: { v: 6, play: "town", quality: "low", scenes: false, volume: 0.65, sounds: 0.8, cameraFollow: true, phoneCalls: false, textMessages: false },
  sits: {}, phrases: {}, seenIntro: { "x06-custodio": true, "x07-pintora": true, "x08-rosario": true }, started: 1, place: { zone: "town", x: -106, z: -66.4, rot: -Math.PI / 2 },
  coach: { seen: { walk: true, run: true, jump: true, talk: true, car: true, boat: true, water: true, radio: true, surf: true, list: true }, run: true, view: true, done: true },
};
const INIT = `(() => {
  try { sessionStorage.setItem("ew-play-now", "1"); } catch {}
  let seed = 20261118;
  Math.random = function () { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const nativeFrame = window.requestAnimationFrame.bind(window);
  let now = 1000, realTime = false, lastFrame;
  const frame = (dt) => {
    now += dt;
    const cbs = q.splice(0);
    for (const cb of cbs) cb(now);
  };
  const advance = (stamp) => {
    if (!realTime) return;
    if (lastFrame !== undefined) {
      frame(stamp - lastFrame);
      window.__watchRuinsFrame?.();
    }
    lastFrame = stamp;
    nativeFrame(advance);
  };
  performance.now = () => now;
  const q = [];
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  window.__step = (n, dt = 1000 / 60) => { if (!realTime) for (let i = 0; i < n; i++) frame(dt); return now; };
  window.__realRuins = (enabled) => {
    realTime = enabled;
    lastFrame = undefined;
    if (enabled) nativeFrame(advance);
  };
})();`;
/** A quarter of a second of silence (8 kHz, 16 bit, one channel) as a WAV file. */
const SILENCE = (() => { const n = 2000, b = Buffer.alloc(44 + n * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40); return b; })();
/** The ruins' plan (src/game/world/mexican.ts RUINS), from the temple at (−124, −74). */
const T = { x: -124, z: -74 }, GATE = { x: T.x + 10.5, z: T.z + 7.5 }, FOOT = T.z + 5.26, LANDING = { z: T.z - 1.2, y: 5.3 };
const CHATS = [
  { npc: "custodio", sit: "x06-custodio", says: ["Sí, es mi primera vez.", "¿Puedo subir?", "Muchas gracias."], line: "up", prop: "stairs", phrase: /^¿Puedo subir\?$/, heard: /Suba despacio/ },
  { npc: "pintora", sit: "x07-pintora", line: "greet", prop: "canvas", phrase: /Me gusta mucho/, says: ["Me gusta mucho.", "Sí, un poco.", "Muchas gracias."], heard: /lápices/ },
  { npc: "rosario", sit: "x08-rosario", line: "is_iguana", prop: "stone", phrase: /¿Muerde\?|¿Quién es Pepe\?/, says: ["Sí, mucho calor.", "No. ¿Quién es Pepe?", "¿Muerde?", "Muchas gracias."], heard: /iguana/ },
];

const devices = [["computer", { width: 1280, height: 800 }, false], ["phone", { width: 375, height: 667 }, true]];
const selected = process.env.WORLD_RUINS_DEVICE;
assert(!selected || devices.some(([label]) => label === selected), "WORLD_RUINS_DEVICE must be computer or phone");
const failures = [];
for (const [label, viewport, mobile] of devices.filter(([label]) => !selected || selected === label)) {
  let browser;
  try {
    browser = await chromium.launch({ channel: process.env.WORLD_BROWSER_CHANNEL || "chromium", headless: true, ignoreDefaultArgs: ["--mute-audio"], args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
    const findings = [];
    const check = (name, value, detail) => {
      assert(value, `${label}: ${name}: ${JSON.stringify(detail)}`);
      console.log("ok", `${label}: ${name}`, detail === undefined ? "" : JSON.stringify(detail).slice(0, 300));
    };
    // Keep recording after a visual regression so the rest of this route can still be reviewed.
    const inspect = (...args) => {
      try { check(...args); }
      catch (error) { findings.push(error); console.error(error.message); }
    };
    const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // (every clip is a quarter of a second of silence: the same run with or without the recordings at hand, and no
    // waiting for a voice; a clip in the list that could not be fetched would hold the conversation for a retry)
    await page.route(/\.mp3(\?.*)?$/, (r) => new URL(r.request().url()).pathname.includes("/sfx/")
      ? r.continue() : r.fulfill({ status: 200, contentType: "audio/wav", body: SILENCE }));
    await page.addInitScript(([k, v]) => { if (sessionStorage.getItem("seeded") !== "1") { sessionStorage.setItem("seeded", "1"); localStorage.clear(); localStorage.setItem(k, v); } }, [`${storage}-progress-v1`, JSON.stringify(progress)]);
    await page.addInitScript(INIT);
    await page.addInitScript(() => {
      window.SpeechRecognition = undefined;
      window.webkitSpeechRecognition = undefined;
    });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    const t0 = Date.now();
    for (;;) {
      const st = await page.evaluate(() => { window.__step?.(2); return window.__ew?.store?.getState().screen ?? "loading"; }).catch(() => "navigating");
      if (st === "play") break;
      assert(!(await page.locator(".startup-error").isVisible()), "town startup failed before the replay could begin");
      assert(Date.now() - t0 < 240000, "the game did not start: " + st);
      await new Promise((r) => setTimeout(r, 300));
    }
    const step = (n) => page.evaluate((k) => window.__step(k), n);
    const real = (ms) => new Promise((r) => setTimeout(r, ms));
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const shot = async (name) => { if (shots) { await ev(() => window.__ew.store.getState().setHud({ zoneBanner: null })); await real(110); await page.screenshot({ path: `${shots}/ruins-${label}-${name}.png` }); } };
    const at = (x, z, rot) => ev(([x, z, rot]) => { const g = window.__ew.game; g.keys.clear(); g.enterZone("town", { x, z, rot }, true); g.rig.yaw = rot; g.rig.snap?.(); }, [x, z, rot]);
    const here = () => ev(() => { const p = window.__ew.game.player.root.position; return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2) }; });
    const airport = "s65a-passport";
    await ev(() => { window.__ew.store.getState().setHud({ panel: null }); window.__ew.game.endFlight?.(); window.__ew.game.setObjective(window.__ew.game.nextScenarioId("x06-custodio")); });
    for (let i = 0; i < 200; i++) { await step(10); await real(30); if (await ev(() => !!window.__ew.game.ledges?.ready)) break; }

    await ev(() => {
      const { audio, store } = window.__ew;
      const play = audio.play.bind(audio);
      window.pepeLines = 0;
      // Keep the chosen transcript line live while the deterministic render clock samples its gesture.
      audio.play = (...args) => {
        const conv = store.getState().conv;
        if (!conv.active && /Toma el sol todo el día/i.test(args[2])) window.pepeLines++;
        const held = conv.active && ["up", "greet", "is_iguana"].includes(conv.lineKey);
        const pending = play(...args);
        queueMicrotask(audio.continueReading);
        if (!held) return pending;
        args[3]?.visual?.onUnavailable?.();
        return new Promise((resolve, reject) => {
          window.releaseRuinsLine = () => pending.then(resolve, reject);
        });
      };
    });

    await ev(async () => {
      const { ruinsTalkReferent } = await import("/src/editions/es/game/world/talkNatural.ts");
      const { covers } = await import("/src/game/talkShot.ts");
      const { game } = window.__ew;
      const toHex = (linear) => Math.round(255 * (linear < 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055));
      const pigment = (hit) => {
        if (!hit?.face) return "";
        const { face, object } = hit;
        const c = object.geometry.attributes.color;
        if (!c) return "";
        return [c.getX(face.a), c.getY(face.a), c.getZ(face.a)].map((value) => toHex(value).toString(16).padStart(2, "0")).join("");
      };
      const groups = {
        canvas: ["dbe5ce", "54afb2", "9db678", "c88752", "594636"],
        stone: ["526940", "6c7a4d", "788c52", "b8a652", "302c20"],
      };
      const ray = new game.raycaster.constructor();
      const drawn = (root, camera) => {
        const meshes = [];
        root.traverseVisible((o) => {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          if (o.isMesh && o.layers.test(camera.layers) && mats.some((m) => m?.visible && m.colorWrite && m.opacity > 0)) meshes.push(o);
        });
        return meshes;
      };
      const hits = (camera, point, meshes, depth = 0.08) => {
        const direction = point.clone().sub(camera.position);
        ray.set(camera.position, direction.clone().normalize());
        ray.near = camera.near;
        ray.far = direction.length() + depth;
        return ray.intersectObjects(meshes, false).find(({ object, face }) => {
          const mat = Array.isArray(object.material) ? object.material[face?.materialIndex] : object.material;
          return mat?.visible && mat.colorWrite && mat.opacity > 0;
        });
      };
      window.ruinsGatewayFrame = (gate) => {
        const camera = game.rig.cam, walker = game.player.root.position;
        const actor = game.npcs.find((n) => n.id === "custodio");
        camera.updateMatrixWorld();
        game.scene.updateMatrixWorld(true);
        const scenery = drawn(game.town.group, camera);
        const learner = drawn(game.player.root, camera);
        const clear = (point) => {
          const ndc = point.clone().project(camera);
          return ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) < 0.96 && Math.abs(ndc.y) < 0.96
            && !hits(camera, point, learner, -0.03) && !hits(camera, point, scenery, -0.03);
        };
        const efra = clear(actor.ch.headJoint.getWorldPosition(walker.clone()));
        const flagstones = Array.from({ length: 9 }, (_, i) => walker.clone().set(gate.x - 0.9 - i * 1.15, 0.075, gate.z - i * 0.0375));
        const flag = flagstones.find((p) => p.x < walker.x - 0.65 && p.x > walker.x - 2.6 &&
          [-0.2, 0, 0.2].filter((dx) => [0.2, 0.29, 0.38].some((dz) => {
            const edge = p.clone().setX(p.x + dx).setZ(p.z + dz);
            return clear(edge) && ["cfc6ad", "c2b89e"].includes(pigment(hits(camera, edge, scenery, 0.18)));
          })).length >= 2);
        const labels = game.npcs.filter((n) => ["custodio", "pintora", "rosario"].includes(n.id)
          && n.tag.style.display !== "none" && Number(n.tag.style.opacity) === 1).map((n) => n.id);
        return { efra, flag: flag?.x ?? null, labels, x: walker.x, z: walker.z, speed: game.rig.motion.speed };
      };
      window.ruinsComposition = (id) => {
        const camera = game.rig.cam, layout = game.talkCamera?.layout;
        if (!layout) return null;
        camera.updateMatrixWorld();
        game.scene.updateMatrixWorld(true);
        const ref = ruinsTalkReferent(id);
        const actor = game.talkSpeaker.ch;
        const portrait = layout.width < layout.height;
        const project = (p) => {
          const ndc = p.clone().project(camera);
          return [(ndc.x + 1) * layout.width / 2, (1 - ndc.y) * layout.height / 2, ndc.z];
        };
        const inside = ([x, y, z]) => x >= layout.picture.x0 && x <= layout.picture.x1 && y >= layout.picture.y0 && y <= layout.picture.y1
          && z > -1 && z < 1 && !layout.obstacles.some((box) => x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1);
        const head = actor.headJoint.getWorldPosition(ref.point.clone());
        if (ref.kind === "point") {
          const rig = actor.naturalRig();
          const arms = [[rig.upperL, rig.foreL], [rig.upperR, rig.foreR]].map(([upper, fore]) => {
            const shoulder = upper.getWorldPosition(ref.point.clone());
            const tip = fore.localToWorld(ref.point.clone().set(0, -rig.handLength, 0));
            return { tip, aim: tip.clone().sub(shoulder).normalize().dot(ref.point.clone().sub(shoulder).normalize()) };
          }).sort((a, b) => b.aim - a.aim);
          const { tip, aim } = arms[0];
          const learner = drawn(game.player.root, camera);
          const line = Array.from({ length: 17 }, (_, i) => tip.clone().lerp(ref.point, i / 16));
          const covered = line.map((p, i) => hits(camera, p, learner, -0.02) ? i : -1).filter((i) => i >= 0);
          const inPicture = [head, ...ref.frame, ...line].every((p) => inside(project(p)));
          return { pass: aim > 0.85 && inPicture && !covered.length, aim, inPicture, covered, tip: project(tip), tread: project(ref.point) };
        }
        const meshes = drawn(game.scene, camera);
        const samples = ref.silhouette.samples.map(project);
        const visible = ref.silhouette.samples.filter((point, i) => {
          if (!inside(samples[i])) return false;
          const hit = hits(camera, point, meshes);
          return !!hit && hit.point.distanceTo(point) < 0.23 && groups[ref.prop].includes(pigment(hit));
        }).map(project);
        const span = visible.length && Math.max(...visible.flatMap((a) => visible.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
        const player = game.player.root.position;
        const shoulder = { ...player, top: player.y + game.player.height * 1.1, r: 0.34 };
        const separate = !portrait || ref.kind !== "look" || [0, 0.25, 0.5, 0.75, 1].every((u) =>
          !covers(camera.position, head.clone().lerp(ref.point, u), shoulder));
        let hand = -1;
        if (ref.kind === "brush") {
          const rig = actor.naturalRig();
          const bounds = samples.reduce(([x0, x1, y0, y1], [x, y]) => [
            Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y),
          ], [Infinity, -Infinity, Infinity, -Infinity]);
          const wrists = [rig.foreL, rig.foreR].map((fore) => project(fore.localToWorld(ref.point.clone().set(0, -rig.handLength * 0.9, 0))));
          hand = wrists.find(([x, y]) => x >= bounds[0] - 13 && x <= bounds[1] + 13 && y >= bounds[2] - 13 && y <= bounds[3] + 13)?.[0] ?? -1;
        }
        return { pass: inside(project(head)) && separate && visible.length >= 6 && span >= ref.silhouette.minSpan,
          visible: visible.length, span, separate, hand, camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.projectionMatrix.toArray()] };
      };
    });

    // 1. the people of the ruins are there
    await at(-106, GATE.z, -Math.PI / 2);
    await step(90);
    const people = await ev(() => window.__ew.game.npcs.filter((n) => ["custodio", "pintora", "rosario"].includes(n.id)).map((n) => ({ id: n.id, x: +n.home.x.toFixed(1), z: +n.home.z.toFixed(1) })));
    check("Don Efraín, Citlali and Doña Rosario stand on the lawn of the ruins", people.length === 3 && people.every((p) => p.x < -114 && p.x > -137 && p.z > -68.8 && p.z < -57.4), people);
    await shot("1-gateway");

    // 2. each one's chat: the way there (the first one's leads in through the gateway), the chat on arrival, talked through
    const turn = async (chat) => {
      for (let i = 0; i < 400; i++) {
        await step(8);
        await real(20);
        const s = await ev(() => {
          const { conv } = window.__ew.store.getState();
          return { phase: conv.phase, active: conv.active, line: conv.lineKey, held: !!window.releaseRuinsLine,
            pose: window.__talkNatural?.sample()?.speaker?.referent,
            weight: window.__talkNatural?.sample()?.speaker?.referentWeight };
        });
        if (s.held) {
          if (s.line === chat.line && !chat.framed && !(s.pose === chat.prop && s.weight > 0.95)) continue;
          if (s.line === chat.line && !chat.framed) {
            const composition = (id) => window.ruinsComposition(id);
            const composed = await ev(composition, chat.sit);
            inspect(`${chat.npc}: ${chat.line} shows the speaker and the unobstructed ${chat.prop}`, composed?.pass, composed);
            await shot(`2-${chat.npc}-${chat.prop}`);
            if (chat.prop === "stairs") {
              const sightlines = [composed];
              for (let i = 0; i < 3; i++) {
                await step(7);
                sightlines.push(await ev(composition, chat.sit));
              }
              inspect("Efraín's extended fingertip stays clear of the learner all the way to the first tread",
                sightlines.every((line) => line?.pass), sightlines);
            }
            if (chat.prop === "canvas") {
              await step(9);
              const early = await ev(composition, chat.sit);
              await step(14);
              const late = await ev(composition, chat.sit);
              inspect("Citlali's hand crosses the colored canvas while the shot holds",
                late?.pass && early.hand >= 0 && late.hand >= 0 && Math.abs(early.hand - late.hand) >= (mobile ? 5 : 7)
                && JSON.stringify(early.camera) === JSON.stringify(late.camera), { early, late });
            }
            if (chat.prop === "stone") {
              await step(18);
              const gaze = await ev(() => {
                const speaker = window.__talkNatural?.sample()?.speaker;
                return { prop: speaker?.gazeTarget, yaw: speaker?.gazeYaw, pitch: speaker?.gazePitch };
              });
              inspect("Rosario looks toward Pepe during the held shot", gaze.prop === "stone" && Math.hypot(gaze.yaw, gaze.pitch) > 0.1, gaze);
            }
            chat.framed = true;
          }
          await ev(() => { window.releaseRuinsLine(); window.releaseRuinsLine = null; });
        }
        if (!s.active || s.phase === "you" || s.phase === "ended") return s;
      }
      return null;
    };
    const said = () => ev(() => window.__ew.store.getState().conv.transcript.filter((l) => l.who === "npc").map((l) => l.sentence.units.map((u) => u.en).join(" ")));
    for (const [k, chat] of CHATS.entries()) {
      const c = { ...chat };
      const walk = await ev((id) => { const g = window.__ew.game, a = g.npcs.find((n) => n.id === id), t = a.approach ?? a.home; g.walkTo(t.x, t.z, { kind: "npc", id }); return { to: [t.x, t.z], path: g.autoPath?.length ?? 0 }; }, c.npc);
      check(`${c.npc}: there is a way to them` + (k ? "" : " from the beach's end"), walk.path > 0, walk);
      let started = false;
      const passage = [];
      for (let i = 0; i < 800 && !started; i++) {
        await step(k === 0 ? 3 : 15);
        if (k === 0) {
          const { x } = await here();
          if (x <= GATE.x + 0.2 && x >= GATE.x - 2.8) {
            passage.push(await ev((gate) => window.ruinsGatewayFrame(gate), GATE));
          }
        }
        await real(15);
        started = await ev(() => window.__ew.store.getState().conv.active);
      }
      if (k === 0) {
        const obscured = passage.filter(({ efra, flag }) => !efra || flag === null);
        inspect("Efraín and the next flagstone stay visible together at walking speed through the arch",
          passage.length >= 8 && passage.at(-1).x < GATE.x - 2.4 && passage.every(({ speed }) => speed > 2.5 && speed < 5.2)
          && obscured.length === 0, { samples: passage.length, obscured });
        inspect("Efraín has the only full-opacity resident label in the arch",
          passage.some(({ labels }) => labels.includes("custodio")) && passage.every(({ labels }) => labels.every((id) => id === "custodio")), passage);
      }
      const conv = await ev(() => { const s = window.__ew.store.getState().conv, g = window.__ew.game, p = g.player.root.position; return { sit: s.sitId, npc: s.npcId, at: [+p.x.toFixed(1), +p.z.toFixed(1)], mode: g.rig.mode }; });
      check(`${c.npc}: arriving starts their chat` + (k ? "" : ", inside the walls (in through the gateway)"), started && conv.sit === c.sit && conv.npc === c.npc && conv.at[0] < GATE.x - 0.8, conv);
      await page.locator(".scene-start").click();
      check("previous residents' completion toasts wait outside the chat", await ev((sitId) =>
        window.__ew.store.getState().toasts.every((toast) => toast.kind !== "stamp" || toast.sitId === sitId), c.sit));
      check("the first reply is available", (await turn(c))?.phase === "you");
      if (k === 0) {
        const cards = await ev(() => window.__ew.store.getState().conv.suggest.map((s) => s.lt));
        check("the first card answers his question", cards.length >= 1 && /Efra/.test(cards[0]), cards);
      }
      await shot(`2-${c.npc}`);
      for (const x of c.says) {
        if (!(await ev(() => { const s = window.__ew.store.getState().conv; return s.active && s.phase === "you"; }))) break;
        await ev((x) => { void window.__ew.game.activeSession.submit(x); }, x);
        check(`${c.npc}: answer resolves`, !!(await turn(c)));
      }
      await step(60);
      const heard = await said(), done = await ev((sit) => window.__ew.store.getState().progress.sits[sit]?.completions ?? 0, c.sit);
      check(`${c.npc}: talked through and completed`, done === 1 && heard.some((l) => c.heard.test(l)), { done, heard: heard.slice(-3) });
      check(`${c.npc}: the physical gesture played`, c.framed);
      const card = page.locator(".ended-box");
      const phrase = await card.locator(".ended-phrase-target").textContent();
      inspect(`${c.npc}: the card keeps the local reply`, c.phrase.test(phrase), phrase);
      const stamp = await ev((id) => {
        const { toasts, townToasts } = window.__ew.store.getState();
        return [...toasts, ...townToasts.map(({ toast }) => toast)].some((toast) => toast.kind === "stamp" && toast.sitId === id);
      }, c.sit);
      inspect("the header stays at 2/2 and the visit stamp appears with the keepsake",
        !stamp && await page.locator(".mission-count").textContent() === "2/2"
        && await page.locator(".mission-now").textContent() === ""
        && await card.locator(".ended-rewards .stars .on").count() > 0
        && await card.locator(":scope > :first-child").evaluate((node) => node.classList.contains("ended-phrase")));
      const resume = card.getByRole("button", { name: "Continue", exact: true });
      const exit = page.locator(".convo-head").getByRole("button", { name: "Exit", exact: true });
      const geometry = await resume.evaluate((button) => {
        const rect = button.getBoundingClientRect();
        const card = button.closest(".ended-box"), phrase = card.querySelector(".ended-phrase");
        const rewards = card.querySelector(".ended-rewards"), destination = card.querySelector(".ended-destination");
        const style = (el) => getComputedStyle(el).backgroundColor;
        return { h: rect.height, top: rect.top, bottom: rect.bottom, viewport: innerHeight,
          phrase: phrase?.getBoundingClientRect().bottom, rewards: rewards?.getBoundingClientRect().bottom,
          cardBottom: card.getBoundingClientRect().bottom, scroll: card.scrollTop, primary: style(button),
          secondary: style(destination.querySelector("button")), dest: destination.dataset.sit,
          localFirst: card.querySelector(".ended-secondary").getBoundingClientRect().bottom <= destination.getBoundingClientRect().top };
      });
      inspect("Continue below the phrase, visible at 44 px, with the airport secondary", geometry.h >= 44
        && geometry.top >= Math.max(geometry.rewards ?? 0, geometry.phrase) && geometry.bottom <= Math.min(geometry.viewport, geometry.cardBottom)
        && geometry.scroll === 0 && geometry.primary !== geometry.secondary && geometry.dest === airport && geometry.localFirst, geometry);
      const exitBox = await exit.boundingBox();
      inspect("Exit is the last header action with a 44 px target", exitBox && exitBox.height >= 44 && exitBox.width >= 44
        && await exit.evaluate((b) => b === b.parentElement.lastElementChild && b.hasAttribute("data-pad-back")), exitBox);
      await shot(`3-${c.npc}-continue`);
      const read = () => {
        const { game, store } = window.__ew, camera = game.rig.cam, actor = game.player;
        const head = actor.headJoint.getWorldPosition(actor.root.position.clone());
        const { position, quaternion, projectionMatrix } = camera;
        return { pos: position.toArray(), rotation: quaternion.toArray(), lens: projectionMatrix.elements.slice(),
          distance: position.distanceTo(head), objective: store.getState().hud.objective?.sitId ?? game.objective,
          at: actor.root.position.toArray(), active: store.getState().conv.active };
      };
      const before = await ev(read);
      if (mobile) await resume.tap(); else await resume.click();
      const start = await ev(read);
      await shot(`4-${c.npc}-return-000`);
      await step(6);
      const early = await ev(read);
      await shot(`4-${c.npc}-return-100`);
      await step(18);
      const settled = await ev(read);
      await shot(`4-${c.npc}-return-400`);
      check("Continue stays on the lawn with the current objective", !start.active && before.objective
        && start.objective === before.objective && settled.objective === before.objective
        && JSON.stringify(start.at) === JSON.stringify(before.at) && JSON.stringify(settled.at) === JSON.stringify(before.at), { before: before.at, settled: settled.at, objective: start.objective });
      inspect("the presented camera and projection are preserved at the handoff", JSON.stringify(start.pos) === JSON.stringify(before.pos)
        && JSON.stringify(start.rotation) === JSON.stringify(before.rotation)
        && start.lens.every((v, i) => Math.abs(v - before.lens[i]) < 1e-8));
      inspect("at 100 and 400 ms the camera stays clear of the head and eases the lens", [start, early, settled].every((p) => p.distance > 0.95)
        && early.lens.some((v, i) => Math.abs(v - start.lens[i]) > 1e-4)
        && early.lens.some((v, i) => Math.abs(v - settled.lens[i]) > 1e-4), { distance: [start, early, settled].map((p) => p.distance) });
      const chip = page.locator(".objective-card[data-title-only] .objective-summary");
      check("the airport returns as the one-line chip", await chip.isVisible() && await chip.getAttribute("aria-expanded") === "false");
      if (k === 0) {
        await chip.click();
        check("expanding the existing chip reveals the airport card", await page.locator(".objective-card .collapse-btn").getAttribute("aria-expanded") === "true");
        await page.keyboard.down("w");
        await step(9);
        await page.keyboard.up("w");
        check("walking input is available directly on the lawn", Math.hypot(...(await ev(read)).at.map((v, i) => v - settled.at[i])) > 0.1);
      }
    }

    // Walk from the chat spot along the clear side of the bench, then turn toward the stone.
    const toPepe = [-133.7, -67.05];
    await ev(([x, z]) => window.__ew.game.walkTo(x, z, { kind: "point" }), toPepe);
    for (let i = 0; i < 60; i++) {
      await step(6);
      if (!(await ev(() => window.__ew.game.autoPath))) break;
    }
    const arrivedAtPepe = await here();
    check("the lawn has a route around the bench to within 2 m of Pepe",
      Math.hypot(arrivedAtPepe.x + 135.15, arrivedAtPepe.z + 67.5) < 2, arrivedAtPepe);
    // Set up a walking look at the stone, sustaining the learner's facing for half a second.
    await ev(async () => {
      const { ruinsTalkReferent } = await import("/src/editions/es/game/world/talkNatural.ts");
      const { game } = window.__ew;
      const p = game.player.root.position, target = ruinsTalkReferent("x08-rosario").point;
      const heading = Math.atan2(target.x - p.x, target.z - p.z);
      game.heading = heading;
      game.rig.yaw = heading - 0.7;
      game.player.root.rotation.y = heading;
      game.rig.snap();
    });
    await step(29);
    check("a quick look leaves the discovery available", await ev(() => window.pepeLines) === 0);
    await step(6);
    check("holding Pepe in view plays Rosario's existing line once", await ev(() => window.pepeLines) === 1);
    await shot("4-pepe-discovery");
    await step(60);
    check("the learner can linger and the line stays one-shot", await ev(() => window.pepeLines) === 1);

    // 3. the castillo's stairs: walked up to the landing before the temple's doorways, and back down
    await at(T.x, FOOT + 1.2, Math.PI);
    await step(30);
    await ev(() => {
      const { audio, game } = window.__ew;
      const step = audio.step.bind(audio);
      const ambience = audio.ambience.bind(audio);
      audio.ambience = (on, options) => {
        window.ruinsSurf = { on, lift: options?.surfLift };
        ambience(on, options);
      };
      window.ruinsFootfalls = [];
      audio.step = (surface, running) => {
        const { y, z } = game.player.root.position;
        window.ruinsFootfalls.push({ t: game.t, y, z, surface });
        step(surface, running);
      };
    });
    const foot = await here();
    const steerUp = (down) => mobile
      ? ev((pressed) => window.__ew.game.setJoystick(0, pressed ? 0.68 : 0), down)
      : down ? page.keyboard.down("w") : page.keyboard.up("w");
    await steerUp(true);
    let half = null;
    for (let i = 0; i < 100; i++) {
      await step(3);
      const p = await here();
      if (!half && p.z < T.z + 2.6) half = p;
      if (p.z < T.z + 1.46) break;
    }
    const beforeTreads = await here();
    await ev(({ mobile, stopZ }) => {
      const { game } = window.__ew;
      window.ruinsSummitFrame = () => {
        const cam = game.rig.cam, p = game.player.root.position;
        cam.updateMatrixWorld();
        const mark = (world) => {
          const ndc = world.project(cam);
          const x = (ndc.x + 1) * innerWidth / 2, y = (1 - ndc.y) * innerHeight / 2;
          const over = document.elementsFromPoint(x, y).some((el) => el.closest(".objective-card, .joy, .toolbar .icon-btn, .minimap, .act-btn"));
          return { x, y, visible: ndc.z > -1 && ndc.z < 1 && x > 2 && x < innerWidth - 2 && y > 2 && y < innerHeight - 2 && !over };
        };
        return { z: p.z, y: p.y, feet: mark(p.clone()), door: mark(p.clone().set(-124, 6.36, -75.7)),
          camera: cam.position.toArray(), rotation: cam.quaternion.toArray(), t: performance.now() };
      };
      window.ruinsSummitFrames = [];
      window.ruinsStoppedAt = null;
      window.__watchRuinsFrame = () => {
        const frame = window.ruinsSummitFrame();
        window.ruinsSummitFrames.push(frame);
        if (window.ruinsStoppedAt === null && frame.z <= stopZ) {
          if (mobile) game.setJoystick(0, 0);
          else game.keys.delete("w");
          window.ruinsStoppedAt = frame.t;
        }
      };
      window.__realRuins(true);
    }, { mobile, stopZ: T.z - 0.93 });
    const summitFrame = () => ev(() => window.ruinsSummitFrame());
    for (let i = 0; i < 120; i++) {
      await page.waitForTimeout(50);
      if (await ev(() => window.ruinsStoppedAt !== null && performance.now() - window.ruinsStoppedAt >= 1400)) break;
    }
    await steerUp(false);
    const frames = await ev(() => {
      window.__realRuins(false);
      window.__watchRuinsFrame = undefined;
      return window.ruinsSummitFrames;
    });
    const top = await here();
    check("real steering reaches the final treads and the doorway landing", foot.y === 0 && half && half.y > 1.5 && half.y < 4
      && beforeTreads.y < 4.2 && top.y > LANDING.y - 0.12 && top.z < T.z - 0.3, { foot, half, beforeTreads, top });
    const final = frames.filter((f) => f.y >= 4.7);
    const stationary = final.filter((f) => Math.abs(f.z - top.z) < 0.025);
    const treads = [1, 2].map((n) => ({ low: 5.3 * (24 - n) / 24, high: 5.3 * (25 - n) / 24 }));
    inspect("feet and doorway stay visible on both final treads and for a stationary second",
      treads.every(({ low, high }) => frames.some((f) => f.y >= low && f.y < high))
      && stationary.length >= 6 && stationary.at(-1).t - stationary[0].t >= 1000
      && final.every((f) => f.feet.visible && f.door.visible), { frames: final.length, stationary: stationary.length,
        covered: final.filter((f) => !f.feet.visible || !f.door.visible).slice(0, 2) });
    const angularJump = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.rotation.reduce((dot, v, j) => dot + v * b.rotation[j], 0))));
    inspect("the landing has a continuous three-quarter camera move", final.slice(1).every((f, i) =>
      angularJump(final[i], f) < 0.06 + (f.t - final[i].t) * 0.0016), final.length);
    await shot("6-landing");
    const sounds = await ev(() => ({ steps: window.ruinsFootfalls, surf: window.ruinsSurf }));
    const stone = sounds.steps.filter((p) => p.y > 0.05);
    check("one limestone footfall per grounded contact", stone.length >= 2 && stone.every((p) => p.surface === "stone")
      && new Set(stone.map((p) => p.t)).size === stone.length, stone);
    check("the existing surf bed rises only on the desktop landing",
      sounds.surf.on && sounds.surf.lift === !mobile, sounds.surf);
    const preLook = await summitFrame();
    await ev(() => window.__ew.game.rig.drag(66, 4));
    await step(6);
    const looked = await summitFrame();
    check("manual look immediately takes over at the summit", angularJump(preLook, looked) > 0.035);
    await page.keyboard.down("w");
    await ev(() => { window.__ew.game.rig.yaw = Math.PI; });
    await step(150);
    await page.keyboard.up("w");
    const held = await here();
    check("the temple's front holds: nobody walks into it or off the landing", held.z > T.z - 1.85 && Math.abs(held.y - LANDING.y) < 0.05, held);
    await ev(([x, z]) => window.__ew.game.walkTo(x, z, { kind: "point" }), [T.x, FOOT + 2]);
    for (let i = 0; i < 400; i++) { await step(10); await real(10); if (await ev(() => !window.__ew.game.autoPath)) break; }
    const down = await here();
    check("and down again onto the lawn", down.y === 0 && down.z > FOOT, down);

    // 4. nobody gets out but through the gateway (a dev server only)
    if (!mobile) {
      const audit = await ev(async () => {
        try {
          const m = await import("/src/dev/climbAudit.ts"), W = (await import("/src/game/world/layout.ts")).WORLD, g = window.__ew.game;
          const TH = (await import("/src/game/world/theme.ts")).THEME, MX = await import("/src/game/world/mexican.ts"), c = TH.cenote;
          const open = [MX.ruinsBounds(TH.ruins.x, TH.ruins.z, W.minX)];
          if (c?.open) open.push((await import("/src/game/cave/grounds.ts")).groundsBounds(c.x, c.z, W.minX));
          const r = m.climbAudit(g.town.colliders, g.ledges, W, [28, -14.6], 0.25, open);
          return { outside: r.outside, first: r.outsideAt, max: r.maxHeight, stuck: r.stuck };
        } catch (e) { return { error: String(e) }; }
      });
      if (audit.error) console.log("skipped: the walk-out audit (no dev server):", audit.error.slice(0, 80));
      else check("no way out of the town, the cenote's grounds or the ruins", audit.outside === 0, audit);
    }
    inspect("no page errors", errors.length === 0, errors);
    if (findings.length) throw new AggregateError(findings, `${label}: ${findings.length} replay checks failed`);
  } catch (error) {
    console.error(`ruins: ${label} failed`, error);
    failures.push(error);
  } finally {
    await browser?.close().catch((error) => failures.push(error));
  }
}
if (failures.length) throw new AggregateError(failures, "ruins replay failed");
console.log("ruins: all checks passed");

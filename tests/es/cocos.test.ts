import * as THREE from "three";
import { expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { audioKey } from "../../src/audio-key";
import { SITUATION_BY_ID } from "../../src/content/situations";
import { loadSituation } from "../../src/content/situations/catalog";
import { keepsakeFor } from "../../src/content/keepsakes";
import { SITUATION_ICONS } from "../../src/content/situationIcons";
import { NPCS } from "../../src/content/npcs";
import { STREET_MOMENTS } from "../../src/content/street";
import { npcVoice } from "../../src/content/voices";
import { GLOBAL } from "../../src/content/global";
import { learnerLabel } from "../../src/content/learner";
import { Conversation } from "../../src/convo/dialogue";
import { setVariety, variety, type Variety } from "../../src/convo/compose";
import { ipaForSentence } from "../../src/convo/ipa";
import { EDITION } from "../../src/edition";
import { CocosShow } from "../../src/game/cocosShow";
import { AudioSystem } from "../../src/game/audio";
import { Game } from "../../src/game/Game";
import { KeepsakeInHand } from "../../src/game/keepsake";
import { CameraRig } from "../../src/game/camera";
import { cocosMission } from "../../src/game/cocosMission";
import type { GameCharacter } from "../../src/game/characters";
import { Character } from "../../src/game/characters/Character";
import { bindConversationPose } from "../../src/game/talkNatural/pose";
import { emptyStreet } from "../../src/game/street/memory";
import { drawMoment } from "../../src/game/street/schedule";
import { THEME } from "../../src/game/world/theme";
import { buildTownFixture } from "./town-fixture";
import { x16NatCases } from "./x16-nat";
import { Interlinear } from "../../src/ui/Interlinear";
import { loadStories, StoryPlayer, storySteps } from "../../src/ui/sceneStoryCore";
import { hasNaturalTip } from "../../src/ui/natTip";
import { phraseHelper } from "../../src/ui/kit/phraseLine";
import { sentenceInput } from "../../src/state/cards";

const id = "x16-cocos";

it.each([
  ["default", "a656927bbc0f"], ["neutral", "ac678c0fc0be"], ["spain", "ac678c0fc0be"],
] as const)("plays the third coconut intro in Spanish and the helper language (%s)", async (accent, targetKey) => {
  const audio = new AudioSystem();
  audio.manifest = JSON.parse(readFileSync("public/audio-es/manifest.json", "utf8"));
  const played: string[] = [];
  const player = new StoryPlayer({
    hasClip: audio.hasClip.bind(audio),
    play: async (voice, speed, text) => { played.push(audioKey(voice, speed, text)); return true; },
    stop: () => {},
  }, () => {});
  const previous = variety();
  try {
    setVariety(accent);
    await player.play(storySteps((await loadStories())[id], "both", "f", 2), false);
  } finally {
    setVariety(previous);
  }
  expect(played).toEqual([targetKey, EDITION.helper === "lt" ? "c97d42969458" : "257a6dd2733b"]);
});

it("retains natural translations on every x16 caption, model, intro and saved street phrase", async () => {
  const cases = await x16NatCases();
  expect(new Set(cases.map(row => `${row.variety}/${row.gender}`)).size).toBe(6);
  expect(cases.some(row => row.where.startsWith("change.") && row.sentence.say.includes("cien"))).toBe(true);
  for (const row of cases) {
    const s = row.sentence, at = `${row.where}/${row.variety}/${row.gender}`;
    // Required even when an absent translation would make the UI's star predicate return false.
    expect(s.nat.trim(), at).not.toBe("");
    expect(s.nat, at).not.toMatch(/\{|\}|\|/);
    expect(phraseHelper(s), at).toBe(s.nat.trim());
    expect(sentenceInput(s, id).lt, at).toBe(s.nat);
    // Street twins use the whole-sentence translation, without an interlinear/star.
    if (!s.units.length) { expect(row.surface, at).toBe("street"); continue; }
    const compactNat = row.surface === "model";
    const star = hasNaturalTip(s);
    const html = renderToStaticMarkup(createElement(Interlinear, { s, lt: true, ipa: false, nat: false, natTip: true, compactNat }));
    const naturalText = renderToStaticMarkup(createElement("span", null, s.nat)).slice(6, -7);
    const tip = html.match(/<span[^>]*role="tooltip"[^>]*>([\s\S]*?)<\/span>/)?.[1];
    expect(tip?.startsWith(naturalText) ?? false, at).toBe(star);
  }
});

it("uses Don Polo's street voice for one permanent actor at the walkable cart marker", () => {
  const props = THEME.beach!.cocos!;
  const actors = THEME.outdoorNpcs.filter(p => p.npc === "st_polo");
  expect(actors).toHaveLength(1);
  const polo = actors[0];
  expect(NPCS.st_polo.name).toBe("Don Polo");
  expect(npcVoice(NPCS.st_polo)).toBe("es_st_polo");
  expect(THEME.talkMarks).toContain(polo.npc);
  expect(polo.az! - (props[1] + 0.42)).toBeCloseTo(0.6);
  const { town, restore } = buildTownFixture();
  try {
    expect(town.walkableAt(polo.ax!, polo.az!)).toBe(true);
    expect(town.colliders.blocked(polo.ax!, polo.az!, 0.27)).toBe(false);
  } finally { restore(); }
  expect(drawMoment(STREET_MOMENTS, emptyStreet(), "2026-11-29", () => 0, () => true, { id: "r_cocos" })).toBeUndefined();
  expect(SITUATION_ICONS[id]).toBe("coconut");
});

it("keeps the whole show envelope in the measured phone/computer window and holds its axis between captions", () => {
  for (const [width, height, bottom] of [[390, 844, 90], [1440, 900, 600]]) {
    const scene = new THREE.Scene(), cart = THEME.beach!.cocos!;
    const show = new CocosShow(cart), rig = new CameraRig(width / height);
    rig.mode = "talk";
    show.cue(scene, "show", { straw: true, large: false });
    const picture = { x0: 20, x1: width - 20, y0: 12, y1: bottom - 10 };
    const layout = { width, height, viewportHeight: height, picture, obstacles: [], shiftX: 0, shiftY: 0 };
    expect(show.frame(layout, rig)).toBe(true);
    expect(rig.talk!.pos.distanceTo(rig.talk!.look)).toBeCloseTo(4.2);
    // Frame the working area rather than the whole cart and its stock.
    for (const [x, y, z] of [[0.1, 1.8, -0.92], [0.5, 1.25, -0.4], [0.52, 1.38, -0.1], [0.84, 2.1, -0.92], [0.66, 1.65, -0.58]]) {
      const p = new THREE.Vector3(x, y, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, cart[2])
        .add(new THREE.Vector3(cart[0], 0, cart[1])).project(rig.cam);
      expect((p.x + 1) * width / 2).toBeGreaterThan(picture.x0);
      expect((p.x + 1) * width / 2).toBeLessThan(picture.x1);
      expect((1 - p.y) * height / 2).toBeGreaterThan(picture.y0);
      expect((1 - p.y) * height / 2).toBeLessThan(picture.y1);
    }
    // Measure the actual shell silhouette: a top-down view shortens its vertical world axis.
    const silhouette: THREE.Vector3[] = [];
    show.root.updateWorldMatrix(true, true);
    show.root.children[0].traverse(object => {
      if (!(object instanceof THREE.Mesh) || !object.visible) return;
      const positions = object.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; i++) silhouette.push(new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld).project(rig.cam));
    });
    expect((Math.max(...silhouette.map(p => p.y)) - Math.min(...silhouette.map(p => p.y))) * height / 2).toBeGreaterThan(width < 500 ? 12 : 60);
    expect(rig.talk!.pos.x).toBeGreaterThan(cart[0] + 2);
    expect(rig.talk!.pos.y).toBeGreaterThan(3);
    const position = rig.cam.position.clone();
    show.frame({ ...layout, picture: { ...picture, y1: bottom + 100 } }, rig);
    expect(rig.cam.position.equals(position)).toBe(true);
    show.dispose();
  }
});

it("anchors the machete grip to the seller's public hand after every animated frame", () => {
  const scene = new THREE.Scene(), hand = new THREE.Group();
  hand.position.set(-14, 1.35, -63.5); scene.add(hand);
  const seller = { rightHand: hand } as unknown as GameCharacter;
  const show = new CocosShow(THEME.beach!.cocos!);
  show.cue(scene, "machete", { straw: false, large: false }, seller);
  const blade = show.root.children[1];
  for (const x of [-14, -13.8]) {
    hand.position.x = x;
    show.tick(0.1);
    expect(blade.getWorldPosition(new THREE.Vector3()).distanceTo(hand.getWorldPosition(new THREE.Vector3()))).toBeLessThan(0.0001);
  }
  show.dispose();
});

it.each([false, true])("keeps the real working hand steady and visible past the stock (reduced motion %s)", reduced => {
  class Preference extends EventTarget { matches = reduced; }
  vi.stubGlobal("matchMedia", () => new Preference());
  const { town, restore } = buildTownFixture(), cart = THEME.beach!.cocos!;
  town.group.updateMatrixWorld(true);
  const actor = new Character({ ...NPCS.st_polo.look, female: false });
  const scene = new THREE.Scene(); scene.add(actor.root);
  actor.root.position.set(cart[0] + 0.1, 0, cart[1] - 0.92); actor.update(0);
  const pose = bindConversationPose(actor)!; pose.speak(1, null);
  const show = new CocosShow(cart);
  try {
    show.cue(scene, "chops", { straw: true, large: false }, actor);
    const heights: number[] = [];
    for (let frame = 0; frame < 280; frame++) {
      show.prepare(); actor.update(1 / 60); show.tick(1 / 60);
      if (frame > 30) {
        const hand = actor.rightHand.getWorldPosition(new THREE.Vector3()); heights.push(hand.y);
        expect(hand.y).toBeGreaterThan(1.10);
        expect(pose.applied.referentWeight).toBeGreaterThan(0.99);
      }
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.04);
    const rig = new CameraRig(1440 / 900); rig.mode = "talk";
    show.frame({ width: 1440, height: 900, viewportHeight: 900,
      picture: { x0: 20, y0: 20, x1: 910, y1: 880 }, obstacles: [], shiftX: 0, shiftY: 0 }, rig);
    const hand = actor.rightHand.getWorldPosition(new THREE.Vector3());
    const ray = new THREE.Raycaster(rig.cam.position, hand.clone().sub(rig.cam.position).normalize(), 0.05, rig.cam.position.distanceTo(hand) - 0.04);
    expect(ray.intersectObject(town.group, true)).toHaveLength(0);
    const lid = show.root.children[0].children[2]; lid.updateWorldMatrix(true, false);
    const paleFace = new THREE.Vector3(0, -1, 0).transformDirection(lid.matrixWorld);
    expect(paleFace.dot(rig.cam.position.clone().sub(lid.getWorldPosition(new THREE.Vector3())).normalize())).toBeGreaterThan(0.85);
    show.cue(scene, "chops", { straw: true, large: false }, actor);
    show.speechDuration(2.4); show.tick(0, 2.4 * 0.86);
    const blade = show.root.children[1], fruit = show.root.children[0];
    const edge = new THREE.Line3(blade.getWorldPosition(new THREE.Vector3()), blade.localToWorld(new THREE.Vector3(-0.56, 0, 0)));
    const center = fruit.getWorldPosition(new THREE.Vector3());
    expect(edge.closestPointToPoint(center, true, new THREE.Vector3()).distanceTo(center)).toBeLessThan(0.15);
    const phone = new CameraRig(390 / 844); phone.mode = "talk";
    const layout = { width: 390, height: 844, viewportHeight: 844,
      picture: { x0: 12, y0: 4, x1: 378, y1: 88 }, obstacles: [], shiftX: 0, shiftY: 0 };
    show.cue(scene, "show", { straw: true, large: false }, actor);
    show.tick(0, 0.9); show.frame(layout, phone);
    const apex = fruit.getWorldPosition(new THREE.Vector3());
    const away = apex.clone().sub(phone.cam.position).normalize();
    const background = new THREE.Raycaster(apex.clone().addScaledVector(away, 0.2), away, 0, 10).intersectObject(town.group, true)[0];
    // The airborne fruit reads against paving rather than the stock/cart silhouette.
    expect(background).toBeDefined();
    expect(background.point.y).toBeLessThan(0.15);
    show.cue(scene, "straw_show", { straw: true, large: false }, actor);
    show.tick(0, 1); show.frame(layout, phone);
    const bounds = (object: THREE.Object3D) => {
      object.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(object), xs: number[] = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        xs.push((new THREE.Vector3(x, y, z).project(phone.cam).x + 1) * 195);
      }
      return { min: Math.min(...xs), max: Math.max(...xs) };
    };
    const cap = bounds(fruit.children[2]), rim = bounds(fruit.children[1]), straw = bounds(fruit.children[3]);
    expect(cap.min - Math.max(rim.max, straw.max)).toBeGreaterThan(3);
    const learner = { root: new THREE.Group(), headPosition: (out: THREE.Vector3) => out.set(cart[0] + 0.1, 1.5, cart[1] + 1.02) } as unknown as GameCharacter;
    pose.speak(2, null); show.cue(scene, "named", { straw: true, large: false }, actor, learner);
    for (let frame = 0; frame < 120; frame++) {
      show.prepare(1 / 60); actor.update(1 / 60); show.tick(1 / 60);
      expect(actor.rightHand.getWorldPosition(new THREE.Vector3()).y).toBeGreaterThan(1.10);
      expect(pose.applied.referent).toBe("learner");
    }
  } finally { show.dispose(); actor.dispose(); restore(); vi.unstubAllGlobals(); }
});

it.each(["default", "neutral", "spain"] as Variety[])("sells the coconut, captions the show and offers pulp in %s", async variety => {
  const def = SITUATION_BY_ID[id];
  const picker = await loadSituation(id);
  expect(picker?.goal).toBe(def.goal);
  expect(def.bonus).toBe(true);
  expect(def.minNpcLineMs).toBe(5000);
  expect(def.saveNpcPhrases).toBe(true);
  expect(def.title.lt).toBe(EDITION.helper === "lt" ? "Šalčiausias kokosas Karibuose" : "The coldest coconut in the Caribbean");
  expect(keepsakeFor(id)).toBe("cold_coconut");
  setVariety(variety);
  try {
    const conv = new Conversation(def, { global: GLOBAL, npcs: NPCS, visits: 0,
      player: { name: "Ana", surname: "", gender: "f" }, variety,
    });
    const straw = { default: "popote", neutral: "pajita", spain: "pajita" }[variety];
    const opening = conv.start();
    expect(conv.checklist().some(item => item.id === "pulp")).toBe(false);
    expect(opening.lines.map(line => line.lineId)).toEqual(["call", "hello", "prices", "cold_joke", "size_ask"]);
    expect(opening.lines[1].sentence.en).toContain("Caribe");
    const replies = [
      variety === "default" ? "¿Me da un coco chico?" : "¿Me da un coco pequeño?",
      variety === "spain" ? "Sí, con lima, por favor." : "Sí, con limón, por favor.",
      "Solo un poco de sal.", "Sí, un poco, por favor.",
      variety !== "default" ? "¿Me pone una pajita, por favor?" : `¿Me pone un ${straw}, por favor?`,
    ];
    const turns = [...opening.lines];
    for (const reply of replies) {
      const out = conv.input(reply);
      expect(out.understood, reply).toBe(true);
      turns.push(...out.lines);
    }
    expect(turns.some(line => line.lineId === "straw_ask" && line.sentence.en.includes(straw))).toBe(true);
    const paid = conv.input("Aquí tiene cincuenta pesos.");
    expect(def.steps).toHaveLength(7);
    expect(paid.events).toContainEqual({ name: "cocos-mission", data: { phase: "pay" }, at: 0 });
    expect(paid.events).toContainEqual({ name: "cocos-show", data: { phase: "machete", straw: true, large: false }, at: 1 });
    expect(paid.lines.map(line => line.lineId)).toEqual(["change", "machete", "show", "chops", "straw_show", "named", "pulp_ask"]);
    expect(paid.lines[0].sentence.say).toContain("quince pesos");
    expect(conv.completed).toBe(false);
    expect(conv.checklist().find(item => item.current)?.id).toBe("pulp");
    const payment = cocosMission(conv.checklist(), "pay", "Watch Don Polo");
    expect(payment.find(item => item.current)?.id).toBe("pay");
    expect(payment.some(item => item.id === "pulp")).toBe(false);
    const watchLabel = learnerLabel(id, "Watch Don Polo");
    expect(watchLabel).toBe(EDITION.helper === "lt" ? "Stebėkite Don Polo" : "Watch Don Polo");
    const watch = cocosMission(conv.checklist(), "show", watchLabel);
    expect(watch.find(item => item.current)?.lt).toBe(watchLabel);
    expect(watch).toHaveLength(6);
    const pulpCue = paid.events.find(event => event.name === "cocos-mission" && event.data.phase === "pulp");
    expect(paid.lines[pulpCue!.at!].lineId).toBe("pulp_ask");
    turns.push(...paid.lines, ...conv.input("No, gracias.").lines);
    expect(conv.completed && conv.ended).toBe(true);
    for (const { sentence } of turns) {
      expect(sentence.nat).toBeTruthy();
      expect(ipaForSentence(sentence.en.split(/\s+/), sentence.say).every(Boolean), sentence.en).toBe(true);
    }
  } finally { setVariety("default"); }
});

it("keeps the last large coconut friendly, respects no straw and addresses both learner genders", () => {
  const def = SITUATION_BY_ID[id];
  for (const gender of ["m", "f"] as const) {
    const options = { global: GLOBAL, npcs: NPCS, visits: 0, player: { name: "Ana", surname: "", gender } };
    const conv = new Conversation(def, options);
    conv.start();
    expect(conv.input("Un coco grande").lines.map(line => line.lineId)).toEqual(["last_large", "lime_ask"]);
    expect(conv.twists.has("last_large")).toBe(true);
    for (let i = 0; i < 4; i++) conv.input("No, gracias");
    const paid = conv.input("Aquí tiene el dinero exacto.");
    expect(paid.lines.some(line => line.lineId === "straw_show")).toBe(false);
    expect(conv.input("No, gracias").lines.map(line => line.lineId)).toEqual(["bye", "bye_joke"]);
    expect(conv.completed && conv.ended).toBe(true);

    const leaving = new Conversation(def, options);
    leaving.start();
    const goodbye = leaving.input("Otro día, gracias.");
    expect(goodbye.lines[0].sentence.en).toContain(gender === "m" ? "lo espero" : "la espero");
  }
});

it("draws the opening props only during the show and puts the ordered size and straw on the hand", () => {
  const scene = new THREE.Scene();
  const show = new CocosShow(THEME.beach!.cocos!);
  expect(scene.children).toHaveLength(0);
  const order = { straw: true, large: true };
  show.cue(scene, "machete", order);
  show.tick(0.8);
  expect(scene.getObjectByName("cocos-show")).toBe(show.root);
  const fruit = show.root.children[0], blade = show.root.children[1];
  expect(blade.rotation.z).toBeGreaterThan(0);
  show.cue(scene, "show", order);
  show.tick(0.8);
  expect(fruit.position.y).toBeGreaterThan(1.8);
  show.tick(1);
  expect(fruit.position.y).toBeCloseTo(1.38);
  show.cue(scene, "chops", order);
  show.speechDuration(2);
  for (const hit of [0.26, 0.8, 1.72]) {
    show.tick(0, hit);
    expect(blade.rotation.z).toBeCloseTo(0.53);
  }
  show.tick(0, 2.6);
  expect(fruit.children[2].visible).toBe(true);
  show.cue(scene, "straw_show", order);
  show.tick(0.8);
  expect(fruit.children[3].visible).toBe(true);
  show.cue(scene, "named", order);
  show.tick(2);
  expect(fruit.position.z).toBeGreaterThan(0.2);
  show.stop();
  expect(scene.children).toHaveLength(0);
  show.dispose();

  const hand = new THREE.Group(), keepsake = new KeepsakeInHand();
  keepsake.show(hand, "cold_coconut", { straw: false, large: true });
  expect(hand.children[0].scale.x).toBeCloseTo(0.0118 * 1.35);
  expect(hand.children[0].children.at(-1)!.visible).toBe(false);
  keepsake.dispose();
  expect(hand.children).toHaveLength(0);
});

it("keeps Pancho beside the offering hand and uses the public gesture API for the working hand", () => {
  const scene = new THREE.Scene(), hand = new THREE.Group();
  hand.position.set(-13.5, 1.28, -64); scene.add(hand);
  const cues: string[] = [];
  const seller = { rightHand: hand, talkPose: { referTo: (id: string) => cues.push(id) } } as unknown as GameCharacter;
  const show = new CocosShow(THEME.beach!.cocos!);
  show.cue(scene, "machete", { straw: true, large: false }, seller);
  show.prepare(); expect(cues).toHaveLength(1);
  show.tick(0.8); show.prepare(); expect(cues).toHaveLength(2);
  show.cue(scene, "named", { straw: true, large: false }, seller);
  for (const t of [0, 0.8, 1.8]) {
    show.tick(0, t);
    expect(show.root.children[0].getWorldPosition(new THREE.Vector3()).distanceTo(hand.getWorldPosition(new THREE.Vector3()))).toBeLessThan(0.18);
  }
  show.dispose();
});

it("seats the straw below the rim and seals the recessed opening while the held drink stays level", () => {
  const hand = new THREE.Group(); hand.rotation.set(0.9, 0.3, 0.2);
  const held = new KeepsakeInHand(); held.show(hand, "cold_coconut", { straw: true, large: false });
  const group = hand.children[0]; group.updateWorldMatrix(true, true);
  const up = new THREE.Vector3(0, 1, 0).transformDirection(group.matrixWorld);
  expect(up.distanceTo(new THREE.Vector3(0, 1, 0))).toBeLessThan(0.0001);
  const straw = group.children.at(-1) as THREE.Mesh;
  straw.geometry.computeBoundingBox();
  const strawBottom = new THREE.Vector3(0, straw.geometry.boundingBox!.min.y, 0).applyMatrix4(straw.matrix);
  expect(strawBottom.y).toBeLessThan(group.getObjectByName("coconut-water")!.position.y);
  const ray = new THREE.Raycaster(group.localToWorld(new THREE.Vector3(0, 12, 5)), new THREE.Vector3(0, -1, 0));
  expect(ray.intersectObjects(group.children).some(hit => hit.object.name === "coconut-water")).toBe(true);
  held.dispose();
});

it("presents the reward against paving beyond the cart, with the existing palm under its base", () => {
  const { town, restore } = buildTownFixture(), cart = THEME.beach!.cocos!;
  const player = new Character({ ...NPCS.st_polo.look, female: false });
  const held = new KeepsakeInHand(), rig = new CameraRig(390 / 844);
  try {
    town.group.updateMatrixWorld(true);
    player.root.position.set(cart[0] + 0.1, 0, cart[1] + 1.02);
    player.root.rotation.y = Math.PI; player.update(0);
    held.show(player.rightHand, "cold_coconut", { straw: true, large: false });
    const game = { coconutCloseUntil: 10, t: 0, keepsake: held, heading: Math.PI, rig };
    Game.prototype["updateCoconutCloseup"].call(game as never);
    const { pos, look } = rig.stage!;
    const away = look.clone().sub(pos).normalize();
    const background = new THREE.Raycaster(look.clone().addScaledVector(away, 0.18), away, 0, 10).intersectObject(town.group, true)[0];
    expect(background).toBeDefined();
    expect(background.point.y).toBeLessThan(0.15);
    const shell = player.rightHand.children.find(o => o.name === "keepsake")!.children[0];
    const base = new THREE.Box3().setFromObject(shell).min.y;
    const palm = player.rightHand.getWorldPosition(new THREE.Vector3());
    expect(Math.abs(base - palm.y)).toBeLessThan(0.05);
  } finally { held.dispose(); player.dispose(); restore(); }
});

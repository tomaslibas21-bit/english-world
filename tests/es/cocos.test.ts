import * as THREE from "three";
import { expect, it } from "vitest";
import { SITUATION_BY_ID } from "../../src/content/situations";
import { loadSituation } from "../../src/content/situations/catalog";
import { keepsakeFor } from "../../src/content/keepsakes";
import { SITUATION_ICONS } from "../../src/content/situationIcons";
import { NPCS } from "../../src/content/npcs";
import { STREET_MOMENTS } from "../../src/content/street";
import { npcVoice } from "../../src/content/voices";
import { GLOBAL } from "../../src/content/global";
import { Conversation } from "../../src/convo/dialogue";
import { setVariety, type Variety } from "../../src/convo/compose";
import { ipaForSentence } from "../../src/convo/ipa";
import { EDITION } from "../../src/edition";
import { CocosShow } from "../../src/game/cocosShow";
import { KeepsakeInHand } from "../../src/game/keepsake";
import { CameraRig } from "../../src/game/camera";
import type { GameCharacter } from "../../src/game/characters";
import { emptyStreet } from "../../src/game/street/memory";
import { drawMoment } from "../../src/game/street/schedule";
import { THEME } from "../../src/game/world/theme";
import { buildTownFixture } from "./town-fixture";

const id = "x16-cocos";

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
    for (const x of [-0.7, 1.35]) for (const y of [0.8, 2.55]) for (const z of [-0.25, 1.5]) {
      const p = new THREE.Vector3(x, y, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, cart[2])
        .add(new THREE.Vector3(cart[0], 0, cart[1])).project(rig.cam);
      expect((p.x + 1) * width / 2).toBeGreaterThan(picture.x0);
      expect((p.x + 1) * width / 2).toBeLessThan(picture.x1);
      expect((1 - p.y) * height / 2).toBeGreaterThan(picture.y0);
      expect((1 - p.y) * height / 2).toBeLessThan(picture.y1);
    }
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
    expect(paid.events).toContainEqual({ name: "cocos-show", data: { phase: "machete", straw: true, large: false }, at: 1 });
    expect(paid.lines.map(line => line.lineId)).toEqual(["change", "machete", "show", "chops", "straw_show", "named", "pulp_ask"]);
    expect(paid.lines[0].sentence.say).toContain("quince pesos");
    expect(conv.completed).toBe(false);
    expect(conv.checklist().find(item => item.current)?.id).toBe("pulp");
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
  expect(fruit.position.z).toBeGreaterThan(0.6);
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

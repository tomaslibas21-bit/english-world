import { projectBoards } from "./board-projection";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3, type Object3D } from "three";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { audioKey } from "../src/audio-key";
import { ROAD_EDGES, ROAD_EDITION } from "../src/content/road";
import { audioDir, coachVoice } from "../src/content/voices";
import { RoadView } from "../src/game/road/view";
import { carModelEntry } from "../src/game/world/carModels";
import { exitHalf, exitToTown, makeCoastalRidge, roadCenter, townToExit } from "../src/game/world/roadExit";
import { RoadChase } from "../src/game/road/chase";
import { RoadWordForms } from "../src/game/road/wordForms";
import { backInTown, leavingByRoad, walkEdge } from "../src/game/road/entry";
import { Gate } from "../src/game/road/gates";
import { ghostAt, GhostRecorder, readBest, saveBest } from "../src/game/road/ghost";
import { DRIVE_SECONDS, FIRST_GATE, RunScore } from "../src/game/road/run";
import { CueClock, GatePacer, roadCruise } from "../src/game/road/pacer";
import { RoadCar } from "../src/game/road/steering";
import { PIECE_LENGTH, Track, course, laneAt, laneOffset, point } from "../src/game/road/track";
import { buildPool, distractors, loadPool, makeGap, makePicker, starterIds, wordSources, type Prompt, type Word } from "../src/game/road/words";
import { CAR, Motion } from "../src/game/rides/drive";
import type { Ride } from "../src/game/rides/Rides";
import { WORLD } from "../src/game/world/layout";
import { loadSituation } from "../src/content/situations/catalog";
import { emptyProgress, sitProgress } from "../src/state/progress";
import { addCards } from "../src/state/cards";

const manifest = JSON.parse(readFileSync(new URL(`../public/${audioDir()}manifest.json`, import.meta.url), "utf8")) as Record<string, number>;
const has = (voice: string, speed: number, say: string) => !!manifest[audioKey(voice, speed, say)];

describe("road words", () => {
  it("uses voiced short items from the first three picker conversations when progress is empty", async () => {
    const progress = emptyProgress();
    expect(wordSources(progress)).toEqual({ finished: [], ids: starterIds });
    expect(starterIds).toEqual(["s65a-passport", "s65b-baggage", "s66-taxi"]);
    const pool = await loadPool(progress, [], has);
    expect(pool.words.length).toBeGreaterThan(3);
    expect(pool.gaps).toHaveLength(0);
    const pick = makePicker(pool, () => 0.43);
    for (let i = 0; i < 24; i++) {
      const prompt = pick(i)!;
      expect(starterIds).toContain(prompt.word.situation);
      const { voice, speed, say } = prompt.word.clip;
      expect(has(voice, speed, say)).toBe(true);
      expect(prompt.word.en.split(/\s+/).length).toBeLessThanOrEqual(2);
      expect(prompt.word.inContext).toBe(false);
      expect(new Set(prompt.options.map((option) => option.toLowerCase())).size).toBe(3);
      expect(prompt.options[prompt.right]).toBe(prompt.word.lt);
    }
  });

  it("prioritizes voiced learner cards and leaves unfinished sources and missing clips out", async () => {
    const p = emptyProgress(), [first, second] = starterIds;
    p.sits[first] = { ...sitProgress(p, first), completions: 1 };
    const cards = addCards([], [
      { en: "Thank you", lt: "Ačiū", sentence: { en: "Thank you.", lt: "Ačiū." }, situationId: first },
      { en: "Pleasure", lt: "Poilsiui", sentence: { en: "Pleasure.", lt: "Poilsiui." }, situationId: second },
      { en: "Zebraverse", lt: "Zebraverse", sentence: { en: "Zebraverse", lt: "Zebraverse" }, situationId: first },
    ], 0).cards;
    expect(wordSources(p)).toEqual({ finished: [first], ids: [first] });
    const pool = await loadPool(p, cards, has);
    expect(pool.words.every((w) => w.situation === first && w.en !== "Zebraverse")).toBe(true);
    expect(makePicker(pool, () => 0.1)(0)?.word).toMatchObject({ en: "Thank you", saved: true });
    expect(buildPool([await loadSituation(first)].filter((s) => s !== null), p, cards, () => false)).toEqual({ words: [], gaps: [] });
  });

  it("borrows same-kind labels without clips when the learner's voiced pool is small", async () => {
    const p = emptyProgress(), taxi = starterIds[2];
    p.sits[taxi] = { ...sitProgress(p, taxi), completions: 1 };
    const cards = addCards([], [
      { en: "Awesome", lt: "Puiku", sentence: { en: "Awesome!", lt: "Puiku!" }, situationId: taxi },
      { en: "Leather", lt: "odinis", sentence: { en: "Leather.", lt: "Odinis." }, situationId: taxi },
    ], 0).cards;
    const pool = await loadPool(p, cards, (_voice, _speed, say) => say === "Awesome!" || say === "Leather.");
    expect(pool.words.every(({ situation }) => situation === taxi)).toBe(true);
    const answer = pool.words.find(({ en }) => en === "Awesome")!;
    expect(answer.kind?.role).toBe("social");
    expect(distractors(answer, pool.words, false)).toEqual([]);
    expect(makePicker({ words: [answer], gaps: [] }, () => 0)(0)).toBeUndefined();

    const prompt = makePicker(pool, () => 0)(0)!;
    expect(prompt.word).toMatchObject({ en: "Awesome", lt: "puiku", situation: taxi, clip: { say: "Awesome!" } });
    expect(prompt.options).toHaveLength(3);
    expect(prompt.options[prompt.right]).toBe("puiku");
    for (const label of prompt.options.filter((_, i) => i !== prompt.right)) {
      const borrowed = pool.borrowed?.find(({ hearLt, kind }) => hearLt?.toLowerCase() === label && kind?.role === "social");
      expect(borrowed).toBeDefined();
      expect(borrowed).not.toHaveProperty("clip");
      expect(label).toBe(label.toLocaleLowerCase("lt"));
    }

    const phrase = { ...answer, en: "No problem", lt: "Nieko tokio", hearLt: "Nieko tokio" };
    const phrases = makePicker({ words: [phrase], gaps: [], borrowed: [
      { en: "You're welcome", lt: "Prašom" }, { en: "Welcome back", lt: "Sveiki sugrįžę", hearLt: "sveiki sugrįžę" },
    ] }, () => 0);
    expect(phrases(0)?.options).toEqual(expect.arrayContaining(["Nieko tokio", "prašom", "Sveiki sugrįžę"]));
  });

  it("uses gaps from gate eight with a gloss in place, one English answer and the original recording", async () => {
    const p = emptyProgress(), [first] = starterIds;
    p.sits[first] = { ...sitProgress(p, first), completions: 1 };
    const pool = await loadPool(p, [], has);
    const pick = makePicker(pool, () => 0.31);
    expect(pick(6)?.gap).toBeUndefined();
    const prompt = pick(7)!;
    const gap = prompt.gap!;
    expect(gap).toBeDefined();
    const index = gap.sentence.units.findIndex(({ en }) => en.startsWith("____"));
    expect(index).toBeGreaterThanOrEqual(0);
    expect(gap.sentence.units[index].lt).toBe(gap.full.units[index].lt);
    expect(gap.sentence.en).toContain("____");
    expect(gap.sentence.say).toBe("");
    expect(prompt.options).toHaveLength(3);
    expect(prompt.options[prompt.right]).toBe(gap.word.gapEn ?? gap.word.en);
    expect(has(gap.clip.voice, gap.clip.speed, gap.clip.say)).toBe(true);
    expect(makeGap({ en: "Walk!", say: "Walk!", nat: "Eikite!", units: [{ en: "Walk!", lt: "Eikite!" }] }, 0).en).toBe("____!");
  });

  it("uses the authored nominative and preserves the whole possessive phrase in hear prompts", async () => {
    const [id] = starterIds, def = (await loadSituation(id))!;
    const forms = new RoadWordForms(Object.values(def.entities ?? {}).flat(), []);
    expect(forms.hear("Sister", "Seserį", { role: "noun" }, false)).toBe("sesuo");
    expect(forms.hear("Friend", "Draugą", { role: "noun" }, false)).toBe("draugas");
    expect(forms.hear("Family", "Šeima", { role: "noun" }, false)).toBe("šeima");
    expect(forms.hear("My sister", "Seserį", { role: "noun phrase" }, false)).toBe("mano sesuo");
    expect(forms.hear("My friend", "Mano draugo", { role: "noun phrase" }, false)).toBe("mano draugas");
    expect(forms.hear("From London", "Iš Londono", { role: "prepositional phrase" }, false)).toBe("Iš Londono");
    const p = emptyProgress();
    p.sits[id] = { ...sitProgress(p, id), completions: 1 };
    const pool = await loadPool(p, [], has);
    const family = pool.words.filter(({ en }) => /^My (?:sister|friend|family)$/i.test(en));
    expect(family.map(({ hearLt }) => hearLt)).toEqual(expect.arrayContaining(["mano sesuo", "mano draugas", "mano šeima"]));
  });

  it("uses lowercase English gap options while keeping names and I capitalized", () => {
    const forms = new RoadWordForms([], ["Avery"]);
    expect(["beige", "Green", "Black", "Vinnie", "avery", "i'm", "i"].map((en) => forms.gap(en)))
      .toEqual(["beige", "green", "black", "Vinnie", "Avery", "I'm", "I"]);
    const word = (en: string, lt: string): Word => ({ en, lt, situation: "test", clip: { say: en, voice: "test", speed: 1, male: false } });
    const beige = word("beige", "smėlinis");
    const full = { en: "Find a beige suitcase.", say: "Find a beige suitcase.", nat: "Suraskite smėlinį lagaminą",
      units: [{ en: "Find", lt: "Suraskite" }, { en: "a", lt: "—" }, { en: "beige", lt: "smėlinį" }, { en: "suitcase.", lt: "lagaminą" }] };
    const pick = makePicker({ words: [beige, word("Green", "žalias"), word("Black", "juodas")],
      gaps: [{ word: beige, full, sentence: makeGap(full, 2), clip: beige.clip }] }, () => 0.8);
    expect(pick(7)?.options).toEqual(expect.arrayContaining(["beige", "green", "black"]));
  });

  it("filters gloss aliases, duplicate translations and choices of another length or kind", () => {
    const word = (en: string, lt: string): Word => ({ en, lt, situation: "test", clip: { say: en, voice: coachVoice("f"), speed: 1, male: false } });
    const answer = word("Thanks", "Ačiū");
    const choices = distractors(answer, [
      word("Goodbye", "Iki"), word("Bye", "IKI!"), word("Gratitude", "ačiū!"), word("Thank you", "Dėkui"),
      word("Thanks", "Dėkoju"), word("Grateful", "Dėkoju"), word("Eleven", "Vienuolika"), word("Hello", "Sveiki"),
    ], false);
    expect(choices.map(({ en }) => en)).toEqual(["Goodbye", "Hello"]);
  });

  it("prefers colours with matching phrase shape over unrelated adjectives and nouns", () => {
    const word = (en: string, lt: string): Word => ({ en, lt, situation: "test", clip: { say: en, voice: coachVoice("f"), speed: 1, male: false } });
    const silver = word("It's silver", "Jis sidabrinis");
    const pool = [
      word("It's soft", "Jis minkštas"), word("Pleasure", "Poilsiui"),
      word("It's pink", "Jis rožinis"), word("It's yellow", "Jis geltonas"), word("Brown", "Rudas"),
      word("It's blue", "Jis mėlynas"),
    ];
    const best = distractors(silver, pool, false).slice(0, 2);
    expect(best).toHaveLength(2);
    expect(best.every(({ en }) => ["It's pink", "It's yellow", "It's blue"].includes(en))).toBe(true);
    expect(distractors(word("Silver", "Sidabrinis"), [
      word("Yellow", "Geltonas"), word("Soft", "Minkštas"), word("Pleasure", "Poilsiui"),
    ], false).map(({ en }) => en)).toEqual(["Yellow", "Soft"]);
  });

});

describe("desert road", () => {
  it("sets back the existing ridge clear of the car and three lanes in the opening outside-lane chase", () => {
    const geometry = makeCoastalRidge().applyMatrix4(townToExit);
    const pos = geometry.attributes.position;
    expect(pos.count / 3).toBe(80);
    for (const s of [-29, -12, -4, 9, 24, 39, 59, 102, 126]) {
      let toe = Infinity;
      for (let i = 0; i < pos.count; i++) if (Math.round(-pos.getZ(i)) === s) toe = Math.min(toe, pos.getX(i));
      expect(toe - roadCenter(s) - exitHalf(s)).toBeCloseTo(s >= -12 && s <= 59 ? 12 : 3);
    }
    const ridge = new Mesh(geometry, new MeshBasicMaterial());
    // Road-local eye from the desktop chase at 36 m with the car in the right lane.
    const eye = new Vector3(15.73, 3.21, 21.36);
    const targets = [new Vector3(12.34, 2.11, -38.04), ...[0, 1, 2].flatMap((lane) =>
      [44, 56, FIRST_GATE].map((s) => point(s, laneOffset(lane), 0.06)))];
    for (const target of targets) {
      const delta = target.clone().sub(eye);
      const ray = new Raycaster(eye, delta.clone().normalize(), 0, delta.length());
      expect(ray.intersectObject(ridge)).toHaveLength(0);
    }
    geometry.dispose();
    ridge.material.dispose();
  });

  it("starts through Main Street's west gate in a forward-moving car and recognizes a walking boundary", () => {
    const { x, z, outward, return: back } = ROAD_EDITION.edge;
    const m = new Motion(CAR, "car");
    const car = { kind: "car", m } as Ride;
    m.set(x + 1.9, z, outward);
    m.speed = 7;
    expect(leavingByRoad(car)).toBe(true);
    m.z += 10;
    expect(leavingByRoad(car)).toBe(false);
    m.set(back.x, back.z, back.rot);
    m.speed = 7;
    expect(leavingByRoad(car)).toBe(false);
    expect(walkEdge(WORLD.minX + 0.38, z, -2, 0)?.inward).toBe(Math.PI / 2);
    expect(walkEdge(WORLD.minX + 0.38, z, 2, 0)).toBeUndefined();
    expect([0, 1, 2].map((lane) => laneAt(laneOffset(lane)))).toEqual([0, 1, 2]);
  });

  it("goes on in town, not up to the neck in the road, after the page was closed on the way out", () => {
    for (const exit of ROAD_EDGES) for (const out of [4, 20, 31, 400]) {
      const place = { zone: "town", x: exit.x + Math.sin(exit.outward) * out, z: exit.z + Math.cos(exit.outward) * out, rot: exit.outward };
      expect(backInTown(place), `${exit.id} ${out} m out`).toEqual({ zone: "town", ...exit.return });
    }
    for (const place of [{ x: 0, z: 0, rot: 1 }, { x: 120, z: -8, rot: 2 }, { x: -60, z: 60, rot: 0 }, ...ROAD_EDGES.map((exit) => exit.return)]) expect(backInTown(place)).toBe(place);
  });

  it("presents the crest with the same car, seated learner, and shifted camera", () => {
    const town = new Group(), rider = new Group();
    const car = new Mesh(new BoxGeometry(2, 1.4, 4), new MeshBasicMaterial());
    car.position.set(2, 0.09, 0).applyMatrix4(exitToTown);
    car.rotation.set(0.04, ROAD_EDITION.edge.outward - 0.08, 0.03);
    rider.position.copy(car.position).add(new Vector3(0, 0.8, 0));
    town.add(car, rider);
    const camera = new PerspectiveCamera(54, 390 / 664, 0.3, 590);
    camera.position.set(2, 6, 10).applyMatrix4(exitToTown);
    camera.lookAt(car.position);
    camera.setViewOffset(390, 664, 0, -80, 390, 664);
    const view = new RoadView(car, { width: 2, length: 4 }, carModelEntry("van"));
    view.depart(car, rider, camera, 390, 664);
    const renderer = { render: (scene: Object3D) => scene.updateMatrixWorld(true) };
    view.render(renderer, 390, 664, undefined);
    const first = view.departureDebug()!;
    for (const key of ["car", "rider", "camera"] as const) {
      expect(new Vector3().fromArray(first.road[key]).distanceTo(new Vector3().fromArray(first.town[key]))).toBeLessThan(0.01);
    }
    expect(first.road.viewOffset).toEqual(first.town.viewOffset);
    expect(first.road.fov).toBe(first.town.fov);
    for (const [i, pixel] of [first.road.roof, ...first.road.posts].entries()) {
      const other = [first.town.roof, ...first.town.posts][i];
      expect(Math.hypot(pixel[0] - other[0], pixel[1] - other[1])).toBeLessThan(1);
    }
    view.dispose();
    expect(rider.parent).toBe(town);
    car.geometry.dispose();
    car.material.dispose();
  });

  it("projects three board faces that grow with the arches", () => {
    const material = new MeshBasicMaterial({ vertexColors: true });
    const gate = new Gate(FIRST_GATE, { right: 0 } as Prompt, material);
    gate.mesh.geometry.computeBoundingBox();
    const size = gate.mesh.geometry.boundingBox!;
    expect(size.max.x - size.min.x).toBeGreaterThan(11.5);
    expect(size.max.y - size.min.y).toBeGreaterThan(4);
    const cam = new PerspectiveCamera(49, 390 / 664, 0.18, 470);
    gate.mesh.updateMatrixWorld(true);
    const labelsAt = (s: number) => {
      cam.position.copy(point(s - 11, 0, 5.4));
      cam.lookAt(point(s + 22, 0, 1.85));
      cam.updateMatrixWorld();
      return projectBoards("road", gate.faces(), cam, 390, 664);
    };
    const far = labelsAt(0), nearby = labelsAt(FIRST_GATE - 32);
    expect(far).toHaveLength(3);
    expect(nearby).toHaveLength(3);
    for (const label of nearby) {
      expect(label.width).toBeGreaterThan(47);
      expect(label.width).toBeGreaterThan(far[label.lane].width * 1.5);
      expect(label.x - label.width / 2).toBeGreaterThan(0);
      expect(label.x + label.width / 2).toBeLessThan(390);
    }
    gate.dispose();
    material.dispose();
  });

  it.each([true, false])("marks the chosen board and clears the arch before the camera (correct=%s)", (correct) => {
    const material = new MeshBasicMaterial({ vertexColors: true });
    const gate = new Gate(FIRST_GATE, { right: 0 } as Prompt, material);
    const camera = new PerspectiveCamera(49, 390 / 664, 0.18, 470);
    camera.position.copy(point(FIRST_GATE - 25, 0, 4.4));
    camera.lookAt(point(FIRST_GATE, 0, 3.2));
    camera.updateMatrixWorld();
    gate.cross(2, correct);
    gate.mesh.updateMatrixWorld(true);
    const labels = projectBoards("road", gate.faces(), camera, 390, 664);
    expect(labels.map(({ lane }) => lane)).toEqual([0, 1, 2]);
    expect(gate.animatePass(0.15)).toBe(true);
    if (!correct) {
      const chosen = projectBoards("road", gate.faces(), camera, 390, 664)[2];
      expect(chosen.opacity).toBeLessThan(labels[0].opacity);
      expect(chosen.tilt).toBeLessThan(-0.01);
      expect(chosen.y).toBeGreaterThan(labels[2].y);
    }
    const speed = 24;
    const projection = camera.projectionMatrix.elements;
    const fadeEnd = Math.max(3.99 * projection[0] / 1.02, 2.6 * projection[5] / 0.74);
    const parkCamera = (depth: number) => {
      const arch = point(FIRST_GATE, 0, 4.82);
      camera.position.copy(arch).z += depth;
      camera.lookAt(arch.x, arch.y, camera.position.z - 10);
      camera.updateMatrixWorld();
      gate.present(camera, speed);
    };
    parkCamera(fadeEnd + speed * 0.16);
    expect(gate.faces()[0].opacity).toBeCloseTo(1);
    parkCamera(fadeEnd + speed * 0.075);
    expect(gate.faces()[0].opacity).toBeCloseTo(0.5);
    parkCamera(fadeEnd - 0.01);
    expect(gate.faces().every(({ opacity }) => opacity === 0)).toBe(true);
    expect(gate.animatePass(0.40)).toBe(true);
    parkCamera(-1.5);
    expect(gate.animatePass(0)).toBe(false);
    expect(material.transparent).toBe(false);
    gate.dispose();
    material.dispose();
  });

  it("pulses only the selected lane's chevron colours for 300 ms", () => {
    const material = new MeshBasicMaterial({ vertexColors: true });
    const gate = new Gate(FIRST_GATE, { right: 1 } as Prompt, material);
    const color = gate.mesh.geometry.getAttribute("color").array;
    const before = color.slice();
    gate.cross(1, true);
    const laneWidth = 8 * 12 * 3;
    expect(color.slice(0, laneWidth)).toEqual(before.slice(0, laneWidth));
    expect(color.slice(laneWidth, 2 * laneWidth)).not.toEqual(before.slice(laneWidth, 2 * laneWidth));
    expect(color.slice(2 * laneWidth)).toEqual(before.slice(2 * laneWidth));
    gate.animatePass(0.29);
    expect(color.slice(laneWidth, 2 * laneWidth)).not.toEqual(before.slice(laneWidth, 2 * laneWidth));
    gate.animatePass(0.01);
    expect(color).toEqual(before);
    gate.dispose();
    material.dispose();
  });

  it("keeps the airborne car in frame as an outside arch passes overhead", () => {
    for (const [width, height] of [[390, 664], [390, 844], [1280, 800]]) {
      const chase = new RoadChase(), camera = new PerspectiveCamera();
      const near = 40;
      for (let toGo = near; toGo >= 0; toGo -= 1) {
        const distance = FIRST_GATE - toGo, car = point(distance, 4.8, 1.1);
        const yaw = course(distance) + 0.30;
        const corners = [-1.1, 1.1].flatMap((x) => [0, 1.8].flatMap((y) => [-2.4, 2.4].map((z) =>
          new Vector3(Math.cos(yaw) * x + Math.sin(yaw) * z, y, -Math.sin(yaw) * x + Math.cos(yaw) * z).add(car))));
        chase.update(camera, car, distance,
          { pace: 0.9, boost: 0, lift: 1.1, steer: 1, punch: 0, hit: 0, reduced: false },
          near - toGo, 0.05, width, height, 1.1, 2.4, 1.8);
        for (const corner of corners) {
          const projected = corner.clone().project(camera);
          expect(Math.abs(projected.x)).toBeLessThan(0.95);
          expect(Math.abs(projected.y)).toBeLessThan(0.95);
        }
      }
    }
  });

  it("streams a bounded number of pieces and releases geometry behind the car", () => {
    const track = new Track();
    track.stream(0);
    const initial = track.pieces.get(0)!.mesh;
    const dispose = vi.fn();
    initial.geometry.addEventListener("dispose", dispose);
    for (let i = 1; i < 420; i++) {
      track.stream(i * PIECE_LENGTH);
      expect(track.pieces.size).toBeLessThanOrEqual(6);
      expect([...track.pieces.values()].every(({ features }) => !features.length)).toBe(true);
      expect(track.group.children).toHaveLength(track.pieces.size);
    }
    expect(initial.parent).toBeNull();
    expect(dispose).toHaveBeenCalledOnce();
    expect(track.released).toBeGreaterThan(400);
    track.dispose();
    expect(track.pieces.size).toBe(0);
    expect(track.group.children).toHaveLength(0);
  });

  it("scores streaks, limits misses, and finishes after exactly 150 seconds of driving", () => {
    const s = new RunScore();
    const prompt: Prompt = { word: { en: "Train", lt: "Traukinys", situation: "a", clip: { say: "Train", voice: "test", speed: 1, male: false } },
      options: ["Autobusas", "Traukinys", "Keltas"], right: 1 };
    expect(s.answer(prompt, 1)).toBe(true);
    expect(s.answer(prompt, 1)).toBe(true);
    expect(s.answer(prompt, 0)).toBe(false);
    expect(s.answer(prompt, 1)).toBe(true);
    for (let i = 0; i < 5; i++) s.answer({ ...prompt, word: { ...prompt.word, situation: String(i) } }, 0);
    expect(s).toMatchObject({ right: 3, total: 9, streak: 0, bestStreak: 2, points: 325 });
    expect(s.missed.size).toBe(3);
    for (let i = 0; i < 2999; i++) expect(s.advance(0.05)).toBe(false);
    expect(s.advance(0.05)).toBe(true);
    expect(s.elapsed).toBe(DRIVE_SECONDS);
    expect(s.advance(0.06)).toBe(true);
    expect(s.elapsed).toBe(150);
  });

  it("passes more gates for short cues over the same run time", () => {
    const simulate = (cue: number) => {
      const track = new Track(), car = new RoadCar(), dt = 0.05;
      let total = 0, gate = new GatePacer(car.s, roadCruise(0), new CueClock(cue));
      for (let i = 1; i <= DRIVE_SECONDS / dt; i++) {
        const time = i * dt;
        track.stream(car.s);
        gate.step(dt, car.s);
        car.drive({ dt, time, x: 0, y: 0, brake: false, blocked: false }, time, track, laneOffset(total % 3), gate);
        if (gate.crossed(car.s)) {
          total++;
          gate = new GatePacer(car.s, roadCruise(time), new CueClock(cue));
        }
      }
      track.dispose();
      return total;
    };
    expect(simulate(0.8)).toBeGreaterThan(simulate(3.5));
  });

  it("samples a path at 10 Hz and persists only the best ghost for each edition", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k, v); } };
    const ghost = new GhostRecorder();
    for (let i = 0; i <= 20; i++) ghost.sample(i * 0.05, [i * 0.8, i * 0.1, 0, 0]);
    expect(ghost.frames).toHaveLength(11);
    expect(ghostAt(ghost.frames, 0.25)?.[0]).toBeCloseTo(4);
    expect(ghostAt(ghost.frames, 1.1)).toBeUndefined();
    const record = { points: 900, frames: ghost.frames };
    expect(saveBest("maple", record, undefined, storage)).toBe(true);
    expect(saveBest("maple", { ...record, points: 899 }, undefined, storage)).toBe(false);
    expect(readBest("maple", storage)).toEqual(record);
    expect(readBest("puerto", storage)).toBeUndefined();
    const phrases = { points: 200, frames: ghost.frames };
    expect(saveBest("maple", phrases, undefined, storage, "road", "phrases")).toBe(true);
    expect(readBest("maple", storage, "road", "phrases")).toEqual(phrases);
    expect(readBest("maple", storage, "sea", "phrases")).toBeUndefined();
    expect(readBest("maple", storage)).toEqual(record);
  });
});

it("keeps a vocabulary playback fallback visible through replays and clears it for the next gate", () => {
  const unavailable = { status: "unavailable" as const, currentTime: 0, stop() {} };
  const original = new CueClock(1, unavailable);
  const pacer = new GatePacer(0, 24, original);
  const observe = vi.fn();
  original.subscribe(observe);
  expect(original.playbackFailed).toBe(false);
  pacer.step(0.1, 0);
  expect(original.playbackFailed).toBe(true);
  expect(observe).toHaveBeenCalledOnce();
  const playing = { status: "playing" as const, currentTime: 0.1, stop() {} };
  expect(pacer.repeat(new CueClock(1, playing)).playbackFailed).toBe(true);
  const next = new GatePacer(0, 24, new CueClock(1, playing));
  expect(next.cue.playbackFailed).toBe(false);
  next.step(2, 0);
  next.step(2, 0);
  expect(next.cue.playbackFailed).toBe(true);
});

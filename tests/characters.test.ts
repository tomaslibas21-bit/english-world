// Characters, second version (13 Nov 2026): one draw call a person whatever they wear and do, the face's parts where
// the game reaches for them, the expression a line calls for, the voice's sound for the mouth's shape, and Maple
// Harbor's people dressed as before (no beachwear).
import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import * as THREE from "three";
import { NPCS, type Look } from "../src/content/npcs";
import { backpackColor } from "../src/content/backpack";
import { QUEST_PEOPLE } from "../src/content/townQuests";
import { Character, LONG_HAIR, hairStyle, type Mood } from "../src/game/characters/Character";
import { withBackpack } from "../src/game/characters";
import { StyledCharacter } from "../src/game/characters/StyledCharacter";
import { HERO_COLORS, heroOutfit } from "../src/game/characters/heroOutfit";
import { useStore } from "../src/state/store";
import { surfLook } from "../src/game/surf/outfit";
import { LOOKS } from "../src/ui/Title";
import { moodOf } from "../src/game/characters/mood";
import { walkerLook } from "../src/game/ambient";
import { rand } from "../src/game/world/util";
import { AudioSystem } from "../src/game/audio";

const skins = (c: Character) => { const out: THREE.SkinnedMesh[] = []; c.root.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) out.push(o as THREE.SkinnedMesh); }); return out; };
const finite = (c: Character) => {
  c.root.updateMatrixWorld(true);
  let ok = true;
  c.root.traverse((o) => { for (const v of o.matrixWorld.elements) if (!Number.isFinite(v)) ok = false; });
  return ok;
};
const BEACH: Look[] = [
  { skin: "#c68e63", hair: { style: "short", color: "#1f1a17" }, top: "#f4f1ea", bottom: "#e4572e", swim: "trunks", sleeves: "short", flipflops: true },
  { skin: "#d9a47e", hair: { style: "long", color: "#2b1d16" }, top: "#e4007c", bottom: "#00a6a6", swim: "suit", skirt: true, flipflops: true, acc: ["sarong", "sunhat"], accColor: "#e4007c", female: true },
  { skin: "#b07a52", hair: { style: "bun", color: "#1f1a17" }, top: "#1f6fd1", bottom: "#1f6fd1", swim: "suit", acc: ["coverup", "bucket"], accColor: "#fbf6ea", female: true },
];

// The baked shoulder and wrist fixtures include raw attribute bytes, bounds, and the ordered bind inverses.
function rigDigest(skin: THREE.SkinnedMesh) {
  const { geometry, skeleton } = skin;
  const hash = createHash("sha256");
  for (const name of ["index", "position", "normal", "color", "skinIndex", "skinWeight"]) {
    const attr = (name === "index" ? geometry.index : geometry.getAttribute(name))!;
    const { array } = attr;
    hash.update(JSON.stringify([name, array.constructor.name, attr.itemSize, attr.normalized, attr.count]));
    hash.update(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
  }
  hash.update(JSON.stringify([
    geometry.boundingBox, skin.boundingBox, skin.boundingSphere, skin.bindMatrix.elements,
    skeleton.boneInverses.map((matrix) => matrix.elements),
  ]));
  return hash.digest("hex");
}

describe("baked character rigs preserve the shoulder and wrist fixtures", () => {
  it("preserves the learner's backpack, Vinnie's face, and both weights on a posed hair vertex", () => {
    const look = LOOKS.find(({ id }) => id === "m1")!.look;
    const learner = new Character({ ...look, backpack: backpackColor(look.top) });
    const vinnie = new Character({ ...NPCS.vinnie.look, female: false });
    const longHair = new Character({ ...NPCS.mia.look, female: true });
    const hairSkin = skins(longHair)[0];
    expect(rigDigest(skins(learner)[0]), "learner").toBe("73991720c8dec9d2328a4661261da90a165809e3eb53b693c4b79659d7338f97");
    expect(rigDigest(skins(vinnie)[0]), "Vinnie").toBe("b0276457e808b6c806dd75f5a999a79c4431dc98addf4c2ed987d3ec4131fae1");
    expect(rigDigest(hairSkin), "long hair").toBe("f8a57a9cd3a59dd731f6995122b56a5f04e49fe09411be9aa9dd6a2a402afca2");

    const { mane } = longHair as unknown as { mane: THREE.Bone };
    const hairBone = hairSkin.skeleton.bones.indexOf(mane);
    expect(hairBone).toBeGreaterThanOrEqual(0);
    const { position, skinIndex, skinWeight } = hairSkin.geometry.attributes;
    let vertex = 0;
    while (vertex < position.count && (
      skinIndex.getX(vertex) !== hairBone || skinWeight.getX(vertex) === 0 || skinWeight.getY(vertex) === 0
    )) vertex++;
    expect(vertex).toBeLessThan(position.count);

    const head = hairSkin.skeleton.bones[skinIndex.getY(vertex)];
    expect(head).not.toBe(mane);
    head.rotation.set(0.18, 0.42, -0.06);
    mane.rotation.set(0.09, -0.12, 0.04);
    longHair.root.updateMatrixWorld(true);
    const posed = hairSkin.getVertexPosition(vertex, new THREE.Vector3());
    expect(posed.distanceTo(new THREE.Vector3().fromBufferAttribute(position, vertex))).toBeGreaterThan(0.001);
    expect(vertex).toBe(557);
    expect(posed.x).toBeCloseTo(-0.02432667058136161, 10);
    expect(posed.y).toBeCloseTo(1.4012803394463436, 10);
    expect(posed.z).toBeCloseTo(-0.010447446209770889, 10);
    for (const actor of [learner, vinnie, longHair]) actor.dispose();
  });

  it("preserves seated rebakes and their buffer ownership with a held prop and a far twin", () => {
    const look: Look = { ...NPCS.mia.look, female: true, phone: true };
    const actor = new Character(look), live = new Character(look);
    const twin = Character.far(look);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    actor.rightHand.add(prop);

    const original = skins(actor)[0], liveSkin = skins(live)[0], farGeometry = skins(twin)[0].geometry;
    const liveDigest = rigDigest(liveSkin);
    for (const name of Object.keys(original.geometry.attributes)) {
      expect(original.geometry.attributes[name].array.buffer).not.toBe(liveSkin.geometry.attributes[name].array.buffer);
    }
    expect(original.geometry.index!.array.buffer).not.toBe(liveSkin.geometry.index!.array.buffer);
    let liveDisposals = 0, farDisposals = 0;
    liveSkin.geometry.addEventListener("dispose", () => liveDisposals++);
    farGeometry.addEventListener("dispose", () => farDisposals++);
    expect(actor.attachFar(twin)).toBe(true);
    actor.setFar(true);
    const far = skins(actor).find((skin) => skin.visible)!;
    expect(far.geometry).toBe(farGeometry);
    expect(far.skeleton).toBe(original.skeleton);
    expect(rigDigest(far)).toBe("aeee54cf5ef66f9931dc03d787afa270fff78b92d9a87dd3d84804865175b5c1");

    const lowSeat = "04071dd606eea7a588bc7ece7061bb2113ee72db3505a5fa7e14d36b416468a9";
    for (const [height, digest] of [
      [0.42, lowSeat],
      [0.63, "419e12a4c5cb82b0638e5ff89aa147de978cdd9955af7ed4862807b993eeaf58"],
    ] as const) {
      actor.seatY = height;
      actor.setAnim("sit");
      const [seated] = skins(actor);
      expect(skins(actor)).toHaveLength(1);
      expect(seated.visible).toBe(true);
      expect(prop.parent).toBe(actor.rightHand);
      expect(rigDigest(seated), `seat height ${height}`).toBe(digest);
      actor.setAnim("idle");
      expect(skins(actor)[0]).toBe(seated);
      expect(seated.skeleton.bones.slice(-2).every((bone) => bone.scale.x === 1e-5)).toBe(true);
    }
    expect(farDisposals).toBe(1);
    actor.dispose();
    expect(liveDisposals).toBe(0);
    expect(rigDigest(liveSkin)).toBe(liveDigest);
    live.seatY = 0.42;
    live.setAnim("sit");
    expect(rigDigest(skins(live)[0])).toBe(lowSeat);
    live.dispose();
    prop.geometry.dispose();
    prop.material.dispose();
  });

  it("uses the highest referenced index to choose the width, including nonindexed parts", () => {
    const actor = new Character(NPCS.vinnie.look);
    const rig = actor as unknown as { body: THREE.Group; bake(): void };
    const part = (count: number) => {
      const geometry = new THREE.BufferGeometry();
      for (const name of ["position", "normal", "color"]) {
        geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      }
      return geometry;
    };
    const padding = part(65533 - skins(actor)[0].geometry.attributes.position.count);
    padding.setIndex([0, 0, 0]);
    const triangle = part(3);
    triangle.setIndex([0, 1, 1]);
    rig.body.add(new THREE.Mesh(padding), new THREE.Mesh(triangle));
    rig.bake();
    const narrow = skins(actor)[0].geometry.index!.array;
    expect(narrow).toBeInstanceOf(Uint16Array);
    expect(Array.from(narrow.slice(-3))).toEqual([65533, 65534, 65534]);

    triangle.setIndex(null);
    rig.bake();
    const wide = skins(actor)[0].geometry.index!.array;
    expect(wide).toBeInstanceOf(Uint32Array);
    expect(Array.from(wide.slice(-3))).toEqual([65533, 65534, 65535]);
    expect(triangle.index).toBeNull();
    actor.dispose();
  });

  it("preserves the representation of a source attribute that is already packed", () => {
    const actor = new Character(NPCS.vinnie.look);
    const rig = actor as unknown as { parts: { geo: THREE.BufferGeometry | null }[]; bake(): void };
    const original = skins(actor)[0].geometry;
    for (const { geo } of rig.parts) {
      if (!geo) continue;
      const color = new Uint8Array(geo.attributes.color.count * 3).fill(173);
      geo.setAttribute("color", new THREE.BufferAttribute(color, 3, true));
    }
    rig.bake();
    const { geometry } = skins(actor)[0];
    const color = geometry.attributes.color;
    expect(color.array).toBeInstanceOf(Uint8Array);
    expect(color.normalized).toBe(true);
    expect(color.count).toBe(original.attributes.color.count);
    expect(color.array.every((value) => value === 173)).toBe(true);
    expect(geometry.boundingBox).toEqual(original.boundingBox);
    actor.dispose();
  });
});

describe("the player's signature outfit", () => {
  // Bake the current pose once for all pixel rays. A SkinnedMesh otherwise skins every
  // triangle again for each sample. The original indices still identify colours and bones.
  function posedSurface(skin: THREE.SkinnedMesh) {
    const geometry = new THREE.BufferGeometry();
    const position = skin.geometry.getAttribute("position").clone();
    const vertex = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      skin.getVertexPosition(i, vertex);
      position.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    geometry.setAttribute("position", position);
    geometry.setIndex(skin.geometry.index);
    const surface = new THREE.Mesh(geometry, skin.material);
    surface.matrixWorld.copy(skin.matrixWorld);
    return surface;
  }

  function townCamera(width: number, height: number) {
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    const focus = new THREE.Vector3(1.225, 0.95, -0.175);
    camera.position.copy(focus).add(new THREE.Vector3(
      11.5 * Math.cos(0.47) * Math.sin(0.20), 11.5 * Math.sin(0.47), 11.5 * Math.cos(0.47) * Math.cos(0.20),
    ));
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    return camera;
  }

  function jointsWithColor(mesh: THREE.SkinnedMesh, hex: string) {
    const tint = new THREE.Color(hex);
    const { color, skinIndex } = mesh.geometry.attributes;
    const joints = new Set<THREE.Bone>();
    for (let i = 0; i < color.count; i++) {
      if (Math.max(Math.abs(color.getX(i) - tint.r), Math.abs(color.getY(i) - tint.g), Math.abs(color.getZ(i) - tint.b)) < 2 / 65535) {
        joints.add(mesh.skeleton.bones[skinIndex.getX(i)]);
      }
    }
    return joints;
  }

  it("keeps every swatch and bakes the watch cap and town clothes into the existing rig", () => {
    for (const { id, gender, look } of LOOKS) {
      const identity = { ...look, female: gender === "f" };
      const playerLook = withBackpack(identity);
      expect(playerLook, id).toMatchObject(identity);
      expect(playerLook.backpack, id).toBe(HERO_COLORS.pack);
      const before = new Character({ ...identity, backpack: backpackColor(look.top) });
      const player = new Character(playerLook);
      const baseline = skins(before)[0];
      const [skin] = skins(player);
      expect(player.backpackVisible).toBe(true);
      expect(skins(player)).toHaveLength(1);
      expect(player.root.children).toHaveLength(before.root.children.length);
      expect(skin.castShadow).toBe(baseline.castShadow);
      expect(skin.geometry.groups).toHaveLength(0);
      expect(skin.skeleton.bones).toHaveLength(baseline.skeleton.bones.length);
      expect(skin.geometry.index!.count / 3 - baseline.geometry.index!.count / 3).toBeLessThanOrEqual(650);
      for (const color of [look.top, look.bottom, HERO_COLORS.canvas, HERO_COLORS.ink]) {
        expect(jointsWithColor(skin, color), id).toContain(player.joint("body"));
      }
      expect(jointsWithColor(skin, HERO_COLORS.canvas)).toEqual(new Set([
        player.joint("body"), player.joint("foreL"), player.joint("foreR"),
        player.joint("armL").getObjectByName("sleeve-L"), player.joint("armR").getObjectByName("sleeve-R"),
      ]));
      expect(jointsWithColor(skin, HERO_COLORS.paprika)).toEqual(new Set([player.joint("head")]));
      expect(jointsWithColor(skin, HERO_COLORS.oatmeal)).toEqual(new Set([player.joint("head")]));
      expect(Array.isArray(skin.material)).toBe(false);
      expect(jointsWithColor(skin, HERO_COLORS.sole).size).toBe(2);

      for (const anim of ["walk", "sit", "idle"] as const) {
        player.seatY = 0.53;
        player.busy = anim === "sit" ? "wheel" : null;
        player.swim = anim === "idle" ? 1 : 0;
        player.setAnim(anim);
        for (let i = 0; i < 20; i++) player.update(1 / 30);
        const posed = skins(player);
        expect(finite(player), `${id} ${anim}`).toBe(true);
        expect(posed).toHaveLength(1);
        const activeFeet = [...jointsWithColor(posed[0], HERO_COLORS.sole)].filter((bone) => bone.scale.x > 0.5);
        expect(activeFeet).toHaveLength(2);
      }
      before.dispose();
      player.dispose();
    }
  });

  it("wears only the paprika wristband at the beach and in the surf, including a saved profile's outfit swap", () => {
    const progress = useStore.getState().progress;
    try {
      for (const { look, gender, id } of LOOKS) {
        useStore.setState({ progress: { ...progress, profile: { look, gender, name: "Learner", surname: "", lookId: id } } });
        const outfits = [
          surfLook({ ...look, female: gender === "f" }),
          surfLook(withBackpack(look)),
          withBackpack({ ...look, swim: gender === "f" ? "suit" : "trunks", flipflops: true }),
        ];
        for (const outfit of outfits) {
          const player = new Character(outfit);
          const [skin] = skins(player);
          expect(jointsWithColor(skin, HERO_COLORS.canvas).size).toBe(0);
          expect(jointsWithColor(skin, HERO_COLORS.oatmeal).size).toBe(0);
          expect(jointsWithColor(skin, HERO_COLORS.paprika)).toEqual(new Set([player.joint("foreL")]));
          expect(jointsWithColor(skin, HERO_COLORS.sole).size).toBe(0);
          expect(player.backpackVisible).toBe(false);
          player.surf.prone = 1;
          player.update(1 / 30);
          player.surf.prone = 0;
          player.surf.stance = 1;
          player.update(1 / 30);
          expect(finite(player)).toBe(true);
          expect(skins(player)).toHaveLength(1);
          player.dispose();
        }
        const coach = new Character(surfLook({ ...look, hair: { ...look.hair } }));
        expect(jointsWithColor(skins(coach)[0], HERO_COLORS.paprika).size).toBe(0);
        coach.dispose();
      }
    } finally {
      useStore.setState({ progress });
    }
  });

  it("shows clipped hip-length sand fronts around the chosen shirt on every look", () => {
    const camera = townCamera(390, 844);
    for (const { id, gender, look } of LOOKS) {
      const player = new Character(withBackpack({ ...look, female: gender === "f" }));
      const [skin] = skins(player);
      const body = skin.skeleton.bones.indexOf(player.joint("body") as THREE.Bone);
      const { position, color, skinIndex } = skin.geometry.attributes;
      const points = (hex: string) => {
        const tint = new THREE.Color(hex), out: THREE.Vector3[] = [];
        for (let i = 0; i < position.count; i++) {
          if (skinIndex.getX(i) === body && Math.max(
            Math.abs(color.getX(i) - tint.r), Math.abs(color.getY(i) - tint.g), Math.abs(color.getZ(i) - tint.b),
          ) < 2 / 65535) out.push(new THREE.Vector3().fromBufferAttribute(position, i));
        }
        return out;
      };
      const canvas = points(HERO_COLORS.canvas);
      expect(Math.min(...canvas.map(({ y }) => y)), id).toBeGreaterThan(0.74);
      expect(Math.min(...canvas.map(({ y }) => y)), id).toBeLessThan(0.75);
      const chest = canvas.filter(({ y, z }) => Math.abs(y - 1.10) < 1e-5 && z >= 0);
      const hem = canvas.filter(({ y, z }) => y < 0.81 && z >= 0);
      const lowestFront = Math.min(...hem.map(({ y }) => y));
      expect(lowestFront, id).toBeLessThan(0.76);
      const outerCorner = hem.reduce((a, b) => Math.abs(a.x) > Math.abs(b.x) ? a : b);
      expect(outerCorner.y - lowestFront, id).toBeGreaterThan(0.015);
      for (const side of [-1, 1]) {
        const front = chest.filter(({ x }) => side * x > 0);
        const corner = hem.filter(({ x }) => side * x > 0);
        const span = Math.max(...front.map(({ x }) => x)) - Math.min(...front.map(({ x }) => x));
        const width = Math.max(...chest.map(({ x }) => Math.abs(x))) * 2;
        const inner = (points: THREE.Vector3[]) => Math.min(...points.map(({ x }) => Math.abs(x)));
        const cornerWidth = Math.max(...corner.map(({ x }) => x)) - Math.min(...corner.map(({ x }) => x));
        expect(inner(corner), id).toBeLessThan(inner(front));
        expect(cornerWidth, id).toBeGreaterThan(span);
        expect(span / width, id).toBeGreaterThanOrEqual(0.22);
        expect(span / width, id).toBeLessThanOrEqual(0.26);
        const pixels = front.map((p) => p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.14).project(camera).x * 390 / 2);
        expect(Math.max(...pixels) - Math.min(...pixels), id).toBeGreaterThanOrEqual(3);
      }
      player.fidgets = false;
      player.root.rotation.y = 0.14;
      player.update(1 / 60);
      player.root.updateMatrixWorld(true);
      const middle = player.joint("body").localToWorld(new THREE.Vector3(0, 0.85, 0.18)).project(camera);
      const cx = (1 + middle.x) * 390 / 2, cy = (1 - middle.y) * 844 / 2;
      const ray = new THREE.Raycaster(), sand = new THREE.Color(HERO_COLORS.canvas);
      const surface = posedSurface(skin);
      const visible = new Map([[-1, 0], [1, 0]]);
      for (let y = Math.floor(cy) - 5; y <= Math.ceil(cy) + 5; y++) {
        let run = 0;
        for (let x = Math.floor(cx) - 25; x <= Math.ceil(cx) + 25; x++) {
          ray.setFromCamera(new THREE.Vector2(2 * (x + 0.5) / 390 - 1, 1 - 2 * (y + 0.5) / 844), camera);
          const hit = ray.intersectObject(surface)[0], vertex = hit?.face?.a;
          const painted = vertex !== undefined && skinIndex.getX(vertex) === body && Math.max(
            Math.abs(color.getX(vertex) - sand.r), Math.abs(color.getY(vertex) - sand.g), Math.abs(color.getZ(vertex) - sand.b),
          ) < 2 / 65535;
          run = painted ? run + 1 : 0;
          const side = x < cx ? -1 : 1;
          visible.set(side, Math.max(visible.get(side)!, run));
        }
      }
      for (const [side, pixels] of visible) expect(pixels, `${id} visible front ${side}`).toBeGreaterThanOrEqual(3);
      expect(points(HERO_COLORS.ink).some(({ y, z }) => y > 1.24 && z < -0.03), id).toBe(true);
      const flap = points(HERO_COLORS.ink).filter(({ z }) => z < -0.30);
      expect(Math.max(...flap.map(({ x }) => x)) - Math.min(...flap.map(({ x }) => x)), id).toBeCloseTo(0.38);
      expect(Math.max(...flap.map(({ y }) => y)) - Math.min(...flap.map(({ y }) => y)), id).toBeCloseTo(0.14);
      player.dispose();
    }
  });

  it.each([[390, 844], [1280, 800]])("shows the folded cap from the front, side and back at %i × %i", (width, height) => {
    const camera = townCamera(width, height), tint = new THREE.Color(HERO_COLORS.paprika);
    const ray = new THREE.Raycaster();
    for (const { id, gender, look } of LOOKS) {
      const player = new Character(withBackpack({ ...look, female: gender === "f" }));
      const [skin] = skins(player);
      const { color } = skin.geometry.attributes;
      player.fidgets = false;
      for (const yaw of [0.14, Math.PI / 2, Math.PI]) {
        player.root.rotation.y = yaw;
        player.root.updateMatrixWorld(true);
        const surface = posedSurface(skin);
        const middle = player.joint("head").localToWorld(new THREE.Vector3(0, 0.22, 0)).project(camera);
        const cx = Math.round((1 + middle.x) * width / 2), cy = Math.round((1 - middle.y) * height / 2);
        // First-hit rays include the hair. Require a solid patch at the actual town camera scale.
        for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 6; x <= cx + 6; x++) {
          ray.setFromCamera(new THREE.Vector2(2 * (x + 0.5) / width - 1, 1 - 2 * (y + 0.5) / height), camera);
          const vertex = ray.intersectObject(surface)[0]?.face?.a;
          expect(vertex, id).toBeDefined();
          expect(Math.max(Math.abs(color.getX(vertex!) - tint.r), Math.abs(color.getY(vertex!) - tint.g),
            Math.abs(color.getZ(vertex!) - tint.b)), `${id} yaw ${yaw}`).toBeLessThan(2 / 65535);
        }
      }
      player.dispose();
    }
  });

  it.each([[390, 844], [1280, 800]])("keeps a continuous thin oatmeal edge visible at %i × %i", (width, height) => {
    const camera = townCamera(width, height), oatmeal = new THREE.Color(HERO_COLORS.oatmeal);
    const ray = new THREE.Raycaster();
    for (const { id, gender, look } of LOOKS) {
      const player = new Character(withBackpack({ ...look, female: gender === "f" }));
      const [skin] = skins(player), color = skin.geometry.attributes.color;
      for (const yaw of [0.14, Math.PI]) {
        player.root.rotation.y = yaw;
        player.root.updateMatrixWorld(true);
        const surface = posedSurface(skin);
        const middle = player.joint("head").localToWorld(new THREE.Vector3(0, 0.13, 0)).project(camera);
        const cx = Math.round((1 + middle.x) * width / 2), cy = Math.round((1 - middle.y) * height / 2);
        for (const offset of [-8, -4, 0, 4, 8]) {
          let run = 0, thickness = 0;
          for (let y = cy - 3; y <= cy + 26; y++) {
            ray.setFromCamera(new THREE.Vector2(2 * (cx + offset + 0.5) / width - 1, 1 - 2 * (y + 0.5) / height), camera);
            const vertex = ray.intersectObject(surface)[0]?.face?.a;
            const bound = vertex !== undefined && Math.max(Math.abs(color.getX(vertex) - oatmeal.r),
              Math.abs(color.getY(vertex) - oatmeal.g), Math.abs(color.getZ(vertex) - oatmeal.b)) < 2 / 65535;
            run = bound ? run + 1 : 0;
            thickness = Math.max(thickness, run);
          }
          expect(thickness, `${id} yaw ${yaw} column ${offset}`).toBeGreaterThanOrEqual(2);
          expect(thickness, `${id} yaw ${yaw} column ${offset}`).toBeLessThanOrEqual(4);
        }
        surface.geometry.dispose();
      }
      player.dispose();
    }
  });

  it("exposes the chosen short hair at both temples and the nape, and darkens the strap on golden shirts", () => {
    const ray = new THREE.Raycaster();
    for (const { id, gender, look } of LOOKS) {
      const player = new Character(withBackpack({ ...look, female: gender === "f" }));
      player.root.updateMatrixWorld(true);
      const [skin] = skins(player), color = skin.geometry.attributes.color;
      expect(jointsWithColor(skin, HERO_COLORS.saddle)).toEqual(
        id === "m2" ? new Set([player.joint("body")]) : new Set(),
      );
      if (gender === "m") {
        const hair = new THREE.Color(look.hair.color), head = player.joint("head").matrixWorld;
        const surface = posedSurface(skin);
        const probes = [
          { origin: [-0.34, 0.065, 0.09], direction: [1, 0, 0] },
          { origin: [0.34, 0.065, 0.09], direction: [-1, 0, 0] },
          { origin: [0, -0.02, -0.4], direction: [0, 0, 1] },
        ];
        for (const { origin, direction } of probes) {
          ray.set(new THREE.Vector3(...origin).applyMatrix4(head), new THREE.Vector3(...direction).transformDirection(head));
          const vertex = ray.intersectObject(surface)[0]?.face?.a;
          expect(vertex, id).toBeDefined();
          expect(Math.max(Math.abs(color.getX(vertex!) - hair.r), Math.abs(color.getY(vertex!) - hair.g),
            Math.abs(color.getZ(vertex!) - hair.b)), id).toBeLessThan(2 / 65535);
        }
        surface.geometry.dispose();
      }
      player.dispose();
    }
  });

  it("keeps the cap clear of hair and the jacket clear of the legs while walking, sitting, riding, climbing and swimming", () => {
    const clothSamples: [number, number][] = [[-0.17, 0.79], [0.17, 0.79]];
    for (const x of [-0.225, 0.225]) for (const y of [0.77, 0.82, 0.86, 0.94, 1.10]) clothSamples.push([x, y]);
    for (const { id, gender, look } of LOOKS) {
      const player = new Character(withBackpack({ ...look, female: gender === "f" }));
      player.fidgets = false;
      const body = player.joint("body");
      const ray = new THREE.Raycaster(), direction = new THREE.Vector3(), origin = new THREE.Vector3();
      const canvas = new THREE.Color(HERO_COLORS.canvas);
      const paprika = new THREE.Color(HERO_COLORS.paprika), oatmeal = new THREE.Color(HERO_COLORS.oatmeal);
      for (const pose of ["idle", "walk", "sit", "wheel", "tiller", "climb", "swim"] as const) {
        player.swim = pose === "swim" ? 1 : 0;
        player.busy = pose === "wheel" || pose === "tiller" ? pose : null;
        player.lift = pose === "climb" ? 0.7 : 0;
        player.tuck = pose === "climb" ? 1 : 0;
        player.setAnim(pose === "climb" || pose === "swim" ? "idle" : pose === "wheel" || pose === "tiller" ? "sit" : pose);
        for (let frame = 0; frame < 8; frame++) {
          player.update(1 / 8);
          player.root.updateMatrixWorld(true);
          const [skin] = skins(player);
          const { color, skinIndex } = skin.geometry.attributes;
          const surface = posedSurface(skin);
          const legs = (["legL", "legR", "shinL", "shinR"] as const).map((joint) => player.joint(joint));
          // Probe just outside the folded edge. During a stroke the pack sits farther
          // behind the head and can occlude it without intersecting the cap.
          for (let i = 0; i < 8; i++) {
            const azimuth = (i + 0.25) * Math.PI / 4, x = Math.sin(azimuth), z = Math.cos(azimuth);
            const head = player.joint("head").matrixWorld;
            origin.set(0.32 * x, 0.15 + 0.048 * z, 0.32 * z).applyMatrix4(head);
            direction.set(-x, 0, -z).transformDirection(head);
            ray.set(origin, direction);
            const vertex = ray.intersectObject(surface)[0]?.face?.a;
            expect(vertex, `${id} ${pose} cuff`).toBeDefined();
            const distance = (tint: THREE.Color) => Math.max(Math.abs(color.getX(vertex!) - tint.r),
              Math.abs(color.getY(vertex!) - tint.g), Math.abs(color.getZ(vertex!) - tint.b));
            expect(Math.min(distance(paprika), distance(oatmeal)), `${id} ${pose} cuff`).toBeLessThan(2 / 65535);
          }
          // Check the cloth beside the strap and the inner hem closest to the moving thighs.
          for (const [x, y] of clothSamples) {
            origin.set(x, y, 1).applyMatrix4(body.matrixWorld);
            direction.set(0, 0, -1).transformDirection(body.matrixWorld);
            ray.set(origin, direction);
            const hit = ray.intersectObject(surface).find(({ face }) => {
              const joint = skin.skeleton.bones[skinIndex.getX(face!.a)];
              return joint === body || legs.includes(joint);
            });
            expect(hit, `${id} ${pose}`).toBeDefined();
            const vertex = hit!.face!.a;
            expect(skin.skeleton.bones[skinIndex.getX(vertex)], `${id} ${pose}`).toBe(body);
            expect(Math.max(Math.abs(color.getX(vertex) - canvas.r), Math.abs(color.getY(vertex) - canvas.g),
              Math.abs(color.getZ(vertex) - canvas.b)), `${id} ${pose}`).toBeLessThan(2 / 65535);
          }
        }
      }
      player.dispose();
    }
  });

  it("keeps the town outfit and the water accent out of NPC and walker look generation", () => {
    const r = rand(4242);
    const walkers = Array.from({ length: 200 }, (_, i) => walkerLook(i % 2 === 0, r));
    const ordinary = [...Object.values(NPCS).map(({ look }) => look), ...QUEST_PEOPLE.map(({ look }) => look), ...walkers, ...BEACH];
    for (const look of ordinary) {
      expect(heroOutfit(look)).toBeUndefined();
      expect(heroOutfit(surfLook(look))).toBeUndefined();
    }
    // A saved swatch and an ordinary backpack alone cannot opt another character in.
    const look = LOOKS[0].look;
    const plain = new Character({ ...look, backpack: backpackColor(look.top) });
    for (const color of [HERO_COLORS.canvas, HERO_COLORS.ink, HERO_COLORS.sole, HERO_COLORS.paprika, HERO_COLORS.oatmeal, HERO_COLORS.saddle]) {
      expect(jointsWithColor(skins(plain)[0], color).size).toBe(0);
    }
    plain.dispose();
  });

  it("keeps the signature in the trial styles' existing skinned mesh and cache", () => {
    const look = withBackpack(LOOKS[0].look);
    const player = new StyledCharacter(look), plain = new StyledCharacter(JSON.parse(JSON.stringify(look)));
    const [skin] = player.root.children as THREE.SkinnedMesh[];
    const [before] = plain.root.children as THREE.SkinnedMesh[];
    expect(player.root.children).toHaveLength(plain.root.children.length);
    expect(skin.geometry.groups).toHaveLength(0);
    expect(skin.skeleton.bones).toHaveLength(before.skeleton.bones.length);
    expect(jointsWithColor(skin, HERO_COLORS.paprika)).toEqual(new Set([player.joint("head")]));
    expect(jointsWithColor(skin, HERO_COLORS.oatmeal)).toEqual(new Set([player.joint("head")]));
    expect(jointsWithColor(before, HERO_COLORS.paprika).size).toBe(0);
    expect(jointsWithColor(before, HERO_COLORS.oatmeal).size).toBe(0);
  });
});

describe("a character is one mesh", () => {
  it("every one of the cast: one skinned mesh, the same bones for everyone standing, no part left out of the skeleton", () => {
    for (const [id, def] of Object.entries(NPCS)) {
      // (as the game builds them: a woman's figure from the cast's gender)
      const female = def.gender === "f", c = new Character({ ...def.look, female });
      const s = skins(c);
      expect(s.length, id).toBe(1);
      // the body, two thighs, two shins, two upper arms, two forearms, the head, the eyes, the irises, the lids, two
      // brows, the closed mouth, its corners, the open mouth; a skirt, a phone or something carried each add one, and
      // so does a woman's long hair
      const extra = (def.look.skirt ? 1 : 0) + (def.look.phone ? 1 : 0) + (def.look.carry ? 1 : 0) + (female && def.look.hair.style !== "bald" ? 1 : 0);
      expect(s[0].skeleton.bones.length, id).toBe(20 + extra);
      const idx = s[0].geometry.getAttribute("skinIndex");
      let most = 0;
      for (let i = 0; i < idx.count; i++) most = Math.max(most, idx.getX(i), idx.getY(i));
      expect(most, id).toBeLessThan(s[0].skeleton.bones.length);
      c.dispose();
    }
  });

  it("stays one mesh sitting down, standing up again, with things in the hands and in beachwear", () => {
    const looks: Look[] = [
      { ...NPCS.mia.look, carry: "coffee", phone: true }, { ...NPCS.chuck.look, carry: "bag" }, { ...NPCS.rosa.look, carry: "paper" },
      { ...NPCS.priya.look, carry: "cup" }, ...BEACH,
    ];
    for (const look of looks) {
      const c = new Character(look);
      c.seatY = 0.48;
      c.setAnim("sit");
      c.recline = 0.7;
      for (let i = 0; i < 20; i++) c.update(1 / 30);
      expect(skins(c).length).toBe(1);
      expect(finite(c)).toBe(true);
      c.setAnim("idle");
      c.update(1 / 30);
      expect(skins(c).length).toBe(1);
      c.dispose();
    }
  });

  it("a far version (fewer triangles) fits the same skeleton, sitting or standing", () => {
    for (const seated of [false, true]) for (const look of [NPCS.mia.look, NPCS.harold.look, BEACH[1]]) {
      const c = new Character(look), twin = Character.far(look);
      if (seated) { for (const x of [c, twin]) { x.seatY = 0.5; x.setAnim("sit"); } }
      const full = skins(c)[0].geometry.index!.count;
      expect(skins(twin)[0].geometry.index!.count).toBeLessThan(full * 0.6);
      expect(c.attachFar(twin)).toBe(true);
      c.setFar(true);
      expect(skins(c).filter((m) => m.visible).length).toBe(1);
      c.dispose();
    }
  });

  // (5,886 on average before the women's long hair of 18 Nov 2026, 6,139 with it: 5,946 a man, 6,277 a woman)
  it("no heavier than they were: a person of the cast is under 6,200 triangles on average", () => {
    let sum = 0, n = 0;
    for (const def of Object.values(NPCS)) { const c = new Character({ ...def.look, female: def.gender === "f" }); sum += skins(c)[0].geometry.index!.count / 3; n++; c.dispose(); }
    expect(sum / n).toBeLessThan(6200);
  });
});

describe("a woman's hair is long", () => {
  const women = Object.entries(NPCS).filter(([, d]) => d.gender === "f" && d.look.hair.style !== "bald");
  it("every woman of the cast, every woman the player can be and every woman passing by names a long style", () => {
    expect(women.length).toBeGreaterThan(25);
    for (const [id, def] of women) expect(LONG_HAIR, id).toContain(def.look.hair.style);
    for (const l of LOOKS) if (l.gender === "f") expect(LONG_HAIR, l.id).toContain(l.look.hair.style);
    const r = rand(4242);
    for (let i = 0; i < 300; i++) expect(LONG_HAIR).toContain(walkerLook(true, r).hair.style);
  });

  it("a short or tied-up style given to a woman is built as the nearest long one; a man's stays his own", () => {
    const look = (style: Look["hair"]["style"]): Look => ({ ...NPCS.mia.look, hair: { style, color: "#5a3a25" } });
    for (const style of ["short", "side", "buzz", "bob", "bun", "ponytail", "curly"] as const) {
      expect(LONG_HAIR, style).toContain(hairStyle(look(style), true));
      expect(hairStyle(look(style), false)).toBe(style);
    }
    expect(hairStyle(look("curly"), true)).toBe("curls");
    expect(hairStyle(look("bald"), true)).toBe("bald");
    for (const [id, def] of Object.entries(NPCS)) if (def.gender === "m") expect(hairStyle(def.look, false), id).toBe(def.look.hair.style);
  });

  it("the hair reaches well below the shoulders (a braid the waist), on a part that follows the body", () => {
    /** The lowest point of the hair's own part, as a share of the person's height. */
    const lowest = (look: Look) => {
      const c = new Character(look) as unknown as { mane: THREE.Object3D | null; parts: { bone: THREE.Object3D; geo: THREE.BufferGeometry | null }[]; height: number; dispose(): void };
      expect(c.mane, look.hair.style).not.toBeNull();
      const part = c.parts.find((p) => p.bone === c.mane)!;
      part.geo!.computeBoundingBox();
      const y = (c.mane!.position.y + part.geo!.boundingBox!.min.y) / c.height;
      c.dispose();
      return y;
    };
    for (const style of LONG_HAIR) for (const height of [0.92, 1, 1.06]) {
      const y = lowest({ ...NPCS.mia.look, female: true, height, hair: { style, color: "#5a3a25" } });
      // (the shoulders are at 0.73 of the height, the waist at 0.49)
      expect(y, `${style} ${height}`).toBeLessThan(style === "braid" ? 0.5 : 0.62);
      expect(y, `${style} ${height}`).toBeGreaterThan(0.36);
    }
    // a man has no such part, whatever his hair
    for (const style of ["long", "wavy", "curly", "short"] as const) {
      const c = new Character({ ...NPCS.ben.look, female: false, hair: { style, color: "#5a3a25" } }) as unknown as { mane: unknown; dispose(): void };
      expect(c.mane, style).toBeNull();
      c.dispose();
    }
  });

  it("stays one mesh, in a hat, with a backpack, sitting and as a far version", () => {
    for (const style of LONG_HAIR) for (const extra of [{}, { acc: ["cap"] }, { backpack: "#1d3557" }, { skirt: true, height: 0.5 }] as Partial<Look>[]) {
      const look: Look = { ...NPCS.chloe.look, female: true, hair: { style, color: "#1f1a17", side: -1 }, ...extra };
      const c = new Character(look), twin = Character.far(look);
      expect(skins(c).length).toBe(1);
      expect(c.attachFar(twin)).toBe(true);
      c.seatY = 0.48;
      c.setAnim("sit");
      for (let i = 0; i < 10; i++) c.update(1 / 30);
      c.setAnim("walk");
      for (let i = 0; i < 30; i++) c.update(1 / 30);
      expect(skins(c).length).toBe(1);
      expect(finite(c)).toBe(true);
      c.dispose();
    }
  });
});

describe("what they do", () => {
  it("minutes of every animation, talking, reacting and watching the learner, never break a matrix", () => {
    let seed = 1;
    const level = () => { seed = (seed * 16807) % 2147483647; return seed % 7 === 0 ? 0 : (seed % 100) / 100; };
    for (const anim of ["idle", "walk", "run", "wave", "sit"] as const) {
      const c = new Character({ ...NPCS.ben.look, phone: true });
      c.watch = new THREE.Vector3(2, 1.5, 3);
      c.setAnim(anim);
      for (let i = 0; i < 1200; i++) {
        if (i === 100) c.talk(8, level, () => (i % 9) / 9);
        if (i === 300) c.react("nod");
        if (i === 320) c.react("clap");
        if (i === 500) c.react("puzzled");
        if (i === 600) { c.attentive = true; c.steady = true; }
        if (i === 700) c.express("surprised", 2);
        if (i === 900) { c.lift = 0.4; c.tuck = 0.8; c.squash = 0.3; }
        if (i === 930) { c.lift = c.tuck = c.squash = 0; }
        c.update(1 / 30);
      }
      expect(finite(c), anim).toBe(true);
      c.dispose();
    }
  });

  it("the eyes and the head turn to someone in front, and not to someone behind", () => {
    const turned = (x: number, z: number) => {
      const c = new Character(NPCS.mia.look) as unknown as { watch: THREE.Vector3; steady: boolean; fidgets: boolean; update(dt: number): void; gazeYaw: number; eyeX: number };
      c.fidgets = false;
      c.watch = new THREE.Vector3(x, 1.5, z);
      c.steady = true;
      for (let i = 0; i < 90; i++) c.update(1 / 30);
      return c.gazeYaw;
    };
    expect(turned(2, 2)).toBeGreaterThan(0.4);
    expect(turned(-2, 2)).toBeLessThan(-0.4);
    expect(Math.abs(turned(0.3, -3))).toBeLessThan(0.05);
  });

  it("an expression asked for shows for its time, then the person's own comes back", () => {
    const c = new Character(NPCS.mia.look) as unknown as { express(m: Mood, s: number): void; update(dt: number): void; face: { smile: number; tilt: number } };
    for (let i = 0; i < 30; i++) c.update(1 / 30);
    const smile = c.face.smile;
    expect(smile).toBeGreaterThan(0.015);
    c.express("concerned", 1);
    for (let i = 0; i < 24; i++) c.update(1 / 30);
    expect(c.face.smile).toBeLessThan(0);
    expect(c.face.tilt).toBeGreaterThan(0.2);
    for (let i = 0; i < 60; i++) c.update(1 / 30);
    expect(c.face.smile).toBeCloseTo(smile, 2);
  });
});

describe("the expression a line calls for", () => {
  it("English", () => {
    expect(moodOf("Hi! What can I get you?")).toBe("friendly");
    expect(moodOf("I'm sorry, we're out of blueberry muffins.")).toBe("concerned");
    expect(moodOf("Unfortunately, the 9:15 bus is delayed.")).toBe("concerned");
    expect(moodOf("Really? You came all the way from Lithuania?")).toBe("surprised");
    expect(moodOf("The museum is two blocks north of here, right across from the bank on Main Street.")).toBe("neutral");
    expect(moodOf("Thank you. Enjoy your stay.")).toBe("friendly");
  });
  it("Spanish", () => {
    expect(moodOf("¡Hola! ¿Qué le sirvo?")).toBe("friendly");
    expect(moodOf("Lo siento, ya no nos quedan conchas.")).toBe("concerned");
    expect(moodOf("Lamentablemente, el camión de las 9:15 viene retrasado.")).toBe("concerned");
    expect(moodOf("¿De verdad? ¿Viene desde Lituania?")).toBe("surprised");
    expect(moodOf("El museo está a dos cuadras hacia el norte, justo enfrente del banco, sobre la avenida Juárez.")).toBe("neutral");
    expect(moodOf("Gracias. Que disfrute su estancia.")).toBe("friendly");
  });
});

describe("the voice's sound, for the mouth's shape", () => {
  it("a dark sound is round and a bright one wide, each loud enough to open the mouth", () => {
    // half a second of a low tone ("oo"), a pause, half a second of a high one ("ee"), at the same loudness
    const rate = 22050, n = rate * 1.2, data = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      data[i] = t < 0.5 ? 0.5 * Math.sin(2 * Math.PI * 220 * t) : t < 0.7 ? 0 : 0.5 * Math.sin(2 * Math.PI * 2600 * t);
    }
    const audio = new AudioSystem() as unknown as { envelope(key: string, buf: unknown): void; envelopes: Map<string, Float32Array>; vowels: Map<string, Float32Array> };
    audio.envelope("k", { sampleRate: rate, length: n, getChannelData: () => data });
    const env = audio.envelopes.get("k")!, round = audio.vowels.get("k")!;
    expect(env.length).toBe(round.length);
    const at = (t: number) => Math.floor(t * 30);
    expect(env[at(0.25)]).toBeGreaterThan(0.8);
    expect(env[at(0.6)]).toBe(0);
    expect(env[at(0.95)]).toBeGreaterThan(0.8);
    expect(round[at(0.25)]).toBeGreaterThan(0.8);
    expect(round[at(0.95)]).toBeLessThan(0.2);
  });
});

describe("Maple Harbor's people are dressed as before", () => {
  const beachwear = (l: Look) => !!l.swim || !!l.sleeves || (l.acc ?? []).some((a) => ["sarong", "coverup", "sunhat", "bucket"].includes(a));
  it("keeps town clothes, with bare arms only for the gym trainer", () => {
    for (const [id, def] of Object.entries(NPCS)) {
      if(id==="jordan") { expect(def.look.sleeves).toBe("none"); expect(def.look.swim).toBeUndefined(); }
      else expect(beachwear(def.look), id).toBe(false);
    }
    const r = rand(4242);
    for (let i = 0; i < 200; i++) expect(beachwear(walkerLook(i % 2 === 0, r))).toBe(false);
  });
});

it("keeps Hana's camera and its two lens finishes in her single skinned mesh", () => {
  const hana = new Character({ ...QUEST_PEOPLE[0].look, female: true });
  const rig = skins(hana);
  expect(rig).toHaveLength(1);
  expect(rig[0].geometry.groups).toHaveLength(0);
  const { position, color, normal } = rig[0].geometry.attributes;
  const yaw = QUEST_PEOPLE[0].look.cameraYaw!;
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), local = new THREE.Vector3();
  const lens = [];
  for (const [hex, diameter] of [["#b9c8c4", 0.17], ["#345665", 0.08]] as const) {
    const tint = new THREE.Color(hex);
    const faces = Array.from({ length: color.count }, (_, i) => i).filter((i) =>
      Math.max(Math.abs(color.getX(i) - tint.r), Math.abs(color.getY(i) - tint.g), Math.abs(color.getZ(i) - tint.b)) < 2 / 65535
      && Math.abs(normal.getX(i) - Math.sin(yaw)) < 0.004 && Math.abs(normal.getZ(i) - Math.cos(yaw)) < 0.004);
    expect(faces.length).toBeGreaterThan(0);
    const height = faces.map(i => position.getY(i));
    expect(Math.max(...height) - Math.min(...height)).toBeCloseTo(diameter, 2);
    lens.push(local.fromBufferAttribute(position, faces[0]).dot(forward));
  }
  expect(lens[0]).toBeGreaterThan(lens[1]);
  hana.dispose();
});

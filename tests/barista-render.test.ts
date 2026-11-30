import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Box3, Color, FrontSide, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PerspectiveCamera, Raycaster, Vector3, type Object3D, type Vector3Tuple } from "three";
import { describe, expect, it, vi } from "vitest";
import { BARISTA_ORDERS } from "../src/content/barista";
import { cafe } from "../src/content/situations/s72-cafe";
import { COUNTER_SEAT, counterDetails, counterShot, fitCounterView } from "../src/game/barista/framing";
import { baristaPieceLine } from "../src/game/barista/menu";
import { BaristaServing, CUP_AT, CUP_SERVED, CounterProps, disposeBaristaProps, makeServing } from "../src/game/barista/props";
import { resetBaristaUi, useBarista } from "../src/game/barista/store";
import { getInterior } from "../src/game/world/interiors";
import { talkRoomAnchors } from "../src/game/world/talkNatural";
import { BaristaOverlay } from "../src/ui/Barista";

vi.mock("../src/game/barista/store", async (load) => {
  const store = await load<typeof import("../src/game/barista/store")>();
  return { ...store, useBarista: Object.assign(() => store.useBarista.getState(), store.useBarista) };
});

it("shows the complete bilingual transcript only after revealing either back-to-back order", () => {
  try {
    for (const order of BARISTA_ORDERS.slice(4)) {
      const hiddenOrder = order.pieces.map((piece) => baristaPieceLine(cafe, piece, order.gender));
      useBarista.setState({ hiddenOrder, revealed: false });
      expect(renderToStaticMarkup(createElement(BaristaOverlay, { touch: true }))).not.toContain("barista-order-text");
      useBarista.setState({ revealed: true });
      const html = renderToStaticMarkup(createElement(BaristaOverlay, { touch: true }));
      const rows = html.match(/<li data-line=.*?<\/li>/g) ?? [];
      expect(rows).toHaveLength(hiddenOrder.length);
      rows.forEach((row, i) => {
        const { en, nat } = hiddenOrder[i].sentence;
        expect(row).toContain(renderToStaticMarkup(createElement("span", { lang: "en" }, en)));
        expect(row).toContain(renderToStaticMarkup(createElement("small", { lang: "lt" }, nat)));
      });
    }
  } finally {
    resetBaristaUi();
  }
});

function meshBudget(root: Object3D) {
  let meshes = 0, triangles = 0;
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry;
    const instances = object instanceof InstancedMesh ? object.count : 1;
    meshes++;
    triangles += (geometry.index?.count ?? geometry.getAttribute("position").count) / 3 * instances;
  });
  return { meshes, triangles };
}

function recordingCanvas() {
  const text: { value: string; left: number; right: number; baseline: number; color: string }[] = [];
  const draw = () => {};
  const gradient = () => ({ addColorStop: draw });
  const ctx = new Proxy({
    font: "", textAlign: "left", fillStyle: "", createLinearGradient: gradient, createRadialGradient: gradient,
    measureText(value: string) {
      const size = Number(this.font.match(/(\d+(?:\.\d+)?)px/)?.[1] ?? 16);
      return { width: value.length * size * 0.58 };
    },
    fillText(value: string, x: number, baseline: number, maxWidth = Infinity) {
      const width = Math.min(maxWidth, this.measureText(value).width);
      const left = this.textAlign === "right" ? x - width : this.textAlign === "center" ? x - width / 2 : x;
      text.push({ value, left, right: left + width, baseline, color: this.fillStyle });
    },
  }, { get: (target, key) => Reflect.get(target, key) ?? draw });
  return { width: 0, height: 0, getContext: () => ctx, text };
}

it("fits the café chalk copy inside both maps and keeps the counter targets and room budgets", () => {
  vi.stubGlobal("document", { createElement: recordingCanvas });
  let props: CounterProps | undefined;
  try {
    props = new CounterProps();
    const windows = props.root.getObjectsByProperty("name", "barista-shop-windows");
    expect(windows).toHaveLength(1);
    const wall = windows[0] as Mesh;
    expect(wall).toBeInstanceOf(Mesh);
    expect(wall.material).toBeInstanceOf(MeshLambertMaterial);
    expect(wall.material).toMatchObject({ transparent: false, opacity: 1, side: FrontSide, vertexColors: true });
    expect(meshBudget(wall).meshes).toBe(1);
    expect(meshBudget(wall).triangles).toBeLessThanOrEqual(272);

    const shift = meshBudget(props.root);
    expect(shift.meshes).toBeLessThanOrEqual(33);
    expect(shift.triangles).toBeLessThanOrEqual(3_314);

    const desktop = new CounterProps(true);
    try {
      expect(meshBudget(desktop.root).meshes).toBeLessThanOrEqual(33);
      expect(meshBudget(desktop.root).triangles).toBeLessThanOrEqual(3_314);
      expect((desktop.root.getObjectByName("barista-case-glaze") as Mesh).material)
        .toMatchObject({ vertexColors: true, roughness: 0.25 });
    } finally {
      disposeBaristaProps(desktop.root);
    }

    const room = getInterior("sunny-cup")!;
    const budget = meshBudget(room.group);
    expect(budget.meshes).toBeLessThanOrEqual(11);
    expect(budget.triangles).toBeLessThanOrEqual(2_074);
    const idleCounter = room.group.getObjectByName("sunny-cup-counter-props")!;
    expect(meshBudget(idleCounter).meshes).toBeLessThanOrEqual(3);
    expect(meshBudget(idleCounter).triangles).toBeLessThanOrEqual(368);
    for (const root of [idleCounter, props.root]) {
      const food = root.getObjectByName("barista-case-pastries") as Mesh;
      const glass = root.getObjectByName("barista-case-glass") as Mesh;
      expect(food.material).toMatchObject({ vertexColors: true, transparent: false });
      expect(glass.material).toMatchObject({ transparent: true, depthWrite: false, forceSinglePass: true });
      glass.geometry.computeBoundingBox();
      expect(glass.geometry.boundingBox!.min.y).toBeCloseTo(0.0435, 4);
      expect(meshBudget(food).meshes + meshBudget(glass).meshes).toBe(2);
    }
    const anchors = talkRoomAnchors(room.id, room.group);
    expect(anchors.menu?.toArray()).toEqual([-3.6, 2.75, -5.8]);
    expect(anchors.handoff?.toArray()).toEqual([-1.2, 1.08, -3.2]);
    expect(room.npcs.find((n) => n.npc === "mia")).toMatchObject({ x: -0.15, z: -4.2, ax: -0.15, az: -2.05 });
    for (const [cx, title, longest, price, rows, height] of [
      [-3.6, "SUNNY CUP · DRINKS", "Tea (black, green, mint, chamomile)", "$3.00", 10, 700],
      [0.9, "FOOD", "Muffin (blueberry, chocolate)", "$3.50", 6, 640],
    ] as const) {
      const panel = room.group.children.find((obj) => obj instanceof Mesh && obj.position.x === cx && obj.position.y === 2.75) as Mesh;
      const bounds = new Box3().setFromObject(panel);
      expect(bounds.min.y).toBeCloseTo(cx === -3.6 ? 1.39 : 1.75);
      expect(bounds.max.y).toBeCloseTo(cx === -3.6 ? 4.35 : 3.75);
      const map = (panel.material as MeshBasicMaterial).map!.image as ReturnType<typeof recordingCanvas>;
      expect([map.width, map.height]).toEqual([1024, height]);
      expect(map.text[0]).toMatchObject({ value: title, color: "#edc66f" });
      const prices = map.text.filter((run) => /^[+$]/.test(run.value));
      expect(prices).toHaveLength(rows);
      for (const cost of prices) {
        const item = map.text.find((run) => run !== cost && run.baseline === cost.baseline)!;
        expect(item.color).toBe("#fff3dc");
        expect(cost.color).toBe(item.color);
        expect(item.left).toBe(56);
        expect(item.right + 28).toBeLessThanOrEqual(cost.left);
        expect(cost.right).toBe(map.width - 56);
        expect(cost.baseline).toBeLessThanOrEqual((cx === -3.6 ? height * (1 - (0.20 + 0.24) / 3.2) : height * 0.9) - 28);
      }
      const name = map.text.find((run) => run.value === longest)!;
      expect(prices.find((run) => run.baseline === name.baseline)?.value).toBe(price);
    }
  } finally {
    try {
      if (props) disposeBaristaProps(props.root);
    } finally {
      vi.unstubAllGlobals();
    }
  }
});

it("bakes the recessed brew bay, brow and uninterrupted drip tray into one machine mesh", () => {
  vi.stubGlobal("document", { createElement: recordingCanvas });
  const props = new CounterProps();
  try {
    props.root.updateMatrixWorld(true);
    const machine = props.root.getObjectByName("barista-espresso-machine")!;
    expect(meshBudget(machine)).toEqual({ meshes: 1, triangles: 1212 });
    const [mesh] = machine.children as Mesh[];
    const colors = mesh.geometry.attributes.color;
    expect(mesh.material).toBeInstanceOf(MeshStandardMaterial);
    expect(mesh.material).toMatchObject({ vertexColors: true });
    expect(mesh.castShadow).toBe(false);
    const sample = (from: Vector3Tuple, to: Vector3Tuple) => {
      const eye = machine.localToWorld(new Vector3(...from));
      const direction = machine.localToWorld(new Vector3(...to)).sub(eye).normalize();
      const [hit] = new Raycaster(eye, direction).intersectObject(mesh);
      return { color: new Color().fromBufferAttribute(colors, hit.face!.a).getHexString(), point: machine.worldToLocal(hit.point) };
    };
    const recess = sample([0, 0.34, -0.6], [0, 0.34, 0]);
    expect(recess.color).toBe("26564e");
    expect(recess.point.z).toBeCloseTo(-0.063);
    expect(sample([0.62, 0.63, -0.6], [0.62, 0.63, 0]).color).toBe("b6c9c1");
    expect(sample([0.192, 0.5, -0.6], [0.192, 0.5, 0]).color).toBe("b6c9c1");
    const handle = sample([0.39, 0.48, -0.6], [0.39, 0.48, 0]);
    expect(handle.color).toBe("243b39");
    expect(handle.point.z).toBeLessThan(-0.47);
    for (const x of [-0.32, 0.31]) {
      const tray = sample([x, 0.3, -0.27], [x, 0, -0.27]);
      expect(tray.color).toBe("e0e6d8");
      expect(tray.point.y).toBeCloseTo(0.13);
    }
  } finally {
    disposeBaristaProps(props.root);
    vi.unstubAllGlobals();
  }
});

const latte = { drink: "latte", size: "medium", milk: "whole", dine: "here", extras: [] };
const camera = counterShot(new Vector3(-1.2, 0, -4.2), 1.75).pos;

it("keeps the deeper silver collar and swung walnut grip visible from the shift camera", () => {
  vi.stubGlobal("document", { createElement: recordingCanvas });
  const props = new CounterProps();
  try {
    props.root.updateMatrixWorld(true);
    const machine = props.root.getObjectByName("barista-espresso-machine")!;
    const [mesh] = machine.children as Mesh[];
    const { position, color } = mesh.geometry.attributes;
    const yaw = 35 * Math.PI / 180;
    const collar = new Box3(), grip = new Box3();
    const point = new Vector3(), tint = new Color(), up = new Vector3(0, 1, 0);
    for (let i = 0; i < position.count; i++) {
      const hex = tint.fromBufferAttribute(color, i).getHex();
      if (hex === 0xd5deda) collar.expandByPoint(point.fromBufferAttribute(position, i));
      if (hex === 0xac683d) grip.expandByPoint(point.fromBufferAttribute(position, i).applyAxisAngle(up, -yaw));
    }
    expect(collar.getSize(point).y).toBeCloseTo(0.14, 5);
    expect(collar.getCenter(point).x).toBeCloseTo(-0.32);
    const gripSize = grip.getSize(point);
    expect(gripSize.x).toBeCloseTo(0.078, 5);
    expect(gripSize.y).toBeCloseTo(0.09, 5);
    expect(gripSize.z).toBeCloseTo(0.42, 5);
    const cameraHit = (target: Vector3) => {
      const toward = machine.localToWorld(target).sub(camera).normalize();
      const [hit] = new Raycaster(camera, toward).intersectObject(mesh);
      return tint.fromBufferAttribute(color, hit.face!.a).getHex();
    };
    expect(cameraHit(collar.getCenter(point))).toBe(0xd5deda);
    const tip = grip.getCenter(point).setZ(grip.min.z + 0.04).applyAxisAngle(up, yaw);
    expect(cameraHit(tip)).toBe(0xac683d);
  } finally {
    disposeBaristaProps(props.root);
    vi.unstubAllGlobals();
  }
});

describe("barista serving meshes", () => {
  it.each([
    ["latte", "whole", "fff0ce"],
    ["americano", "none", "4a291d"],
    ["hot_chocolate", undefined, "824a31"],
  ])("shows the %s surface through the mug opening from the counter camera", (drink, milk, hex) => {
    const serving = makeServing({ ...latte, drink, milk });
    serving.updateMatrixWorld(true);
    expect(serving.getObjectByName("barista-cup-handle")).toBeDefined();
    expect(serving.getObjectByName("barista-saucer")).toBeDefined();
    const fill = serving.getObjectByName("barista-cup-fill") as Mesh<never, MeshStandardMaterial>;
    const toward = fill.localToWorld(new Vector3(0, 0.5, 0)).sub(camera).normalize();
    const [hit] = new Raycaster(camera, toward).intersectObject(serving).filter(({ object }) => !!object.parent?.visible);
    expect(hit?.object).toBe(fill);
    expect(fill.material.color.getHexString()).toBe(hex);
  });

  it("uses a lid over the paper cup and shows ice inside the clear cup", () => {
    const paper = makeServing({ ...latte, dine: "togo" });
    expect(paper.getObjectByName("barista-lid-edge")).toBeDefined();
    expect(paper.getObjectByName("barista-cup-lid")).toBeDefined();
    expect(paper.getObjectByName("barista-cup-fill")?.visible).toBe(true);
    expect(paper.getObjectByName("barista-saucer")).toBeUndefined();

    const cold = makeServing({ ...latte, extras: ["iced"] });
    const glass = cold.getObjectByName("barista-cup-wall") as Mesh<never, MeshStandardMaterial>;
    expect(glass.material.transparent).toBe(true);
    expect(glass.material.opacity).toBeLessThan(0.5);
    const pieces = cold.getObjectsByProperty("name", "barista-ice");
    expect(pieces).toHaveLength(3);
    expect(pieces.every((ice) => new Box3().setFromObject(ice).max.y < new Box3().setFromObject(glass).max.y)).toBe(true);
    expect(cold.getObjectByName("barista-saucer")).toBeDefined();
  });

  it("changes the actual height and diameter between small, medium and large", () => {
    const [small, medium, large] = ["small", "medium", "large"].map((size) =>
      new Box3().setFromObject(makeServing({ ...latte, size })).getSize(new Vector3()));
    for (const axis of ["x", "y", "z"] as const) {
      expect(medium[axis] / small[axis]).toBeGreaterThan(1.2);
      expect(large[axis] / medium[axis]).toBeGreaterThan(1.2);
    }
  });
});

it("retargets the same fill, ice and lid through rapid ingredient reversals", () => {
  const serving = new BaristaServing(true);
  serving.retarget({ drink: "latte", extras: [] });
  const fill = serving.getObjectByName("barista-cup-fill") as Mesh<never, MeshStandardMaterial>;
  serving.update(0.17);
  const partial = fill.scale.y;
  expect(partial).toBeGreaterThan(0.02);
  serving.retarget({ ...latte, milk: "oat", extras: ["iced"], dine: "togo" });
  serving.update(0.075);
  const from = fill.material.color.clone();
  const lid = serving.getObjectByName("barista-cup-lid")!;
  const ice = serving.getObjectByName("barista-ice")!;
  expect(lid.visible).toBe(true);
  expect(ice.parent?.visible).toBe(true);
  serving.retarget({ ...latte, milk: "almond" });
  expect(fill.material.color).toEqual(from);
  serving.update(0.025);
  serving.retarget({ ...latte, milk: "whole", extras: ["iced"], dine: "togo" });
  serving.update(0.22);
  expect(fill.scale.y).toBeGreaterThan(partial);
  expect(fill.material.color.getHexString()).toBe("fff0ce");
  expect(serving.getObjectByName("barista-cup-fill")).toBe(fill);
  expect(serving.getObjectByName("barista-ice")).toBe(ice);
  expect(serving.getObjectByName("barista-cup-lid")).toBe(lid);
  expect(ice.parent?.scale.x).toBe(1);
  const landing = lid.position.y;
  serving.retarget({ ...latte, extras: ["iced"] });
  serving.update(0.03);
  expect(lid.position.y).toBeGreaterThan(landing);
  serving.retarget({ ...latte, milk: "oat" }, true);
  expect(lid.visible).toBe(false);
  expect(ice.parent?.visible).toBe(false);
  expect(fill.material.color.getHexString()).toBe("d3a36d");
  disposeBaristaProps(serving);
});

it("packs the existing pastry before handover and disposes only that serving", () => {
  const first = makeServing({ ...latte, dine: "togo", extras: ["croissant"] }, true);
  const pastry = first.getObjectByName("barista-served-pastry");
  expect(pastry).toBeInstanceOf(Mesh);
  expect(first.getObjectByName("barista-pastry-box")).toBeUndefined();
  first.pack(false);
  const lid = first.getObjectByName("barista-box-lid")!.parent!;
  const open = lid.rotation.x;
  first.update(0.12);
  expect(lid.rotation.x).toBeCloseTo(open);
  expect(first.getObjectByName("barista-served-pastry")).toBe(pastry);
  first.update(0.03);
  expect(pastry!.position.y).toBe(0);
  first.update(0.12);
  expect(lid.rotation.x).toBe(0);
  const next = makeServing({ ...latte, extras: ["croissant"] });
  const old = first.getObjectByName("barista-cup-fill") as Mesh;
  const fresh = next.getObjectByName("barista-cup-fill") as Mesh;
  const disposed = vi.fn(), untouched = vi.fn();
  old.geometry.addEventListener("dispose", disposed);
  fresh.geometry.addEventListener("dispose", untouched);
  disposeBaristaProps(first);
  expect(disposed).toHaveBeenCalledOnce();
  expect(untouched).not.toHaveBeenCalled();
  expect(fresh.visible).toBe(true);
  disposeBaristaProps(next);
});

it.each([[390, 664, 62, 388], [844, 390, 38, 280]])(
  "keeps the guest and a 30-pixel rim in the %i × %i reveal and handoff",
  (width, height, fov, freeBottom) => {
    const viewer = new PerspectiveCamera(fov, width / height);
    const shot = counterShot(new Vector3(-1.2, 0, -4.2), 1.7);
    viewer.position.copy(shot.pos);
    viewer.lookAt(shot.look);
    const pixels = (at: Vector3) => {
      const point = at.project(viewer);
      return { x: (1 + point.x) * width / 2, y: (1 - point.y) * height / 2 };
    };
    for (const pastry of [true, false]) {
      const serving = makeServing(pastry
        ? { drink: "americano", size: "large", milk: "none", dine: "togo", extras: ["croissant"] }
        : { ...latte, size: "small", milk: "oat", extras: ["iced"] });
      fitCounterView(viewer, width, height, freeBottom, counterDetails(1.80, 1.7, true, pastry), 0.75);
      const face = pixels(COUNTER_SEAT.clone().setY(1.80 * 0.91));
      expect(face.y).toBeGreaterThan(width > height ? 42 : 54);
      expect(face.y).toBeLessThan(freeBottom);
      for (const slide of [0, 0.38, 0.65, 1]) {
        serving.position.lerpVectors(CUP_AT, CUP_SERVED, slide);
        serving.updateMatrixWorld(true);
        const cup = serving.getObjectByName("barista-drink")!;
        const y = pastry ? 0.31 : 0.346;
        const a = pixels(cup.localToWorld(new Vector3(-0.145, y, 0)));
        const b = pixels(cup.localToWorld(new Vector3(0.145, y, 0)));
        expect(Math.abs(b.x - a.x), `rim at ${slide} with food ${pastry}`).toBeGreaterThanOrEqual(30);
        expect(Math.min(a.x, b.x)).toBeGreaterThan(0);
        expect(Math.max(a.x, b.x)).toBeLessThan(width);
        expect(Math.max(a.y, b.y)).toBeLessThan(freeBottom - 8);
        if (pastry) {
          const food = pixels(new Vector3(-0.37, 0.07, 0).add(serving.position));
          expect(food.x).toBeGreaterThan(0);
          expect(food.x).toBeLessThan(width);
          expect(food.y).toBeLessThan(freeBottom);
        }
      }
      disposeBaristaProps(serving);
    }
  });

it("fits the projected saucer, drag edge and open croissant box above the desktop tray", () => {
  const width = 1280, height = 800, trayTop = 395;
  const camera = new PerspectiveCamera(55, width / height);
  const shot = counterShot(new Vector3(-1.2, 0, -4.2), 1.7);
  camera.position.copy(shot.pos);
  camera.lookAt(shot.look);
  fitCounterView(camera, width, height, trayTop, counterDetails(1.75, 1.7));
  const screenY = (point: Vector3) => (1 - point.project(camera).y) * height / 2;
  const mug = makeServing({ ...latte, size: "large" });
  const order = makeServing({ drink: "americano", size: "large", milk: "none", dine: "togo", extras: ["croissant"] });
  expect(order.previewBox(true)).toBe(true);
  for (const serving of [mug, order]) {
    for (const progress of [0, 0.38, 1]) {
      serving.position.lerpVectors(CUP_AT, CUP_SERVED, progress);
      const bounds = new Box3().setFromObject(serving);
      for (const x of [bounds.min.x, bounds.max.x]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          expect(screenY(new Vector3(x, bounds.min.y, z))).toBeLessThanOrEqual(trayTop - 12);
        }
      }
      expect(screenY(serving.dragEdge(camera.position, new Vector3()))).toBeLessThanOrEqual(trayTop - 12);
    }
    disposeBaristaProps(serving);
  }
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Box3, Mesh, MeshStandardMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { BARISTA_ORDERS } from "../src/content/barista";
import { EDITION } from "../src/edition";
import { cafe } from "../src/content/situations/s72-cafe";
import { COUNTER_SEAT, MIA_INTRO, counterDetails, counterShot, fitCounterView, welcomeShot } from "../src/game/barista/framing";
import { baristaPieceLine } from "../src/game/barista/menu";
import { BaristaServing, CEIBA_PASTRY_TRAY, CUP_AT, CUP_SERVED, CounterProps, disposeBaristaProps, makeServing } from "../src/game/barista/props";
import { resetBaristaUi, useBarista } from "../src/game/barista/store";
import { BaristaOverlay } from "../src/ui/Barista";

vi.mock("../src/game/barista/store", async (load) => {
  const store = await load<typeof import("../src/game/barista/store")>();
  return { ...store, useBarista: Object.assign(() => store.useBarista.getState(), store.useBarista) };
});

it("keeps the welcome mentor’s face clear of the espresso machine", () => {
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ({ clearRect() {}, fillRect() {} }) }) });
  const props = new CounterProps();
  try {
    props.root.updateMatrixWorld(true);
    const machine = props.root.getObjectByName("barista-machine")!;
    const { pos } = welcomeShot();
    const face = MIA_INTRO.clone().add(new Vector3(0.09, 1.5, 0.15));
    const direction = face.clone().sub(pos);
    const ray = new Raycaster(pos, direction.clone().normalize(), 0, direction.length());
    expect(ray.intersectObject(machine, true)).toHaveLength(0);
  } finally {
    disposeBaristaProps(props.root);
    vi.unstubAllGlobals();
  }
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

const latte = { drink: "latte", size: "medium", milk: "whole", dine: "here", extras: [] };
const camera = counterShot(new Vector3(-1.2, 0, -4.2), 1.75).pos;

describe("barista serving meshes", () => {
  it.each([
    ["latte", "whole", "ead0a0"],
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
  expect(fill.material.color.getHexString()).toBe("ead0a0");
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

it("blends oat into the coffee for 220 ms while the ice settles on its own 160 ms clock", () => {
  const serving = new BaristaServing(false);
  serving.retarget({ ...latte, milk: "oat", extras: ["iced"] });
  const fill = serving.getObjectByName("barista-cup-fill") as Mesh<never, MeshStandardMaterial>;
  const ice = serving.getObjectByName("barista-ice")!.parent!;
  expect(fill.material.color.getHexString()).toBe("4a291d");
  expect(fill.material.vertexColors).toBe(true);
  expect(ice.visible).toBe(false);
  serving.update(0.08);
  expect(ice.scale.x).toBeCloseTo(0.5);
  expect(fill.material.color.getHexString()).not.toBe("4a291d");
  serving.update(0.08);
  expect(ice.scale.x).toBe(1);
  expect(fill.material.color.getHexString()).not.toBe("d3a36d");
  serving.update(0.06);
  expect(fill.material.color.getHexString()).toBe("d3a36d");
  disposeBaristaProps(serving);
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

it("keeps the serving edge and La Ceiba pastries above the measured desktop tray", () => {
  const width = 1280, height = 800, trayTop = 460.86;
  const camera = new PerspectiveCamera(55, width / height);
  const shot = counterShot(new Vector3(-1.2, 0, -4.2), 1.7);
  camera.position.copy(shot.pos);
  camera.lookAt(shot.look);
  fitCounterView(camera, width, height, trayTop, counterDetails(1.75, 1.7, false, false));
  const pixels = (point: Vector3) => {
    const projected = point.project(camera);
    return { x: (1 + projected.x) * width / 2, y: (1 - projected.y) * height / 2 };
  };
  const serving = makeServing({ ...latte, size: "large", milk: "oat", extras: ["iced"] });
  for (const slide of [0, 0.38, 1]) {
    serving.position.lerpVectors(CUP_AT, CUP_SERVED, slide);
    const edge = pixels(serving.dragEdge(camera.position, new Vector3()));
    expect(edge.y).toBeLessThanOrEqual(trayTop - 12);
  }
  if (EDITION.id === "es") {
    const { x, y, z } = CEIBA_PASTRY_TRAY;
    for (const offset of [-0.31, 0, 0.31]) {
      const pastry = pixels(new Vector3(x + offset, y + 0.07, z));
      expect(pastry.x).toBeGreaterThan(0);
      expect(pastry.x).toBeLessThan(width);
      expect(pastry.y).toBeGreaterThan(0);
      expect(pastry.y).toBeLessThanOrEqual(trayTop - 12);
    }
  }
  disposeBaristaProps(serving);
});

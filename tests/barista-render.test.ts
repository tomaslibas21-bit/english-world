import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Box3, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { BARISTA_ORDERS } from "../src/content/barista";
import { cafe } from "../src/content/situations/s72-cafe";
import { counterShot } from "../src/game/barista/framing";
import { baristaPieceLine } from "../src/game/barista/menu";
import { BaristaServing, disposeBaristaProps, makeServing } from "../src/game/barista/props";
import { resetBaristaUi, useBarista } from "../src/game/barista/store";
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

const latte = { drink: "latte", size: "medium", milk: "whole", dine: "here", extras: [] };
const camera = counterShot(new Vector3(-1.2, 0, -4.2), 1.75).pos;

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
  first.update(0.15);
  expect(lid.rotation.x).toBeCloseTo(open);
  expect(pastry!.position.y).toBe(0);
  first.update(0.10);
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

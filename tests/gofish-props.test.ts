import { Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from "three";
import { expect, it, vi } from "vitest";
import { DINING, diningShot } from "../src/game/gofish/framing";
import { PAIR_LAND, PAIR_SHOW, TableCards, goFishPicture } from "../src/game/gofish/props";
import { townCanvasDocument } from "../tools/town-canvas-stub";

it("fills the desktop atlas with the hand artwork and keeps phone art in the overlay", () => {
  const drawImage = vi.fn();
  const document = townCanvasDocument();
  const ctx = document.createElement().getContext();
  const images: TestImage[] = [];
  class TestImage {
    src = "";
    naturalWidth = 100;
    naturalHeight = 100;
    onload?: () => void;
    constructor() { images.push(this); }
  }
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => Object.assign(ctx, { drawImage }) }) });
  vi.stubGlobal("Image", TestImage);
  const desktop = new TableCards(0);
  const phone = new TableCards(0, true);
  try {
    expect(images).toHaveLength(10);
    expect(phone.root.children).toHaveLength(3);
    const mate = images.find(({ src }) => src === goFishPicture("strawberry"))!;
    mate.onload!();
    expect(drawImage).toHaveBeenCalledExactlyOnceWith(mate, 6.5, 6.5, 83, 83);
    const moving = desktop.root.children[1] as Mesh;
    expect((moving.material as MeshBasicMaterial).map!.version).toBe(2);
  } finally {
    desktop.dispose();
    phone.dispose();
    vi.unstubAllGlobals();
  }
  images[0].onload!();
  expect(drawImage).toHaveBeenCalledTimes(1);
});

it("holds the illustrated faces at desktop reveal size and shrinks them only during the settle", () => {
  const width = 1280, height = 800;
  const camera = new PerspectiveCamera(50, width / height);
  const { pos, look } = diningShot();
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.updateMatrixWorld();
  const cards = new TableCards(0);
  const moving = cards.root.children[1] as Mesh;
  const mate = cards.root.children[3] as Mesh;
  const projectedWidth = (mesh: Mesh) => {
    mesh.updateWorldMatrix(true, false);
    const vertices = mesh.geometry.getAttribute("position");
    const xs = Array.from({ length: 4 }, (_, i) => {
      const p = new Vector3().fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
      expect(p.y).toBeGreaterThan(DINING.surface + 0.003);
      return p.project(camera).x;
    });
    return (Math.max(...xs) - Math.min(...xs)) * width / 2;
  };
  try {
    cards.showMate("learner", "strawberry");
    cards.fitReveal(camera, width);
    expect(moving.visible).toBe(false);
    expect(mate.visible).toBe(true);
    expect(projectedWidth(mate)).toBeGreaterThanOrEqual(48);
    const waiting = mate.position.clone();
    cards.slide("nora", "learner", 0, "strawberry", 0.38, true);
    cards.fitReveal(camera, width);
    expect(projectedWidth(moving)).toBeGreaterThanOrEqual(48);
    expect(projectedWidth(mate)).toBeGreaterThanOrEqual(48);
    cards.update(0.38, false);
    expect(mate.position).toEqual(waiting);
    cards.showPair("learner", "strawberry", 0, false);
    expect(mate.visible).toBe(false);
    expect(moving.geometry.getAttribute("position").count).toBe(8);
    expect(projectedWidth(moving)).toBeGreaterThanOrEqual(48);
    const shown = moving.position.clone();
    cards.update(0.7, false);
    expect(moving.position).toEqual(shown);
    cards.collectPair();
    cards.update(PAIR_SHOW, false);
    expect(moving.position).toEqual(shown);
    cards.update(PAIR_LAND, false);
    expect(moving.position).not.toEqual(shown);
    expect(moving.scale.x).toBeCloseTo(1);
  } finally {
    cards.dispose();
  }
});

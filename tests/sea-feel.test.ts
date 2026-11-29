import { Matrix4, PerspectiveCamera, TubeGeometry, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { boardFaces, boardId, FACE_SIZES, projectFace } from "../src/game/kit/boardFaces";
import { loadPhrasePool } from "../src/game/road/phrasePool";
import { SeaBoat } from "../src/game/sea/boat";
import { SEA_BOARD_DROP, SEA_BOARD_REST, SEA_ROPE_RADIUS, SeaGate, seaBoardLanding, seaBoardRope } from "../src/game/sea/buoys";
import { CRUISE_SPEED, LANE_WIDTH } from "../src/game/sea/course";

const makeBoat = () => new SeaBoat(0, 0, Math.PI, CRUISE_SPEED);

describe("sea lane changes", () => {
  it.each([20, 30, 60])("commits a brief tap to one lane at %s fps", (fps) => {
    const boat = makeBoat(), dt = 1 / fps;
    let arrival: number | undefined;
    for (let frame = 0; frame < 2 * fps; frame++) {
      const { x, lateral, lateralAcceleration } = boat;
      boat.drive(dt, frame === 0 ? -1 : 0, 0);
      if (Math.abs(boat.x + LANE_WIDTH) <= 0.3) arrival ??= (frame + 1) * dt;
      expect(boat.x).toBeLessThanOrEqual(x + 1e-9);
      expect(boat.x).toBeGreaterThanOrEqual(-LANE_WIDTH - 1e-9);
      expect(Math.abs(boat.lateral - lateral) / dt).toBeLessThanOrEqual(80 + 1e-8);
      expect(Math.abs(boat.lateralAcceleration - lateralAcceleration) / dt).toBeLessThanOrEqual(4800);
      expect(boat.heading).toBeGreaterThanOrEqual(Math.PI - 1e-9);
      expect(boat.bank).toBeGreaterThanOrEqual(-1e-9);
    }
    expect(arrival).toBeLessThanOrEqual(0.6 + 1e-9);
    expect(boat.x).toBeCloseTo(-LANE_WIDTH, 6);
    expect(boat.lane).toBe(0);
  });

  it("continues across the middle on a held stick with the road's hysteresis", () => {
    const boat = makeBoat(), dt = 1 / 60;
    boat.steer(0);
    for (let i = 0; i < 72; i++) boat.drive(dt, 0, 0);
    for (let i = 0; i < 108; i++) {
      const x = boat.x;
      // Once engaged, a small drop below the engage threshold keeps the stick held.
      boat.drive(dt, i === 0 ? 0.4 : i < 72 ? 0.24 : 0, 0);
      expect(boat.x).toBeGreaterThanOrEqual(x - 1e-9);
      expect(boat.x).toBeLessThanOrEqual(LANE_WIDTH + 1e-9);
    }
    expect(boat.x).toBeCloseTo(LANE_WIDTH, 5);
    expect(boat.lane).toBe(2);
  });

  it("retargets a keyboard-length press during the glide without a velocity or acceleration reset", () => {
    const boat = makeBoat(), dt = 1 / 60;
    boat.nudge(-1);
    for (let i = 0; i < 13; i++) boat.drive(dt, 0, 0);
    const { x, lateral, lateralAcceleration, bank } = boat;
    boat.nudge(1);
    boat.drive(0, 0, 0);
    expect(boat).toMatchObject({ x, lateral, lateralAcceleration, bank });
    expect(lateral).toBeLessThan(0);
    for (let i = 0; i < 120; i++) {
      const v = boat.lateral, a = boat.lateralAcceleration;
      boat.drive(dt, 0, 0);
      expect(Math.abs(boat.lateral - v)).toBeLessThanOrEqual(80 * dt + 1e-8);
      expect(Math.abs(boat.lateralAcceleration - a)).toBeLessThanOrEqual(4800 * dt);
      expect(boat.x).toBeGreaterThanOrEqual(-LANE_WIDTH);
      expect(boat.x).toBeLessThanOrEqual(0.05);
      expect(boat.bank * boat.lateral).toBeLessThanOrEqual(0);
    }
    expect(boat.x).toBeCloseTo(0, 6);
  });

  it.each([20, 30, 60])("eases a reversal and turns the bow with the new tap at %s fps", (fps) => {
    const boat = makeBoat(), dt = 1 / fps;
    boat.nudge(-1);
    for (let i = 0; i < fps; i++) boat.drive(dt, 0, 0);
    boat.nudge(1);
    let turned: number | undefined, maxChange = 0;
    for (let i = 0; i < 2 * fps; i++) {
      const acceleration = boat.lateralAcceleration;
      boat.drive(dt, 0, 0);
      maxChange = Math.max(maxChange, Math.abs(boat.lateralAcceleration - acceleration));
      if (boat.heading < Math.PI - 0.005) turned ??= (i + 1) * dt;
      expect(boat.x).toBeGreaterThanOrEqual(-LANE_WIDTH);
      expect(boat.x).toBeLessThanOrEqual(1e-8);
    }
    expect(turned).toBeLessThanOrEqual(0.1);
    expect(maxChange).toBeLessThanOrEqual(80 * (1 - Math.exp(-24 * dt)) + 1e-6);
    expect(boat.x).toBeCloseTo(0, 6);
    process.stdout.write(`Sea reversal ${fps} Hz: bow turns in ${turned!.toFixed(3)} s, max lateral acceleration change ${maxChange.toFixed(2)} m/s², overshoot 0\n`);
  });
});

describe("sea board landing and rope", () => {
  it("shows the text on its board from the first falling frame and hides legacy card copies", () => {
    vi.stubGlobal("HTMLButtonElement", class {});
    const labels = boardFaces.sea, id = boardId();
    const camera = new PerspectiveCamera(60, 390 / 844);
    const board = { style: {} } as HTMLElement, card = { style: {} } as HTMLElement;
    const face = { lane: 0, world: new Matrix4(), opacity: 1 };
    const render = (z: number) => {
      face.world.makeTranslation(0, 0, z);
      labels.draw(camera, 390, 844, id, [face]);
    };
    camera.updateMatrixWorld(true);
    labels.register(id, 0, board);
    labels.register(id, 0, card, "card");
    labels.setCardRect(id, 0, { left: 20, top: 100, width: 116, height: 56 });
    try {
      render(-45);
      expect(board.style.opacity).toBe("1");
      expect(card.style.visibility).toBe("hidden");
      render(-56);
      expect(board.style.opacity).toBe("1");
      expect(card.style.visibility).toBe("hidden");
      render(-33);
      expect(board.style.opacity).toBe("1");
      expect(card.style.visibility).toBe("hidden");
    } finally {
      labels.register(id, 0, null);
      labels.register(id, 0, null, "card");
      vi.unstubAllGlobals();
    }
  });

  it("drops all three boards once with a flat contact and a still half second", () => {
    const gate = new SeaGate(0, {} as ConstructorParameters<typeof SeaGate>[1], 0, 0);
    const dt = 1 / 600;
    try {
      gate.pose(9.9, 39, 1, dt);
      expect(gate.faces()).toHaveLength(0);
      gate.pose(10, 25, 1, dt);
      const y = () => gate.mesh.children.slice(1).map((board) => board.position.y + gate.mesh.position.y);
      const { settledY } = gate.debugLanding();
      const initial = y();
      let previous = initial;
      for (let frame = 1; frame <= Math.round((SEA_BOARD_DROP + SEA_BOARD_REST) / dt); frame++) {
        gate.pose(10 + frame * dt, 25, 1, dt);
        const current = y();
        current.forEach((height, lane) => {
          expect(height).toBeLessThanOrEqual(previous[lane] + 1e-12);
          expect(height).toBeGreaterThanOrEqual(settledY);
          if (frame * dt >= SEA_BOARD_DROP) expect(height).toBeCloseTo(settledY, 12);
        });
        previous = current;
      }
      expect(initial[0] - settledY).toBeGreaterThan(3.5);
      const start = SEA_BOARD_DROP + SEA_BOARD_REST, epsilon = 1e-5;
      expect(seaBoardLanding(start)).toEqual({ lift: 0, swell: 0 });
      expect(seaBoardLanding(start + epsilon).swell / epsilon).toBeLessThan(0.001);
      expect(seaBoardLanding(start + 1.2).swell).toBeCloseTo(1);
    } finally { gate.dispose(); }
  });

  it.each([[375, 667], [390, 844], [844, 390], [1280, 800]])("keeps the whole longest-phrase label clear at %ix%i", async (w, h) => {
    const { phrases = [] } = await loadPhrasePool();
    const longest = phrases.reduce((a, b) => a.f.length >= b.f.length ? a : b);
    const gate = new SeaGate(0, { word: { en: longest.f, lt: longest.p, situation: "" },
      phrase: longest, options: [longest.f, longest.f, longest.f], right: 1 }, 0, 0);
    const tube = new TubeGeometry(seaBoardRope(), 8, SEA_ROPE_RADIUS, 5);
    const camera = new PerspectiveCamera(w < h ? 67 : 50, w / h, 0.1, 200);
    const viewProjection = new Matrix4();
    const point = new Vector3();
    try {
      expect(longest.f.length).toBeGreaterThan(34);
      expect(seaBoardRope().getPoint(0.5).y - SEA_ROPE_RADIUS).toBeGreaterThan(FACE_SIZES.sea[1] / 2);
      gate.pose(10, 24);
      gate.pose(12, 24);
      for (const x of [-7, 0, 7]) {
        camera.position.set(x, 5, 27);
        camera.lookAt(0, 2, 0);
        camera.rotateZ(0.8 * Math.PI / 180);
        camera.updateMatrixWorld(true);
        viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const face = gate.faces()[1];
        const { points: [a, b] } = projectFace("sea", face, viewProjection, w, h)!;
        const vertices = tube.getAttribute("position");
        for (let i = 0; i < vertices.count; i++) {
          point.fromBufferAttribute(vertices, i).applyMatrix4(face.world).project(camera);
          const px = (1 + point.x) * w / 2, py = (1 - point.y) * h / 2;
          const textTop = a.y + (b.y - a.y) * (px - a.x) / (b.x - a.x);
          expect(textTop - py).toBeGreaterThan(0);
        }
      }
    } finally {
      tube.dispose();
      gate.dispose();
    }
  });
});

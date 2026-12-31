import * as THREE from "three";
import { expect, it, vi } from "vitest";
import { Inside } from "../src/game/real/rooms/inside";
import { ROOMS } from "../src/game/real/rooms";
import type { RoomStage } from "../src/game/real/rooms/room";
import type { Hero } from "../src/game/real/hero";
import { GAMES } from "../src/game/real/games";
import { Folk } from "../src/game/real/folk";

vi.mock("../src/game/real/rooms/room", () => ({ PLANS: {}, breath: async () => {} }));
vi.mock("../src/game/real/rooms/talkers", () => ({
  expectTalkers() {}, Talkers: class { async make() {} dispose() {} },
}));
vi.mock("../src/game/real/folk", () => ({ Folk: { load: vi.fn(async () => ({ group: new THREE.Group(), dispose() {} })) } }));
vi.mock("../src/game/real/rooms/pads", () => ({ Pads: class { mesh = new THREE.Group(); dispose() {} } }));
vi.mock("../src/game/real/games/marks", () => ({ marks() {} }));
vi.mock("../src/game/real/attend", () => ({ Attention: class {}, roomSights: () => [], roomDesks: () => [] }));

function room(id: string) {
  return { id, scene: new THREE.Scene(), spec: { people: [] }, set: { solids: [] }, plan: { npcs: [] }, people: {}, settle() {}, dispose: vi.fn() } as unknown as RoomStage;
}
function setup() {
  const x = new Inside({ getContext: () => ({ isContextLost: () => false }) } as unknown as THREE.WebGLRenderer, "phone", "", { root: new THREE.Group() } as Hero, undefined, { value: 0 });
  const make = vi.spyOn(x as unknown as { make(id: string): Promise<RoomStage> }, "make").mockImplementation(async id => room(id));
  return { x, make };
}

it("the last door wins even if the first finishes later", async () => {
  const { x, make } = setup(), old = room("airport");
  let finish!: (r: RoomStage) => void;
  make.mockReturnValueOnce(new Promise<RoomStage>(ok => { finish = ok; }));
  const first = x.prepare(old.id);
  await x.prepare("gym");
  finish(old);
  await first;
  expect(x.room?.id).toBe("gym");
  expect(old.dispose).toHaveBeenCalledOnce();
  expect(x.failed.size).toBe(0);
  x.dispose();
});

it("drops a half-built room if the people fail and allows a second visit", async () => {
  const { x, make } = setup(), broken = room("hotel");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  make.mockResolvedValueOnce(broken);
  vi.mocked(Folk.load).mockRejectedValueOnce(Error("offline"));
  expect(await x.prepare("hotel")).toBe(false);
  expect(broken.dispose).toHaveBeenCalledOnce();
  x.leave();
  expect(await x.prepare("hotel")).toBe(true);
  x.dispose();
  warn.mockRestore();
});

it("releases a stalled room and disposes a late result", async () => {
  vi.useFakeTimers();
  try {
    const { x, make } = setup(), late = room("bank");
    let finish!: (r: RoomStage) => void;
    make.mockReturnValueOnce(new Promise<RoomStage>(ok => { finish = ok; }));
    const first = x.prepare(late.id);
    await vi.advanceTimersByTimeAsync(61000);
    expect(x.failed.has(late.id)).toBe(true);
    expect(await first).toBe(false);
    finish(late);
    await vi.advanceTimersByTimeAsync(0);
    expect(late.dispose).toHaveBeenCalledOnce();
    expect(x.room).toBeNull();
    x.dispose();
  } finally { vi.useRealTimers(); }
});

it("ten circuits of the 26 doors leave no room in use", async () => {
  const { x, make } = setup();
  const ids = Object.keys(ROOMS);
  expect(ids.length).toBe(26);
  for (let i = 0; i < 10; i++) for (const id of ids) {
    expect(await x.prepare(id)).toBe(true);
    expect(x.room?.id).toBe(id);
    x.leave();
  }
  x.dispose();
  for (const call of make.mock.results) expect((await call.value).dispose).toHaveBeenCalledOnce();
});

it("a failed game releases its scene and can be offered again", async () => {
  const { x } = setup();
  await x.prepare("gym");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const scene = { ready: Promise.reject(Error("broken")), enter() {}, leave() {}, dispose: vi.fn(), update() {} };
  const make = vi.spyOn(GAMES.gym, "make").mockResolvedValueOnce(scene).mockResolvedValueOnce({ ...scene, ready: Promise.resolve(), dispose() {} });
  x.call("gym");
  await new Promise(ok => setTimeout(ok, 0));
  expect(scene.dispose).toHaveBeenCalledOnce();
  x.leave();
  x.call("gym");
  expect(make).toHaveBeenCalledTimes(2);
  x.dispose();
  make.mockRestore();
  warn.mockRestore();
});

it("releases a pending game before its first guest arrives", async () => {
  const { x } = setup();
  await x.prepare("gym");
  let done!: () => void;
  const scene = { ready: new Promise<void>(ok => { done = ok; }), enter() {}, leave() {}, dispose: vi.fn(), update() {} };
  const make = vi.spyOn(GAMES.gym, "make").mockResolvedValueOnce(scene);
  x.call("gym");
  await Promise.resolve();
  x.dispose();
  expect(scene.dispose).toHaveBeenCalledOnce();
  done();
  await new Promise(ok => setTimeout(ok, 0));
  expect(scene.dispose).toHaveBeenCalledOnce();
  make.mockRestore();
});

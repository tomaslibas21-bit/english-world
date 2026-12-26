import { afterEach, expect, it, vi } from "vitest";
import { cinematic, type TownView } from "../src/game/real/cinematic";
import { begin } from "../src/game/real/early";
import { dress } from "../src/game/real/ui/look";
import { forget } from "../src/game/real/shaders/prewarm";
import { Unwanted } from "../src/game/real/turns";

vi.mock("../src/game/real/ui/look", () => ({ dress: vi.fn(() => vi.fn()) }));
vi.mock("../src/game/real/shaders/prewarm", () => ({ prewarm: vi.fn(), forget: vi.fn() }));
vi.mock("../src/game/real/early", () => ({
  supported: () => true, thrifty() {}, begun: () => null, begin: vi.fn(),
  early() {}, letGo() {}, stands() {}, whole() {},
}));
vi.mock("../src/state/store", () => ({ useStore: { getState: () => ({ settings: {} }) } }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});
function setup(lost: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const c = new EventTarget(), remove = vi.spyOn(c, "removeEventListener");
  const owner = new AbortController();
  const T = { renderer: { domElement: c, getContext: () => ({ isContextLost: () => lost }) },
    player() {}, flight: () => null, place: () => null, signal: owner.signal } as unknown as TownView;
  return { c, owner, T, remove };
}

it("leaves a lost context without waiting for a restore that never comes", async () => {
  const { c, owner, T, remove } = setup(true);
  const started = cinematic(T);
  c.dispatchEvent(new Event("webglcontextlost"));
  owner.abort();
  await expect(started).rejects.toBeInstanceOf(Unwanted);
  expect(begin).not.toHaveBeenCalled();
  expect(remove.mock.calls.map(([name]) => name).sort()).toEqual(["webglcontextlost", "webglcontextrestored"]);
  expect(vi.mocked(dress).mock.results[0].value).toHaveBeenCalledOnce();
  expect(forget).toHaveBeenCalledOnce();
});

it("drops the title work and the page listeners if building fails", async () => {
  const { T, owner, remove } = setup(false), drop = vi.fn();
  const start = () => Promise.resolve();
  vi.mocked(begin).mockImplementationOnce(() => ({
    stage: Promise.reject(Error("clouds")), rigo: start, learner: start, about: start, drop,
  } as unknown as ReturnType<typeof begin>));
  await expect(cinematic(T)).rejects.toThrow("clouds");
  owner.abort();
  expect(drop).toHaveBeenCalledOnce();
  expect(remove).toHaveBeenCalledTimes(2);
  expect(vi.mocked(dress).mock.results[0].value).toHaveBeenCalledOnce();
  expect(forget).toHaveBeenCalledOnce();
});

it("can leave while the stage is still waiting for a file", async () => {
  const { T, owner } = setup(false), drop = vi.fn();
  const start = () => Promise.resolve();
  vi.mocked(begin).mockImplementationOnce(() => ({
    stage: new Promise(() => {}), rigo: start, learner: start, about: start, drop,
  } as unknown as ReturnType<typeof begin>));
  const pending = cinematic(T).catch(e => e);
  await Promise.resolve();
  expect(begin).toHaveBeenCalledOnce();
  owner.abort();
  const outcome = await Promise.race([pending, new Promise(ok => setTimeout(() => ok("still waiting"), 15))]);
  expect(outcome).toBeInstanceOf(Unwanted);
  expect(drop).toHaveBeenCalledOnce();
});

import { afterEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { frameSeconds } from "../src/game/real/turns";
import { Feet } from "../src/game/real/feet";
import { Brake } from "../src/game/real/play";
import { Store } from "../src/game/real/sound/store";
import { TalkCam } from "../src/game/real/talkcam";
import { arrived, fetchFile, standstill } from "../src/game/real/line";
import { loadPicture } from "../src/game/real/thrift";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("time in the town", () => {
  const rates = [30, 60, 90, 120, 240];
  it("uses the game step limit after a stall or a ten-minute lock", () => {
    expect(frameSeconds(0)).toBe(0);
    for (const hz of rates) expect(frameSeconds(1000 / hz)).toBeCloseTo(1 / hz, 10);
    for (const gap of [2000, 600000]) expect(frameSeconds(gap)).toBe(0.05);
  });
  it("uses only the time left after crouching to take off", () => {
    const heights = rates.map((fps) => {
      const feet = new Feet();
      feet.life = true; feet.hop.land(0);
      expect(feet.hop.start()).toBe(true);
      for (let i = 0; i < fps * 0.3; i++) feet.hop.update(1 / fps);
      return feet.hop.y;
    });
    expect(heights[0]).toBeGreaterThan(0);
    for (const y of heights) expect(y).toBeCloseTo(heights[0], 8);
  });
  it("brakes equally over a tenth of a second at each refresh rate", () => {
    const speeds = rates.map((fps) => {
      const brake = new Brake();
      let v = brake.step(0, 0.45, 5);
      for (let i = 0; i < fps / 10; i++) v = brake.step(1 / fps, 0.28, 5);
      expect(brake.step(0, 0.28, 5)).toBeCloseTo(v, 10);
      return v;
    });
    for (const v of speeds) expect(v).toBeCloseTo(speeds[0], 8);
  });
  it("keeps the last fallback angle when closing a conversation", () => {
    const lens = new TalkCam(), cam = new THREE.PerspectiveCamera(42);
    cam.position.set(12, 4, 9); cam.lookAt(12, 2, 8);
    const q = cam.quaternion.clone();
    lens.remember(cam);
    cam.position.setScalar(0); cam.quaternion.identity(); cam.fov = 70;
    lens.hold(cam);
    expect(cam.position.toArray()).toEqual([12, 4, 9]);
    expect(cam.quaternion.equals(q)).toBe(true);
    expect(cam.fov).toBe(42);
  });
});

describe("late files", () => {
  it("times out and releases a picture which finishes later", async () => {
    vi.useFakeTimers();
    const t = new THREE.Texture<HTMLImageElement>(), dispose = vi.spyOn(t, "dispose");
    let deliver!: () => void;
    vi.spyOn(THREE.TextureLoader.prototype, "load").mockImplementation((_url, ok) => {
      deliver = () => ok?.(t); return t;
    });
    const check = expect(loadPicture("test")).rejects.toThrow("test");
    await vi.advanceTimersByTimeAsync(62000);
    await check;
    deliver();
    expect(dispose).toHaveBeenCalledOnce();
  });
  it("waits as long as anything arrives, and no longer", async () => {
    vi.useFakeTimers(); const over = vi.fn(), end = standstill(over, 60000);
    for (let i = 0; i < 10; i++) { await vi.advanceTimersByTimeAsync(50000); arrived(); }
    expect(over).not.toHaveBeenCalled(); await vi.advanceTimersByTimeAsync(63000); expect(over).toHaveBeenCalledOnce(); end();
  });
  it("lets a file that comes slowly come whole, and gives up one that stops", async () => {
    vi.useFakeTimers(); let drop!: () => void;
    vi.stubGlobal("fetch", (_: string, o: RequestInit) => new Promise((ok, no) => {
      let n = 0, t: ReturnType<typeof setInterval>; o.signal!.addEventListener("abort", () => { clearInterval(t); no(new Error("stopped")); });
      ok(new Response(new ReadableStream({ start(c) { drop = () => clearInterval(t); o.signal!.addEventListener("abort", () => c.error(new Error("stopped"))); t = setInterval(() => { c.enqueue(new Uint8Array([++n])); if (n === 5) { clearInterval(t); c.close(); } }, 40000); } })));
    }));
    const whole = (async () => new Uint8Array(await (await fetchFile("slow")).arrayBuffer()))(); await vi.advanceTimersByTimeAsync(210000); expect([...await whole]).toEqual([1, 2, 3, 4, 5]);
    const half = expect((async () => (await fetchFile("broken")).arrayBuffer())()).rejects.toThrow(); await vi.advanceTimersByTimeAsync(90000); drop(); await vi.advanceTimersByTimeAsync(70000); await half;
  });
  it("asks again when a request is lost, and says so when it is lost for good", async () => {
    vi.useFakeTimers(); let n = 0; vi.stubGlobal("fetch", async () => { if (++n < 3) throw new TypeError("lost"); return new Response("here"); });
    const got = (async () => (await fetchFile("a")).text())(); await vi.advanceTimersByTimeAsync(6000); expect(await got).toBe("here"); expect(n).toBe(3);
    n = -9; const never = expect(fetchFile("b")).rejects.toThrow("lost"); await vi.advanceTimersByTimeAsync(6000); await never; expect(n).toBe(-6);
  });
  it("does not put a dropped sound back when its work finishes", async () => {
    vi.stubGlobal("AudioBuffer", class { copyToChannel() {} });
    const bank = new Store(true, () => [{ ch: [new Float32Array(2)], rate: 24000 }]);
    bank.want("bay"); bank.drop("bay");
    await Promise.resolve();
    expect(bank.get("bay")).toBeNull();
    expect(bank.size).toBe(0);
    bank.dispose();
  });
});

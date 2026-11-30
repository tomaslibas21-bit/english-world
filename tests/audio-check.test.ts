import { afterEach, describe, expect, it, vi } from "vitest";
import { AUDIO_CHECK_KEY, audioCheckEnabled, audioCheckTap, toggleAudioCheck } from "../src/convo/audioCheck";
import { audioDiagnostic, audioDiagnosticsEnabled, audioDiagnosticsReport } from "../src/convo/audioDiagnostics";

afterEach(() => { vi.unstubAllGlobals(); });

describe("hidden audio check", () => {
  it("recognizes five taps within three seconds and consumes the gesture", () => {
    let taps: number[] = [];
    for (const at of [0, 500, 1300, 2100]) {
      const next = audioCheckTap(taps, at);
      expect(next.toggle).toBe(false);
      taps = next.taps;
    }
    expect(audioCheckTap(taps, 3000)).toEqual({ taps: [], toggle: true });
    expect(audioCheckTap([], 3100).toggle).toBe(false);
  });

  it("rejects slow taps while allowing a later group of five", () => {
    let taps: number[] = [];
    for (const at of [0, 1000, 2000, 3000, 4000, 5000]) {
      const next = audioCheckTap(taps, at);
      expect(next.toggle).toBe(false);
      taps = next.taps;
    }
    for (const at of [9000, 9100, 9200, 9300]) {
      const next = audioCheckTap(taps, at);
      expect(next.toggle).toBe(false);
      taps = next.taps;
    }
    expect(audioCheckTap(taps, 9400).toggle).toBe(true);
  });

  it("reads storage safely and keeps the query opt-in available", () => {
    expect(audioCheckEnabled("", () => "1")).toBe(true);
    expect(audioCheckEnabled("", () => null)).toBe(false);
    expect(audioCheckEnabled("?audioDebug=0", () => "1")).toBe(true);
    expect(audioCheckEnabled("", () => { throw new Error("private mode"); })).toBe(false);
    expect(audioCheckEnabled("?audioDebug=1", () => { throw new Error("private mode"); })).toBe(true);
  });

  it("toggles the stored flag and handles denied storage access and writes", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    };
    expect(toggleAudioCheck(() => storage)).toBe(true);
    expect(values.get(AUDIO_CHECK_KEY)).toBe("1");
    expect(toggleAudioCheck(() => storage)).toBe(false);
    expect(values.has(AUDIO_CHECK_KEY)).toBe(false);
    expect(toggleAudioCheck(() => { throw new Error("denied"); })).toBeNull();
    expect(toggleAudioCheck(() => ({ ...storage, setItem: () => { throw new Error("denied"); } }))).toBeNull();
  });

  it("enables the real diagnostic entry point from storage and collects only while enabled", () => {
    vi.stubGlobal("location", { search: "" });
    vi.stubGlobal("localStorage", { getItem: () => null });
    const before = audioDiagnosticsReport().events.length;
    expect(audioDiagnosticsEnabled()).toBe(false);
    audioDiagnostic("test.off");
    expect(audioDiagnosticsReport().events).toHaveLength(before);
    vi.stubGlobal("localStorage", { getItem: () => "1" });
    expect(audioDiagnosticsEnabled()).toBe(true);
    audioDiagnostic("test.on");
    expect(audioDiagnosticsReport().events).toHaveLength(before + 1);
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("denied"); } });
    expect(audioDiagnosticsEnabled()).toBe(false);
    vi.stubGlobal("location", { search: "?audioDebug=1" });
    expect(audioDiagnosticsEnabled()).toBe(true);
  });
});

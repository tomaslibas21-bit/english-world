import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { HudState } from "../src/state/store";
import { emptyProgress, sitProgress } from "../src/state/progress";
import { FirstPassport, firstPassport } from "../src/ui/FirstPassport";

vi.hoisted(() => { vi.stubGlobal("location", { search: "" }); });

const id = "s65a-passport";
const hud = {
  minimap: { zone: "airport" }, objective: { sitId: id, dist: 8, angle: 0 },
  walking: false, prompt: null, coach: { step: "walk", ok: false },
} as HudState;
const fresh = emptyProgress();

describe("first passport approach", () => {
  it("keeps the only route action before, during and after the walk tip", () => {
    for (const coach of [null, hud.coach, { step: "walk" as const, ok: true }]) {
      const current = { ...hud, coach };
      expect(firstPassport(current, fresh)).toBe(true);
      const html = renderToStaticMarkup(createElement(FirstPassport, { hud: current, label: "Nuvesk mane", onWalk: vi.fn() }));
      expect(html.match(/<button/g)).toHaveLength(1);
      expect(html).toContain("Nuvesk mane");
      expect(html).toContain("8 m");
    }
  });

  it("yields to walking or the talk prompt, and leaves later tasks alone", () => {
    for (const current of [{ ...hud, walking: true },
      { ...hud, objective: { ...hud.objective!, dist: 1 }, prompt: { kind: "talk" as const, label: "Talk" } }]) {
      expect(renderToStaticMarkup(createElement(FirstPassport, { hud: current, label: "Walk", onWalk: vi.fn() }))).not.toContain("<button");
    }
    expect(firstPassport(hud, { ...fresh, sits: { [id]: { ...sitProgress(fresh, id), completions: 1 } } })).toBe(false);
    expect(firstPassport({ ...hud, minimap: { ...hud.minimap, zone: "town" } }, fresh)).toBe(false);
    expect(firstPassport({ ...hud, objective: { ...hud.objective!, sitId: "s65b-baggage" } }, fresh)).toBe(false);
  });
});

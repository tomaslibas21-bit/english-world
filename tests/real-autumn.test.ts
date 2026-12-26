import fs from "node:fs";
import zlib from "node:zlib";
import { expect, it } from "vitest";
import { SEASON } from "../src/game/real/hero-season";

// (The look is made for two games. In the other one the season's file is empty and the figures wear summer clothes: tools/real/lay.mjs has to bring over Maple Harbor's own of both.)
it("knows Maple Harbor's season", () => { expect(SEASON).not.toBeNull(); });

it.each(["woman", "man"])("dresses the %s for autumn", (who) => {
  const raw = zlib.gunzipSync(fs.readFileSync(`public/real/hero-${who}.bin`)), info = JSON.parse(raw.toString("utf8", 4, 4 + raw.readUInt32LE(0))) as { arrays: Record<string, unknown[]> };
  const parts = Object.keys(info.arrays);
  for (const k of ["jeans", "knit"]) for (const s of ["", "_f", "_uv", "_ao", "_mobile"]) expect(parts, k + s).toContain(k + s);
  expect(parts.filter((k) => /^(skin|m|teeth[UL]|tongue|lash[12]|run|walk)(_|$)/.test(k)).length).toBeGreaterThan(40);
});

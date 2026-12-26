import fs from "node:fs";
import zlib from "node:zlib";
import { expect, it } from "vitest";

/** a packed main character (tools/real/hero_pack.py): its parts by name, as the bytes they are */
function pack(folder: string, who: string) {
  const file = fs.readFileSync(`public/${folder}/hero-${who}.bin`), raw = zlib.gunzipSync(file), n = raw.readUInt32LE(0);
  const info = JSON.parse(raw.toString("utf8", 4, 4 + n)) as { arrays: Record<string, unknown[]>; bones: string[]; joints: number[][]; lift: number };
  const parts = Object.entries(info.arrays).filter(([, a]) => typeof a[2] === "string").map(([k, a]) => [k, a[0] as number, a[1] as number, a[2] as string] as const);
  return { size: file.length, info, part: new Map(parts.map(([k, at, count, kind]) => [k, raw.subarray(4 + n + at, 4 + n + at + count * (kind === "planes" ? 2 : 1))])) };
}

// Maple Harbor's own files hold the whole figure once more: whoever makes a new face or new steps for one has to pack the other again (SEASON=fall).
it.each(["woman", "man"])("dresses the %s for autumn and changes nothing else about them", (who) => {
  const summer = pack("real", who), autumn = pack("real-en", who), body = [...summer.part.keys()].filter((k) => /^(skin|m|teeth[UL]|tongue|lash[12]|run|walk)(_|$)/.test(k) && k !== "skin_ao");
  expect(body.length).toBeGreaterThan(40);
  for (const k of body) expect(autumn.part.get(k)?.equals(summer.part.get(k)!), k).toBe(true);
  for (const k of ["bones", "joints", "lift"] as const) expect(autumn.info[k]).toEqual(summer.info[k]);
  for (const k of ["jeans", "knit"]) for (const s of ["", "_f", "_uv", "_ao", "_mobile"]) expect(autumn.part.has(k + s), k + s).toBe(true);
  expect(autumn.size).toBeLessThan(summer.size + 60 * 1024);
});

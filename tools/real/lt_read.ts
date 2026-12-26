// Check the two learners’ labels on the cinematic graphics row and the holes for icons and values in Lithuanian.
// npx tsx tools/real/lt_read.ts (from the repository root, without an edition overlay)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STRINGS as english } from "../../src/editions/es/ui/strings";
import { STRINGS as lithuanian } from "../../src/editions/es-lt/ui/strings";

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
for (const [source, text] of Object.entries(lithuanian)) {
  assert.deepEqual(holes(text), holes(source), source);
}

const row = readFileSync("src/game/real/ui/steps.ts", "utf8");
const panel = readFileSync("src/ui/Panels.tsx", "utf8");
const style = panel.match(/\["cinematic", L\("([^"]+)"\)\]/)?.[1];
assert.ok(style, "Translate the cinematic choice like the other world styles");
assert.equal(english[style], "Cinematic");
const keys = new Set([...row.matchAll(/\bL\("([^"]+)"/g)].map((m) => m[1]));
for (const key of keys) {
  assert.ok(english[key], key);
  assert.deepEqual(holes(english[key]), holes(key), key);
}
console.log(Object.keys(lithuanian).length, "Lithuanian entries,", keys.size, "graphics strings and the style choice checked");

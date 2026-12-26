// Check the size and triangle limits of the loose things in the street, without a browser.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_strangers.ts
import assert from "node:assert/strict";
import type { BufferGeometry } from "three";
import { handShape } from "../../src/game/real/town/handiwork";
import { chair } from "../../src/game/real/town/puestos";
import { findShape } from "../../src/game/real/town/finds";
import { wareShape } from "../../src/game/real/town/wares";

function check(g: BufferGeometry, name: string, small = false, held = false) {
  const pos = g.getAttribute("position"), n = (g.index?.count ?? pos.count) / 3;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const span = max.clone().sub(min).toArray();
  console.log(name, n, "triangles", span.map(x => Math.round(x * 1000)).join(" × "), "mm, bottom", Math.round(min.y * 1000));
  assert.equal(pos.count, g.getAttribute("color").count);
  assert.ok(span.every(x => Number.isFinite(x) && x > 0) && n >= (small ? 200 : 1) && n <= (small ? 900 : 6000), name);
  if (!held && !name.startsWith("fruit")) assert.ok(Math.abs(min.y) <= 0.01, name);
  g.dispose();
}
for (const [id, kind] of [["wallet"], ["keys"], ["sunglasses"], ["cap"], ["hat"], ["scarf","pareo"], ["torn"],
  ["fruit","mangos"], ["fruit","oranges"], ["fruit","limes"]]) check(findShape(id, kind), [id,kind].join(" "), true);
for (const [id, kind] of [["bike"], ["bike","small"], ["bike","fallen"], ["bike","chain"], ["bike","flat"], ["fish_bucket"], ["cart","elotes"], ["cart","esquites"],
  ["cart","marquesitas"], ["hammocks"], ["hammocks","sombreros"], ["shoeshine_box"]]) check(wareShape(id, kind), [id,kind].join(" "));

check(chair(), "seat");
for (const id of ["map","tablet","cake_box","kite","sail","thread","chair_fan","net","water_jug","watering_can","microphone","bracelet","fruit_cup"]) check(handShape(id),id,false,true);
check(handShape("sail","fish"),"fish kite",false,true);
for (const kind of ["red","dragon"]) check(wareShape("kite",kind),kind+" kite",false,true);

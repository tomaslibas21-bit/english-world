// The word gates at sea when one turns back, sails out again and answers.
// node --import tsx tools/real/check_sea_marks.ts
import assert from "node:assert/strict";
import * as THREE from "three";
import { Marks } from "../../src/game/real/sea/marks";
import { SeaGate } from "../../src/game/sea/buoys";

for (const tier of ["phone", "pc"] as const) {
  const paint = new THREE.MeshBasicMaterial(), marks = new Marks(tier, paint), away = new THREE.Vector2(0, 164);
  const gate = (z: number) => {
    const g = new SeaGate(28, { options: ["a", "b", "c"], right: 1,
      word: { en: "b", lt: "b", situation: "", clip: { say: "b", voice: "", speed: 1, male: false } } }, 0, z);
    g.pose(1, 28); g.pose(2, 24);
    return g;
  };
  const show = (buoys: number, boards: number, next?: SeaGate, passing?: SeaGate) => {
    marks.update([next, passing], away, 0.01, () => ({ y: 0, dx: 0, dz: 0 }), 1, -290);
    const shown = marks.group.children.filter(o => o.visible);
    assert.equal(shown.filter(o => o instanceof THREE.Mesh).length, buoys);
    assert.equal(shown.filter(o => o instanceof THREE.Group).length, boards);
  };
  const first = gate(-164);
  show(4, 3, first);
  first.dispose();
  show(0, 0);
  const second = gate(-164);
  show(4, 3, second);
  second.cross(1, true);
  second.pose(3, 0, 1, 0.1);
  second.presentAnswer({ isWordInFrame: (_, lane) => lane === 1 });
  const third = gate(-192);
  show(8, 4, third, second);
  const green = marks.group.children.filter(o => o.visible && o instanceof THREE.Group && o.children[0] instanceof THREE.Mesh &&
    o.children[0].material.color.g > o.children[0].material.color.r);
  assert.equal(green.length, 1);
  marks.reset(); show(0, 0);
  second.dispose(); third.dispose(); marks.dispose(); paint.dispose();
  console.log(tier, "turn, replay and passing answer OK");
}

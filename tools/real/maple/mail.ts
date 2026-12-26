// Check the English mail van against the actual delivery and base truck files, including their far shapes.
// node --import tsx tools/real/maple/mail.ts
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { readCar, type CarShape } from "../../../src/game/real/cars/pack";
import { mailVan } from "../../../src/editions/en/game/real/maple/mail";

for (const suffix of ["-s", ""]) {
  const file = (name: string) => readFileSync(new URL("../../../public/real/cars/" + name + suffix + ".bin", import.meta.url));
  const names = (name: string): string[] => {
    const b = gunzipSync(file(name));
    return JSON.parse(b.toString("utf8", 4, 4 + b.readUInt32LE(0))).kinds;
  };
  const kinds = [...new Set([...names("lorry"), ...names("delivery")])];
  const load = (name: string): Promise<CarShape> => readCar("data:application/octet-stream;base64," + file(name).toString("base64"), kinds, () => Promise.resolve(lorry));
  const lorry = await load("lorry"), delivery = await load("delivery");
  const count = () => delivery.levels.map(l => l.body!.solid!.index!.count / 3);
  const old = count(), base = lorry.levels.map(l => l.body!.solid!.attributes.position.array.slice());
  mailVan(delivery, kinds);
  assert.deepEqual(count(), old);
  for (const [j, l] of delivery.levels.entries()) {
    assert.deepEqual(lorry.levels[j].body!.solid!.attributes.position.array, base[j]);
    const { position: p } = l.body!.solid!.attributes;
    let roof = 0, front = -9;
    for (let i = 0; i < p.count; i++) {
      if (p.getZ(i) > .56) continue;
      roof = Math.max(roof, p.getY(i));
      if (Math.abs(p.getX(i)) > .89 && p.getY(i) > 1.3) front = Math.max(front, p.getZ(i));
    }
    assert.ok(roof > 2 && roof < 2.08 && front > .5, "cargo body must meet the cab");
    console.log(suffix || "pc", j, old[j], "body triangles, roof", roof.toFixed(3), "front", front.toFixed(3));
  }
}
process.exit(0); // turns.ts keeps its MessageChannel open

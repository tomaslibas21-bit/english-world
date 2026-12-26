// Finish a window picture after leaving the town. Nothing may be drawn into the next town.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_peeks.mjs  (also en)
import assert from "node:assert/strict";
import * as THREE from "three";
import { Peeks } from "../../src/game/real/town/peek.ts";
import { HOUSES, PEEK } from "../../src/game/real/town/glass.ts";

// Hold the first picture until the next town has its own layer. Stand in for the decoder and GPU.
THREE.TextureLoader.prototype.load = () => new THREE.Texture();
const part = new Uint8Array(16);
part[4] = 8;
const image = { naturalWidth: 8, naturalHeight: 3 };
let finish;
THREE.ImageLoader.prototype.loadAsync = () => new Promise(resolve => { finish = () => resolve(image); });
globalThis.fetch = async () => new Response(part);
let draws = 0;
const renderer = { shadowMap: { enabled: true }, getRenderTarget() { return null; }, setRenderTarget() {}, render() { draws++; } };
const town = () => new Peeks(renderer, "/", "phone");
const eye = ({ b }) => new THREE.Vector3(b.x, 1.65, b.z);
async function waitFor(done) {
  for (let i = 0; i < 1000 && !done(); i++) await new Promise(resolve => setTimeout(resolve, 2));
}
const old = town();
old.update(1, eye(HOUSES[0]));
await waitFor(() => finish);
assert.ok(finish);
old.dispose();
THREE.ImageLoader.prototype.loadAsync = async () => image;
const next = town();
next.update(1, eye(HOUSES[1]));
await waitFor(() => !next.loading);
assert.equal(draws, 1);
const map = PEEK.map.value;
finish();
await waitFor(() => !old.loading);
assert.equal(old.loading, false);
assert.equal(draws, 1, "late picture drew after dispose");
assert.equal(PEEK.map.value, map);
assert.equal(PEEK.b.value[0].w, 0);
assert.equal(PEEK.b.value[1].w, 1);
next.dispose();
console.log("Late window left the new town alone");

// A lost request must not stop every other window for the rest of the walk.
// Advance the line's quiet time without waiting a real minute.
const pending = town(), respond = globalThis.fetch;
const interval = globalThis.setInterval;
let pulse;
globalThis.setInterval = fn => { pulse = fn; };
globalThis.fetch = (_, init) => new Promise((_, reject) => {
  init?.signal?.addEventListener("abort", () => reject(new Error("lost picture")));
});
pending.update(1, eye(HOUSES[0]));
globalThis.setInterval = interval;
for (let i = 0; i < 25; i++) pulse?.();
await waitFor(() => !pending.loading);
assert.equal(pending.loading, false, "lost picture blocked all other windows");
globalThis.fetch = respond;
pending.update(1, eye(HOUSES[1]));
await waitFor(() => !pending.loading);
assert.equal(PEEK.b.value[1].w, 1);
pending.dispose();
console.log("Another room loaded after a lost request");

// The pier picture is still in memory when the walk turns back along the beach.
const walk = town(), pier = HOUSES.findIndex(q => q.room === "the-pier");
const step = (x, dt = 1) => walk.update(dt, new THREE.Vector3(x, 1.65, -56));
for (let i = 0; i < 7; i++) {
  step(22);
  await waitFor(() => !walk.loading);
}
assert.equal(PEEK.c.value[pier].w, 1);
step(51);
step(50, .12);
assert.ok(PEEK.c.value[pier].w < 1);
step(49);
step(48);
assert.equal(PEEK.c.value[pier].w, 1, "cancelled replacement left the pier faded out");
console.log("Turning back restored the pier");

// On a slow connection the old layer must stay faded until the new one arrives.
let deliver;
globalThis.fetch = () => new Promise(resolve => { deliver = () => resolve(new Response(part)); });
step(51);
step(51, .5);
assert.ok(deliver);
assert.equal(PEEK.c.value[pier].w, 0);
step(51, .8);
assert.equal(PEEK.c.value[pier].w, 0, "the old picture came back while its replacement was loading");
deliver();
await waitFor(() => !walk.loading);
assert.equal(PEEK.b.value[pier].w, 0);
globalThis.fetch = respond;
console.log("A slow replacement kept the old layer faded");
walk.dispose();

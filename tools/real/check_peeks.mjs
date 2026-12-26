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
const tick = () => new Promise(resolve => setImmediate(resolve));
const old = town();
old.update(1, eye(HOUSES[0]));
await tick();
assert.ok(finish);
old.dispose();
THREE.ImageLoader.prototype.loadAsync = async () => image;
const next = town();
next.update(1, eye(HOUSES[1]));
await tick();
assert.equal(draws, 1);
const map = PEEK.map.value;
finish();
await tick();
assert.equal(old.loading, false);
assert.equal(draws, 1, "late picture drew after dispose");
assert.equal(PEEK.map.value, map);
assert.equal(PEEK.b.value[0].w, 0);
assert.equal(PEEK.b.value[1].w, 1);
next.dispose();
console.log("Late window left the new town alone");

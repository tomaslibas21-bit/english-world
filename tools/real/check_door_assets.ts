// A successful but unreadable cached image must not spoil the next try. No network or browser.
// npx tsx tools/real/check_door_assets.ts
import assert from "node:assert/strict";
import { Texture, TextureLoader } from "three";
import { AGAIN } from "../../src/game/real/line";
import { loadPicture } from "../../src/game/real/thrift";
import { photo, photosReady } from "../../src/game/real/rooms/photos";

const requests: string[] = [];
const readable = (url: string) => { requests.push(url); return /[?&]retry=/.test(url); };
Object.assign(TextureLoader.prototype, { load(url: string, ok: (t: Texture) => void, _: unknown, fail: () => void) {
  if (readable(url)) ok(new Texture()); else fail();
} });
Object.assign(globalThis, { Image: class {
  onload!: () => void; onerror!: () => void;
  set src(url: string) { queueMicrotask(() => readable(url) ? this.onload() : this.onerror()); }
} });
async function check() {
  AGAIN.fill(1);
  (await loadPicture("room.webp?v=2", true)).dispose();
  assert.equal(requests[0], "room.webp?v=2"); assert.match(requests[1], /^room\.webp\?v=2&retry=/);
  photo(0); await photosReady("photos.webp"); await photosReady("photos.webp");
  assert.equal(requests[2], "photos.webp"); assert.match(requests[3], /^photos\.webp\?retry=/);
  assert.equal(requests.length, 4);
  console.log("Both pictures recovered on the second request");
}
void check();

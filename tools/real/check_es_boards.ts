// Guard the Spanish cinematic prints, their framing and the switch to and from the reading atlas.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_es_boards.ts
import assert from "node:assert/strict";
import * as THREE from "three";
import { townCanvasDocument } from "../town-canvas-stub";
import { AD_SPOTS } from "../../src/game/ads/spots";
import { AdBoard, BoardAtlas } from "../../src/game/ads/board";
import { makeNoticeboard } from "../../src/game/noticeboard/prop";
import { Boards } from "../../src/game/real/town/boards";
import { POSTS } from "../../src/game/real/west/where";
import { SURFACES_USED, type Look } from "../../src/game/real/materials";

Object.assign(globalThis, { document: townCanvasDocument() });
const spots = AD_SPOTS.filter(s => s.approach);
assert.equal(spots.length, 13, "Run with the Spanish edition overlay");
const surfaces = Object.fromEntries(SURFACES_USED.map(name => [name, { map: new THREE.Texture(), normal: new THREE.Texture(), s: 1 }]));
const notice = makeNoticeboard(), texture = notice.mesh.material.map!;
const small = new BoardAtlas(340, 256, 1), large = new BoardAtlas(1024, 960, 1);
const ads = spots.map(s => new AdBoard(s, small, 0));
const initial = POSTS.slice();
let reading = "";
for (const tier of ["phone", "pc"] as const) {
  const look: Look = { tier, surfaces, lightMap: null, lightScale: 3, field: { map: new THREE.Texture(), at: new THREE.Vector4(-114, -88, 1 / 252, 1 / 176) },
    paint: new THREE.Texture(), paintAt: new THREE.Vector4(), time: { value: 0 } };
  const parent = new THREE.Group(), source = { notice: texture, spots, ad: (id: string) => ads.find(b => b.spot.id === id)?.mesh, reading: () => reading };
  for (const zone of ["town", "sunny-cup", "museum"]) {
    const boards = new Boards(parent, look, source, zone);
    assert.deepEqual(POSTS, initial, "West builds stone bollards from this list");
    assert.equal(boards.posts.length > 0, zone === "town");
    let triangles = 0;
    parent.traverse(o => { if (o instanceof THREE.Mesh) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; });
    console.log(tier, zone, triangles, "triangles");
    const page = (name: string) => {
      const o = parent.getObjectByName(name);
      assert(o instanceof THREE.Mesh, name);
      return o as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
    };
    const check = (id: string, mesh: ReturnType<typeof page>) => {
      reading = id;
      const aspect = tier === "phone" ? 428 / 926 : 1280 / 720;
      const cam = new THREE.PerspectiveCamera(50, aspect, 0.08, 1200);
      for (let i = 0; i < 80; i++) boards.focus(cam, 0, 1 / 60, i === 0);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(); mesh.updateMatrixWorld();
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, i).applyMatrix4(mesh.matrixWorld).project(cam);
        assert(Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.7 && Math.abs(p.z) < 1, id + " " + p.toArray());
      }
    };
    if (zone === "town") {
      const board = page("real-noticeboard"), before = texture.version;
      notice.paint("Buenos días");
      assert.equal(board.material.map, texture);
      assert(texture.version > before);
      check("noticeboard", board);
    }
    for (const ad of ads.filter(b => (b.spot.zone ?? "town") === zone)) {
      const { id, position, size } = ad.spot, print = page("real-ad:" + id);
      assert(print.position.distanceTo(new THREE.Vector3(...position)) <= 0.4, id);
      assert.deepEqual([print.geometry.parameters.width, print.geometry.parameters.height], [...size]);
      ad.mesh.visible = true;
      for (const atlas of [small, large, small]) {
        ad.useAtlas(atlas, atlas === large);
        boards.update();
        assert(print.visible);
        assert.equal(print.material.map, atlas.texture);
        if (ad.spot.lightbox) assert.equal(print.material.emissiveMap, atlas.texture);
        assert.deepEqual(print.geometry.attributes.uv.array, ad.mesh.geometry.attributes.uv.array.slice(0, 8));
      }
      check(id, print);
      ad.mesh.visible = false;
      boards.update();
      assert(!print.visible);
    }
    boards.dispose();
    assert.equal(parent.children.length, 0);
    assert.deepEqual(POSTS, initial);
  }
}
for (const b of ads) b.dispose();
small.dispose(); large.dispose(); notice.dispose();

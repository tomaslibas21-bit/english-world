import { afterAll, beforeAll, expect, it } from "vitest";
import { BoxGeometry, Matrix4, PerspectiveCamera, Raycaster, Vector3 } from "three";
import type { PhotoSpot } from "@/content/townQuests";
import { OcclusionField } from "@/game/occlusion";
import { framedSubject, photoFrame, photoGuidePoint, photoSightline } from "@/game/photowalk/finder";
import { photoComposition } from "@/game/photowalk/subjects";
import { buildTownField, TOWN_FIELD_BOUNDS, townCameraSkip } from "@/game/townCollision";
import { buildTownFixture } from "./town-fixture";

let fixture: ReturnType<typeof buildTownFixture>, field: OcclusionField, kiosco: PhotoSpot;
beforeAll(() => {
  fixture = buildTownFixture();
  field = buildTownField(fixture.town);
  kiosco = fixture.town.photoSpots.find(({ id }) => id === "kiosco")!;
}, 30_000);
afterAll(() => fixture?.restore());

const visible = (eye: Vector3, spot: PhotoSpot) => photoSightline(eye, spot, (x, y, z) => field.solidAt(x, y, z));

it.each([[390, 844], [1280, 800]])("accepts the reviewer's cropped kiosco photo at %i × %i", (width, height) => {
  const camera = new PerspectiveCamera(56, width / height, .1, 160);
  expect(fixture.town.colliders.blocked(kiosco.x, kiosco.z + 6.4, .38)).toBe(false);
  camera.position.set(kiosco.x, kiosco.y + .15, kiosco.z + 5.8);
  camera.lookAt(kiosco.x, kiosco.y, kiosco.z);
  const crop = photoFrame(width, height, { left: 8, right: width < height ? 278 : 354, top: 8, bottom: 209 }, 606);
  // The rendered sightline is clear; the old camera-field check hit the kiosco's own filled roof cell.
  const direction = new Vector3(kiosco.x, kiosco.y, kiosco.z).sub(camera.position).normalize();
  const ray = new Raycaster(camera.position, direction, .1, 1.8);
  expect(ray.intersectObjects(fixture.town.group.children, true)).toHaveLength(0);
  expect(field.solidAt(kiosco.x, 3.71, kiosco.z + 4.3)).toBe(true);
  expect(framedSubject(camera, crop, kiosco, 6.4, 22, null, visible)).toBe("ready");
  expect(photoComposition(camera, crop, kiosco)?.partial).toBe(true);
});

it.each([0, 1, 2, 3, 4, 5, 6, 7])("allows a normal standing view of the kiosco from zócalo side %i", (side) => {
  const angle = side * Math.PI / 4;
  const eye = new Vector3(kiosco.x + Math.sin(angle) * 8.5, 1.8, kiosco.z + Math.cos(angle) * 8.5);
  expect(fixture.town.colliders.blocked(eye.x, eye.z, .38)).toBe(false);
  expect(visible(eye, kiosco)).toBe(true);
});

it("guides a standing learner to a clear, walkable kiosco photo spot", () => {
  const point = photoGuidePoint({ x: kiosco.x, z: kiosco.z + 12 }, kiosco, 22,
    (x, z) => !fixture.town.colliders.blocked(x, z, .38), visible);
  expect(point).not.toBeNull();
  expect(visible(new Vector3(point!.x, 1.8, point!.z), kiosco)).toBe(true);
});

it("leaves the actual cut-paper flags and strings out of the camera/photo collision field", () => {
  const papel = fixture.town.group.getObjectByName("papel-picado")!;
  const decorations = OcclusionField.fromObject(papel, TOWN_FIELD_BOUNDS, { skip: townCameraSkip(fixture.town), minCells: 1 });
  expect(decorations.hi.some(Number.isFinite)).toBe(false);
});

it("still blocks a photo when an unrelated opaque wall is in front of the kiosco", () => {
  const wall = new BoxGeometry(4, 6, .5);
  const blocker = new OcclusionField(TOWN_FIELD_BOUNDS);
  try {
    blocker.addGeometry(wall, new Matrix4().makeTranslation(kiosco.x, 3, kiosco.z + 7));
    const eye = new Vector3(kiosco.x, 1.8, kiosco.z + 10);
    expect(photoSightline(eye, kiosco, (x, y, z) => field.solidAt(x, y, z) || blocker.solidAt(x, y, z))).toBe(false);
  } finally { wall.dispose(); }
});

// Installed in the capture page. Takes Three's constructors as an argument so it also works inside lineup.ts.
export function installHandsMetrics() {
  window.__handsMetrics = (THREE) => {
    const { Vector3, Matrix4, Raycaster, DoubleSide, PerspectiveCamera } = THREE;
    const up = new Vector3(0, 1, 0);
    const down = new Vector3(0, -1, 0);
    const cm = (metres) => Math.round(metres * 1000) / 10;
    const vector = (p) => p.toArray().map((v) => Math.round(v * 10000) / 10000);
    const handVertices = new WeakMap();
    function corners(box) {
      return [box.min.x, box.max.x].flatMap((x) => [box.min.y, box.max.y].flatMap(
        (y) => [box.min.z, box.max.z].map((z) => new Vector3(x, y, z))));
    }

    // Parts merges the indexed primitives without welding them. Each triangle-connected
    // island is one shape, including the mitten, thumb, sleeve and any added cuff.
    function islands(geometry) {
      const p = geometry.getAttribute("position"), index = geometry.index;
      if (!index) throw new Error("expected indexed forearm geometry");
      const parent = Int32Array.from({ length: p.count }, (_, i) => i);
      const used = new Uint8Array(p.count);
      const find = (i) => {
        while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
        return i;
      };
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
        used[a] = used[b] = used[c] = 1;
        parent[find(b)] = find(a);
        parent[find(c)] = find(a);
      }
      const result = new Map();
      for (let i = 0; i < p.count; i++) {
        if (!used[i]) continue;
        const group = find(i);
        if (!result.has(group)) {
          const points = [];
          points.vertexIndices = [];
          result.set(group, points);
        }
        const points = result.get(group);
        points.push(new Vector3().fromBufferAttribute(p, i));
        points.vertexIndices.push(i);
      }
      return [...result.values()];
    }

    function wrist(actor, side) {
      const fore = actor.joint("fore" + side);
      const part = actor.parts?.find(({ bone }) => bone === fore);
      if (!part?.geo) throw new Error("baked blocks forearm part unavailable");
      const sourceShapes = islands(part.geo);
      const bounds = sourceShapes.map((points) => new THREE.Box3().setFromPoints(points));
      const axis = down.clone().transformDirection(fore.matrixWorld);
      // The mitten palm is the large distal island. The thumb is smaller and off-axis.
      // Find parts by extent and their relationship to the game's grip socket, not vertex counts.
      const gripY = actor.rightHand.position.y;
      const palms = bounds.map((box, i) => ({ i, center: box.getCenter(new Vector3()), size: box.getSize(new Vector3()) }))
        .filter(({ center, size }) => center.y < gripY * 0.77 && size.y > 0.055 && size.x > 0.045)
        .sort((a, b) => Math.abs(a.center.y - gripY) - Math.abs(b.center.y - gripY) || b.size.x - a.size.x);
      const palm = palms[0];
      let vertexOffset = 0;
      for (const skinPart of actor.parts) {
        if (skinPart === part) break;
        vertexOffset += skinPart.geo?.getAttribute("position").count ?? 0;
      }
      const rememberPalm = (indices) => handVertices.set(fore, {
        skin: actor.skin, indices: new Set(indices.map((i) => i + vertexOffset)),
      });
      if (typeof actor.handGrip === "function" && typeof actor.handCenter === "function") {
        // Round 2: bare forearm/wrist/mitten is one closed island; long sleeves have a closed overlapping cap.
        const center = actor.handCenter(side), local = fore.worldToLocal(center.clone());
        const candidates = bounds.map((box,i) => ({box,i,size:box.getSize(new Vector3())}))
          .filter(({box}) => box.containsPoint(local))
          .sort((a,b) => b.size.y*b.size.z-a.size.y*a.size.z);
        if (!candidates.length) throw new Error("closed mitten does not contain its measured centre");
        const hand = candidates[0], continuous = hand.box.max.y > gripY*0.5;
        const sleeve = bounds.map((box,i)=>({box,i})).filter(({i})=>i!==hand.i)
          .sort((a,b)=>b.box.max.y-a.box.max.y)[0];
        const h=actor.look.height ?? 1;
        const position=part.geo.getAttribute("position");
        rememberPalm(Array.from({length:position.count},(_,i)=>i).filter(i=>position.getY(i)<=local.y+0.065*h));
        const project = points => points.map(p=>fore.localToWorld(p.clone()).dot(axis));
        const gapCm = continuous ? 0 : cm(Math.min(...project(sourceShapes[hand.i]))-Math.max(...project(sourceShapes[sleeve.i])));
        const points=sourceShapes.flat().filter(p=>p.y<=local.y+0.12*h);
        const frameBox=new THREE.Box3().setFromPoints(points).expandByScalar(0.012);
        return {center,gapCm,geometry:continuous?"continuous":"closed overlap",
          framePoints:corners(frameBox).map(p=>vector(fore.localToWorld(p)))};
      }
      if (!palm) {
        // A continuous wrist/palm can be authored as one island with the forearm.
        const continuous = bounds.find((box) => box.max.y > gripY * 0.5 && box.min.y < gripY);
        if (!continuous) throw new Error("cannot identify the palm or a continuous wrist");
        const center = fore.localToWorld(new Vector3(0, gripY, 0));
        const frameBox = new THREE.Box3(new Vector3(-0.07, gripY - 0.1, -0.08),
          new Vector3(0.07, gripY + 0.14, 0.1));
        const position = part.geo.getAttribute("position");
        rememberPalm(Array.from({ length: position.count }, (_, i) => i).filter((i) => position.getY(i) <= gripY + 0.055));
        return { center, gapCm: 0, geometry: "continuous",
          framePoints: corners(frameBox).map((p) => vector(fore.localToWorld(p))) };
      }
      const center = fore.localToWorld(palm.center.clone());
      // A centre ray normally meets the palm's own outer surface first. Remember
      // its triangles so a sleeve on the same baked forearm still counts as an obstruction.
      const color = part.geo.getAttribute("color");
      const palmColor = sourceShapes[palm.i].vertexIndices[0];
      const handShapes = sourceShapes.filter((points, i) => {
        if (i === palm.i) return true;
        const size = bounds[i].getSize(new Vector3());
        const at = bounds[i].getCenter(new Vector3());
        const sameSkin = color && [0, 1, 2].every((component) =>
          Math.abs(color.getComponent(points.vertexIndices[0], component) - color.getComponent(palmColor, component)) < 0.001);
        return sameSkin && size.x < 0.09 && size.y < 0.15 && at.distanceTo(palm.center) < 0.13;
      });
      rememberPalm(handShapes.flatMap((points) => points.vertexIndices));
      const proximal = bounds.map((box, i) => ({ box, i })).filter(({ box, i }) =>
        i !== palm.i && box.getCenter(new Vector3()).y > palm.center.y + 0.035 &&
        box.min.x <= palm.center.x && box.max.x >= palm.center.x &&
        box.min.z <= palm.center.z && box.max.z >= palm.center.z);
      if (!proximal.length) throw new Error("cannot identify the forearm end");
      const project = (points) => points.map((p) => fore.localToWorld(p.clone()).dot(axis));
      // Signed axial separation in world space. A narrow contact or near-tangent
      // overlap still needs a visual check in the close-up.
      const foreEnd = Math.max(...proximal.flatMap(({ i }) => project(sourceShapes[i])));
      const palmStart = Math.min(...project(sourceShapes[palm.i]));
      const wristPoints = sourceShapes.flat().filter((p) => p.y <= gripY + 0.12 * (actor.look.height ?? 1));
      const frameBox = new THREE.Box3().setFromPoints(wristPoints).expandByScalar(0.012);
      return { center, gapCm: cm(palmStart - foreEnd), geometry: "axial",
        framePoints: corners(frameBox).map((p) => vector(fore.localToWorld(p))) };
    }

    function drawCount(root) {
      let meshes = 0, drawCalls = 0, triangles = 0;
      root.traverseVisible((mesh) => {
        if (!mesh.isMesh) return;
        const g = mesh.geometry;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const count = g.index?.count ?? g.getAttribute("position")?.count ?? 0;
        const groups = Array.isArray(mesh.material) ? g.groups : [{ start: 0, count, materialIndex: 0 }];
        let drawn = false;
        for (const group of groups) {
          if (!materials[group.materialIndex]?.visible) continue;
          const start = Math.max(g.drawRange.start, group.start);
          const end = Math.min(count, g.drawRange.start + g.drawRange.count, group.start + group.count);
          if (end <= start) continue;
          drawn = true;
          drawCalls++;
          triangles += Math.floor((end - start) / 3) * (mesh.isInstancedMesh ? mesh.count : 1);
        }
        if (drawn) meshes++;
      });
      return { meshes, drawCalls, triangles };
    }

    const ray = new Raycaster();
    ray.layers.enableAll();
    const instance = new Matrix4(), transform = new Matrix4();
    const ignored = /(?:shadow|outline|blob|water|glass|sky|light-cone|card-face|debug)/i;
    function materialFor(object, face) {
      return Array.isArray(object.material) ? object.material[face.materialIndex] : object.material;
    }
    function describe(object) {
      const ancestry = [];
      for (let node = object; node && !node.isScene; node = node.parent) {
        const data = Object.fromEntries(Object.entries(node.userData ?? {}).filter(
          ([, value]) => ["string", "number", "boolean"].includes(typeof value)));
        if (node.name || Object.keys(data).length) ancestry.push({ name: node.name || null, userData: data });
        if (ancestry.length === 3) break;
      }
      return { name: ancestry[0]?.name ?? object.name ?? null, ancestry };
    }

    function probe(scene, actor, hand) {
      const chest = actor.body.localToWorld(new Vector3(0, 1.12 * (actor.look.height ?? 1), 0));
      const inward = chest.sub(hand).normalize();
      const meshes = [];
      scene.traverseVisible((o) => {
        if (o.isMesh && !ignored.test(o.name)) meshes.push(o);
      });
      const ownSkin = new Set([actor.skin, actor.farSkin]);
      const arms = new Set(["armL", "armR", "foreL", "foreR"].map((name) => actor.joint(name)));
      function ownArm(hit) {
        if (!ownSkin.has(hit.object)) return false;
        const { geometry, skeleton } = hit.object;
        const indices = geometry.getAttribute("skinIndex");
        return !indices || [hit.face.a, hit.face.b, hit.face.c].some((i) => {
          let joint = skeleton.bones[indices.getX(i)];
          while (joint && joint !== actor.body) {
            if (arms.has(joint)) return true;
            joint = joint.parent;
          }
          return false;
        });
      }
      function hits(direction, far) {
        ray.set(hand, direction);
        ray.near = 0.0001;
        ray.far = far;
        const all = [];
        for (const o of meshes) {
          const materials = Array.isArray(o.material) ? o.material : [o.material];
          const solid = materials.filter((m) => m?.visible && (!m.transparent || m.opacity >= 0.98));
          if (!solid.length) continue;
          const saved = solid.map((m) => m.side);
          try {
            solid.forEach((m) => { m.side = DoubleSide; });
            o.raycast(ray, all);
          } finally {
            solid.forEach((m, i) => { m.side = saved[i]; });
          }
        }
        all.sort((a, b) => a.distance - b.distance);
        return all.filter((h) => h.face && !ownArm(h) && materialFor(h.object, h.face)?.visible &&
          solidHit(h) && h.object.visible).map((h) => {
          transform.copy(h.object.matrixWorld);
          if (h.instanceId !== undefined) {
            h.object.getMatrixAt(h.instanceId, instance);
            transform.multiply(instance);
          }
          const localRay = direction.clone().transformDirection(transform.invert());
          const back = h.face.normal.dot(localRay) > 0;
          transform.invert();
          const normal = h.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(transform));
          return { h, back, normal };
        });
      }
      function solidHit({ object, face }) {
        const m = materialFor(object, face);
        return m && (!m.transparent || m.opacity >= 0.98);
      }
      const above = hits(up, 0.5), toward = hits(inward, 0.5);
      const first = (items, skinned) => items.find(({ h }) => !!h.object.isSkinnedMesh === skinned);
      const evidence = [];
      for (const [direction, items] of [["up", above], ["chest", toward]]) {
        for (const [kind, skinned] of [["furniture/prop", false], ["body", true]]) {
          const hit = first(items, skinned);
          if (hit?.back) evidence.push({ direction, kind, distanceCm: cm(hit.h.distance), object: describe(hit.h.object) });
        }
      }
      const top = (items) => items.find(({ h, normal }) => !h.object.isSkinnedMesh && normal.y > 0.3);
      const over = top(above);
      const under = top(hits(down, 3));
      const surface = over && over === first(above, false) && over.back ? over : under;
      return { inside: evidence.length > 0, evidence, center: vector(hand),
        heightAboveTopCm: surface ? cm(hand.y - surface.h.point.y) : null,
        surface: surface ? { point: vector(surface.h.point), object: describe(surface.h.object) } : null };
    }

    function measure(scene, actor) {
      scene.updateMatrixWorld(true);
      const samples = ["L", "R"].map((side) => wrist(actor, side));
      const hands = Object.fromEntries(samples.map(({ center, ...w }, i) => [
        i === 0 ? "L" : "R", { ...w, ...probe(scene, actor, center) },
      ]));
      return { hands, ...drawCount(actor.root),
        lod: actor.farSkin?.visible ? "far (wrist sampled from near rig)" : "near" };
    }

    function closeCamera(actor, hands, aspect, sideView) {
      const palms = Object.values(hands).map((h) => new Vector3().fromArray(h.center));
      const middle = palms[0].clone().lerp(palms[1], 0.5);
      const rotation = actor.root.getWorldQuaternion(new THREE.Quaternion());
      const front = new Vector3(0, 0, 1).applyQuaternion(rotation).setY(0).normalize();
      const side = new Vector3(1, 0, 0).applyQuaternion(rotation).setY(0).normalize();
      const surfaces = Object.values(hands).map((h) => h.surface).filter(Boolean)
        .map((s) => new Vector3().fromArray(s.point)).filter((p) => Math.abs(p.y - middle.y) < 0.3);
      const points = Object.values(hands).flatMap((h) => (h.framePoints ?? [h.center])
        .map((p) => new Vector3().fromArray(p)));
      // Include the surface close to the wrists. Distant floor hits make the hands unnecessarily small.
      for (const surface of surfaces) points.push(surface, surface.clone().addScaledVector(front, 0.14));
      const focus = new THREE.Box3().setFromPoints(points).getCenter(new Vector3());
      const angle = sideView ? Math.PI * 0.43 : Math.PI * 0.24;
      const distance = sideView ? 1.18 : 1.02;
      const camera = new PerspectiveCamera(48, aspect, 0.035, 220);
      camera.position.copy(focus).addScaledVector(front, Math.cos(angle) * distance)
        .addScaledVector(side, Math.sin(angle) * distance).addScaledVector(up, sideView ? 0.26 : 0.28);
      camera.lookAt(focus);
      camera.updateMatrixWorld(true);
      const inv = camera.matrixWorldInverse;
      let vertical = Math.tan(THREE.MathUtils.degToRad(9));
      for (const point of points) {
        const p = point.clone().applyMatrix4(inv);
        vertical = Math.max(vertical, (Math.abs(p.x) + 0.025) / (-p.z * aspect * 0.88),
          (Math.abs(p.y) + 0.025) / (-p.z * 0.84));
      }
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(vertical));
      camera.updateProjectionMatrix();
      return camera;
    }

    function shotView(scene, actor, hands, camera) {
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const origin = camera.getWorldPosition(new Vector3());
      const meshes = [];
      scene.traverseVisible((mesh) => {
        if (mesh.isMesh && mesh.layers.test(camera.layers) && !/(?:shadow|outline|blob|sky|debug)/i.test(mesh.name)) meshes.push(mesh);
      });
      const project = (point) => {
        const ndc = point.clone().project(camera);
        return { x: (ndc.x + 1) / 2, y: (1 - ndc.y) / 2, depth: ndc.z };
      };
      const cropPoints = [];
      const projectedHands = {};
      for (const [side, hand] of Object.entries(hands)) {
        const center = new Vector3().fromArray(hand.center);
        const direction = center.clone().sub(origin);
        const distance = direction.length();
        ray.set(origin, direction.normalize());
        ray.near = camera.near;
        ray.far = distance + 0.001;
        const intersections = [];
        // Use each material's rendered face side for camera visibility. The
        // independent inside probe above already tests back faces as well.
        for (const mesh of meshes) mesh.raycast(ray, intersections);
        intersections.sort((a, b) => a.distance - b.distance);
        const first = intersections.find((hit) => {
          const material = hit.face && materialFor(hit.object, hit.face);
          return material?.visible && (!material.transparent || material.opacity >= 0.95);
        });
        const fore = actor.joint("fore" + side);
        const target = handVertices.get(fore);
        let palmFirst = !!first && first.object === target?.skin &&
          [first.face.a, first.face.b, first.face.c].every((i) => target.indices.has(i));
        if (first?.object === actor.farSkin) {
          // The far twin has different vertex counts. Check its joint and distal
          // position, keeping the active game LOD in the visibility test.
          const attribute = first.object.geometry.getAttribute("skinIndex");
          const bone = first.object.skeleton.bones[attribute.getX(first.face.a)];
          const local = fore.worldToLocal(first.point.clone());
          palmFirst = bone === fore && local.y <= actor.rightHand.position.y + 0.055;
        }
        const screen = project(center);
        const outOfFrame = screen.depth < -1 || screen.depth > 1 || screen.x < 0 || screen.x > 1 || screen.y < 0 || screen.y > 1;
        const hidden = !!hand.inside || outOfFrame || !palmFirst;
        projectedHands[side] = {
          screen, hidden, visibility: hidden ? "hidden" : "visible",
          hiddenReason: hand.inside ? "inside" : outOfFrame ? "out of frame" : !first ? "no hand surface hit" : !palmFirst ? "occluded" : null,
          firstHit: first ? { object: describe(first.object), point: vector(first.point),
            distanceCm: cm(first.distance), palm: palmFirst } : null,
        };
        const context = [center, ...(hand.framePoints ?? []).map((p) => new Vector3().fromArray(p))];
        if (hand.surface && Math.abs(hand.surface.point[1] - center.y) < 0.35) {
          context.push(new Vector3().fromArray(hand.surface.point));
        }
        if (first && !palmFirst && first.point.distanceTo(center) < 0.45) context.push(first.point);
        // Small world-space padding includes the sleeve end and the adjoining
        // surface or prop without using the bounds of a whole merged table mesh.
        context.push(...corners(new THREE.Box3().setFromCenterAndSize(center, new Vector3(0.26, 0.3, 0.26))));
        cropPoints.push(...context.map(project).filter((p) => p.depth >= -1 && p.depth <= 1));
      }
      return { hands: projectedHands, cropPoints };
    }

    return { measure, closeCamera, shotView };
  };
}

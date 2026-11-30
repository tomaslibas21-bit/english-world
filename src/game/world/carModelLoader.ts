import * as THREE from "three";
import { EDITION } from "../../edition";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { bakeCarPaint, cacheCarModel, carModelEntry, type CarModel, type CarModelName, type ExteriorCarModels } from "./carModels";
import { CAR_PALETTE_FILE, EXTERIOR_CAR_NAMES, FLEET_FILES } from "./carFleet";
import { decodeFleetPack } from "../fleetPack";
import { activeFleetTransfer, fetchCarBytes, type FleetTransfer } from "../fleetTransfer";
import { loadStartupModule, STARTUP_IO_TIMEOUT } from "../startupTask";

const base = `${import.meta.env.BASE_URL}models/cars/`;
type Palette = ReturnType<THREE.TextureLoader["load"]>;

async function readPalette(loader: THREE.TextureLoader, png?: ArrayBuffer) {
  const objectURL = png && URL.createObjectURL(new Blob([png], { type: "image/png" }));
  let texture: Palette | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<Palette>((resolve, reject) => {
      deadline = setTimeout(() => reject(new Error("Car palette timed out")), STARTUP_IO_TIMEOUT);
      texture = loader.load(objectURL ?? base + CAR_PALETTE_FILE, resolve, undefined, reject);
    });
  } catch (error) {
    texture?.dispose();
    throw error;
  } finally {
    clearTimeout(deadline);
    if (objectURL) URL.revokeObjectURL(objectURL);
  }
}

function createLoader(png?: ArrayBuffer) {
  const manager = new THREE.LoadingManager();
  const textures = new THREE.TextureLoader(manager);
  const palette = png ? readPalette(textures, png).catch(() => readPalette(textures)) : readPalette(textures);
  // GLTFLoader reads the palette with its sampler and color space, through this same shared decode.
  manager.addHandler(/^Textures\/colormap\.png$/, {
    load: (_url: string, resolve: (texture: Palette) => void, _progress: unknown, reject: (error: unknown) => void) => {
      void palette.then(resolve, reject);
    },
  } as THREE.TextureLoader);
  const source = { loader: new GLTFLoader(manager), palette };
  void palette.catch(() => { if (attempt === source) attempt = undefined; });
  return source;
}

let attempt: ReturnType<typeof createLoader> | undefined;
let material: THREE.MeshLambertMaterial | undefined;
const packs = new WeakMap<FleetTransfer, Promise<Map<string, ArrayBuffer> | undefined>>();

function carMaterial(map: Palette) {
  const shared = new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide });
  shared.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        #ifdef USE_INSTANCING_COLOR
          attribute float carPaint;
        #endif`)
      .replace("#include <color_vertex>", `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = color.rgb + carPaint * instanceColor;
        #endif`);
  };
  return shared;
}

function makePaintGeometry(source: THREE.BufferGeometry, paintColumn: number) {
  const geometry = source.clone();
  const uv = geometry.getAttribute("uv"), colors = geometry.getAttribute("color");
  const weights = new Float32Array(uv.count);
  const trimLight = new THREE.Color("#9296a7"), trimShade = new THREE.Color("#777c91"), trim = new THREE.Color();
  for (let i = 0; i < uv.count; i++) {
    const column = Math.floor(uv.getX(i) * 16), y = uv.getY(i);
    if (column === paintColumn && y >= 0.25 && y < 0.5) {
      colors.setXYZ(i, 0, 0, 0);
      weights[i] = 1; // The solid body paint is shaded by the model's lighting.
    } else if (column === 7 && y >= 0.5 && y < 0.75) {
      trim.copy(trimLight).lerp(trimShade, (y - 0.5) * 4).multiplyScalar(0.44);
      colors.setXYZ(i, trim.r, trim.g, trim.b);
      weights[i] = 0.56;
    } else continue;
    uv.setXY(i, 12.5 / 16, 8.5 / 16);
  }
  geometry.setAttribute("carPaint", new THREE.BufferAttribute(weights, 1));
  return geometry;
}

function unpack(transfer: FleetTransfer) {
  let pack = packs.get(transfer);
  if (!pack) {
    pack = transfer.then((bytes) => bytes && decodeFleetPack(bytes, FLEET_FILES)).catch(() => undefined);
    packs.set(transfer, pack);
  }
  return pack;
}

export async function prepareCars(transfer?: FleetTransfer): Promise<ExteriorCarModels> {
  const results = await Promise.allSettled(EXTERIOR_CAR_NAMES.map(async (name) => [
    name, await cacheCarModel(name, () => load(name, transfer, true)),
  ] as const));
  return new Map(results.map((result) => {
    if (result.status === "rejected") throw result.reason;
    return result.value;
  }));
}

export async function load(name: CarModelName, transfer = activeFleetTransfer, retry = false): Promise<CarModel> {
  const entry = carModelEntry(name);
  const pack = transfer && await unpack(transfer);
  const packed = pack?.get(entry.file);
  const png = pack?.get(CAR_PALETTE_FILE);
  if (packed) {
    try {
      return await parse(entry, packed, attempt ??= createLoader(png));
    } catch {
      // The file is also available at its original URL.
    }
  }
  const original = () => {
    const source = attempt ??= createLoader(png);
    return fetchCarBytes(base + entry.file).then((bytes) => parse(entry, bytes, source));
  };
  return retry && !packed ? original().catch(original) : original();
}

async function parse(entry: CarModel["entry"], bytes: ArrayBuffer, { loader, palette }: ReturnType<typeof createLoader>): Promise<CarModel> {
  const [{ scene }, map] = await Promise.all([loadStartupModule(loader.parseAsync(bytes, base)), palette]);
  const source = scene.getObjectByName("body") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | undefined;
  if (!source?.material.map || entry.wheelNodes.some((name) => !(scene.getObjectByName(name) as THREE.Mesh)?.isMesh)) {
    throw new Error(`Incomplete car model ${entry.file}`);
  }
  material ??= carMaterial(map);
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = material!;
    mesh.castShadow = mesh.receiveShadow = true;
    if (!mesh.geometry.hasAttribute("color")) {
      const count = mesh.geometry.getAttribute("position").count;
      mesh.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
    }
  });
  scene.position.z = -entry.sourceCenterZ;
  const template = new THREE.Group();
  const scaled = new THREE.Group();
  scaled.scale.set(...entry.scale);
  scaled.add(scene);
  template.add(scaled);
  const painted = new Map<string, THREE.BufferGeometry>();
  const everyday = entry.paintColumn !== undefined && entry.file !== "taxi.glb" && entry.file !== "delivery.glb";
  let paintGeometry: THREE.BufferGeometry | undefined;
  return {
    entry,
    createInstance(paint, instancedPaint) {
      const instance = template.clone();
      if (entry.paintColumn === undefined || (paint === undefined && !instancedPaint)) return instance;
      const body = instance.getObjectByName("body") as THREE.Mesh;
      if (everyday) {
        paintGeometry ??= makePaintGeometry(source.geometry, entry.paintColumn);
        if (instancedPaint) {
          body.geometry = paintGeometry;
          return instance;
        }
      }
      if (paint === undefined) return instance;
      const colors = typeof paint === "object" && "trim" in paint ? paint : { body: paint };
      const bodyColor = new THREE.Color(colors.body);
      const trim = "trim" in colors && entry.file === "taxi.glb" ? new THREE.Color(colors.trim) : undefined;
      const key = `${bodyColor.getHex()}:${trim?.getHex() ?? ""}`;
      let geometry = painted.get(key);
      if (!geometry && paintGeometry) {
        geometry = paintGeometry.clone();
        bakeCarPaint(geometry, bodyColor);
        painted.set(key, geometry);
      } else if (!geometry) {
        geometry = source.geometry.clone();
        const uv = geometry.getAttribute("uv"), colors = geometry.getAttribute("color");
        const taxiLight = EDITION.id === "es" && !!trim;
        const roof = geometry.getAttribute("position");
        const ivory = taxiLight ? new THREE.Color("#FFF3CE") : undefined;
        const green = taxiLight ? new THREE.Color("#16563F") : undefined;
        for (let i = 0; i < uv.count; i++) {
          const y = uv.getY(i);
          const column = Math.floor(uv.getX(i) * 16);
          // The installed cab has one tapered roof light from source y=1.15 to 1.35.
          if (ivory && green && column === 13 && y >= 0.5 && y < 0.5625 && roof.getY(i) >= 1.149) {
            const color = roof.getY(i) > 1.25 ? ivory : green;
            uv.setXY(i, 12.5 / 16, 8.5 / 16);
            colors.setXYZ(i, color.r, color.g, color.b);
            continue;
          }
          if (column !== entry.paintColumn || y < 0.25 || y >= 0.5) continue;
          // Replace only body paint with a white texel and the requested colour. Keep the kit's gradient.
          const shade = 1 - (y - 0.25) * 1.35;
          // Palette row 6 covers the taxi's hood and lower door panels.
          const color = trim && Math.floor(y * 16) === 6 ? trim : bodyColor;
          uv.setXY(i, 12.5 / 16, 8.5 / 16);
          colors.setXYZ(i, shade * color.r, shade * color.g, shade * color.b);
        }
        painted.set(key, geometry);
      }
      body.geometry = geometry;
      return instance;
    },
  };
}

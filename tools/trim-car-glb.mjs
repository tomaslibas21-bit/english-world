// Usage: node tools/trim-car-glb.mjs <Kenney source.glb> <public model.glb>
import { readFileSync, writeFileSync } from "node:fs";

const [input, output] = process.argv.slice(2);
const source = readFileSync(input);
const jsonSize = source.readUInt32LE(12);
const gltf = JSON.parse(source.toString("utf8", 20, 20 + jsonSize));
const bin = source.subarray(28 + jsonSize);
const { accessors, bufferViews, meshes } = gltf;
gltf.accessors = [];
gltf.bufferViews = [];
gltf.meshes = [];
const data = [];
let offset = 0;

function read(id, stride) {
  const { bufferView, byteOffset = 0, count } = accessors[id];
  const start = (bufferViews[bufferView].byteOffset ?? 0) + byteOffset;
  return bin.subarray(start, start + count * stride);
}

function append(id, bytes, count, target) {
  const view = gltf.bufferViews.length;
  gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
  gltf.accessors.push({ ...accessors[id], bufferView: view, byteOffset: 0, count });
  const padding = (4 - bytes.length % 4) % 4;
  data.push(bytes, Buffer.alloc(padding));
  offset += bytes.length + padding;
  return gltf.accessors.length - 1;
}

const wheels = new Map();
for (const node of gltf.nodes) {
  const sourceMesh = meshes[node.mesh];
  const side = /^wheel-(?:front|back)-(left|right)$/.exec(node.name)?.[1];
  // Front and rear wheels on the same side differ only in their node translation.
  if (wheels.has(side)) {
    node.mesh = wheels.get(side);
    continue;
  }
  const [primitive] = sourceMesh.primitives;
  const attributes = Object.entries(primitive.attributes).filter(([name]) => name !== "TANGENT")
    .map(([name, id]) => {
      const stride = name === "TEXCOORD_0" ? 8 : 12;
      return { name, id, stride, bytes: read(id, stride) };
    });
  const vertices = new Map(), remap = [];
  for (let i = 0; i < accessors[primitive.attributes.POSITION].count; i++) {
    const key = attributes.map(({ bytes, stride }) => bytes.toString("hex", i * stride, (i + 1) * stride)).join(":");
    if (!vertices.has(key)) vertices.set(key, { old: i, index: vertices.size });
    remap.push(vertices.get(key).index);
  }
  const packed = Object.fromEntries(attributes.map(({ name, id, stride, bytes }) => {
    const welded = Buffer.alloc(vertices.size * stride);
    for (const { old, index } of vertices.values()) bytes.copy(welded, index * stride, old * stride, (old + 1) * stride);
    return [name, append(id, welded, vertices.size, 34962)];
  }));
  const indices = Buffer.from(read(primitive.indices, 2));
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < indices.length; i += 2) {
    const index = remap[indices.readUInt16LE(i)];
    indices.writeUInt16LE(index, i);
    min = Math.min(min, index);
    max = Math.max(max, index);
  }
  const indexAccessor = append(primitive.indices, indices, indices.length / 2, 34963);
  Object.assign(gltf.accessors[indexAccessor], { min: [min], max: [max] });
  node.mesh = gltf.meshes.length;
  gltf.meshes.push({ ...sourceMesh, primitives: [{ ...primitive, attributes: packed, indices: indexAccessor }] });
  if (side) wheels.set(side, node.mesh);
}

gltf.buffers[0].byteLength = offset;
const json = Buffer.from(JSON.stringify(gltf));
const jsonChunk = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20);
json.copy(jsonChunk);
const header = Buffer.alloc(20);
header.write("glTF");
header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + jsonChunk.length + offset, 8);
header.writeUInt32LE(jsonChunk.length, 12);
header.write("JSON", 16);
const binaryHeader = Buffer.alloc(8);
binaryHeader.writeUInt32LE(offset);
binaryHeader.write("BIN\0", 4);
writeFileSync(output, Buffer.concat([header, jsonChunk, binaryHeader, ...data]));

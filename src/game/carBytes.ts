// (a file of its own: the build reads the fleet's cars with it too, outside a browser (tools/fleet-pack-plugin.ts), so nothing of the game may come in with it)
const MAX_CAR_ASSET_BYTES = 2 * 1024 * 1024;

export function readCarBytes(body: ReadableStream<Uint8Array>, signal?: AbortSignal) {
  let size = 0;
  const limited = body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > MAX_CAR_ASSET_BYTES) throw new Error("Car asset is too large");
      controller.enqueue(chunk);
    },
  }), { signal });
  return new Response(limited).arrayBuffer();
}

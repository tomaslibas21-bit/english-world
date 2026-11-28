import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Record the same output as the speaker, including buffered voice and the surf mix under it.
export function installSurfRecoveryAudio(page) {
  return page.addInitScript(() => {
    const outputs = new WeakMap();
    const connect = AudioNode.prototype.connect;
    const output = (ctx) => {
      if (!outputs.has(ctx)) {
        const stream = ctx.createMediaStreamDestination(), meter = ctx.createAnalyser();
        meter.fftSize = 512;
        connect.call(meter, stream);
        outputs.set(ctx, { stream, meter });
      }
      return outputs.get(ctx);
    };
    AudioNode.prototype.connect = function (destination, ...args) {
      const result = connect.call(this, destination, ...args);
      if (this.context instanceof AudioContext && destination === this.context.destination) {
        connect.call(this, output(this.context).meter, args[0] ?? 0, 0);
      }
      return result;
    };
    window.__startSurfRecoveryAudio = () => {
      const ctx = window.__ew.audio.context();
      const { stream, meter } = output(ctx);
      const recorder = new MediaRecorder(stream.stream, { mimeType: "audio/webm;codecs=opus" });
      const samples = new Float32Array(meter.fftSize);
      let peak = 0;
      const watch = setInterval(() => {
        meter.getFloatTimeDomainData(samples);
        for (const value of samples) peak = Math.max(peak, Math.abs(value));
      }, 35);
      const chunks = [];
      recorder.ondataavailable = ({ data }) => chunks.push(data);
      recorder.start();
      window.__finishSurfRecoveryAudio = () => new Promise((resolve) => {
        recorder.onstop = async () => {
          clearInterval(watch);
          resolve({ peak, data: Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer())) });
        };
        recorder.stop();
      });
      return ctx.state;
    };
  });
}

export async function saveSurfRecoveryAudio(page, folder, name) {
  const { data, peak } = await page.evaluate(() => window.__finishSurfRecoveryAudio());
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, `${name}-recovery.webm`), Buffer.from(data));
  return { bytes: data.length, peak };
}

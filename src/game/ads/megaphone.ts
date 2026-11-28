import { AD_VOICE, adSentences } from "../../content/ads";
import type { Ad } from "../../content/ads/types";
import { audio } from "../audio";

function wait(ms: number, signal: AbortSignal) {
  if (signal.aborted) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const end = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", end);
      resolve();
    };
    const timer = setTimeout(end, ms);
    signal.addEventListener("abort", end, { once: true });
  });
}

const drive = new Float32Array(257);
for (let i = 0; i < drive.length; i++) drive[i] = Math.tanh(1.65 * (2 * i / (drive.length - 1) - 1));

/** Dry town recordings through a small speaker, plus a single quiet reflection. */
export async function announce(ad: Ad, signal: AbortSignal, subtitle: (line: number) => void) {
  const lines = adSentences(ad);
  const ctx = audio.context();
  const output = ctx?.createGain();
  if (output && ctx) {
    output.gain.value = Math.min(audio.sounds, 1) * 0.32;
    output.connect(ctx.destination);
    signal.addEventListener("abort", () => output.disconnect(), { once: true });
    if (ctx.state === "running" && audio.sounds > 0) {
      for (const [i, hz] of [659.25, 783.99].entries()) {
        const when = ctx.currentTime + i * 0.17;
        const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
        oscillator.type = "triangle";
        oscillator.frequency.value = hz;
        envelope.gain.setValueAtTime(0.001, when);
        envelope.gain.exponentialRampToValueAtTime(0.18, when + 0.015);
        envelope.gain.exponentialRampToValueAtTime(0.001, when + 0.16);
        oscillator.connect(envelope).connect(output);
        oscillator.start(when);
        oscillator.stop(when + 0.17);
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
      }
    }
  }
  try {
    // Start preparing the recording during the chime. Missing lines still have timed captions.
    const clip = (say: string) => ctx?.state === "running" && audio.sounds > 0 && audio.volume > 0
      ? audio.effectRecording(AD_VOICE, say, signal)?.catch(() => undefined) : undefined;
    let pending = clip(lines[0].say);
    await wait(400, signal);
    for (const [i, line] of lines.entries()) {
      if (signal.aborted) return;
      const buffer = await pending;
      if (signal.aborted) return;
      subtitle(i);
      const next = lines[i + 1];
      pending = next && clip(next.say);
      if (ctx?.state === "running" && output && buffer) {
        const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), distortion = ctx.createWaveShaper();
        const delay = ctx.createDelay(0.12), echo = ctx.createGain(), gain = ctx.createGain();
        filter.type = "bandpass";
        filter.frequency.value = 1470;
        filter.Q.value = 0.8;
        distortion.curve = drive;
        delay.delayTime.value = 0.082;
        echo.gain.value = 0.17;
        gain.gain.value = audio.volume;
        source.buffer = buffer;
        source.connect(filter).connect(distortion).connect(gain).connect(output);
        gain.connect(delay).connect(echo).connect(output);
        source.start();
        try { await wait((buffer.duration + 0.12) * 1000, signal); }
        finally {
          source.stop();
          for (const node of [source, filter, distortion, gain, delay, echo]) node.disconnect();
        }
      } else await wait(Math.max(1350, line.en.length * 58), signal);
    }
  } finally {
    output?.disconnect();
  }
}

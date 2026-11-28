import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8311";
const storage = process.env.WORLD_STORAGE || "puerto-colibri";
const shots = process.env.WORLD_SHOTS || process.env.B22_OUT;

export const poolViewports = [[1280, 800], [390, 844], [390, 664]];

export async function launchPoolBrowser() {
  if (shots) await mkdir(shots, { recursive: true });
  const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
  return chromium.launch({
    channel: process.env.WORLD_BROWSER_CHANNEL || "chromium",
    headless: true,
    ignoreDefaultArgs: ["--mute-audio"],
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  });
}

export async function poolPage(browser, [width, height], { completed = false, sound = false, slowVoice = false, reducedMotion } = {}) {
  const phone = Math.min(width, height) === 390;
  const label = `${width}x${height}`;
  const context = await browser.newContext({
    viewport: { width, height }, reducedMotion, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  if (!sound) await page.route(/\.mp3(?:\?|$)/, (route) => route.fulfill({ status: 204, body: "" }));
  const progress = {
    version: 1,
    profile: { name: "Ana", surname: "Tester", gender: "f", lookId: "f1", look: {
      skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d6f", bottom: "#264653",
    } },
    settings: { v: 6, play: "town", quality: "low", scenes: false, volume: sound ? 0.8 : 0, sounds: sound ? 0.75 : 0, slowVoice, cameraFollow: true },
    sits: completed ? { "x09-alberca": { visits: 1, completions: 1, used: [], twists: [], memory: {} } } : {},
    phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: -88, z: -16, rot: Math.PI },
    coach: { done: true, run: true, view: true, seen: { list: true } },
  };
  await page.addInitScript(([prefix, save]) => {
    localStorage.setItem(`${prefix}-progress-v1`, save);
    sessionStorage.setItem("ew-play-now", "1");
    window.SpeechRecognition = undefined;
    window.webkitSpeechRecognition = undefined;
  }, [storage, JSON.stringify(progress)]);
  return {
    page, context, phone, label, errors,
    timeline: async (data) => {
      if (shots) await writeFile(`${shots}/pool-${label}-timeline.json`, JSON.stringify(data, null, 2));
    },
    audio: async () => {
      if (!shots) return;
      const encoded = await page.evaluate(() => window.__poolAudio?.());
      if (encoded) await writeFile(`${shots}/pool-${label}-audio.webm`, Buffer.from(encoded, "base64"));
    },
    open: (params = {}) => {
      const url = new URL(base);
      for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
      return page.goto(url.href, { waitUntil: "domcontentloaded" });
    },
    shot: async (name) => {
      if (shots) await page.screenshot({ path: `${shots}/pool-${label}-${name}.png` });
    },
  };
}


/** The renderer frames and input timestamps are in the game clock. Audio also records the wall-clock timestamps. */
export function capturePoolAudio() {
  const { audio } = window.__ew;
  const context = audio.context();
  if (!context || !window.MediaRecorder) return;
  const mix = context.createMediaStreamDestination();
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (destination, ...ports) {
    const result = connect.call(this, destination, ...ports);
    if (this.context === context && destination === context.destination) connect.call(this, mix, ...ports);
    return result;
  };
  for (const bus of [audio.out(context), audio.fx(context)]) bus.connect(mix);
  const voice = audio.media();
  let voiceTrack;
  voice.addEventListener("playing", () => {
    try {
      const stream = voice.captureStream();
      if (!stream.getAudioTracks().length) return;
      voiceTrack?.disconnect();
      voiceTrack = context.createMediaStreamSource(stream);
      voiceTrack.connect(mix);
    } catch { /* Decoded recordings and effects still run through the buses. */ }
  });
  const recorder = new MediaRecorder(mix.stream, { mimeType: "audio/webm" });
  const chunks = [];
  recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
  recorder.start();
  window.__poolAudio = () => new Promise((resolve) => {
    recorder.onstop = () => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.readAsDataURL(new Blob(chunks, { type: recorder.mimeType }));
    };
    recorder.stop();
  });
  return Date.now();
}

import { createServer } from "node:http";
import { readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const modulePath = process.env.WORLD_PLAYWRIGHT_MODULE;
if (!modulePath || process.argv.length < 3) {
  console.error("Usage: WORLD_PLAYWRIGHT_MODULE=/absolute/path/to/playwright-core/index.mjs node chrome-asr.mjs LIST.json [LIST.json ...]");
  process.exit(2);
}
const { chromium } = await import(pathToFileURL(path.resolve(modulePath)).href);
const server = createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end("<!doctype html><meta charset=utf-8><title>Hear check</title>");
});
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
const url = `http://127.0.0.1:${server.address().port}/`;

async function recognize(wav, lang) {
  const size = (await stat(wav)).size;
  const timeout = Math.max(18000, Math.ceil(size / 32000 * 1000) + 12000);
  const browser = await chromium.launch({
    channel: "chrome",
    headless: false,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${wav}%noloop`,
    ],
  });
  try {
    const context = await browser.newContext({ permissions: ["microphone"] });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 10000 });
    // Invoke recognition from a user gesture in the page; do not start a second microphone stream.
    await page.evaluate(({ lang, timeout }) => {
      const button = document.createElement("button");
      button.textContent = "Recognize";
      document.body.append(button);
      window.hearResult = new Promise((resolve) => {
        button.addEventListener("click", () => {
          if (!window.webkitSpeechRecognition) {
            resolve({ text: "", error: "webkitSpeechRecognition unavailable" });
            return;
          }
          const recognition = new window.webkitSpeechRecognition();
          recognition.lang = lang;
          recognition.continuous = false;
          recognition.interimResults = true;
          recognition.maxAlternatives = 4;
          let final = [], interim = "", done = false, grace;
          const deadline = setTimeout(() => {
            try { recognition.stop(); } catch { /* the recognizer may already be stopping */ }
            grace = setTimeout(() => finish("timeout"), 2000);
          }, timeout);
          function finish(error) {
            if (done) return;
            done = true;
            clearTimeout(deadline);
            clearTimeout(grace);
            const text = final.map((segment) => segment[0]).join(" ").trim();
            const alternatives = final.flatMap((segment, index) => segment.slice(1).map((alt) =>
              final.map((s, i) => i === index ? alt : s[0]).join(" ").trim()));
            resolve(text ? { text, alternatives: [...new Set(alternatives)] } :
              { text: "", ...(error && error !== "no-speech" ? { error } : {}), ...(interim ? { interim } : {}) });
          }
          recognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const result = event.results[i];
              if (result.isFinal) final[i] = Array.from(result, (alternative) => alternative.transcript.trim());
              else interim = result[0].transcript.trim();
            }
          };
          recognition.onerror = (event) => finish(event.error);
          recognition.onend = () => finish();
          try { recognition.start(); } catch (error) { finish(String(error)); }
        }, { once: true });
      });
    }, { lang, timeout });
    await page.getByRole("button", { name: "Recognize" }).click({ timeout: 10000 });
    return await page.evaluate(() => window.hearResult);
  } finally {
    await browser.close();
  }
}

try {
  for (const listPath of process.argv.slice(2)) {
    const list = JSON.parse(await readFile(listPath, "utf8"));
    const town = list[0]?.town;
    if (town !== "mh" && town !== "pc") throw new Error(`No town in ${listPath}`);
    const directory = path.dirname(path.resolve(listPath));
    const report = path.join(directory, `${town}-chrome-transcripts.json`);
    const old = await readFile(report, "utf8").then(JSON.parse, (error) => {
      if (error.code !== "ENOENT") throw error;
      return [];
    });
    const results = new Map(old.map((row) => [row.audioKey, row]));
    const keys = [...new Set(list.filter((line) => line.clip).map((line) => line.audioKey))];
    let consecutiveErrors = 0;
    for (const [i, audioKey] of keys.entries()) {
      const wav = path.join(directory, "wav", `${audioKey}.wav`);
      const wavTimestamp = (await stat(wav)).mtimeMs;
      const oldResult = results.get(audioKey);
      if (oldResult?.wavTimestamp === wavTimestamp && !oldResult.error) continue;
      const result = await recognize(wav, town === "mh" ? "en-US" : "es-MX");
      results.set(audioKey, { audioKey, wavTimestamp, ...result });
      await writeFile(report + ".tmp", JSON.stringify([...results.values()], null, 2) + "\n");
      await rename(report + ".tmp", report);
      console.error(`${town} ${i + 1}/${keys.length} ${audioKey}${result.error ? " " + result.error : ""}`);
      consecutiveErrors = result.error ? consecutiveErrors + 1 : 0;
      if (consecutiveErrors >= 3) throw new Error("Three consecutive Chrome recognition errors. The transcript file can be resumed.");
    }
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
}

import { copyFileSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const [previewAudioDir, phraseArchiveDir, seaMusic] = process.argv.slice(2);
if (!previewAudioDir || !phraseArchiveDir || !seaMusic) {
  console.error("Usage: node tools/restore-ride-preview-audio.mjs <built audio directory> <phrase archive directory> <archived sea music.mp3>");
  process.exit(1);
}

// These recordings live alongside the voices but are absent from the voice manifest.
const { recordings } = JSON.parse(readFileSync(join(previewAudioDir, "phrase-clip-index.json"), "utf8"));
if (!Array.isArray(recordings) || !recordings.length || recordings.some(name => !/^ph-[a-f0-9]{10}\.mp3$/.test(name))) {
  throw new Error("Invalid phrase recording index");
}

const files = recordings.map(name => ({ name, source: join(phraseArchiveDir, name) }));
files.push({ name: "bed_sea.mp3", source: seaMusic });
for (const { source } of files) {
  const stat = statSync(source, { throwIfNoEntry: false });
  if (!stat?.isFile() || !stat.size) throw new Error(`Missing archived recording: ${source}`);
}
for (const { name, source } of files) copyFileSync(source, join(previewAudioDir, name));
console.log(`Restored ${recordings.length} phrase recordings and the sea music in ${previewAudioDir}`);

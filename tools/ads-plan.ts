import { ads, adUtterances } from "./ad-utterances";

const clips = adUtterances();
const characters = clips.reduce((total, line) => total + Array.from(line.say).length, 0);
const seconds = clips.reduce((total, line) => total + 0.42 * line.say.split(/\s+/).length + 0.4, 0);
const radio = clips.filter((line) => line.where.startsWith("ads/radio/")).length;

console.log(`${clips.length} clips (${clips.length - radio} reading lines, ${radio} radio take${radio === 1 ? "" : "s"}), ${characters} characters, about ${(seconds / 60).toFixed(1)} minutes`);
for (const { id, picture } of ads) {
  if (picture.kind === "new") console.log(`${id} new: ${picture.prompt}`);
  if (picture.kind === "render") console.log(`${id} render: ${picture.ref}`);
}

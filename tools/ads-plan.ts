import { ads, adUtterances } from "./ad-utterances";

const clips = adUtterances();
const radio = clips.filter((clip) => clip.where.startsWith("ads/radio/")).length;
const characters = clips.reduce((sum, clip) => sum + Array.from(clip.say).length, 0);
const words = clips.reduce((sum, clip) => sum + clip.say.split(/\s+/).length, 0);

console.log(`${ads.length} ads · ${clips.length - radio} reading and truck clips · ${radio} continuous radio takes`);
console.log(`${characters} characters · about ${(words / 140).toFixed(1)} minutes of speech at 140 words/minute`);
for (const { id, picture } of ads) {
  if (picture.kind === "new") console.log(`${id}  new     ${picture.prompt}`);
  if (picture.kind === "render") console.log(`${id}  render  ${picture.ref}`);
}

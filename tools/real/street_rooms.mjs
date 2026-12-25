// The same view as the street gets later, small enough to keep all the houses in sight.
// Run after peek_pack.py. Leave some room around each picture for the texture filter.
// EDITION=en: Maple Harbor's pictures from public/real-en/rooms, and its own street.webp beside them.
import fs from "node:fs";
import sharp from "sharp";
const rooms = Object.keys(JSON.parse(fs.readFileSync("src/game/real/rooms/peeks.json","utf8"))).sort();
const shared = "public/real/rooms/", base = process.env.EDITION === "en" ? "public/real-en/rooms/" : shared, pictures = [];
for (const [i, id] of rooms.entries()) {
  const own = base + id + "-in-s.webp", input = fs.readFileSync(fs.existsSync(own) ? own : shared + id + "-in-s.webp");
  const tile = await sharp(input.subarray(0,8+input.readUInt32LE(4))).resize(192,72).extend({top:4,bottom:4,left:4,right:4,extendWith:"copy"}).png().toBuffer();
  pictures.push({input:tile,left:(i%5)*200,top:Math.floor(i/5)*80});
}
const out = await sharp({create:{width:1000,height:80*Math.ceil(rooms.length/5),channels:3,background:"#222"}}).composite(pictures).webp({quality:72,effort:5}).toFile(base+"street.webp");
console.log(rooms.length,"rooms",out.size,"bytes");

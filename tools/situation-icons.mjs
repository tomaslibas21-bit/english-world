// Writes src/ui/situationIconNodes.gen.ts from the Lucide and game icons named in situationIcons.ts.
// Lucide is not a dependency of the game: unpack its `lucide-static` package somewhere (`npm pack lucide-static`, then
// `tar xzf`) and run   node tools/situation-icons.mjs /path/to/package
// after changing the list. ISC license: docs/licenses/lucide.txt.
import fs from "node:fs";
const dir = process.argv[2];
if (!dir) { console.error("usage: node tools/situation-icons.mjs /path/to/lucide-static/package"); process.exit(1); }
const nodes = JSON.parse(fs.readFileSync(`${dir}/icon-nodes.json`, "utf8"));
const version = JSON.parse(fs.readFileSync(`${dir}/package.json`, "utf8")).version;
const list = fs.readFileSync("src/content/situationIcons.ts", "utf8");
const names = [...new Set([...list.matchAll(/^\s*"[^"]+":\s*"([a-z0-9-]+)"/gm)].map((m) => m[1]))];
const gamePaths = { seashell: "SEASHELL_PATH", clapperboard: "CLAPPER_PATH", coconut: "COCONUT_PATH" };
const gameNames = names.filter((n) => Object.hasOwn(gamePaths, n));
const lucideNames = names.filter((n) => !Object.hasOwn(gamePaths, n)).sort();
const missing = lucideNames.filter((n) => !nodes[n]);
if (missing.length) { console.error("not in Lucide: " + missing.join(", ")); process.exit(1); }
const out = [
  "// Written by tools/situation-icons.mjs from the registry in src/content/situationIcons.ts.",
  `// Lucide shapes: lucide-static ${version} (ISC license, docs/licenses/lucide.txt). Other shapes come from the game.`,
  ...(gameNames.length ? [`import { ${gameNames.map((n) => gamePaths[n]).join(", ")} } from "./icons";`, ""] : []),
  "export type IconNode = [tag: string, attrs: Record<string, string | number>];",
  "export const SITUATION_ICON_NODES: Record<string, IconNode[]> = {",
  ...lucideNames.map((n) => `  ${JSON.stringify(n)}: ${JSON.stringify(nodes[n])},`),
  ...gameNames.map((n) => `  ${JSON.stringify(n)}: [["path",{"d":${gamePaths[n]}}]],`),
  "};",
  "",
];
fs.writeFileSync("src/ui/situationIconNodes.gen.ts", out.join("\n"));
console.log(`${lucideNames.length} icons from lucide-static ${version}, ${names.length - lucideNames.length} from the game`);

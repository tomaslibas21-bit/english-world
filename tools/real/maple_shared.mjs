// Cinematic files without a Maple Harbor replacement, including lazy chunks and workers.
// tools/real/heavy.sh node tools/real/maple_shared.mjs [--list]   (from the repository root)
import fs from "node:fs";
import path from "node:path";
import { build } from "vite";
import { editionOverlay } from "../edition-overlay.mjs";

process.env.VITE_EDITION = "en";
process.env.VITE_WORLD_STYLES = "1";
const code = new Set(), own = new Set(), base = new Set();
function graph() {
  return {
    name: "maple-shared",
    generateBundle(_, bundle) {
      for (const chunk of Object.values(bundle)) if (chunk.type === "chunk")
        for (const [file, info] of Object.entries(chunk.modules)) {
          if (!info.renderedLength) continue;
          const name = path.relative(".", file.split("?")[0]);
          if (name.startsWith("src/editions/en/game/real/")) own.add(name);
          else if (name.startsWith("src/game/real/")) {
            (fs.existsSync(name.replace("src/", "src/editions/en/")) ? base : code).add(name);
          }
        }
    },
  };
}
await build({
  logLevel: "error", plugins: [graph()],
  worker: { plugins: () => [editionOverlay("en"), graph()] },
  build: { write: false, copyPublicDir: false, outDir: "node_modules/.maple-audit" },
});
const list = process.argv.includes("--list");
function group(label, files) {
  const paths = [...files].sort();
  console.log(label, paths.length, "files,", paths.reduce((n, f) => n + fs.statSync(f).size, 0), "source bytes");
  if (list) for (const f of paths) console.log(f);
}
group("English modules", own);
group("Base modules used by their own override", base);
group("Shared modules", code);
const files = fs.readdirSync("public/real", { recursive: true })
  .filter(f => fs.statSync("public/real/" + f).isFile() && !fs.existsSync("public/real-en/" + f))
  .map(f => "public/real/" + f);
for (const ext of ["webp", "bin", "woff2", "json", "txt"])
  group("Shared candidates, including unused files: " + ext, files.filter(f => f.endsWith("." + ext)));

// Maple Harbor's own pictures, light and shapes for the realistic look (tools/real/maple/README.md). Whatever lies in public/real-en/ takes the place of the file with the same name in public/real/
// when the game is the English edition; everything else is shared. The game itself knows nothing of it: it asks for /real/… as always.
import fs from "node:fs"; import path from "node:path";
const TYPES = { ".webp": "image/webp", ".bin": "application/octet-stream", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
export function realFiles(edition) {
  let root = "", out = "", styles = false;
  return {
    name: "real-files",
    configResolved(c) { root = path.join(c.publicDir || path.join(c.root, "public"), "real-en"); out = path.resolve(c.root, c.build.outDir); styles = c.env.VITE_WORLD_STYLES === "1"; },
    configureServer(server) {
      if (edition !== "en") return;
      server.middlewares.use((q, r, next) => {
        const m = /\/real\/([^?#]+)/.exec(q.url ?? ""); if (!m || !/^(GET|HEAD)$/.test(q.method)) return next();
        const f = path.join(root, path.normalize(decodeURIComponent(m[1]))); if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return next();
        r.setHeader("Content-Type", TYPES[path.extname(f)] ?? "application/octet-stream"); r.setHeader("Cache-Control", "no-cache"); fs.createReadStream(f).pipe(r);
      });
    },
    // (a build: its files are laid over the shared ones; the Spanish edition leaves them out, and so does the regular game, which has no world styles: vite.config.ts)
    closeBundle() { const own = path.join(out, "real-en"); if (!fs.existsSync(own)) return; if (edition === "en" && styles) fs.cpSync(own, path.join(out, "real"), { recursive: true }); fs.rmSync(own, { recursive: true, force: true }); },
  };
}

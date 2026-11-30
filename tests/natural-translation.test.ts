import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { naturalSignals } from "../tools/gloss-audit";

test("identifies gloss chunks that need a natural reading", () => {
  expect(naturalSignals({ glossChunks: ["Enjoy", "your", "visit."] })).toEqual([]);
  expect(naturalSignals({ glossChunks: ["For", "to-serve-you.", "—", "it costs"] }))
    .toEqual(["dash", "hyphen", "multi-word"]);
});

test("in-scope literal chunks have a natural translation", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  try {
    execFileSync(process.execPath, ["--import", "tsx", "tools/gloss-audit.ts", "--nat-lint"], {
      cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (error && typeof error === "object" && "stderr" in error && error.stderr) {
      throw new Error(String(error.stderr));
    }
    throw error;
  }
}, 60_000);

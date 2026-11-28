import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "vitest";

test("in-scope learner glosses introduce no new literal-gloss flags", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  try {
    execFileSync(process.execPath, ["--import", "tsx", "tools/gloss-audit.ts", "--lint"], {
      cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (error && typeof error === "object" && "stderr" in error && error.stderr) {
      throw new Error(String(error.stderr));
    }
    throw error;
  }
}, 60_000);

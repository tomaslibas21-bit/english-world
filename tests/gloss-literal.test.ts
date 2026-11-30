import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { compare } from "../tools/gloss-audit";

const row = (file: string, id: string, en = "You are ready.", lt = "Tu pasiruošęs.") => ({
  town: "MH" as const, layer: "MH-lt" as const, file, id, format: "sentence" as const,
  targetChunks: [en], glossChunks: [lt], nat: lt, live: true,
});

test("new and changed rows remain in scope in P25–P30", () => {
  const file = "src/content/situations/p30-start-over.ts";
  const old = row(file, "lines.old[0]");
  const changed = row(file, "lines.changed[0]", "You are here.");
  const added = row(file, "lines.new[0]");
  const intro = row("src/content/scene-intros.json", "p30-start-over[0]");
  const results = compare([old, { ...changed, glossChunks: ["Tu esi čia."] }, added, intro], [old, changed]);
  expect(results.find((r) => r.id === old.id)).toMatchObject({ live: true, inScope: false, change: "unchanged" });
  for (const id of [changed.id, added.id, intro.id]) {
    expect(results.find((r) => r.id === id)).toMatchObject({ live: false, inScope: true });
    expect(results.find((r) => r.id === id)?.flags).toContain("long_chunk");
  }
});

test("wording can move within a file while a copy in a new file remains in scope", () => {
  const old = row("src/content/situations/p25-used-car.ts", "lines.old[0]");
  const moved = { ...old, id: "lines.moved[0]" };
  const copied = { ...old, file: "src/content/scene-intros.json", id: "p25-used-car[0]" };
  const results = compare([moved, copied], [old]);
  expect(results.find((r) => r.id === moved.id)).toMatchObject({ inScope: false, change: "unchanged" });
  expect(results.find((r) => r.id === copied.id)).toMatchObject({ live: false, inScope: true, change: "new" });
});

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

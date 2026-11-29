import { expect, it } from "vitest";
import { compare, glossFlags } from "../../tools/gloss-audit";

const row = (file: string, id: string, layer: "PC-en" | "PC-lt" = "PC-en", gloss = "Hi!") => ({
  town: "PC" as const, layer, file, id, format: "sentence" as const,
  targetChunks: ["¡Hola!"], glossChunks: [gloss], nat: "Hello!", live: true,
});

it.each(["PC-en", "PC-lt"] as const)("keeps new-file p25 rows in scope for %s when their wording exists elsewhere", (layer) => {
  const original = row("src/editions/es/content/situations/p25-used-car.ts", "lines.greet[0]", layer);
  const copy = row(layer === "PC-en" ? "src/editions/es/content/scene-intros.json" : "src/editions/es-lt/content/scene-intros.json", "p25-used-car[0]", layer);
  expect(compare([copy], [original])[0]).toMatchObject({ change: "new", live: false, inScope: true });
});

it("keeps changed original p30 rows in scope and only unchanged originals live", () => {
  const original = row("src/editions/es/content/situations/p30-start-over.ts", "lines.greet[0]");
  expect(compare([original], [original])[0]).toMatchObject({ change: "unchanged", live: true, inScope: false });
  expect(compare([{ ...original, glossChunks: ["Hello!"] }], [original])[0]).toMatchObject({ change: "changed", live: false, inScope: true });
});

it("matches reindexed wording within the same file without treating a new-file duplicate as a move", () => {
  const original = row("src/editions/es/content/scene-intros.json", "p30-start-over[0]");
  const moved = { ...original, id: "p30-start-over[1]" };
  expect(compare([moved], [original])[0]).toMatchObject({ change: "unchanged", inScope: false });
  const copy = { ...moved, file: "src/editions/es-lt/content/new-intros.json" };
  expect(compare([moved, copy], [original]).find((r) => r.file === copy.file)).toMatchObject({ change: "new", inScope: true });
});

it("recognizes an inverted progressive auxiliary while still rejecting a missing predicate copula", () => {
  const base = row("src/editions/es-lt/tables/x10-loteria.json", "verse", "PC-lt");
  expect(glossFlags({ ...base, targetChunks: ["Tocando", "su", "bandolón,", "está", "el", "mariachi", "Simón."],
    glossChunks: ["Groja", "savo", "didele mandolina,", "—", "—", "mariačis", "Simón."] })).not.toContain("dash_content");
  expect(glossFlags({ ...base, targetChunks: ["Está", "cansado."], glossChunks: ["—", "pavargęs."] })).toContain("dash_content");
});

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

type Item = { id?: string; en: string; lt: string; contextHint?: string };
type Group = { items: Item[] };
type Deck = { situations: Record<string, Group[]> };

/** Apply context decisions to the existing Žaidimas deck export, preserving IDs and deck metadata. */
export async function annotateGamePhraseDeck<T extends Deck>(deck: T): Promise<T> {
  const [{ dropsPhrase }, { phraseContextHint }] = await Promise.all([
    import("../src/content/phrase-context"), import("../src/content/phrase-card-ui"),
  ]);
  const situations = Object.fromEntries(Object.entries(deck.situations).map(([id, groups]) => [
    id, groups.map((group) => ({ ...group, items: group.items.flatMap((item) => {
      if (dropsPhrase(item.en, item.lt)) return [];
      const { contextHint: _previous, ...row } = item;
      const contextHint = phraseContextHint(item.en, item.lt);
      return [contextHint ? { ...row, contextHint } : row];
    }) })).filter(({ items }) => items.length),
  ]));
  return { ...deck, situations };
}

async function main() {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw new Error("Usage: node --import tsx tools/export-game-phrase-context.ts INPUT.json OUTPUT.json");
  await import(new URL("./edition-hook.mjs", import.meta.url).href);
  const deck: Deck = JSON.parse(readFileSync(input, "utf8"));
  writeFileSync(output, JSON.stringify(await annotateGamePhraseDeck(deck)) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}

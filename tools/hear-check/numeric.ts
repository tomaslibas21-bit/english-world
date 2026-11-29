import { surfaceTokens } from "../../src/convo/normalize";
import { readInt } from "../../src/convo/slots";

/** Read explicit quantities with the edition's own number reader for the audit comparison. */
export function quantities(text: string): number[] {
  const words = surfaceTokens(text);
  const values: number[] = [];
  for (let i = 0; i < words.length; i++) {
    const number = readInt(words, i, false).sort((a, b) => b.end - a.end)[0];
    if (!number) continue;
    values.push(number.value);
    i = number.end - 1;
  }
  return values;
}

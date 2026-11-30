import HEAR_FORMS from "../../content/cave-hear-forms.json";
import { hasNegation } from "../../convo/speech";
import { surfaceTokens } from "../../convo/normalize";

export function saidBack(text: string, phrase: string, forms = true) {
  const heard = surfaceTokens(text), expected = surfaceTokens(phrase);
  if (!heard.length || !expected.length || hasNegation(text) !== hasNegation(phrase)) return false;
  const aliases = HEAR_FORMS as Record<string, string[]>;
  if (forms && aliases[expected.join(" ")]?.some?.((form) => surfaceTokens(form).join(" ") === heard.join(" "))) return true;
  const matches = new Uint8Array(expected.length + 1);
  for (const word of heard) {
    let previous = 0;
    for (let i = 1; i <= expected.length; i++) {
      const old = matches[i];
      matches[i] = word === expected[i - 1] ? previous + 1 : Math.max(old, matches[i - 1]);
      previous = old;
    }
  }
  const n = matches[expected.length];
  return n / expected.length >= (expected.length <= 3 ? 1 : 0.8) && n / heard.length >= 0.6;
}

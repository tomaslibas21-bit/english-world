import { normalizeLearnerName } from "../state/learnerName";
import { foldAccents, normalizedVariants, surfaceTokens, tokenizeInput, type Tokens } from "./normalize";

export const nameKey = (name: string) => foldAccents(name.toLowerCase())
  .replace(/[’‘ʼ'`´]/gu, "").trim().replace(/[\s\p{Pd}]+/gu, " ");

interface Capture {
  name: string;
  from: number;
  to: number;
  value: unknown;
}

export interface NameSpan {
  start: number;
  end: number;
  value: string;
}

const sameTokens = (a: Tokens, b: Tokens) => a.length === b.length && a.every((t, i) => t === b[i]);

/** Locate the captured name in the original input. Replacing a candidate with a marker checks its
 * grammatical position even after fillers, contractions and punctuation changed the token offsets. */
export function originalNameSpan(text: string, tokens: Tokens, cap: Capture, rewrite: (tokens: Tokens) => Tokens | null): NameSpan | undefined {
  const words = [...text.matchAll(/\p{L}[\p{L}\p{M}]*(?:['’‘ʼ]+[\p{L}\p{M}]+)*/gu)];
  const marker = "qzxlearnernamexzq";
  const expected = [...tokens.slice(0, cap.from), marker, ...tokens.slice(cap.to)];
  const matched = tokens.slice(cap.from, cap.to);
  for (let i = 0; i + matched.length <= words.length; i++) {
    const last = words[i + matched.length - 1];
    const start = words[i].index!;
    const end = last.index! + last[0].length;
    const original = text.slice(start, end);
    if (!/^[\p{L}\p{M}\p{Pd}\s'’‘ʼ]+$/u.test(original)) continue;
    if (!normalizedVariants(surfaceTokens(original)).some((v) => sameTokens(v, matched))) continue;
    const probe = text.slice(0, start) + marker + text.slice(end);
    if (tokenizeInput(probe).variants.some((v) => sameTokens(v, expected) || sameTokens(rewrite(v) ?? [], expected))) {
      return { start, end, value: normalizeLearnerName(original) };
    }
  }
}

export function displayNames(text: string, parsed?: { source: string; names: NameSpan[] }): string {
  if (parsed?.source !== text) return text;
  for (const { start, end, value } of [...parsed.names].sort((a, b) => b.start - a.start)) {
    text = text.slice(0, start) + value + text.slice(end);
  }
  return text;
}

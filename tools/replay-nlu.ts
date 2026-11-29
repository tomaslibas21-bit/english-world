// The dialogue engine marks handled segments on its parse. Give each replay a fresh copy.
import type { Nlu } from "../src/convo/nlu";

export type ParseCache = Map<string, ReturnType<Nlu["parse"]>>;

export function memoizeParse(nlu: Nlu, cache: ParseCache = new Map()) {
  const parse = nlu.parse.bind(nlu);
  nlu.parse = (text, expected, primary) => {
    const key = JSON.stringify([text, expected, primary]);
    let result = cache.get(key);
    if (!result) {
      result = parse(text, expected, primary);
      cache.set(key, result);
    }
    return structuredClone(result);
  };
  return nlu;
}

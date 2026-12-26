// Runs beside the page: works out the sounds that are asked for (bank.ts) and hands them over.
import { make, thrifty } from "./bank";
import type { Take } from "./dsp";

const me = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void; onmessage: ((e: MessageEvent<{ name: string; thrift: boolean }>) => void) | null };
let once = false;
me.onmessage = ({ data: { name, thrift } }) => {
  if (thrift && !once) { once = true; thrifty(); }
  let takes: Take[] = []; try { takes = make(name); } catch (e) { console.warn("sound", name, e); } me.postMessage({ name, takes }, takes.flatMap((t) => t.ch.map((c) => c.buffer as ArrayBuffer)));
};

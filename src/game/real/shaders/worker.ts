// Beside the page: see make.ts.
import { make, type Job, type Say } from "./make";

const say: Say = { over: false, quiet: false, one: null };
self.onmessage = (e: MessageEvent<Job | Say>) => { if ("url" in e.data) make(new OffscreenCanvas(8, 8), e.data, say, (made, of, need) => self.postMessage({ made, of, need })).then((r) => self.postMessage(r), () => self.postMessage(null)); else Object.assign(say, e.data); };

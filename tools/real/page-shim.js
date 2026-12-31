// The game (Puerto Colibrí or Maple Harbor: page-editions.mjs) as one page. A page may only have so many files, so most of the game's small ones travel together in packs
// (x/*.json: name -> the file as base64 text; x/*.webp: a strip, whose frames are the pictures). This script comes before the game and answers for them: whatever the game asks for by its
// usual address (fetch, pictures) comes out of its pack, and the game needn't know. tools/real/pack_game.mjs writes the packs
// and puts this file, with the two lists below, into index.html.
(() => {
  const PACKS = /*PACKS*/{};  // pack -> { folder: "file file file" }; a name that ends in .webp: a strip of pictures, in this order
  const START = /*START*/{};  // what the game needs right after the title page: { both: [...], pc: [...], phone: [...], who: { m: [...], f: [...] }, then: the same once more, for what can come a little later }
  const SAY = /*SAY*/{};      // what the page's own lines say, the language one learns (`target`), and how the names of what this town keeps in the browser begin (`store`)
  const TYPES = { webp: "image/webp", png: "image/png", mp3: "audio/mpeg", bin: "application/octet-stream", glb: "model/gltf-binary" };
  const here = new URL("./", document.baseURI).href, phone = matchMedia("(pointer: coarse)").matches; // (the game tells phones apart the same way)
  const packOf = new Map(), files = new Map(), pictures = new Map(), opening = new Map(), used = new Map(), held = new Set();
  for (const [pack, folders] of Object.entries(PACKS)) for (const [folder, names] of Object.entries(folders)) for (const n of names.split(" ")) packOf.set(folder + n, pack);

  /** The game's own path of an address if that file is in a pack, else null. */
  function packed(address) {
    if (typeof address !== "string" || /^(blob|data):/.test(address)) return null;
    let u; try { u = new URL(address, document.baseURI).href; } catch { return null; }
    if (!u.startsWith(here)) return null;
    const p = decodeURI(u.slice(here.length).split(/[?#]/)[0]);
    return packOf.has(p) ? p : null;
  }

  const ours = (address, folder = "") => { try { return new URL(address, document.baseURI).href.startsWith(here + folder); } catch { return false; } };

  // ---- patience: a file that doesn't come because the line is gone for a moment (or its host busy) is asked for again, more and more seldom, for as long as the game itself
  // waits for one (a minute: STARTUP_IO_TIMEOUT in src/game/startupTask.ts). There is no shorter limit in here. A file that isn't there (404) isn't asked for again.
  const PATIENCE = 60e3, gone = (e) => /\b4(?!08|29)\d\d /.test(String(e?.message ?? e));
  const moment = (ms) => new Promise((ok) => { const done = () => { clearTimeout(t); removeEventListener("online", done); ok(); }, t = setTimeout(done, ms); addEventListener("online", done); }); // (or as soon as the line is back)
  async function again(ask, stop) {
    const from = Date.now();
    for (let pause = 400; ; pause = Math.min(pause * 2, 10e3)) {
      try { return await ask(); } catch (e) { if (stop?.aborted || gone(e) || Date.now() - from + pause > PATIENCE) throw e; }
      await moment(pause); if (stop?.aborted) throw stop.reason;
    }
  }

  // ---- opening a pack: once, in a worker, so that the picture doesn't stop meanwhile
  // (the game gives up on what comes to a standstill, src/game/real/line.ts, and counts bytes for that; it can't see those of a pack, so it is told of them: `heard`, once a second at most)
  const unpack = async (url, TYPES, heard, names) => {
    const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`);
    const from = r.body.getReader(), read = new TextDecoder(), parts = []; let text = "", last = 0;
    for (;;) { const { done, value } = await from.read(); if (done) break; if (names) parts.push(value); else text += read.decode(value, { stream: true }); if (Date.now() - last > 1000) { last = Date.now(); heard(); } }
    if (names) { // (a strip: each of its frames is one picture's file without the first twelve bytes)
      const all = await new Blob(parts).arrayBuffer(), v = new DataView(all), got = [];
      for (let at = 12, n = 0; at + 8 <= all.byteLength; at += 8 + n + (n & 1)) {
        n = v.getUint32(at + 4, true); if (v.getUint32(at) !== 0x414e4d46 /* ANMF */) continue;
        const head = new DataView(new ArrayBuffer(12)); head.setUint32(0, 0x52494646); head.setUint32(4, n - 12, true); head.setUint32(8, 0x57454250); got.push([names[got.length], new Blob([head, new Uint8Array(all, at + 24, n - 16)], { type: TYPES.webp })]);
      }
      if (got.length !== names.length) throw new Error(`${got.length} of ${names.length} pictures in ${url}`); return got;
    }
    const bytes = (t) => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t); const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a; };
    return Object.entries(JSON.parse(text)).map(([name, text]) => [name, new Blob([bytes(text)], { type: TYPES[name.split(".").pop()] })]);
  };
  const heard = () => window.__arrived?.(); // (page.config.mjs puts it there)
  const asked = new Map(), Plain = window.Worker, code = Plain && URL.createObjectURL(new Blob([`const unpack = ${unpack}; onmessage = ({ data: [id, url, types, names] }) => unpack(url, types, () => postMessage([id]), names).then((files) => postMessage([id, files]), (e) => postMessage([id, null, String(e)]));`], { type: "text/javascript" })); let worker = null, able = !!Plain, count = 0, rest = 0;
  function start() {
    try { worker = new Plain(code); } catch { able = false; return; }
    worker.onmessage = ({ data: [id, got, why] }) => { if (got === undefined) return heard(); const q = asked.get(id); asked.delete(id); if (got) q.ok(got); else q.no(new TypeError(why)); clearTimeout(rest); if (!asked.size) rest = setTimeout(() => { if (!asked.size) { worker?.terminate(); worker = null; } }, 15e3); }; // (what it has read and taken apart goes with it)
    worker.onerror = () => { able = false; worker = null; for (const q of asked.values()) unpack(q.url, TYPES, heard, q.names).then(q.ok, q.no); asked.clear(); };
  }
  const inWorker = (url, names) => new Promise((ok, no) => { if (!worker && able) start(); if (!worker) return void unpack(url, TYPES, heard, names).then(ok, no); const id = ++count; asked.set(id, { ok, no, url, names }); worker.postMessage([id, url, TYPES, names]); });
  const list = (pack) => Object.entries(PACKS[pack]).flatMap(([folder, names]) => names.split(" ").map((f) => folder + f));
  function open(pack) {
    let p = opening.get(pack);
    if (!p) {
      p = again(() => (pack.endsWith(".webp") ? inWorker(`${here}x/${pack}`, list(pack)) : inWorker(`${here}x/${pack}.json`))).then((got) => { let size = 0; for (const [name, blob] of got) { files.set(name, blob); size += blob.size; } used.set(pack, { size, at: Date.now(), wanted: false }); tidy(pack); });
      p.catch(() => opening.delete(pack)); opening.set(pack, p); // (one that didn't come is asked for again the next time)
    }
    return p;
  }
  /** What is open stays at hand while the game is at it: half a minute after the last time it goes (its file is in the browser's store and comes again at once); what was
   *  opened ahead waits for the start. And never more than so many bytes: the one unused the longest goes first. */
  function shut(pack) { used.delete(pack); opening.delete(pack); for (const [folder, names] of Object.entries(PACKS[pack])) for (const f of names.split(" ")) { files.delete(folder + f); const u = pictures.get(folder + f); if (u) { URL.revokeObjectURL(u); pictures.delete(folder + f); } } }
  function tidy(keep) {
    let all = 0; for (const u of used.values()) all += u.size; const now = Date.now();
    for (const [pack, u] of [...used].sort((a, b) => a[1].at - b[1].at)) if (pack !== keep && !held.has(pack) && (all > (phone ? 40e6 : 120e6) || now - u.at > (u.wanted ? 30e3 : 300e3))) { all -= u.size; shut(pack); }
  }
  setInterval(tidy, 10e3);
  async function file(path) {
    const pack = packOf.get(path); await open(pack); const u = used.get(pack); if (u) { u.at = Date.now(); u.wanted = true; }
    const blob = files.get(path); if (!blob) throw new TypeError(`${path} is not in ${pack}`); return blob;
  }
  async function address(path) { const blob = await file(path); let u = pictures.get(path); if (!u) pictures.set(path, (u = URL.createObjectURL(blob))); return u; }

  // ---- songs, books and their pictures, which the game asks its course's own site for (`course`: where): a page can't reach that, so the answer comes at once, from
  // here, without asking anybody. Whoever opens the shelf (it asks for the list of stories) or switches the radio on (the list of songs, asked for again: the first time the
  // game does so by itself) hears why nothing comes.
  const course = (address) => { try { const u = new URL(address, document.baseURI); return !u.href.startsWith(here) && (SAY.course ?? []).some((c) => (c[0] === "/" ? u.origin === location.origin && u.pathname.startsWith(c) : u.href.startsWith(c))); } catch { return false; } };
  const nothing = SAY.course && URL.createObjectURL(new Blob([], { type: "image/webp" })); let lists = 0;
  function absent(url) {
    if (/\/stories\/index/.test(url) || (/\/songs\/index/.test(url) && ++lists > 1)) tell(SAY.shelf, 8000);
    return new Response("", { status: 404, statusText: "not part of this page" });
  }

  // ---- films (only where pack_game.mjs was given their list: the talks as film, the first flight): they lie in the store the host keeps for a page's films, each under an address of its own. The game asks for them by their usual ones.
  const FILMS = /*FILMS*/{}, film = (address) => { if (!/\.(mp4|webm)\b/.test(address ?? "")) return null; const u = new URL(address, document.baseURI).href; return u.startsWith(here) ? FILMS[u.slice(here.length).split(/[?#]/)[0]] : null; };

  // ---- the recorded voices (only where pack_game.mjs was given them, page-voices.mjs): they lie in the same store, in a few zip files, in the order of the game's own list of them and as they are. Each clip is asked for by its place in there.
  const VOICES = /*VOICES*/null; let clips = null; // { of: "audio-es", at: [[address, number of the first clip in it], …] }
  const voices = () => (clips ??= Promise.all([again(() => realFetch(`${here}${VOICES.of}/manifest.json`).then((r) => { if (!r.ok) throw new TypeError(`${r.status} the list of voices`); return r.json(); })), file(`${VOICES.of}/sizes.bin`).then((b) => b.arrayBuffer())]).then(([list, sizes]) => {
    const b = new Uint8Array(sizes), where = new Map(); let n = -1, at = 0; Object.keys(list).forEach((k, i) => { if (VOICES.at[n + 1]?.[1] === i) { n++; at = 0; } const size = b[3 * i] | (b[3 * i + 1] << 8) | (b[3 * i + 2] << 16); at += 34 + k.length /* (its line in the zip file: 30 bytes and its name) */; where.set(k, [n, at, size]); at += size; }); return where;
  }).catch((e) => { clips = null; throw e; }));
  const clip = async (name, stop) => {
    const w = (await voices()).get(name); if (!w) return new Response("", { status: 404, statusText: "no such recording" });
    const b = await again(() => realFetch(VOICES.at[w[0]][0], { headers: { range: `bytes=${w[1]}-${w[1] + w[2] - 1}` }, signal: stop }).then((r) => { if (r.status !== 206) throw new TypeError(`${r.status} ${name}`); return r.arrayBuffer(); }), stop);
    return new Response(b, { headers: { "content-type": "audio/mpeg", "content-length": String(b.byteLength) } });
  };

  // ---- fetch
  const realFetch = window.fetch.bind(window);
  window.fetch = (what, how) => {
    const url = typeof what === "string" ? what : what instanceof URL ? what.href : what?.url, path = packed(url), stop = how?.signal ?? what?.signal;
    if (path) return Promise.race([file(path).then((b) => new Response(b, { headers: { "content-type": b.type, "content-length": String(b.size) } })), ...(stop ? [new Promise((_, no) => { if (stop.aborted) no(stop.reason); else stop.addEventListener("abort", () => no(stop.reason), { once: true }); })] : [])]);
    if (VOICES && /^data:[\w/.+-]+;base64,/.test(url ?? "")) return new Promise((ok) => { const [type, text] = url.slice(5).split(";base64,"), c = atob(text), b = new Uint8Array(c.length); for (let i = 0; i < b.length; i++) b[i] = c.charCodeAt(i); ok(new Response(b, { headers: { "content-type": type, "content-length": String(b.length) } })); }); // (a clip the game has at hand as text: the host lets nobody fetch such an address)
    const said = /(?:^|\/)audio(?:-\w+)?\/(?!bundled\/)([^/?#]+)\.mp3/.exec(url ?? ""); if (said) return VOICES ? clip(said[1], stop) : Promise.resolve(new Response("", { status: 404, statusText: "not part of this page" })); // (without them the recorded voices live elsewhere: said at once, without asking)
    if (course(url)) return Promise.resolve(absent(url));
    if (film(url)) return again(() => realFetch(film(url), { signal: stop }).then((r) => { if (!r.ok) throw new TypeError(`${r.status} ${url}`); return r; }), stop);
    if (!ours(url) || !/^get$/i.test(how?.method ?? what?.method ?? "get")) return realFetch(what, how);
    return again(() => realFetch(what, how).then((r) => { if (r.status >= 500) throw new TypeError(`${r.status} ${url}`); return r; }), stop);
  };

  // ---- pictures: `src`, set either way. Until its pack is open a picture counts as still loading.
  const P = HTMLImageElement.prototype, src = Object.getOwnPropertyDescriptor(P, "src"), complete = Object.getOwnPropertyDescriptor(P, "complete"), decode = P.decode, attr = Element.prototype.setAttribute, waits = new WeakMap();
  /** The look's own pictures that the host serves by itself (light, sky, faces): who waits for one hears of a failure only when it is final. */
  const asking = new WeakMap();
  function insist(img, url, put) {
    const from = Date.now(); let pause = 400; img.removeEventListener("error", asking.get(img), true);
    const fail = (e) => {
      if (asking.get(img) !== fail || Date.now() - from + pause > PATIENCE) return; e.stopImmediatePropagation();
      const w = {}; w.done = moment(pause).then(() => { if (waits.get(img) === w) { waits.delete(img); put(url); } }); waits.set(img, w); pause = Math.min(pause * 2, 10e3); // (it counts as still loading meanwhile)
    };
    asking.set(img, fail); img.addEventListener("error", fail, true); put(url);
  }
  function show(img, url, put) {
    waits.delete(img); const path = packed(String(url)); asking.delete(img); if (!path) return ours(String(url), "real/") ? insist(img, url, put) : put(course(String(url)) ? nothing : url); const at = pictures.get(path); if (at) return put(at);
    const w = {}; w.done = address(path).catch(() => url).then((u) => { if (waits.get(img) === w) { waits.delete(img); put(u); } }); waits.set(img, w);
  }
  Object.defineProperty(P, "src", { ...src, set(v) { show(this, v, (u) => src.set.call(this, u)); } });
  Object.defineProperty(P, "complete", { ...complete, get() { return !waits.has(this) && complete.get.call(this); } });
  P.setAttribute = function (name, v) { if (/^src$/i.test(name)) show(this, v, (u) => attr.call(this, "src", u)); else attr.call(this, name, v); };
  P.removeAttribute = function (name) { if (/^src$/i.test(name)) waits.delete(this); Element.prototype.removeAttribute.call(this, name); };
  P.decode = function () { const w = waits.get(this); return w ? w.done.then(() => decode.call(this)) : decode.call(this); };

  // ---- pictures inside a style sheet the game writes (<style>): left out until their pack is open, then put in; that pack stays for good
  const text = Object.getOwnPropertyDescriptor(Node.prototype, "textContent"), URLS = /url\((["']?)([^"')]+)\1\)/g;
  Object.defineProperty(HTMLStyleElement.prototype, "textContent", { ...text, set(v) {
    const css = String(v), found = new Set([...css.matchAll(URLS)].map((m) => m[2]).filter(packed)); if (!found.size) return text.set.call(this, css);
    const first = css.replace(URLS, (all, q, u) => (found.has(u) ? "none" : all)); text.set.call(this, first);
    Promise.all([...found].map(async (u) => { const path = packed(u); held.add(packOf.get(path)); return [u, await address(path)]; })).then((list) => { if (text.get.call(this) !== first) return; const at = new Map(list); text.set.call(this, css.replace(URLS, (all, q, u) => (at.has(u) ? `url("${at.get(u)}")` : all))); }, () => 0);
  } });

  // ---- workers have a fetch of their own: each of the game's gets a few lines before its own code that ask this page for a packed file
  if (window.Worker && window.BroadcastChannel) {
    const line = `packs ${Math.random()}`, page = new BroadcastChannel(line), Real = window.Worker;
    page.onmessage = ({ data: { ask, url } }) => { if (!ask) return; const path = packed(url), say = (blob) => page.postMessage({ got: ask, blob }); if (path) file(path).then(say, () => say(null)); else say(null); };
    const first = (line, here) => {
      const page = new BroadcastChannel(line), waits = new Map(), real = self.fetch.bind(self), me = Math.random(); let n = 0;
      page.onmessage = ({ data: { got, blob } }) => { waits.get(got)?.(blob); waits.delete(got); };
      self.fetch = async (what, how) => {
        const url = new URL(typeof what === "string" ? what : what.href ?? what.url, here).href, blob = url.startsWith(here) && await new Promise((ok) => { const ask = `${me} ${++n}`; waits.set(ask, ok); page.postMessage({ ask, url }); });
        if (how?.signal?.aborted) throw how.signal.reason; return blob ? new Response(blob, { headers: { "content-type": blob.type, "content-length": String(blob.size) } }) : real(url, how);
      };
    };
    const script = (text) => URL.createObjectURL(new Blob([text], { type: "text/javascript" })), before = script(`(${first})(${JSON.stringify(line)}, ${JSON.stringify(here)});`);
    window.Worker = class extends Real { constructor(url, how) { const u = new URL(url, document.baseURI).href, ours = u.startsWith(here) && how?.type === "module"; super(ours ? script(`import ${JSON.stringify(before)}; import ${JSON.stringify(u)};`) : url, how); } };
  }

  // ---- voices. The recorded ones aren't on this page, so the device's own voice reads the lines (the game does that by itself). The natural
  // voices come first in its list, and a line the device keeps silent about ends after the time it takes to read it: a talk always goes on.
  let voice = ""; // (the one that spoke last)
  if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
    const S = Object.getPrototypeOf(speechSynthesis), list = S.getVoices, speak = S.speak, odd = (v) => /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/.test(v.name);
    S.getVoices = function () { const all = [...list.call(this)]; return [...all.filter((v) => !odd(v)), ...all.filter(odd)]; };
    S.speak = function (u) {
      const long = u.text.length / (u.rate || 1), failed = u.onerror, last = performance.now() + 1350 + u.text.length * 118 /* (a little before the game itself would stop and ask for a tap: 1.5 s and 120 ms a letter) */; let on = false, over = false, timer = 0;
      const end = () => { if (!over) { over = true; u.dispatchEvent(new Event("end")); } }, within = (ms) => { clearTimeout(timer); timer = setTimeout(end, ms); }, silent = () => within(Math.min(2200 + long * 62, last - performance.now()));
      u.addEventListener("start", () => { on = true; within(Math.max(600, last - performance.now())); /* (some voices never say that they are done) */ }); u.addEventListener("end", () => { over = true; clearTimeout(timer); });
      if (failed) u.onerror = (e) => { if (!on && !/canceled|interrupted/.test(e.error)) silent(); else failed.call(u, e); };
      silent(); if (u.voice) voice = u.voice.name; speak.call(this, u);
    };
    // (phones let a page speak only after it has spoken once from a tap)
    addEventListener("pointerup", () => { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speak.call(speechSynthesis, u); } catch { /* (then it stays silent) */ } }, { once: true, capture: true });
  }

  // ---- the microphone. A page like this one may listen only where its host hands that on (the `speech` capability: in a browser, not inside the Claude
  // apps). Where it may not, the game is told so and offers to type; the first tap then lets the host ask. Whoever says yes gets the page anew, with the microphone.
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Speech) navigator.permissions?.query({ name: "microphone" }).then((p) => {
    const tell = () => { Speech.off = p.state === "denied" && SAY.mic; }; tell(); p.onchange = tell;
    if (Speech.off && location.hash !== "#check") addEventListener("pointerup", () => { try { const r = new Speech(); r.onstart = () => r.abort(); r.onerror = () => 0; r.start(); } catch { /* (typing works everywhere) */ } }, { once: true, capture: true });
  }).catch(() => 0);

  // ---- a line on the page, where a window or another site would come up in the course
  function tell(text, ms) {
    document.getElementById("told")?.remove(); const e = document.createElement("div"); e.id = "told"; e.setAttribute("role", "alert"); e.textContent = text;
    e.style.cssText = "position:fixed;z-index:2147483647;left:50%;top:calc(24px + env(safe-area-inset-top));transform:translateX(-50%);pointer-events:none;width:max-content;max-width:min(560px,88vw);padding:14px 20px;border-radius:14px;background:#10272b;color:#fff;font:600 17px/1.35 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)";
    document.body.append(e); setTimeout(() => e.remove(), ms); return e;
  }
  // a page may not open a question window ("Delete my progress?"): the line asks, and a second tap within 6 seconds means yes
  let question = "", since = 0;
  window.confirm = (text) => {
    if (question === text && Date.now() - since < 6000) { question = ""; return true; }
    question = text; since = Date.now(); tell(`${text} ${SAY.again}`, 6000); return false;
  };
  // a browser can have its 3D graphics switched off (Chrome does that by itself after a few crashes, until it is started anew). The game only says that it could not load then; this says what helps
  let notice = null, said = null;
  setInterval(() => {
    const box = document.querySelector(".startup-error"); if (box === notice) return; notice = box; said?.remove(); said = null; if (!box) return;
    const g = document.createElement("canvas").getContext("webgl2"); if (g) return void g.getExtension("WEBGL_lose_context")?.loseContext();
    said = tell(SAY.off3d, 60e3);
  }, 600);
  // the game's links into the course (its songs, books, guide) lead nowhere from here
  addEventListener("click", (e) => { const a = e.target.closest?.("a[href]"); if (a && a.origin === location.origin && !a.href.startsWith(here)) { e.preventDefault(); tell(SAY.link, 4000); } }, true);

  // ---- while one fills in the title page, what comes next is already on its way: what the flight waits for, and when that is here, what the airport needs. (Not for whoever saves data: then it all comes when it is needed.)
  const fetchAhead = (path) => {
    if (packOf.has(path)) return open(packOf.get(path));
    if (path.endsWith(".js") && !path.includes("worker")) return new Promise((ok) => { const l = document.createElement("link"); l.rel = "modulepreload"; l.href = here + path; l.onload = l.onerror = ok; document.head.append(l); });
    return again(() => realFetch(here + path, { priority: "low" }).then((r) => { if (r.status >= 500) throw new TypeError(`${r.status} ${path}`); return r.body.pipeTo(new WritableStream({ write: () => heard() })); })); // (read to its end, not kept: it lies in the browser's store then; a worker's code, too, which this page itself never runs. As patient as the rest: for a font the browser asks only once)
  };
  addEventListener("load", () => setTimeout(async () => {
    if (navigator.connection?.saveData) return;
    // (their own figure as soon as it is known which: kept from the last time, or chosen in the form; the other one isn't needed)
    const figure = () => { const P = [...document.querySelectorAll('[aria-labelledby="ts-gender"] [role="radio"]')]; if (P.length) return ["m", "f"][P.findIndex((b) => b.getAttribute("aria-checked") === "true")]; try { for (const k of Object.keys(localStorage)) { if (!k.startsWith(SAY.store)) continue; const g = /"gender":"([mf])"/.exec(localStorage.getItem(k)); if (g) return g[1]; } } catch { /* (then the game asks for it) */ } };
    const meet = () => { const g = figure(); if (!g) return; removeEventListener("click", soon, true); for (const path of START.who?.[g] ?? []) fetchAhead(path).catch(() => 0); }, soon = () => setTimeout(meet, 60); addEventListener("click", soon, true); meet();
    for (const part of [START, START.then]) await Promise.all([...(part?.both ?? []), ...(part?.[phone ? "phone" : "pc"] ?? [])].map((path) => fetchAhead(path).catch(() => 0)));
  }, 400));
  window.__packs = { packOf, files, used }; // (to look inside)

  // ---- with #check at the end of the page's address a box in the corner says how far the start is, how smooth it runs and what goes wrong (for testing, and for
  // a phone one can't look into); the small "i" at the left edge hides it. The microphone isn't asked for then.
  if (location.hash === "#check") {
    const box = document.createElement("pre"), lines = []; let head = "", n = 0, long = 0, last = 0, was = "";
    const draw = () => { box.textContent = [head, ...lines.slice(-16)].join("\n"); }, say = (t) => { lines.push(`${(performance.now() / 1000).toFixed(1)} ${t}`); draw(); };
    box.style.cssText = "position:fixed;z-index:2147483647;left:6px;bottom:6px;max-width:min(640px,92vw);max-height:44vh;overflow:hidden;margin:0;padding:8px 10px;border-radius:8px;background:rgba(0,0,0,.74);color:#dfe;font:12px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none";
    const dot = document.createElement("button"); dot.textContent = "i"; dot.style.cssText = "position:fixed;z-index:2147483647;left:2px;top:46%;width:26px;height:26px;border:0;border-radius:13px;background:rgba(0,0,0,.6);color:#dfe;font:700 14px/26px ui-monospace,Menlo,monospace;padding:0"; dot.onclick = () => { box.hidden = !box.hidden; box.style.display = box.hidden ? "none" : ""; };
    addEventListener("error", (e) => say(e.message ? `error ${e.message} ${(e.filename || "").split("/").pop()}:${e.lineno}` : `not loaded ${e.target?.src || e.target?.href}`), true);
    addEventListener("unhandledrejection", (e) => say(`refused ${e.reason?.message ?? e.reason}`)); document.addEventListener("securitypolicyviolation", (e) => say(`policy ${e.violatedDirective} ${e.blockedURI}`));
    for (const k of ["error", "warn"]) { const old = console[k]; console[k] = (...a) => { say(`${k} ${a.map(String).join(" ").slice(0, 260)}`); old.apply(console, a); }; }
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.responseStatus >= 400) say(`${e.responseStatus} ${e.name.slice(here.length)}`); }).observe({ type: "resource", buffered: true });
    const frame = (t) => { n++; if (last) long = Math.max(long, t - last); last = t; requestAnimationFrame(frame); }; requestAnimationFrame(frame);
    setInterval(() => { head = `${phone ? "phone" : "computer"} ${innerWidth}x${innerHeight}@${devicePixelRatio.toFixed(2)}, ${n / 2} pictures a second, longest ${Math.round(long)} ms${performance.memory ? `, ${Math.round(performance.memory.usedJSHeapSize / 1e6)} MB` : ""}, ${used.size} packs open, microphone ${!Speech ? "none" : Speech.off ? "off" : "on"}, sound ${window.__ew?.audio?.ctx?.state ?? "not yet"}, voice ${voice || (window.speechSynthesis?.getVoices().some((v) => v.lang.toLowerCase().startsWith(SAY.target)) ? "ready" : `none for ${SAY.target}`)}`; n = 0; long = 0; draw(); }, 2000);
    setInterval(() => { const q = (s) => document.querySelector(s), now = q("button.ts-go") ? "title page" : q(".real-veil:not(.gone)") ? "pictures of the town" : q(".flight") ? "flight" : q(".ew-loading") ? "logo" : "in the game"; if (now !== was) say(`== ${(was = now)}`); }, 60);
    addEventListener("DOMContentLoaded", () => document.body.append(box, dot)); addEventListener("click", (e) => { if (e.target.closest?.("button.ts-go")) say("== Start pressed"); }, true);
  }
})();

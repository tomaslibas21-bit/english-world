// Puerto Colibrí as one page. A page may only have so many files, so most of the game's small ones travel together in packs
// (x/*.json: name -> the file as base64 text). This script comes before the game and answers for them: whatever the game asks for by its
// usual address (fetch, pictures) comes out of its pack, and the game needn't know. tools/real/pack_game.mjs writes the packs
// and puts this file, with the two lists below, into index.html.
(() => {
  const PACKS = /*PACKS*/{};  // pack -> { folder: "file file file" }
  const START = /*START*/{};  // what the game needs right after the title page: { both: [...], pc: [...], phone: [...] }
  const TYPES = { webp: "image/webp", png: "image/png", mp3: "audio/mpeg", bin: "application/octet-stream", glb: "model/gltf-binary" };
  const here = new URL("./", document.baseURI).href, phone = matchMedia("(pointer: coarse)").matches; // (the game tells phones apart the same way)
  const packOf = new Map(), files = new Map(), pictures = new Map(), opening = new Map(), used = new Map();
  for (const [pack, folders] of Object.entries(PACKS)) for (const [folder, names] of Object.entries(folders)) for (const n of names.split(" ")) packOf.set(folder + n, pack);

  /** The game's own path of an address if that file is in a pack, else null. */
  function packed(address) {
    if (typeof address !== "string" || /^(blob|data):/.test(address)) return null;
    let u; try { u = new URL(address, document.baseURI).href; } catch { return null; }
    if (!u.startsWith(here)) return null;
    const p = decodeURI(u.slice(here.length).split(/[?#]/)[0]);
    return packOf.has(p) ? p : null;
  }

  // ---- opening a pack: once, in a worker, so that the picture doesn't stop meanwhile
  const unpack = async (url, TYPES) => {
    const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`);
    const bytes = (t) => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t); const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a; };
    return Object.entries(await r.json()).map(([name, text]) => [name, new Blob([bytes(text)], { type: TYPES[name.split(".").pop()] })]);
  };
  const asked = new Map(); let worker = null, count = 0;
  try {
    worker = new Worker(URL.createObjectURL(new Blob([`const unpack = ${unpack}; onmessage = ({ data: [id, url, types] }) => unpack(url, types).then((files) => postMessage([id, files]), (e) => postMessage([id, null, String(e)]));`], { type: "text/javascript" })));
    worker.onmessage = ({ data: [id, got, why] }) => { const q = asked.get(id); asked.delete(id); if (got) q.ok(got); else q.no(new TypeError(why)); };
    worker.onerror = () => { worker = null; for (const q of asked.values()) unpack(q.url, TYPES).then(q.ok, q.no); asked.clear(); };
  } catch { worker = null; }
  const inWorker = (url) => new Promise((ok, no) => { if (!worker) return void unpack(url, TYPES).then(ok, no); const id = ++count; asked.set(id, { ok, no, url }); worker.postMessage([id, url, TYPES]); });
  function open(pack) {
    let p = opening.get(pack);
    if (!p) {
      p = inWorker(`${here}x/${pack}.json`).then((got) => { let size = 0; for (const [name, blob] of got) { files.set(name, blob); size += blob.size; } used.set(pack, size); tidy(pack); });
      p.catch(() => opening.delete(pack)); opening.set(pack, p); // (one that didn't come is asked for again the next time)
    }
    return p;
  }
  /** What is open stays at hand, up to so many bytes; the pack unused the longest goes first (it comes again if it is needed). */
  function tidy(keep) {
    let all = 0; for (const n of used.values()) all += n;
    for (const [pack, n] of used) { if (all < (phone ? 40e6 : 120e6)) return; if (pack === keep) continue; all -= n; used.delete(pack); opening.delete(pack); for (const [folder, names] of Object.entries(PACKS[pack])) for (const f of names.split(" ")) { files.delete(folder + f); const u = pictures.get(folder + f); if (u) { URL.revokeObjectURL(u); pictures.delete(folder + f); } } }
  }
  async function file(path) {
    const pack = packOf.get(path); await open(pack); const n = used.get(pack); if (n !== undefined) { used.delete(pack); used.set(pack, n); } // (now the last one used)
    const blob = files.get(path); if (!blob) throw new TypeError(`${path} is not in ${pack}`); return blob;
  }
  async function address(path) { const blob = await file(path); let u = pictures.get(path); if (!u) pictures.set(path, (u = URL.createObjectURL(blob))); return u; }

  // ---- fetch
  const realFetch = window.fetch.bind(window);
  window.fetch = (what, how) => {
    const url = typeof what === "string" ? what : what instanceof URL ? what.href : what?.url, path = packed(url), stop = how?.signal ?? what?.signal;
    if (path) return Promise.race([file(path).then((b) => new Response(b, { headers: { "content-type": b.type, "content-length": String(b.size) } })), ...(stop ? [new Promise((_, no) => { if (stop.aborted) no(stop.reason); else stop.addEventListener("abort", () => no(stop.reason), { once: true }); })] : [])]);
    if (/(^|\/)audio-es\/(?!bundled\/)[^/]+\.mp3/.test(url ?? "")) return Promise.resolve(new Response("", { status: 404, statusText: "not part of this page" })); // (the recorded voices live elsewhere: said at once, without asking)
    return realFetch(what, how);
  };

  // ---- pictures: `src`, set either way. Until its pack is open a picture counts as still loading.
  const P = HTMLImageElement.prototype, src = Object.getOwnPropertyDescriptor(P, "src"), complete = Object.getOwnPropertyDescriptor(P, "complete"), decode = P.decode, attr = Element.prototype.setAttribute, waits = new WeakMap();
  function show(img, url, put) {
    waits.delete(img); const path = packed(String(url)); if (!path) return put(url); const at = pictures.get(path); if (at) return put(at);
    const w = {}; w.done = address(path).catch(() => url).then((u) => { if (waits.get(img) === w) { waits.delete(img); put(u); } }); waits.set(img, w);
  }
  Object.defineProperty(P, "src", { ...src, set(v) { show(this, v, (u) => src.set.call(this, u)); } });
  Object.defineProperty(P, "complete", { ...complete, get() { return !waits.has(this) && complete.get.call(this); } });
  P.setAttribute = function (name, v) { if (/^src$/i.test(name)) show(this, v, (u) => attr.call(this, "src", u)); else attr.call(this, name, v); };
  P.removeAttribute = function (name) { if (/^src$/i.test(name)) waits.delete(this); Element.prototype.removeAttribute.call(this, name); };
  P.decode = function () { const w = waits.get(this); return w ? w.done.then(() => decode.call(this)) : decode.call(this); };

  // ---- a worker can't come through here: the address of a packed file in a message to it becomes one it can read
  const post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function (m, ...rest) { const path = m && typeof m === "object" && typeof m.url === "string" ? packed(m.url) : null; if (!path) return post.call(this, m, ...rest); address(path).then((url) => post.call(this, { ...m, url }, ...rest), () => post.call(this, m, ...rest)); };

  // ---- voices. The recorded ones aren't on this page, so the device's own voice reads the lines (the game does that by itself). The natural
  // voices come first in its list, and a line the device keeps silent about ends after the time it takes to read it: a talk always goes on.
  if (window.speechSynthesis && window.SpeechSynthesis) {
    const S = SpeechSynthesis.prototype, list = S.getVoices, speak = S.speak, odd = (v) => /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/.test(v.name);
    S.getVoices = function () { const all = [...list.call(this)]; return [...all.filter((v) => !odd(v)), ...all.filter(odd)]; };
    S.speak = function (u) {
      let on = false, timer = 0; const end = () => { if (!on) u.dispatchEvent(new Event("end")); }, wait = () => { clearTimeout(timer); timer = setTimeout(end, 1300 + u.text.length * 62 / (u.rate || 1)); }, failed = u.onerror;
      u.addEventListener("start", () => { on = true; clearTimeout(timer); }); u.addEventListener("end", () => clearTimeout(timer));
      if (failed) u.onerror = (e) => { if (!on && !/canceled|interrupted/.test(e.error)) wait(); else failed.call(u, e); };
      wait(); speak.call(this, u);
    };
    // (phones let a page speak only after it has spoken once from a tap)
    addEventListener("pointerup", () => { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speak.call(speechSynthesis, u); } catch { /* (then it stays silent) */ } }, { once: true, capture: true });
  }

  // ---- a page may not open a question window ("Delete my progress?"): a line on the page asks, and a second tap within 6 seconds means yes
  let question = "", since = 0;
  window.confirm = (text) => {
    if (question === text && Date.now() - since < 6000) { question = ""; return true; }
    question = text; since = Date.now(); const e = document.createElement("div"); e.setAttribute("role", "alert"); e.textContent = `${text} Tap once more to confirm.`;
    e.style.cssText = "position:fixed;z-index:2147483647;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(560px,88vw);padding:14px 20px;border-radius:14px;background:#10272b;color:#fff;font:600 17px/1.35 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)";
    document.body.append(e); setTimeout(() => e.remove(), 6000); return false;
  };

  // ---- while one fills in the title page, what comes next is already on its way
  addEventListener("load", () => setTimeout(() => {
    for (const path of [...(START.both ?? []), ...(START[phone ? "phone" : "pc"] ?? [])]) {
      if (packOf.has(path)) void open(packOf.get(path)).catch(() => 0);
      else if (path.endsWith(".js")) { const l = document.createElement("link"); l.rel = "modulepreload"; l.href = here + path; document.head.append(l); }
      else void realFetch(here + path, { priority: "low" }).then((r) => r.arrayBuffer()).catch(() => 0);
    }
  }, 400));
  window.__packs = { packOf, files, used }; // (to look inside)
})();

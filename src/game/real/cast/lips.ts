// What lips do with the words of a line. Its letters become sounds; the sounds are laid along the voice (how loud it is and how dark it sounds, which the
// game works out for every clip, audio.ts); each sound has a shape of its own: jaw, spread, round, teeth, closed, one apart from the other. A shape begins
// before its sound and hangs on a little after it, the strong ones more than the weak ones: m, b and p always close the lips, a t lets the vowels beside it pass.
import type { Speech } from "../person";

export const RATE = 60;
/** The game's own curves are worked out this many times a second (audio.ts). */
const VOICE = 30;
/** One sound: how long it is by nature (s), how loud (0 to 1), how dark (0 as an "ee", 1 as an "oo"); jaw, spread, round, teeth, closed (weights of the face's shapes, cast_moods.py); how much it insists on each of them. */
type Shape = [number, number, number, number, number, number, number, number, number, number, number, number, number];
const S: Record<string, Shape> = {
  a: [0.095, 0.95, 0.50, 0.255, 0.18, 0, 0, 0, 1, 0.5, 0.5, 0.5, 1.8], e: [0.085, 0.85, 0.30, 0.150, 0.55, 0, 0.08, 0, 1, 0.8, 0.9, 0.5, 1.8], i: [0.070, 0.65, 0.12, 0.070, 0.80, 0, 0.22, 0, 1, 1, 1, 0.6, 1.8], o: [0.090, 0.90, 0.72, 0.155, 0, 0.66, 0, 0, 1, 1, 1, 0.6, 1.8], u: [0.070, 0.65, 0.90, 0.055, 0, 0.95, 0, 0, 1, 1, 1.2, 0.6, 1.8],
  // (the short halves of "ie", "ua")
  j: [0.045, 0.60, 0.15, 0.080, 0.60, 0, 0.15, 0, 0.6, 0.7, 0.6, 0.4, 1], w: [0.045, 0.60, 0.85, 0.060, 0, 0.88, 0, 0, 0.6, 0.7, 1, 0.4, 1],
  p: [0.080, 0.04, 0.50, 0, 0, 0, 0, 1, 2.5, 0.2, 0.25, 3, 7], b: [0.058, 0.42, 0.75, 0.010, 0, 0, 0, 0.82, 2.2, 0.2, 0.25, 3, 6], m: [0.072, 0.50, 0.80, 0, 0, 0, 0, 1, 2.5, 0.2, 0.25, 3, 7], f: [0.080, 0.12, 0.15, 0.030, 0.15, 0, 0.46, 0.10, 1.6, 0.4, 0.3, 1.6, 2.4],
  s: [0.090, 0.25, 0, 0.035, 0.35, 0, 0.66, 0, 1.2, 0.5, 0.25, 1.6, 2], c: [0.095, 0.18, 0.02, 0.050, 0, 0.40, 0.52, 0, 1.2, 0.3, 0.7, 1.4, 2], t: [0.075, 0.06, 0.30, 0.055, 0.15, 0, 0.26, 0, 0.8, 0.2, 0.15, 0.6, 2], d: [0.050, 0.42, 0.60, 0.070, 0.10, 0, 0.14, 0, 0.6, 0.2, 0.15, 0.5, 1.5],
  k: [0.075, 0.06, 0.40, 0.100, 0, 0, 0.04, 0, 0.4, 0.1, 0.1, 0.2, 1.5], g: [0.050, 0.42, 0.70, 0.100, 0, 0, 0.04, 0, 0.4, 0.1, 0.1, 0.2, 1.5], x: [0.080, 0.16, 0.30, 0.125, 0, 0, 0.08, 0, 0.5, 0.1, 0.1, 0.3, 1.5], l: [0.055, 0.60, 0.50, 0.100, 0.10, 0, 0.12, 0, 0.5, 0.2, 0.15, 0.4, 1.5], r: [0.035, 0.50, 0.45, 0.080, 0.05, 0, 0.12, 0, 0.5, 0.2, 0.15, 0.4, 1.5], R: [0.085, 0.50, 0.50, 0.080, 0, 0.10, 0.18, 0, 0.6, 0.2, 0.2, 0.5, 1.5],
  n: [0.060, 0.50, 0.65, 0.065, 0.10, 0, 0.14, 0, 0.6, 0.2, 0.15, 0.5, 1.5], N: [0.080, 0.50, 0.55, 0.065, 0.30, 0, 0.16, 0, 0.7, 0.4, 0.3, 0.5, 1.5], y: [0.070, 0.50, 0.30, 0.070, 0.30, 0, 0.20, 0, 0.7, 0.4, 0.3, 0.6, 1.5],
  // (a breath between words, and the end)
  "-": [0, 0, 0.5, 0.012, 0, 0, 0, 0.10, 0.8, 0.6, 0.6, 1, 1], ".": [0, 0, 0.5, 0, 0, 0, 0, 0.30, 1.2, 1, 1, 1.4, 1.4],
};
/** How far each of them reaches before and after its sound (s): jaw, spread, round, teeth, closed. */
const REACH = [0.050, 0.080, 0.095, 0.034, 0.024];
export interface Sound { c: string; /** the vowel a word leans on */ on: boolean; /** a word one says without weight */ small: boolean; /** the word it belongs to */ w?: string }
/** What a hand says with a word (counter.ts, Signs): to oneself, to the other, over there, a number, "I don't know". */
const SAYS: [RegExp, string][] = [[/^(yo|nosotr[oa]s|m[ií]o?s?|m[ií]a|conmigo|nuestr[oa]s?|creo|siento|corazón|gracias)$/, "me"], [/^(usted(es)?|tú|tuy[oa]s?|contigo|quiere[ns]?|gusta(ría)?|prefieren?|necesitan?|ayudar(le)?|puedo|le|les)$/, "you"], [/^(aqu[ií]|ah[ií]|allá|all[ií]|ese|esa|esos|esas|esto|estos|estas|derecha|izquierda|afuera|lado|fondo|arriba|abajo|enfrente|cerca|calle|esquina)$/, "there"], [/^(un[oa]|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|cien(to)?|doscientos|mil|pesos|horas?|minutos?|cada|primero|segundo|después|luego|siempre|nunca)$/, "count"], [/^(perdón|disculpe|lástima|no|nada|nadie|depende|quizás?)$/, "shrug"], [/^(todo|todos|tenemos|hay|bienvenid[oa]s?|claro|adelante|pase|mire|vea|buen[oa]s)$/, "both"]];
const NUMBERS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"], SMALL = new Set("a al con de del e el en la las le les lo los me mi mis nos o para pero por que se si sin son su sus te tu tus u un una unos y ya the an of to in on at and or is it for my your be".split(" ")), HARD = "eiéí", STRONG = "aeoáéíóú", PLAIN: Record<string, string> = { á: "a", é: "e", í: "i", ó: "o", ú: "u", ü: "u", à: "a", è: "e", ê: "e", ç: "s" };
/** The sounds of a text as Spanish says it. (English words come out near enough for lips.) */
export function sounds(text: string): Sound[] {
  const out: Sound[] = [], bits = text.toLowerCase().normalize("NFC").replace(/\d/g, (d) => ` ${NUMBERS[+d]} `).match(/[a-záéíóúüñàèêç']+|[.,;:!?…—–-]+/g) ?? [];
  for (const w of bits) {
    if (!/[a-záéíóúüñ]/.test(w)) { if (out.length && out[out.length - 1].c !== ".") { if (out[out.length - 1].c === "-") out.pop(); out.push({ c: ".", on: false, small: true }); } continue; }
    const small = SMALL.has(w), L: { c: string; mark: boolean; v: boolean }[] = [], put = (c: string, mark = false, v = false) => L.push({ c, mark, v });
    for (let i = 0; i < w.length; i++) { const c = w[i], n = w[i + 1] ?? "", m = w[i + 2] ?? "", p = w[i - 1] ?? "";
      if (c === "c") { if (n === "h") { put("c"); i++; } else if (HARD.includes(n) && n) put("s"); else { put("k"); if (n === "k" || n === "c") i++; } } else if (c === "q") { put("k"); if (n === "u") i++; } else if (c === "g") { if (HARD.includes(n) && n) put("x"); else { put("g"); if (n === "u" && m && HARD.includes(m)) i++; } }
      else if (c === "l" && n === "l") { put("y"); i++; } else if (c === "r") { if (n === "r") { put("R"); i++; } else put(i === 0 || p === "n" || p === "l" || p === "s" ? "R" : "r"); } else if (c === "h" || c === "'") continue; else if (c === "s" && n === "h") { put("c"); i++; } else if (c === "t" && n === "h") { put("s"); i++; } else if (c === "o" && n === "o") { put("u", false, true); i++; } else if (c === "e" && n === "e") { put("i", false, true); i++; }
      else if (c === "z") put("s"); else if (c === "x") { put("k"); put("s"); } else if (c === "v") put("b"); else if (c === "w") put("w"); else if (c === "ñ") put("N"); else if (c === "j") put("x"); else if (c === "y") { if (!n || w.length === 1) put("i", false, true); else put("y"); }
      else if ("aeoáéíóúü".includes(c) || c === "i" || c === "u") { const half = (c === "i" || c === "u" || c === "ü") && ((n && STRONG.includes(n)) || (p && STRONG.includes(p) && !"íú".includes(p))); if (half) put(c === "i" ? "j" : "w"); else put(PLAIN[c] ?? c, "áéíóú".includes(c), true); } else if (S[c]) put(PLAIN[c] ?? c); }
    const V = L.map((q, i) => (q.v ? i : -1)).filter((i) => i >= 0), mark = V.find((i) => L[i].mark), lean = mark ?? (V.length > 1 && /[aeiouns]$/.test(w) ? V[V.length - 2] : V[V.length - 1]);
    L.forEach((q, i) => out.push({ c: q.c, on: i === lean && !small, small, w })); out.push({ c: "-", on: false, small: true });
  }
  while (out.length && (out[out.length - 1].c === "-" || out[out.length - 1].c === ".")) out.pop(); return out;
}
const long = (s: Sound) => S[s.c][0] * (s.on ? 1.3 : 1);
/** When each sound begins and ends (s), laid along a voice: the cheapest way through it, in which loud sounds lie where it is loud, dark ones where it is dark, silence between words where it is silent, and none is much shorter or longer than it is by nature. */
export function along(L: Sound[], loud: Float32Array, dark: Float32Array | undefined): Float32Array {
  const n = loud.length, K = L.length, A = new Float32Array(n + 1), B = new Float32Array(n + 1), C = new Float32Array(n + 1), D = new Float32Array(n + 1), E = new Float32Array(n + 1); let voiced = 0;
  for (let i = 0; i < n; i++) { const e = loud[i], r = dark ? dark[i] : 0.5, w = dark && e > 0.08 ? 0.5 : 0; if (e > 0.06) voiced++; A[i + 1] = A[i] + e; B[i + 1] = B[i] + e * e; C[i + 1] = C[i] + w; D[i + 1] = D[i] + w * r; E[i + 1] = E[i] + w * r * r; }
  const all = L.reduce((a, s) => a + long(s), 0), pace = Math.min(2.2, Math.max(0.45, voiced / VOICE / Math.max(0.05, all))), MOST = 12, cost = new Float32Array((K + 1) * (n + 1)).fill(1e9), from = new Int16Array((K + 1) * (n + 1)); cost[0] = 0;
  // (silence before the first word costs nothing)
  for (let i = 1; i <= n; i++) cost[i] = cost[i - 1] + loud[i - 1] * loud[i - 1] * 3;
  for (let k = 0; k < K; k++) { const q = S[L[k].c], rest = L[k].c === "-" || L[k].c === ".", d = (long(L[k]) * pace * VOICE) || 1, r0 = k * (n + 1), r1 = r0 + n + 1;
    for (let j = 0; j <= n; j++) { let best = 1e9, at = 0; const lo = Math.max(0, j - (rest ? 45 : MOST)), hi = rest ? j : j - 1; for (let i = hi; i >= lo; i--) { const c0 = cost[r0 + i]; if (c0 >= best) continue; const m = j - i; let c = c0; if (rest) c += (B[j] - B[i]) * 3 + (L[k].c === "." ? 0.35 - 0.07 * Math.min(m, 5) : m ? 0.02 + 0.03 * m : 0); /* (the longest silences belong to the stops) */ else { const e = q[1] * (L[k].on || q[1] < 0.5 ? 1 : 0.85), u = Math.log(m / d), hiss = q[2] < 0.1 && q[1] < 0.3 ? 0.35 : 1; /* (an s may be loud or soft: how bright it is tells) */ c += hiss * (B[j] - B[i] - 2 * e * (A[j] - A[i]) + m * e * e) + E[j] - E[i] - 2 * q[2] * (D[j] - D[i]) + q[2] * q[2] * (C[j] - C[i]) + 0.30 * u * u; } if (c < best) { best = c; at = i; } } cost[r1 + j] = best; from[r1 + j] = at; } }
  // (what comes after the last word is silence too)
  let end = n, best = 1e9; const last = K * (n + 1); for (let j = n; j >= 0; j--) { const c = cost[last + j] + (B[n] - B[j]) * 3; if (c < best) { best = c; end = j; } }
  const t = new Float32Array(K * 2); for (let k = K; k > 0; k--) { const i = from[k * (n + 1) + end]; t[k * 2 - 2] = i / VOICE; t[k * 2 - 1] = end / VOICE; end = i; } return t;
}
/** The same for a voice nobody can look into: as long as the sounds are by nature, `total` seconds together. */
function evenly(L: Sound[], total: number): Float32Array { const d = L.map((s) => (s.c === "-" ? 0.012 : s.c === "." ? 0.22 : long(s))), k = total / Math.max(0.05, d.reduce((a, b) => a + b, 0)), t = new Float32Array(L.length * 2); let at = 0; d.forEach((x, i) => { t[i * 2] = at; t[i * 2 + 1] = at += x * k; }); return t; }
const cache = new Map<string, Speech>();
/** The lips for a line: `voice`: the clip's own curves; without them it is spread over `total` seconds. */
export function lips(text: string, voice: { loud: Float32Array; dark?: Float32Array } | null, total = 0, key = ""): Speech {
  const id = `${key} ${voice ? voice.loud.length : total.toFixed(1)} ${text}`, old = cache.get(id); if (old) return old;
  const L = sounds(text), t = voice ? along(L, voice.loud, voice.dark) : evenly(L, total), end = voice ? voice.loud.length / VOICE : total, n = Math.ceil((end + 0.25) * RATE), z = () => new Float32Array(n), out = [z(), z(), z(), z(), z()], loud = z(), beat = z(), signs: Record<number, string> = {};
  const at = (s: number) => { if (!voice) return 0.6; const x = Math.min(voice.loud.length - 1, Math.max(0, s * VOICE - 0.5)), i = Math.floor(x); return voice.loud[i] + ((voice.loud[i + 1] ?? voice.loud[i]) - voice.loud[i]) * (x - i); };
  // (how far the jaw goes for a vowel: more where the word leans and the voice is strong)
  const big = L.map((s, k) => (S[s.c][1] < 0.6 || "wj".includes(s.c) ? 1 : Math.min(1.35, Math.max(0.5, (s.on ? 1.05 : s.small ? 0.62 : 0.74) + 0.45 * (at((t[k * 2] + t[k * 2 + 1]) / 2) - 0.62)))));
  for (let i = 0; i < n; i++) { const s = i / RATE; const sum = [0, 0, 0, 0, 0], w = [0.03, 0.03, 0.03, 0.03, 0.03]; sum[4] = 0.03 * 0.3; let k = 0; while (k < L.length && t[k * 2 + 1] < s - 0.32) k++;
    for (; k < L.length && t[k * 2] < s + 0.32; k++) { const q = S[L[k].c], a = t[k * 2], b = t[k * 2 + 1]; if (b <= a) continue; const c = (a + b) / 2, half = (b - a) / 2; for (let j = 0; j < 5; j++) { const r = REACH[j] + half * 0.55, x = Math.abs(s - c) / r, d = q[8 + j] * Math.exp(-(x ** (j === 4 ? 3 : 1.5))) * (L[k].c === "-" || L[k].c === "." ? Math.min(1, half / 0.05) : 1); sum[j] += d * q[3 + j] * (j === 0 ? big[k] : j === 4 ? 1 : 0.55 + 0.45 * big[k]); w[j] += d; } }
    for (let j = 0; j < 5; j++) out[j][i] = sum[j] / w[j]; loud[i] = voice ? at(s) : s < end ? 0.35 + out[0][i] * 1.6 : 0; }
  // (closed lips are closed: the jaw doesn't pull them open again)
  for (let i = 0; i < n; i++) { const c = Math.min(1, Math.max(0, (out[4][i] - 0.35) / 0.4)); out[0][i] *= 1 - 0.95 * c; out[3][i] *= 1 - c; out[1][i] *= 1 - 0.6 * c; }
  // the words that count: one or two in a phrase, where a word leans and the voice is loudest
  let from = 0; for (let k = 0; k <= L.length; k++) if (k === L.length || L[k].c === ".") { const c: [number, number][] = []; for (let q = from; q < k; q++) if (L[q].on) c.push([(t[q * 2] + t[q * 2 + 1]) / 2, at((t[q * 2] + t[q * 2 + 1]) / 2) * (q > from + (k - from) * 0.6 ? 1.15 : 1)]); c.sort((x, y) => y[1] - x[1]); for (const [s, v] of c.slice(0, Math.max(1, Math.round((k - from) / 16)))) { const i = Math.round(s * RATE); if (i < n) { beat[i] = Math.max(0.5, Math.min(1, v)); const q = L.findIndex((_, j) => (t[j * 2] + t[j * 2 + 1]) / 2 === s), w = L[q]?.w ?? "", k = SAYS.find(([r]) => r.test(w))?.[1]; if (k) signs[i] = k; } } from = k + 1; }
  const r: Speech = { rate: RATE, n, open: out[0], wide: out[1], round: out[2], teeth: out[3], press: out[4], loud, beat, signs, asks: /\?\s*$/.test(text), ends: L.length ? t[L.length * 2 - 1] : 0 }; if (cache.size > 40) cache.delete(cache.keys().next().value!); cache.set(id, r); return r;
}

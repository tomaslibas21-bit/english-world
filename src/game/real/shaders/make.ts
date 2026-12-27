// Makes the shader programs of a list (tools/real/shader_list.mjs writes it at a real start, in the order they are needed, with the way each is drawn with) on a
// small canvas nobody sees, and draws one stroke with each, for that is when the graphics card makes its own code. The browser and the card's driver keep what has
// been translated once: whoever asks for the same program afterwards gets it at once. Runs in worker.ts, or on the page where a worker can't draw.
import { fetchFile } from "../line";

/** What three.js switches on in its own canvas first: a program is the same one only where the same things are on. */
const SWITCHED = ["EXT_color_buffer_float", "WEBGL_clip_cull_distance", "OES_texture_float_linear", "EXT_color_buffer_half_float", "WEBGL_multisampled_render_to_texture", "WEBGL_render_shared_exponent"], DONE = 0x91b1;
/** Lines, triangles or points; many at once; into what: the page (0) or a picture of its own: its colours' bits (red, green, blue, alpha, whether fractions, whether sRGB), its depth's (bits, stencil, whether fractions), points per point; how it mixes; which colours it writes; cut out by coverage; the figures' numbers: place, how many, kind, normalized, stride, per instance, whole numbers. */
type Way = [number, number, 0 | [number[] | 0, number[] | 0, number], number[] | 0, number, number, number[][]];
/** `A`: so many of them are needed up to the airport, where the first visit's flight ends (they come first). `L`: every line once. `P`: for the two texts of each program how far to jump from where the last run of lines ended and how many follow in a row; its numbers' places; pictures that aren't flat ones; ways of drawing (in `W`). */
type List = { A?: number; L: string; W: Way[]; P: [number[], number[], [number, string][], [string, number, number][], number[]][] };
export interface Job { url: string; /** how many at a time */ many: number; /** the game's own canvas has smoothed edges */ smooth: boolean }
/** Whether the page wants the card for itself: for good, or just now (somebody is typing); `one`: only so many more, one after the other (the town is on the screen by now), then wait to be asked again. */
export interface Say { over: boolean; quiet: boolean; one: number | null }

const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** How many of how many were made. `tell`: another one is there; `need`: that many are needed up to the airport. */
export async function make(c: HTMLCanvasElement | OffscreenCanvas, { url, many, smooth }: Job, say: Say, tell: (made: number, of: number, need: number) => void = () => {}): Promise<[number, number]> {
  c.width = c.height = 8; const g = c.getContext("webgl2", { alpha: true, depth: true, stencil: false, antialias: smooth, powerPreference: "high-performance" }) as WebGL2RenderingContext | null; if (!g) throw new Error("no canvas");
  try {
  const got = await fetchFile(url, { priority: "low" } as RequestInit); if (!got.ok || say.over) return [0, 0]; const { A = Infinity, L: text, W, P } = JSON.parse(await new Response(got.body!.pipeThrough(new DecompressionStream("gzip"))).text()) as List, L = text.split("\n");
  const whole = (r: number[]) => { const o: string[] = []; let i = 0; for (let j = 0; j < r.length; j += 2) { i += r[j]; for (let n = r[j + 1]; n > 0; n--) o.push(L[i++]); } return o.join("\n"); }, aside = g.getExtension("KHR_parallel_shader_compile"); for (const e of SWITCHED) g.getExtension(e);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, 4096, g.STATIC_DRAW); g.enable(g.DEPTH_TEST); g.viewport(0, 0, 8, 8);
  const frames = new Map<string, WebGLFramebuffer>(), frame = (t: Way[2]): WebGLFramebuffer | null => {
    if (!t) return null; const k = JSON.stringify(t), had = frames.get(k); if (had) return had; const f = g.createFramebuffer()!, [C, D, S] = t; frames.set(k, f); g.bindFramebuffer(g.FRAMEBUFFER, f);
    const add = (kind: number, at: number) => { const b = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, b); if (S) g.renderbufferStorageMultisample(g.RENDERBUFFER, S, kind, 8, 8); else g.renderbufferStorage(g.RENDERBUFFER, kind, 8, 8); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, b); };
    if (C) { const [r, gr, b, a, half, s] = C, n = a ? 3 : b ? 2 : gr ? 1 : 0; add(half ? (r > 16 ? [g.R32F, g.RG32F, g.RGBA32F, g.RGBA32F][n] : r === 11 ? g.R11F_G11F_B10F : [g.R16F, g.RG16F, g.RGBA16F, g.RGBA16F][n]) : r > 16 ? g.RGBA32UI /* (32 bits that are no fractions: whole numbers, squeeze.ts) */ : s ? g.SRGB8_ALPHA8 : [g.R8, g.RG8, g.RGB8, g.RGBA8][n], g.COLOR_ATTACHMENT0); } else g.drawBuffers([g.NONE]);
    if (D) add(D[1] ? (D[2] ? g.DEPTH32F_STENCIL8 : g.DEPTH24_STENCIL8) : D[2] ? g.DEPTH_COMPONENT32F : D[0] === 16 ? g.DEPTH_COMPONENT16 : g.DEPTH_COMPONENT24, D[1] ? g.DEPTH_STENCIL_ATTACHMENT : g.DEPTH_ATTACHMENT); return f; };
  const stroke = (p: WebGLProgram, [mode, inst, T, B, M, cut, A]: Way) => {
    g.bindFramebuffer(g.FRAMEBUFFER, frame(T)); if (B) { g.enable(g.BLEND); g.blendFuncSeparate(B[0], B[1], B[2], B[3]); g.blendEquationSeparate(B[4], B[5]); } else g.disable(g.BLEND); g.colorMask(!!(M & 1), !!(M & 2), !!(M & 4), !!(M & 8)); if (cut) g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); else g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
    for (const [i, n, kind, norm, stride, per, int] of A) { g.enableVertexAttribArray(i); if (int) g.vertexAttribIPointer(i, n, kind, stride, 0); else g.vertexAttribPointer(i, n, kind, !!norm, stride, 0); g.vertexAttribDivisor(i, per); }
    g.useProgram(p); if (inst) g.drawArraysInstanced(mode, 0, 3, 1); else g.drawArrays(mode, 0, 3); for (const [i] of A) { g.disableVertexAttribArray(i); g.vertexAttribDivisor(i, 0); }
  };
  const busy: { k: number; p: WebGLProgram; s: WebGLShader[]; w: number }[] = []; let sent: WebGLSync | null = null, made = 0;
  for (let k = 0; !say.over && (k < P.length || busy.length) && !g.isContextLost(); ) {
    await pause(aside ? 6 : 50); if (say.quiet) continue; const slow = say.one !== null; if (slow && !busy.length) { if (say.one! <= 0) { await pause(20); continue; } say.one!--; }
    if (k < P.length && busy.length < (slow ? 1 : many)) { const p = g.createProgram()!, s = [g.VERTEX_SHADER, g.FRAGMENT_SHADER].map((kind, i) => { const q = g.createShader(kind)!; g.shaderSource(q, whole(P[k][i] as number[])); g.compileShader(q); g.attachShader(p, q); return q; }); for (const [i, n] of P[k][2]) g.bindAttribLocation(p, i, n); g.linkProgram(p); busy.push({ k, p, s, w: 0 }); k++; if (k < many && !slow) continue; }
    if (sent) { if (g.clientWaitSync(sent, 0, 0) === g.TIMEOUT_EXPIRED) continue; g.deleteSync(sent); sent = null; } // (one stroke at a time: the page's own pictures need the card too)
    const b = busy.find((q) => !aside || g.getProgramParameter(q.p, DONE)); if (!b) continue; const pics = P[b.k][3], ways = P[b.k][4]; if (!b.w && ways.length) { g.useProgram(b.p); for (const [n, unit, size] of pics) g.uniform1iv(g.getUniformLocation(b.p, n), new Int32Array(size).fill(unit)); }
    if (b.w < ways.length) { stroke(b.p, W[ways[b.w++]]); sent = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); } if (b.w >= ways.length) { busy.splice(busy.indexOf(b), 1); for (const q of b.s) g.deleteShader(q); g.deleteProgram(b.p); made++; tell(made, P.length, Math.min(A, P.length)); }
  }
  return [made, P.length];
  } finally { g.getExtension("WEBGL_lose_context")?.loseContext(); }
}

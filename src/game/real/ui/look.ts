// The interface in the realistic look: one attribute on <html> and one style sheet (look.css). Nothing else changes: the same parts, words,
// keys and touches as in the drawn game. Loaded with the look, taken off with it.
import type { Object3D } from "three";
import "./look.css";
import { SITUATIONS } from "../../../content/situations/catalog";
import { letters } from "./letters";
import { realMap } from "./map";
import PLACES from "./places.json";

const root = () => document.documentElement;
/** Puts the look's clothes on the interface; what it returns takes them off again. */
export function dress(at: string, town: Object3D): () => void {
  if (new URLSearchParams(location.search).get("ui") === "old") return () => {}; // (to compare)
  letters(at);
  if (!document.getElementById("look-places")) { const s = document.createElement("style"); s.id = "look-places"; s.textContent = pictures(at); document.head.append(s); }
  root().dataset.look = "film"; const map = realMap(town), often = setInterval(() => { lowTalk(); fold(); rest(); hint(); }, 300), awake = stirs(); addEventListener("click", tapped, true); return () => { clearInterval(often); awake(); removeEventListener("click", tapped, true); seen.disconnect(); watched = null; map(); delete root().dataset.look; };
}

/** What a task's card shows: a small picture of the place it happens at (tools/real/places.mjs makes them), its sign in the corner. */
function pictures(at: string) {
  const by = new Map<string, string[]>(); for (const s of SITUATIONS) if (PLACES.includes(s.location)) by.set(s.location, [...(by.get(s.location) ?? []), s.id]);
  const all = (own: string, part: string) => [...by].map(([place, ids]) => `${ids.map((id) => `html[data-look="film"] ${own}[data-sit="${id}"] ${part}`).join(",")}{background-image:url("${at}places/${place}.webp")}`).join("");
  // (a call has no place: its sign alone, in the middle)
  const calls = SITUATIONS.filter((s) => !PLACES.includes(s.location)).map((s) => `html[data-look="film"] :is(.sit-card,.scn-card)[data-sit="${s.id}"] .ico>.ui-icon`).join(",") + "{inset:0;margin:auto;width:32px;height:32px;padding:0;background:none}";
  return calls + all(":is(.sit-card,.scn-card)", ".ico") + all(".ended-destination", ".place-ico");
}

let low: { width: number; height: number; top: number; picture: { x0: number; x1: number; y0: number; y1: number } } | null = null, asked = -1e9;
/** Where the picture is free in a talk whose words stand low across it (a wide window), for the camera; null otherwise. (A little more than is
 *  free: the speaker's chest may stand behind the veil, and the face comes closer.) */
let lastWidth = 0, lastHeight = 0;
export function lowTalk() {
  const now = performance.now(); if (now - asked < 250 && lastWidth === innerWidth && lastHeight === innerHeight) return low; lastWidth = innerWidth; lastHeight = innerHeight; asked = now; low = null;
  if (root().dataset.look !== "film" || innerWidth < 901 || innerHeight < 521) return low;
  const words = document.querySelector(".convo:not(:has(.scene-intro), [data-call-opening]) > .transcript-window"); if (!words) return low;
  whole(words as HTMLElement); const top = words.getBoundingClientRect().top, w = innerWidth, h = innerHeight; if (top > h * 0.25) low = { width: w, height: h, top, picture: { x0: 0, x1: w, y0: 0, y1: Math.min(h, top * 1.25) } };
  return low;
}

/** The game folds what comes before a long line's question away, by the room of its narrow panel. Here the words have a column of their own: where all
 *  of them have room in it, all of them stay in sight. */
let judged = "";
function whole(words: HTMLElement) {
  const talk = words.parentElement!, turn = [...words.querySelectorAll<HTMLElement>(".msg.npc")].at(-1); if (!turn?.hasAttribute("data-folded")) { if (judged && !talk.hasAttribute("data-whole")) judged = ""; return; }
  const key = `${turn.textContent?.length}:${turn.previousElementSibling?.textContent?.length}:${words.clientWidth}:${words.clientHeight}`; if (key === judged) return; judged = key;
  talk.setAttribute("data-whole", ""); if (turn.offsetHeight > words.clientHeight - 26) talk.removeAttribute("data-whole"); words.querySelector(".transcript")?.dispatchEvent(new Event("conversation-reading-change"));
}

/** The task's card says its say (nine seconds; four on a phone, where it covers a third of the picture), then folds into one line by itself, once for
 *  each task. On a phone it never opens again by itself, in rooms neither; whoever opens it by hand keeps it open. */
let read = "", since = 0, tap = false, hand = "", watched: Element | null = null;
const small = () => Math.min(innerWidth, innerHeight) < 500, seen = new MutationObserver(() => { if (small()) fold(); });
const tapped = (e: MouseEvent) => { const b = e.isTrusted ? (e.target as Element | null)?.closest?.(".objective-card > .collapse-btn") : null; if (b) { tap = b.getAttribute("aria-expanded") === "false"; hand = ""; } };
function fold() {
  const top = document.querySelector(".hud-top"); if (top !== watched) { seen.disconnect(); watched = top; if (top) seen.observe(top, { childList: true, subtree: true }); }
  const b = document.querySelector<HTMLButtonElement>('.objective-card:not(.collapsed) > .collapse-btn[aria-expanded="true"]:not([aria-disabled])'), card = b?.parentElement; if (!card) { since = 0; return; }
  const phone = small(), what = card.querySelector("h3")?.textContent ?? "", again = what === read; if (tap) { tap = false; hand = read = what; } if (hand === what || (again && !phone)) return;
  if (!!document.querySelector(".overlay, .convo, .flight") || (!phone && card.matches(":hover, :focus-within")) || document.hidden) { since = 0; return; }
  const now = performance.now(); if (!since) since = now; if (again || now - since > (phone ? 4000 : 9000)) { read = what; since = 0; b!.click(); }
}

/** While one walks (computers) the round buttons step back: two seconds after the mouse was last moved or a key other than those for walking was pressed they fade away (look.css, `data-calm`);
 *  any movement of the mouse, a key, a button that has the keyboard's focus or something new behind one of them (its number: a dot stays) brings them back. Turning the view by dragging
 *  the mouse is no wish for buttons. On phones they only grow paler while the thumb is on the stick (`data-thumb`). */
const WALK = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "Space"]); let stir = -1e9, news = "";
function stirs() {
  stir = performance.now() + 6000; /* (at first long enough to see what there is) */ let x = -1, y = -1; const wake = () => { stir = Math.max(stir, performance.now()); delete root().dataset.calm; };
  const move = (e: PointerEvent) => { if (e.pointerType === "touch" || e.buttons || (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) < 3 && x >= 0)) return; x = e.clientX; y = e.clientY; wake(); }, key = (e: KeyboardEvent) => { if (!WALK.has(e.code)) wake(); };
  let thumb: number | null = null;
  const release = () => { thumb = null; delete root().dataset.thumb; }, hidden = () => { if (document.hidden) release(); };
  const down = (e: PointerEvent) => { if (thumb === null && e.button === 0 && e.pointerType === "touch" && (e.target as Element | null)?.closest?.(".joy")) { thumb = e.pointerId; root().dataset.thumb = ""; } };
  const up = (e: PointerEvent) => { if (e.pointerId === thumb) release(); };
  addEventListener("pointermove", move, { passive: true, capture: true }); addEventListener("keydown", key, true); addEventListener("focusin", wake, true); addEventListener("pointerdown", down, true); addEventListener("pointerup", up, true); addEventListener("pointercancel", up, true); addEventListener("lostpointercapture", up, true); addEventListener("blur", release); document.addEventListener("visibilitychange", hidden);
  return () => { removeEventListener("pointermove", move, true); removeEventListener("keydown", key, true); removeEventListener("focusin", wake, true); removeEventListener("pointerdown", down, true); removeEventListener("pointerup", up, true); removeEventListener("pointercancel", up, true); removeEventListener("lostpointercapture", up, true); removeEventListener("blur", release); document.removeEventListener("visibilitychange", hidden); delete root().dataset.calm; delete root().dataset.thumb; };
}
function rest() {
  const now = performance.now(), dots = [...document.querySelectorAll(".toolbar .due-badge")].map((b) => b.textContent).join(); if (dots !== news) { news = dots; stir = Math.max(stir, now); delete root().dataset.calm; }
  const calm = now - stir > 2000 && matchMedia("(hover: hover) and (pointer: fine)").matches && !!document.querySelector(".hud") && !document.querySelector(".overlay, .convo, .flight, .toolbar.menu-open, .toolbar:hover, .toolbar :focus-visible, .minimap:focus-visible"); if (calm) root().dataset.calm = ""; else delete root().dataset.calm;
}

/** A hint (computers): lower left, small; its words stay as long as one needs to read them, then only its title. With the mouse on it, or the keyboard in it, all of it is there again. */
let told2 = "", from2 = 0;
function hint() {
  const c = document.querySelector<HTMLElement>(".coach"); if (!c) { told2 = ""; return; } const what = c.querySelector(".coach-text")?.textContent ?? "", now = performance.now(); if (what !== told2) { told2 = what; from2 = now; c.removeAttribute("data-small"); return; }
  if (!small() && !c.classList.contains("ok") && now - from2 > Math.max(6000, 1500 + what.length * 65)) c.setAttribute("data-small", "");
}

type Tagged = { id: string; ch: { root: Object3D }; tag?: HTMLElement }; let nearest = "", told = -1e9;
/** The names over people's heads: whoever is nearest to the learner has all of it (name, what they do), the others only their name, small, and those far off
 *  none: so they don't lie over each other nor get pushed away from their heads. (Who has to do with the task keeps theirs.) */
export function names(people: readonly Tagged[], me: { x: number; z: number }) {
  const now = performance.now(); if (now - told < 200) return; told = now; if (root().dataset.look !== "film") return; let best = "", d0 = 1e9; const far = small() ? 18 : 24, D = people.map((n) => { const p = n.ch.root.position, d = Math.hypot(p.x - me.x, p.z - me.z), /* (the one in front of one, not the one beside: how far from the picture's middle the name is) */ q = small() || !n.tag || d > 12 ? 0 : (Math.abs(n.tag.getBoundingClientRect().x + n.tag.offsetWidth / 2 - innerWidth / 2) / innerWidth) * 8, e = d + q - (n.id === nearest ? 0.6 : 0); if (n.tag && n.tag.style.display !== "none" && e < d0) { d0 = e; best = n.id; } return d; }); nearest = best;
  people.forEach((n, i) => { if (!n.tag) return; const how = n.id === nearest && D[i] < 9 ? (small() ? "all" : "name") : D[i] > (small() ? far : 0) && !n.tag.classList.contains("objective") ? "none" : "name"; /* (as classes: the game measures a label again when its class changes) */ n.tag.classList.toggle("tag-short", how === "name"); n.tag.classList.toggle("tag-away", how === "none"); });
}

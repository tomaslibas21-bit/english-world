// The interface in the realistic look: one attribute on <html> and one style sheet (look.css). Nothing else changes: the same parts, words,
// keys and touches as in the drawn game. Loaded with the look, taken off with it.
import type { Object3D } from "three";
import "./look.css";
import { SITUATIONS } from "../../../content/situations/catalog";
import { realMap } from "./map";
import PLACES from "./places.json";

const root = () => document.documentElement;
/** Puts the look's clothes on the interface; what it returns takes them off again. */
export function dress(at: string, town: Object3D): () => void {
  if (new URLSearchParams(location.search).get("ui") === "old") return () => {}; // (to compare)
  if (!document.getElementById("look-font")) { const s = document.createElement("style"); s.id = "look-font"; s.textContent = [["next", "U+0000-002F,U+003A-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215"], ["next-digits", "U+0030-0039"], /* (this typeface crosses its noughts out, which a learner may read as another letter: the digits are a sister's) */ ["next-ext", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113"]].map(([f, u]) => `@font-face{font-family:"Atkinson Next";src:url("${at}fonts/${f}.woff2") format("woff2");font-weight:200 800;font-display:swap;${f === "next-digits" ? "size-adjust:95%;" : ""}unicode-range:${u}}`).join(""); document.head.append(s); }
  if (!document.getElementById("look-places")) { const s = document.createElement("style"); s.id = "look-places"; s.textContent = pictures(at); document.head.append(s); }
  root().dataset.look = "film"; const map = realMap(town), often = setInterval(() => { lowTalk(); fold(); }, 300); return () => { clearInterval(often); map(); delete root().dataset.look; };
}

/** What a task's card shows: a small picture of the place it happens at (tools/real/places.mjs makes them), its sign in the corner. */
function pictures(at: string) {
  const by = new Map<string, string[]>(); for (const s of SITUATIONS) if (PLACES.includes(s.location)) by.set(s.location, [...(by.get(s.location) ?? []), s.id]);
  const all = (own: string, part: string) => [...by].map(([place, ids]) => `${ids.map((id) => `html[data-look="film"] ${own}[data-sit="${id}"] ${part}`).join(",")}{background-image:url("${at}places/${place}.webp")}`).join("");
  // (a call has no place: its sign alone, in the middle)
  const calls = SITUATIONS.filter((s) => !PLACES.includes(s.location)).map((s) => `html[data-look="film"] :is(.sit-card,.scn-card)[data-sit="${s.id}"] .ico>.ui-icon`).join(",") + "{inset:0;margin:auto;width:32px;height:32px;padding:0;background:none}";
  return calls + all(":is(.sit-card,.scn-card)", ".ico") + all(".ended-destination", ".place-ico");
}

let low: { width: number; height: number; picture: { x0: number; x1: number; y0: number; y1: number } } | null = null, asked = -1e9;
/** Where the picture is free in a talk whose words stand low across it (a wide window), for the camera; null otherwise. (A little more than is
 *  free: the speaker's chest may stand behind the veil, and the face comes closer.) */
export function lowTalk() {
  const now = performance.now(); if (now - asked < 250) return low; asked = now; low = null;
  if (root().dataset.look !== "film" || innerWidth < 901 || innerHeight < 521) return low;
  const words = document.querySelector(".convo:not(:has(.scene-intro), [data-call-opening]) > .transcript-window"); if (!words) return low;
  whole(words as HTMLElement); const top = words.getBoundingClientRect().top, w = innerWidth, h = innerHeight; if (top > h * 0.25) low = { width: w, height: h, picture: { x0: 0, x1: w, y0: 0, y1: Math.min(h, top + h * 0.4) } };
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

/** The task's card says its say, then folds into one line by itself, once for each task: whoever opens it again keeps it open. */
let read = "", since = 0;
function fold() {
  const b = document.querySelector<HTMLButtonElement>('.objective-card:not(.collapsed) > .collapse-btn[aria-expanded="true"]:not([aria-disabled])'), card = b?.parentElement, busy = !card || !!document.querySelector(".overlay, .convo, .flight") || card.matches(":hover, :focus-within") || document.hidden;
  if (busy) { since = 0; return; } const what = card.querySelector("h3")?.textContent ?? ""; if (what === read) return; const now = performance.now(); if (!since) since = now; if (now - since > 9000) { read = what; since = 0; b!.click(); }
}

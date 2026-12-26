// The one line in the settings that says how finely this computer draws, and lets one choose (pace.ts). It stands where the drawn game's own line about its graphics is, which means nothing here.
import { EDITION } from "../../../edition";
import { L } from "../../../ui/i18n";
import { PACE, type Name, type Pace } from "../pace";

const lt = () => EDITION.helper === "lt", NAME = (n: Name) => (lt() ? { full: "Pilna", middle: "Vidutinė", light: "Lengva" } : { full: "Full", middle: "Middle", light: "Light" })[n];
export function stepsRow(P: Pace) {
  let row: HTMLElement | null = null, said = "", next = 0;
  const make = () => { const d = document.createElement("div"); d.className = "set-row real-steps"; d.innerHTML = '<div class="txt"><b></b><span></span></div><div class="seg"></div>'; d.querySelector("b")!.textContent = L("Grafika"); const seg = d.querySelector(".seg")!; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", L("Grafika")); for (const n of [null, "full", "middle", "light"] as const) { const b = document.createElement("button"); b.type = "button"; b.dataset.step = n ?? "self"; b.textContent = n ? NAME(n) : lt() ? "Automatiškai" : "Automatic"; b.addEventListener("click", () => { P.choose(n); said = ""; tell(); }); seg.append(b); } return d; };
  const tell = () => { const now = `${P.choice}${PACE.name}`; if (!row || now === said) return; said = now; row.querySelector("span")!.textContent = P.choice ? (lt() ? "Pasirinkta tavo. „Automatiškai“ derinasi prie kompiuterio." : "Your choice. “Automatic” follows your computer.") : lt() ? `Dabar: ${NAME(PACE.name).toLowerCase()}. Derinasi prie kompiuterio.` : `Now: ${NAME(PACE.name).toLowerCase()}. It follows your computer.`; for (const b of row.querySelectorAll("button")) { const on = b.dataset.step === (P.choice ?? "self"); b.className = on ? "on" : ""; b.setAttribute("aria-pressed", String(on)); } };
  return {
    /** Now and then: are the settings open? */
    look() {
      const t = performance.now(); if (t < next) return; next = t + 250; if (row?.isConnected) { tell(); return; } row = null; const want = L("Grafika"); for (const b of document.querySelectorAll<HTMLElement>(".set-row:not(.real-steps) > .txt > b")) if (b.textContent === want) { const old = b.closest<HTMLElement>(".set-row")!; old.style.display = "none"; old.after((row = make())); said = ""; tell(); break; }
    },
    dispose() { row?.remove(); row = null; for (const b of document.querySelectorAll<HTMLElement>(".set-row > .txt > b")) if (b.textContent === L("Grafika")) b.closest<HTMLElement>(".set-row")!.style.display = ""; },
  };
}

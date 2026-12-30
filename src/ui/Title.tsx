import { normalizeLearnerName } from "../state/learnerName";
import { useEffect, useState } from "react";
import { useStore, type PlayMode } from "../state/store";
import type { Look } from "../content/npcs";
import { NPCS } from "../content/npcs";
import { LOCATIONS, TOWN_LT } from "../content/locations";
// (the route: the town's conversations; the ones off it, SituationDef.bonus, are not listed or counted)
import { SITUATION_BY_ID } from "../content/situations/catalog";
import { ROUTE as SITUATIONS } from "../content/route";
import { sitProgress, stars } from "../state/progress";
import { ltCount } from "./lt";
import { Icon } from "./icons";
import { L, Lx, TL } from "./i18n";
import { EDITION } from "../edition";
import { SIDEWAYS_PHONE } from "./useScreen";
import { VarietyChoice, commitVarietyChoice } from "./variety-choice";
import "./light.css";
import "./title.css";

// The start screen: a welcome with the form (or "Continue") on one side, and on the other the people of
// Maple Harbor, a small deck of scene pictures that turns every few seconds, each with the real first
// line of its conversation and an answer from the guide (the party's answer uses the learner's name).

type Pair = [en: string, lt: string];
interface Slide { img: string; sit: string; focus: string; npc: Pair; you: Pair | ((name: string) => Pair) }
const SLIDES: Slide[] = [
  { img: "cafe", sit: "s72-cafe", focus: "36% 28%", npc: ["Hi! What can I get you?", L("Sveiki! Ką jums paduoti?")], you: ["I'll have a latte.", L("Imsiu latę.")] },
  { img: "market", sit: "s69-local", focus: "33% 35%", npc: ["Hello there! Can I help you with something?", L("Sveiki! Ar galiu kuo nors padėti?")], you: ["What would you recommend?", L("Ką rekomenduotumėte?")] },
  { img: "taxi", sit: "s66-taxi", focus: "38% 30%", npc: ["Hi there! Hop in! Where to?", L("Sveiki! Lipkite! Kur važiuojame?")], you: ["To the Harborview Hotel, please.", L("Į „Harborview“ viešbutį, prašau.")] },
  { img: "passport", sit: "s65a-passport", focus: "32% 36%", npc: ["Next! Hi there. Passport, please.", L("Kitas! Sveiki. Pasą, prašau.")], you: ["Here you go.", L("Prašom.")] },
  { img: "party", sit: "s63-party", focus: "33% 32%", npc: ["Hi! So glad you came!", L("Labas! Kaip gerai, kad atėjai!")],
    you: (name) => (name ? [`Hi, I'm ${name}. Nice to meet you!`, L("Labas, aš {name}. Malonu susipažinti!", { name })] : ["Hi! Nice to meet you!", L("Labas! Malonu susipažinti!")]) },
  { img: "hotel", sit: "s68-hotel", focus: "28% 30%", npc: ["Good evening! Checking in?", L("Labas vakaras! Registruojatės?")], you: ["I have a reservation.", L("Turiu rezervaciją.")] },
];
const COLIBRI_PARTY: Slide[] = [
  { img: "scenes-es/s63-party/welcome.webp", sit: "s63-party", focus: "50% 36%",
    npc: ["¡Hola! ¡Qué bueno que viniste!", L("Labas! Kaip gerai, kad atėjai!")],
    you: (name) => name
      ? [`¡Hola! Soy ${name}. ¡Mucho gusto!`, L("Labas, aš {name}. Malonu susipažinti!", { name })]
      : ["¡Hola! ¡Mucho gusto!", L("Labas! Malonu susipažinti!")] },
];
const ART = (img: string) => `${import.meta.env.BASE_URL}title/${img}.webp`;
const TURN_MS = 6500;

export function scheduleShowcase(visible: boolean, reveal: (talk: number) => void, advance: () => void) {
  const revealTimers = visible ? [] : [
    setTimeout(() => reveal(1), 1150),
    setTimeout(() => reveal(2), 2550),
  ];
  const turn = setTimeout(advance, TURN_MS);
  return () => { revealTimers.forEach((timer) => clearTimeout(timer)); clearTimeout(turn); };
}

function focusTitleControl(control: HTMLElement | null) {
  if (!control) return;
  const sideways = matchMedia(SIDEWAYS_PHONE).matches;
  control.focus({ preventScroll: sideways });
  if (!sideways) return;
  const card = control.closest(".ts-card");
  (card?.querySelector(".ts-hello") ?? card)?.scrollIntoView({ block: "start", behavior: "instant" });
  // Large text can push Continue past the fold even with the greeting aligned to the top.
  if (control.getBoundingClientRect().bottom > window.innerHeight) {
    control.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
}

function useReducedMotion() {
  const [r, setR] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const f = () => setR(m.matches);
    m.addEventListener?.("change", f);
    return () => m.removeEventListener?.("change", f);
  }, []);
  return r;
}

/** The deck of scene pictures with the conversation on the front one (decorative: the words are examples). */
function Showcase({ name }: { name: string }) {
  const reduced = useReducedMotion();
  const inColibri = EDITION.id === "es";
  const slides = inColibri ? COLIBRI_PARTY : SLIDES;
  const [i, setI] = useState(() => !inColibri && name ? SLIDES.findIndex((s) => s.img === "party") : 0);
  const [advanced, setAdvanced] = useState(false);
  const [talk, setTalk] = useState(() => inColibri || name ? 2 : 0); // 0: nothing yet, 1: the person spoke, 2: and you answered
  useEffect(() => {
    if (inColibri || reduced) { setTalk(2); return; }
    return scheduleShowcase(!advanced && Boolean(name), setTalk, () => {
      setI((x) => (x + 1) % slides.length);
      setAdvanced(true);
      setTalk(0);
    });
  }, [i, advanced, inColibri, reduced, slides, name]);
  const n = slides.length;
  const s = slides[i];
  const sit = SITUATION_BY_ID[s.sit];
  const who = NPCS[sit?.npc ?? ""]?.name;
  const where = sit ? LOCATIONS[sit.location]?.lt : undefined;
  const you = typeof s.you === "function" ? s.you(normalizeLearnerName(name)) : s.you;
  return (
    <div className="ts-deck" aria-hidden="true">
      {/* The cinematic background replaces the deck pictures, but keeps the speech bubbles. */}
      {(typeof document === "undefined" || document.documentElement?.dataset?.look !== "film") && slides.map((sl, k) => {
        const rel = (k - i + n) % n;
        const pos = rel <= 2 ? String(rel) : rel === n - 1 ? "out" : "hidden";
        return (
          <div className="ts-slide" data-rel={pos} key={sl.img}>
            <img src={inColibri ? `${import.meta.env.BASE_URL}${sl.img}` : ART(sl.img)} alt="" decoding="async" style={{ objectPosition: sl.focus }} />
          </div>
        );
      })}
      <div className="ts-chat" key={i}>
        <div className={"ts-bubble ts-npc" + (talk >= 1 ? " in" : "")}>
          <span className="who">{who}{where ? ` · ${where}` : ""}</span>
          <span className="en" lang={TL}>{s.npc[0]}</span>
          <span className="lt" lang={EDITION.helper}>{s.npc[1]}</span>
        </div>
        <div className={"ts-bubble ts-you" + (talk >= 2 ? " in" : "")}>
          <span className="mic"><Icon name="mic" size={16} strokeWidth={2} /></span>
          <span className="txt">
            <span className="en" lang={TL}>{you[0]}</span>
            <span className="lt" lang={EDITION.helper}>{you[1]}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/** The 3D town or the light mode (no 3D: the situation list and the conversations with their pictures). */
function ModeChoice() {
  const play = useStore((s) => s.settings.play);
  const set = (p: PlayMode) => useStore.getState().setSettings({ play: p });
  const modes: { id: PlayMode; icon: "frame" | "walk"; name: string; sub: string }[] = [
    { id: "light", icon: "frame", name: L("Lengvas režimas"), sub: L("Pokalbiai su piešiniais. Greitai atsidaro, taupo bateriją.") },
    { id: "town", icon: "walk", name: L("3D miestas"), sub: L("Vaikščiok po miestą ir kalbink žmones. Geriausia – kompiuteryje.") },
  ];
  return (
    <div className="ts-field">
      <span className="ts-label" id="ts-mode">{L("Kaip nori žaisti?")}</span>
      <div className="ts-modes" role="radiogroup" aria-labelledby="ts-mode">
        {modes.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={play === m.id} aria-label={m.name} aria-describedby={`ts-mode-${m.id}`}
            className={"ts-mode" + (play === m.id ? " on" : "")} onClick={() => set(m.id)}>
            <b><Icon name={m.icon} size={22} />{m.name}</b>
            <span id={`ts-mode-${m.id}`}>{m.sub}</span>
          </button>
        ))}
      </div>
      {/* phones: the two ways side by side by name only, and what the chosen one is under them */}
      <p className="ts-help ts-mode-note" aria-hidden="true">{modes.find((m) => m.id === play)?.sub}</p>
    </div>
  );
}

function Perks() {
  const n = SITUATIONS.length;
  // Puerto Colibrí's surf lesson (x01-surf) has no song: say how many of the conversations come from songs
  // (16 Nov 2026). Where every one does (Maple Harbor), the line stays as it was.
  const sung = SITUATIONS.filter((s) => s.song !== "").length;
  const conversations = ltCount(n, "pokalbis", "pokalbiai", "pokalbių");
  return (
    <ul className="ts-perks">
      <li><Icon name="mic" size={18} /> {L("Kalbėk balsu arba rašyk")}</li>
      <li><Icon name="bulb" size={18} /> {L("Patarimai lietuviškai")}</li>
      <li><Icon name="star" size={18} /> {sung === n
        ? L("{n} {conversations} pagal dainas", { n, conversations })
        : L("{n} {conversations}, iš jų {sung} pagal dainas", { n, conversations, sung })}</li>
    </ul>
  );
}

function Frame({ head, body, name }: { head: React.ReactNode; body: React.ReactNode; name: string }) {
  return (
    <div className="ts">
      <div className="ts-in">
        <header className="ts-head">
          <span className="ts-placewrap">
            <span className="ts-place"><Icon name="pin" size={15} strokeWidth={2} /> {L("Maple Harbor · JAV")}</span>
            <span className="ts-place-lt" lang={EDITION.helper}>{TOWN_LT}</span>
          </span>
          <h1 className="ts-title">{EDITION.brand.split(" ")[0]} <em>{EDITION.brand.split(" ").slice(1).join(" ")}</em></h1>
          {head}
        </header>
        <div className="ts-show">
          <Showcase name={name} />
          <Perks />
        </div>
        <main className="ts-body">{body}</main>
      </div>
    </div>
  );
}

export const LOOKS: { id: string; gender: "m" | "f"; look: Look }[] = [
  { id: "f1", gender: "f", look: { skin: "#f2d3bd", hair: { style: "long", color: "#7b4a2a" }, top: "#3b8ea5", bottom: "#2d3142" } },
  { id: "f2", gender: "f", look: { skin: "#d9a47e", hair: { style: "braid", color: "#1f1a17", tie: "#f4d35e" }, top: "#e76f51", bottom: "#264653" } },
  { id: "f3", gender: "f", look: { skin: "#f6dcc8", hair: { style: "wavy", color: "#d9b36a" }, top: "#8e6bb0", bottom: "#3d405b", acc: ["earrings"] } },
  { id: "m1", gender: "m", look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
  { id: "m2", gender: "m", look: { skin: "#c68e63", hair: { style: "side", color: "#1f1a17" }, top: "#f4a261", bottom: "#3d405b", acc: ["beard"] } },
  { id: "m3", gender: "m", look: { skin: "#f6dcc8", hair: { style: "buzz", color: "#d9b36a" }, top: "#457b9d", bottom: "#2b2d42", acc: ["glasses"] } },
];

export function Title({ onPlay }: { onPlay: () => void }) {
  const profile = useStore((s) => s.progress.profile);
  const progress = useStore((s) => s.progress);
  const [creating, setCreating] = useState(false);
  if (creating || !profile) return <Create onDone={onPlay} canCancel={!!profile} onCancel={() => setCreating(false)} />;
  const name = normalizeLearnerName(profile.name);
  const done = SITUATIONS.filter((s) => sitProgress(progress, s.id).completions > 0).length;
  const totalStars = SITUATIONS.reduce((a, s) => a + stars(sitProgress(progress, s.id)), 0);
  return (
    <Frame name={name}
      head={<p className="ts-lead">{L("Tavo miestelis laukia – kavinė, stotis, parduotuvės ir {n} {conversations} su jo žmonėmis.", { n: SITUATIONS.length, conversations: ltCount(SITUATIONS.length, "pokalbis", "pokalbiai", "pokalbių") })}</p>}
      body={
        <div className="ts-card">
          <p className="ts-hello">{profile.gender === "f" ? L("Sveika sugrįžusi") : L("Sveikas sugrįžęs")}, <b>{name}</b>!</p>
          <div className="ts-progress">
            <div className="ts-bar" role="progressbar" aria-valuemin={0} aria-valuemax={SITUATIONS.length} aria-valuenow={done} aria-label={L("Įveiktos situacijos")}><i style={{ width: `${done ? Math.max(3, (done / SITUATIONS.length) * 100) : 0}%` }} /></div>
            <span>{Lx("Įveikta {done} iš {total}", { done: <b>{done}</b>, total: SITUATIONS.length })}</span>
            {totalStars > 0 && <span className="ts-stars"><Icon name="star" size={16} label={L("Žvaigždučių:")} /> {totalStars}</span>}
          </div>
          <VarietyChoice />
          <button className="btn ts-go" ref={focusTitleControl} onClick={() => { commitVarietyChoice(); onPlay(); }}>{L("Tęsti")} <Icon name="play" size={17} /></button>
          <ModeChoice />
          <button type="button" className="ts-link" onClick={() => setCreating(true)}><Icon name="pencil" size={16} /> {L("Keisti vardą")}</button>
        </div>
      } />
  );
}

function Create({ onDone, canCancel, onCancel }: { onDone: () => void; canCancel: boolean; onCancel: () => void }) {
  const prev = useStore((s) => s.progress.profile);
  const [name, setName] = useState(() => normalizeLearnerName(prev?.name));
  const [surname, setSurname] = useState(() => normalizeLearnerName(prev?.surname));
  const [gender, setGender] = useState<"m" | "f" | null>(prev?.gender ?? null);
  const hasName = Boolean(name.trim());
  const ready = hasName && Boolean(gender);
  const startHint = ready ? "" : hasName
    ? L("Pasirink, kaip į Tave kreiptis – tada galėsi pradėti.")
    : gender ? L("Įrašyk vardą – tada galėsi pradėti.")
    : L("Įrašyk vardą ir pasirink, kaip į Tave kreiptis – tada galėsi pradėti.");
  const start = () => {
    if (!ready) return;
    commitVarietyChoice();
    // no avatar to design: a default look by gender (the conversations are what matters)
    const look = LOOKS.find((l) => l.id === prev?.lookId && l.gender === gender) ?? LOOKS.find((l) => l.gender === gender) ?? LOOKS[0];
    useStore.getState().setProfile({ name, surname, gender: gender!, look: look.look, lookId: look.id });
    onDone();
  };
  return (
    <Frame name={name}
      head={<p className="ts-lead">{L("Kalbėk angliškai su miestelio žmonėmis – kavinėje, taksi, oro uoste ar pas gydytoją. Kiekviename pokalbyje matysi, ką daryti ir ką pasakyti.")}</p>}
      body={
        <form className="ts-card ts-profile" onSubmit={(e) => { e.preventDefault(); start(); }}>
          <div className="ts-row">
            <div className="ts-field">
              <label htmlFor="nm">{L("Tavo vardas")}</label>
              <input id="nm" className="ts-input" ref={focusTitleControl} value={name} onChange={(e) => setName(e.target.value)} placeholder={L("Pvz., Rūta")} autoComplete="given-name" aria-required="true" aria-describedby="nm-help" />
              <p className="ts-help" id="nm-help">{Lx("Kad pokalbiuose ir pasisveikinime būtų Tavo vardas (pvz., „{example}“).", {
                example: <span className="ts-name-example" lang={TL}>{TL === "es" ? "Me llamo …" : "My name is …"}</span>,
              })}</p>
            </div>
            <div className="ts-field">
              <label htmlFor="sn">{L("Pavardė")} <small>{L("(nebūtina)")}</small></label>
              <input id="sn" className="ts-input" value={surname} onChange={(e) => setSurname(e.target.value)} placeholder={L("Pvz., Petraitė")} autoComplete="family-name" aria-describedby="sn-help" />
              <p className="ts-help" id="sn-help">{L("Pavardė pravers, kai kas nors paprašys ją pasakyti paraidžiui.")}</p>
            </div>
          </div>
          <div className="ts-field">
            <span className="ts-label" id="ts-gender">{L("Kaip į Tave kreiptis?")}</span>
            <div className="ts-pills" role="radiogroup" aria-labelledby="ts-gender" aria-required="true" aria-describedby="ts-gender-help">
              <button type="button" role="radio" aria-checked={gender === "m"} className={"ts-pill" + (gender === "m" ? " on" : "")} onClick={() => setGender("m")}>{L("Vyras")}</button>
              <button type="button" role="radio" aria-checked={gender === "f"} className={"ts-pill" + (gender === "f" ? " on" : "")} onClick={() => setGender("f")}>{L("Moteris")}</button>
            </div>
            <p className="ts-help" id="ts-gender-help">{L("Kad Tavo veikėjas, balsas ir žodžių formos („pasiruošęs“ ar „pasiruošusi“) tiktų Tau.")}</p>
          </div>
          <VarietyChoice />
          <ModeChoice />
          <div>
            <div className="ts-actions">
              {canCancel && <button type="button" className="btn ghost" onClick={onCancel}>{L("Atgal")}</button>}
              <button className="btn ts-go" type="submit" disabled={!ready} aria-describedby={ready ? undefined : "ts-start-hint"}>{L("Pradėti")} <Icon name="play" size={17} /></button>
            </div>
            <p className="ts-help ts-start-hint" id="ts-start-hint" role="status">{startHint}</p>
          </div>
          <p className="ts-fine">{L("Geriausia – kompiuteris su mikrofonu ir Chrome naršyklė. Galima ir rašyti. Pažanga saugoma šioje naršyklėje.")}</p>
        </form>
      } />
  );
}

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { audioKey } from "@/audio-key";
import { GLOBAL } from "@/content/global";
import { NPCS } from "@/content/npcs";
import { getSituation, loadSituation, SITUATION_BY_ID } from "@/content/situations/catalog";
import { SITUATION_ICONS } from "@/content/situationIcons";
import { compose, setVariety, type Variety } from "@/convo/compose";
import { Conversation } from "@/convo/dialogue";
import { coachVoice, npcVoice } from "@/content/voices";
import { EDITION } from "@/edition";
import { audio } from "@/game/audio";
import { WaveFilm } from "@/game/cinema/film";
import { frame } from "@/game/cinema/cut";
import { CinemaMode } from "@/game/cinema/mode";
import { CINEMA_SEAT, CINEMA_TICKETS, FILM_FPS, FILM_SECONDS, SHOTS, filmRect, exposure } from "@/game/cinema/program";
import { useCinema } from "@/game/cinema/state";
import { Game } from "@/game/Game";
import type { ModeHost } from "@/game/kit/host";
import { ModeRegistry } from "@/game/kit/modes";
import { script, MAX_HOLD, CUES, Dialogue } from "@/game/cinema/speech";
import { NavGrid } from "@/game/nav";
import { Session } from "@/game/session";
import { getInterior } from "@/game/world/interiors";
import { ROOM_PEOPLE } from "@/game/world/roomPeople";
import { Colliders, textTexture } from "@/game/world/util";
import { radio } from "@/radio";
import { emptyProgress, sitProgress } from "@/state/progress";
import { DEFAULT_SETTINGS, useStore } from "@/state/store";
import { Cinema } from "@/ui/Cinema";

import { SITUATION_ICON_NODES } from "@/ui/situationIconNodes.gen";
import table from "../../src/editions/es-lt/tables/x15-taquilla.json";
import { learnerItems } from "../../src/editions/es/learner/walk";
import { townCanvasDocument } from "../../tools/town-canvas-stub";

const id = CINEMA_TICKETS.situation;
const lt = EDITION.helper === "lt";
const initial = useStore.getState();

vi.mock("@/state/store", async (load) => {
  const store = await load<typeof import("@/state/store")>();
  type State = ReturnType<typeof store.useStore.getState>;
  return { ...store, useStore: Object.assign((select: (state: State) => unknown) => select(store.useStore.getState()), store.useStore) };
});

vi.mock("@/game/cinema/state", async (load) => {
  const store = await load<typeof import("@/game/cinema/state")>();
  type State = ReturnType<typeof store.useCinema.getState>;
  return { ...store, useCinema: Object.assign((select?: (state: State) => unknown) => {
    const state = store.useCinema.getState();
    return select ? select(state) : state;
  }, store.useCinema) };
});

afterEach(() => {
  useStore.setState(initial);
  useCinema.setState(useCinema.getInitialState());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Iván's box office", () => {
  it("shows one movie-tickets action on touch and the bilingual placard with keys or a gamepad", async () => {
    vi.stubGlobal("location", { search: "" });
    vi.stubGlobal("window", { navigator: { maxTouchPoints: 0 }, innerWidth: 390, innerHeight: 844, matchMedia: (query: string) => ({ matches: query.includes("portrait") }) });
    const { Hud } = await import("@/ui/Hud");
    const label = lt ? "Kino bilietai" : "Movie tickets";
    useStore.getState().setHud({ showTouch: true, objective: null, input: "touch",
      prompt: { kind: "movie-tickets", label: CINEMA_TICKETS.label, lt: label } });
    const touch = renderToStaticMarkup(createElement(Hud));
    expect(touch).toContain(`class="act-btn" aria-label="${label}"`);
    expect(touch).not.toContain("Boletos de cine");
    for (const [input, key] of [["keyboard", "E"], ["gamepad", "X"]] as const) {
      useStore.getState().setHud({ input });
      const html = renderToStaticMarkup(createElement(Hud));
      expect(html).toContain(`<kbd>${key}</kbd>`);
      expect(html).toContain(`Boletos de cine<small lang="${lt ? "lt" : "en"}">${label}</small>`);
      expect(html).not.toContain('class="act-btn"');
    }
  });

  it.each([[390, 844], [844, 390], [1280, 800]])("folds the museum task to its title at %i×%i", async (width, height) => {
    vi.stubGlobal("location", { search: "" });
    vi.stubGlobal("window", { navigator: { maxTouchPoints: 0 }, innerWidth: width, innerHeight: height, matchMedia: (query: string) => ({
      matches: (width < height && query.includes("portrait")) || (height <= 520 && query.includes("landscape")),
    }) });
    const { Hud } = await import("@/ui/Hud");
    const st = useStore.getState();
    const render = () => renderToStaticMarkup(createElement(Hud));
    st.setHud({
      minimap: { ...st.hud.minimap, zone: "museum" },
      objective: { sitId: "s65a-passport", title: "Task title", goal: "Task details", where: "Airport", dist: null, angle: null, inside: false },
    });
    for (const [kind, npc] of [["movie-tickets"], ["talk", "ben"], ["cinema"]] as const) {
      st.setHud({ prompt: { kind, npc, label: kind } });
      expect(render()).toContain('data-title-only="true"');
      expect(render()).not.toContain("Task details");
    }
    st.setHud({ minimap: { ...st.hud.minimap, zone: "town" }, prompt: { kind: "movie-tickets", label: "Boletos de cine" } });
    expect(render()).toContain('data-title-only="true"');
    st.setHud({ minimap: { ...st.hud.minimap, zone: "museum" } });
    st.setHud({ prompt: null, modeScreen: { id: "cinema", kind: "menu" } });
    const film = render();
    expect(film).toContain('class="cinema-view"');
    expect(film).not.toContain("objective-card");
    st.setHud({ prompt: { kind: "cinema", label: "cinema" }, modeScreen: null });
    useCinema.setState({ justWatched: true });
    expect(render().includes('data-title-only="true"')).toBe(false);
    st.setHud({ prompt: { kind: "talk", npc: "harold", label: "talk" } });
    expect(render().includes('data-title-only="true"')).toBe(false);
  });

  it("loads the correct helper lazily for every authored line and label", async () => {
    expect(SITUATION_BY_ID[id]).toMatchObject({
      chapter: 9, order: 13, location: "museum", npc: "ben", mode: "talk", bonus: true, song: "", songTitle: "",
      title: { en: "Dos para la función de las siete", lt: lt ? "Du bilietai į septintos valandos seansą" : "Two for the Seven O’Clock Show" },
    });
    expect(getSituation(id)).toBeUndefined();
    const pending = loadSituation(id);
    expect(loadSituation(id)).toBe(pending);
    const sit = (await pending)!;
    expect(getSituation(id)).toBe(sit);
    expect(sit.optionalVoice).toBe(true);
    expect(Object.keys(sit.lines)).toHaveLength(13);
    expect(Object.keys(sit.hints)).toHaveLength(7);
    expect(Object.values(sit.hints).flatMap(group => group.items)).toHaveLength(13);
    expect(sit.lines.hello[0].nat).toBe(lt ? "Laba diena! Ką Jums paduoti?" : "Good afternoon! What can I get you?");
    expect(sit.mission?.[0].lt).toBe(lt ? "Pasirink septintos valandos seansą" : "Choose the seven o’clock show");
    if (lt) {
      const { sent, text } = table;
      const rows = Object.entries(sent).map(([key, value]) => [key.split("␟")[0], value]);
      const sentences = learnerItems(sit).filter(row => row.kind === "sent");
      // 26 Mexican sentences + 23 neutral / Spain twins (b11)
      expect(sentences).toHaveLength(49);
      for (const row of sentences) expect(rows).toContainEqual([row.es, { gloss: row.gloss, nat: row.nat, ...(row.flags ? { flags: row.flags } : {}) }]);
      expect(learnerItems(sit).filter(row => row.kind === "text").map(row => row.en)).toEqual(expect.arrayContaining(Object.values(text)));
    }
    expect(SITUATION_ICON_NODES[SITUATION_ICONS[id]]).toBeDefined();
  });

  it.each(["ciento veinte", "ciento treinta y cinco", "ciento cincuenta", "ciento cinco"])(
    "hands over tickets after quoting %s pesos", async (total) => {
      const sit = (await loadSituation(id))!;
      const index = ["ciento veinte", "ciento treinta y cinco", "ciento cincuenta", "ciento cinco"].indexOf(total);
      const conv = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player: { ...EDITION.simPlayer, gender: "f" }, visits: 0, seed: 1 });
      const turns = sit.sims![index].turns.slice();
      if (index === 0) turns[0] = "2 boletos para la función de las 7";
      const said = [...conv.start().lines, ...turns.flatMap(turn => conv.input(turn).lines)].map(line => line.sentence.say);
      expect(said.filter(line => line.startsWith("Son "))).toEqual([`Son ${total} pesos.`]);
      expect(said.at(-1)).toBe("Aquí tiene sus boletos. ¡Que disfrute la función!");
      expect(conv.completed).toBe(true);
      expect(conv.checklist().every(item => item.done)).toBe(true);
    },
  );

  it("preserves the speech keys for both helpers and the reusable coach clips", async () => {
    const sit = (await loadSituation(id))!;
    const line = (value: string) => value.split(" | ").join(" ");
    const keys = Object.values(sit.lines).flat().map(text => audioKey("es_ben", 1, line(text.en)));
    for (const hint of Object.values(sit.hints).flatMap(group => group.items))
      for (const voice of ["es_coach_f", "es_coach_m"]) keys.push(audioKey(voice, 1, line(hint.s.en)));
    expect(new Set(keys).size).toBe(39);
    const existing = ["c630bd05851a", "10bbef5a4575", "e923d03606c0", "51475a910982", "e922701791b9", "209b3298187e"];
    const manifest = JSON.parse(readFileSync("public/audio-es/manifest.json", "utf8"));
    for (const key of existing) {
      expect(keys).toContain(key);
      expect(manifest[key]).toBeGreaterThan(0);
    }
    expect(createHash("sha256").update(keys.sort().join("\n")).digest("hex")).toBe("8ebdb680602cf5e37dec58d3e5f514ba90aa36502b0fab49e9c92b5d528f1229");
  });

  it("shows missing lines immediately and stamps the session once on completion", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("document", new EventTarget());
    vi.spyOn(audio, "init").mockResolvedValue(undefined);
    vi.spyOn(audio, "prefetch").mockResolvedValue(undefined);
    vi.spyOn(audio, "clipDuration").mockReturnValue(null);
    const playback = vi.spyOn(audio, "play").mockResolvedValue(false);
    useStore.setState({ progress: emptyProgress(), settings: DEFAULT_SETTINGS });
    const sit = (await loadSituation(id))!;
    const onEnd = vi.fn();
    const session = new Session(id, { npcTalk() {}, onEvent() {}, onEnd });
    const opening = session.begin();
    useStore.getState().setConv({ introOpen: false, typing: true });
    await opening;
    for (const turn of sit.sims![1].turns) await session.submit(turn);
    expect(useStore.getState().conv).toMatchObject({ phase: "ended", completed: true });
    expect(useStore.getState().conv.transcript.at(-1)?.sentence?.say).toMatch(/^Aquí tiene sus boletos/);
    expect(useStore.getState().toasts.filter(toast => toast.sitId === id && toast.kind === "stamp")).toHaveLength(1);
    expect(useStore.getState().progress.sits[id].completions).toBe(1);
    session.close();
    expect(useStore.getState().progress.sits[id].completions).toBe(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(playback).not.toHaveBeenCalled();
  });
});

// b11: the box office in all three Spanish sets: each set's own words (its twins) are said and shown, every set's
// hint words are understood in every set, and every line and hint each set can say has its recorded clip.
describe("Iván's box office in Mexican, neutral and Spain's Spanish", () => {
  const VARIETIES: Variety[] = ["default", "neutral", "spain"];
  const ROUTES = [
    { ids: ["pair_show", "back", "regular", "plain", "cash"], state: { seat: "back", method: "cash", popcorn: false }, total: "ciento veinte" },
    { ids: ["pair", "seven", "middle", "student", "proof", "popcorn", "card"], state: { seat: "middle", discount: true, popcorn: true }, total: "ciento treinta y cinco" },
    { ids: ["pair_show", "middle", "student", "forgot", "popcorn", "card"], state: { discount: false, popcorn: true }, total: "ciento cincuenta" },
    { ids: ["pair_show", "back", "student", "proof", "plain", "cash"], state: { discount: true, popcorn: false }, total: "ciento cinco" },
  ];
  const say = (src: Parameters<typeof compose>[0], v: Variety) => compose(src, {}, { look: () => undefined, variety: v }).say;
  afterEach(() => setVariety("default"));

  it("says each set's own lines and understands each set's hints, to the end of every route", async () => {
    const sit = (await loadSituation(id))!;
    const items = Object.values(sit.hints).flatMap(group => group.items);
    const hint = (hid: string, v: Variety) => say(items.find(item => item.id === hid)!.s, v);
    for (const shown of VARIETIES) for (const spoken of VARIETIES) for (const route of ROUTES) {
      setVariety(shown);
      const conv = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player: { ...EDITION.simPlayer, gender: "m" }, visits: 0, seed: 1 });
      const said = conv.start().lines.map(line => line.sentence.say);
      for (const hid of route.ids) {
        const out = conv.input(hint(hid, spoken));
        expect(out.understood, `${shown}/${spoken} ${hid}`).toBe(true);
        expect(out.hintsUsed, `${shown}/${spoken} ${hid}`).toContain(hid);
        said.push(...out.lines.map(line => line.sentence.say));
      }
      expect(conv.completed, `${shown}/${spoken} ${route.ids}`).toBe(true);
      expect(conv.s).toMatchObject(route.state);
      expect(said[0]).toBe(say(sit.lines.hello[0], shown));
      expect(said.filter(line => line.startsWith("Son "))).toEqual([`Son ${route.total} pesos.`]);
      expect(said.at(-1)).toBe(say(sit.lines.tickets[0], shown));
      const own = Object.values(sit.lines).flat().map(line => say(line, shown));
      for (const line of said) expect(own, `${shown}: ${line}`).toContain(line);
    }
    setVariety("neutral");
    expect(say(sit.lines.tickets[0], "neutral")).toBe("Aquí tiene sus entradas. ¡Que disfrute la función!");
    expect(say(sit.lines.ask_snack[0], "neutral")).toBe("¿Quiere unas palomitas?");
    expect(say(sit.lines.ask_snack[0], "spain")).toBe("¿Le pongo unas palomitas?");
    expect(say(sit.lines.tickets[0], "spain")).toBe("Aquí tiene sus entradas. ¡Que disfrute de la película!");
    expect(hint("forgot", "spain")).toBe("Me lo he dejado en casa.");
  });

  it("accepts every set's words in every set", async () => {
    const sit = (await loadSituation(id))!;
    const route = [
      ["Me da 2 entradas para la sesión de las 7", "pair_show"], ["¿Nos puede dar dos asientos juntos en el medio?", "middle"],
      ["Las dos a precio normal", "regular"], ["Solo los boletos, gracias", "plain"], ["Con tarjeta", "card"],
    ];
    const student = [
      ["Dos boletos", "pair"], ["Para la función de las siete", "seven"], ["Al fondo, por favor", "back"],
      ["¿Tiene descuento para estudiantes?", "student"], ["Aquí tiene mi carnet", "proof"], ["Unas palomitas pequeñas", "popcorn"], ["En efectivo", "cash"],
    ];
    const forgotten = (words: string) => [["Dos entradas", "pair"], ["Para la sesión de las siete", "seven"], ["En el centro", "middle"],
      ["¿Tiene descuento para estudiantes?", "student"], [words, "forgot"], ["Nada más los boletos", "plain"], ["En efectivo", "cash"]];
    const routes = [route, student, ...["Lo dejé en casa", "La dejé en casa", "Me lo he dejado", "Me lo he dejado en casa", "Lo he dejado en casa", "Se me olvidó"].map(forgotten)];
    for (const v of VARIETIES) for (const turns of routes) {
      setVariety(v);
      const conv = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player: { ...EDITION.simPlayer, gender: "f" }, visits: 0, seed: 2 });
      conv.start();
      for (const [text, hid] of turns) {
        const out = conv.input(text);
        expect(out.understood, `${v}: ${text}`).toBe(true);
        expect(out.hintsUsed, `${v}: ${text}`).toContain(hid);
      }
      expect(conv.completed, `${v}: ${turns.map(t => t[0]).join(" / ")}`).toBe(true);
    }
  });

  it("has a recorded clip for every line Iván says and every hint, in each set's own words and voices", async () => {
    const sit = (await loadSituation(id))!;
    const manifest = JSON.parse(readFileSync("public/audio-es/manifest.json", "utf8"));
    const missing: string[] = [];
    let keys = 0;
    for (const v of VARIETIES) {
      setVariety(v); // the voice ids follow the chosen Spanish (src/editions/es/content/voices.ts)
      for (const [lid, list] of Object.entries(sit.lines)) for (const line of list) {
        const voice = npcVoice(NPCS.ben), text = say(line, v);
        keys++;
        if (!manifest[audioKey(voice, 1, text)]) missing.push(`${voice} ${lid}: ${text}`);
      }
      for (const item of Object.values(sit.hints).flatMap(group => group.items)) for (const g of ["f", "m"] as const) {
        const voice = coachVoice(g), text = say(item.s, v);
        keys++;
        if (!manifest[audioKey(voice, 1, text)]) missing.push(`${voice} ${item.id}: ${text}`);
      }
    }
    expect(keys).toBe(3 * (13 + 13 * 2));
    expect(missing).toEqual([]);
    setVariety("spain");
    expect(npcVoice(NPCS.ben)).toBe("esp_ben");
    setVariety("neutral");
    expect(coachVoice("m")).toBe("esn_coach_m");
  });
});

function theater() {
  let museum = false;
  const page = { hidden: false };
  vi.stubGlobal("document", page);
  const player = { root: { position: new THREE.Vector3() }, setAnim: vi.fn(), seatY: 0.5 };
  const host = { player: () => player, canStart: () => !useStore.getState().conv.active, entered: vi.fn(), left: vi.fn(),
    place: vi.fn((x: number, z: number) => player.root.position.set(x, 0, z)), prepare: vi.fn(), rides: {} };
  const mode = new CinemaMode(host as unknown as ModeHost, () => museum);
  expect(mode.start()).toBe(false);
  museum = true;
  return { mode, host, page, player, leaveMuseum: () => { museum = false; } };
}

function projector() {
  const render = vi.fn(), setViewport = vi.fn();
  const renderer = {
    getPixelRatio: () => 1, getClearColor: (color: THREE.Color) => color, getClearAlpha: () => 1,
    getViewport() {}, getScissor() {}, getScissorTest: () => false,
    setClearColor() {}, clear() {}, setViewport, setScissorTest() {}, setScissor() {}, render,
  } as unknown as THREE.WebGLRenderer;
  return { renderer, render, setViewport };
}

describe("the museum cinema", () => {
  it("offers the film only on Iván's completed museum end card and launches after it closes", () => {
    const { mode, host, leaveMuseum } = theater();
    const registry = new ModeRegistry({ read: () => null, set: vi.fn() });
    registry.register(mode);
    expect(registry.offer(id)).toBeNull();
    useStore.getState().setConv({ active: true, sitId: id, completed: false, phase: "ended" });
    expect(registry.offer(id)).toBeNull();
    expect(registry.queue("cinema")).toBe(false);
    useStore.getState().setConv({ completed: true });
    expect(registry.offer("s70-museum")).toBeNull();
    expect(registry.offer(id)).toEqual({ id: "cinema", label: lt ? "Žiūrėti filmuką" : "Watch the cartoon" });
    expect(registry.queue("cinema")).toBe(true);
    expect(mode.active).toBe(false);
    useStore.getState().setConv({ active: false });
    registry.launchQueued();
    expect(mode.active).toBe(true);
    expect(host.place).toHaveBeenCalledWith(CINEMA_SEAT.x, CINEMA_SEAT.z, CINEMA_SEAT.heading);
    registry.dispose();
    leaveMuseum();
    useStore.getState().setConv({ active: true });
    expect(mode.available()).toBe(false);
  });

  it("releases film resources and restores the aisle, viewport and sound after ten replays", () => {
    const { mode, host, player, page } = theater();
    const hold = vi.spyOn(radio, "hold").mockImplementation(() => {});
    const release = vi.spyOn(radio, "release").mockImplementation(() => {});
    const hush = vi.spyOn(audio, "hush").mockImplementation(() => {});
    const cut = vi.fn();
    vi.spyOn(audio, "pluck").mockReturnValue(cut);
    const dispose = vi.spyOn(WaveFilm.prototype, "dispose");
    const draw = vi.spyOn(WaveFilm.prototype, "draw");
    vi.stubGlobal("window", { navigator: { maxTouchPoints: 0 }, matchMedia: () => ({ matches: true }) });
    const geometries = new Set<THREE.BufferGeometry>();
    const viewport = new THREE.Vector4(2, 3, 390, 844);
    const scissor = new THREE.Vector4(3, 4, 90, 90);
    const renderer = {
      getPixelRatio: () => 1, getClearColor: (color: THREE.Color) => color.set(0x123456), getClearAlpha: () => 0.75,
      getViewport: (target: THREE.Vector4) => target.copy(viewport), getScissor: (target: THREE.Vector4) => target.copy(scissor),
      getScissorTest: () => true, setViewport: vi.fn(), setScissor: vi.fn(), setScissorTest: vi.fn(), setClearColor: vi.fn(),
      clear: vi.fn(), render(scene: THREE.Scene) {
        scene.traverseVisible(object => {
          if (!(object instanceof THREE.Mesh) || geometries.has(object.geometry)) return;
          const geometry = object.geometry as THREE.BufferGeometry;
          geometries.add(geometry);
          geometry.addEventListener("dispose", () => geometries.delete(geometry));
        });
      },
    };
    const frame = (dt: number, width = 390) => mode.project(renderer as unknown as THREE.WebGLRenderer, width, 844, dt);
    const progress = emptyProgress();
    progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    useStore.setState({ progress });
    expect(mode.prompt(0, 0)).toBeNull();
    expect(mode.prompt(CINEMA_SEAT.approachX, CINEMA_SEAT.z)?.kind).toBe("cinema");
    for (let i = 0; i < 10; i++) {
      draw.mockClear();
      expect(mode.start()).toBe(true);
      expect(mode.start()).toBe(false);
      expect(player.setAnim).toHaveBeenLastCalledWith("sit");
      frame(0);
      expect(hold).toHaveBeenLastCalledWith("cinema", true);
      expect(renderer.setViewport).toHaveBeenLastCalledWith(viewport);
      expect(renderer.setScissor).toHaveBeenLastCalledWith(scissor);
      expect(renderer.setScissorTest).toHaveBeenLastCalledWith(true);
      expect(renderer.setClearColor).toHaveBeenLastCalledWith(new THREE.Color(0x123456), 0.75);
      frame(.18);
      expect(draw).toHaveBeenCalledTimes(1);
      frame(0, 844);
      expect(draw).toHaveBeenCalledTimes(2);
      mode.action("pause"); frame(85);
      expect(useCinema.getState()).toMatchObject({ paused: true, cardTime: .35 });
      mode.action("pause");
      page.hidden = true; frame(85); page.hidden = false;
      frame(5.82);
      expect(useCinema.getState()).toMatchObject({ paused: false, cardTime: null });
      if (i % 2) frame(FILM_SECONDS - 6);
      else mode.input({ kind: "key", key: "escape", keys: new Set(), repeat: false });
      expect(mode.active).toBe(false);
      expect(player.seatY).toBe(0.5);
      expect(player.setAnim).toHaveBeenLastCalledWith("idle");
      expect(host.place).toHaveBeenLastCalledWith(CINEMA_SEAT.approachX, CINEMA_SEAT.z, CINEMA_SEAT.heading);
      mode.tick();
      expect(useCinema.getState().justWatched).toBe(true);
      player.root.position.x += 2;
      mode.tick();
      expect(useCinema.getState().justWatched).toBe(false);
      expect(release).toHaveBeenLastCalledWith("cinema");
      expect(hush).toHaveBeenLastCalledWith("cinema", false);
      expect(geometries.size).toBe(0);
    }
    mode.dispose();
    expect(dispose).toHaveBeenCalledTimes(10);
    expect(host.left).toHaveBeenCalledTimes(10);
    expect(cut).toHaveBeenCalled();
    expect(useStore.getState().progress.sits[id].completions).toBe(1);
  });

  it("plays all twelve calls with each accent's exact recorded words and reviewed glosses", async () => {
    const manifest = JSON.parse(readFileSync("public/audio-es/manifest.json", "utf8"));
    const seen = new Set<string>();
    try {
      for (const variety of ["default", "neutral", "spain"] as const) {
        setVariety(variety);
        const lines = await script();
        expect(lines.length).toBe(12);
        const missing = { default: [3,6,7], neutral: [7,9], spain: [1,7] }[variety];
        for (const [i, { voice, speed, text, sentence, acted }] of lines.entries()) {
          if (missing.includes(i + 1)) expect(acted).toBeUndefined();
          else {
            expect(acted?.file).toBe(voice.split("_")[0] + "_" + String(i+1).padStart(2, "0") + ".mp3");
            expect(acted!.seconds / .82).toBeLessThan(CUES[i].end - CUES[i].at + MAX_HOLD);
            expect(acted!.shapes.length / FILM_FPS).toBeCloseTo(acted!.seconds, 1);
          }
          expect(voice).toBe(({ default: "es_surf", neutral: "esn_surf", spain: "esp_surf" })[variety]);
          const key = audioKey(voice,speed,text);
          expect(manifest[key]).toBeGreaterThan(0);
          expect(manifest[key]/.82).toBeLessThan(CUES[i].end-CUES[i].at + MAX_HOLD);
          expect(CUES[i].end-CUES[i].at).toBeGreaterThanOrEqual(1.8);
          expect(sentence.units.every(u => u.lt)).toBe(true);
          seen.add(key);
        }
        expect(lines[8].text).toBe(variety === "spain" ? "¡Ahora! ¡Ponte de pie!" : "¡Ahora! ¡Levántate!");
        expect(lines[1].text).toBe(variety === "default" ? "¡Esa mera!" : "¡Esa es!");
        const again = lines.filter(l => l.text === "¿Otra vez?");
        expect(again).toHaveLength(3);
        expect(again.every(l => l.sentence.nat === (lt ? "Dar kartą?" : "Want to go again?"))).toBe(true);
      }
    } finally { setVariety("default"); }
    expect(seen.size).toBe(30);
    expect(FILM_SECONDS + MAX_HOLD*CUES.length).toBeLessThanOrEqual(90);
  });

  it("follows the acted chuckle on the slow playhead and cancels it on pause", async () => {
    const { mode } = theater();
    const { renderer } = projector();
    const clip = { status: "playing" as const, currentTime: 0, duration: 2.14/.82, stop: vi.fn() };
    const play = vi.spyOn(audio, "playGateClip").mockReturnValue(clip);
    vi.spyOn(audio, "prefetch").mockResolvedValue();
    const warm = vi.spyOn(audio, "preloadGateClips").mockImplementation(() => {});
    useStore.setState({ settings: { ...DEFAULT_SETTINGS, slowVoice: true } });
    mode.start();
    mode.project(renderer, 390, 844, 0);
    await vi.waitFor(() => expect(warm).toHaveBeenCalled());
    expect(warm.mock.calls[0][0]).toHaveLength(9);
    const speech = mode["speech"]!;
    speech.advance(10.3);
    expect(play).toHaveBeenCalledWith("es_02.mp3", "cue", true);
    expect(speech.delivery(11)?.mouth).toBe(1);
    clip.currentTime = .44;
    expect(speech.delivery(11)?.mouth).toBe(0);
    expect(speech.advance(12.6)).toBeLessThan(12.5);
    mode.action("pause");
    expect(clip.stop).toHaveBeenCalledOnce();
    mode.dispose();
  });

  it("drops a stalled file before starting the same lesson line", async () => {
    theater();
    const film = new WaveFilm();
    const clip = { status: "loading" as const, currentTime: 0, stop: vi.fn() };
    vi.spyOn(audio, "playGateClip").mockReturnValue(clip);
    vi.spyOn(audio, "prefetch").mockResolvedValue();
    const play = vi.spyOn(audio, "play").mockResolvedValue(true);
    const speech = new Dialogue(film.coach.actor);
    try {
      await vi.waitFor(() => expect(audio.prefetch).toHaveBeenCalled());
      speech.advance(7);
      expect(play).not.toHaveBeenCalled();
      speech.advance(7.3);
      expect(clip.stop).toHaveBeenCalledOnce();
      expect(play.mock.calls[0].slice(0,3)).toEqual(["es_surf", 1, "¿Qué tabla quieres?"]);
    } finally { speech.dispose(); film.dispose(); }
  });

  it("plays without input even if unvoiced, retaining the last line to read on pause", async () => {
    const { mode,host } = theater();
    const { renderer } = projector();
    const frame = (dt: number) => mode.project(renderer,390,844,dt);
    const play = vi.spyOn(audio,"play").mockResolvedValue(false);
    const preload = vi.spyOn(audio, "preload").mockImplementation(() => {});
    vi.spyOn(audio,"prefetch").mockResolvedValue();
    vi.spyOn(audio,"pluck").mockReturnValue(undefined);
    vi.spyOn(audio,"sampleShot").mockReturnValue(undefined);
    mode.start(); frame(0);
    await vi.waitFor(() => expect(audio.prefetch).toHaveBeenCalled());
    expect(preload).toHaveBeenCalledWith(["cardSlap", "bowSplash", "cinemaToss", "poolPalm", "poolBallSplash"]);
    frame(7.1);
    expect(useCinema.getState().caption?.say).toBe("¿Qué tabla quieres?");
    await Promise.resolve();
    frame(2.4);
    expect(useCinema.getState().caption).toBeNull();
    mode.action("pause");
    expect(useCinema.getState().caption?.say).toBe("¿Qué tabla quieres?");
    frame(80);
    expect(mode.active).toBe(true);
    mode.action("pause");
    for (let i=0; i<721; i++) { frame(.1); await Promise.resolve(); }
    expect(play.mock.calls.map(args=>args[2])).toEqual((await script()).map(l=>l.text));
    expect(host.left).toHaveBeenCalledTimes(1);
    expect(useCinema.getState()).toMatchObject({ justWatched:true, caption:null });
    expect(mode.start()).toBe(true);
    mode.dispose();
  });

  it("interrupts a take on pause, hidden tab or exit, and limits a stalled voice", async () => {
    const { mode,page } = theater();
    const { renderer } = projector();
    const frame = (dt: number) => mode.project(renderer,390,844,dt);
    const play = vi.spyOn(audio,"play").mockReturnValue(new Promise(()=>{}));
    vi.spyOn(audio,"prefetch").mockResolvedValue();
    vi.spyOn(audio,"pluck").mockReturnValue(undefined);
    vi.spyOn(audio,"sampleShot").mockReturnValue(undefined);
    useStore.setState({ settings:{ ...DEFAULT_SETTINGS, slowVoice:true } });
    mode.start(); frame(0);
    await vi.waitFor(() => expect(audio.prefetch).toHaveBeenCalled());
    frame(7.25);
    expect(play.mock.calls[0][3]).toMatchObject({ slow:true,optional:true });
    mode.action("pause"); frame(500);
    expect(play.mock.calls[0][3]?.signal?.aborted).toBe(true);
    mode.action("pause"); frame(.02);
    expect(play.mock.calls[1][3]?.visual).not.toBe(play.mock.calls[0][3]?.visual);
    page.hidden=true; frame(120); page.hidden=false;
    expect(play.mock.calls[1][3]?.signal?.aborted).toBe(true);
    frame(.01); frame(2.5);
    expect(useCinema.getState().caption?.say).toBe("¿Qué tabla quieres?");
    frame(.4);
    expect(play.mock.calls[2][3]?.signal?.aborted).toBe(true);
    frame(1.4);
    expect(useCinema.getState().caption?.say).toBe("¡Esa mera!");
    mode.exit();
    expect(play.mock.calls.at(-1)?.[3]?.signal?.aborted).toBe(true);
  });

  it("uses the town caption, localized cards and a two-button accessible dialog", async () => {
    const render = () => renderToStaticMarkup(createElement(Cinema));
    useCinema.setState({ rect:filmRect(390,844), cardTime:2 });
    const opening = render();
    expect(opening).toContain('aria-label="Una ola, por favor" lang="es"');
    expect(opening).toContain(lt ? "Vieną bangą, prašau" : "One Wave, Please");
    expect(opening).toContain(lt ? "Pristabdyti" : "Pause");
    expect(opening).toContain(lt ? 'aria-label="Baigti"' : 'aria-label="Exit"');
    expect(opening).toContain("data-pad-default");
    expect(opening).toContain("data-pad-back");
    expect(opening).toContain('class="cinema-seats"');
    useCinema.setState({ cardTime: 74 });
    const fin = render();
    expect(fin).toContain('class="cinema-ticket"');
    expect(fin).toContain('aria-label="Fin"');
    expect(fin).not.toContain("Puerto Colibrí presenta");
    useCinema.setState({ cardTime: 75.25 });
    expect(render()).toContain("translateY(");
    useCinema.setState({ paused:true, caption:(await script())[5].sentence,cardTime:null });
    useStore.setState({settings:{ ...DEFAULT_SETTINGS,lt:true,ipa:true }});
    const paused = render();
    expect(paused.match(/<button/g)).toHaveLength(2);
    expect(paused).toContain('class="npc-caption-target" lang="es"');
    expect(paused).toContain('role="status"');
    expect(paused).toContain(lt ? "Tęsti" : "Resume");
    expect(paused).toContain(lt ? "Dar kartą?" : "Want to go again?");
    expect(paused).toContain('class="ipa"');
    useStore.setState({settings:{ ...DEFAULT_SETTINGS,lt:false,ipa:false }});
    expect(render()).toContain("¿Otra vez?");
    expect(render()).not.toContain('class="lt"');
  });

  it("holds the authored storyboard drawings and exposes normal frames at 24 fps", () => {
    for (const [start,still] of SHOTS) {
      expect(exposure(start+.08,true)).toBe(still);
      expect(exposure(start+.08,false)).toBeCloseTo(Math.floor((start+.08)*FILM_FPS)/FILM_FPS);
    }
    const phone = filmRect(390,844);
    expect(phone).toMatchObject({width:390,height:293});
    expect(phone.top).toBeLessThan(200);
    expect(phone.bottom).toBeGreaterThan(200);
    expect(exposure(43.1,true)).toBeGreaterThan(43);
    expect(exposure(43.1,true)).toBeLessThan(43.25);
  });

  it.each([4/3,16/9])("keeps the accelerating launch on screen and the coach in view at %f", aspect => {
    const film = new WaveFilm();
    const point = new THREE.Vector3();
    try {
      let seen = 0, last = -1;
      for (let i=0; i<14; i++) {
        const t = 43+i/FILM_FPS;
        film.pose(t,aspect);
        const deck = film.bird.board.getWorldPosition(point).project(film["camera"]).y;
        expect(deck).toBeGreaterThan(last);
        last = deck;
        const tip = film.bird.bill.getWorldPosition(point).project(film["camera"]);
        if (deck > -.5 && tip.y < 1 && tip.x < 1 && frame(t,aspect).w.streak > 0) seen++;
      }
      expect(seen).toBeGreaterThanOrEqual(3);
      expect(last).toBeGreaterThan(1);
      const search = frame(44,aspect).n;
      expect(search.pitch).toBeLessThan(0);
      expect(search.pitch).toBeGreaterThan(-.3);
      for (const t of [56,66,72,78]) {
        film.pose(t,aspect);
        const { foreR, head } = film.coach.actor.naturalRig()!;
        const chin = head.getWorldPosition(point).y;
        const elbow = foreR.getWorldPosition(point);
        expect(elbow.y).toBeGreaterThan(0);
        expect(elbow.y).toBeLessThan(chin);
        expect(elbow.z).toBeGreaterThan(0);
      }
    } finally { film.dispose(); }
  });

  it("balances on alternate feet, then looks steadily at the teacher before nodding", () => {
    const bird = (t: number) => frame(t,4/3).b;
    expect(bird(35.8).step * bird(36.23).step).toBeLessThan(0);
    expect(bird(36.23).dizzy).toBeGreaterThan(.8);
    expect(bird(38).dizzy).toBe(0);
    expect(bird(38).step).toBeCloseTo(0);
    expect(bird(38.3).nod).toBeLessThan(bird(38).nod);
  });

  it.each([4/3,16/9])("leaves daylight below the feet on the miss and plants both soles on the ride at aspect %f", aspect => {
    const film = new WaveFilm();
    const {feet,board} = film.bird;
    const point = new THREE.Vector3();
    try {
      film.pose(23.9,aspect);
      for(const foot of feet) expect(board.worldToLocal(foot.getWorldPosition(point)).y).toBeGreaterThan(.38);
      for(let i=0;i<5*FILM_FPS;i++) {
        film.pose(59+i/FILM_FPS,aspect);
        for(const foot of feet) {
          expect(Math.abs(board.worldToLocal(foot.getWorldPosition(point)).y)).toBeLessThan(.012);
          expect(Math.abs(point.x)).toBeLessThan(.24);
        }
        const bill = film.bird.bill.getWorldPosition(point).project(film["camera"]);
        expect(Math.abs(bill.x),String(i)).toBeLessThan(1);
      }
      for(const t of [66,79.18]) {
        film.pose(t,aspect);
        expect(film.bead.position.distanceTo(film.coach.nose)).toBeLessThan(.18);
        expect(film.bead.scale.x).toBeGreaterThan(.04);
      }
    } finally { film.dispose(); }
  });

  it.each([4/3,16/9])("stays within the near-character draw budget across the storyboard at aspect %f", aspect => {
    const film = new WaveFilm();
    try {
      for (const [,t] of SHOTS) {
        film.pose(t,aspect);
        let calls=1,triangles=2; // include the background
        film["scene"].traverseVisible(o => {
          if (!(o instanceof THREE.Mesh)) return;
          const g=o.geometry;
          calls++;
          triangles+=Math.min(g.drawRange.count,g.index?.count ?? g.attributes.position.count)/3;
        });
        expect(calls).toBeLessThanOrEqual(10);
        expect(triangles).toBeLessThanOrEqual(11000);
      }
    } finally { film.dispose(); }
  });
});

function museumRoom(doc = townCanvasDocument()) {
  vi.stubGlobal("document", doc);
  vi.stubGlobal("HTMLCanvasElement", doc.createElement().constructor);
  return getInterior("museum")!;
}

describe("the museum floor", () => {
  it("fits the two-line ticket plaque on the counter and hides it only for the wide talk draw", () => {
    const doc = townCanvasDocument();
    const lettering = new Map<object, { text: string; size: number }[]>();
    const room = museumRoom({ createElement() {
      const canvas = doc.createElement();
      const ctx = canvas.getContext();
      const lines: { text: string; size: number }[] = [];
      Object.assign(ctx, {
        fillText(text: string) {
          lines.push({ text, size: Number(/([\d.]+)px/.exec(ctx.font)![1]) });
        },
      });
      lettering.set(canvas, lines);
      return canvas;
    } });
    const plaque = room.group.getObjectByName("museum-ticket-sign") as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    expect(plaque.position.toArray()).toEqual([-8.15, 0.55, 4.055]);
    expect(plaque.geometry.parameters).toMatchObject({ width: 1.55, height: 0.84 });
    const map = plaque.material.map!;
    expect(map.name).toBe("Tickets · Audio Guides");
    const canvas = map.image as HTMLCanvasElement;
    const lines = lettering.get(canvas)!;
    expect(lines.map(({ text }) => text)).toEqual(["Taquilla", "Audioguías"]);
    const old = textTexture("Taquilla · Audioguías");
    const oldSize = lettering.get(old.image)![0].size * 0.3875 / old.image.height;
    expect(lines.every(({ size }) => size * 0.84 / canvas.height >= oldSize * 1.8)).toBe(true);
    old.dispose();
    const clerk = room.npcs.find(({ npc }) => npc === "ben")!;
    expect(plaque.position.x + 1.55 / 2).toBeLessThan(clerk.ax! - 0.34);
    expect(plaque.position.x + 1.55 / 2).toBeLessThan(CINEMA_TICKETS.x - 1.08 / 2);

    const seen: boolean[] = [];
    const game = {
      rides: {}, quests: {}, rig: { mode: "talk", cam: { position: new THREE.Vector3() } },
      town: { boards: { update: vi.fn() } }, player: { root: new THREE.Group() },
      talkSpeaker: { id: "ben" }, screenW: 1280,
      zone: { id: room.id, interior: room, group: room.group },
      renderer: { render: () => seen.push(plaque.visible) }, presentWorld: vi.fn(),
    };
    Game.prototype["drawTown"].call(game);
    expect(plaque.visible).toBe(true);
    game.screenW = 390;
    Game.prototype["drawTown"].call(game);
    game.screenW = 1280;
    game.rig.mode = "interior";
    Game.prototype["drawTown"].call(game);
    expect(seen).toEqual([false, true, true]);
  });

  it("keeps both counter marks, both row ends and the exit clear with the player collider", () => {
    const room = museumRoom();
    expect(room.spawn).toEqual({ x: 0, z: 8.4, rot: Math.PI });
    expect(room.exit).toEqual({ x: 0, z: 9.8 });
    const ben = room.npcs.filter(spot => spot.npc === "ben");
    expect(ben).toEqual([{ npc: "ben", x: -7, z: 2.5, rot: 0, ax: -7, az: 4.6 }]);
    expect(room.npcs.find(spot => spot.npc === "harold")).toMatchObject({ x: -4.5, z: 0.3 });
    const radius = 0.38;
    const visitors = ROOM_PEOPLE.museum;
    expect(visitors.every(spot => !room.colliders.blocked(spot.x, spot.z, radius))).toBe(true);
    const colliders = new Colliders();
    colliders.boxes = room.colliders.boxes;
    colliders.circles = room.colliders.circles.slice();
    for (const spot of room.npcs) colliders.addCircle(spot.x, spot.z, 0.45);
    for (const spot of visitors) if (spot.run === undefined) colliders.addCircle(spot.x, spot.z, spot.sit === undefined ? 0.38 : 0.3);
    const aisle = (z: number) => [CINEMA_SEAT.approachX, z] as const;
    const { x, z } = CINEMA_TICKETS;
    const route = [[0, 9.8], [0, 8.4], [-7, 5.4], [-7, 4.6], [-7, 5.4], [x, 5.4], [x, z],
      [x, 5.4], aisle(5.4), aisle(-1.7), aisle(-3), aisle(-4.3),
      [3.25, -4.3], [2.45, -4.3], [2.45, -1.7], [3.25, -1.7], aisle(-1.7)] as const;
    const walk = (points: ReadonlyArray<readonly [number, number]>) => {
      for (let i = 1; i < points.length; i++) {
        const [ax, az] = points[i - 1], [bx, bz] = points[i];
        const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.04);
        for (let j = 0; j <= steps; j++) {
          const point = new THREE.Vector3(THREE.MathUtils.lerp(ax, bx, j / steps), 0, THREE.MathUtils.lerp(az, bz, j / steps));
          const original = point.clone();
          colliders.resolve(point, radius, true);
          room.ledges?.resolve(point, radius, 0, false);
          expect(point.distanceTo(original), `${original.x.toFixed(3)}, ${original.z.toFixed(3)}`).toBeLessThan(0.001);
        }
      }
    };
    walk(route);
    walk(route.toReversed());
    for (const point of [[-7, 3.5], [6, -3], [3.25, -3.56], [3.25, -2.44], [-2, -2], [-2.7, -8.4], [11.9, 0]])
      expect(colliders.blocked(point[0], point[1], radius)).toBe(true);
    const nav = new NavGrid(-14, -11, 14, 13, 0.5, colliders, radius);
    for (const point of [[-4.5, 1.25], [2, -7], [10, 1.8], [11.85, 7.35], [0, 9.8]] as const)
      expect(nav.path(...aisle(-3), point[0], point[1])?.at(-1)).toEqual(point);
  });

  it("dispatches both counter prompts on fresh and completed saves and honors the selected objective", () => {
    const room = museumRoom();
    const { mode } = theater();
    const modes = new ModeRegistry({ read: () => null, set: vi.fn() });
    modes.register(mode);
    const player = { root: { position: new THREE.Vector3() } };
    const request = vi.fn();
    const game = Object.assign(Object.create(Game.prototype), {
      cinema: mode, zone: { id: "museum", interior: room }, player, modes, rides: {}, staff: [], hop: {}, diveK: 0,
      npcs: room.npcs.map(spot => ({ id: spot.npc, home: spot, approach: { x: spot.ax, z: spot.az } })),
      npcToSits: new Map([["ben", [SITUATION_BY_ID["s70-museum"], SITUATION_BY_ID[id]]]]),
      quests: { handlesNpc: () => false, replaying: () => false }, guidanceTarget: vi.fn(), routeVisualTarget: vi.fn(),
      requestConversation: request, saveAtHudTick: vi.fn(), modeStart: vi.fn(),
    });
    vi.spyOn(audio, "sfx").mockImplementation(() => {});
    const progress = emptyProgress();
    useStore.setState({ progress });
    const press = (x: number, z: number, expected: string, kind: string) => {
      player.root.position.set(x, 0, z);
      game.interact();
      expect(request).toHaveBeenLastCalledWith(expected, expect.objectContaining({ id: "ben" }));
      expect(useStore.getState().hud.prompt?.kind).toBe(kind);
    };
    for (const completed of [false, true]) {
      if (completed) for (const sit of ["s70-museum", id]) progress.sits[sit] = { ...sitProgress(progress, sit), completions: 1 };
      press(-7, 4.6, "s70-museum", "talk");
      expect(useStore.getState().hud.prompt?.npc).toBe("ben");
      press(CINEMA_TICKETS.x, CINEMA_TICKETS.z, id, "movie-tickets");
      expect(useStore.getState().hud.prompt?.lt).toBe(lt ? "Kino bilietai" : "Movie tickets");
    }
    progress.objective = id;
    press(-7, 4.6, id, "talk");
    progress.objective = "s70-museum";
    press(CINEMA_TICKETS.x, CINEMA_TICKETS.z, id, "movie-tickets");
    game.nearest = null; // placeOnFoot invalidates the interaction before the HUD tick.
    player.root.position.set(-2, 0, 5.4);
    game.updateHud();
    expect(useStore.getState().hud.prompt).toBeNull();
    player.root.position.set(CINEMA_SEAT.approachX, 0, CINEMA_SEAT.z);
    game.interact();
    expect(game.modeStart).toHaveBeenCalledWith("cinema");
    expect(useStore.getState().hud.prompt).toMatchObject({
      kind: "cinema", label: "Sentarse a ver la caricatura",
      lt: lt ? "Atsisėsti ir žiūrėti filmuką" : "Sit down and watch the cartoon",
    });
  });
});

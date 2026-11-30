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
import { HarborFilm } from "@/game/cinema/film";
import { CinemaMode } from "@/game/cinema/mode";
import { ACCENTS, BEATS, CINEMA_SEAT, CINEMA_TICKETS, FILM_FPS, FILM_SECONDS, HANDOFFS, PICKUP, SHOTS, filmRect } from "@/game/cinema/program";
import { useCinema } from "@/game/cinema/state";
import { Game } from "@/game/Game";
import type { ModeHost } from "@/game/kit/host";
import { ModeRegistry } from "@/game/kit/modes";
import { poolCalls } from "@/game/pool/calls";
import { NavGrid } from "@/game/nav";
import { Session } from "@/game/session";
import { getInterior } from "@/game/world/interiors";
import { ROOM_PEOPLE } from "@/game/world/roomPeople";
import { Colliders, textTexture } from "@/game/world/util";
import { radio } from "@/radio";
import { emptyProgress, sitProgress } from "@/state/progress";
import { DEFAULT_SETTINGS, useStore } from "@/state/store";
import { Cinema } from "@/ui/Cinema";
import { L } from "@/ui/i18n";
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
    const dispose = vi.spyOn(HarborFilm.prototype, "dispose");
    const draw = vi.spyOn(HarborFilm.prototype, "draw");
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
      frame(2);
      expect(draw).toHaveBeenCalledTimes(1);
      frame(0, 844);
      expect(draw).toHaveBeenCalledTimes(2);
      mode.action("pause"); frame(85);
      expect(useCinema.getState()).toMatchObject({ paused: true, title: true });
      mode.action("pause");
      page.hidden = true; frame(85); page.hidden = false;
      frame(3);
      expect(useCinema.getState()).toMatchObject({ paused: false, title: false });
      if (i % 2) frame(FILM_SECONDS - 5);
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

  it("exits during a held handoff and plays the next screening normally", () => {
    const { mode, host } = theater();
    const { renderer } = projector();
    const frame = (dt: number) => mode.project(renderer, 390, 844, dt);
    const pluck = vi.spyOn(audio, "pluck").mockReturnValue(vi.fn());
    vi.spyOn(audio, "sampleShot").mockReturnValue(undefined);
    expect(mode.start()).toBe(true);
    frame(0);
    mode.action("play-along");
    frame(BEATS.takeReady + 1);
    expect(useCinema.getState().target?.id).toBe("take");
    const calls = pluck.mock.calls.length;
    frame(300);
    expect(pluck).toHaveBeenCalledTimes(calls);
    mode.input({ kind: "key", key: "escape", keys: new Set(), repeat: false });
    expect(useCinema.getState()).toMatchObject({ justWatched: true, target: null });
    expect(host.place).toHaveBeenLastCalledWith(CINEMA_SEAT.approachX, CINEMA_SEAT.z, CINEMA_SEAT.heading);
    expect(mode.start()).toBe(true);
    expect(useCinema.getState()).toMatchObject({ title: true, playAlong: false, paused: false, target: null });
    frame(0);
    frame(BEATS.theft - 0.1);
    pluck.mockClear();
    frame(0.27); frame(0.06);
    const cue = ACCENTS.find(cue => cue.at === BEATS.theft)!;
    expect(pluck.mock.calls).toEqual(cue.notes.map(n => [n.hz, n.length, n.level, n.delay]));
    expect(useCinema.getState()).toMatchObject({ title: false, playAlong: false, target: null });
    mode.dispose();
  });

  it("plays one matching Spanish call and waits for an aligned hand or a direct tap on either side", () => {
    const { mode } = theater();
    const { renderer } = projector();
    const frame = (dt: number) => mode.project(renderer, 844, 390, dt);
    const voice = vi.spyOn(audio, "playPoolCall").mockResolvedValue(true);
    const preload = vi.spyOn(audio, "preload").mockImplementation(() => {});
    const pluck = vi.spyOn(audio, "pluck").mockReturnValue(vi.fn());
    vi.spyOn(audio, "sampleShot").mockReturnValue(undefined);
    const sides = new Set();
    for (const shortcut of [false, true]) {
      mode.start(); frame(0); frame(BEATS.takeReady + 1);
      mode.action("play-along"); frame(BEATS.catchReady);
      const { side } = useCinema.getState().target!.catch!;
      const call = poolCalls[side === -1 ? "left" : "right"];
      sides.add(side);
      expect(preload).toHaveBeenLastCalledWith([call.sample]);
      expect(voice).toHaveBeenLastCalledWith(call.sample, useStore.getState().settings.slowVoice);

      const film = mode["film"]!;
      const frozen = film["lunch"].position.clone();
      const initialPalm = film["hand"].x;
      pluck.mockClear(); voice.mockClear();
      mode.action("aim", String(-side)); frame(3);
      mode.action("sandwich", "catch"); frame(120);
      expect(useCinema.getState().target?.catch).toMatchObject({ aim: -side, ready: false });
      expect(mode["elapsed"]).toBe(BEATS.catchReady);
      expect(voice).not.toHaveBeenCalled();
      expect(pluck).not.toHaveBeenCalled();
      expect(film["lunch"].position.distanceTo(frozen)).toBeLessThan(0.01);
      expect(Math.sign(film["hand"].x - initialPalm)).toBe(-side);
      if (shortcut) mode.action("tap-sandwich", "catch");
      else {
        mode.action("aim", side < 0 ? "left" : "right"); frame(0);
        expect(useCinema.getState().target?.catch).toMatchObject({ aim: -0.75 * side, ready: false });
        mode.action("sandwich", "catch"); frame(0);
        expect(mode["elapsed"]).toBe(BEATS.catchReady);
        mode.action("aim", String(side)); frame(0);
        expect(useCinema.getState().target?.catch?.ready).toBe(true);
        expect(mode["handoff"].weight).toBe(-side);
        frame(1 / FILM_FPS);
        expect(mode["handoff"].weight).not.toBe(-side);
        frame(2 / FILM_FPS);
        expect(mode["handoff"].weight).toBe(side);
        expect(film["hand"].x).toBeCloseTo(frozen.x, 2);
        mode.action("sandwich", "catch");
      }
      frame(0);
      expect(mode["elapsed"]).toBe(BEATS.catchReady + 1 / FILM_FPS);
      expect(mode["handoff"].acknowledged).toBe("catch");
      expect(pluck.mock.calls).toEqual([[PICKUP.hz, PICKUP.length, PICKUP.level]]);
      frame(BEATS.catch - mode["elapsed"]);
      expect(film["hand"].distanceTo(film["lunch"].position)).toBeLessThan(0.001);
      expect(pluck).toHaveBeenCalledTimes(2);
      mode.exit();
    }
    expect(sides).toEqual(new Set([-1, 1]));
  });

  it("frames the planted stance while the hand leads the body into either catch", () => {
    vi.stubGlobal("window", { navigator: { maxTouchPoints: 1 }, screen: { width: 844, height: 390 } });
    const film = new HarborFilm();
    const { renderer } = projector();
    const keeper = film["keeper"];
    const ankles = () => (["shinL", "shinR"] as const).map(joint => {
      const shin = keeper.joint(joint);
      return shin.localToWorld(new THREE.Vector3(0, shin.position.y, 0));
    });
    try {
      for (const side of [-1, 1] as const) {
        const hold = (aim: number, weight: number) => film.pose(BEATS.catchReady, 5, 0, { side, aim, weight });
        hold(0, 0);
        const feet = ankles(), hanging = film["lunch"].position.clone();
        const initialHandX = film["hand"].x, initialHipX = keeper.root.position.x;
        hold(side, 0);
        expect((film["hand"].x - initialHandX) * side).toBeGreaterThan(0.17);
        expect(keeper.root.position.x).toBe(initialHipX);
        hold(side, side);
        expect((keeper.root.position.x - initialHipX) * side).toBeGreaterThan(0.1);
        expect(film["lunch"].position.distanceTo(hanging)).toBeLessThan(0.001);
        expect(Math.abs(film["hand"].x - hanging.x)).toBeLessThan(0.03);
        film.draw(renderer, 844, 390);
        for (const [i, foot] of ankles().entries()) {
          expect(foot.distanceTo(feet[i])).toBeLessThan(0.01);
          expect(foot.clone().project(film["camera"]).y).toBeGreaterThan(-0.96);
        }
        const handoff = { side, aim: side, weight: side, acknowledged: "catch" } as const;
        film.pose(BEATS.catch, 5, 0, handoff);
        const contactY = film["hand"].y;
        const wrist = keeper.joint("foreR").quaternion.clone();
        film.pose(BEATS.catch, 5, 0, { ...handoff, acknowledged: undefined });
        expect(keeper.joint("foreR").quaternion.angleTo(wrist)).toBeCloseTo(0.144, 2);
        film.pose(BEATS.catch + 2 / FILM_FPS, 5, 0, handoff);
        expect(film["hand"].y).toBeLessThan(contactY - 0.025);
      }
    } finally { film.dispose(); }
  });

  it("renders the title, accessible dialog name and helper-language controls", () => {
    useCinema.setState({ title: true, paused: false, rect: filmRect(844, 390) });
    const opening = renderToStaticMarkup(createElement(Cinema));
    expect(opening).toContain('aria-label="Almuerzo al vuelo" lang="es"');
    expect(opening).toContain(lt ? "Nuskridę pietūs" : "Lunch on the Fly");
    expect(opening).toContain(lt ? "Pristabdyti" : "Pause");
    expect(opening).toContain(lt ? "Baigti" : "Exit");
    expect(opening).toContain(lt ? "Žaisti kartu" : "Play along");
    expect(opening).toContain('aria-pressed="false"');
    for (const [id, label] of [["take", "Take the sandwich"], ["catch", "Catch the sandwich"], ["share", "Share the sandwich"]] as const) {
      useCinema.setState({ title: false, playAlong: true, target: { id, x: 195, y: 195 } });
      const target = renderToStaticMarkup(createElement(Cinema));
      expect(target).toContain('aria-pressed="true"');
      expect(target).toContain(`aria-label="${lt ? ({ take: "Paimti sumuštinį", catch: "Pagauti sumuštinį", share: "Pasidalyti sumuštiniu" })[id] : label}"`);
    }
    useCinema.setState({ title: false, paused: true });
    expect(L("karaoke:Tęsti")).toBe(lt ? "Tęsti" : "Resume");
    useStore.setState(({ settings }) => ({ settings: { ...settings, ltNatural: true } }));
    for (const side of [-1, 1] as const) {
      const call = poolCalls[side === -1 ? "left" : "right"];
      useCinema.setState({ paused: false, target: { id: "catch", x: 195, y: 100,
        catch: { side, aim: side, ready: true, travel: 87 } } });
      const receiving = renderToStaticMarkup(createElement(Cinema));
      expect(receiving).toContain('data-npc-caption="true"');
      expect(receiving).toContain('class="npc-caption-target" lang="es"');
      expect(receiving.replace(/<[^>]*>/g, "")).toContain(call.text);
      expect(receiving).toContain(`<small class="street-tr" lang="${lt ? "lt" : "en"}">${lt ? call.lt : call.en}</small>`);
      expect(receiving).toContain('data-aligned="true"');
    }
  });

  it("uses the authored reduced-motion stills and a normal 24 fps clock", async () => {
    const { exposure } = await import("@/game/cinema/program");
    for (const [shot, cut] of SHOTS.entries()) {
      expect(exposure(cut.start + 0.08, true)).toEqual({ shot, time: cut.still });
      expect(exposure(cut.start + 0.08, false)).toEqual({ shot, time: cut.start + 1 / FILM_FPS });
    }
    for (const beat of HANDOFFS) {
      expect(exposure(beat.action, true).time).toBe(beat.after);
    }
  });

  it("keeps the gull's wingtips against the blue sky when it spots lunch", () => {
    const film = new HarborFilm();
    try {
      film.pose(BEATS.spot, 1, 1 / FILM_FPS);
      film.draw(projector().renderer, 1280, 800);
      const camera = film["camera"], scene = film["scene"], wings = film["wings"];
      camera.updateMatrixWorld();
      scene.updateMatrixWorld();
      const actorsAndSet: THREE.Mesh[] = [];
      for (const object of scene.children) if (object !== film["bird"])
        object.traverseVisible(node => { if (node instanceof THREE.Mesh) actorsAndSet.push(node); });
      const ray = new THREE.Raycaster();
      for (const [index, wing] of wings.entries()) {
        const projected = wing.localToWorld(new THREE.Vector3(index ? 1.23 : -1.23, 0.179, -0.18)).project(camera);
        expect(Math.max(Math.abs(projected.x), Math.abs(projected.y))).toBeLessThan(0.9);
        for (const [dx, dy] of [[0, 0], [-0.035, 0], [0.035, 0], [0, -0.035], [0, 0.035]]) {
          ray.setFromCamera(new THREE.Vector2(projected.x + dx, projected.y + dy), camera);
          const hits = ray.intersectObjects(actorsAndSet, false);
          expect(hits, JSON.stringify({ index, dx, dy, hits: hits.map(hit => hit.point.toArray()) })).toHaveLength(0);
        }
      }
    } finally {
      film.dispose();
    }
  });

  it("keeps projected hand and beak contact continuous across adjacent exposures", () => {
    const film = new HarborFilm();
    const { renderer } = projector();
    const rect = filmRect(390, 844);
    try {
      const hand = film["hand"], bill = film["bill"], lunch = film["lunch"];
      for (const [beat, shot] of [[BEATS.theft, 2], [BEATS.catch, 5]]) {
        film.pose(beat - 1 / FILM_FPS, shot, 1 / FILM_FPS);
        film.draw(renderer, 390, 844);
        const before = film.target(rect);
        film.pose(beat, shot, 1 / FILM_FPS);
        film.draw(renderer, 390, 844);
        const current = film.target(rect);
        expect(lunch.position.distanceTo(hand)).toBeLessThan(0.001);
        expect(Math.hypot(before.x - current.x, before.y - current.y)).toBeLessThan(6);
        if (shot === 2) {
          expect(bill.distanceTo(hand)).toBeLessThan(0.001);
          expect(Math.sin(film["bird"].rotation.y)).toBeLessThan(0);
        }
      }
      film.pose(BEATS.emptyHandEnd, 2, 1 / FILM_FPS);
      expect(Math.sin(film["bird"].rotation.y)).toBeGreaterThan(0);
      expect(lunch.position.distanceTo(bill)).toBe(0);
      film.pose(BEATS.share, 7, 1 / FILM_FPS);
      expect(lunch.position.distanceTo(hand)).toBe(0);
      expect(film["otherHalf"].getWorldPosition(new THREE.Vector3()).distanceTo(bill)).toBeLessThan(0.001);
      expect(hand.distanceTo(bill)).toBeGreaterThan(0.45);
    } finally { film.dispose(); }
  });

  it.each([[390, 844], [844, 390], [1280, 800]])("leaves headroom for each wingbeat and keeps the face clear at %ix%i", (width, height) => {
    const touch = Math.min(width, height) < 500;
    vi.stubGlobal("window", { navigator: { maxTouchPoints: +touch }, screen: { width, height } });
    const film = new HarborFilm();
    const { renderer } = projector();
    const camera = film["camera"], point = new THREE.Vector3();
    const bounds = (subject: THREE.Object3D) => {
      const projected = new THREE.Box3();
      subject.updateWorldMatrix(true, true);
      subject.traverseVisible(node => {
        if (!(node instanceof THREE.Mesh)) return;
        const vertices = node.geometry.getAttribute("position");
        for (let i = 0; i < vertices.count; i++) {
          projected.expandByPoint(point.fromBufferAttribute(vertices, i).applyMatrix4(node.matrixWorld).project(camera));
        }
      });
      return projected;
    };
    try {
      for (const side of [-1, 1] as const) {
        for (let exposure = BEATS.title * FILM_FPS; exposure < FILM_SECONDS * FILM_FPS; exposure++) {
          const t = exposure / FILM_FPS;
          const shot = SHOTS.findLastIndex(cut => cut.start <= t);
          film.pose(t, shot, 1 / FILM_FPS, { side, aim: t >= BEATS.catchReady ? side : 0,
            acknowledged: shot === 2 ? "take" : "catch" });
          film.draw(renderer, width, height);
          const gull = bounds(film["bird"]), lunch = bounds(film["lunch"]);
          const at = `${t}, side ${side}`;
          expect(gull.max.y, `wingtip headroom at ${at}`).toBeLessThanOrEqual(0.9);
          expect(Math.max(-gull.min.x, gull.max.x, -gull.min.y), `gull silhouette at ${at}`).toBeLessThan(1);
          expect(Math.max(-lunch.min.x, lunch.max.x, -lunch.min.y, lunch.max.y), `lunch silhouette at ${at}`).toBeLessThan(1);
          if (width < height) expect((lunch.max.x - lunch.min.x) * width / 2, `lunch width at ${at}`).toBeGreaterThanOrEqual(28);
          if (t === BEATS.toss) expect(film["lunch"].position.distanceTo(film["bill"])).toBeLessThan(0.001);
          if (t === BEATS.catchReady) {
            const rect = filmRect(width, height);
            const hit = film.target(rect);
            expect(Math.min(hit.x, hit.y, rect.width - hit.x, rect.height - hit.y)).toBeGreaterThanOrEqual(30);
          }
          if (shot !== 5) continue;
          for (const [dx, dy] of [[-0.1, 0.05], [0.1, 0.05], [0, 0.13], [0, -0.12]]) {
            const face = film["keeper"].headJoint.localToWorld(point.set(dx, dy, 0.2)).project(camera);
            for (const { min, max } of [gull, lunch]) {
              expect(face.x >= min.x && face.x <= max.x && face.y >= min.y && face.y <= max.y, `face clear at ${at}`).toBe(false);
            }
          }
        }
      }
    } finally { film.dispose(); }
  });

  it("frames the cast in portrait and holds the tower fixed during close shots", () => {
    vi.stubGlobal("window", { navigator: { maxTouchPoints: 1 }, screen: { width: 390, height: 844 } });
    const film = new HarborFilm();
    const { renderer, render, setViewport } = projector();
    const camera = film["camera"];
    const rect = filmRect(390, 844);
    const inside = (point: THREE.Vector3) => {
      const { x, y } = point.clone().project(camera);
      return Math.abs(x) < 1 && Math.abs(y) < 1;
    };
    const times = [BEATS.spot, BEATS.takeReady, BEATS.theft, BEATS.emptyHand, BEATS.emptyHandEnd,
      ...BEATS.hurdleLandings, BEATS.skid, BEATS.catchReady, BEATS.catch, BEATS.perch, BEATS.share];
    const theftOffsets = new Set<number>();
    try {
      for (const time of times) {
        const shot = SHOTS.findLastIndex(cut => time >= cut.start);
        film.pose(time, shot, 1 / FILM_FPS);
        film.draw(renderer, 390, 844);
        const keeper = film["keeper"];
        expect(inside(keeper.headJoint.getWorldPosition(new THREE.Vector3())), `keeper at ${time}`).toBe(true);
        expect(inside(film["lunch"].position), `lunch at ${time}`).toBe(true);
        expect(inside(film["bill"]), `gull at ${time}`).toBe(true);
        if (shot === 2) theftOffsets.add(film["towerOffset"]);
        if (time === BEATS.spot) {
          for (const y of [-0.82, 3.34]) expect(inside(new THREE.Vector3(2.4 + film["towerOffset"], y, -15))).toBe(true);
        }
        if (time === BEATS.theft || time === BEATS.share) {
          const box = new THREE.Box3().setFromObject(film["half"], true);
          expect((box.max.project(camera).x - box.min.project(camera).x) * rect.width / 2).toBeGreaterThanOrEqual(28);
        }
        expect(setViewport.mock.calls.at(-2)).toEqual([rect.left, rect.bottom, rect.width, rect.height]);
      }
      expect(theftOffsets.size).toBe(1);
      expect(render).toHaveBeenCalledTimes(times.length);
      for (const [w, h] of [[844, 390], [1280, 800]]) {
        film.draw(renderer, w, h);
        const frame = filmRect(w, h);
        expect(setViewport.mock.calls.at(-2)).toEqual([frame.left, frame.bottom, frame.width, frame.height]);
        expect(frame.top + frame.height + frame.bottom).toBe(h);
        expect(frame.bottom - 10).toBeGreaterThanOrEqual(44);
      }
    } finally { film.dispose(); }
  });

  it.each([[BEATS.spot, 1, 1280, 800], [SHOTS[3].still, 3, 1280, 800],
    [BEATS.spot, 1, 390, 844], [SHOTS[3].still, 3, 390, 844], [BEATS.theft, 2, 390, 844],
    [BEATS.catchReady, 5, 390, 844], [BEATS.share, 7, 390, 844]])(
    "stays in the film draw budget at %i seconds, shot %i, %i × %i", (time, shot, width, height) => {
    const film = new HarborFilm();
    try {
      film.pose(time, shot, 1 / 24);
      film.draw(projector().renderer, width, height);
      const camera = film["camera"], scene = film["scene"];
      camera.updateMatrixWorld();
      scene.updateMatrixWorld();
      const view = new THREE.Frustum().setFromProjectionMatrix(
        new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      let calls = 0, triangles = 0;
      scene.traverseVisible(object => {
        if (!(object instanceof THREE.Mesh) || (object.frustumCulled && !view.intersectsObject(object))) return;
        calls += Array.isArray(object.material) ? object.geometry.groups.length : 1;
        triangles += (object.geometry.index?.count ?? object.geometry.getAttribute("position").count) / 3;
      });
      expect(film["crates"].visible).toBe(shot === 3);
      expect(calls).toBeLessThanOrEqual(9);
      expect(triangles).toBeLessThan(8000);
    } finally {
      film.dispose();
    }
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

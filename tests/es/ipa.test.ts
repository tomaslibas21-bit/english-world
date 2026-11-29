// Spanish IPA (src/editions/es/convo/ipa.ts): every Spanish unit of every conversation's lines and hints (the game's
// cards are made of these) has a transcription, in each of the three Spanishes, and the rules give the sounds each
// Spanish has.
import { describe, expect, it } from "vitest";
import { SITUATIONS, SITUATION_BY_ID } from "@/content/situations";
import { GLOBAL_LINES } from "@/content/global";
import { setVariety } from "@/convo/compose";
import { ipaForUnit } from "@/convo/ipa";
import { resolveTarget } from "@/convo/target";
import { eveningHints, eveningLines } from "../../src/editions/es/content/situations/s84/words";
import type { SentSrc } from "@/content/types";

const choose = (s: string) => s.replace(/\{(?:m|sm|u):([^|{}]*)\|(?:f|sf|t):[^{}]*\}/g, "$1");
const textOf = (u: string) => u.replace(/\{[^{}]*\}/g, " ").trim();

function sentences(): SentSrc[] {
  const out: SentSrc[] = [];
  const add = (s?: SentSrc) => { if (s?.en) { out.push(s); if (s.neutral) out.push(s.neutral as SentSrc); if (s.spain) out.push(s.spain as SentSrc); } };
  for (const sit of SITUATIONS) {
    for (const list of Object.values(sit.lines)) list.forEach(add);
    for (const g of Object.values(sit.hints)) g.items.forEach((it) => add(it.s));
  }
  for (const list of Object.values(GLOBAL_LINES)) list.forEach(add);
  return out;
}

describe("Spanish IPA", () => {
  it("every Spanish unit of every line and hint has one, in every Spanish", () => {
    const all = sentences();
    expect(all.length).toBeGreaterThan(10000);
    const empty: string[] = [];
    for (const v of ["default", "neutral", "spain"] as const) {
      setVariety(v);
      for (const s of all) for (const u of choose(s.en).split(" | ")) {
        const t = textOf(u);
        if (/[\p{L}\d]/u.test(t) && !ipaForUnit(t)) empty.push(`${v}: "${u}" in ${s.en}`);
      }
    }
    setVariety("default");
    expect(empty.slice(0, 20)).toEqual([]);
  });

  it("transcribes each word of the new date, including both genders and all accent sets", () => {
    const texts = [...Object.values(eveningLines).flat(), ...Object.values(eveningHints).flatMap((g) => g.items.map((i) => i.s))];
    const { dish, dessert } = SITUATION_BY_ID["s84-date"].entities!;
    const menu = [...dish, ...dessert].flatMap((e) => [e.en, e.attrs?.spain].filter(Boolean));
    for (const v of ["default", "neutral", "spain"] as const) {
      setVariety(v);
      const words = new Set(menu.flatMap((text) => text.match(/\p{L}+/gu) ?? []));
      for (const line of texts) {
        const s = v === "spain" ? line.spain ?? line.neutral ?? line : v === "neutral" ? line.neutral ?? line : line;
        for (const player of ["m", "f"] as const) for (const speaker of ["m", "f"] as const) {
          const shown = resolveTarget(s.en, { player, speaker, formal: false }).replace(/\{[^{}]+\}/g, "");
          for (const word of shown.match(/\p{L}+/gu) ?? []) words.add(word);
        }
      }
      expect([...words].filter((w) => !ipaForUnit(w)), v).toEqual([]);
    }
    setVariety("default");
  });

  it("follows the chosen Spanish: seseo, distinción, yeísmo, México's x, Mayan x", () => {
    expect(ipaForUnit("latte")).toBe("ˈlate");
    setVariety("default");
    expect(ipaForUnit("cerveza")).toBe("seɾˈbesa");
    expect(ipaForUnit("calle")).toBe("ˈkaʝe");
    expect(ipaForUnit("México")).toBe("ˈmexiko");
    expect(ipaForUnit("Xcacel")).toBe("ʃkaˈsel");
    expect(ipaForUnit("¿Me puede dar")).toBe("me ˈpwede daɾ");
    expect(ipaForUnit("H, M, Z.")).toBe("ˈatʃe ˈeme ˈseta");
    expect(ipaForUnit("$85")).toBe("oˈtʃenta i ˈsinko ˈpesos");
    // the parent's spot check (13 Nov): sc in seseo, stress by the spelling (-z), a final -y after a consonant
    const seseo: Record<string, string> = {
      trescientos: "tɾeˈsjentos", piscina: "piˈsina", descenso: "deˈsenso", ascensor: "asenˈsoɾ", excelente: "ekseˈlente",
      Jerez: "xeˈɾes", feliz: "feˈlis", arroz: "aˈros", capaz: "kaˈpas", nariz: "naˈɾis", actriz: "akˈtɾis",
      whisky: "ˈwiski", rugby: "ˈruɡbi", sexy: "ˈseksi", jersey: "xeɾˈsei̯", penalty: "peˈnalti", estoy: "esˈtoi̯",
    };
    for (const [w, ipa] of Object.entries(seseo)) expect(ipaForUnit(w), w).toBe(ipa);
    setVariety("spain");
    const spain: Record<string, string> = {
      trescientos: "tɾesˈθjentos", piscina: "pisˈθina", Jerez: "xeˈɾeθ", feliz: "feˈliθ", arroz: "aˈroθ", whisky: "ˈwiski",
    };
    for (const [w, ipa] of Object.entries(spain)) expect(ipaForUnit(w), w).toBe(ipa);
    expect(ipaForUnit("cerveza")).toBe("θeɾˈbeθa");
    expect(ipaForUnit("gracias")).toBe("ˈɡɾaθjas");
    setVariety("default");
  });
});

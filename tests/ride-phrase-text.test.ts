import { describe, expect, it } from "vitest";
import { ridePhraseParts, ridePhraseText } from "../src/game/road/ridePhraseText";

describe("ride phrase text (owner, 14 Dec 2026: capital first letter, no punctuation after)", () => {
  it("drops the punctuation at the end and keeps a question or exclamation", () => {
    expect(ridePhraseText("el día está gris, el aire frío.")).toBe("El día está gris, el aire frío");
    expect(ridePhraseText("Diena pilka, oras šaltas.")).toBe("Diena pilka, oras šaltas");
    expect(ridePhraseText("y luego…")).toBe("Y luego");
    expect(ridePhraseText("Bueno, pues; ")).toBe("Bueno, pues");
    expect(ridePhraseText("¿Y tú...?")).toBe("¿Y tú...?");
    expect(ridePhraseText("¡qué bien!")).toBe("¡Qué bien!");
    expect(ridePhraseText("La llamaban «lluvia de peces».")).toBe("La llamaban «lluvia de peces»");
  });

  it("leaves text without letters as written", () => {
    expect(ridePhraseText("...")).toBe("...");
    expect(ridePhraseText("3.")).toBe("3");
  });

  it("trims only the last part of a timed or interlinear phrase and capitalizes only the first", () => {
    expect(ridePhraseParts(["el", "día", "está", "gris,", "el", "aire", "frío."])).toEqual(["El", "día", "está", "gris,", "el", "aire", "frío"]);
    expect(ridePhraseParts(["Lazaras,", "vargšas berniukas,"])).toEqual(["Lazaras,", "vargšas berniukas"]);
    expect(ridePhraseParts(["—", "metas", "liepa."])).toEqual(["—", "Metas", "liepa"]);
    expect(ridePhraseParts(["liepa.", "—"])).toEqual(["Liepa", "—"]);
  });
});

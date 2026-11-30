// The added-word rule as Puerto Colibrí's voice check applies it (tools/es-voices/voice-batch-es.ts addedInto: Whisper's
// hearing and Parakeet's pieces; b31, 28 Nov 2026).
import { describe, expect, it } from "vitest";
import { addedInto } from "../../tools/es-voices/voice-batch-es";

describe("Puerto Colibrí's check: words the voice added", () => {
  it("marks „¡Órale!“ for „¡Hola!“ and an „Ay“ before the line, though both score well", () => {
    expect(addedInto("¡Hola! Bienvenido a La Ola. ¿Qué buscas?", "¡Órale! Bienvenido a la ola. ¿Qué buscas?", ["Órale. Bienvenido a la ola. ¿qué buscas?"])).toBe("orale");
    expect(addedInto("¿El sábado? Perdón, no puedo, ya tengo planes.", "¿El sábado? Ay, perdón, no puedo. Ya tengo planes.",
      ["¿ el sábado? ay, perdón, no puedo, ya tengo planes."])).toBe("ay");
  });
  it("leaves sound-alikes, the line's own interjections and one recognizer alone", () => {
    expect(addedInto("¿A cómo está el limón?", "Ah, ¿cómo está el limón?", ["Ah, ¿cómo está el limón?"])).toBe("");
    expect(addedInto("¡Ah, Croacia!", "Oh, Croacia.", ["Oh, Croacia."])).toBe("");
    expect(addedInto("Le puedo bajar a setenta y seis mil doscientos cincuenta pesos. Me duele, pero bueno.",
      "Le puedo bajar a $76,250 pesos. Ay, me duele, pero bueno.", ["Le puedo bajar a setenta y seis mil doscientos cincuenta pesos. Me duele, pero bueno."])).toBe("");
  });
});

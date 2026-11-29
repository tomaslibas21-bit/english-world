// The added-word rule of both voice checks (tools/voice-pieces.ts addedWords / addedByBoth; b31, 28 Nov 2026): Gemini
// sometimes puts an interjection or a filler into a line („¡Órale! Bienvenido a La Ola.“ for „¡Hola! Bienvenido a La
// Ola.“, "Oh, no problem." for "No problem!"). The cases are real clips with what Whisper and Parakeet heard.
import { describe, expect, it } from "vitest";
import { addedByBoth, addedWords, soundAlike } from "../tools/voice-pieces";

describe("words a voice added (Spanish)", () => {
  it("finds an interjection put in place of the line's greeting", () => {
    const said = "¡Hola! Bienvenido a La Ola. ¿Qué buscas?";
    expect(addedWords(said, "¡Órale! Bienvenido a la ola. ¿Qué buscas?", "es")).toEqual(["orale"]);
    expect(addedByBoth(said, "¡Órale! Bienvenido a la ola. ¿Qué buscas?", ["Órale. Bienvenido a la ola. ¿qué buscas?"], "es")).toEqual(["orale"]);
  });
  it("finds an interjection added before or inside the line, whatever the score", () => {
    expect(addedByBoth("¡A mí también! Y aquí hay mucha ropa para la playa.", "Ay, a mí también. Y aquí hay mucha ropa para la playa.",
      ["Ay, a mí también. y aquí hay mucha ropa para la playa."], "es")).toEqual(["ay"]);
    expect(addedByBoth("¿Tres pulgadas? Son como ocho centímetros.", "¿Tres pulgadas? Uy, son como ocho centímetros.",
      ["¿Tres pulgadas? Uy, son como ocho centímetros."], "es")).toEqual(["uy"]);
    expect(addedByBoth("Trátelo bien. Le encanta la carretera de la costa.", "Trátelo bien, ¿eh? Le encanta la carretera de la costa.",
      ["Trátelo bien, ¿eh? Le encanta la carretera de la costa."], "es")).toEqual(["eh"]);
    // one "¡Órale!" more than the line's own
    expect(addedWords("¡Ah, instructora de yoga! Ha de ser interesante.", "¡Ah! ¿Instructora de yoga? ¡Órale! ¡Ha de ser interesante!", "es")).toEqual(["orale"]);
  });
  it("needs both recognizers", () => {
    // Whisper alone: "Le puedo bajar a $76,250 pesos. Ay, me duele…" (Parakeet heard the line)
    const said = "Le puedo bajar a setenta y seis mil doscientos cincuenta pesos. Me duele, pero bueno.";
    expect(addedByBoth(said, "Le puedo bajar a $76,250 pesos. Ay, me duele, pero bueno.", [said], "es")).toEqual([]);
    // Parakeet alone
    expect(addedByBoth("Está bien, no hay problema.", "Está bien, no hay problema.", ["Ja. está bien, no hay problema."], "es")).toEqual([]);
    // the same sound written two ways counts
    expect(addedByBoth("Sí. Hoy el sol trabaja más que yo.", "Uff, sí. Hoy el sol trabaja más que yo.", ["Uh, sí. Hoy el sol trabaja más que yo."], "es")).toEqual(["uf"]);
  });
  it("leaves a line's own word written as an interjection alone", () => {
    // the preposition „a“ sounds like „ah“, „hoy“ like „uy“, „Buen intento“ runs into „Bueno, intento“
    expect(addedWords("¿A cómo está la papaya?", "Ah, ¿cómo está la papaya?", "es")).toEqual([]);
    expect(addedWords("Hoy, el tikin xic: el pescado está muy fresco.", "Uy, el tiquinchic. El pescado está muy fresco.", "es")).toEqual([]);
    expect(addedWords("Buen intento. Pero de setenta y cinco mil pesos no bajo.", "Bueno, intento, pero de $75,000 pesos no bajo.", "es")).toEqual([]);
    expect(addedWords("¡Mire mi papalote rojo!", "¡Mira, mi papalote rojo!", "es")).toEqual([]);
    // the doctor's "say aaa": the line is the sound
    expect(addedWords("Aaa.", "Ah...", "es")).toEqual([]);
  });
  it("leaves an interjection written as another alone, and the line's own interjections", () => {
    expect(addedWords("¡Ah, Croacia!", "Oh, Croacia.", "es")).toEqual([]);
    expect(addedWords("¡Ay, perdón! Hoy se nos acabó la leche de avena.", "Ay, perdón, se nos acabó la leche de avena.", "es")).toEqual([]);
    expect(addedWords("¡Ja! ¡Sí! Dejémoslo por hoy.", "Ja, sí, dejémoslo por hoy.", "es")).toEqual([]);
  });
  it("lets no number word written in digits explain an interjection away", () => {
    // a new take of 28 Nov: Whisper wrote the prices in digits, so "cincuenta y siete" was "missing" and its "y" passed for the "uy"
    const said = "¿Cincuenta y siete mil quinientos pesos? Yo pensaba más bien en setenta y dos mil quinientos pesos.";
    expect(addedByBoth(said, "¿57,500 pesos? ¡Uy! Yo pensaba más bien en 72,500 pesos.", ["Cincuenta y siete mil quinientos pesos. Uy, yo pensaba más bien en setenta y dos mil quinientos pesos."], "es")).toEqual(["uy"]);
  });
  it("counts a word heard more often than the line says it", () => {
    expect(addedWords("Ay, ¿y eso?", "Ay, ay, ¿y eso?", "es")).toEqual(["ay"]);
    expect(addedWords("Pues sí.", "Pues sí.", "es")).toEqual([]);
  });
});

describe("words a voice added (English)", () => {
  it("finds an interjection or filler the line doesn't have", () => {
    expect(addedByBoth("No problem!", "Oh, no problem.", ["Oh no problem."], "en")).toEqual(["oh"]);
    expect(addedByBoth("And what do you need from me?", "Um, what do you need from me?", ["Um what do you need from me?"], "en")).toEqual(["um"]);
    expect(addedByBoth("Do you want your receipt?", "Hey, do you want your receipt?", ["Hey, do you want your receipt?"], "en")).toEqual(["hey"]);
  });
  it("writes okay and OK, ooh and oh, all right and alright one way", () => {
    expect(addedWords("Okay, see you then.", "OK, see you then.", "en")).toEqual([]);
    expect(addedWords("Ooh, nice!", "Oh, nice!", "en")).toEqual([]);
    expect(addedWords("All right, let's go.", "Alright, let's go.", "en")).toEqual([]);
  });
  it("leaves the article heard as uh, and an interjection written as another, alone", () => {
    expect(addedWords("A green tea, please.", "Uh, green tea, please.", "en")).toEqual([]);
    expect(addedWords("Aw, you're welcome!", "Oh, you're welcome.", "en")).toEqual([]);
    expect(addedWords("Sorry, vegetables?", "So, vegetables?", "en")).toEqual([]);
  });
  it("needs both recognizers: Whisper's echo of a short window is no added word", () => {
    const said = "About ninety-two dollars in cash. Okay.";
    expect(addedWords(said, "About $92 in cash. Okay. Okay.", "en")).toEqual(["ok"]);
    expect(addedByBoth(said, "About $92 in cash. Okay. Okay.", ["About ninety two dollars in cash. Okay."], "en")).toEqual([]);
  });
});

describe("sound-alike words", () => {
  it("are one beginning the other, or a letter apart without a silent h", () => {
    expect(soundAlike("a", "ah")).toBe(true);
    expect(soundAlike("hoy", "uy")).toBe(true);
    expect(soundAlike("mire", "mira")).toBe(true);
    expect(soundAlike("buen", "bueno")).toBe(true);
    expect(soundAlike("hola", "orale")).toBe(false);
    expect(soundAlike("no", "oh")).toBe(false);
  });
});

import { expect, it } from "vitest";
import { script } from "@/game/cinema/speech";

it("loads the Lithuanian surf lesson even on a first visit to the museum", async () => {
  const film = await script();
  expect(film[0].sentence.units.map(u => u.lt)).toEqual(["Kokios", "lentos", "nori?"]);
  expect(film.map(l => l.sentence.nat)).toEqual([
    "Kokios lentos nori?", "Būtent ta!", "Pabandom bangą?", "Ši per maža.", "Štai ji ateina!",
    "Dar kartą?", "Irkluok, irkluok, irkluok!", "Dar kartą?", "Dabar! Stokis!", "Viskas gerai?", "Va ši!", "Dar kartą?",
  ]);
});

// "Say it" (batch 5, item 6; words by Claude, 23 Nov 2026): an optional microphone in the recognition-only mini-games
// (the road, open water, the pool hall's listening turn, Lotería, Go Fish). Saying the right word or phrase gives a
// small bonus (+1, a sparkle); a miss costs nothing, and tapping works as before.
export const SAY_IT_UI = {
  mic: "Pasakyti garsiai",
  micStop: "Nebeklausyti",
  hit: "Puikiai pasakyta! +1",
  miss: "Beveik! Galite pabandyti dar kartą.",
  stat: "Pasakyta garsiai",
  tip: "Pasakykite garsiai – gausite +1",
} as const;

export const GATE_SAY_IT_MESSAGES = { ...SAY_IT_UI, tip: "Pasakyk: +1" } as const;

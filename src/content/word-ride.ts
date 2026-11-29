import { learnerLang } from "./gym";

const touchWords = {
  lt: { faster: "Greičiau", seaHint: ["↑ Greičiau", "↓ Į krantą"] },
  en: { faster: "Faster", seaHint: ["↑ Faster", "↓ Back to shore"] },
} as const;

export const WORD_RIDE_TOUCH = touchWords[learnerLang === "lt" ? "lt" : "en"];

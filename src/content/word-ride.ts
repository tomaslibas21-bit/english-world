import { learnerLang } from "./gym";

const touchWords = {
  lt: { faster: "Laikyk, kad greitėtum", seaHint: ["Laikyk ↑, kad greitėtum", "↓ Į krantą"] },
  en: { faster: "Hold to speed up", seaHint: ["Hold ↑ to speed up", "↓ Back to shore"] },
} as const;

export const WORD_RIDE_TOUCH = touchWords[learnerLang === "lt" ? "lt" : "en"];

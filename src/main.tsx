import { createRoot } from "react-dom/client";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/nunito/900.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/500.css";
import "@fontsource/eb-garamond/600.css";
import "@fontsource/eb-garamond/600-italic.css";
import "@fontsource/gentium-book-plus/400.css";
import "./ui/styles.css";
import { App } from "./ui/App";
import { initVariety } from "./state/variety";
import { selectedStyle } from "./game/worldStyles";
import { bePatient } from "./game/startupTask";
import { useStore } from "./state/store";

// the Spanish edition: Mexican or neutral Spanish, as the learner chose (nothing in the English edition)
initVariety();
const root = document.getElementById("root")!;
// (trial builds only: the title page in the clothes of the "cinematic" world style; the loading picture stays until they are there)
const cinematic = (import.meta.env.DEV || import.meta.env.VITE_WORLD_STYLES === "1") && selectedStyle(useStore.getState().settings.worldStyle) === "cinematic";
if (cinematic) bePatient(60000);
const dressed = cinematic
  ? import("./game/real/ui/title").then((m) => m.dressTitle()).catch((e) => console.warn("cinematic title", e)) : null;
if ((import.meta.env.DEV || import.meta.env.VITE_BOOK_REVIEW === "1") &&
    new URLSearchParams(location.search).get("bookHarness") === "1") {
  void import("./radio/bookHarness").then(({ mountBookHarness }) => mountBookHarness(root));
} else if (import.meta.env.DEV && new URLSearchParams(location.search).get("karaokeHarness") === "1") {
  void import("./dev/KaraokeHarness").then(({ KaraokeHarness }) => createRoot(root).render(<KaraokeHarness />));
} else if (dressed) void dressed.then(() => createRoot(root).render(<App />));
else createRoot(root).render(<App />);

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

const root = document.getElementById("root")!;
const params = new URLSearchParams(location.search);
if ((import.meta.env.DEV || import.meta.env.VITE_BOOK_REVIEW === "1") &&
    params.get("bookHarness") === "1") {
  void import("./radio/bookHarness").then(({ mountBookHarness }) => mountBookHarness(root));
} else if (import.meta.env.DEV && params.get("karaokeHarness") === "1") {
  void import("./dev/KaraokeHarness").then(({ KaraokeHarness }) => createRoot(root).render(<KaraokeHarness />));
} else createRoot(root).render(<App />);

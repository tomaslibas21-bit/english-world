// The title page in the realistic look: the same page, words, fields and order (src/ui/Title.tsx), on dark glass before pictures of the town. It is
// put on before the page is first drawn (src/main.tsx, only where the look is chosen; nothing of it is loaded otherwise). When one starts, the
// pictures stay: through the short wait for the game's code, then into the look's own waiting pictures (../veil.ts), then the flight begins behind them.
import "./look.css";
import "./title.css";
import { useStore } from "../../../state/store";
import { forgetTown, townAhead } from "../town/ahead";
import { FlightFilm, askFlight } from "../flight";
import { ahead } from "./ahead";
import { letters } from "./letters";
import { Pictures, pictureAt, title } from "./pictures";

export function dressTitle() {
  if (new URLSearchParams(location.search).get("ui") === "old") return; // (to compare)
  const root = document.documentElement, at = `${import.meta.env.BASE_URL}real/`, coarse = matchMedia("(pointer: coarse)").matches, woman = () => useStore.getState().progress.profile?.gender === "f"; letters(at); root.dataset.look = "film"; root.dataset.title = "";
  const rest = [pictureAt(at, "square"), () => pictureAt(at, "avenue", woman()), pictureAt(at, "cafe")], P = new Pictures([pictureAt(at, "sea"), ...(coarse ? [] : rest)]); title.pictures = P; document.body.prepend(P.el); // (a phone gets one picture until it starts, 65 KB)
  /* (the first visit opens with a flight over the town: as a film it can begin with "Start". Not for somebody a link leads elsewhere, nor for who wants less motion: as Game.ts, `wantsFlight`) */ const flies = () => !coarse && useStore.getState().settings.play === "town" && !useStore.getState().progress.place && !matchMedia("(prefers-reduced-motion: reduce)").matches && !/[?&](sit|billiards|barista|go)=/.test(location.search); if (flies()) void askFlight(at);
  const page = document.getElementById("root")!, enough = ahead(at, coarse); let seen = false;
  const watch = new MutationObserver((all) => {
    const left = all.flatMap((m) => [...m.removedNodes]).find((n): n is HTMLElement => n instanceof HTMLElement && n.matches(".ts")), here = page.querySelector(".ts"); if (here) { seen = true; return; }
    if (!left && seen) return; if (left) { if (flies()) { title.film = new FlightFilm(askFlight(at)); P.el.after(title.film.el); } enough(); left.inert = true; left.classList.add("leaving"); document.body.append(left); setTimeout(() => left.remove(), 700); } // (the page goes out softly over what comes)
    if (useStore.getState().settings.play === "light") { enough(); forgetTown(); off(); return; } /* (no town there: that mode has its own clothes) */ if (page.querySelector(".ew-loading, .stage")) { enough(); townAhead(coarse ? "phone" : "pc"); /* (whoever came without a title page, or was quicker than it) */ if (coarse) P.more(rest.slice(0, 1)); watch.disconnect(); }
  });
  const off = () => { watch.disconnect(); delete root.dataset.title; delete root.dataset.look; const p = title.pictures; title.pictures = null; p?.dispose(); title.film?.dispose(); title.film = null; };
  watch.observe(page, { childList: true, subtree: true });
}

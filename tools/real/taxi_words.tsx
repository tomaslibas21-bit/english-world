// The taxi overlay by itself, one turn and one reply at a time. Use with taxi_words.mjs.
// Serve the Spanish game with Vite. Replace its entry point in the test browser only.
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/nunito/900.css";
import "../../src/ui/styles.css";
import "../../src/ui/sceneStory.css";
import "../../src/ui/light.css";
import "../../src/ui/townPhone.css";
import { TaxiOverlay } from "../../src/ui/Taxi";
import { useTaxi } from "../../src/game/taxi/store";
import { conversationLine } from "../../src/game/kit/lines";
import { TAXI_LINES } from "../../src/content/taxi-lines";
import { TAXI_CONVERSATION, TAXI_ROUTES } from "../../src/content/taxi";
const root = createRoot(document.getElementById("root")!);
const { situation, npc } = TAXI_CONVERSATION;
const decisions = TAXI_ROUTES.flatMap(r => r.decisions);
const words = Object.keys(TAXI_LINES).map(key => {
  const reply = key.includes("_a_");
  const sentence = conversationLine(situation, npc, key, TAXI_LINES, reply)!;
  return { key, sentence, reply, action: decisions.find(d => d.key === key)?.action ?? null };
});
Object.assign(window, {
  words: words.map(l => [l.key,l.sentence.say]),
  show(key: string) {
    const { sentence, reply, action } = words.find(l => l.key === key)!;
    const line = { key, sentence };
    flushSync(() => {
      useTaxi.setState({ action, line: reply ? null : line, choices: reply ? [line] : [], total: 6, replay: true });
      root.render(<div className={innerWidth < 1000 ? "hud mode-hud has-touch" : "hud mode-hud"}><TaxiOverlay touch={innerWidth < 1000} /></div>);
    });
  },
});

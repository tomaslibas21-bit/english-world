import { adSentence } from "../content/ads";
import type { Ad } from "../content/ads/types";
import { useStore } from "../state/store";
import { Interlinear } from "./Interlinear";
import { HL, L } from "./i18n";
import "./radio.css";
import "./ads.css";

export default function TruckSubtitle({ ad, line, open }: { ad: Ad; line: number; open: () => void }) {
  const { ipa, ltNatural } = useStore((state) => state.settings);
  const text = [ad.headline, ...ad.lines][line];
  if (!text) return null;
  return <div className="radio-strip truck-ad-strip">
    <button type="button" onClick={open} className="radio-card truck-ad-caption" aria-label={L("Skaityti")} lang={HL}>
      <span className="radio-words">
        <Interlinear s={adSentence(text)} lt ipa={ipa} nat={ltNatural} mexican interactive={false} />
      </span>
    </button>
  </div>;
}

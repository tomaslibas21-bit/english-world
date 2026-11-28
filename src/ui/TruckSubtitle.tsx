import { adSentence } from "../content/ads";
import { useStore, type HudState } from "../state/store";
import { Interlinear } from "./Interlinear";
import { L } from "./i18n";
import { Icon } from "./icons";
import { PhraseSave } from "./kit/PhraseSave";
import { PassingLineTap, usePassingLine } from "./PassingLineTap";
import "./radio.css";
import "./ads.css";

export default function TruckSubtitle({ ad, line, passing, open }: NonNullable<HudState["truckAd"]>) {
  const { ipa, ltNatural } = useStore((state) => state.settings);
  usePassingLine(passing);
  const text = [ad.headline, ...ad.lines][line];
  if (!text) return null;
  const sentence = adSentence(text);
  return <div className="radio-strip truck-ad-strip">
    <div className="radio-card truck-ad-caption">
      <PassingLineTap line={passing} className="radio-words truck-ad-text">
        <Interlinear s={sentence} lt ipa={ipa} nat={ltNatural || passing.pinned} mexican interactive={false} />
      </PassingLineTap>
      <PhraseSave sentence={sentence} situationId="street" sourceLabel={ad.sponsor} />
      <button type="button" className="truck-ad-open" onClick={open} aria-label={L("Skaityti")} title={L("Skaityti")}><Icon name="bookOpen" size={19} /></button>
    </div>
  </div>;
}

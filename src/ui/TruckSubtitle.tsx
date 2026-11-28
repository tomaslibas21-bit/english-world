import { adSentence } from "../content/ads";
import { type HudState } from "../state/store";
import { useNpcCaption } from "../game/kit/npcCaption";
import { InlineNpcCaption } from "./kit/InlineNpcCaption";
import { L } from "./i18n";
import { Icon } from "./icons";
import "./radio.css";
import "./ads.css";

export default function TruckSubtitle({ ad, line, passing, open }: NonNullable<HudState["truckAd"]>) {
  const active = useNpcCaption((state) => {
    const caption = state.caption?.line;
    return caption?.key.startsWith(ad.id + ":") ? caption : undefined;
  });
  const text = [ad.headline, ...ad.lines][line];
  if (!text) return null;
  const sentence = adSentence(text);
  return <div className="radio-strip truck-ad-strip">
    <div className="radio-card truck-ad-caption">
      <InlineNpcCaption key={active?.key ?? line} line={active ?? {
        key: `${ad.id}:${line}`, sentence, situationId: "street", sourceLabel: ad.sponsor,
      }} />
      <button type="button" className="truck-ad-open" onClick={open} aria-label={L("Skaityti")} title={L("Skaityti")}><Icon name="bookOpen" size={19} /></button>
    </div>
  </div>;
}

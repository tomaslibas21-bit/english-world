import { STREET_CHATTER as ES_CHATTER, STREET_MOMENTS as ES_MOMENTS } from "@/content/street";
import { localizeStreetRegions, streetLearnerContent } from "../../es/learner/street";
import { applyLearner } from "../tables/loaded";
import regionalGlosses from "../tables/street-regional.json";
import table from "../tables/street.json";

export const STREET_CHATTER = structuredClone(ES_CHATTER);
export const STREET_MOMENTS = structuredClone(ES_MOMENTS);

const content = streetLearnerContent(STREET_MOMENTS, STREET_CHATTER);
applyLearner(content, table);
localizeStreetRegions(content, regionalGlosses);

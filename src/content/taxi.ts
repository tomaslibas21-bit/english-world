import { TAXI } from "../game/world/layout";
import { TAXI_CRUISE, TAXI_REVERSE, type TaxiRoute } from "../game/taxi/route";

export const TAXI_CONVERSATION = { situation: "s66-taxi", npc: "vinnie" };
export const TAXI_CAR = { ...TAXI, id: "taxi", speedLimit: TAXI_CRUISE, reverseLimit: TAXI_REVERSE };

export const TAXI_ROUTES: TaxiRoute[] = [];

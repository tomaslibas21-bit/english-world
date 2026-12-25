// The western road ends at the edge of Maple Harbor. The meadow and woods
// belong to the town stage. Leave them in place when the player comes near.
import { THEME } from "@/game/world/theme";
import { Out as Outing } from "@/game/real/west/hook";

export class Out extends Outing {
  near(x:number,z:number) {
    if(THEME.cenote?.walk || THEME.ruins?.walk) super.near(x,z);
  }
  is(x:number,z:number) {
    return THEME.cenote?.walk || THEME.ruins?.walk ? super.is(x,z) : false;
  }
}

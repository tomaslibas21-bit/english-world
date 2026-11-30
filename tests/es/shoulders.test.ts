import { it, vi } from "vitest";
import { Group } from "three";
import { NPCS } from "../../src/content/npcs";
import { Character } from "../../src/game/characters/Character";
import { DealArm, dealPoseAt, poseCallerCard } from "../../src/game/loteria/dealPose";
import { BETO_DEAL_Z, BETO_STAGE_YAW } from "../../src/game/loteria/framing";
import { BETOS_STAND, CALLER_CARD } from "../../src/game/loteria/location";
import { shoulderProbe } from "../shoulders.test";

function checkDeal(still: boolean, phase: number) {
  const beto = new Character(NPCS.beto.look);
  beto.fidgets = false;
  beto.root.position.set(BETOS_STAND.x, 0, BETO_DEAL_Z);
  beto.root.rotation.y = BETO_STAGE_YAW;
  const deal = new DealArm();
  const holder = new Group();
  const home = holder.position.set(CALLER_CARD.x, CALLER_CARD.y, CALLER_CARD.z).clone();
  try {
    const probes = [shoulderProbe(beto, "L", true), shoulderProbe(beto, "R", true)];
    // Sample the lift, full reach, flip, and release with the same IK as the game.
    for (let frame = 0; frame <= 168; frame++) {
      const time = 0.8 + frame / 60;
      beto.update(1 / 60);
      const pose = dealPoseAt(time, 1, 3, still);
      const showing = poseCallerCard(holder, home, BETO_STAGE_YAW, true, pose);
      deal.pose(beto, holder, pose.reach, showing);
      beto.root.updateMatrixWorld(true);
      probes.forEach(probe => probe(`deal at ${time.toFixed(2)}s, starting phase ${phase}`));
    }
  } finally { beto.dispose(); }
}

it.each([false, true])("keeps Beto's shoulders open through the real deal (reduced motion %s)", (still) => {
  const random = vi.spyOn(Math, "random");
  try {
    // Vary the initial breathing phase and weight shift to cover the tightest cap poses.
    for (const phase of [0.15, 0.49, 0.75]) {
      random.mockReturnValue(phase);
      checkDeal(still, phase);
    }
  } finally { random.mockRestore(); }
});

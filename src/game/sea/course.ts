export const SEA_SECONDS = 120;
export const CRUISE_SPEED = 12;
export const SLOW_SPEED = 6;
export const FAST_SPEED = 16;
export const BOOST_SPEED = 2.5;
export const LANE_WIDTH = 7;
export const WIDE_GATE_VIEW = 900;

export const laneOffset = (lane: number) => (lane - 1) * LANE_WIDTH;
export const laneAt = (x: number) => Math.max(0, Math.min(2, Math.round(x / LANE_WIDTH) + 1));

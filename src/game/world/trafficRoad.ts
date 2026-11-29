import type { Material } from "three";
import { ROAD_EDGES } from "../../content/road";
import { TRAFFIC_LANES } from "./layout";
import { approachZ, CREST_DISTANCE, CREST_HEIGHT, EXIT_PREVIEW_LENGTH, roadCenter, roadHeight } from "./roadExit";

export const TRAFFIC_END = EXIT_PREVIEW_LENGTH - 8;
export const TRAFFIC_HAZE = { near: 105, far: 130 };

export const THROUGH_LANES = TRAFFIC_LANES.map((lane) => {
  const west = ROAD_EDGES.find((edge) => edge.street === lane.street && edge.outward < 0)!;
  const east = ROAD_EDGES.find((edge) => edge.street === lane.street && edge.outward > 0)!;
  return { ...lane, west, east, from: west.x - CREST_DISTANCE - TRAFFIC_END, to: east.x + CREST_DISTANCE + TRAFFIC_END };
});
export type ThroughLane = typeof THROUGH_LANES[number];

function heightOnApproach(s: number) {
  return CREST_HEIGHT + roadHeight(s);
}

function lanePoint(lane: ThroughLane, x: number) {
  const edge = x < 0 ? lane.west : lane.east;
  const direction = Math.sign(edge.outward);
  const s = (x - edge.x) * direction - CREST_DISTANCE;
  const offset = lane.z - (edge.bend?.streetZ ?? edge.z);
  return { z: approachZ(edge, x) + offset + direction * roadCenter(s), y: heightOnApproach(s) };
}

export function trafficPose(lane: ThroughLane, x: number) {
  const { z, y } = lanePoint(lane, x);
  const next = lanePoint(lane, x + 0.15), prev = lanePoint(lane, x - 0.15), dz = next.z - prev.z;
  return { x, y, z, heading: Math.atan2(lane.dir * 0.30, lane.dir * dz),
    pitch: -Math.atan2(lane.dir * (next.y - prev.y), Math.hypot(0.30, dz)) };
}

/** Distance haze removes all traffic fragments before the lane can recycle. Works on instanced vehicles. */
export function trafficHaze<T extends Material>(source: T) {
  const material = source.clone();
  material.onBeforeCompile = (shader, renderer) => {
    source.onBeforeCompile.call(source, shader, renderer);
    shader.vertexShader = `varying vec3 vTrafficView;
${shader.vertexShader}`.replace("#include <project_vertex>",
      `#include <project_vertex>
vTrafficView = mvPosition.xyz;`);
    shader.fragmentShader = `varying vec3 vTrafficView;
${shader.fragmentShader}`.replace("#include <dithering_fragment>", `
      float trafficHaze = smoothstep(${TRAFFIC_HAZE.near}.0, ${TRAFFIC_HAZE.far}.0, length(vTrafficView));
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (trafficHaze >= 1.0 || trafficHaze > grain) discard;
      #include <dithering_fragment>
    `);
  };
  material.customProgramCacheKey = () => source.customProgramCacheKey() + ":traffic-haze";
  return material;
}

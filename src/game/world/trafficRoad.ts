import { MathUtils, type Material } from "three";
import { ROAD_EDGES } from "../../content/road";
import { TRAFFIC_LANES } from "./layout";
import { approachLaneZ, CREST_DISTANCE, CREST_HEIGHT, EXIT_HAZE, EXIT_PREVIEW_LENGTH, roadCenter, roadHeight } from "./roadExit";

const { smoothstep } = MathUtils;

export const TRAFFIC_END = EXIT_PREVIEW_LENGTH - 8;
export const TRAFFIC_HAZE = { near: 64, far: 164, viewNear: 80, viewFar: 110 };

export function trafficHazeAt(beyondCrest: number, separation: number) {
  return smoothstep(beyondCrest, TRAFFIC_HAZE.near, TRAFFIC_HAZE.far)
    * smoothstep(separation, TRAFFIC_HAZE.viewNear, TRAFFIC_HAZE.viewFar);
}

const westCrest = Math.max(...ROAD_EDGES.filter((edge) => edge.outward < 0).map((edge) => edge.x)) - CREST_DISTANCE;
const eastCrest = Math.min(...ROAD_EDGES.filter((edge) => edge.outward > 0).map((edge) => edge.x)) + CREST_DISTANCE;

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
  return { z: approachLaneZ(edge, x, offset) + direction * roadCenter(s), y: heightOnApproach(s) };
}

export function trafficPose(lane: ThroughLane, x: number) {
  const { z, y } = lanePoint(lane, x);
  const next = lanePoint(lane, x + 0.15), prev = lanePoint(lane, x - 0.15), dz = next.z - prev.z;
  return { x, y, z, heading: Math.atan2(lane.dir * 0.30, lane.dir * dz),
    pitch: -Math.atan2(lane.dir * (next.y - prev.y), Math.hypot(0.30, dz)) };
}

/** Dither vehicles into the exit haze. Town traffic stays solid at every viewing distance. */
export function trafficHaze<T extends Material>(source: T) {
  const material = source.clone();
  material.onBeforeCompile = (shader, renderer) => {
    source.onBeforeCompile.call(source, shader, renderer);
    shader.vertexShader = `varying vec2 vTrafficHaze;
${shader.vertexShader}`.replace("#include <project_vertex>", `#include <project_vertex>
      vec4 trafficWorld = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        trafficWorld = instanceMatrix * trafficWorld;
      #endif
      float trafficX = (modelMatrix * trafficWorld).x;
      vTrafficHaze = vec2(max(${westCrest} - trafficX, trafficX - ${eastCrest}), abs(cameraPosition.x - trafficX));`);
    shader.fragmentShader = `varying vec2 vTrafficHaze;
${shader.fragmentShader}`.replace("#include <fog_fragment>", `#include <fog_fragment>
      float beyondCrest = max(0.0, vTrafficHaze.x);
      #ifdef USE_FOG
        float exitFog = smoothstep(${EXIT_HAZE.near}.0, ${EXIT_HAZE.far}.0, vFogDepth);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, exitFog * smoothstep(0.0, 48.0, beyondCrest));
      #endif
      float dissolve = smoothstep(${TRAFFIC_HAZE.near}.0, ${TRAFFIC_HAZE.far}.0, beyondCrest)
        * smoothstep(${TRAFFIC_HAZE.viewNear}.0, ${TRAFFIC_HAZE.viewFar}.0, vTrafficHaze.y);
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (dissolve >= 1.0 || dissolve > grain) discard;
    `);
  };
  material.customProgramCacheKey = () => source.customProgramCacheKey() + ":traffic-haze";
  return material;
}

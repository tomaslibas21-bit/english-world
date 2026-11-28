import { expect, it } from "vitest";
import { CHOOSE_WINDOW, CueClock, DRIVE_SECONDS, GatePacer, roadCruise, roadDesiredSpeed } from "../src/game/road/pacer";
import { RoadCar } from "../src/game/road/steering";
import { GATE_CLEAR_AFTER, laneAt as roadLaneAt, laneOffset as roadLane, ROAD_HALF, Track } from "../src/game/road/track";
import { SeaBoat } from "../src/game/sea/boat";
import { BOOST_SPEED, FAST_SPEED, laneOffset as seaLane, LANE_WIDTH } from "../src/game/sea/course";
import { BUOY_RADIUS } from "../src/game/sea/buoys";

const DT = 1 / 60, REACTION = 0.35, CENTRE_TOLERANCE = 0.3, COUNT = 300;
const random = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

it.each(["road", "sea"] as const)("%s: reaches each lane on 300 varied gates from its worst starting lane", (game) => {
  const road = game === "road", rng = random(971), track = new Track();
  const lanePosition = road ? roadLane : seaLane;
  const pace = road ? roadDesiredSpeed(roadCruise(DRIVE_SECONDS), 1, false, 0, true) : FAST_SPEED + BOOST_SPEED;
  let from = 0, worst = Infinity, slowest = 0, clearance = Infinity;
  for (let index = 0; index < COUNT; index++) {
    const length = 0.8 + rng() * 4.2;
    const distance = from + pace * (length + CHOOSE_WINDOW);
    if (road) {
      track.stream(distance);
      expect(track.feedbackClear(from)).toBe(true);
      track.scheduleFeedback(distance, index, from);
      expect([...track.pieces.values()].flatMap(({ features }) => features)
        .every(({ s }) => s + 3 < from || s - 3 > distance + GATE_CLEAR_AFTER)).toBe(true);
    }
    for (const lane of [0, 1, 2]) {
      const car = new RoadCar(), boat = new SeaBoat(0, 0, Math.PI, pace);
      const start = lane === 0 || lane === 1 && index % 2 === 0 ? 2 : 0;
      const target = lanePosition(lane);
      car.x = index % 4 === 0 ? Math.sign(lanePosition(start)) * (ROAD_HALF - 0.55) : lanePosition(start);
      car.s = boat.distance = from;
      boat.x = lanePosition(start);
      car.speed = pace;
      car.wobble = boat.wobble = 0.8;
      car.boost = boat.boost = 1.2;
      const approach = new GatePacer(from, pace, new CueClock(length));
      const position = () => road ? car.s : boat.distance;
      const lateral = () => road ? car.x : boat.x;
      const direction = Math.sign(target - lateral());
      let arrived: number | undefined, crossed = false;
      for (let elapsed = 0; elapsed < length + CHOOSE_WINDOW + 2; elapsed += DT) {
        const steer = elapsed >= length + REACTION && arrived === undefined ? direction : 0;
        approach.step(DT, position());
        // Pick a gate lane explicitly. Holding road steering now commits consecutive lanes.
        if (road) car.drive({ dt: DT, time: elapsed, x: 0, y: 1, brake: index % 3 === 0, blocked: false },
          DRIVE_SECONDS, track, elapsed >= length + REACTION ? target : undefined, approach);
        else boat.drive(DT, steer, 1, approach);
        if (Math.abs(lateral() - target) <= CENTRE_TOLERANCE) arrived ??= elapsed + DT;
        expect(Math.abs(lateral())).toBeLessThanOrEqual(road ? ROAD_HALF - 0.55 : LANE_WIDTH);
        if (approach.crossed(position())) {
          expect(road ? roadLaneAt(car.x) : boat.lane).toBe(lane);
          expect(arrived).toBeDefined();
          const margin = elapsed + DT - arrived!;
          worst = Math.min(worst, margin);
          slowest = Math.max(slowest, arrived! - (length + REACTION));
          clearance = Math.min(clearance, road ? 2 - Math.abs(car.x - target) : LANE_WIDTH / 2 - BUOY_RADIUS - Math.abs(boat.x - target));
          crossed = true;
          break;
        }
      }
      expect(crossed).toBe(true);
      if (road) expect([...track.pieces.values()].every(({ features }) => features.every(({ hit }) => !hit))).toBe(true);
    }
    from = distance + 24 + rng() * 18;
  }
  track.dispose();
  process.stdout.write(`${game}: ${COUNT * 3} approaches, slowest lane-centre reach ${slowest.toFixed(3)} s, worst timing margin ${worst.toFixed(3)} s, worst lateral margin ${clearance.toFixed(3)} m\n`);
  expect(slowest).toBeLessThanOrEqual(1.6);
  expect(worst).toBeGreaterThanOrEqual(CHOOSE_WINDOW - REACTION - 1.6 - DT);
  expect(clearance).toBeGreaterThan(1);
}, 90_000);

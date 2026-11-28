import { describe, expect, it } from "vitest";
import { placePoolBubble, poolBubbleTail } from "@/game/pool/bubble";
import { catchPoint, CONTACT_SECONDS, courtPoint, DIRECTION_LEAD, flightPosition, followedDirection, hitWindow, nextFlight, POOL_SECONDS, PoolRound, SPLASH_SECONDS, type Flight } from "@/game/pool/logic";
import { POOL_CIRCLE } from "@/game/world/pool";

const normal = new PoolRound(false, 0, () => 0.5).flight;

describe("pool rally", () => {
  it("uses the full keyboard and touch windows for normal and fast balls", () => {
    for (const [height, seconds, touch, width] of [
      ["normal", 2.55, true, 0.75], ["normal", 2.55, false, 0.6],
      ["fast", 2.1, true, 0.5], ["fast", 2.1, false, 0.4],
    ] as const) {
      const { start, end } = hitWindow({ ...normal, height, seconds }, touch);
      expect(end - start).toBeCloseTo(width);
    }
    expect(flightPosition(normal, 0)).toEqual({ travel: 0, lift: 0 });
    expect(flightPosition(normal, normal.seconds)).toEqual({ travel: 1, lift: 0 });
    expect(flightPosition(normal, 2).lift).toBeLessThan(flightPosition(normal, 0.9).lift);
  });

  it.each([false, true])("buffers only the last 100 ms and consumes one press at the opening (touch=%s)", (touch) => {
    const round = new PoolRound(touch, 0);
    const opening = round.window.start;
    round.update(opening - 0.101);
    expect(round.catchCallable(true)).toBe(false);
    expect(round.press(true).kind).toBe("early");
    round.update(0.001);
    expect(round.catchCallable(false)).toBe(false);
    expect(round.catchCallable(true)).toBe(true);
    expect(round.press(true).kind).toBe("buffered");
    expect(round.awaitingContact).toBe(true);
    expect(round.press(true).kind).toBe("buffered");
    expect(round.update(0.11, true)).toEqual({ kind: "swing" });
    expect(round.phaseTime).toBe(round.window.start);
    expect(round.contactTime).toBeCloseTo(0.01);
    expect(round.learnerHits).toBe(0);
    expect(round.press(true).kind).toBe("ignored");
    const untilPalm = CONTACT_SECONDS - round.contactTime;
    expect(round.update(untilPalm - 0.001)).toBeNull();
    expect(round.update(0.001)).toEqual({ kind: "hit", by: "learner", record: false });
    expect(round.learnerHits).toBe(1);
    expect(round.elapsed).toBeCloseTo(opening + 0.08);
    expect(round.flight.mine).toBe(false);
    expect(round.press(true).kind).toBe("wrong");
  });

  it.each([false, true])("leaves a full listening interval before even a buffered hit (touch=%s)", (touch) => {
    for (const [height, seconds] of [["normal", 2.55], ["fast", 2.1], ["high", 2.95]] as const) {
      const round = new PoolRound(touch, 0);
      round.flight = { ...normal, height, seconds };
      const frame = 0.05;
      const announcedAt = Math.ceil(round.directionCueAt / frame) * frame;
      expect(announcedAt).toBeGreaterThan(0);
      expect(round.bufferOpensAt - announcedAt).toBeGreaterThanOrEqual(DIRECTION_LEAD);
    }
  });

  it("accepts exactly at the opening only in reach and rejects a late press", () => {
    const round = new PoolRound(false, 0);
    round.update(round.window.start);
    expect(round.press(false).kind).toBe("outside");
    expect(round.press(true).kind).toBe("swing");
    expect(round.update(CONTACT_SECONDS)?.kind).toBe("hit");
    const late = new PoolRound(false, 0);
    late.update(late.window.end + 0.001);
    expect(late.press(true).kind).toBe("late");
    expect(late.update(SPLASH_SECONDS)).toEqual({ kind: "drop", late: true });
  });

  it("expires a buffered press when the learner is outside the ring at opening", () => {
    const round = new PoolRound(true, 0);
    round.update(round.window.start - 0.0625);
    expect(round.press(false).kind).toBe("buffered");
    expect(round.awaitingContact).toBe(false);
    expect(round.update(0.07, false)).toBeNull();
    expect(round.update(0.1, true)).toBeNull();
    expect(round.learnerHits).toBe(0);
    expect(round.press(true).kind).toBe("swing");
  });

  it("caps the first three return intervals at one kid-to-kid pass and opens up later rallies", () => {
    const round = new PoolRound(false, 0, () => 0.97);
    expect(round.flight).toMatchObject({ to: "learner", seconds: 2.55, height: "normal", mine: false });
    round.update(round.window.start);
    round.press(true);
    round.update(CONTACT_SECONDS);
    expect(round.flight).toMatchObject({ from: "learner", mine: false });
    let kidPasses = 0;
    const gaps = [];
    for (let n = 0; n < 20; n++) {
      const { from, to } = round.flight;
      kidPasses = from !== "learner" && to !== "learner" ? kidPasses + 1 : 0;
      if (to === "learner") {
        round.update(round.window.start);
        expect(round.press(true).kind).toBe("swing");
        round.update(CONTACT_SECONDS);
      } else {
        round.update(round.flight.seconds);
        if (round.flight.to === "learner") gaps.push(kidPasses);
      }
    }
    expect(gaps.slice(0, 5)).toEqual([1, 1, 1, 2, 2]);
  });

  it("announces a record once and only beyond the saved best and four hits", () => {
    const records = (savedBest: number) => {
      const round = new PoolRound(false, savedBest, () => 0.9);
      const announced = [];
      for (let n = 1; n <= 12; n++) {
        if (round.flight.to === "learner") {
          round.update(round.window.start);
          round.press(true);
        }
        const event = round.update(round.phase === "contact" ? CONTACT_SECONDS : round.flight.seconds);
        if (event?.kind === "hit" && event.record) announced.push(n);
      }
      return announced;
    };
    expect(records(0)).toEqual([5]);
    expect(records(6)).toEqual([7]);
    expect(records(12)).toEqual([]);
  });

  it("ends on the third drop or at 90 seconds and keeps idle play independent", () => {
    const round = new PoolRound(false, 0, () => 0.9);
    let idle: Flight = nextFlight("diego", () => 0.93, false);
    for (let n = 1; n <= 3; n++) {
      round.update(round.flight.seconds + 0.01);
      expect(round.update(SPLASH_SECONDS)).toEqual({ kind: "drop", late: false });
      expect(round.drops).toBe(n);
      if (n < 3) expect(round.update(2)?.kind).toBe("serve");
      idle = nextFlight(idle.to, () => 0.93, false);
      expect(idle.to).not.toBe("learner");
    }
    expect(round.phase).toBe("ended");
    expect(round.update(2)).toBeNull();
    const time = new PoolRound(false, 0, () => 0.9);
    time.update(POOL_SECONDS);
    expect(time.phase).toBe("ended");
    expect(time.elapsed).toBe(POOL_SECONDS);
    expect(time.drops).toBe(0);
  });

  it("keeps a real, reachable move in each called direction and rejects the opposite move", () => {
    const start = POOL_CIRCLE.learner;
    for (const [pick, direction] of ["left", "right", "forward", "back"].entries()) {
      const catchSpot = catchPoint(start, pick);
      const { point } = catchSpot;
      expect(catchSpot.direction).toBe(direction);
      expect(catchSpot.distance).toBeGreaterThan(0.8);
      expect(followedDirection(start, point, catchSpot.direction)).toBe(true);
      expect(followedDirection(start, start, catchSpot.direction)).toBe(false);
      expect(followedDirection(point, start, catchSpot.direction)).toBe(false);
      const edge = courtPoint(start, 50, -50);
      const next = catchPoint(edge, pick, catchSpot.direction);
      expect(next.distance).toBeGreaterThan(0.8);
      expect(next.direction).not.toBe(catchSpot.direction);
    }
  });
});

describe("pool call placement", () => {
  const view = { width: 844, height: 390 };
  const head = { x: 464, y: 161 };
  const size = { width: 102, height: 50 };
  const cue = { x: 357, y: 62, width: 130, height: 58 };

  it("keeps a call above the speaker when clear and moves it beside the head when the card overlaps", () => {
    expect(placePoolBubble(head, size, view, [])).toMatchObject({ side: "above" });
    const position = placePoolBubble(head, size, view, [cue]);
    expect(position).toEqual({ x: 487, y: 136, side: "right" });
    const tail = poolBubbleTail(position, head, size);
    expect(tail).toMatchObject({ x: 0, y: 25 });
    expect(tail.angle).toBeCloseTo(Math.PI / 2);
  });

  it("chooses the other side when the padded ball crosses the preferred side", () => {
    const paddedBall = { x: 477, y: 121, width: 32, height: 32 };
    expect(placePoolBubble(head, size, view, [cue, paddedBall])).toMatchObject({ side: "left" });
  });

  it("prefers the side on a sideways phone even with the receiver card docked out of the way", () => {
    const dockedCue = { ...cue, x: 176 };
    expect(placePoolBubble(head, size, view, [dockedCue], true)).toMatchObject({ side: "right" });
  });
});

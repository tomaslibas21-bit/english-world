import { Vector3 } from "three";
import { expect, it, vi } from "vitest";
import { townCanvasDocument } from "../../tools/town-canvas-stub";
import { EDITION } from "../../src/edition";
import { Ambient } from "../../src/game/ambient";
import { MIA_ASIDE } from "../../src/game/barista/framing";
import { BETOS_STAND } from "../../src/game/loteria/location";
import { BETO_DEAL_Z } from "../../src/game/loteria/framing";
import { Surf } from "../../src/game/surf/Surf";
import { NPCS } from "../../src/content/npcs";
import { NavGrid } from "../../src/game/nav";
import { getInterior, INTERIOR_IDS } from "../../src/game/world/interiors";
import { CHAT_SPOTS, OUTDOOR_NPCS } from "../../src/game/world/layout";
import { HOTEL_POOL_ENABLED, POOL_SPOTS } from "../../src/game/world/pool";
import { ROOM_PEOPLE } from "../../src/game/world/roomPeople";
import { SURF_SPOT, type SurfSpot } from "../../src/game/world/surf";
import { THEME } from "../../src/game/world/theme";
import { buildTown } from "../../src/game/world/town";
import { Colliders, orientedBoxDistance } from "../../src/game/world/util";
import { townWalkerPlaces, townWalkingNav } from "../../src/game/world/walkerPlaces";
import { AD_STANDS, addAdStandColliders } from "../../src/game/ads/stands";

it("keeps stand footprints clear of NPC placements and out of the walkers' route network", () => {
  vi.stubGlobal("document", townCanvasDocument());
  vi.stubGlobal("HTMLCanvasElement", class {});
  try {
    const town = buildTown();
    const places = townWalkerPlaces(town.doors);
    const nav = townWalkingNav(town.colliders);
    const ambient = new Ambient(nav, places, "high", town.seats, town.colliders, true);
    const people: { zone: string; label: string; x: number; z: number }[] = [];
    const add = (label: string, x: number, z: number, zone = "town") => people.push({ label, zone, x, z });
    const npc = ({ npc, x, z, ax, az }: typeof OUTDOOR_NPCS[number], zone = "town") => {
      if (!NPCS[npc]) return;
      add(`NPC ${npc}`, x, z, zone);
      if (ax !== undefined && az !== undefined) add(`talk to ${npc}`, ax, az, zone);
    };
    OUTDOOR_NPCS.forEach((spot) => npc(spot));
    if (THEME.cenote?.guide) npc(THEME.cenote.guide);
    if (HOTEL_POOL_ENABLED) POOL_SPOTS.forEach((spot) => npc(spot));
    const surfBeach = (spot: SurfSpot | null) => spot && (Reflect.get(Surf.prototype, "beach", { spot }) as Surf["beach"]);
    const surf = surfBeach(SURF_SPOT);
    if (surf) add("surf coach at lesson", surf.coachX, surf.coachZ);
    if (EDITION.id === "es") add("lotería caller", BETOS_STAND.x, BETO_DEAL_Z);
    add("barista at the lesson counter", MIA_ASIDE.x, MIA_ASIDE.z, "sunny-cup");
    for (const zone of INTERIOR_IDS) getInterior(zone)?.npcs.forEach((spot) => npc(spot, zone));
    CHAT_SPOTS.forEach(([ax, az, bx, bz], i) => { add(`chat ${i + 1} A`, ax, az); add(`chat ${i + 1} B`, bx, bz); });
    THEME.vendors.forEach(([x, z], i) => add(`vendor ${i + 1}`, x, z));
    THEME.sitters.forEach(([x, z], i) => add(`theme sitter ${i + 1}`, x, z));
    town.seats.forEach(({ x, z, rot, recline }, i) => {
      add(`seat ${i + 1}`, x, z);
      if (recline) add(`lounger ${i + 1}`, x - Math.sin(rot) * 0.5, z - Math.cos(rot) * 0.5);
    });
    places.forEach(([x, z], i) => add(`walker destination ${i + 1}`, x, z));
    ambient.walkerRoots.forEach(({ position: { x, z } }, i) => add(`ambient spawn ${i + 1}`, x, z));
    for (const [zone, spots] of Object.entries(ROOM_PEOPLE)) {
      spots.forEach(({ x, z, says }, i) => add(says ? `staff ${says}` : `room crowd ${i + 1}`, x, z, zone));
    }

    const standalone = new Colliders();
    addAdStandColliders(standalone);
    const reports = [], overlaps = [];
    expect(AD_STANDS.length).toBeGreaterThan(0);
    for (const stand of AD_STANDS) {
      const room = stand.zone === "town" ? undefined : getInterior(stand.zone);
      const box = { x: stand.x, z: stand.z, heading: stand.facing, hl: stand.depth / 2, hw: stand.width / 2 };
      expect((room?.colliders ?? town.colliders).orientedBoxes).toContainEqual(box);
      const standNav = room ? new NavGrid(-room.w / 2 - 1, -room.d / 2 - 1, room.w / 2 + 1, room.d / 2 + 3, 0.5, room.colliders, 0.35) : nav;
      const nearest = people.filter(({ zone }) => zone === stand.zone)
        .map((person) => ({ ...person, distance: orientedBoxDistance(box, person.x, person.z) }))
        .sort((a, b) => a.distance - b.distance);
      reports.push({ stand: stand.id, nearest: nearest[0]?.label, x: nearest[0]?.x, z: nearest[0]?.z, metres: nearest[0]?.distance.toFixed(2) });
      overlaps.push(...nearest.filter(({ distance }) => distance < 0.6).map(({ label, distance }) => `${stand.id} / ${label}: ${distance.toFixed(2)} m`));

      const at = (across: number, along: number) => new Vector3(stand.x + across * Math.cos(stand.facing) + along * Math.sin(stand.facing), 0,
        stand.z - across * Math.sin(stand.facing) + along * Math.cos(stand.facing));
      const collider = new Colliders();
      addAdStandColliders(collider, stand.zone);
      for (const [across, along] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const point = at(across * (box.hw + 0.1), along * (box.hl + 0.1));
        collider.resolve(point, 0.38, true);
        expect(orientedBoxDistance(box, point.x, point.z), stand.id).toBeCloseTo(0.38);
      }
      for (let w = -box.hw; w <= box.hw + 0.001; w += 0.08) for (const depth of [-box.hl, 0, box.hl]) {
        const { x, z } = at(w, depth);
        expect(standNav.free(standNav.idx(x, z)), stand.id).toBe(false);
      }
    }
    console.table(reports);
    expect(overlaps).toEqual([]);

    // Each destination must connect to the same hub in the town's walking network.
    // Use the same nearest-free cells as walker spawn and allow the normal destination jitter.
    const [anchor] = places;
    const unreachable: string[] = [];
    let routes = 0;
    const offsets = [-1.45, -0.9, 0, 0.9, 1.45];
    for (const [x, z] of places) for (const ox of offsets) for (const oz of offsets) {
      const start = nav.nearestFree(...anchor), end = nav.nearestFree(x + ox, z + oz);
      const route = nav.path(...nav.center(start), ...(Math.max(Math.abs(ox), Math.abs(oz)) <= 1 ? [x + ox, z + oz] as const : nav.center(end)));
      if (!route) { unreachable.push(`${x + ox}, ${z + oz}`); continue; }
      routes++;
      for (let i = 1; i < route.length; i++) {
        const [ax, az] = route[i - 1], [bx, bz] = route[i];
        const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1));
        for (let step = 0; step <= steps; step++) {
          const t = step / steps;
          if (standalone.blockedByOrientedBox(ax + (bx - ax) * t, az + (bz - az) * t, 0.25)) {
            unreachable.push(`footprint on route to ${x + ox}, ${z + oz}`);
            break;
          }
        }
      }
    }
    console.log(`${people.length} NPC/destination points, ${routes} walker routes`);
    expect(unreachable).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
  }
}, 20_000);

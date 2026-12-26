// Check conversation sight lines and face size in Maple Harbor, without WebGL.
// VITE_EDITION=en node tools/real/check_talk.mjs
import { createServer } from "vite";
import { Vector3, PerspectiveCamera } from "three";
import assert from "node:assert/strict";
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
const load = name => vite.ssrLoadModule("/src/"+name+".ts"), real = name => load("game/real/"+name);
try {
  const { NPCS } = await load("content/npcs"), { SITUATIONS } = await load("content/situations/catalog"), { OUTDOOR_NPCS } = await load("game/world/layout");
  const { PLANS, buildRoom, roomGround } = await real("rooms/room"), { ROOMS } = await real("rooms/index"), { guestsOf } = await real("rooms/guests");
  const { Block, between } = await real("rooms/block"), { townGround } = await real("town/solid");
  const { useStore } = await load("state/store"), { TalkCam } = await real("talkcam"), { talkShot } = await real("play");
  globalThis.window = globalThis;
  const missing = SITUATIONS.filter(s => (!s.mode || s.mode === "talk") &&
    !OUTDOOR_NPCS.some(p => p.npc === s.npc) && !PLANS[s.location]?.npcs.some(p => p.npc === s.npc));
  console.log("Missing hosts", missing.map(s => [s.id, s.npc, s.location]));
  useStore.getState().setConv({ active: true, introOpen: false, phase: "npc", run: 1 });
  // A passer-by crosses behind the learner. After the next obstruction check the view must be clear.
  const test = new TalkCam(), lens = new PerspectiveCamera(), a = new Vector3(0,1.58,0), b = new Vector3(0,1.58,2);
  let hidden = 0;
  for (let i = -80; i < 60; i++) {
    const clear = (f,e) => i < 0 || !between(f,e,-1.15+i*.04,-.5,1.85);
    test.shot(lens,a,b,{talking:1},.05,1.52,clear);
    if (!clear(b,lens.position)) hidden++;
  }
  assert(hidden <= 8, "blocked for " + hidden/20 + " seconds");
  // Turning a phone on its side and back cannot reuse a pixel offset on the wrong axis.
  const off = [0,0];
  for (const [w,h,x1,y1] of [[390,844,380,218],[844,390,159,380],[390,844,380,218]]) {
    test.offset(lens,off,w,h,{x0:10,y0:10,x1,y1},1,1/60);
    assert.deepEqual(off, [(w-10-x1)/2,(h-10-y1)/2]);
  }
  // Cues are triggered by the actual sentence.
  for (const [who,text,action,thing] of [
    ["you","Here's my passport.","give","papers"], ["you","Here's my card.","tap","card"],
    ["npc","Here's your boarding pass.","take","paper"], ["npc","Here's your receipt.","take","paper"],
    ["npc","Here are your key cards.","take","card"], ["you","Right here is fine.",null],
  ]) {
    const c = new TalkCam().cues;
    useStore.getState().setConv({transcript:[],speaking:null});
    c.read(.05,{});
    useStore.getState().setConv({speaking:who === "npc" ? 7 : null, transcript:[{id:7,who,understood:true,text,sentence:{say:text}}]});
    c.read(.05,{talking:who === "npc" ? 1 : 0});
    assert.equal(c.hand,action,text);
    if (action) assert.equal(c.thing,thing,text);
  }
  useStore.getState().setConv({transcript:[],speaking:null});
  const { buildTown } = await real("town/build"), { View } = await real("view"), { townsfolk } = await real("town/people");
  const sizes = [[360,740],[390,844],[430,932],[844,390],[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080],[2560,1080]];
  const roster = new Set(), counts = {}, warnings = new Set();
  let total = 0, shortest = 1, tallest = 0, worstTurn = 0;
  for (const zone of [...Object.keys(ROOMS), "town"]) {
    if (process.argv[2] && !process.argv[2].split(",").includes(zone)) continue;
    const town = zone === "town", plan = PLANS[zone], people = town ? OUTDOOR_NPCS : plan.npcs;
    if (!people.length) continue;
    const spec = town ? null : await ROOMS[zone](), room = spec && buildRoom(spec), view = town && new View(Object.values(buildTown()));
    if (zone === "office") assert.deepEqual(spec.chairs.kate, spec.chairs.paul);
    const ground = town ? townGround(() => [], () => [], () => view) : roomGround(plan, room.h, room.solids, room.tall, undefined, room.wide);
    const block = !town && new Block(plan.w, plan.d);
    if (block) for (const _ of block.fill(room.k.pieces, people)) {}
    const guests = town ? townsfolk(true, ground.resolve).filter(p => !p.way) : (spec.people ?? guestsOf(zone, plan));
    for (const n of people) {
      const id = n.npc;
      if (!NPCS[id]) continue;
      roster.add(id);
      // Representative standing distance where there is no approach marker. Eye heights are estimates.
      const seat = spec?.chairs?.[id], stand = spec?.stands?.[id];
      const x = seat?.[0] ?? stand?.[0] ?? n.ax ?? n.x + 1.55 * Math.sin(n.rot), z = seat?.[1] ?? stand?.[1] ?? n.az ?? n.z + 1.55 * Math.cos(n.rot);
      const y = town ? ground.height(x, z, 0) : 0;
      const yaw = (a, b) => Math.abs(Math.atan2(Math.sin(a-b), Math.cos(a-b))) * 180/Math.PI;
      if (seat) worstTurn = Math.max(worstTurn, yaw(Math.atan2(n.x-x, n.z-z), seat[2]));
      if (n.sit) worstTurn = Math.max(worstTurn, yaw(Math.atan2(x-n.x, z-n.z), n.rot));
      const eye = n.sit ? 1.18 : (NPCS[id].gender === "m" ? 1.65 : 1.55) * (NPCS[id].look.height ?? 1);
      const him = new Vector3(n.x, (town ? ground.height(n.x,n.z,0) : 0) + eye, n.z);
      const others = [...guests, ...people.filter(p => NPCS[p.npc])].filter(p => Math.hypot(p.x-n.x,p.z-n.z) > .45);
      const clear = (f, e) => (town ? Math.min(ground.free(f,e), view.free(f,e)) > .99 && !view.between(e,f) &&
        !view.posts.some(([x,z,r,y]) => e.y < y && Math.hypot(x-e.x,z-e.z) < r+.25) : ground.open(f,e) > .99 && block.clear(f,e)) &&
        !others.some(p => between(f, e, p.x, p.z, p.lie ? .6 : p.seat !== undefined ? 1.42 : 1.85));
      // A shoulder can graze a counter. Check the center of that ray separately from the camera's padded beam.
      const shoulder = (f, e) => {
        if (town) return view.way(f.toArray(), e.toArray()) < .99 || view.posts.some(([x,z,r,h]) => {
          const t = Math.max(0, Math.min(1, ((x-f.x)*(e.x-f.x)+(z-f.z)*(e.z-f.z))/((e.x-f.x)**2+(e.z-f.z)**2)));
          return Math.hypot(f.x+(e.x-f.x)*t-x, f.z+(e.z-f.z)*t-z) < r && f.y+(e.y-f.y)*t < h;
        });
        const length = f.distanceTo(e), p = new Vector3();
        for (let d = .1; d < length; d += .02) if (block.full(...p.lerpVectors(f, e, d/length).toArray())) return true;
        return false;
      };
      for (const sex of ["man","woman"]) for (const [w,h] of sizes) {
        const me = new Vector3(x, y + (seat ? 1.19 : sex === "man" ? 1.68 : 1.55), z), cam = new PerspectiveCamera(50,w/h,.06,1200);
        // The regular answer card, as measured in the game. Only the wide shot lets the chest fall behind the veil.
        const side = h < 521, wide = w > 900, words = wide ? h-Math.min(480,h*.47) : side ? h : Math.min(290,h*.27);
        const width = side ? w*.20-20 : w-(wide ? 0 : 20), height = wide ? Math.min(h,words*1.3) : words-20, aspect = width/height;
        const inset = wide ? 0 : 10, tc = new TalkCam();
        tc.near = !town || id === "vinnie";
        tc.sits = !!seat;
        for (const which of ["first","over","close","mine"]) {
          if (which === "close" && !tc.near) continue;
          // Advance to a settled composition. Keep the camera's choice of shoulder and alternative if blocked.
          if (which !== "first") {
            tc.t = tc.held = 6; tc.from = null; tc.line = 0;
            tc.base = which === "mine" ? "over" : which; tc.kind = tc.or(which);
          }
          if (!tc.shot(cam, me, him, {talking:1}, .05, aspect, clear)) {
            const way = q => { talkShot(cam,me,him,false,0,aspect,q); return view.free(him,cam.position)-(view.between(cam.position,him) ? .5 : 0); };
            const right = town ? way(false) : 1;
            talkShot(cam,me,him,false,1,aspect,right < .95 && way(true) > right+.1);
          }
          cam.fov = 360/Math.PI * Math.atan(Math.tan(cam.fov*Math.PI/360)*(height/h < .5 ? .8 : 1)*h/height);
          tc.offset(cam,[0,0],w,h,{x0:inset,y0:inset,x1:width+inset,y1:height+inset},1,.05);
          cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
          const offset = (v,dy,dx=0) => v.clone().add(new Vector3(dx,dy,0).applyQuaternion(cam.quaternion));
          const proj = (v,dy=0) => { const a = offset(v,dy).project(cam); return [(a.x+1)*w/2,(1-a.y)*h/2]; };
          const mine = tc.kind.startsWith("mine"), target = mine ? me : him, near = mine ? him : me;
          const [eye,ey] = proj(target), [,top] = proj(target,.115), [,chin] = proj(target,-.12), [bx,by] = proj(near), [cx,cy] = proj(target,-.28);
          const ratio = (chin-top)/words, pad = (chin-top)*.39;
          total++; shortest = Math.min(shortest,ratio); tallest = Math.max(tallest,ratio);
          const note = k => { counts[k] = (counts[k] ?? 0)+1; warnings.add(k+" "+id+" "+tc.kind); };
          if (top < 0 || chin > words || eye-pad < 0 || eye+pad > width+2*inset) note("cut");
          if (ratio < .1 || ratio > .5) note("size");
          if (!clear(target,cam.position) || !clear(offset(target,-.08),cam.position)) note("face");
          if ([-.18,.18].some(d => shoulder(offset(target,-.225,d),cam.position))) note("shoulder");
          if (between(target,cam.position,near.x,near.z,near.y+.12) && Math.hypot(bx-eye,by-ey) < Math.abs(proj(near,.14)[1]-by)+pad) note("back");
          if (cy > words || cx < 0 || cx > width+2*inset) note("chest");
        }
        // Sara joins on the monitor. Switch to her from either chair without moving the learner.
        if (zone === "office" && (id === "kate" || id === "paul")) {
          const face = new Vector3(...spec.screens.sara);
          tc.screen = true;
          const see = (f,e) => clear(f,e) && !between(f,e,n.x,n.z,1.42);
          assert(tc.shot(cam,me,face,undefined,.05,aspect,see) && tc.cut);
          cam.fov = 360/Math.PI * Math.atan(Math.tan(cam.fov*Math.PI/360)*(height/h < .5 ? .8 : 1)*h/height);
          cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
          const project = (x,y) => face.clone().add(new Vector3(x,y,0)).project(cam);
          const top = (1-project(0,.36).y)*h/2, bottom = (1-project(0,-.28).y)*h/2;
          assert(top >= 0 && bottom < words && (bottom-top)/words >= .1 && (bottom-top)/words <= .5);
          assert(project(-.24,0).x >= -1 && (project(.24,0).x+1)*w/2 < width+2*inset);
          assert(see(face,cam.position));
        }
      }
    }
    console.log(zone, roster.size);
  }
  console.log({ total, shortest, tallest, worstTurn, counts }, [...warnings]);
  assert.equal(missing.length,0);
  assert(total > 0 && worstTurn < 70);
  assert.deepEqual(counts, {});
} finally { await vite.close(); }

import { MathUtils } from "three";
import { birdPose } from "./puppets";
import { facePose } from "./nayeli";
import type { Place } from "./scenery";
import { tide } from "./water";
import type { Delivery } from "./speech";

const { sin, cos, PI } = Math;
const { smoothstep, clamp, lerp } = MathUtils;
export function frame(t: number, aspect: number, voice?: Delivery) {
  const wide = aspect > 1.5;
  const r = (a: number, b: number) => smoothstep(t,a,b);
  const u = (a: number, b: number) => clamp((t-a)/(b-a),0,1);
  const beat = (a: number, b: number, c: number) => r(a,b)-r(b,c);
  const nod = (at: number) => .48*beat(at-.18,at,at+.21)-.12*beat(at,at+.21,at+.39);
  const n = facePose(), b = birdPose(), w = tide();
  let place: Place = "sea";
  let drop = 0, dropX = .5, dropY = 0, stretch = 1, shoe = 0;
  let onTie = false, onNose = false, pan = 0, zoom = 1;
  const offer = wide ? .72 : .70;
  b.x = offer;
  n.x = wide ? .28 : .236;
  n.y += .005*sin(t*4);
  b.blink = Math.max(...[6.1,8.52,10.05,15.2,19.5,22.17,24.78,28.59,32.33,34.34,37,42.68,47.26,53.42,57.22,61.35,65.41,69.2,76.94,79.39]
    .map(a => beat(a-.069,a,a+.095)));
  if ([8.6,11.67,15.39,19.14,21.6,27.73,31.9,38.04,41.98,44.86,47.8,56.94,65.7,69.76].some(a=>t>=a && t<a+.11)) n.eyes = 0;
  if (t < 5.5 || (t >= 73 && t < 75.5) || t>=80) {
    place = "house"; n.scale = b.size = 0;
  } else if (t < 7) {
    place = "school"; n.scale = 0; b.leaf = false;
    b.x = -.19 + .748*r(5.5,6.12) - .095*r(6.12,6.41);
    b.y = .45 + .072*sin((t-5.5)*5);
    b.size = .33; b.flap = 1; b.wing = .8; b.yaw = -PI*r(6.04,6.28);
    b.lean = .51*beat(5.86,6.1,6.36);
    b.nod = -.45*r(6.61,6.99);
  } else if(t<9) {
    place = "shore";
    n.scale=.89; n.palm = r(7,7.64)-r(8.52,9); n.brow += .018*beat(7.21,7.8,8.66);
    n.down = .017*r(8.45,8.64); n.pitch = .08+.4*r(8.57,9);
    b.leaf = false; b.size = .351; b.x = wide ? .586 : .639;
    b.y = .507+.022*sin(t*7)-.87*r(8.62,9.12);
    b.wing = .85; b.flap = 1; b.nod = .26*beat(7.53,7.87,8.24)-.81*r(8.36,8.69);
    b.look = -1.6*r(8.18,8.39);
  } else if(t<12.5) {
    place = "shore";
    n.x -= .05; n.y = 1.48-.89*r(9.63,10.33);
    n.pitch = .165 + nod(11.62); n.yaw = .58;
    b.x+=wide?0:.023*r(10.24,10.43); b.size = .415; b.y = .19; b.lift = 1.76*(1-r(9,9.92))+.1*beat(9.92,10.11,10.34);
    b.squash = 1-.22*beat(9.77,9.97,10.26);
    b.wing = .83*(1-r(9.91,10.34)); b.flap = b.wing; b.yaw = -PI*r(10.03,10.44);
    b.nod = .29*r(10.31,10.83)-nod(11.89);
    w.shadow = .146;
  } else if(t<13.5 || (t>=51.5 && t<54.5)) {
    place = "print"; n.scale = 0;
    shoe = t<13.5 ? 1-r(12.56,13.07) : 0;
    b.size = t<13.5 ? 0 : .362; b.y = .57+.022*sin(7*t);
    b.x = .99-.25*r(51.5,52.07); b.yaw = PI; b.leaf = false;
    b.wing = .8; b.flap = 1; b.look = -1.1 + 2.45*r(53.22,53.47);
    b.nod = -.51+.96*r(53.39,53.76)-nod(54.08);
    if(t>=51.5) {
      dropX = .31; dropY = 1.08-.66*u(51.52,52.14)**2;
      drop = .054*(1-r(52.14,52.24)); stretch = 1.42;
      w.ring = .325*beat(52.14,52.86,53.39); w.ringX = .31; w.ringY = .405;
      w.spray = u(52.14,52.57); w.sprayX = .31; w.sprayY = .412;
    }
  } else if(t<16.5) {
    place = "shore"; n.scale=.78; n.y -= .092*beat(13.9,14.67,15.86);
    n.palm = .8*beat(13.5,14.66,16.22); n.pitch += .26*beat(13.9,14.67,15.86);
    b.x+=wide?0:.03; b.size = .413; b.yaw = -PI*(1-r(15.67,16.27)); b.nod = .26*(1-r(15.49,15.81));
    b.squash = 1-.27*beat(14.68,15.25,15.87); b.wing=.5*beat(15.26,15.77,16.31);
    w.level=.19; w.ride=true;
  } else if(t<20) {
    n.yaw=.59-.96*r(18.47,19.27); n.glance=.012-.025*r(18.31,18.56);
    n.palm = .95*beat(17.16,18.12,18.86); n.doubt = beat(16.65,17.92,19.2);
    b.x = wide?.681:.726-.045*r(18.07,18.64); b.size = .388; b.yaw = -PI*(1-r(18,18.65));
    b.look = -1.26; b.nod = -.44 + .16*r(18.62,19.73); b.lean = -.24*beat(18.44,19.19,19.99);
    w.level = .23; w.ride = true; w.crest = -.18+1.41*u(16.91,19.79); w.height=.062; w.width=.13;
  } else if(t<22.5) {
    n.scale=.82; n.brow=.024; n.eyes*=1.14; n.pitch=-.1+.28*r(20.64,21.68);
    b.x=.641; b.y=.27; b.squash=1-.27*r(21.22,22.3); b.wing=.89*r(21.37,22.49);
    b.lean=-.18*r(21.2,22.34); b.nod=.16;
    w.level=.232; w.ride=true; w.height=.19; w.crest=-.29+.74*u(20,22.5);
  } else if(t<25.5) {
    // The leaf leaves. Lock the camera. The pupil doesn't notice until
    // both the audience and the board have had a full second to get there.
    n.scale=0; b.size=.456; b.x=wide?.29:.314; b.y=.428;
    b.squash=.74+.26*r(22.5,22.79)+.1*beat(22.61,22.82,23.08);
    b.wing=.65; b.flap=.67; b.lean=-.12;
    b.dx=(wide?2.08:1.55)*r(22.73,23.98);
    b.dy=-.466*r(22.71,23.73)+.022*sin(8*t); b.pitch=-.27*beat(22.73,23.15,23.83);
    b.look=-1.52*r(24.26,24.44); b.nod=-.93*r(24.61,24.89)+.14*r(24.9,25.24);
    b.step=.13*beat(24.03,24.3,24.72)-.11*beat(24.46,24.74,25.13);
    w.level=.188; w.height=.197; w.crest=.25+1.13*u(22.5,23.93);
  } else if(t<29.5) {
    n.palm=beat(25.5,26.53,28.51); n.pitch=.17+nod(26.76)*.42; n.brow=.015;
    b.yaw=PI; b.x=offer; b.size=.388; b.lift=.38*(1-r(27.5,28.54));
    b.wing=.71*(1-r(27.75,28.76)); b.flap=b.wing; b.dx=2.3*(1-r(25.5,26.75));
    b.nod=.2-nod(27.67)-nod(28.1)-1.04*beat(28.21,28.51,28.82);
    b.squash=1-.26*beat(28.3,28.52,28.81); b.pitch=.15*beat(28.49,28.61,28.91);
    w.level=.201; w.ride=true;
  } else if(t<32.5) {
    const paddle = voice?.progress ?? u(30,32);
    const stroke = Math.max(0, sin(paddle*6*PI-.8));
    n.scale=.87; n.palm=.62*stroke; n.brow=.022; n.pitch=.06+.18*stroke;
    b.x=.63; b.size=.403; b.squash=.89-.095*stroke; b.lean=-.23-.12*stroke;
    b.nod=.28; b.paddle=stroke*(paddle>.66?1.26:.87); b.yaw=b.spin=-.7*r(31.82,32.5);
    w.level=.26; w.ride=true; w.spray=stroke; w.sprayX=.62;
  } else if(t<35.5) {
    place="spin"; n.scale=0;
    const turn = r(32.5,34.17);
    b.size=.565; b.x=.461; b.y=.362; b.incline=.8;
    b.spin=b.yaw=-.7-(5*PI-1.6)*turn-.9*r(34.36,35.42);
    b.turn=1.36*beat(32.51,33.85,34.47); b.wing=.76-.68*r(34.15,34.77);
    // Catch the lens once per revolution, after the leaf has gone by.
    b.nod=.28*Math.max(0,-sin(b.yaw+b.turn));
    b.lean=.18*sin(t*17)*beat(34.06,34.39,35.47); b.step=.19*beat(34.42,34.86,35.34);
    b.look=4*sin(t*13); b.roll=-.19*beat(34.26,34.75,35.3);
    b.nod+=.51*r(34.26,35.38);
    w.ring=.49+.052*sin(t*11); w.ringY=.42; w.ringX=.46;
    w.spray=u(34.08,34.66); w.sprayX=.47; w.sprayY=.42;
  } else if(t<39.5) {
    n.scale=1.015; n.x-=.024; b.x+=.045; n.doubt=beat(35.56,36.64,38.81); n.smile=.004+.022*r(38.26,38.79);
    n.roll=.13-.31*r(35.55,36.86); n.pitch=.21;
    // The leaf stops first. He tries to balance on alternate feet.
    // The pupil makes two more laps, finds her and only then answers.
    const fade = 1-r(36.03,37.88);
    const sway = (t-35.5)*6.85;
    const wobble = fade*sin(sway-.52);
    b.yaw=PI+.41*wobble; b.lean=.426*wobble; b.tail=-.31*Math.max(0,wobble); b.step=.27*wobble;
    b.dizzy=fade; b.look=4*PI*r(35.5,37.68)+.17;
    b.nod=.09+.44*fade*cos(sway)-nod(38.3);
    b.wing=.29+.43*fade; b.size=.39;
    w.ride=true; w.level=.222; w.height=.038*fade; w.crest=b.x+.16*wobble;
    w.dizzy=fade;
  } else if(t<45.5) {
    // Stay on the same axis all the way up. The wave runs out from under
    // him, he sinks, then the leaf follows him past her eyes like a rocket.
    const crouch = beat(42.15,42.71,42.96);
    const up = u(42.82,43.58);
    const follow = r(42.89,43.71);
    n.x=wide?.29:.225; n.y=.61; n.scale=.85+.14*r(42,43.99);
    n.palm=r(40.61,41.43)-r(42.03,42.65);
    n.pitch=.3-.46*r(41.22,42.07)+.35*r(42.1,42.74)-.355*follow;
    n.yaw=.45+.085*follow-.134*r(44.03,44.77);
    n.down=.012-.033*r(42.98,43.42);
    n.glance=.012-.018*r(44,44.22)+.014*r(44.57,44.78);
    n.brow=.021-.019*follow; n.eyes*=1+.14*follow; n.smile=.02*(1-r(42.1,42.55));
    n.oh=.83*r(43.06,43.63);
    b.size=.385; b.x=.658+.056*r(41.86,42.62)-(wide?.088:.055)*up;
    b.squash=1-.33*beat(40.23,41.19,41.73)-.38*crouch+.1*beat(42.8,43.12,43.6);
    b.lean=-.18+.36*r(41.26,42.31)-.3*crouch; b.wing=.64*r(41.25,41.94)-.46*r(42.1,42.72);
    b.nod=.37*r(42.47,42.88); b.tail=-.41*r(42.69,43.23);
    w.level=.23-.055*r(42.1,42.7); w.height=.11+.149*r(40.36,42.13);
    w.crest=-.17+.86*r(39.8,42.21)+.66*r(42.21,42.98); w.width=.316;
    w.ride=t<42.79;
    b.y=.206+.93*up**1.45; b.roll=.155+.205*r(42.79,43.14);
    w.streak=beat(42.83,43.21,43.88);
    w.spray=u(42.76,43.48); w.sprayX=.713; w.sprayY=.18;
  } else if(t<51.5) {
    place="shore";
    n.x=.423-.202*r(46.43,47.52); n.scale=.943;
    n.y=.652+.89*r(49.8,51.61); n.pitch=.34-.22*r(46.48,47.24)+.34*r(47.62,48.36);
    n.yaw=-.74+1.34*r(46.23,47.51); n.glance=-.014+.026*r(46,46.4);
    n.doubt=1-r(47.61,48.45); n.smile=-.002+.027*r(47.76,48.51);
    n.braid=.15+.53*r(46.34,47.28)+.13*sin(5*t)*(1-r(47.24,49.46));
    b.size=.349; b.wing=.71; b.lean=.13*sin(t*5); b.nod= -.84*r(48.95,49.66); b.yaw=-PI*r(48.46,48.91);
    b.look=-1.3*r(48.79,49.04); onTie=true; b.lift=3.1*(1-r(46.54,47.1));
    b.squash=1-.17*beat(47.01,47.13,47.43); b.roll=.11*sin(t*5);
    drop=.047*r(48.82,49.81); stretch=1+.8*beat(49.21,50.4,50.92);
  } else if(t<59) {
    place="lagoon";
    n.x=(wide?.675:.717)+.39*(1-r(54.6,55.53)); n.scale=.95;
    n.y=1.13-.581*r(54.72,55.5)+.009*beat(55.49,55.69,56.11);
    n.pitch=.21+.13*beat(57.28,57.88,58.4);
    n.lean=.85+.25*r(54.7,55.51); n.braid=.15; n.yaw=-.43; n.down=.014; n.glance=-.012;
    n.brow=.022; n.roll=-.085; n.smile=.028;
    b.x=.251; b.size=.377; b.wing=.74*(1-r(55.92,56.71)); b.flap=b.wing;
    b.lift=.52*(1-r(55.24,56.68)); b.nod=.49*(1-r(56.24,56.88))-.42*r(57.77,58.67);
    drop=.045*r(56.84,57.79); dropX=.093; dropY=.965-.79*u(57.98,58.88)**2; stretch=1.53;
    w.bank=true; w.level=.19; w.ride=true; w.spray=u(58.86,59.37); w.sprayX=.095; w.sprayY=.2;
  } else if(t<64) {
    // One uninterrupted tracking shot. The wings catch themselves,
    // fold, and stay folded. No offset between either sole and the deck.
    place="lagoon"; n.scale=0;
    b.size=wide?.471:.448; b.x=(wide?.248:.294)+(wide?.447:.319)*r(59,64);
    b.wing=.09+.91*beat(59.78,60.46,61.47); b.flap=.25*beat(59.76,60.24,60.57);
    b.look=-1.46*beat(60.13,60.76,61.66); b.nod=-.52*beat(60.39,60.97,61.63)+.16*r(61.7,62.76);
    b.squash=.96-.116*beat(59,60.91,61.59)+.04*r(61.78,62.42);
    b.lean=-.14*sin(t*3); b.tail=.21*cos(t*4)+.44*r(63.36,64);
    w.ride=true; w.level=.18; w.height=.179*r(59,60.1); w.width=.31;
    w.crest=b.x-.038+.095*sin((t-59)*2.12); w.wake=r(59,60);
    w.spray=u(63.61,64.14); w.sprayX=b.x+.123; w.sprayY=.34;
    pan=.066*r(59,64); zoom=1+.044*beat(59,60.94,63.98);
  } else {
    const tag=t>=75.5;
    place="sand";
    n.x=(wide?.682:.725)-.016*r(70.82,71.9); n.y=wide?.602:.573;
    n.lean=1.1; n.braid=.15; n.yaw=-.55+.376*r(64.72,65.37)-.41*r(69.7,71.49);
    n.pitch=.152-.095*beat(64.7,65.48,69.65); n.roll=-.16; n.scale=wide?1.124:1.012;
    n.glance=-.013; n.down=.01; n.cross=r(65.16,65.62)-r(69.38,69.8);
    n.brow=.023*beat(64.67,65.26,69.48); n.smile=.009+.022*r(68.51,69.49);
    n.oh=.52*beat(64.74,65.15,66.11);
    n.roll+=.24*sin((t-69.51)*25)*beat(69.43,69.72,70.08);
    n.eyes*=1-r(70.93,71.39);
    b.x=wide?.298:.245; b.size=.373; b.y=.177; b.wing=.28;
    b.lean=.15; b.nod=.089; b.look=.22;
    w.bank=true; w.level=.145; b.y=.172+.005*sin(4*t);
    if(!tag) {
      b.x+=.019*beat(67.42,68.58,69.72)-.46*r(72.31,73.2);
      b.nod+=.18*beat(65.27,66.13,67.13)-nod(72.16);
      b.wing+=.55*beat(67.57,68.6,69.36); b.turn=-.86*beat(67.36,68.54,69.62);
      b.lean-=.36*beat(67.12,68.72,69.74);
      drop=.053*(1-r(69.91,70.04)); onNose=true;
    } else {
      b.x-=.54*(1-r(75.69,76.91))-.031*beat(76.78,76.96,77.24);
      b.roll=.23*beat(76.66,76.95,77.28); b.lean+=.46*beat(76.68,76.96,77.38);
      b.tail=-.47*beat(78.05,78.39,78.57)+.64*beat(78.38,78.6,78.85);
      b.wing=.12; b.nod=-.14*beat(78.01,78.46,78.84);
      b.blink=beat(76.83,76.94,77.06);
      w.wake=1-r(76.7,76.98);
      n.eyes=.84*beat(77.77,78.13,78.97); n.peek=n.eyes>=.1; n.brow=.022*beat(77.75,78.14,79);
      n.doubt=beat(77.72,78.24,78.96); n.smile+=.009*r(78.96,79.22);
      onNose=true; drop=.052*r(78.47,78.59);
    }
    zoom=1+.054*beat(65,66.35,69.37);
  }
  return { n,b,w,place,drop,dropX,dropY,stretch,shoe,onTie,onNose,pan,zoom };
}

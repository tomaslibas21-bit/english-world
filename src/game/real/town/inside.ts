// The first few metres beyond the open doors, seen from the pavement.
import { type Kit, type V3, rng } from "../kit";
import { hex, mul } from "../street";
import { bottle } from "./lived";
import { SIGNS } from "./lists";

const dark = hex("#252529"), steel = hex("#909890"), pine = hex("#774830"), cream = hex("#e6d5aa");
export function garage(k: Kit) {
  const oil = hex("#1d4a4b"), gold = hex("#e5a528");
  k.box("stucco", 12.6, .01, -2.57, 4.58, .92, .04, { tint: oil, lm: 3 });
  k.box("steel", 12.6, .95, -2.57, 4.58, .055, .05, { tint: gold, lm: 1 });
  for (const x of [10.33, 14.87]) k.box("stucco", x, 0, -1.54, .04, .93, 2.04, { tint: oil, lm: 2 });
  // Tool board and the row of spanners, sockets and screwdrivers above the chest.
  k.box("steel", 11.6, .99, -2.5675, 2, 1.07, .065, { tint: dark, lm: 3 });
  k.box("wood", 11.6, 1, -2.05, 2.16, .055, .77, { tint: pine, lm: 4 });
  for (const z of [-2.32, -1.72]) k.box("steel", 12.59, 0, z, .045, 1, .045, { tint: dark, lm: 1 });
  for (let i = 0; i < 13; i++) {
    const x = 10.77 + .134 * i, l = .32 - .016 * (i % 7);
    k.box("steel", x, 1.53 - l, -2.52, .022, l, .03, { tint: steel, lm: 1 });
    k.box("steel", x, 1.5, -2.518, .064, i < 7 ? .052 : .124, .035, { tint: i < 7 ? steel : i % 2 ? gold : hex("#ba3921"), lm: 1 });
  }
  for (const y of [1.01,1.52]) {
    k.box("wood", 13.77, y, -2.4, 1.86, .055, .4, { tint: pine, lm: 2 });
    for (let i = 0; i < 8; i++) {
      const x = 13 + i * .213, t = i < 3 ? gold : i < 6 ? oil : hex("#a04123");
      k.box("gloss", x, y + .055, -2.33, .164, .272, .129, { tint: t, lm: 1, bevel: .015, fine: true });
      k.box("steel", x + .036, y + .323, -2.33, .061, .041, .06, { tint: dark, lm: 1 });
      k.rect("plain", [x - .066, y + .11, -2.263], [.132,0,0],[0,.124,0], { tint: cream, lm: 1 });
    }
  }
  // Blue air line left on a hook, with its coupling hanging down.
  k.tube("steel", [[10.3,1.41,-1.02],[10.67,1.41,-1.02],[10.67,1.49,-1.02]], .017, 5, { tint: steel, lm: 1 });
  k.tube("rubber", Array.from({length: 50}, (_,i): V3 => [10.51 + .013 * i / 5, 1.08 + .36 * Math.sin(i * .49), -1.02 + .29 * Math.cos(i * .49)]).concat([[10.65,.17,-.87]]), .017, 5, { tint: hex("#2187aa"), lm: 1 });
  k.box("steel",10.65,.12,-.87,.045,.086,.045,{ tint: gold, lm: 1 });
  k.box("glow", 11.62, 1.86, -2.49, 1.77, .05, .09, {tint: [1.18,1.08,.82], lm: 1});
}

export function bar(k: Kit) {
  const jade = hex("#206360"), amber = hex("#b87b3b"), r = rng(651);
  k.box("wood", 7, 0, -3.32, 6, 3.35, .18, {tint: pine, lm: 5});
  k.box("pavers", 7, -.06, -1.7, 6, .06, 3.4, {tint: cream, lm: 4});
  k.box("wood", 7, 3.31, -1.79, 6, .08, 3.1, {tint: pine, lm: 2, skip: "t"});
  for (const x of [4,10]) k.box("stucco",x,0,-1.7,.08,3.32,3.25,{tint: jade,lm:3});
  for (const z of [-2.55,-1.3]) k.box("wood",7,3.09,z,6,.22,.14,{tint:dark,lm:2,skip:"t"});
  k.box("wood", 7, 0, -2.08, 4.9, 1.1, .62, {tint: jade, lm: 5});
  k.box("wood", 7, 1.1, -2.08, 5, .08, .73, {tint: amber, lm: 3});
  for (let i=0; i<10; i++) k.box("wood", 4.76 + .5*i, .03, -1.756, .065, 1.06, .048, {tint: pine, lm: 1});
  for (const y of [1.28,1.82,2.4]) {
    k.box("wood", 7,y,-3.02,4.62,.054,.36,{tint:dark,lm:1});
    k.box("glow", 7,y+.062,-3.17,4.48,.028,.03,{tint:[.68,.29,.076],lm:1});
    for (let i=0; i<21; i++) if (r()>.2) bottle(k, 4.94 + i*.207, y+.054, -2.97, [jade,amber,cream][Math.floor(r()*3)], 1 + .62*r());
  }
  for (const x of [5.78,7.12,8.48]) {
    k.tube("steel", [[x,3.1,-1.35],[x,2.27,-1.35]],.012,4,{tint:dark,lm:1});
    k.lathe("gloss", x,2.13,-1.35,[[.28,0],[.27,.05],[.096,.18],[.045,.22]],16,{tint:jade, lm:2});
    k.lathe("glow", x,2.12,-1.35,[[0,-.045],[.07,-.04],[.274,0]],16,{tint:[2.2,1.47,.56],lm:1});
  }
}

export function drinks(k: Kit) {
  const blue = hex("#235685"), trim = hex("#152931"), r = rng(28);
  k.box("gloss", 0,.06,-.071,.92,1.8,.578,{tint:blue,lm:5,bevel:.025});
  k.box("steel",-.069,.48,.223,.656,1.27,.015,{tint:trim,lm:2});
  for (const [x,y,w,h] of [[0,.06,.92,.44],[0,1.67,.92,.19],[-.424,.5,.072,1.17],[.351,.5,.218,1.17]]) k.box("steel",x,y,.29,w,h,.14,{tint:blue,lm:3,bevel:.009,skip:""});
  k.box("glow",-.073,1.675,.363,.634,.106,.007,{tint:[.44,.78,.85],lm:1});
  SIGNS.push({ ...k.place([-.073,1.726,.369]),w:.608,h:.087,text:"Bebidas frías",fg:"#10283a",bg:"#e9fcff",edge:"#e9fcff" });
  for (let j=0; j<5; j++) {
    const y = .509 + .231*j;
    k.box("steel",-.07,y,.3,.63,.025,.146,{tint:steel,lm:1,skip:""});
    k.box("steel",-.07,y+.069,.354,.63,.009,.012,{tint:dark,lm:1});
    for(let i=0; i<6; i++){
      if (j === 1 && i === 4) continue;
      const x=-.33+i*.103, c = hex(["#ae261c","#df7d21","#418849","#692a16","#2460aa"][(j+Math.floor(i/2))%5]);
      k.lathe("gloss",x,y+.025,.296,[[.038,0],[.038,.125],[.016,.156],[.016,.177],[0,.18]],8,{tint:mul(c,.77 + .32*r()),lm:.5,noCast:true});
      k.lathe("gloss",x,y+.06,.296,[[.039,0],[.039,.061]],8,{tint:j%2?cream:mul(c,1.65),lm:.5,noCast:true});
      k.rect("plain",[x-.022,y+.077,.336],[.044,0,0],[0,.024,0],{tint:j%2?mul(c,.83):cream,lm:.5});
      k.box("steel",x,y+.2,.296,.032,.016,.034,{tint:j%2?c:cream,lm:.5});
      k.rect("plain",[x-.03,y+.004,.374],[.059,0,0],[0,.014,0],{tint:cream,lm:.5});
    }
  }
  k.box("rubber",.35,.86,.37,.175,.614,.024,{tint:dark,lm:1});
  k.box("glow",.35,1.36,.387,.128,.062,.009,{tint:[.12,.54,.32],lm:1});
  for (let j=0;j<4;j++) for(let i=0;i<3;i++) k.box("steel",.30+i*.05,1.1+j*.052,.39,.036,.034,.02,{tint:steel,lm:.5});
  k.box("steel",.35,.92,.39,.105,.068,.025,{tint:steel,lm:1});
  k.box("rubber",.35,.945,.405,.08,.012,.012,{tint:dark,lm:.5});
  k.box("rubber",-.063,.19,.367,.618,.205,.026,{tint:trim,lm:1});
  k.box("steel",-.063,.335,.384,.55,.033,.025,{tint:steel,lm:1});
  for(let i=0;i<6;i++) k.box("rubber",.36,.17+i*.028,.361,.128,.01,.004,{tint:trim,lm:.5});
}

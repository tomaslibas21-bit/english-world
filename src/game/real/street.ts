import type { Kit, V3 } from "@/game/real/kit";
import { COLORS, hex } from "@/game/real/street-shared";
import { ironPost } from "@/game/real/town/parts";
export * from "@/game/real/street-shared";

// These seven flower tubs are now planted by s3-planting.ts.
export const POTS: [number, number, number][] = [];

// The terminal itself is a lot in buildings.ts. The taxi shelter, kerbside
// furniture and street lamps keep their original places on the walk.
export function buildAirport(k: Kit) {
  const C=COLORS, white=hex("#f6f1e7"), iron=hex("#243931");
  k.at(129.1,.152,3.25,0,()=>{
    const s={tint:iron,lm:6};
    for(const z of [-1.23,1.23]) {
      const h=z<0?2.34:2.78;
      for(const x of [-2.35,0,2.35]) {
        k.box("steel",x,0,z,.133,h,.133,{tint:white,lm:6});
        k.box("hammered",x,0,z,.228,.186,.228,{lm:4});
        k.box("trim",x,h-.062,z,.214,.062,.214,{tint:white,lm:3,skip:"t"});
      }
      k.box("trim",0,h,z,5.25,.182,.197,{tint:white,lm:4,skip:""});
    }
    const a=1.625, y=2.455, pitch=.44/2.46, rise=2*a*pitch;
    k.rect("slate",[-2.755,y+.157,-a],[5.51,0,0],[0,rise,2*a],{lm:5,flip:true});
    k.rect("trim",[-2.755,y,-a],[5.51,0,0],[0,rise,2*a],{lm:4,tint:white});
    for(const t of [-1,1]) {
      k.rect("trim",[t*2.755,y,-a],[0,.157,0],[0,rise,2*a],{lm:4,flip:t<0,tint:white});
      k.box("trim",0,y+(t>0?rise:0),t*a,5.535,.158,.057,{tint:white,lm:4,skip:t>0?"n":"s"});
    }
    // the bench: planks on iron legs
    k.at(-0.5, 0, 0.55, 0, () => { for (let i = 0; i < 4; i++) k.box("wood", 0, 0.43, -0.2 + i * 0.13, 2.3, 0.04, 0.11, { tint: C.wood, lm: 16, bevel: 0.008, skip: "" , off: [i * 0.7, i * 0.33] }); for (let i = 0; i < 3; i++) for (const back of [0, 0.022]) k.grid("wood", [[[-1.15, 0.6 + i * 0.14, 0.27 + i * 0.035 + back], [1.15, 0.6 + i * 0.14, 0.27 + i * 0.035 + back]], [[-1.15, 0.71 + i * 0.14, 0.297 + i * 0.035 + back], [1.15, 0.71 + i * 0.14, 0.297 + i * 0.035 + back]]].map((q) => q.map(([a, b, c]): V3 => [back ? a : -a, b, c])), { tint: C.wood, lm: 14, off: [i, i * 0.4] }); for (const x of [-0.95, 0.95]) { k.box("steel", x, 0, -0.16, 0.06, 0.43, 0.06, s); k.tube("steel", [[x, 0, 0.26], [x, 0.44, 0.24], [x, 1.02, 0.4]], 0.028, 6, { tint: C.teal, lm: 6 }); k.box("steel", x, 0.38, 0.02, 0.062, 0.05, 0.5, s); } });
  });
  // A raised bed between the shelter and the terminal.
  k.box("granite",131.2,.15,9.4,4.2,.55,6.4,{lm:6,bevel:.025});
  k.rect("soil",[129.3,.704,12.4],[3.8,0,0],[0,0,-6],{lm:4,noCast:true});
  // bollards, the stand's sign on its pole, street lamps
  for (const z of [-15.4, -14.4, -1.2, 1.6]) k.lathe("steel", 131, 0.15, z, [[0.085, 0], [0.085, 0.8], [0.075, 0.86], [0.045, 0.9], [0, 0.91]], 14, { tint: hex("#4c5a5e"), lm: 8 });
  // The street lamp in town/plan.ts doubles as the north post of the Taxi sign.
  k.lathe("steel",125.95,.152,1.77,[[.096,0],[.096,.045],[.057,.115],[.041,.435],[.036,2.87],[.069,2.91],[.051,2.98],[0,3.015]],8,{tint:iron,lm:3});
  k.box("steel",125.95,2.32,.95,.128,.64,1.6,{tint:iron,lm:5,skip:"",bevel:.012});
  // A short cast standard under the rental canopy. Keep the iron foot
  // in its socket and the top of the globe below the low edge of the cloth.
  k.lathe("steel",90,.15,0,[[.192,0],[.192,.075],[.144,.13],[.104,.41],[.089,.45],[.091,.49],
    [.052,.54],[.043,1.945],[.075,1.972],[.071,2.01],[.101,2.068]],10,{tint:C.iron,lm:3});
  k.lathe("milk",90,2.216,0,[[.09,0],[.157,.081],[.177,.188],[.146,.291],[.078,.356],[0,.37]],12,
    {tint:[1.02,.92,.72],lm:3});
  for (const [x, z] of [[118.2, 0.2], [103.5, 0.05], [134.6, -33.3], [107.6, -19.9], [90, -15.7]]) {
    ironPost(k, x, z, 0.15);
    k.lathe("gloss", x, 3.62, z, [[0.09, 0], [0.17, 0.08], [0.21, 0.22], [0.17, 0.37], [0.08, 0.45], [0, 0.46]], 16, { tint: [0.95, 0.9, 0.8], lm: 4 });
  }
}

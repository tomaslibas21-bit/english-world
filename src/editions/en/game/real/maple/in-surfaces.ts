// Painted once, when a room first asks for the material. The wall and floor keep their usual shaders.
// The number of boards, threads and joints across the square must be whole, even in the grain.
import { SURFACES } from "@/game/real/surfaces";
import { MORE, type Def } from "@/game/real/more";

function finish(name: string, s: number, d: number, glsl: string, look: Partial<Def> = {}, big = false) {
  SURFACES[name] = { s, d, glsl, big };
  MORE[name] = { surf: name, special: "in", env: 0.45, ...look };
}

// Boards running along u. Two nails at each end, a few split ends and a wandering line of wear.
const oak = (block: boolean) => `
  vec2 count = vec2(${block ? "3., 25." : "2., 16."});
  float row = floor(p.y*count.y), shift = h1(vec2(row, 2.71));
  vec2 q = p*count + vec2(shift*2.,0.), id = mod(floor(q),count), f = fract(q);
  float seed = h1(id+2.7), tone = h1(id+9.1);
  vec2 u = p + seed, e = min(f, 1.-f);
  vec3 b = cellsx(u*vec2(4.,14.),vec2(4.,14.),.78);
  float k = b.x * (1.+.45*vn(u*92.,92.)), knot = step(.78,b.z)*(1.-smoothstep(.055,.175,k));
  float bend = fbm(u*vec2(4.,11.),vec2(4.,11.),4) + step(.78,b.z)*.26*(1.-smoothstep(.10,.52,k));
  float ray = vnx(u*vec2(14.,246.)+bend*vec2(1.,23.),vec2(14.,246.));
  float ring = fract(u.y*59.+bend*7.4+ray*.15), fleck = vnx(u*vec2(96.,480.),vec2(96.,480.));
  float line = smoothstep(.62,.95,ring)*(1.-smoothstep(.95,1.,ring));
  float worn = smoothstep(.32,.68,fbm(p*vec2(5.,2.),vec2(5.,2.),5));
  float gap = min(e.x*count.y/count.x,e.y)+.008*(fleck-.5);
  float edge = smoothstep(.002,.021,gap), bevel = smoothstep(.003,.051,gap);
  float split = smoothstep(.81,.98,vnx(u*vec2(5.,174.)+bend*3.,vec2(5.,174.)))*(1.-smoothstep(.01,.17,e.x));
  float nail = ${block ? "0." : "1.-smoothstep(.009,.028,length(vec2(e.x*8.-.19, e.y-.186) + (h2(id)-.5)*.043))"};
  vec3 timber = mix(vec3(.48,.43,.39),vec3(.94,.92,.89),seed*.52+tone*.48);
  timber *= (.74 + .30*ray + .23*fleck - .17*line)*(1.-knot*.68-split*.43);
  timber *= (.65+.35*bevel)*(.18+.82*edge);
  col = mix(timber*(.95+.13*worn),vec3(.094,.085,.076),nail);
  h = .07+.38*edge+.24*bevel+.05*seed+.055*ray+.056*fleck-.032*line-.31*nail-.19*split;
  r = mix(.84,.55-.17*worn+.08*ray,edge)-.11*nail;`;
finish("floorboards", 3.52, .006, oak(false), { special: "floor", env: 1.13, rough: .87 }, true);
finish("butcherBlock", 1.1, .0014, oak(true), { env: .92, rough: .85 }, true);

const paint = `
  float brush = vnx(p*vec2(176.,5.),vec2(176.,5.)), flake = fbm(p*110.,110.,2);
  float age = fbm(p*4.,4.,5), coat = .92+.05*brush+.045*flake+.064*(age-.5);`;
finish("beadboard", 1.44, .005, paint + `
  float x = p.x*12., t = abs(fract(x)-.5), joint = 1.-smoothstep(.005,.028,.5-t);
  float bead = 1.-smoothstep(.005,.041,abs(.439-t)), lip = 1.-smoothstep(.003,.02,abs(.393-t));
  col = vec3(coat*(.96+.052*h1(vec2(floor(x),4.)))*(1.-.49*joint-.23*lip+.036*bead));
  h = .54+.036*brush+.06*flake+.31*bead-.48*joint-.25*lip; r = .54+.11*age+.19*joint;`, {}, true);
for (const high of [false,true]) finish(high ? "raisedPanel" : "flatPanel", .96, .013, paint + `
  vec2 a = abs(fract(p*vec2(2.,1.))-.5)*vec2(.48,.96);
  float t = min(.24-a.x,.48-a.y), rim = smoothstep(.041,.045,t)-smoothstep(.046,.051,t);
  float groove = smoothstep(.047,.052,t)-smoothstep(.054,.06,t);
  float field = smoothstep(.05,.067,t), bevel = ${high ? "smoothstep(.072,.103,t)" : "0."};
  h = .68+.026*flake+.018*brush+.18*rim-.31*field-.27*groove+.42*bevel;
  col = vec3(coat*(1.+.03*rim-.35*groove-.12*field+.104*bevel)); r = .54+.1*age;`, { env: .6 });

finish("pressedTin", .92, .009, `
  vec2 a = abs(fract(p*2.)-.5), b = vec2(max(a.x,a.y),min(a.x,a.y));
  float u = b.x, v = b.y, l = length(a), wear = fbm(p*12.,12.,4), pits = vn(p*196.,196.);
  float rim = min(abs(u-.464),abs(u-.411)), ring = min(abs(l-.34),abs(l-.097));
  float leaf = length((b-vec2(.214,.107))*vec2(.8,1.55));
  float d = min(min(rim,ring), min(abs(leaf-.077),abs(length(a-.317)-.053)));
  float roll = 1.-smoothstep(.002,.017,d), boss = 1.-smoothstep(.015,.083,l);
  float groove = 1.-smoothstep(.002,.012,abs(d-.019)), join = smoothstep(.481,.499,u);
  col = vec3(.91,.89,.86)*(.92+.11*wear+.04*pits+.03*roll-.15*groove-.37*join);
  h = .36+.3*roll-.12*groove+.4*boss+.12*smoothstep(.33,.365,l)-.3*join+.034*pits;
  r = .41+.24*wear+.11*groove;`, { env: .85, metal: .16 }, true);

// Soft old edges, the occasional dark header, pale mortar pressed into the low spots.
for (const white of [false,true]) finish(white ? "paintedBrick" : "oldBrick", 1.32, .012, `
  vec2 q = p*vec2(6.,18.); q.x += .5*mod(floor(q.y),2.);
  float s = h1(mod(floor(q),vec2(6.,18.))+3.3);
  float coarse = fbm(p*19.+s,19.,4), grit = fbm(p*182.,182.,2), dust = fbm(p*4.,4.,4);
  vec2 b = abs(fract(q)-.5)*vec2(3.,1.);
  float dist = .17 - length(max(b-vec2(1.33,.33),0.)) + (coarse-.5)*.086+(grit-.5)*.071;
  float face = smoothstep(.035,.078,dist), top = smoothstep(.048,.15,dist);
  vec3 clay = mix(vec3(.216,.084,.052), vec3(.57,.231,.128),s);
  clay = mix(clay, vec3(.15,.077,.061),step(.919,s)*.86);
  col = ${white ? "vec3(.83+.12*face)" : "mix(vec3(.58,.52,.444),clay,face)"}
    * (.68+.21*dust+.27*grit+.18*coarse)*(.85+.15*top);
  h = .07+.24*face+.22*top+.13*grit+.14*coarse+.11*s; r = .88-.09*face;`, {}, true);
finish("soapstone", 1.6, .0013, `
  float a = fbm(p*5.,5.,6), b = fbm(p*38.,38.,4), g = vn(p*210.,210.);
  float l = abs(fract(p.x*2.+p.y+a*1.9+b*.151)-.5), vein = 1.-smoothstep(.001,.012,l);
  col = mix(vec3(.27,.29,.28),vec3(.93),a*.43+b*.24+g*.12+vein*(.27+.11*a));
  h = .53+.093*g+.048*b-.07*vein; r = .28+.2*a+.09*g;`, { env: 1.12 }, true);

const threads = `
  vec2 t = p*128.; float twill = sin(6.283185*t.x)*sin(6.283185*t.y);
  float fiber = vnx(p*vec2(152.,29.),vec2(152.,29.)), nap = fbm(p*12.,12.,4);
  h = .34+.10*twill+.19*fiber+.14*nap; r = .96;`;
finish("woolRug", .64, .0032, threads + `
  float knot = abs(sin(3.141593*(t.y*.5+.2*nap)))*abs(sin(3.141593*t.x*.5));
  col = vec3(.61+.23*fiber+.19*nap+.10*twill+.18*knot); h += .19*knot;`, { env: .16 }, true);
finish("braid", .48, .007, threads + `
  float row = floor(p.y*16.), v = fract(p.y*16.), a = abs(v-.5);
  float plait = abs(fract(p.x*24.+a*1.08+row*.5)-.5)*2., seam = smoothstep(.31,.5,a);
  vec3 yarn = mod(row,8.) < 2. ? vec3(.13,.185,.21) : mod(row,4.) < 1. ? vec3(.41,.19,.12) : vec3(.65,.52,.35);
  col = yarn*(.83+.24*nap+.2*fiber+.12*twill-.37*seam-.25*plait);
  h = .48+.26*(1.-plait)-.32*seam+.1*twill+.09*fiber;`, { env: .17 }, true);
for (const tartan of [false,true]) finish(tartan ? "tartan" : "gingham", .48, .0018, threads + `
  vec2 b = abs(fract(p*${tartan ? "3." : "10."})-.5);
  vec2 dye = step(vec2(.25),b);
  ${tartan ? `vec2 gold = 1.-smoothstep(vec2(.003),vec2(.011),abs(b-.112));
  vec2 bar = step(vec2(.31),b)-step(vec2(.36),b);
  col = mix(vec3(.34,.075,.05),vec3(.03,.095,.073),.48*(dye.x+dye.y));
  col = mix(col,vec3(.014,.019,.027),.64*max(bar.x,bar.y));
  col = mix(col,vec3(.86,.64,.32),.59*max(gold.x,gold.y));` : `col = mix(vec3(.96,.93,.87),vec3(.47,.065,.044),.5*(dye.x+dye.y));`}
  col *= .81+.22*nap+.16*fiber+.1*twill;`, { env: .2, two: true }, true);
finish("linoleum", 1.2, .0009, `
  vec3 fleck = cells(p*153.,153.,1.);
  float a = fbm(p*vec2(9.,23.),vec2(9.,23.),5), b = fbm(p*89.,89.,3);
  float speck = (fleck.z-.5)*(1.-smoothstep(.08,.38,fleck.x));
  col = vec3(.67+.34*a+.16*b+.38*speck); h = .52+.08*b+.04*speck; r = .46+.18*a;`, { special: "floor", env: .93 }, true);

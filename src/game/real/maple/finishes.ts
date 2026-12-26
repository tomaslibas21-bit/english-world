// All the grain, joints and wear are painted once, including the heights for the normal maps.
// The colours here are linear. Only the paint and the trim take the full colour of the piece.
import type { Surface } from "@/game/real/surfaces";
import type { Def } from "@/game/real/more";

const brush = `
  float haze = fbm(p*4.,4.,4), fleck = fbm(p*83.,83.,3), grit = vn(p*418.,418.);
  vec2 freq = vec2(7.,224.);
  float grain = fbm(p*freq + vec2(0.,3.*haze),freq,3);
  float chip = .34*haze+.27*fleck+.22*grit+.17*grain;
`;

function shingles(slate: boolean): Surface {
  const count = slate ? "vec2(8.,10.)" : "vec2(13.,14.)";
  return { s: 2.24, d: slate ? .009 : .014, big: true, glsl: `
    vec2 count = ${count};
    float g = vn(p*453.,453.), knot = fbm(p*6.,6.,4);
    vec2 q = p*count; float row = mod(floor(q.y),count.y);
    q.x += .5*mod(row,2.) + ${slate ? "0." : ".32*h1(vec2(row,7.))"};
    vec2 id = mod(floor(q),count), f = fract(q);
    float a = h1(id+2.7), b = h1(id+6.9), w = (g-.5)*.014;
    float edge = min(f.x,1.-f.x) + w, y = f.y + w, lap = 1.-f.y + w;
    vec2 fr = vec2(260.,9.);
    float fiber = fbm(p*fr+vec2(knot*3.,0.)+b*32.,fr,3), cloudy = fbm(p*24.+a*5.,24.,4);
    float line = smoothstep(.001,.025,edge)*smoothstep(.0,.022,lap);
    float cut = smoothstep(-.014,.0,-(abs(f.x-.16-b*.6)+w))*smoothstep(-.42,.0,-y)*step(.66,a);
    float glow = smoothstep(-.06,-.018,-y), shadow = smoothstep(-.14,-.02,-lap);
    ${slate ? `col = mix(vec3(.047,.054,.068),vec3(.119,.135,.153),a)*(.73+.38*cloudy+.14*g+.06*knot);
    float grain = cloudy; r = .70+.18*b;` : `col = mix(vec3(.183,.164,.147),vec3(.319,.301,.286),a)*(.42+.74*fiber+.25*cloudy+.21*g);
    col = mix(col,vec3(.36,.34,.31),smoothstep(.53,.8,knot)*.35);
    float grain = fiber; r = .86;`}
    col *= (.32+.68*line)*(1.-.56*shadow+.18*glow-.58*cut);
    h = .07+.30*line+.38*(1.-f.y)+.11*grain+.07*g+.05*b-.19*cut;
  ` };
}

function bond(walk: boolean): Surface {
  return { s: 2.4, d: walk ? .011 : .008, big: true, glsl: `
    vec2 count = vec2(12.,${walk ? "24." : "32."});
    float sand = vn(p*482.,482.), grit = fbm(p*190.,190.,3), cloudy = fbm(p*12.,12.,4), big = fbm(p*4.,4.,4);
    vec2 q = p*count;
    q.x += mod(floor(q.y),2.)*.5 + .06*h1(vec2(mod(floor(q.y),count.y),3.7));
    vec2 id = mod(floor(q),count), f = fract(q), edge = min(f,1.-f)*2.4/count;
    float a = h1(id+.7), b = h1(id+1.6), c = h1(id+5.7);
    float pit = max(0.,.42-grit)*.018, d = min(edge.x,edge.y)-.35*length(max(.012-edge,0.))+(cloudy-.5)*.005+(sand-.5)*.003-pit;
    float stone = smoothstep(.0015,.005,d), top = smoothstep(.003,.012,d);
    float mid = fbm(p*34.+b*7.,34.,4), soot = smoothstep(.66,.93,b);
    vec3 brick = mix(${walk ? "vec3(.145,.065,.048),vec3(.317,.144,.097)" : "vec3(.18,.048,.025),vec3(.422,.141,.073)"},a);
    brick = mix(brick,vec3(.104,.069,.061),soot*${walk ? ".55" : ".81"});
    brick *= (.39+.28*big+.28*mid+.32*grit+.26*sand+.12*cloudy);
    brick += vec3(.114,.111,.098)*smoothstep(.58,.78,grit*.56+mid*.44)*(.4+c);
    vec3 lime = ${walk ? "mix(vec3(.093,.069,.049),vec3(.107,.119,.047),smoothstep(.53,.76,cloudy*.5+big*.5))" : "vec3(.47,.389,.31)"} * (.40+.74*sand+.42*grit);
    col = mix(lime,brick,stone)*(.8+.2*top+.12*smoothstep(-.005,-.002,-d));
    h = .06+.21*stone+.32*top+.14*grit+.10*mid+.13*c+.06*sand-.7*pit*50.;
    r = .97-top*(.08+${walk ? ".23" : ".08"}*cloudy);
  ` };
}

export const finishes: Record<string, Surface> = {
  clapboard: { s: 2.64, d: .012, big: true, glsl: brush + `
    float t = p.y*24., row = mod(floor(t),24.), y = fract(t), a = h1(vec2(row,6.3));
    float nail = length(vec2((fract(p.x*6.+.03)-.5)*.44,(y-.18)*.11));
    float head = smoothstep(-.005,-.0015,-nail)*step(.22,h1(vec2(mod(floor(p.x*6.+.03),6.),row)));
    float seam = abs(fract(p.x+.5+floor(a*6.)/6.)-.5)*2.64;
    float joint = smoothstep(-.0045,-.001,-seam)*step(.46,a);
    float under = smoothstep(.82,1.,y+.022*(grit-.5)), lip = smoothstep(-.077,-.015,-y);
    float flake = smoothstep(.791,.85,chip+.091*lip+.05*under);
    col = vec3(.938,.933,.919)*(.78+.09*a+.14*grain+.11*haze+.055*grit);
    col *= (1.-.64*under-.46*head-.52*joint+.10*lip);
    col = mix(col,vec3(.46,.372,.283)*(.6+grit),flake);
    h = .09+.64*(1.-y)+.09*grain+.05*grit-.24*head-.16*joint-.10*flake;
    r = .74+.10*grain+.12*flake;
  ` },
  trim: { s: .93, d: .0018, glsl: brush + `
    float raw = smoothstep(.704,.79,chip);
    col = vec3(.92,.916,.895)*(.81+.22*grain+.08*haze+.055*grit);
    col *= 1.-.46*raw; h = .38+.24*grain+.12*grit-.3*raw; r = .67+.15*grain+.25*raw;
  ` },
  // The cut edge of each slat is bright, the back under the next one nearly black.
  louver: { s: .48, d: .009, glsl: `
    float y = fract(p.y*12.), g = vn(p*93.,93.);
    col = vec3(1.)*(.44+.5*(1.-y)+.14*g-.28*smoothstep(.74,.97,y));
    h = .85-y*.68+.07*g; r = .65;
  ` },
  cedar: shingles(false), slate: shingles(true), redbrick: bond(false), paving: bond(true),
  // Dressed treads and caps are cut from one piece. Leave the marks of the hammer.
  hammered: { s: .96, d: .0038, glsl: `
    float g = vn(p*242.,242.), cloudy = fbm(p*9.,9.,4);
    vec3 quartz = cells(p*127.,127.,1.), hit = cells(p*87.,87.,.74);
    float speck = smoothstep(-.49,-.21,-quartz.x)*(quartz.z-.5);
    float pit = smoothstep(-.37,-.08,-hit.x)*(.55+.45*hit.z);
    float rim = smoothstep(-.16,-.01,-abs(hit.x-.36))*hit.z;
    col = vec3(.34,.32,.294)*(.61+.32*cloudy+.44*g+.87*speck-.35*pit+.19*rim);
    h = .44+.25*g+.23*speck-.39*pit+.15*rim; r = .82+.12*pit-.16*speck;
  ` },
  granite: { s: 1.92, d: .006, big: true, glsl: `
    vec2 q = p*vec2(2.,6.); q.x += .5*mod(floor(q.y),2.);
    vec2 id = mod(floor(q),vec2(2.,6.)), f = fract(q), e = min(f,1.-f)*vec2(.96,.32);
    float a = h1(id+.87), g = vn(p*482.,482.), cloudy = fbm(p*8.,8.,5), split = fbm(p*48.+a*2.,48.,4);
    vec3 quartz = cells(p*199.,199.,1.);
    float speck = smoothstep(-.5,-.2,-quartz.x)*(quartz.z-.5), edge = min(e.x,e.y)+.004*(g-.5);
    float face = smoothstep(.002,.0105,edge);
    col = vec3(.34,.32,.294)*(.29+.29*cloudy+.45*split+.42*g+.24*a+.81*speck);
    col *= .29+.71*face+.16*smoothstep(-.014,-.007,-edge);
    h = .06+.30*face+.24*split+.19*g+.15*speck+.08*a; r = .88+.10*g-.13*speck;
  ` },
};

export const paints: Record<string, Def> = {
  clapboard: { surf: "clapboard", special: "wall", env: .36, more: { key: "lap", alb: `
    float worn = smoothstep(.785,.865,.24*mac+.4*mn(mq*vec2(23.,31.))+.36*mn(mq*131.)+.15*foot+.09*step(.69,gH));
    alb = mix(alb,vec3(.28,.209,.154)/max(vColor.rgb,vec3(.03)),worn*.67);` } },
  trim: { surf: "trim", env: .65 }, louver: { surf: "louver", env: .5 },
  slate: { surf: "slate", env: .43 }, cedar: { surf: "cedar", env: .3 },
  redbrick: { surf: "redbrick", special: "wall", env: .3 },
  granite: { surf: "granite", env: .53 }, hammered: { surf: "hammered", rough: .87, env: .53 },
  paving: { surf: "paving", special: "ground", env: .6 },
  gingham: { surf:"plain", rough:1.55, env:.18, more:{key:"checks",alb:`
    vec2 weave = vMapUv*13., a = smoothstep(vec2(.0),max(fwidth(weave),vec2(.02)),.25-abs(fract(weave)-.5));
    alb *= mix(vec3(.85,.735,.605),vec3(.29,.012,.01),.5*(a.x+a.y));`}},
  buntingCloth: { surf: "plain", two: true, rough: 1.44, env: .3 },
  lampBrass: { surf: "trim", metal: .84, rough: .53, env: 1.6 },
};

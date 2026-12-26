// The same fine grain continues under the jaw and onto the limbs. All locations
// are in the undeformed pose, in mm. Cross-fade two oblique projections so the
// pattern stays on the skin even at a wrist, at a UV cut or under a turning chin.
export const DERMIS = `
float gHeight = 0.;
float bell(float x) { return exp(-x*x); }
float grain(vec2 q, vec2 at, vec2 scale) {
  // Fold a clean patch of the scan at its borders. Preserve the footprint at a fold.
  vec2 texel = scale/vec2(360.,268.);
  vec2 uv = (at + vec2(180.,170.))/vec2(360.,268.);
  uv += texel*(abs(fract(q)*2.-1.)-.5);
  return textureGrad(uFaceN,uv,2.*texel*dFdx(q),2.*texel*dFdy(q)).b-.5;
}
// Distal joint, direction, length and half-width measured on each rig.
// Working in the resting hand keeps each nail on its own finger in a grip.
vec2 nail(vec3 p, vec3 base, vec3 axis, float len, float radius, bool thumb) {
  vec3 t = normalize(axis), side = normalize(cross(t,thumb ? vec3(0.,0.,1.) : vec3(0.,-1.,0.)));
  vec3 d = p-base;
  float up = dot(d,cross(side,t)), along = dot(d,t)/len;
  vec2 a = abs(vec2((dot(d,side)+.85)/radius,(along-.676)/.266));
  float border = 1.-length(a*a);
  float mask = smoothstep(-.17,.23,border)*smoothstep(.15,1.9,up);
  // Clip in the depth direction too. In the bind pose a thigh can sit
  // on the same ray as the nail, several centimetres past the fingertip.
  mask *= 1.-smoothstep(1.6*radius,2.*radius,up);
  return vec2(mask,mask*smoothstep(.845,.914,along));
}
vec2 nails(vec3 v, float m) {
  // Select by finger before projecting. The thumb overlaps the first
  // finger in depth but its tip sits higher in the resting pose.
  if (v.y>mix(793.,828.,m) && v.z>mix(146.,175.,m))
    return nail(v,mix(vec3(140.1,823.9,154.5),vec3(179.,867.8,181.3),m),
      vec3(-.275,-.92,.28),mix(27.,32.5,m),mix(5.5,6.6,m),true);
  if (v.z>mix(137.,157.,m))
    return nail(v,mix(vec3(131.,768.9,147.3),vec3(167.3,800.4,171.5),m),
      vec3(-.80,-.60,.135),mix(24.6,29.7,m),mix(4.55,5.75,m),false);
  if (v.z>mix(115.,128.,m))
    return nail(v,mix(vec3(125.1,753.4,123.6),vec3(161.7,781.6,141.8),m),
      mix(vec3(-.81,-.55,.21),vec3(-.85,-.51,.12),m),mix(23.4,28.9,m),mix(4.65,5.7,m),false);
  if (v.z>mix(93.,101.,m))
    return nail(v,mix(vec3(126.4,759.6,102.3),vec3(164.,789.7,115.2),m),
      mix(vec3(-.89,-.45,.11),vec3(-.93,-.37,.03),m),mix(24.7,30.3,m),mix(4.35,5.4,m),false);
  return nail(v,mix(vec3(130.,777.1,79.9),vec3(170.2,811.5,87.5),m),
    mix(vec3(-.94,-.33,.07),vec3(-.97,-.26,-.01),m),mix(18.6,22.9,m),mix(3.46,4.35,m),false);
}
void skinDetail(vec3 rest, vec3 n, float mask, float man, inout vec3 c, inout float rough) {
  vec3 p = rest*1000.;
  float x = abs(p.x), y = p.y, z = p.z;
  vec2 a = vec2(p.x+.31*z, y-.34*z), b = vec2(z-.24*p.x, y+.38*p.x);
  float footprint = max(length(dFdx(p)),length(dFdy(p)));
  float nearSkin = 1.-smoothstep(.45,2.4,footprint);
  float variation = pn(a*.046+.27*pn(b*.032))-.5;
  float t = .7*pn(b*.082)+.3*pn(a*.123)-.5;
  float flecks = pn((a+.5*b)*.39);
  float grainA = grain((a+2.8*t+vec2(.13*y,-.16*p.x))/vec2(53.,37.),vec2(-31.,-26.),vec2(23.,16.));
  float grainB = grain((b+1.6*variation)/vec2(50.,36.),vec2(32.,-25.),vec2(23.,17.));
  float pores = mix(grainA,grainB,clamp(.17+.52*abs(n.x)+.20*variation,.08,.91));
  float marks = smoothstep(.83,.99,flecks)*smoothstep(.02,.31,t);
  float red = 0., crease = 0., vein = 0.;
  if (mask > .001) {
    float wrist = mix(882.,941.,man), knuckle = wrist-mix(81.,97.,man);
    float elbow = mix(1099.,1198.,man), knee = mix(512.,552.,man);
    float arm = smoothstep(122.+40.*man,161.+46.*man,x);
    float dorsal = smoothstep(.2,.8,n.x*sign(p.x));
    float joints = bell((y-knuckle+(.22*z-25.))/16.)*dorsal;
    float bend = bell((y-elbow-3.*t)/34.)*(.54-.39*n.z);
    float patella = bell((y-knee-6.*variation)/42.)*smoothstep(.22,.96,n.z);
    float tendons = bell((fract((z+.16*(y-knuckle))/mix(19.,23.,man))-.5)*5.);
    red = arm*(bend+joints*(.81+.42*tendons)) + patella;
    c *= 1.+mask*.052*dorsal*tendons*bell((y-knuckle-36.)/40.)*arm;
    // The radial vein forks towards the knuckles. It lies below the pigment.
    float d = y-wrist;
    float path = z - mix(86.,98.,man)+.31*d + 6.*sin(d*.039) + 3.*variation;
    float forks = bell((path+.24*d-11.)/2.1)*smoothstep(-8.,38.,-d);
    vein = arm*smoothstep(-98.,-57.,d)*smoothstep(-214.,-104.,-d) *
      (.58+.85*t)*max(bell(path/3.2),forks)*(.34+.66*abs(n.x));
    float wristLine = d-6.*sin(.042*z)-5.*variation;
    crease = arm*(bell(wristLine/1.1)+.46*bell((wristLine-6.)/.85))*(1.-dorsal);
    float throat = y-mix(1589.,1731.,man)+132.-.006*x*x+2.7*t;
    float neck = smoothstep(-82.,-46.,-x)*smoothstep(5.,40.,z);
    crease += neck*(.56*bell(throat/1.0)+.33*bell((throat+15.+2.*variation)/.87));
    // Shadow that the jaw casts on the throat even in broad, diffuse light.
    float hollow = neck*bell((throat-21.)/37.)*smoothstep(-125.,-83.,-z);
    c *= 1.-mask*.16*hollow;
  }
  float fine = clamp(1.03*pores-.33*marks,-.38,.22)*nearSkin;
  c *= vec3(1.)+mask*(vec3(.11,.083,.061)*variation+vec3(.12,.15,.13)*t
       + vec3(.050,-.102,-.074)*red+vec3(-.131,-.036,.016)*vein
       + vec3(1.,1.14,1.20)*(fine-.115*crease));
  rough = mix(rough,clamp(.586-.13*variation-.20*fine+.022*t,.45,.69),mask);
  gHeight = mask*(.00032*fine+.00032*vein-.00016*crease);
  if (vF.w < -.5 && mask>.2 && nearSkin>0.) {
    vec2 k = nails(vec3(x,y,z),man) * nearSkin;
    c = mix(c,c*vec3(1.13,1.04,1.18)+vec3(.055,.014,.026),k.x);
    c = mix(c,vec3(.77,.57,.45),.60*k.y);
    rough = mix(rough,.326,k.x);
    gHeight += k.x*.00026;
  }
}`;

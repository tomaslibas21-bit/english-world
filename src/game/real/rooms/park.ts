// A garden behind a window, for `park` in a RoomSpec: a lawn in sun and shade, a path, shrubs, and trees that stand from `far` metres on with the
// sky between their crowns. Like the leaves of `trees` it is drawn in the glass itself: no shapes, no picture, no new light, sharp from anywhere, and
// near and far shift against each other as one walks past. For rooms whose window looks onto a bare wall where a photograph has a park.
/** `pc`: finer leaves. It gives the light that comes from there, in the same measure as the view's own picture. */
export const PARK = (pc: boolean) => `
  float ph(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float pn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ph(i), ph(i + vec2(1., 0.)), f.x), mix(ph(i + vec2(0., 1.)), ph(i + vec2(1., 1.)), f.x), f.y); }
  float pf(float f, float w){ return 1. - smoothstep(.25, .8, f * w); } /* (what is finer than a pixel is left out) */
  /* how much of a crown is at p: large masses, twigs, leaves */
  float mass(vec2 p, float w){ return pn(p * .9) * .5 + pn(p * 2.3 + 7.) * .28 + (pn(p * 6.1 + 3.) - .5) * .22 * pf(6., w) + .11 + (pn(p * 15. + 11.) - .5) * .15 * pf(15., w)${pc ? " + (pn(p * 34. + 5.) - .5) * .12 * pf(34., w)" : ""}; }
  vec3 park(vec3 d, float far, vec3 sky, vec3 cam, vec3 at, vec3 N, vec3 R, float sway){
    vec3 c = cam - at; float up = max(dot(d, N), .05); vec3 col = sky;
    /* the lawn: blades far off are a soft pile, worn here and there, the trees' shade on it in patches; a path of pale gravel */
    if (d.y < -.004) { float t = -(cam.y + .12) / d.y; vec2 g = vec2(dot(c + d * t, R), dot(c + d * t, N)); float w = fwidth(g.x) + .0005, w2 = fwidth(g.y) + .0005; if (g.y < far + 14.) {
      float n = pn(g * .7) * .5 + pn(g * 2.6 + 3.) * .3 + (pn(g * vec2(22., 9.)) - .5) * .4 * pf(12., max(w, w2 * .6)) + .2; vec3 lawn = mix(vec3(.10, .17, .025), vec3(.34, .43, .085), clamp(n, 0., 1.)); lawn = mix(lawn, vec3(.42, .38, .16), smoothstep(.62, .85, pn(g * .45 + 9.)) * .45);
      float road = smoothstep(.12, .0, abs(g.y - far * .62 + .25 * sin(g.x * .3)) - .55); lawn = mix(lawn, vec3(.60, .54, .43) * (.85 + .3 * pn(g * 9.)), road);
      float sh = smoothstep(.46, .60, pn(g * vec2(.55, .8) + 21.) * .55 + pn(g * vec2(2.1, 3.) + 2.) * .3 + pn(g * 6.) * .15 + .16 * smoothstep(far * .5, far, g.y) - .05); col = lawn * mix(vec3(1.25, 1.2, 1.05), vec3(.30, .36, .34), sh); } }
    /* shrubs and trees, from the farthest to the nearest */
    for (int l = 0; l < 3; l++) { float L = float(l), D = far + 9. - L * 4.5, s = (D - dot(c, N)) / up; vec3 q = c + d * s; vec2 p = vec2(dot(q, R), cam.y + d.y * s + .12); float w = fwidth(p.x) + .0005; if (p.y < 0. || p.y > 11.) continue;
      p += .02 * vec2(sin(sway * .8 + p.y * .7 + L), sin(sway * 1.1 + p.x * .6)) * smoothstep(1., 4., p.y); vec2 o = p + vec2(L * 37.7 + 4., L * 13.1);
      /* a trunk every few metres, its light side to the left */
      float id = floor(o.x / 3.7), tx = (id + .3 + .4 * ph(vec2(id, L + 2.))) * 3.7, lean = (ph(vec2(id, L + 6.)) - .5) * .35, r = .10 + .07 * ph(vec2(id, L + 9.)), x = o.x - tx - lean * p.y * .5; r *= 1. + .5 * smoothstep(.5, 0., p.y); if (l > 0) { float b = smoothstep(w, -w, abs(x) - r) * step(p.y, 4.2); col = mix(col, mix(vec3(.05, .036, .024), vec3(.40, .31, .21), smoothstep(.5, -.9, x / r) * (.3 + .7 * smoothstep(.35, .7, pn(o * vec2(2.2, 1.7)))) * (.7 + .6 * pn(o * vec2(38., 7.)))) , b); }
      /* the crown: open below, round on top, higher and lower from tree to tree */
      float top = 4.9 + 2.6 * pn(vec2(o.x * .33, L * 3.)) + 1.3 * L * .4, foot = l == 0 ? .1 : 2.0 + .9 * pn(vec2(o.x * .6, L * 5.)), m = mass(o, w), e = .40 + .5 * smoothstep(top - 1.6, top + .5, p.y) + .55 * smoothstep(foot + .7, foot - .35, p.y), a = smoothstep(e - .008 - w * .25, e + .008 + w * .25, m); if (l == 0) a = max(a, smoothstep(2.3 + .8 * m, 1.7 + .8 * m, p.y)); /* (behind everything it is closed: a hedge) */
      /* light comes from above on the left: what sticks out of the mass is lit, what lies behind another is not */
      float s1 = m - mass(o + vec2(-.16, .22), w * 1.5), s2 = pn(o * 1.1) - pn(o * 1.1 + vec2(-.4, .6)), lit = clamp(.36 + s1 * 3.4 + s2 * .9 + .14 * (p.y - foot) / (top - foot), 0., 1.); vec3 g = mix(vec3(.022, .042, .012), mix(vec3(.095, .165, .032), mix(vec3(.25, .34, .055), vec3(.40, .45, .13), pn(o * 9. + 2.)), smoothstep(.45, 1., lit)), smoothstep(.05, .55, lit));
      { float f1 = pn(o * vec2(19., 25.) + 4.), f2 = pn(o * vec2(47., 39.)); g *= mix(1., .35 + 1.3 * f1, .75 * pf(19., w)) * mix(1., .45 + 1.1 * f2, .7 * pf(42., w)); } /* (leaf by leaf) */ g *= (.8 + .45 * ph(vec2(id, L * 3. + 1.))) * (.62 + .19 * L); g = mix(g, vec3(dot(g, vec3(.4, .5, .1))) * vec3(1.05, 1., .75), .16); g = mix(g, vec3(.30, .40, .33), .10 * (2. - L)); /* (air between) */ col = mix(col, g, a);
      /* shrubs at the foot of the nearest trees, one or two in flower */
      if (l == 2) { float h = .25 + 1.0 * pow(pn(vec2(o.x * .55, 8.)), 2.) + .25 * (m - .5), b = smoothstep(h + .03 + w, h - .03, p.y + (pn(o * 11.) - .5) * .12); if (b > 0.) { float k = clamp(.35 + s1 * 3. + .5 * p.y / h, 0., 1.); vec3 u = mix(vec3(.018, .036, .01), vec3(.22, .33, .06), k); float f = step(.60, pn(vec2(o.x * .55 + 5., 2.))) * smoothstep(.60, .68, pn(o * 17.)) * step(.35, p.y / h); u = mix(u, vec3(.80, .20, .07) * (.4 + .8 * k), f); col = mix(col, u, b); } } }
    return col * .86; }`;

// Geeta AI — what the lotus, its water and its light look like (WebGL 2, written for this app; ADR-035).
// One petal is a flat grid. The vertex shader bends it: it grows out of the heart, curves up like a bowl and ends in a point.
// Every petal, thread and the seed head is that one grid, drawn once for each with its own numbers.

/** The light of the place, night (0) to day (1), shared by the sky, the water and the petals. */
const LIGHT = `
uniform float uDay, uTime, uDim, uHalo;
uniform vec3 uEye;
const float TAU = 6.2831853;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;

/** Where a point of a petal is. a: angle, length, width, ring. b: lean, bend, bowl, own number. Ring 9 is a thread, ring 10 the seed head. */
export const PETAL_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 grid;
layout(location=1) in vec4 a;
layout(location=2) in vec4 b;
uniform mat4 uSee;
uniform float uOpen, uTime, uFlip, uYaw;
uniform vec4 uTouch;
out vec3 vAt, vNormal;
out vec2 vOn;
flat out vec2 vKind;
vec3 petal(vec2 p) {
  float v = p.y, u = p.x;
  if (a.w > 9.5) { // the seed head: a low dome
    float r = v * a.z, w = u * 3.14159265;
    return vec3(sin(w) * r, .2 + a.y * (1. - v * v * .5), cos(w) * r);
  }
  // Inner rings open last. Closed, every petal stands up and leans over the heart.
  float mine = clamp(uOpen * 1.55 - (3. - min(a.w, 3.)) * .16 - b.w * .06, 0., 1.);
  mine = mine * mine * (3. - 2. * mine);
  float sway = sin(uTime * .55 + b.w * 40. + a.x * 2.) * .016 * uOpen;
  float lean = mix(.62 - a.w * .05, b.x, mine) + sway;
  float bend = mix(-1.05, b.y, mine);
  float t = lean + bend * v;
  float k = abs(bend) < .001 ? .001 : bend;
  float out_ = a.y * (cos(lean) - cos(t)) / k;
  float up = a.y * (sin(t) - sin(lean)) / k;
  float broad = a.z * pow(sin(3.14159265 * pow(v, .82)), .86) * mix(.8, 1., mine);
  float cup = b.z * u * u * broad;
  vec2 rib = vec2(out_ + .05, up);
  vec2 inward = vec2(-cos(t), sin(t));
  rib += inward * cup;
  float side = u * broad * (1. - .12 * u * u);
  float s = sin(a.x - uYaw), c = cos(a.x - uYaw);
  return vec3(s * rib.x + c * side, rib.y + .02, c * rib.x - s * side);
}
void main() {
  vec2 p = grid;
  vec3 at = petal(p);
  float e = .012;
  vec3 du = petal(p + vec2(p.x > .5 ? -e : e, 0.)) - at, dv = petal(p + vec2(0., p.y > .5 ? -e : e)) - at;
  if (p.x > .5) du = -du;
  if (p.y > .5) dv = -dv;
  vNormal = normalize(cross(du, dv) + vec3(0., 1e-5, 0.));
  // A finger on the water sends a ring out. It lifts each petal as it passes.
  float far = length(at.xz - uTouch.xy), age = uTime - uTouch.z;
  at.y += sin((far - age * 1.1) * 9.) * exp(-pow(far - age * 1.1, 2.) * 6.) * .035 * uTouch.w * exp(-age * .9) * smoothstep(0., .4, length(at.xz));
  vAt = at;
  vOn = grid;
  vKind = vec2(a.w, b.w);
  if (uFlip > .5) {
    at.x += sin(at.y * 16. + uTime * 1.3) * .012 * at.y;
    at.y = -at.y;
  }
  gl_Position = uSee * vec4(at, 1.);
  // The flower always stands before its mirror image, so one clean depth buffer serves both.
  gl_Position.z = gl_Position.z * .5 + (uFlip - .5) * gl_Position.w;
}`;

export const PETAL_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vAt, vNormal;
in vec2 vOn;
flat in vec2 vKind;
out vec4 color;
uniform float uFlip, uOpen;
${LIGHT}
// A line that stays as thin as it should be, near or far.
float line(float x, float wide) { float w = fwidth(x); return 1. - smoothstep(wide, wide + w * 1.4, abs(fract(x - .5) - .5)); }
void main() {
  vec3 eye = uFlip > .5 ? vec3(uEye.x, -uEye.y, uEye.z) : uEye;
  vec3 toEye = normalize(eye - vAt);
  vec3 n = normalize(vNormal);
  bool inside = dot(n, toEye) > 0.;
  if (!inside) n = -n;
  float u = vOn.x, v = vOn.y;
  float fres = pow(1. - max(dot(n, toEye), 0.), 2.6);
  // The heart glows, and its light goes through the petals.
  vec3 heart = vec3(0., .26, 0.);
  float away = length(vAt - heart);
  float warm = exp(-away * 2.5);
  float lit = max(dot(n, normalize(heart - vAt)), 0.);
  vec3 moon = normalize(vec3(-.55, .8, -.35));
  float cool = max(dot(n, moon), 0.) + .45 * max(dot(-n, moon), 0.);
  vec3 c;
  if (vKind.x > 9.5) {
    float holes = 1. - smoothstep(.08, .14, length(fract(vec2(u * 9., v * 3.2)) - .5) * .4);
    c = mix(vec3(1., .62, .2), vec3(1., .86, .5), v) * (.75 - holes * .3);
    c = mix(c, vec3(.86, .62, .2) * (.8 + .4 * cool), uDay);
  } else if (vKind.x > 8.5) {
    c = mix(vec3(.95, .5, .14), vec3(1., .85, .52), smoothstep(.55, 1., v)) * (.6 + v * .8);
    c = mix(c, vec3(.9, .6, .16) * (.75 + .5 * v), uDay);
  } else {
    // Night: the petal is deep plum and lets the gold through. Day: a real lotus, white with a rose tip.
    vec3 deep = mix(vec3(.17, .075, .13), vec3(.075, .06, .15), smoothstep(.1, .8, v));
    vec3 night = deep * (.5 + cool * .9) + vec3(.16, .22, .42) * cool * .22 * smoothstep(.2, 1., v);
    night += vec3(1., .42, .11) * (warm * (inside ? .55 + lit * .7 : .3 + .25 * v));
    night += vec3(1., .5, .2) * .24 * smoothstep(.6, 1.02, v) * (inside ? 1. : .7);
    vec3 day = mix(vec3(1., .93, .8), vec3(.98, .83, .78), smoothstep(.15, .7, v));
    day = mix(day, vec3(.86, .4, .42), smoothstep(.55, 1.05, v) * .8);
    day *= .66 + cool * .42 + warm * .25;
    day += vec3(1., .7, .3) * warm * .22;
    c = mix(night, day, uDay);
    // Fine threads run from the heart to the point, as gold leaf is laid on a petal.
    float reach = sin(3.14159265 * pow(v, .82));
    float veins = line(u * 13., .035) * .55 + line(u * 39. + vKind.y, .05) * .2;
    veins *= smoothstep(.02, .2, v) * (1. - smoothstep(.93, 1., v)) * (.42 + .5 * warm + .5 * v) * mix(1., .4, smoothstep(.2, .0, reach));
    float rim = smoothstep(.93, .985, abs(u)) + smoothstep(.975, 1., v);
    float dust = step(.975, hash(floor(vec2(u * 46., v * 90.) + vKind.y * 97.))) * hash(floor(vec2(v * 90., u * 46.)));
    float glint = .82 + .18 * sin(uTime * .7 + vKind.y * 60. + v * 6.);
    vec3 gold = mix(vec3(1., .67, .3), vec3(.72, .4, .16), uDay);
    c += gold * (veins * (inside ? .75 : .7) + min(rim, 1.) * (.5 + .4 * v) * (inside ? 1. : .7) + dust * .5 * (1. - uDay)) * glint * mix(1., -.0, uDay);
    c = mix(c, gold, (veins * .4 + min(rim, 1.) * .5) * uDay * .7);
    // The night air catches the edge that turns away.
    c += mix(vec3(.28, .42, .85), vec3(1., .9, .75) * .35, uDay) * fres * (.42 + .3 * cool);
  }
  // Petals below others stand in their shade.
  float shade = mix(.5, 1., smoothstep(.0, .22, vAt.y + v * .1));
  c *= mix(shade, 1., .25 + .3 * uDay);
  if (uFlip > .5) {
    float deepness = smoothstep(.0, 1.1, vAt.y);
    vec3 water = mix(vec3(.02, .035, .075), vec3(.8, .83, .82), uDay);
    c = mix(c * mix(.5, .85, uDay), water, .28 + deepness * .7);
  }
  color = vec4(c * uDim, 1.);
}`;

/** Sky, haze, halo and water in one picture behind the flower. Every pixel asks what its line of sight meets. */
export const PLACE_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 at;
uniform vec3 uFront, uRight, uUp;
out vec3 vTo;
void main() {
  vTo = uFront + uRight * at.x + uUp * at.y;
  gl_Position = vec4(at, 1., 1.);
}`;

export const PLACE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vTo;
out vec4 color;
uniform vec4 uTouch;
uniform float uOpen, uDrawn;
${LIGHT}
float ring(float r, float at, float wide) { float w = fwidth(r); return 1. - smoothstep(wide, wide + w * 1.5, abs(r - at)); }
// The halo: Astra's ring of light with its fine marks, hanging behind the flower. It stands on the water, so it has a mirror image too.
vec3 halo(vec3 from, vec3 to, float sharp) {
  float t = (-1.35 - from.z) / to.z;
  if (t <= 0. || uHalo < .01 || from.y + to.y * t < 0.) return vec3(0.);
  vec2 p = (from + to * t).xy - vec2(0., .62);
  float r = length(p), turn = atan(p.x, p.y), w = turn + uTime * .012;
  // It grows from the water on both sides and closes at the top when everything is there.
  float end = (1. - uDrawn) * 2.2, drawn = smoothstep(end - .02, end + .02, abs(turn));
  float on = ring(r, 1.32, .004) * .9 + ring(r, 1.37, .0016) * .5 + ring(r, 1.72, .0016) * .55;
  float marks = 180. / TAU, step_ = fract(w * marks) - .5, big = mod(floor(w * marks), 15.);
  float mw = fwidth(w * marks);
  on += (1. - smoothstep(.06, .06 + min(mw, .5) * 1.5, abs(step_))) * smoothstep(1.375, 1.38, r) * (1. - smoothstep(big < .5 ? 1.45 : 1.41, (big < .5 ? 1.45 : 1.41) + .006, r)) * .55 * (1. - smoothstep(.3, .9, mw));
  float dust = step(.9, hash(floor(vec2(w * 90., r * 60.)))) * exp(-pow((r - 1.36) * 5.5, 2.)) * hash(floor(vec2(r * 60., w * 90.)));
  on += dust * .5 * sharp;
  on *= drawn;
  on += exp(-pow((r - 1.32) * 26., 2.) - pow((abs(turn) - end) * 16., 2.)) * 1.6 * smoothstep(0., .12, uDrawn) * smoothstep(1., .9, uDrawn);
  float air = drawn * exp(-pow((r - 1.34) * 4.5, 2.)) * .13;
  return mix(vec3(1., .68, .32), vec3(-.32, -.5, -.6), uDay) * (on * .75 + air) * uHalo * mix(1., .55, uDay);
}
vec3 sky(vec3 from, vec3 to) {
  float h = to.y;
  vec3 night = mix(vec3(.052, .085, .165), vec3(.018, .027, .058), smoothstep(-.02, .62, h));
  vec3 day = mix(vec3(.98, .88, .8), vec3(.84, .89, .93), smoothstep(-.02, .5, h));
  vec3 c = mix(night, day, uDay);
  // The glow the flower throws on the haze behind it
  float near = max(dot(to, normalize(vec3(0., .34, 0.) - from)), 0.);
  c += mix(vec3(.42, .17, .06) * .8, vec3(.12, .07, .03), uDay) * pow(near, 22.) * (.35 + .65 * uOpen);
  c += mix(vec3(.08, .1, .2), vec3(.04, .02, .01), uDay) * pow(near, 5.) * .8;
  return c;
}
void main() {
  vec3 to = normalize(vTo);
  vec3 c;
  float edge = to.y;
  if (edge > -.002) c = sky(uEye, to);
  else {
    float t = -uEye.y / to.y;
    vec3 p = uEye + to * t;
    float far = length(p.xz), calm_ = 1. / (1. + t * .35);
    // Slow, small waves, the ring round the flower, and the ring a finger makes
    vec2 g = vec2(cos(p.x * 5.1 + p.z * 2.3 + uTime * .5) + .6 * cos(p.x * 11.3 - p.z * 7.1 - uTime * .8), cos(p.z * 6.7 - p.x * 1.9 + uTime * .42) + .6 * cos(p.z * 13.7 + p.x * 5.3 + uTime * .7)) * .011;
    vec2 away = p.xz / max(far, .001);
    g += away * cos(far * 17. - uTime * 1.1) * .02 * exp(-far * .85);
    vec2 d = p.xz - uTouch.xy;
    float r = length(d), age = uTime - uTouch.z, wave = r - age * 1.1;
    g += d / max(r, .001) * cos(wave * 24.) * exp(-wave * wave * 14.) * exp(-age * .75) * .16 * uTouch.w;
    vec3 n = normalize(vec3(-g.x * calm_ * 2., 1., -g.y * calm_ * 2.));
    vec3 up = reflect(to, n);
    up.y = abs(up.y);
    float seen = .12 + .88 * pow(1. - max(dot(-to, n), 0.), 4.);
    vec3 deep = mix(vec3(.012, .022, .05), vec3(.62, .74, .75), uDay);
    vec3 mirrored = sky(p, up) + halo(p, up, 0.);
    c = mix(deep, mirrored, mix(.25 + .75 * seen, .45 + .5 * seen, uDay));
    c = mix(c, sky(uEye, normalize(vec3(to.x, .0, to.z))), smoothstep(5., 26., t));
    // Light of the heart on the water
    c += mix(vec3(1., .45, .14), vec3(.5, .25, .05), uDay) * exp(-far * 1.9) * .34 * (.3 + .7 * uOpen) * (1. + g.x * 14. + g.y * 10.);
    c += mix(vec3(1., .7, .35), vec3(1.), uDay) * pow(max(dot(up, normalize(vec3(0., .5, 0.) - p)), 0.), 60.) * .3 * exp(-far * .5);
  }
  c += halo(uEye, to, 1.);
  c *= uDim;
  c += (hash(gl_FragCoord.xy + fract(uTime) * 60.) - .5) / 160.;
  color = vec4(c, 1.);
}`;

/** Motes of light in the air, near and far. The near ones are large, faint and out of focus. */
export const MOTE_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 seed;
uniform mat4 uSee;
uniform float uTall, uGather, uYaw;
out vec4 vTint;
out float vBlur;
${LIGHT}
void main() {
  float w = seed.x * TAU - uYaw + uTime * (.012 + .03 * seed.w) + uGather * (1.5 + seed.w * 3.);
  float r = mix(.35 + pow(seed.y, .7) * 3.4, .12 + seed.y * .75, uGather * .8);
  float y = fract(seed.z + uTime * (.006 + .012 * seed.w));
  float fade = smoothstep(0., .12, y) * smoothstep(1., .8, y);
  vec3 at = vec3(sin(w) * r, y * mix(2.6, 1.2, uGather) + .02 + sin(uTime * .3 + seed.w * 30.) * .05, cos(w) * r);
  gl_Position = uSee * vec4(at, 1.);
  float far = gl_Position.w, focus = length(uEye - vec3(0., .4, 0.));
  vBlur = clamp(abs(far - focus) / focus * 1.7, 0., 1.);
  float size = (.008 + .014 * seed.w * seed.w) * (1. + vBlur * vBlur * 5.);
  gl_PointSize = clamp(size * uTall / far, 1.2, 90.);
  float gold = step(.38, fract(seed.w * 7.3));
  vec3 tint = mix(vec3(.42, .6, 1.), vec3(1., .72, .36), gold);
  tint = mix(tint, vec3(1., .82, .5), uDay);
  float twinkle = .65 + .35 * sin(uTime * (.5 + seed.w) + seed.x * 50.);
  vTint = vec4(tint, fade * twinkle * mix(.85, .13, vBlur) * uDim * mix(1., .8, uDay));
}`;

export const MOTE_FRAGMENT = `#version 300 es
precision mediump float;
in vec4 vTint;
in float vBlur;
out vec4 color;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float soft = exp(-r * r * 4.5), disc = (1. - smoothstep(.82, 1., r)) * (.65 + .35 * r * r);
  float a = mix(soft, disc, smoothstep(.25, .6, vBlur)) * vTint.a * (1. - smoothstep(.9, 1., r));
  color = vec4(vTint.rgb * a, 0.);
}`;

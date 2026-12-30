const ie=`
uniform float uDay, uTime, uDim, uHalo;
uniform vec3 uEye;
const float TAU = 6.2831853;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`,Ye=`#version 300 es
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
}`,Ne=`#version 300 es
precision highp float;
in vec3 vAt, vNormal;
in vec2 vOn;
flat in vec2 vKind;
out vec4 color;
uniform float uFlip, uOpen;
${ie}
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
}`,ke=`#version 300 es
precision highp float;
layout(location=0) in vec2 at;
uniform vec3 uFront, uRight, uUp;
out vec3 vTo;
void main() {
  vTo = uFront + uRight * at.x + uUp * at.y;
  gl_Position = vec4(at, 1., 1.);
}`,He=`#version 300 es
precision highp float;
in vec3 vTo;
out vec4 color;
uniform vec4 uTouch;
uniform float uOpen, uDrawn;
${ie}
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
}`,Ie=`#version 300 es
precision highp float;
layout(location=0) in vec4 seed;
uniform mat4 uSee;
uniform float uTall, uGather, uYaw;
out vec4 vTint;
out float vBlur;
${ie}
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
}`,Be=`#version 300 es
precision mediump float;
in vec4 vTint;
in float vBlur;
out vec4 color;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float soft = exp(-r * r * 4.5), disc = (1. - smoothstep(.82, 1., r)) * (.65 + .35 * r * r);
  float a = mix(soft, disc, smoothstep(.25, .6, vBlur)) * vTint.a * (1. - smoothstep(.9, 1., r));
  color = vec4(vTint.rgb * a, 0.);
}`,Ee=Math.PI*2,L=Math.tan(34*Math.PI/360),Ue={home:{fit:[2.45,2.2],pitch:9,yaw:0,high:.72,open:1,gather:0,dim:1},wait:{fit:[2.4,2],pitch:27,yaw:34,high:.46,open:.58,gather:.85,dim:.95},answer:{fit:[2.3,2.35],pitch:60,yaw:62,high:.2,open:1,gather:0,dim:.86}},be={wide:2,tall:2,pitch:1.7,yaw:1.5,high:1.8,open:1.5,gather:1.5,dim:2.5,x:2.6,y:2.6,w:2.6,h:2.6,day:3,drawn:2.2,leanX:2.4,leanY:2.4},Ve=24,oe=[1.5,1.1,.8,.6],Xe=17e5;function Me(o){return()=>(o=o*16807%2147483647)/2147483647}function Ge(){const o=Me(42),i=[];[[6,.52,.15,.62,-.62,.95,0],[8,.7,.2,.95,-.72,.8,.5],[10,.86,.235,1.22,-.78,.62,0],[12,.98,.25,1.44,-.62,.5,.5]].forEach(([t,u,s,p,w,N,m],z)=>{for(let E=0;E<t;E++){const b=o();i.push((E+m)/t*Ee+(b-.5)*.12,u*(.95+o()*.1),s*(.95+o()*.1),z,p+(o()-.5)*.1,w,N,b)}});for(let t=0;t<54;t++)i.push(t/54*Ee+o()*.1,.24+.08*o(),.011,9,.5+.5*o(),-.35,.2,o());return i.push(0,.035,.115,10,0,0,0,.5),new Float32Array(i)}function ae(o,i,F){const t=o.createProgram();for(const[s,p]of[[o.VERTEX_SHADER,i],[o.FRAGMENT_SHADER,F]]){const w=o.createShader(s);o.shaderSource(w,p),o.compileShader(w),o.attachShader(t,w)}o.linkProgram(t);const u=new Map;return{made:t,works:()=>o.getProgramParameter(t,o.LINK_STATUS),at:s=>(u.has(s)||u.set(s,o.getUniformLocation(t,s)),u.get(s))}}const qe=(o,i)=>[o[1]*i[2]-o[2]*i[1],o[2]*i[0]-o[0]*i[2],o[0]*i[1]-o[1]*i[0]],ne=(o,i)=>o[0]*i[0]+o[1]*i[1]+o[2]*i[2],x=(o,i)=>[o[0]*i,o[1]*i,o[2]*i],Y=(o,i)=>[o[0]+i[0],o[1]+i[1],o[2]+i[2]];async function Ke(o,i,F){const t=o.getContext("webgl2",{alpha:!1,antialias:!0,powerPreference:"low-power"});if(!t)return null;const u=ae(t,Ye,Ne),s=ae(t,ke,He),p=ae(t,Ie,Be),w=t.getExtension("KHR_parallel_shader_compile");for(let e=0;w&&e<200&&![u,s,p].every(a=>t.getProgramParameter(a.made,w.COMPLETION_STATUS_KHR));e++)await new Promise(a=>setTimeout(a,16));if(![u,s,p].every(e=>e.works()))return null;const N=Math.min(innerWidth,innerHeight)<600,[m,z]=N?[8,16]:[12,22],E=[],b=[];for(let e=0;e<=z;e++)for(let a=0;a<=m;a++)E.push(a/m*2-1,Math.min(.9995,Math.max(5e-4,e/z)));for(let e=0;e<z;e++)for(let a=0;a<m;a++){const n=e*(m+1)+a;b.push(n,n+1,n+m+1,n+1,n+m+2,n+m+1)}const re=Ge(),se=N?130:230,De=Me(3),P=(e,a)=>{t.bindBuffer(e,t.createBuffer()),t.bufferData(e,a,t.STATIC_DRAW)},ce=t.createVertexArray();t.bindVertexArray(ce),P(t.ARRAY_BUFFER,new Float32Array(E)),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),P(t.ARRAY_BUFFER,re);for(const e of[1,2])t.enableVertexAttribArray(e),t.vertexAttribPointer(e,4,t.FLOAT,!1,32,(e-1)*16),t.vertexAttribDivisor(e,1);P(t.ELEMENT_ARRAY_BUFFER,new Uint16Array(b));const le=t.createVertexArray();t.bindVertexArray(le),P(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3])),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);const ue=t.createVertexArray();t.bindVertexArray(ue),P(t.ARRAY_BUFFER,new Float32Array(Array.from({length:se*4},De))),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,0,0);let f=null,T=null,c=null,k=0,he=!1,H=12,q=0,I=0,y=0,M=0,K=!1;const R=[],D=[0,0,-100,0];let A={eye:[0,1,5],front:[0,0,-1],right:[1,0,0],up:[0,1,0]};function B(){if(!f)return;const e=Ue[f],a=i.getBoundingClientRect(),[n,r]=[Math.max(innerWidth,1),Math.max(innerHeight,1)],h=Math.min(56,a.height*.2);c={wide:e.fit[0],tall:e.fit[1],pitch:e.pitch,yaw:e.yaw,high:e.high,gather:e.gather,dim:e.dim,open:e.open*k,drawn:k,x:(a.left+a.width/2)/n,y:(h+a.height)/2/r,w:a.width/n,h:(a.height-h)/r,day:document.documentElement.dataset.theme==="light"?1:0,leanX:(c==null?void 0:c.leanX)??0,leanY:(c==null?void 0:c.leanY)??0},T??(T={...c,open:0,drawn:0})}function _e(){const[e,a]=[innerWidth,innerHeight],n=Math.min(devicePixelRatio||1,oe[I],Math.sqrt(Xe/(e*a))),[r,h]=[Math.round(e*n),Math.round(a*n)];o.width!==r&&(o.width=r),o.height!==h&&(o.height=h)}function fe(){if(!T||!t)return;_e();const e=T,[a,n]=[o.width,o.height],r=Math.min(e.w*a/e.wide,e.h*n/e.tall),h=n/2/L/r,g=(e.yaw+e.leanX*16)*Math.PI/180,v=Math.max(3,e.pitch+e.leanY*7)*Math.PI/180,pe=[Math.sin(g)*Math.cos(v),Math.sin(v),Math.cos(g)*Math.cos(v)],O=Y([0,e.high,0],x([0,pe[1],Math.cos(v)],h)),U=x([0,pe[1],Math.cos(v)],-1),V=[1,0,0],$=qe(V,U),we=a/n,[ye,ge]=[e.x*2-1,1-e.y*2],J=x(V,L*we),Q=x($,L),xe=Y(U,Y(x(J,-ye),x(Q,-ge)));A={eye:O,front:xe,right:J,up:Q};const Te=1/L,[X,G]=[.1,40],[Pe,Re,Se]=[-ne(V,O),-ne($,O),ne(U,O)],Oe=l=>{const ee=l<3?V[l]:Pe,te=l<3?$[l]:Re,_=l<3?-U[l]:Se,Le=l<3?0:1;return[Te/we*ee-ye*_,Te*te-ge*_,(G+X)/(X-G)*_+2*G*X/(X-G)*Le,-_]},Ae=[0,1,2,3].flatMap(Oe);t.viewport(0,0,a,n);const Z=l=>{t.useProgram(l.made);const ee={uDay:e.day,uTime:H,uDim:e.dim+(1-e.dim)*e.day,uHalo:1,uOpen:e.open,uGather:e.gather,uDrawn:e.drawn,uYaw:g,uTall:n/L};for(const[te,_]of Object.entries(ee))t.uniform1f(l.at(te),_);t.uniform3f(l.at("uEye"),...O),t.uniform4f(l.at("uTouch"),D[0],D[1],D[2],D[3])};t.disable(t.BLEND),t.disable(t.DEPTH_TEST),t.depthMask(!0),t.clear(t.DEPTH_BUFFER_BIT),Z(s),t.uniform3f(s.at("uFront"),...xe),t.uniform3f(s.at("uRight"),...J),t.uniform3f(s.at("uUp"),...Q),t.bindVertexArray(le),t.drawArrays(t.TRIANGLES,0,3),t.enable(t.DEPTH_TEST),Z(u),t.uniformMatrix4fv(u.at("uSee"),!1,Ae),t.bindVertexArray(ce);for(const l of[1,0])t.uniform1f(u.at("uFlip"),l),t.drawElementsInstanced(t.TRIANGLES,b.length,t.UNSIGNED_SHORT,0,re.length/8);t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE),t.depthMask(!1),Z(p),t.uniformMatrix4fv(p.at("uSee"),!1,Ae),t.bindVertexArray(ue),t.drawArrays(t.POINTS,0,se),o.dataset.drawn="yes"}const me=()=>(window.scrollY??0)>i.offsetTop+i.offsetHeight+40&&o.dataset.under==="yes",C=()=>he||K||F();function Fe(e){let a=0;if(!T||!c)return a;for(const n of Object.keys(be)){const r=c[n]-T[n];T[n]+=r*(1-Math.exp(-be[n]*e)),a=Math.max(a,Math.abs(r)/(n==="pitch"||n==="yaw"?40:1))}return a}function de(e){if(y=0,!f||document.hidden||me())return void(M=0);const a=M?e-M:16;M=e;const n=Math.min(a,50)/1e3;q+=n;const r=C()?0:Math.min(1,Math.max(0,(Ve+5-q)/5));H+=n*r;const h=Fe(n);fe(),ze(a),r>0||h>.002?y=requestAnimationFrame(de):M=0}function ze(e){if(e>250||(R.push(e),R.length<40))return;const a=R.slice(8).sort((n,r)=>n-r)[16];R.length=0,o.dataset.pace=String(Math.round(1e3/a)),!(a<25)&&(I<oe.length-1?I++:a>45&&(K=!0),o.dataset.sharp=String(oe[I]))}function d(){if(q=0,!(!f||document.hidden)){if((F()||K)&&c)return T={...c,leanX:0,leanY:0},fe();y||(y=requestAnimationFrame(de))}}function W(e,a,n){if(C()||!f||H-D[2]<.45)return;const[r,h]=[e/innerWidth*2-1,1-a/innerHeight*2],g=Y(A.front,Y(x(A.right,r),x(A.up,h))),v=-A.eye[1]/g[1];g[1]>=0||v>14||D.splice(0,4,A.eye[0]+g[0]*v,A.eye[2]+g[2]*v,H,n)}let S=null;const j=(e,a)=>{!c||C()||(c.leanX=Math.max(-1,Math.min(1,e)),c.leanY=Math.max(-1,Math.min(1,a)))};addEventListener("pointerdown",e=>{f&&(S={x:e.clientX,y:e.clientY},W(e.clientX,e.clientY,1),d())},{passive:!0}),addEventListener("pointermove",e=>{f&&(e.pointerType==="mouse"?(j(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1),W(e.clientX,e.clientY,.4)):S&&(j((S.x-e.clientX)/innerWidth*2.4,(e.clientY-S.y)/innerHeight*2),W(e.clientX,e.clientY,.8)),d())},{passive:!0});const ve=e=>{e.pointerType!=="mouse"&&(S=null,j(0,0))};return addEventListener("pointerup",ve,{passive:!0}),addEventListener("pointercancel",ve,{passive:!0}),addEventListener("scroll",()=>f&&!y&&!me()&&d(),{passive:!0}),addEventListener("resize",()=>{B(),d()}),document.addEventListener("visibilitychange",d),o.addEventListener("webglcontextlost",e=>{e.preventDefault(),cancelAnimationFrame(y),f=null,o.dispatchEvent(new Event("gone"))}),{go(e){f=e,cancelAnimationFrame(y),y=M=0,R.length=0,e&&(B(),d())},grown(e){k=Math.max(k,e),B(),d()},pause(e){he=e,d()},again(){B(),d()}}}export{Ge as growth,Ke as makeWorld};

const Et=`#version 300 es
precision highp float;
uniform vec4 uAt;      // where the middle of the drawing is on the canvas, pixels in one unit, pixels in one point of the screen
uniform vec4 uCam;     // turn, lean, how much nearer things are larger, light
uniform vec4 uNow;     // time, how much has grown, how far the petals are open, thinking
uniform vec4 uTouch;   // the last touch: where, when, how hard
uniform vec4 uFinger;  // where the finger or mouse is now, and how much of it is felt; morning
uniform vec4 uCanvas;  // width, height, how far the lights have flown, sharpness of what is far
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`,$=`${Et}
out float vLit;
const float TURN = 6.2831853;
/* A touch goes out as a ring through everything, as it would on water, and what it meets gives way. */
vec2 meet(vec2 p) {
  vec2 d = p - uTouch.xy;
  float far = max(length(d), 1.), age = uNow.x - uTouch.z, dot1 = uAt.w;
  float ring = exp(-pow((far / dot1 - age * 330.) / 46., 2.)) * exp(-age * 1.15) * uTouch.w * step(0., age);
  vec2 f = p - uFinger.xy;
  float near = exp(-dot(f, f) / pow(105. * dot1, 2.)) * uFinger.z;
  vLit = ring * 1.5 + near * .8;
  return p + d / far * ring * 20. * dot1 + f / max(length(f), 1.) * near * 11. * dot1;
}
/* From the flower's own space to the canvas. Seen as Astra drew it when the turn is nothing and the lean is .28. */
vec3 stand(vec3 p) {
  float c = cos(uCam.x), s = sin(uCam.x), up = sqrt(1. - uCam.y * uCam.y) / .96;
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s);
  float near = p.z * up + p.y * uCam.y;
  float m = 1. / (1. - uCam.z * near / 1500.);
  return vec3(uAt.xy + uAt.z * m * vec2(p.x, 151. - p.y * up + p.z * uCam.y), near);
}
vec4 seen(vec2 p, float z) { return vec4(p.x / uCanvas.x * 2. - 1., 1. - p.y / uCanvas.y * 2., z, 1.); }`,K=`${Et}
in float vLit;
out vec4 color;`,Lt=`${$}
layout(location=0) in vec2 aAt;     // across -1 to 1, along 0 to 1
layout(location=1) in vec4 aShape;  // angle, reach, height, width
layout(location=2) in vec4 aOwn;    // ring, its own number, how late it opens
out vec2 vAt;
out vec2 vFrom;
flat out vec4 vEnds;
flat out vec4 vOwn;
uniform float uPart;   // 0 the petals, 1 only what hangs below them
flat out vec4 vFlat;   // the way across it on the canvas, how wide it is, how deep it is bent
vec3 bend(float v, float u, float open) {
  float ring = aOwn.x, a = aShape.x;
  float spread = pow(sin(3.14159265 * v), 1.18);
  // A closed petal stands up, narrow, around the middle.
  float reach = mix(26. + ring * 16., aShape.y, open), height = mix(300. - ring * 26., aShape.z, open), width = aShape.w * mix(.42, 1., open);
  float d = reach * v + 36. * spread * mix(1.5, 1., open), side = u * width * spread;
  float y = height * v - spread * (26. - 62. * u * u + ring * 12.) * open + (1. - ring * .45) * 55. * pow(v, 5.) * open;
  return vec3(sin(a) * d + cos(a) * side, y, cos(a) * d - sin(a) * side);
}
void main() {
  float open = clamp(uNow.z * 1.5 - aOwn.z * .5, 0., 1.);
  open = open * open * (3. - 2. * open);
  float grows = mix(.12, 1., smoothstep(.02, .75, uNow.y - aOwn.z * .12));
  // It breathes, each petal a little after its neighbour.
  open *= 1. - (.018 + .012 * aOwn.y) * (1. + sin(uNow.x * .62 + aOwn.y * 5. + aOwn.x)) * uNow.z;
  vec3 at = stand(bend(aAt.y, aAt.x, open) * grows);
  vec3 root = stand(bend(.0005, 0., open) * grows), tip = stand(bend(.9995, 0., open) * grows);
  vec2 p = meet(at.xy);
  vAt = aAt;
  vFrom = at.xy;
  vEnds = vec4(root.xy, tip.xy);
  vOwn = vec4(aOwn.xyz, grows);
  float turn = aShape.x + uCam.x, up = sqrt(1. - uCam.y * uCam.y) / .96;
  vFlat = vec4(cos(turn), -sin(turn) * uCam.y, aShape.w * mix(.42, 1., open), 62. * open * up) * vec4(1., 1., vec2(uAt.z * grows));
  // The outer rings stand before the inner ones, and the near petals of a ring before the far ones. Between two that are
  // equally near, each lies over the next one's edge, so nothing jumps when the flower turns.
  gl_Position = seen(p, ((2. - aOwn.x) + .5 - .36 * cos(turn) - .05 * aAt.x - at.z / 30000. - .012 * uPart) / 1.5 - 1.);
}`,Pt=`${K}
in vec2 vAt;
in vec2 vFrom;
flat in vec4 vEnds;
flat in vec4 vOwn;
flat in vec4 vFlat;
uniform float uPart;
/* One thread of light: how bright times how thick, as Astra's pen drew it. */
float thread(float j) {
  float a = .06 + .32 * hash(vec2(j, vOwn.y * 91.)) + .45 * pow(min(abs(j) / 76., 1.), 8.);
  return a * (abs(j) > 75.5 ? 1.7 : abs(j) > 76.5 ? 0. : .9 * hash(vec2(j + 200., vOwn.y * 57.)));
}
void main() {
  // The threads run out from the root first. The petal's own colour follows them.
  float late = vOwn.z * .22, line = clamp((uNow.y - .04 - late * .5) / .3, 0., 1.) * 1.12, fill = smoothstep(.34 + late, .8 + late * .5, uNow.y);
  if (vAt.y > line) discard;
  vec2 axis = vEnds.zw - vEnds.xy;
  float t = clamp(dot(vFrom - vEnds.xy, axis) / max(dot(axis, axis), 1.), 0., 1.);
  vec3 low = vec3(1., .635, .224), warm = vec3(.486, .188, .129), dark = vec3(.224, .11, .153), high = vec3(1., .733, .349);
  vec3 body = t < .32 ? mix(low, warm, t / .32) : t < .72 ? mix(warm, dark, (t - .32) / .4) : mix(dark, high, (t - .72) / .28);
  // Astra's petals have a body only between their two edges. What hangs below them is threads alone, and light comes through.
  float down = vFlat.w * pow(sin(3.14159265 * vAt.y), 1.18) * (1. - vAt.x * vAt.x), det = axis.x * vFlat.y - axis.y * vFlat.x;
  det = abs(det) < 1. ? 1. : det;
  float along = vAt.y - down * vFlat.x / det, side = vAt.x * vFlat.z * pow(sin(3.14159265 * vAt.y), 1.18) + axis.x * down / det;
  float inside = along <= 0. || along >= 1. ? 0. : clamp(vFlat.z * pow(sin(3.14159265 * along), 1.18) - abs(side) + .5, 0., 1.);
  if (inside < .5 != uPart > .5) discard;
  fill *= 1. - uPart;
  float x = vAt.x * 76.;
  float many = max(length(vec2(dFdx(x), dFdy(x))), .02);   // threads in one pixel
  float j = floor(x + .5), one = 0.;
  for (float i = -1.; i <= 1.; i++) one += thread(j + i) * max(0., 1. - abs(x - j - i) / many);
  float edge = pow(abs(vAt.x), 8.);
  float all = many * (.099 + .2 * edge + .06 * (hash(vec2(floor(x / 5.), vOwn.y * 13.)) - .5));
  float fire = mix(one, all, smoothstep(.75, 1.5, many)) * uAt.z;
  // Light runs along the threads, from the root to the tip.
  float run = fract(uNow.x * mix(.085, .3, uNow.w) + vOwn.y * .37 + vOwn.x * .16) * 1.9 - .3;
  float wave = exp(-pow((vAt.y - run - .05 * hash(vec2(j, 3.))) * 6.5, 2.));
  fire *= 1. + wave * (.4 + .9 * uNow.w) + vLit;
  fire *= vOwn.w * vOwn.w;
  fire += exp(-pow((vAt.y - line) * 26., 2.)) * (1. - fill) * .5;
  // On paper the brightest gold would be lost, so there it stays deep.
  fire = mix(fire, min(fire, .5), uFinger.w);
  // Grains of gold on the threads. They catch the light one after the other.
  float y = vAt.y * 60., tall = max(length(vec2(dFdx(y), dFdy(y))), .02);
  vec2 cell = vec2(j, floor(y));
  float grain = hash(cell + vOwn.y * 31.), wide1 = .55 + .5 * min(uAt.z, 1.6);
  float spot = smoothstep(wide1, wide1 * .35, length(vec2((x - j) / many, (fract(y) - .5) / tall)));
  float gold = step(.8, grain) * spot * (.3 + .7 * pow(.5 + .5 * sin(uNow.x * (.6 + grain) + grain * 90.), 3.)) * smoothstep(1.5, .8, many) * smoothstep(1.3, .6, tall);
  vec3 c = body * fill + vec3(1., .6, .251) * fire + vec3(1., .784, .467) * gold * .62;
  color = vec4(min(c, 1.), max(fill, min(1., fire) * uFinger.w)) * uCam.w;
}`,Ct=`${$}
layout(location=0) in vec2 aAt;
uniform vec4 uHalo;  // which of the two, its size, the light's turn, how much of the ring is drawn
out vec2 vAt;
void main() {
  vAt = aAt * uHalo.y;
  vec2 mid = uHalo.x < .5 ? uAt.xy : stand(vec3(0.)).xy;
  gl_Position = seen(meet(mid + vAt * uAt.z), .999);
  if (uHalo.x > .5) gl_Position.z = -.999;
}`,Ht=`${K}
in vec2 vAt;
uniform vec4 uHalo;
uniform vec4 uLamp;  // how many lights stand on the ring, which one shines (-1 none, -2 all), how bright they are, how far the ring is turned
const float TURN = 6.2831853;
vec4 sum;
void glow(vec2 from, float size, vec3 c, float a) {
  float k = max(0., 1. - length(vAt - from) / size);
  sum += mix(vec4(c * a * k * k, a * k), vec4(vec3(1., .74, .44) * a * k * k, a * k * k), uFinger.w);
}
float ink(float d, float half1) { float px = .5 / uAt.z; return clamp((half1 + px - abs(d)) / (2. * px), 0., 1.) * min(1., half1 / px); }
void main() {
  float grown = uNow.y;
  if (uHalo.x > .5) {
    float k = max(0., 1. - length(vAt) / uHalo.y);
    float a = .745 * k * (.86 + .14 * sin(uNow.x * .9) + uNow.w * .5) * smoothstep(0., .25, grown);
    color = mix(vec4(vec3(1., .804, .447) * a * k, a), vec4(vec3(1., .86, .6) * a * k, a * k), uFinger.w) * uCam.w;
    return;
  }
  sum = vec4(0.);
  glow(vec2(0., 25.), 415., vec3(1., .533, .18), .385 * smoothstep(.3, 1., grown) * (1. + .3 * uNow.w));
  float r = length(vAt), a = atan(vAt.x, -vAt.y) / TURN;   // 0 at the top, once round
  float done = step(abs(a) * 2., uHalo.w);
  float line = (ink(r - 306., .5) + ink(r - 316., .28) + ink(r - 395., .28)) * .333;
  float turn = a + uHalo.z * .12;
  float n = floor(turn * 180. + .5), off = (turn - n / 180.) * TURN * r;
  float long1 = mod(n, 5.) < .5 ? 10. : 4.;
  line += ink(off, .45) * step(312., r) * step(r, 312. + long1) * .55;
  if (mod(n, 15.) < .5) line += ink(off, 2.) * ink(r - 395., 2.);
  // A light goes round each ring, and faster while it thinks.
  float inner = fract(a - uHalo.z), outer = fract(-a - uHalo.z * .7);
  float comet = ink(r - 306., .9) * pow(inner, 22.) + ink(r - 395., .9) * pow(outer, 22.);
  line = line * done + comet * grown * .9;
  vec3 c = mix(vec3(1., .796, .525), vec3(.545, .29, .06), uFinger.w);
  sum += vec4(c * line * (1. + vLit), line * uFinger.w);
  for (int i = 0; i < 4; i++) {
    float at = i < 2 ? 306. : 395., way = i == 0 || i == 2 ? -1. : 1., lit = smoothstep(.05, .4, uHalo.w - (way > 0. ? .55 : 0.));
    glow(vec2(0., way * at), 26. * (1. + .12 * sin(uNow.x * 1.1 + float(i))), vec3(1., .6, .2), .6 * lit);
    float d = clamp((4.5 - length(vAt - vec2(0., way * at))) * uAt.z, 0., 1.) * lit;
    sum += vec4(vec3(1., .91, .686) * d, d);
  }
  // One light for each chapter, or for each verse someone saved. The chapter they are in turns to the top and shines.
  if (uLamp.z > .01) {
    float q = a * uLamp.x + uLamp.w + (uLamp.y < 0. ? uNow.x * .04 : 0.), i = floor(q + .5), lit = max(step(abs(mod(i, uLamp.x) - uLamp.y), .5), uLamp.y < -1.5 ? .6 : 0.);
    float far = length(vec2((q - i) / uLamp.x * TURN * r, r - 352.)), near = max(0., 1. - far / mix(17., 46., lit));
    float shine = uLamp.z * smoothstep(.5, 1., grown) * (.8 + .2 * sin(uNow.x * .8 + i * 2.1));
    float d = clamp((mix(3.4, 6.5, lit) - far) * uAt.z + .5, 0., 1.);
    float g = near * near * mix(.5, .85, lit) * shine;
    sum += vec4(mix(vec3(1., .72, .36), vec3(.66, .34, .06), uFinger.w) * g, g * uFinger.w);
    sum = mix(sum, vec4(mix(vec3(1., .93, .74), vec3(.6, .3, .05), uFinger.w), 1.), d * shine);
  }
  color = sum * uCam.w;
}`,Ut=`${$}
layout(location=0) in vec4 aOwn;  // round, how far out, size, light
layout(location=1) in vec4 aFrom; // where it comes from, and when
out float vShine;
void main() {
  float late = clamp(uNow.y * 1.6 - aFrom.w * .6, 0., 1.);
  float here = 1. - pow(1. - late, 3.);
  float a = aOwn.x + uNow.x * (.006 + .02 * aFrom.w) * (aFrom.w > .5 ? 1. : -.6) + (1. - here) * 2.4;
  float r = aOwn.y + sin(uNow.x * .5 + aOwn.x * 7.) * 3.;
  // While it thinks, the dust winds in to the flower and out again.
  float pull = uNow.w * (.5 + .5 * sin(uNow.x * .9 + aFrom.w * TURN));
  r *= 1. - .62 * pull * aFrom.w;
  a += pull * 1.7;
  vec3 far = (aFrom.xyz - .5) * vec3(2600., 1900., 1.);
  vec2 p = mix(far.xy, vec2(sin(a), cos(a)) * r, here);
  gl_Position = seen(meet(uAt.xy + p * uAt.z), .998);
  float size = aOwn.z * uAt.z;
  gl_PointSize = max(size, 1.);
  vShine = aOwn.w * min(1., size * size) * (.62 + .38 * sin(uNow.x * (.5 + aFrom.w) + aFrom.x * 50.)) * smoothstep(0., .2, uNow.y + aFrom.w * .1) * uCanvas.w;
}`,Yt=`${K}
in float vShine;
void main() {
  float a = vShine * (1. + 2. * vLit);
  color = vec4(mix(vec3(1., .753, .427), vec3(.6, .3, .05), uFinger.w) * a, a * uFinger.w) * uCam.w;
}`,qt=`${$}
layout(location=0) in vec2 aAt;
layout(location=1) in vec4 aOwn;  // across, down, how near, its own number
uniform vec4 uFly;  // how fast they pass; where the light turns to paper
out vec2 vAt;
out float vShine;
void main() {
  float q = fract(aOwn.z + uCanvas.z), old = q - uFly.x * .11;
  vec2 all = uCanvas.xy, mid = mix(all * .5, uAt.xy, .5);
  vec2 from = vec2(aOwn.x, fract(aOwn.y - uNow.x * .009 * (.2 + aOwn.w))) - .5;
  vec2 p = mid + from * all * (.62 + .95 * q * q), before = mid + from * all * (.62 + .95 * max(old, 0.) * abs(old));
  p = meet(p);
  vec2 way = p - before;
  float run = length(way), size = (.8 + q * q * 2.) * uAt.w;
  vec2 along = run > .01 ? way / run : vec2(0., 1.);
  float stretch = uFly.x > .01 ? run : 0.;
  vAt = aAt;
  p += along * aAt.y * (size + stretch) * .5 + vec2(-along.y, along.x) * aAt.x * size * .5;
  gl_Position = seen(p, -.9995);
  vShine = (.5 + .36 * sin(uNow.x * (.25 + aOwn.w) * 1.6 + aOwn.w * 80.)) * smoothstep(0., .12, q) * smoothstep(1., .9, q) * smoothstep(0., .3, uNow.y) / (1. + stretch / (size * 9.));
}`,It=`${K}
in vec2 vAt;
in float vShine;
void main() {
  float a = vShine * smoothstep(1., .55, abs(vAt.x)) * smoothstep(1., .6, abs(vAt.y)) * (1. + vLit) * mix(1., .55, uFinger.w);
  color = vec4(mix(vec3(1., .812, .573), vec3(.62, .36, .12), uFinger.w) * a, a * uFinger.w) * uCam.w;
}`,zt=Math.PI*2,Xt=Math.PI/180,Bt={home:{size:1,yaw:0,tilt:.28,deep:0,open:1,think:0,fly:.004},wait:{size:1.3,yaw:40,tilt:.38,deep:.7,open:.2,think:1,fly:.3},answer:{size:1.04,yaw:72,tilt:.31,deep:.35,open:1,think:0,fly:.01},today:{size:1.06,yaw:-34,tilt:.2,deep:.35,open:.9,think:0,fly:.008},read:{size:.98,yaw:128,tilt:.52,deep:.3,open:1,think:0,fly:.012},chapter:{size:1.1,yaw:150,tilt:.42,deep:.45,open:.94,think:0,fly:.008},card:{size:.92,yaw:-64,tilt:.27,deep:.25,open:1,think:0,fly:.006},mine:{size:.88,yaw:216,tilt:.33,deep:.25,open:1,think:0,fly:.012}},ot={x:3,y:7,size:3.4,yaw:1.5,tilt:1.7,deep:1.6,open:3.4,think:2,fly:1.8,day:3,leanX:2.1,leanY:2.1,finger:3.5,lamps:1.6,dial:1.8},Ft=(o,d,m)=>o+Math.round((d-o)/m)*m,Dt=20,jt=240,Vt=2.6,it=[2,1.5,1.1,.8],Gt=26e5;function Wt(o,d,m,t,f){const c=o-m,x=(d+t*c)*f,w=Math.exp(-t*f);return[m+(c+x)*w,(d-t*x)*w]}function bt(o){return()=>(o=o*16807%2147483647)/2147483647}function $t(){const o=bt(42),d=[],m=[[7,140,340,93],[8,285,245,119],[10,408,113,122]];for(const t of[2,1,0]){const[f,c,x,w]=m[t];for(let T=0;T<f;T++)d.push((T+.5)*zt/f,c,x,w,t,o(),(2-t)*.35+o()*.3,0)}return new Float32Array(d)}function W(o,d,m){const t=o.createProgram();for(const[c,x]of[[o.VERTEX_SHADER,d],[o.FRAGMENT_SHADER,m]]){const w=o.createShader(c);o.shaderSource(w,x),o.compileShader(w),o.attachShader(t,w)}o.linkProgram(t);const f=new Map;return{made:t,works:()=>o.getProgramParameter(t,o.LINK_STATUS),at:c=>(f.has(c)||f.set(c,o.getUniformLocation(t,c)),f.get(c))}}async function Kt(o,d,m){const t=o.getContext("webgl2",{alpha:!0,antialias:!0,powerPreference:"low-power"});if(!t)return null;const f=W(t,Lt,Pt),c=W(t,Ct,Ht),x=W(t,Ut,Yt),w=W(t,qt,It),T=[f,c,x,w],rt=t.getExtension("KHR_parallel_shader_compile");for(let e=0;rt&&e<200&&!T.every(a=>t.getProgramParameter(a.made,rt.COMPLETION_STATUS_KHR));e++)await new Promise(a=>setTimeout(a,16));if(!T.every(e=>e.works()))return null;const Tt=Math.min(innerWidth,innerHeight)<600,[E,J]=Tt?[10,40]:[16,56],st=[],Q=[];for(let e=0;e<=J;e++)for(let a=0;a<=E;a++)st.push(a/E*2-1,Math.min(.9995,Math.max(5e-4,e/J)));for(let e=0;e<J;e++)for(let a=0;a<E;a++){const n=e*(E+1)+a;Q.push(n,n+1,n+E+1,n+1,n+E+2,n+E+1)}const z=$t(),lt=z.slice(),Rt=Array.from({length:z.length/8},(e,a)=>a),p=bt(7),ct=10500,ht=[];for(let e=0;e<ct;e++)ht.push(p()*zt,307+(p()-.5)*p()*265,p()*2,p()*.65,p(),p(),p(),p());const ut=550,Y=(...e)=>{const a=t.createVertexArray();t.bindVertexArray(a);let n=0,s=null;for(const{data:l,sizes:v,each:g}of e){s=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,s),t.bufferData(t.ARRAY_BUFFER,l instanceof Float32Array?l:new Float32Array(l),t.STATIC_DRAW);const k=v.reduce((A,O)=>A+O,0)*4;let y=0;for(const A of v)t.enableVertexAttribArray(n),t.vertexAttribPointer(n,A,t.FLOAT,!1,k,y),g&&t.vertexAttribDivisor(n,1),y+=A*4,n++}return{made:a,last:s}},ft=[-1,-1,1,-1,-1,1,1,-1,1,1,-1,1],mt=Y({data:st,sizes:[2],each:0},{data:z,sizes:[4,4],each:1});t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint16Array(Q),t.STATIC_DRAW);const wt=Y({data:ft,sizes:[2],each:0}),St=Y({data:ht,sizes:[4,4],each:0}),Mt=Y({data:ft,sizes:[2],each:0},{data:Array.from({length:ut*4},p),sizes:[4],each:1});let u=null,R={},Z=1,i=null,r=null;const _={open:0,size:0};let q=0,b=0,tt=0,dt=0,et=0,pt=!1,S=12,I=0,X=0,F=0,M=0,B=0,at=!1;const L=[],N=[0,0,-100,0],D=[0,0];function Nt(){if(!u)return;const e=Bt[u],a=d.getBoundingClientRect(),n=a.width>innerWidth*.9,s=n&&a.height<innerHeight*.22,l=s?Math.min(innerHeight*.36,innerWidth*.84):a.height;let v=n?Math.min(a.width*1.07,l*1.18):Math.min(a.width,l*1.09),g=a.top+l*(n?.51:.5);const k=n&&u!=="home",y=s?1:k?Math.min(1,Math.max(0,(window.scrollY??0)/Math.max(l,1))):0;k&&(g+=(window.scrollY??0)+(innerHeight*.5-l*.51-56)*y),v*=1+.3*y,r={x:a.left+a.width/2,y:g,size:v*e.size/1e3,yaw:Ft(e.yaw+(R.turn??0)+tt,(i==null?void 0:i.yaw)??0,360),tilt:e.tilt,deep:e.deep,open:e.open,think:e.think,fly:e.fly,lamps:R.lamps?1:0,dial:Ft(R.lit??0,(i==null?void 0:i.dial)??0,Z),day:document.documentElement.dataset.theme==="light"?1:0,leanX:(r==null?void 0:r.leanX)??0,leanY:(r==null?void 0:r.leanY)??0,finger:(r==null?void 0:r.finger)??0},i??(i={...r})}function vt(){if(!i||!t)return;const e=i,a=Math.min(devicePixelRatio||1,it[X],Math.sqrt(Gt/(innerWidth*innerHeight))),[n,s]=[Math.round((o.clientWidth||innerWidth)*a),Math.round((o.clientHeight||innerHeight)*a)];o.width!==n&&(o.width=n),o.height!==s&&(o.height=s);const l=e.size*a,v=Math.sin(S*.65)*9*l,g=(e.yaw+e.leanX*9+Math.sin(S*.21)*2.5)*Xt,k=Math.min(.6,Math.max(.12,e.tilt+e.leanY*.05)),[y,A]=[e.x*a,e.y*a],[O,G]=[e.leanX*16*a,e.leanY*12*a];t.viewport(0,0,n,s),t.clearColor(0,0,0,0),t.depthMask(!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);const H=(h,U,_t)=>{t.useProgram(h.made),t.uniform4f(h.at("uAt"),U,_t,l,a),t.uniform4f(h.at("uCam"),g,k,e.deep,1),t.uniform4f(h.at("uNow"),S,b,e.open*Math.min(1,Math.max(0,b*1.7-.7)),e.think),t.uniform4f(h.at("uTouch"),N[0]*a,N[1]*a,N[2],N[3]),t.uniform4f(h.at("uFinger"),D[0]*a,D[1]*a,e.finger,e.day),t.uniform4f(h.at("uCanvas"),n,s,dt,Math.min(2,Math.max(1,1.5/Math.max(l,.3)))*(1+e.think*.8))},xt=[y-O*.32,A-G*.32];t.disable(t.DEPTH_TEST),H(c,...xt),t.uniform4f(c.at("uHalo"),0,445,et,Math.min(1,Math.max(0,b*1.7-.25))),t.uniform4f(c.at("uLamp"),Z,R.lit??(u==="mine"?-2:-1),e.lamps,e.dial),t.bindVertexArray(wt.made),t.drawArrays(t.TRIANGLES,0,6),H(x,...xt),t.bindVertexArray(St.made),t.drawArrays(t.POINTS,0,ct),t.enable(t.DEPTH_TEST),H(f,y+O,A+G+v),t.bindVertexArray(mt.made);const At=h=>z[h*8+4]*4+Math.cos(z[h*8]+g);Rt.sort((h,U)=>At(h)-At(U)).forEach((h,U)=>lt.set(z.subarray(h*8,h*8+8),U*8)),t.bindBuffer(t.ARRAY_BUFFER,mt.last),t.bufferSubData(t.ARRAY_BUFFER,0,lt);for(const h of[0,1])t.depthMask(h===0),t.uniform1f(f.at("uPart"),h),t.drawElementsInstanced(t.TRIANGLES,Q.length,t.UNSIGNED_SHORT,0,z.length/8);t.disable(t.DEPTH_TEST),H(c,y+O,A+G+v),t.uniform4f(c.at("uHalo"),1,71*(1+e.think*.9),et,1),t.bindVertexArray(wt.made),t.drawArrays(t.TRIANGLES,0,6),H(w,y+O*2,A+G*2),t.uniform4f(w.at("uFly"),e.fly,0,0,0),t.bindVertexArray(Mt.made),t.drawArraysInstanced(t.TRIANGLES,0,6,ut),o.dataset.drawn="yes"}const j=()=>pt||at||m();function kt(e){let a=Math.abs(q-b);if(b=Math.min(q,b+e/Vt),!i||!r)return a;for(const n of Object.keys(ot)){const s=r[n]-i[n];n==="open"||n==="size"?([i[n],_[n]]=Wt(i[n],_[n],r[n],ot[n],e),a=Math.max(a,Math.abs(_[n]))):i[n]+=s*(1-Math.exp(-ot[n]*e)),a=Math.max(a,Math.abs(s)/(n==="yaw"?40:n==="x"||n==="y"?200:1))}return a}function nt(e){if(F=0,!u||document.hidden)return void(M=0);const a=M?e-M:16;M=e,B+=Math.min(a,64)/1e3;const n=I>Dt&&!j();if(n&&B<.03)return void(F=requestAnimationFrame(nt));const s=B;B=0,I+=s;const l=j()?0:Math.min(1,Math.max(0,(jt+5-I)/5));if(S+=s*l,dt+=s*l*((i==null?void 0:i.fly)??0),et+=s*l*(.035+.22*((i==null?void 0:i.think)??0)),u!=="home"&&u!=="wait"&&r){const g=s*l*(u==="answer"?2.2:1.2);tt+=g,r.yaw+=g}const v=kt(s);vt(),n||Ot(a),l>0||v>.002?F=requestAnimationFrame(nt):M=0}function Ot(e){if(e>250||(L.push(e),L.length<40))return;const a=L.slice(8).sort((n,s)=>n-s)[16];L.length=0,o.dataset.pace=String(Math.round(1e3/a)),!(a<25)&&(X<it.length-1?X++:a>45&&(at=!0),o.dataset.sharp=String(it[X]))}function P(){if(I=0,!(!u||document.hidden)){if((m()||at)&&r)return i={...r,leanX:0,leanY:0,finger:0,think:0,open:1,fly:0},_.open=_.size=0,b=1,vt();F||(F=requestAnimationFrame(nt))}}function V(e,a,n){j()||!u||S-N[2]<(n<1?1.4:.35)||N.splice(0,4,e,a,S,n)}const gt=(e,a)=>{!r||j()||(D[0]=e.clientX,D[1]=e.clientY,r.finger=a,r.leanX=Math.max(-1,Math.min(1,e.clientX/innerWidth*2-1)),r.leanY=Math.max(-1,Math.min(1,e.clientY/innerHeight*2-1)))};addEventListener("pointerdown",e=>{u&&(V(e.clientX,e.clientY,1),gt(e,1),P())},{passive:!0}),addEventListener("pointermove",e=>{u&&(gt(e,1),V(e.clientX,e.clientY,.35),P())},{passive:!0});const yt=e=>{!r||e.pointerType==="mouse"||(r.finger=r.leanX=r.leanY=0)};addEventListener("pointerup",yt,{passive:!0}),addEventListener("pointercancel",yt,{passive:!0});const C=()=>{Nt(),P()};return addEventListener("scroll",C,{passive:!0}),addEventListener("resize",C),document.addEventListener("visibilitychange",P),o.addEventListener("webglcontextlost",e=>{e.preventDefault(),cancelAnimationFrame(F),u=null,o.dispatchEvent(new Event("gone"))}),{go(e,a){i&&(u==="wait"&&e==="answer"||e&&e===u&&a.turn!==R.turn)&&V(i.x,i.y,.9),e!==u&&(tt=0),u=e,R=a,a.lamps&&(Z=a.lamps),cancelAnimationFrame(F),F=M=0,L.length=0,e&&C()},grown(e){q=Math.max(q,e),C()},stir:()=>i&&V(i.x,i.y,.9),pause(e){pt=e,P()},again:C}}export{Wt as glide,$t as growth,Kt as makeWorld};

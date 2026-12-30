const xt=`#version 300 es
precision highp float;
uniform vec4 uAt;      // where the middle of the drawing is on the canvas, pixels in one unit, pixels in one point of the screen
uniform vec4 uCam;     // turn, lean, how much nearer things are larger, light
uniform vec4 uNow;     // time, how much has grown, how far the petals are open, thinking
uniform vec4 uTouch;   // the last touch: where, when, how hard
uniform vec4 uFinger;  // where the finger or mouse is now, and how much of it is felt; morning
uniform vec4 uCanvas;  // width, height, how far the lights have flown, sharpness of what is far
float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }`,V=`${xt}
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
vec4 seen(vec2 p, float z) { return vec4(p.x / uCanvas.x * 2. - 1., 1. - p.y / uCanvas.y * 2., z, 1.); }`,G=`${xt}
in float vLit;
out vec4 color;`,kt=`${V}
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
}`,Ot=`${G}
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
}`,_t=`${V}
layout(location=0) in vec2 aAt;
uniform vec4 uHalo;  // which of the two, its size, the light's turn, how much of the ring is drawn
out vec2 vAt;
void main() {
  vAt = aAt * uHalo.y;
  vec2 mid = uHalo.x < .5 ? uAt.xy : stand(vec3(0.)).xy;
  gl_Position = seen(meet(mid + vAt * uAt.z), .999);
  if (uHalo.x > .5) gl_Position.z = -.999;
}`,Pt=`${G}
in vec2 vAt;
uniform vec4 uHalo;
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
  color = sum * uCam.w;
}`,Ct=`${V}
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
}`,Lt=`${G}
in float vShine;
void main() {
  float a = vShine * (1. + 2. * vLit);
  color = vec4(mix(vec3(1., .753, .427), vec3(.6, .3, .05), uFinger.w) * a, a * uFinger.w) * uCam.w;
}`,Ht=`${V}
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
}`,Ut=`${G}
in vec2 vAt;
in float vShine;
void main() {
  float a = vShine * smoothstep(1., .55, abs(vAt.x)) * smoothstep(1., .6, abs(vAt.y)) * (1. + vLit) * mix(1., .55, uFinger.w);
  color = vec4(mix(vec3(1., .812, .573), vec3(.62, .36, .12), uFinger.w) * a, a * uFinger.w) * uCam.w;
}`,At=Math.PI*2,Yt=Math.PI/180,gt={home:{size:1,yaw:0,tilt:.28,deep:0,open:1,think:0,fly:.004},wait:{size:1.3,yaw:40,tilt:.38,deep:.7,open:.2,think:1,fly:.3},answer:{size:1.04,yaw:72,tilt:.31,deep:.35,open:1,think:0,fly:.01}},yt={x:3,y:7,size:2,yaw:1.5,tilt:1.7,deep:1.6,open:1.9,think:2,fly:1.8,day:3,leanX:2.1,leanY:2.1,finger:3.5},It=20,Xt=240,Bt=2.6,et=[2,1.5,1.1,.8],Dt=26e5;function Ft(o){return()=>(o=o*16807%2147483647)/2147483647}function qt(){const o=Ft(42),F=[],E=[[7,140,340,93],[8,285,245,119],[10,408,113,122]];for(const t of[2,1,0]){const[f,h,b,m]=E[t];for(let T=0;T<f;T++)F.push((T+.5)*At/f,h,b,m,t,o(),(2-t)*.35+o()*.3,0)}return new Float32Array(F)}function j(o,F,E){const t=o.createProgram();for(const[h,b]of[[o.VERTEX_SHADER,F],[o.FRAGMENT_SHADER,E]]){const m=o.createShader(h);o.shaderSource(m,b),o.compileShader(m),o.attachShader(t,m)}o.linkProgram(t);const f=new Map;return{made:t,works:()=>o.getProgramParameter(t,o.LINK_STATUS),at:h=>(f.has(h)||f.set(h,o.getUniformLocation(t,h)),f.get(h))}}async function jt(o,F,E){const t=o.getContext("webgl2",{alpha:!0,antialias:!0,powerPreference:"low-power"});if(!t)return null;const f=j(t,kt,Ot),h=j(t,_t,Pt),b=j(t,Ct,Lt),m=j(t,Ht,Ut),T=[f,h,b,m],at=t.getExtension("KHR_parallel_shader_compile");for(let e=0;at&&e<200&&!T.every(a=>t.getProgramParameter(a.made,at.COMPLETION_STATUS_KHR));e++)await new Promise(a=>setTimeout(a,16));if(!T.every(e=>e.works()))return null;const Et=Math.min(innerWidth,innerHeight)<600,[g,W]=Et?[10,40]:[16,56],nt=[],$=[];for(let e=0;e<=W;e++)for(let a=0;a<=g;a++)nt.push(a/g*2-1,Math.min(.9995,Math.max(5e-4,e/W)));for(let e=0;e<W;e++)for(let a=0;a<g;a++){const n=e*(g+1)+a;$.push(n,n+1,n+g+1,n+1,n+g+2,n+g+1)}const y=qt(),ot=y.slice(),bt=Array.from({length:y.length/8},(e,a)=>a),w=Ft(7),it=10500,rt=[];for(let e=0;e<it;e++)rt.push(w()*At,307+(w()-.5)*w()*265,w()*2,w()*.65,w(),w(),w(),w());const st=550,C=(...e)=>{const a=t.createVertexArray();t.bindVertexArray(a);let n=0,r=null;for(const{data:c,sizes:d,each:D}of e){r=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,c instanceof Float32Array?c:new Float32Array(c),t.STATIC_DRAW);const tt=d.reduce((v,N)=>v+N,0)*4;let A=0;for(const v of d)t.enableVertexAttribArray(n),t.vertexAttribPointer(n,v,t.FLOAT,!1,tt,A),D&&t.vertexAttribDivisor(n,1),A+=v*4,n++}return{made:a,last:r}},lt=[-1,-1,1,-1,-1,1,1,-1,1,1,-1,1],ct=C({data:nt,sizes:[2],each:0},{data:y,sizes:[4,4],each:1});t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint16Array($),t.STATIC_DRAW);const ht=C({data:lt,sizes:[2],each:0}),Tt=C({data:rt,sizes:[4,4],each:0}),zt=C({data:lt,sizes:[2],each:0},{data:Array.from({length:st*4},w),sizes:[4],each:1});let u=null,l=null,i=null,L=0,x=0,H=0,ut=0,K=0,ft=!1,z=12,U=0,Y=0,p=0,S=0,I=0,J=!1;const M=[],R=[0,0,-100,0],X=[0,0];function St(){if(!u)return;const e=gt[u],a=F.getBoundingClientRect(),n=a.width>innerWidth*.9;let r=n?Math.min(a.width*1.07,a.height*1.18):Math.min(a.width,a.height*1.09),c=a.top+a.height*(n?.51:.5);const d=n&&u!=="home"?Math.min(1,Math.max(0,(window.scrollY??0)/Math.max(a.height,1))):0;c+=((window.scrollY??0)+(innerHeight*.5-a.height*.51-56)*d)*(n&&u!=="home"?1:0),r*=1+.3*d,i={x:a.left+a.width/2,y:c,size:r*e.size/1e3,yaw:e.yaw+H,tilt:e.tilt,deep:e.deep,open:e.open,think:e.think,fly:e.fly,day:document.documentElement.dataset.theme==="light"?1:0,leanX:(i==null?void 0:i.leanX)??0,leanY:(i==null?void 0:i.leanY)??0,finger:(i==null?void 0:i.finger)??0},l??(l={...i})}function wt(){if(!l||!t)return;const e=l,a=Math.min(devicePixelRatio||1,et[Y],Math.sqrt(Dt/(innerWidth*innerHeight))),[n,r]=[Math.round((o.clientWidth||innerWidth)*a),Math.round((o.clientHeight||innerHeight)*a)];o.width!==n&&(o.width=n),o.height!==r&&(o.height=r);const c=e.size*a,d=Math.sin(z*.65)*9*c,D=(e.yaw+e.leanX*9+Math.sin(z*.21)*2.5)*Yt,tt=Math.min(.6,Math.max(.12,e.tilt+e.leanY*.05)),[A,v]=[e.x*a,e.y*a],[N,q]=[e.leanX*16*a,e.leanY*12*a];t.viewport(0,0,n,r),t.clearColor(0,0,0,0),t.depthMask(!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);const _=(s,P,Mt)=>{t.useProgram(s.made),t.uniform4f(s.at("uAt"),P,Mt,c,a),t.uniform4f(s.at("uCam"),D,tt,e.deep,1),t.uniform4f(s.at("uNow"),z,x,e.open*Math.min(1,Math.max(0,x*1.7-.7)),e.think),t.uniform4f(s.at("uTouch"),R[0]*a,R[1]*a,R[2],R[3]),t.uniform4f(s.at("uFinger"),X[0]*a,X[1]*a,e.finger,e.day),t.uniform4f(s.at("uCanvas"),n,r,ut,Math.min(2,Math.max(1,1.5/Math.max(c,.3)))*(1+e.think*.8))},vt=[A-N*.32,v-q*.32];t.disable(t.DEPTH_TEST),_(h,...vt),t.uniform4f(h.at("uHalo"),0,445,K,Math.min(1,Math.max(0,x*1.7-.25))),t.bindVertexArray(ht.made),t.drawArrays(t.TRIANGLES,0,6),_(b,...vt),t.bindVertexArray(Tt.made),t.drawArrays(t.POINTS,0,it),t.enable(t.DEPTH_TEST),_(f,A+N,v+q+d),t.bindVertexArray(ct.made);const pt=s=>y[s*8+4]*4+Math.cos(y[s*8]+D);bt.sort((s,P)=>pt(s)-pt(P)).forEach((s,P)=>ot.set(y.subarray(s*8,s*8+8),P*8)),t.bindBuffer(t.ARRAY_BUFFER,ct.last),t.bufferSubData(t.ARRAY_BUFFER,0,ot);for(const s of[0,1])t.depthMask(s===0),t.uniform1f(f.at("uPart"),s),t.drawElementsInstanced(t.TRIANGLES,$.length,t.UNSIGNED_SHORT,0,y.length/8);t.disable(t.DEPTH_TEST),_(h,A+N,v+q+d),t.uniform4f(h.at("uHalo"),1,71*(1+e.think*.9),K,1),t.bindVertexArray(ht.made),t.drawArrays(t.TRIANGLES,0,6),_(m,A+N*2,v+q*2),t.uniform4f(m.at("uFly"),e.fly,0,0,0),t.bindVertexArray(zt.made),t.drawArraysInstanced(t.TRIANGLES,0,6,st),o.dataset.drawn="yes"}const B=()=>ft||J||E();function Rt(e){let a=Math.abs(L-x);if(x=Math.min(L,x+e/Bt),!l||!i)return a;for(const n of Object.keys(yt)){const r=i[n]-l[n];l[n]+=r*(1-Math.exp(-yt[n]*e)),a=Math.max(a,Math.abs(r)/(n==="yaw"?40:n==="x"||n==="y"?200:1))}return a}function Q(e){if(p=0,!u||document.hidden)return void(S=0);const a=S?e-S:16;S=e,I+=Math.min(a,64)/1e3;const n=U>It&&!B();if(n&&I<.03)return void(p=requestAnimationFrame(Q));const r=I;I=0,U+=r;const c=B()?0:Math.min(1,Math.max(0,(Xt+5-U)/5));z+=r*c,ut+=r*c*((l==null?void 0:l.fly)??0),K+=r*c*(.035+.22*((l==null?void 0:l.think)??0)),u==="answer"&&i&&(H+=r*c*2.2,i.yaw=gt.answer.yaw+H);const d=Rt(r);wt(),n||Nt(a),c>0||d>.002?p=requestAnimationFrame(Q):S=0}function Nt(e){if(e>250||(M.push(e),M.length<40))return;const a=M.slice(8).sort((n,r)=>n-r)[16];M.length=0,o.dataset.pace=String(Math.round(1e3/a)),!(a<25)&&(Y<et.length-1?Y++:a>45&&(J=!0),o.dataset.sharp=String(et[Y]))}function k(){if(U=0,!(!u||document.hidden)){if((E()||J)&&i)return l={...i,leanX:0,leanY:0,finger:0,think:0,open:1,fly:0},x=1,wt();p||(p=requestAnimationFrame(Q))}}function Z(e,a,n){B()||!u||z-R[2]<(n<1?1.4:.35)||R.splice(0,4,e,a,z,n)}const dt=(e,a)=>{!i||B()||(X[0]=e.clientX,X[1]=e.clientY,i.finger=a,i.leanX=Math.max(-1,Math.min(1,e.clientX/innerWidth*2-1)),i.leanY=Math.max(-1,Math.min(1,e.clientY/innerHeight*2-1)))};addEventListener("pointerdown",e=>{u&&(Z(e.clientX,e.clientY,1),dt(e,1),k())},{passive:!0}),addEventListener("pointermove",e=>{u&&(dt(e,1),Z(e.clientX,e.clientY,.35),k())},{passive:!0});const mt=e=>{!i||e.pointerType==="mouse"||(i.finger=i.leanX=i.leanY=0)};addEventListener("pointerup",mt,{passive:!0}),addEventListener("pointercancel",mt,{passive:!0});const O=()=>{St(),k()};return addEventListener("scroll",O,{passive:!0}),addEventListener("resize",O),document.addEventListener("visibilitychange",k),o.addEventListener("webglcontextlost",e=>{e.preventDefault(),cancelAnimationFrame(p),u=null,o.dispatchEvent(new Event("gone"))}),{go(e){u==="wait"&&e==="answer"&&l&&Z(l.x,l.y,.9),e!==u&&e!=="answer"&&(H=0),u=e,cancelAnimationFrame(p),p=S=0,M.length=0,e&&O()},grown(e){L=Math.max(L,e),O()},pause(e){ft=e,k()},again:O}}export{qt as growth,jt as makeWorld};

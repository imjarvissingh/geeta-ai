// Original procedural artwork. Build the filaments once per resize, then
// composite them over the sky. No network, shaders or animation dependency.
import { t } from "./dom.js";

const tau = 2 * Math.PI;
type Pen = CanvasRenderingContext2D;
function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(x-r, y-r, r*2, r*2);
}

function artwork(size: number, sky: boolean) {
  const layer = document.createElement("canvas");
  layer.width = layer.height = size;
  const c = layer.getContext("2d")!;
  c.scale(size/1000, size/1000);
  c.translate(500, 500);
  let seed = 42;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  if (sky) {
    c.strokeStyle = "#ffcb8655";
    for (const r of [306, 316, 395]) {
      c.lineWidth = r === 306 ? 1 : .55;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    for (let j = 0; j < 180; j++) {
      c.rotate(tau/180);
      c.fillStyle = "#ffc7808c";
      c.fillRect(0, 312, .9, j%5 ? 4 : 10);
      if (j%15 === 0) {
        c.fillStyle = "#ffdc9f";
        c.fillRect(-2, 393, 4, 4);
      }
    }
    for (const y of [-395, -306, 306, 395]) {
      glow(c, 0, y, 26, "#ff993399");
      c.fillStyle = "#ffe8af";
      c.beginPath();
      c.arc(0, y, 4, 0, tau);
      c.fill();
    }
    for (let j = 0; j < 10500; j++) {
      const a = rand()*tau, r = 307 + (rand()-.5)*rand()*265;
      c.fillStyle = "rgba(255,192,109," + rand()*.65 + ")";
      c.fillRect(Math.sin(a)*r, Math.cos(a)*r, rand()*2, rand()*2);
    }
    return layer;
  }

  // Each ring opens at a different angle. Project depth onto the water
  // plane and paint the far petals first. Adjacent curves trace each vein.
  const petals = [
    { count: 7, reach: 140, height: 340, width: 93 },
    { count: 8, reach: 285, height: 245, width: 119 },
    { count: 10, reach: 408, height: 113, width: 122 },
  ];
  glow(c, 0, 25, 415, "#ff882e62");
  petals.forEach(({ count, reach, height, width }, ring) => {
    const angles = Array.from({length: count}, (_, i) => (i+.5)*tau/count)
      .sort((a,b) => Math.cos(a)-Math.cos(b));
    for (const angle of angles) {
      const x = Math.sin(angle), z = Math.cos(angle);
      const point = (v: number, u: number): [number, number] => {
        const spread = Math.sin(Math.PI*v)**1.18;
        const d = reach*v + 36*spread;
        const side = u*width*spread;
        return [x*d + z*side, 151 - height*v + (z*d - x*side)*.28
          + spread*(26 - 62*u*u + ring*12) - (1-ring*.45)*55*v**5];
      };
      const trace = (u: number, back = false) => {
        for (let k = 0; k <= 64; k++) c.lineTo(...point(back ? 1-k/64 : k/64, u));
      };
      c.beginPath();
      trace(-1);
      trace(1, true);
      const shade = c.createLinearGradient(0, 154, ...point(1, 0));
      shade.addColorStop(0, "#ffa239");
      shade.addColorStop(.32, "#7c3021");
      shade.addColorStop(.72, "#391c27");
      shade.addColorStop(1, "#ffbb59");
      c.fillStyle = shade;
      c.fill();
      c.globalCompositeOperation = "lighter";
      for (let j = -76; j <= 76; j++) {
        const u = j/76;
        c.beginPath();
        trace(u);
        c.lineWidth = Math.abs(j) === 76 ? 1.7 : rand()*.9;
        c.strokeStyle = "rgba(255,153,64," + (.06 + .32*rand() + .45*u**8) + ")";
        c.stroke();
        for (let i = 0; i < 13; i++) {
          const [px, py] = point(rand(), u);
          c.fillStyle = "rgba(255,200,119,"+rand()*.72+")";
          c.fillRect(px, py, rand()*1.7, rand()*1.7);
        }
      }
      c.globalCompositeOperation = "source-over";
    }
  });
  glow(c, 0, 150, 71, "#ffcd72be");
  return layer;
}

let scene: ((open: boolean) => void) | undefined;
export function setScene(open: boolean) {
  const canvas = document.querySelector<HTMLCanvasElement>("#lotus");
  if (!canvas) return;
  if (!scene && open) {
    const c = canvas.getContext("2d");
    if (c) scene = init(canvas, c);
  }
  scene?.(open);
}

function init(canvas: HTMLCanvasElement, c: Pen) {
  const motion = document.getElementById("motion")!;
  const sound = document.getElementById("sound")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduce.matches, active = false, frame = 0, time = 0, last = 0;
  let w = 0, h = 0, size = 0, cx = 0, cy = 0;
  let flower: HTMLCanvasElement, halo: HTMLCanvasElement;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  const dust = Array.from({length: 550}, () => [Math.random(), Math.random(), Math.random()] as const);

  function draw() {
    c.clearRect(0, 0, w, h);
    c.drawImage(halo, cx-size/2-x*.32, cy-size/2-y*.32, size, size);
    const drift = Math.sin(time*.65)*size*.009;
    c.drawImage(flower, cx-size/2+x, cy-size/2+y+drift, size, size);
    for (const [a,b,r] of dust) {
      const px = a*w + x*r*2;
      const py = ((b + 1 - (time*.009*r)%1)%1)*h + y*r;
      c.globalAlpha = .48 + .38*Math.sin(time*r*2+a*80);
      c.fillStyle = "#ffcf92";
      c.fillRect(px, py, .65+r*r*1.8, .65+r*r*1.8);
    }
    c.globalAlpha = 1;
  }
  function resize() {
    if (!active) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 2, 2200/Math.max(w,h));
    canvas.width = w*scale;
    canvas.height = h*scale;
    c.scale(scale, scale);
    const portrait = matchMedia("(max-width: 850px)").matches;
    cx = w*(portrait ? .5 : .728);
    cy = portrait ? h*.51 : h*.5;
    size = portrait ? Math.min(w*1.07,h*1.18) : Math.min(w*.572,h*1.09);
    const resolution = Math.min(1600, Math.ceil(size*scale));
    if (flower?.width !== resolution) {
      flower = artwork(resolution, false);
      halo = artwork(resolution, true);
    }
    draw();
  }
  function tick(now: number) {
    if (now-last >= 32) {
      time += Math.min(now-last, 64)/1000;
      last = now;
      x += (targetX-x)*.065;
      y += (targetY-y)*.065;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    motion.hidden = false;
    motion.dataset.paused = String(paused);
    motion.setAttribute("aria-label", t(paused ? "playMotion" : "pauseMotion"));
    if (active && !paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  motion.onclick = () => { paused = !paused; sync(); };
  reduce.addEventListener?.("change", () => { paused = reduce.matches; sync(); });
  window.addEventListener("pointermove", e => {
    if (!active || paused || e.pointerType !== "mouse") return;
    targetX = (e.clientX/w-.5)*32;
    targetY = (e.clientY/h-.5)*24;
  });
  window.addEventListener("resize", resize);

  // Quiet, opt-in drone, synthesized locally. Release the context on exit.
  let audio: AudioContext | undefined;
  function stop() {
    void audio?.close();
    audio = undefined;
    sound.setAttribute("aria-pressed", "false");
  }
  sound.hidden = !window.AudioContext;
  sound.onclick = () => {
    if (audio) return stop();
    audio = new AudioContext();
    for (const frequency of [146.83, 220, 293.66, 294.05]) {
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = frequency;
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(.027, audio.currentTime+2);
      tone.connect(gain).connect(audio.destination);
      tone.start();
    }
    sound.setAttribute("aria-pressed", "true");
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    sync();
  });
  return (open: boolean) => {
    active = open;
    if (open) resize();
    else stop();
    sync();
  };
}

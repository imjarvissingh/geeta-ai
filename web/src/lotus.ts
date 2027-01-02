// Geeta AI — the place the whole app stands in: Astra's golden lotus, halo and dust, in three dimensions (ADR-035).
// Every curve is Astra's. Drawn with the browser's own WebGL 2, without a library, so that the flower can grow out of its own
// threads, open, turn, breathe and give way to a finger. It is loaded after the words: nothing on the page waits for it (place.ts).
import { DUST_FRAGMENT, DUST_VERTEX, HALO_FRAGMENT, HALO_VERTEX, PETAL_FRAGMENT, PETAL_VERTEX, STAR_FRAGMENT, STAR_VERTEX } from "./lotus-shaders.js";
import type { Pose, Spot, World } from "./place.js";

const TURN = Math.PI * 2;
const RAD = Math.PI / 180;

/** The views of one flower. Home is Astra's picture: seen a little from above, open, straight on. */
const POSES: Record<Pose, { size: number; yaw: number; tilt: number; deep: number; open: number; think: number; fly: number }> = {
  home: { size: 1, yaw: 0, tilt: 0.28, deep: 0, open: 1, think: 0, fly: 0.004 },
  // While it thinks the camera goes in: the lights stream past, the petals draw together and the dust winds into them.
  wait: { size: 1.3, yaw: 40, tilt: 0.38, deep: 0.7, open: 0.2, think: 1, fly: 0.3 },
  // The answer is there: the flower opens again, turned to another side, and goes on turning slowly.
  answer: { size: 1.04, yaw: 72, tilt: 0.31, deep: 0.35, open: 1, think: 0, fly: 0.01 },
  // The reading rooms. Today is seen from low down, near the water. The book is seen from above, with its 18 lights.
  today: { size: 1.06, yaw: -34, tilt: 0.2, deep: 0.35, open: 0.9, think: 0, fly: 0.008 },
  read: { size: 0.98, yaw: 128, tilt: 0.52, deep: 0.3, open: 1, think: 0, fly: 0.012 },
  chapter: { size: 1.1, yaw: 150, tilt: 0.42, deep: 0.45, open: 0.94, think: 0, fly: 0.008 },
  card: { size: 0.92, yaw: -64, tilt: 0.27, deep: 0.25, open: 1, think: 0, fly: 0.006 },
  mine: { size: 0.88, yaw: 216, tilt: 0.33, deep: 0.25, open: 1, think: 0, fly: 0.012 },
};
type Eased = "x" | "y" | "size" | "yaw" | "tilt" | "deep" | "open" | "think" | "fly" | "day" | "leanX" | "leanY" | "finger" | "lamps" | "dial";
/** How quickly each thing follows, per second. Slow, so that it has weight. The petals and the size also start softly (glide). */
const PACE: Record<Eased, number> = { x: 3, y: 7, size: 3.4, yaw: 1.5, tilt: 1.7, deep: 1.6, open: 3.4, think: 2, fly: 1.8, day: 3, leanX: 2.1, leanY: 2.1, finger: 3.5, lamps: 1.6, dial: 1.8 };
/** The same direction on a round thing, by the shorter way from where it stands. */
const nearest = (to: number, from: number, round: number): number => to + Math.round((from - to) / round) * round;

/** Left alone, it draws every second picture after this long, and stands still after this long. */
const EASY_AFTER_S = 5;
export function activity(quiet: number): number {
  return Math.min(1, Math.max(0, (30 - quiet) / 5));
}
/** From nothing to the open flower takes at least this long, and never less than the page itself takes to load. */
const GROWS_IN_S = 2.6;
/** Pixels for each point of the screen, best first. A phone that cannot keep up gets the next one. */
const SHARPNESS = [2, 1.5, 1.1, 0.8];
const MOST_PIXELS = 2_600_000;

/**
 * One step of a movement that starts softly, ends softly and never goes past its goal. The petals close and open with it,
 * together with the flower's size: easing that starts at full speed looked like a flower that snaps shut.
 */
export function glide(now: number, speed: number, goal: number, pace: number, dt: number): [number, number] {
  const off = now - goal;
  const push = (speed + pace * off) * dt;
  const fade = Math.exp(-pace * dt);
  return [goal + (off + push) * fade, (speed - pace * push) * fade];
}
/** The same small numbers every time, so that the flower always grows the same way. */
function numbers(seed: number): () => number {
  return () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
}

/** Astra's three rings, the outer one first: angle, reach, height, width; ring, its own number, how late it opens, nothing. */
export function growth(): Float32Array {
  const n = numbers(42);
  const all: number[] = [];
  const rings = [[7, 140, 340, 93], [8, 285, 245, 119], [10, 408, 113, 122]] as const;
  for (const ring of [2, 1, 0]) {
    const [count, reach, height, width] = rings[ring]!;
    for (let i = 0; i < count; i++) all.push(((i + 0.5) * TURN) / count, reach, height, width, ring, n(), (2 - ring) * 0.35 + n() * 0.3, 0);
  }
  return new Float32Array(all);
}

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram()!;
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    made,
    works: () => gl.getProgramParameter(made, gl.LINK_STATUS) as boolean,
    at: (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name));
      return places.get(name)!;
    },
  };
}

/** Makes the place on the canvas, or gives null where the device cannot draw it. `room` is where on the page the flower stands. */
export async function makeWorld(canvas: HTMLCanvasElement, room: HTMLElement, less: () => boolean): Promise<World | null> {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  const petal = program(gl, PETAL_VERTEX, PETAL_FRAGMENT);
  const halo = program(gl, HALO_VERTEX, HALO_FRAGMENT);
  const dust = program(gl, DUST_VERTEX, DUST_FRAGMENT);
  const star = program(gl, STAR_VERTEX, STAR_FRAGMENT);
  const programs = [petal, halo, dust, star];
  // The phone's graphics chip prepares them beside the page. Asking too early would hold the page up.
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  for (let i = 0; beside && i < 200 && !programs.every((p) => gl.getProgramParameter(p.made, beside.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 16));
  if (!programs.every((p) => p.works())) return null;

  /* What there is to draw */
  const small = Math.min(innerWidth, innerHeight) < 600;
  const [across, along] = small ? [10, 40] : [16, 56];
  const grid: number[] = [];
  const faces: number[] = [];
  for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) grid.push((i / across) * 2 - 1, Math.min(0.9995, Math.max(0.0005, j / along)));
  for (let j = 0; j < along; j++) {
    for (let i = 0; i < across; i++) {
      const a = j * (across + 1) + i;
      faces.push(a, a + 1, a + across + 1, a + 1, a + across + 2, a + across + 1);
    }
  }
  const petals = growth();
  const sorted = petals.slice();
  const order = Array.from({ length: petals.length / 8 }, (_, i) => i);
  const n = numbers(7);
  const grains = 10_500;
  const gold: number[] = [];
  for (let i = 0; i < grains; i++) gold.push(n() * TURN, 307 + (n() - 0.5) * n() * 265, n() * 2, n() * 0.65, n(), n(), n(), n());
  const lights = 550;
  /** One group of things: its numbers, and how they are read. */
  const group = (...parts: { data: number[] | Float32Array; sizes: number[]; each: 0 | 1 }[]) => {
    const made = gl.createVertexArray();
    gl.bindVertexArray(made);
    let at = 0;
    let last: WebGLBuffer | null = null;
    for (const { data, sizes, each } of parts) {
      last = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, last);
      gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), gl.STATIC_DRAW);
      const step = sizes.reduce((a, b) => a + b, 0) * 4;
      let from = 0;
      for (const size of sizes) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, step, from);
        if (each) gl.vertexAttribDivisor(at, 1);
        from += size * 4;
        at++;
      }
    }
    return { made, last };
  };
  const square = [-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1];
  const flower = group({ data: grid, sizes: [2], each: 0 }, { data: petals, sizes: [4, 4], each: 1 });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const plane = group({ data: square, sizes: [2], each: 0 });
  const cloud = group({ data: gold, sizes: [4, 4], each: 0 });
  const air = group({ data: square, sizes: [2], each: 0 }, { data: Array.from({ length: lights * 4 }, n), sizes: [4], each: 1 });

  /* Where everything is now, and where it is going */
  let pose: Pose | null = null;
  let spot: Spot = {};
  let count = 1;
  let here: Record<Eased, number> | null = null;
  let there: Record<Eased, number> | null = null;
  const speeds = { open: 0, size: 0 };
  let ready = 0;
  let grown = 0;
  let turned = 0;
  let flown = 0;
  let round = 0;
  let paused = false;
  let clock = 12;
  let quiet = 0;
  let sharp = 0;
  let frame = 0;
  let last = 0;
  let owed = 0;
  let tooSlow = false;
  const lately: number[] = [];
  const touch = [0, 0, -100, 0];
  const finger = [0, 0];

  /** The room the page gives the flower may change with the screen, the words, the text size, and as the reader scrolls. */
  function aim(): void {
    if (!pose) return;
    const p = POSES[pose];
    const box = room.getBoundingClientRect();
    const narrow = box.width > innerWidth * 0.9;
    // Where a phone gives its height to the words, as in a chapter, the flower stands behind them from the start.
    const low = narrow && box.height < innerHeight * 0.22;
    const high = low ? Math.min(innerHeight * 0.36, innerWidth * 0.84) : box.height;
    let size = narrow ? Math.min(box.width * 1.07, high * 1.18) : Math.min(box.width, high * 1.09);
    let y = box.top + high * (narrow ? 0.51 : 0.5);
    // On a phone the words move up over the flower. The flower does not leave: it sinks to the middle and glows behind them.
    const moves = narrow && pose !== "home";
    const down = low ? 1 : moves ? Math.min(1, Math.max(0, (window.scrollY ?? 0) / Math.max(high, 1))) : 0;
    if (moves) y += (window.scrollY ?? 0) + (innerHeight * 0.5 - high * 0.51 - 56) * down;
    size *= 1 + 0.3 * down;
    there = {
      x: box.left + box.width / 2, y, size: (size * p.size) / 1000, yaw: nearest(p.yaw + (spot.turn ?? 0) + turned, here?.yaw ?? 0, 360), tilt: p.tilt, deep: p.deep, open: p.open, think: p.think, fly: p.fly,
      lamps: spot.lamps ? 1 : 0, dial: nearest(spot.lit ?? 0, here?.dial ?? 0, count),
      day: document.documentElement.dataset.theme === "light" ? 1 : 0,
      leanX: there?.leanX ?? 0, leanY: there?.leanY ?? 0, finger: there?.finger ?? 0,
    };
    here ??= { ...there };
  }

  function draw(): void {
    if (!here || !gl) return;
    const e = here;
    const k = Math.min(devicePixelRatio || 1, SHARPNESS[sharp]!, Math.sqrt(MOST_PIXELS / (innerWidth * innerHeight)));
    // The canvas is as tall as the screen without the browser's bars, so that nothing jumps when they slide away.
    const [w, h] = [Math.round((canvas.clientWidth || innerWidth) * k), Math.round((canvas.clientHeight || innerHeight) * k)];
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const unit = e.size * k;
    const bob = Math.sin(clock * 0.65) * 9 * unit;
    const yaw = (e.yaw + e.leanX * 9 + Math.sin(clock * 0.21) * 2.5) * RAD;
    const tilt = Math.min(0.6, Math.max(0.12, e.tilt + e.leanY * 0.05));
    const [mx, my] = [e.x * k, e.y * k];
    const [lx, ly] = [e.leanX * 16 * k, e.leanY * 12 * k];

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    // Light is added to what is there. What has a body covers it.
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const use = (p: ReturnType<typeof program>, x: number, y: number) => {
      gl.useProgram(p.made);
      gl.uniform4f(p.at("uAt"), x, y, unit, k);
      gl.uniform4f(p.at("uCam"), yaw, tilt, e.deep, 1);
      gl.uniform4f(p.at("uNow"), clock, grown, e.open * Math.min(1, Math.max(0, grown * 1.7 - 0.7)), e.think);
      gl.uniform4f(p.at("uTouch"), touch[0]! * k, touch[1]! * k, touch[2]!, touch[3]!);
      gl.uniform4f(p.at("uFinger"), finger[0]! * k, finger[1]! * k, e.finger, e.day);
      gl.uniform4f(p.at("uCanvas"), w, h, flown, Math.min(2, Math.max(1, 1.5 / Math.max(unit, 0.3))) * (1 + e.think * 0.8));
    };
    // The halo hangs a little behind, so it moves less than the flower. Astra's own parallax.
    const back = [mx - lx * 0.32, my - ly * 0.32] as const;
    gl.disable(gl.DEPTH_TEST);
    use(halo, ...back);
    gl.uniform4f(halo.at("uHalo"), 0, 445, round, Math.min(1, Math.max(0, grown * 1.7 - 0.25)));
    gl.uniform4f(halo.at("uLamp"), count, spot.lit ?? (pose === "mine" ? -2 : -1), e.lamps, e.dial);
    gl.bindVertexArray(plane.made);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    use(dust, ...back);
    gl.bindVertexArray(cloud.made);
    gl.drawArrays(gl.POINTS, 0, grains);

    gl.enable(gl.DEPTH_TEST);
    use(petal, mx + lx, my + ly + bob);
    gl.bindVertexArray(flower.made);
    // The far petals first, as a painter would.
    const far = (i: number) => petals[i * 8 + 4]! * 4 + Math.cos(petals[i * 8]! + yaw);
    order.sort((a, b) => far(a) - far(b)).forEach((from, to) => sorted.set(petals.subarray(from * 8, from * 8 + 8), to * 8));
    gl.bindBuffer(gl.ARRAY_BUFFER, flower.last);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted);
    for (const part of [0, 1]) {
      gl.depthMask(part === 0);
      gl.uniform1f(petal.at("uPart"), part);
      gl.drawElementsInstanced(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0, petals.length / 8);
    }

    gl.disable(gl.DEPTH_TEST);
    use(halo, mx + lx, my + ly + bob);
    gl.uniform4f(halo.at("uHalo"), 1, 71 * (1 + e.think * 0.9), round, 1);
    gl.bindVertexArray(plane.made);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    use(star, mx + lx * 2, my + ly * 2);
    gl.uniform4f(star.at("uFly"), e.fly, 0, 0, 0);
    gl.bindVertexArray(air.made);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, lights);
    canvas.dataset.drawn = "yes";
  }

  const held = () => paused || tooSlow || less();

  function follow(dt: number): number {
    let left = Math.abs(ready - grown);
    grown = Math.min(ready, grown + dt / GROWS_IN_S);
    if (!here || !there) return left;
    for (const key of Object.keys(PACE) as Eased[]) {
      const gap = there[key] - here[key];
      if (key === "open" || key === "size") {
        [here[key], speeds[key]] = glide(here[key], speeds[key], there[key], PACE[key], dt);
        left = Math.max(left, Math.abs(speeds[key]));
      } else here[key] += gap * (1 - Math.exp(-PACE[key] * dt));
      left = Math.max(left, Math.abs(gap) / (key === "yaw" ? 40 : key === "x" || key === "y" ? 200 : 1));
    }
    return left;
  }

  function tick(now: number): void {
    frame = 0;
    if (!pose || document.hidden) return void (last = 0);
    const gap = last ? now - last : 16;
    last = now;
    owed += Math.min(gap, 64) / 1000;
    const easy = quiet > EASY_AFTER_S && !held();
    if (easy && owed < 0.03) return void (frame = requestAnimationFrame(tick));
    const dt = owed;
    owed = 0;
    quiet += dt;
    // It does not stop dead. Everything slows down over the last seconds.
    const awake = held() ? 0 : activity(quiet);
    clock += dt * awake;
    flown += dt * awake * (here?.fly ?? 0);
    round += dt * awake * (0.035 + 0.22 * (here?.think ?? 0));
    // Beside an answer it turns slowly, and slower still where someone reads.
    if (pose !== "home" && pose !== "wait" && there) {
      const by = dt * awake * (pose === "answer" ? 2.2 : 1.2);
      turned += by;
      there.yaw += by;
    }
    const left = follow(dt);
    draw();
    if (!easy) keepUp(gap);
    if (awake > 0 || left > 0.002) frame = requestAnimationFrame(tick);
    else last = 0;
  }

  /** Watches the frames. First the picture gets less sharp, and if even that is too much, it stands still. */
  function keepUp(gap: number): void {
    if (gap > 250) return;
    lately.push(gap);
    if (lately.length < 40) return;
    // The first few after a change say more about the change.
    const middle = lately.slice(8).sort((a, b) => a - b)[16]!;
    lately.length = 0;
    canvas.dataset.pace = String(Math.round(1000 / middle));
    if (middle < 25) return;
    if (sharp < SHARPNESS.length - 1) sharp++;
    else if (middle > 45) tooSlow = true;
    canvas.dataset.sharp = String(SHARPNESS[sharp]);
  }

  function wake(): void {
    quiet = 0;
    if (!pose || document.hidden) return;
    // Standing still for someone who asked for it, or for a phone that cannot move it: the finished picture, once.
    if ((less() || tooSlow) && there) {
      here = { ...there, leanX: 0, leanY: 0, finger: 0, think: 0, open: 1, fly: 0 };
      speeds.open = speeds.size = 0;
      grown = 1;
      return draw();
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }

  /** A touch goes out as a ring through the dust, the petals and the lights. */
  function ripple(x: number, y: number, force: number): void {
    if (held() || !pose || clock - touch[2]! < (force < 1 ? 1.4 : 0.35)) return;
    touch.splice(0, 4, x, y, clock, force);
  }
  const feel = (e: PointerEvent, felt: number) => {
    if (!there || held()) return;
    finger[0] = e.clientX;
    finger[1] = e.clientY;
    there.finger = felt;
    there.leanX = Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1));
    there.leanY = Math.max(-1, Math.min(1, (e.clientY / innerHeight) * 2 - 1));
  };
  // Only listened to, never held back: a finger that scrolls keeps scrolling.
  addEventListener("pointerdown", (e) => {
    if (!pose) return;
    ripple(e.clientX, e.clientY, 1);
    feel(e, 1);
    wake();
  }, { passive: true });
  addEventListener("pointermove", (e) => {
    if (!pose) return;
    feel(e, 1);
    ripple(e.clientX, e.clientY, 0.35);
    wake();
  }, { passive: true });
  const lift = (e: PointerEvent) => {
    if (!there || e.pointerType === "mouse") return;
    there.finger = there.leanX = there.leanY = 0;
  };
  addEventListener("pointerup", lift, { passive: true });
  addEventListener("pointercancel", lift, { passive: true });
  const moved = () => {
    aim();
    wake();
  };
  addEventListener("scroll", moved, { passive: true });
  addEventListener("resize", moved);
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    pose = null;
    canvas.dispatchEvent(new Event("gone"));
  });

  return {
    go(next, at) {
      // The answer is there, or a page of the book is turned: a ring of light goes out from the flower.
      if (here && ((pose === "wait" && next === "answer") || (next && next === pose && at.turn !== spot.turn))) ripple(here.x, here.y, 0.9);
      if (next !== pose) turned = 0;
      pose = next;
      spot = at;
      if (at.lamps) count = at.lamps;
      cancelAnimationFrame(frame);
      frame = last = 0;
      lately.length = 0;
      if (!next) return;
      moved();
    },
    grown(share) {
      ready = Math.max(ready, share);
      moved();
    },
    stir: () => here && ripple(here.x, here.y, 0.9),
    pause(on) {
      paused = on;
      wake();
    },
    again: moved,
  };
}

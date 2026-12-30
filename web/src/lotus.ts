// Geeta AI — the place the app opens in: one lotus on still water, with depth, light and a camera that never cuts (ADR-035).
// The look is Astra's golden lotus and halo. Here it is drawn in three dimensions with the browser's own WebGL 2, without a
// library, and it is loaded after the words: nothing on the page ever waits for it (place.ts).
import { MOTE_FRAGMENT, MOTE_VERTEX, PETAL_FRAGMENT, PETAL_VERTEX, PLACE_FRAGMENT, PLACE_VERTEX } from "./lotus-shaders.js";
import type { Pose, World } from "./place.js";

type V3 = [number, number, number];
const TURN = Math.PI * 2;
const HALF_VIEW = Math.tan((34 * Math.PI) / 360);

/** Where the camera stands. `fit` is how much of the place, in petal lengths, has to fit into the room the page gives it. */
const POSES: Record<Pose, { fit: [number, number]; pitch: number; yaw: number; high: number; open: number; gather: number; dim: number }> = {
  home: { fit: [2.45, 2.2], pitch: 9, yaw: 0, high: 0.72, open: 1, gather: 0, dim: 1 },
  // While it thinks, the camera rises, the petals draw in and the lights come to the flower.
  wait: { fit: [2.4, 2], pitch: 27, yaw: 34, high: 0.46, open: 0.58, gather: 0.85, dim: 0.95 },
  // The answer is there: seen from above, everything is open.
  answer: { fit: [2.3, 2.35], pitch: 60, yaw: 62, high: 0.2, open: 1, gather: 0, dim: 0.86 },
};
type Eased = "wide" | "tall" | "pitch" | "yaw" | "high" | "open" | "gather" | "dim" | "x" | "y" | "w" | "h" | "day" | "drawn" | "leanX" | "leanY";
/** How quickly each thing follows, per second. Slow, so that it has weight. */
const PACE: Record<Eased, number> = { wide: 2, tall: 2, pitch: 1.7, yaw: 1.5, high: 1.8, open: 1.5, gather: 1.5, dim: 2.5, x: 2.6, y: 2.6, w: 2.6, h: 2.6, day: 3, drawn: 2.2, leanX: 2.4, leanY: 2.4 };

/** After this long without a touch the place comes to rest, and the phone with it. */
const REST_AFTER_S = 24;
/** Pixels for each point of the screen, best first. A phone that cannot keep up gets the next one. */
const SHARPNESS = [1.5, 1.1, 0.8, 0.6];
const MOST_PIXELS = 1_700_000;

/** The same small numbers every time, so that the flower always grows the same way. */
function numbers(seed: number): () => number {
  return () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
}

/** Every petal, thread and the seed head: angle, length, width, ring; lean, bend, bowl, its own number. */
export function growth(): Float32Array {
  const n = numbers(42);
  const all: number[] = [];
  const rings = [
    [6, 0.52, 0.15, 0.62, -0.62, 0.95, 0],
    [8, 0.7, 0.2, 0.95, -0.72, 0.8, 0.5],
    [10, 0.86, 0.235, 1.22, -0.78, 0.62, 0],
    [12, 0.98, 0.25, 1.44, -0.62, 0.5, 0.5],
  ] as const;
  rings.forEach(([count, long, wide, lean, bend, bowl, shift], ring) => {
    for (let i = 0; i < count; i++) {
      const own = n();
      all.push(((i + shift) / count) * TURN + (own - 0.5) * 0.12, long * (0.95 + n() * 0.1), wide * (0.95 + n() * 0.1), ring, lean + (n() - 0.5) * 0.1, bend, bowl, own);
    }
  });
  for (let i = 0; i < 54; i++) all.push((i / 54) * TURN + n() * 0.1, 0.24 + 0.08 * n(), 0.011, 9, 0.5 + 0.5 * n(), -0.35, 0.2, n());
  all.push(0, 0.035, 0.115, 10, 0, 0, 0, 0.5);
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

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scaled = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const sum = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Makes the place on the canvas, or gives null where the device cannot draw it. `room` is where on the page the flower stands. */
export async function makeWorld(canvas: HTMLCanvasElement, room: HTMLElement, less: () => boolean): Promise<World | null> {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  const petal = program(gl, PETAL_VERTEX, PETAL_FRAGMENT);
  const sky = program(gl, PLACE_VERTEX, PLACE_FRAGMENT);
  const mote = program(gl, MOTE_VERTEX, MOTE_FRAGMENT);
  // The phone's graphics chip prepares them beside the page. Asking too early would hold the page up.
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  for (let i = 0; beside && i < 200 && ![petal, sky, mote].every((p) => gl.getProgramParameter(p.made, beside.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 16));
  if (![petal, sky, mote].every((p) => p.works())) return null;

  /* What there is to draw */
  const small = Math.min(innerWidth, innerHeight) < 600;
  const [across, along] = small ? [8, 16] : [12, 22];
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
  const lights = small ? 130 : 230;
  const n = numbers(3);
  const fill = (kind: number, data: Float32Array | Uint16Array) => {
    gl.bindBuffer(kind, gl.createBuffer());
    gl.bufferData(kind, data, gl.STATIC_DRAW);
  };
  const flower = gl.createVertexArray();
  gl.bindVertexArray(flower);
  fill(gl.ARRAY_BUFFER, new Float32Array(grid));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  fill(gl.ARRAY_BUFFER, petals);
  for (const part of [1, 2]) {
    gl.enableVertexAttribArray(part);
    gl.vertexAttribPointer(part, 4, gl.FLOAT, false, 32, (part - 1) * 16);
    gl.vertexAttribDivisor(part, 1);
  }
  fill(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces));
  const whole = gl.createVertexArray();
  gl.bindVertexArray(whole);
  fill(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const air = gl.createVertexArray();
  gl.bindVertexArray(air);
  fill(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: lights * 4 }, n)));
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  /* Where everything is now, and where it is going */
  let pose: Pose | null = null;
  let here: Record<Eased, number> | null = null;
  let there: Record<Eased, number> | null = null;
  let ready = 0;
  let paused = false;
  let clock = 12;
  let quiet = 0;
  let sharp = 0;
  let frame = 0;
  let last = 0;
  let tooSlow = false;
  const lately: number[] = [];
  const touch = [0, 0, -100, 0];
  let view = { eye: [0, 1, 5] as V3, front: [0, 0, -1] as V3, right: [1, 0, 0] as V3, up: [0, 1, 0] as V3 };

  /** The room the page gives the flower may change with the screen, the words and the text size. */
  function aim(): void {
    if (!pose) return;
    const p = POSES[pose];
    const box = room.getBoundingClientRect();
    const [w, h] = [Math.max(innerWidth, 1), Math.max(innerHeight, 1)];
    // The room starts at the top of the page. The name and Help stand over its first lines.
    const mast = Math.min(56, box.height * 0.2);
    there = {
      wide: p.fit[0], tall: p.fit[1], pitch: p.pitch, yaw: p.yaw, high: p.high, gather: p.gather, dim: p.dim,
      open: p.open * ready, drawn: ready,
      x: (box.left + box.width / 2) / w, y: (mast + box.height) / 2 / h, w: box.width / w, h: (box.height - mast) / h,
      day: document.documentElement.dataset.theme === "light" ? 1 : 0,
      leanX: there?.leanX ?? 0, leanY: there?.leanY ?? 0,
    };
    here ??= { ...there, open: 0, drawn: 0 };
  }

  function size(): void {
    const [w, h] = [innerWidth, innerHeight];
    const k = Math.min(devicePixelRatio || 1, SHARPNESS[sharp]!, Math.sqrt(MOST_PIXELS / (w * h)));
    const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
  }

  function draw(): void {
    if (!here || !gl) return;
    size();
    const e = here;
    const [w, h] = [canvas.width, canvas.height];
    const unit = Math.min((e.w * w) / e.wide, (e.h * h) / e.tall);
    const far = h / 2 / HALF_VIEW / unit;
    const yaw = ((e.yaw + e.leanX * 16) * Math.PI) / 180;
    const pitch = (Math.max(3, e.pitch + e.leanY * 7) * Math.PI) / 180;
    const back: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    // The halo hangs behind the flower wherever the camera goes, so the camera turns the flower and not the halo.
    const eye = sum([0, e.high, 0], scaled([0, back[1], Math.cos(pitch)], far));
    const front = scaled([0, back[1], Math.cos(pitch)], -1);
    const side: V3 = [1, 0, 0];
    const up = cross(side, front);
    const wide = w / h;
    const [sx, sy] = [e.x * 2 - 1, 1 - e.y * 2];
    const right = scaled(side, HALF_VIEW * wide);
    const above = scaled(up, HALF_VIEW);
    const ahead = sum(front, sum(scaled(right, -sx), scaled(above, -sy)));
    view = { eye, front: ahead, right, up: above };

    const f = 1 / HALF_VIEW;
    const [near, end] = [0.1, 40];
    const [mx, my, mz] = [-dot(side, eye), -dot(up, eye), dot(front, eye)];
    // Projection times camera, by columns. The third row of the projection also moves the flower to its room on the page.
    const row = (k: number): number[] => {
      const s = k < 3 ? side[k]! : mx;
      const u = k < 3 ? up[k]! : my;
      const z = k < 3 ? -front[k]! : mz;
      const one = k < 3 ? 0 : 1;
      return [(f / wide) * s - sx * z, f * u - sy * z, ((end + near) / (near - end)) * z + ((2 * end * near) / (near - end)) * one, -z];
    };
    const see = [0, 1, 2, 3].flatMap(row);

    gl.viewport(0, 0, w, h);
    const use = (p: ReturnType<typeof program>) => {
      gl.useProgram(p.made);
      const one: Record<string, number> = { uDay: e.day, uTime: clock, uDim: e.dim + (1 - e.dim) * e.day, uHalo: 1, uOpen: e.open, uGather: e.gather, uDrawn: e.drawn, uYaw: yaw, uTall: h / HALF_VIEW };
      for (const [name, value] of Object.entries(one)) gl.uniform1f(p.at(name), value);
      gl.uniform3f(p.at("uEye"), ...eye);
      gl.uniform4f(p.at("uTouch"), touch[0]!, touch[1]!, touch[2]!, touch[3]!);
    };
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    use(sky);
    gl.uniform3f(sky.at("uFront"), ...ahead);
    gl.uniform3f(sky.at("uRight"), ...right);
    gl.uniform3f(sky.at("uUp"), ...above);
    gl.bindVertexArray(whole);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    use(petal);
    gl.uniformMatrix4fv(petal.at("uSee"), false, see);
    gl.bindVertexArray(flower);
    for (const flip of [1, 0]) {
      gl.uniform1f(petal.at("uFlip"), flip);
      gl.drawElementsInstanced(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0, petals.length / 8);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    use(mote);
    gl.uniformMatrix4fv(mote.at("uSee"), false, see);
    gl.bindVertexArray(air);
    gl.drawArrays(gl.POINTS, 0, lights);
    canvas.dataset.drawn = "yes";
  }

  /** On a phone the words slide over the place. What nobody can see is not drawn. */
  const covered = () => (window.scrollY ?? 0) > room.offsetTop + room.offsetHeight + 40 && canvas.dataset.under === "yes";
  const held = () => paused || tooSlow || less();

  function follow(dt: number): number {
    let left = 0;
    if (!here || !there) return left;
    for (const key of Object.keys(PACE) as Eased[]) {
      const gap = there[key] - here[key];
      here[key] += gap * (1 - Math.exp(-PACE[key] * dt));
      left = Math.max(left, Math.abs(gap) / (key === "pitch" || key === "yaw" ? 40 : 1));
    }
    return left;
  }

  function tick(now: number): void {
    frame = 0;
    if (!pose || document.hidden || covered()) return void (last = 0);
    const gap = last ? now - last : 16;
    last = now;
    const dt = Math.min(gap, 50) / 1000;
    quiet += dt;
    // It does not stop dead. The water and the lights slow down over the last seconds.
    const awake = held() ? 0 : Math.min(1, Math.max(0, (REST_AFTER_S + 5 - quiet) / 5));
    clock += dt * awake;
    const left = follow(dt);
    draw();
    keepUp(gap);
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
      here = { ...there, leanX: 0, leanY: 0 };
      return draw();
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }

  /** Where a finger or a mouse meets the water */
  function ripple(px: number, py: number, force: number): void {
    if (held() || !pose || clock - touch[2]! < 0.45) return;
    const [x, y] = [(px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2];
    const to = sum(view.front, sum(scaled(view.right, x), scaled(view.up, y)));
    const t = -view.eye[1] / to[1];
    if (to[1] >= 0 || t > 14) return;
    touch.splice(0, 4, view.eye[0] + to[0] * t, view.eye[2] + to[2] * t, clock, force);
  }

  let from: { x: number; y: number } | null = null;
  const lean = (x: number, y: number) => {
    if (!there || held()) return;
    there.leanX = Math.max(-1, Math.min(1, x));
    there.leanY = Math.max(-1, Math.min(1, y));
  };
  // Only listened to, never held back: a finger that scrolls keeps scrolling.
  addEventListener("pointerdown", (e) => {
    if (!pose) return;
    from = { x: e.clientX, y: e.clientY };
    ripple(e.clientX, e.clientY, 1);
    wake();
  }, { passive: true });
  addEventListener("pointermove", (e) => {
    if (!pose) return;
    if (e.pointerType === "mouse") {
      lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      ripple(e.clientX, e.clientY, 0.4);
    } else if (from) {
      lean(((from.x - e.clientX) / innerWidth) * 2.4, ((e.clientY - from.y) / innerHeight) * 2);
      ripple(e.clientX, e.clientY, 0.8);
    }
    wake();
  }, { passive: true });
  const lift = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    from = null;
    lean(0, 0);
  };
  addEventListener("pointerup", lift, { passive: true });
  addEventListener("pointercancel", lift, { passive: true });
  addEventListener("scroll", () => pose && !frame && !covered() && wake(), { passive: true });
  addEventListener("resize", () => {
    aim();
    wake();
  });
  document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    pose = null;
    canvas.dispatchEvent(new Event("gone"));
  });

  return {
    go(next) {
      pose = next;
      cancelAnimationFrame(frame);
      frame = last = 0;
      lately.length = 0;
      if (!next) return;
      aim();
      wake();
    },
    grown(share) {
      ready = Math.max(ready, share);
      aim();
      wake();
    },
    pause(on) {
      paused = on;
      wake();
    },
    again() {
      aim();
      wake();
    },
  };
}

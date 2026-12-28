import * as THREE from "three";
import { NECK, SCREEN, developer, type Tint } from "./figure";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// One set of blocks, many shapes. Each shape is a target position per block;
// `stage` slides between neighbouring shapes (2.4 = 40% of the way from 2 to 3).
type Shape = {
  at: Float32Array; // x, y, z per block, around the shape's own centre
  size: Float32Array;
  centre: [number, number];
  turn: [number, number];
  spin?: number; // slow rotation while on screen
  wave?: boolean;
  tint?: (Tint | null)[]; // own colour per block, otherwise the scattered main/accent mix
  part?: Uint8Array; // which blocks belong to the head and hands
  unit?: number; // size of one block of the figure
  follow?: boolean; // stays around the photo while the page scrolls
  tone?: string; // which of the page's colours it is built in
};
type Point = [x: number, y: number, z: number, size: number, model?: number];
type Box = { cx: number; cy: number; w: number; h: number };

const FOV = 32, DIST = 34;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** Fine moulded grain for the block surfaces. */
function speckle() {
  const n = 128, c = Object.assign(document.createElement("canvas"), { width: n, height: n }), g = c.getContext("2d")!, img = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 165 + Math.random() * 90; img.data.set([v, v, v, 255], i * 4); }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createScene(canvas: HTMLCanvasElement, keys: string[], tones: string[], fontFamily: string, anchor?: HTMLElement | null) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  // No graphics card (3D drawn by the processor): fewer blocks, no shadows, fewer frames.
  const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  const model = developer();
  const N = model.length;
  renderer.setPixelRatio(soft ? 0.65 : Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = !soft;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 100);
  camera.position.z = DIST;
  const sky = new THREE.HemisphereLight("#ffffff", "#8fa39b", 1.7);
  const sun = new THREE.DirectionalLight("#fff4e6", 2.6);
  sun.position.set(-5, 9, 22);
  sun.castShadow = !soft;
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sky, sun, sun.target);
  // Coloured light from both sides, so faces turn from one hue to another.
  const left = new THREE.DirectionalLight(), right = new THREE.DirectionalLight();
  left.position.set(-16, 2, 3); right.position.set(16, -6, 5);
  scene.add(left, right);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.ShadowMaterial({ opacity: 0.16 }));
  wall.position.z = -5;
  wall.receiveShadow = true;
  wall.visible = !soft;
  scene.add(wall);

  const geo = soft ? new THREE.BoxGeometry(1, 1, 1) : new RoundedBoxGeometry(1, 1, 1, small ? 1 : 2, 0.08);
  const mat = soft ? new THREE.MeshLambertMaterial() : new THREE.MeshPhysicalMaterial({ roughness: 0.62, metalness: 0, clearcoat: small ? 0 : 0.3, clearcoatRoughness: 0.3 });
  const skin = soft ? null : speckle();
  if (skin && mat instanceof THREE.MeshPhysicalMaterial) {
    mat.bumpMap = mat.roughnessMap = skin; mat.bumpScale = 1.4;
    const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
    scene.environment = pm.fromScene(room, 0.04).texture; scene.environmentIntensity = 0.22; room.dispose(); pm.dispose();
  }
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const delay = Float32Array.from({ length: N }, rnd);
  const arc = Float32Array.from({ length: N }, () => rnd() * 2 - 1);
  const spark = Array.from({ length: N }, () => rnd() > 0.925);
  const push = new Float32Array(N);

  let vw = 1, vh = 1, shapes: Shape[] = [];

  /** Shapes are sorted left to right so blocks travel in streams, not a tangle. */
  function finish(points: Point[], centre: [number, number], turn: [number, number], extra: Partial<Shape> = {}): Shape {
    points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const at = new Float32Array(N * 3), size = new Float32Array(N);
    const own = points[0].length > 4, tint: (Tint | null)[] = [], part = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const p = points[Math.floor((i * points.length) / N)];
      const reuse = i > 0 && Math.floor(((i - 1) * points.length) / N) === Math.floor((i * points.length) / N);
      at.set([p[0], p[1], p[2]], i * 3);
      if (own) { tint.push(model[p[4]!].tint); part[i] = model[p[4]!].part; }
      size[i] = reuse ? 0 : p[3]; // more blocks than places: the spare one hides
    }
    return { at, size, centre, turn, ...(own ? { tint, part } : {}), ...extra };
  }

  function letters(text: string, box: Box): Shape {
    const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true })!;
    let best: [number, number][] = [], cols = 1, rows = 1;
    for (let h = 40; h >= 7; h--) {
      const font = `400 ${h / 0.73}px ${fontFamily}`;
      g.font = font;
      const w = Math.ceil(g.measureText(text).width) + 2;
      c.width = w; c.height = h + 4;
      g.font = font; g.textBaseline = "alphabetic"; g.fillStyle = "#000";
      g.fillText(text, 1, h + 1);
      const px = g.getImageData(0, 0, w, h + 4).data;
      const cells: [number, number][] = [];
      for (let y = 0; y < h + 4; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 120) cells.push([x, y]);
      best = cells; cols = w; rows = h + 4;
      if (cells.length * 2 <= N) break; // two layers deep
    }
    const s = Math.min((vw * box.w) / cols, (vh * box.h) / rows);
    const pts: Point[] = [];
    for (const [x, y] of best) for (const z of [0, -1]) pts.push([(x - cols / 2 + 0.5) * s, (rows / 2 - y - 0.5) * s, z * s, s * 0.93]);
    return finish(pts.slice(0, N), [vw * box.cx, vh * box.cy], [-0.42, 0.1]);
  }

  function figure(box: Box): Shape {
    const s = Math.min((vw * box.w) / 27, (vh * box.h) / 29);
    return finish(model.map((v, i) => [(v.x - 7) * s, (v.y - 8.5) * s, v.z * s, s * 0.95, i] as Point), [vw * box.cx, vh * box.cy], [-0.62, 0.2], { unit: s });
  }

  /** Where the photo is, in scene units. */
  function photo() {
    const r = anchor!.getBoundingClientRect(), h = canvas.clientHeight || innerHeight;
    return { x: ((r.left + r.width / 2) / innerWidth - 0.5) * vw, y: (0.5 - (r.top + r.height / 2) / h) * vh, w: (r.width / innerWidth) * vw, h: (r.height / h) * vh };
  }

  /** A thick, rough-edged picture frame. */
  function frame(): Shape {
    const { w, h } = photo(), gap = w * 0.035, band = w * (innerWidth >= 900 ? 0.17 : 0.13);
    let best: Point[] = [];
    for (let s = band / 2; s > band / 9; s *= 0.96) {
      const pts: Point[] = [], nx = Math.ceil((w / 2 + gap + band) / s), ny = Math.ceil((h / 2 + gap + band) / s);
      seed = 41;
      for (let x = -nx; x <= nx; x++) for (let y = -ny; y <= ny; y++) {
        const px = x * s, py = y * s, out = Math.max(Math.abs(px) - w / 2 - gap, Math.abs(py) - h / 2 - gap); // distance outside the opening
        if (out < s * 0.5) continue;
        const depth = out > band * 0.72 ? (rnd() > 0.45 ? 1 : 0) : out > band * 0.4 ? 2 : 3; // steps down and crumbles outward
        for (let z = 0; z < depth; z++) pts.push([px, py, (z - 1) * s, s * 0.95]);
      }
      if (pts.length > N) break;
      best = pts;
    }
    return finish(best, [0, 0], [-0.16, 0.05], { follow: true });
  }

  function globe(box: Box): Shape {
    const r = Math.min(vw * box.w, vh * box.h) / 2;
    const s = r * (small ? 0.105 : 0.082);
    return finish(Array.from({ length: N }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / N, a = i * 2.399963, q = Math.sqrt(1 - y * y), rr = r * (i % 9 === 0 ? 1.13 : 1);
      return [Math.cos(a) * q * rr, y * rr, Math.sin(a) * q * rr, s] as Point;
    }), [vw * box.cx, vh * box.cy], [0, 0.3], { spin: 0.12 });
  }

  function helix(box: Box): Shape {
    const per = 14, steps = Math.floor(N / per), H = vh * box.h, r = Math.min(vw * box.w * 0.5, H * 0.42);
    const pts: Point[] = [];
    for (let i = 0; i < steps; i++) for (let j = 0; j < per; j++) {
      const a = i * 0.2, q = r * (0.22 + 0.78 * ((j % 7) / 6)), s = r * 0.115;
      const b = a + (j < 7 ? 0 : (s * 1.05) / Math.max(q, r * 0.3));
      pts.push([Math.cos(b) * q, (i / steps - 0.5) * H, Math.sin(b) * q, s]);
    }
    return finish(pts, [vw * box.cx, vh * box.cy], [0, 0.22], { spin: 0.18 });
  }

  function cube(box: Box): Shape {
    const n = Math.floor(Math.cbrt(N)), s = (Math.min(vw * box.w, vh * box.h) * 0.62) / n;
    const pts: Point[] = [];
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
      const f = (k: number) => (k - (n - 1) / 2 + (k >= n / 2 ? 0.55 : -0.55)) * s; // split into eight, like a puzzle
      pts.push([f(x), f(y), f(z), s * 0.92]);
    }
    return finish(pts, [vw * box.cx, vh * box.cy], [0.7, 0.5], { spin: 0.14 });
  }

  function pyramid(box: Box): Shape {
    const pts: Point[] = [];
    let base = 1;
    const count = (n: number) => { let c = 0; for (let k = n; k > 0; k -= 2) c += k * k - (k > 2 ? (k - 2) ** 2 : 0); return c; };
    const levels = (n: number) => Math.ceil(n / 2);
    while (count(base + 2) * 2 <= N) base += 2; // hollow, each level two blocks tall
    const s = Math.min((vw * box.w) / base / 1.35, (vh * box.h) / (levels(base) * 2));
    for (let l = 0; l < levels(base); l++) {
      const n = base - l * 2, half = (n - 1) / 2;
      for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) if (x === 0 || z === 0 || x === n - 1 || z === n - 1)
        for (let y = 0; y < 2; y++) pts.push([(x - half) * s, (l * 2 + y - levels(base) + 0.5) * s, (z - half) * s, s * 0.93]);
    }
    return finish(pts, [vw * box.cx, vh * box.cy], [0.6, 0.42], { spin: 0.14 });
  }

  function floor(cy = -0.52): Shape {
    const cols = Math.round(Math.sqrt(N * 2.6)), rows = Math.floor(N / cols), s = (vw * 1.25) / cols;
    const pts: Point[] = [];
    for (let x = 0; x < cols; x++) for (let z = 0; z < rows; z++) pts.push([(x - cols / 2) * s, 0, (z - rows / 2) * s, s * 0.8]);
    return finish(pts, [0, vh * cy], [0, 0.42], { wave: true });
  }

  function scatter(): Shape {
    return finish(Array.from({ length: N }, () => {
      const a = rnd() * 6.283, d = Math.hypot(vw, vh) * (0.6 + rnd() * 0.5);
      return [Math.cos(a) * d, Math.sin(a) * d, rnd() * 16 - 4, 0.1 + rnd() * 0.5] as Point;
    }), [0, 0], [0.5, 0]);
  }

  function build() {
    seed = 99;
    const wide = innerWidth >= 900;
    const side: Box = { cx: 0.27, cy: 0, w: 0.38, h: 0.74 };
    shapes = [scatter(), ...keys.map((key) => {
      const [kind, ...rest] = key.split(":"), text = rest.join(":");
      if (kind === "hero" && !text) return figure(wide ? { cx: 0.23, cy: 0.02, w: 0.46, h: 0.7 } : innerHeight < 720 ? { cx: 0.1, cy: 0.315, w: 0.5, h: 0.17 } : { cx: 0, cy: 0.245, w: 0.74, h: 0.3 });
      if (kind === "hero") return letters(text, wide ? { cx: 0.25, cy: 0.02, w: 0.42, h: 0.6 } : { cx: 0, cy: 0.2, w: 0.78, h: 0.3 });
      if (kind === "number") return letters(text, wide ? { cx: 0.16, cy: 0.02, w: 0.6, h: 0.46 } : { cx: 0, cy: 0.12, w: 0.84, h: 0.3 });
      if (kind === "frame" && anchor) return frame();
      if (!wide || kind === "rest") return floor(-1.1); // phones: keep the blocks clear of the text
      if (kind === "word") return letters(text, { cx: -0.24, cy: -0.27, w: 0.38, h: 0.2 });
      if (kind === "helix") return helix({ ...side, h: 0.95 });
      if (kind === "cube") return cube(side);
      if (kind === "pyramid") return pyramid(side);
      return globe(side);
    })];
    shapes.forEach((s, i) => { s.tone = tones[Math.max(0, i - 1)]; });
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), plane = new THREE.Plane(), hit = new THREE.Vector3(), normal = new THREE.Vector3();
  const pointer = new THREE.Vector2(9, 9), look = new THREE.Vector2();
  // Light thrown by his screen.
  const glow = new THREE.PointLight("#ffffff", 0, 0, 1.6);
  group.add(glow);
  const tints = {} as Record<Tint, THREE.Color>;
  const cA = new THREE.Color();
  const mixes: Record<string, THREE.Color[]> = {};
  let night = false, painted = "", posed = "", pushing = false;

  let last = "", still = 0, drawn = 0, tier = soft ? 2 : 0, frames = 0, spent = 0, before = 0;

  /** Slow machine? Drop shadows first, then resolution, so motion stays smooth. */
  function pace() {
    const now = performance.now(), dt = now - before;
    before = now;
    if (tier > 1 || !(dt > 0 && dt < 1000)) return;
    spent += dt;
    if (++frames < 24) return;
    if (spent / frames > 23) {
      tier++;
      if (tier === 1) { renderer.shadowMap.enabled = false; sun.castShadow = false; wall.visible = false; mat.needsUpdate = true; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); }
      else renderer.setPixelRatio(1);
      renderer.setSize(innerWidth, canvas.clientHeight || innerHeight, false);
    }
    frames = spent = 0;
  }

  return {
    pointer,
    resize() {
      const w = innerWidth, h = canvas.clientHeight || innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      vh = 2 * DIST * Math.tan((FOV * Math.PI) / 360);
      vw = vh * camera.aspect;
      const c = sun.shadow.camera;
      c.left = -vw * 0.65; c.right = vw * 0.65; c.top = vh * 0.8; c.bottom = -vh * 0.8; c.near = 1; c.far = 60;
      c.updateProjectionMatrix();
      build();
      last = posed = "";
    },
    colours(list: Record<string, string>, accent: THREE.ColorRepresentation, dark: boolean) {
      const a = new THREE.Color(list.main), b = new THREE.Color(accent), hsl = { h: 0, s: 0, l: 0 };
      for (const tone in list) {
        const base = new THREE.Color(list[tone]), other = tone === "spark" ? a : b;
        mixes[tone] = spark.map((odd, i) => {
          const c = (odd ? other : base).clone();
          c.getHSL(hsl);
          return c.setHSL((hsl.h + (arc[i] * 0.022) + 1) % 1, hsl.s, clamp(hsl.l + (delay[i] - 0.5) * 0.13)); // no two blocks quite the same
        });
      }
      for (let i = 0; i < N; i++) mesh.setColorAt(i, mixes.main[i]);
      mesh.instanceColor!.needsUpdate = true;
      left.color.set(list.rose); right.color.set(list.blue);
      left.intensity = dark ? 2 : 0.9; right.intensity = dark ? 1.8 : 0.8;
      sun.intensity = (dark ? 1.9 : 2.3) * (soft ? 1 : 0.9);
      const blend = (x: THREE.Color, y: string, t: number) => x.clone().lerp(new THREE.Color(y), t);
      Object.assign(tints, {
        main: a.clone(), spark: b.clone(), deep: blend(a, dark ? "#0d0b14" : "#17131f", dark ? 0.72 : 0.8), pale: blend(a, dark ? "#6d6880" : "#ffffff", dark ? 0.6 : 0.78),
        skin: new THREE.Color("#c98a62"), lip: new THREE.Color("#8f553c"), hair: new THREE.Color(dark ? "#4a3a5e" : "#1f1826"), screen: blend(a, "#ffffff", 0.62),
      });
      glow.color.copy(blend(a, "#ffffff", 0.35));
      night = dark; painted = posed = "";
      (wall.material as THREE.ShadowMaterial).opacity = dark ? 0.45 : 0.11;
      sky.intensity = dark ? 0.75 : 1.35;
      last = "";
    },
    render(stage: number, time: number) {
      if (soft) { const now = performance.now(); if (now - drawn < 90) return; drawn = now; }
      const s = Math.min(Math.max(stage, 0), shapes.length - 1), i0 = Math.min(Math.floor(s), shapes.length - 2), t = s - i0;
      const A = shapes[i0], B = shapes[i0 + 1];
      look.x += ((Math.abs(pointer.x) > 1 ? 0 : pointer.x) - look.x) * 0.06;
      look.y += ((Math.abs(pointer.y) > 1 ? 0 : pointer.y) - look.y) * 0.06;
      const at = A.follow || B.follow ? photo() : null;
      if (at) for (const x of [A, B]) if (x.follow) x.centre = [at.x, at.y];
      const now = t < 0.5 ? A : B, moving = !soft && Boolean(now.wave || now.spin || now.unit);
      const sig = `${s.toFixed(4)}|${look.x.toFixed(3)}|${look.y.toFixed(3)}|${at ? at.y.toFixed(3) : ""}|${pointer.x}|${pointer.y}`;
      still = sig === last ? still + 1 : 0;
      last = sig;
      if (still > (soft ? 2 : 40) && !moving) { before = Infinity; return; } // nothing changes: let the GPU rest

      pace();
      const g = smooth(t), mix = (a: number, b: number) => a + (b - a) * g;
      group.position.set(mix(A.centre[0], B.centre[0]), mix(A.centre[1], B.centre[1]), 0);
      group.rotation.set(
        mix(A.turn[1], B.turn[1]) - look.y * 0.12,
        mix(A.turn[0] + (A.spin ?? 0) * time, B.turn[0] + (B.spin ?? 0) * time) + look.x * 0.22, 0);
      group.updateMatrixWorld();

      // Pointer in the group's own space, for pushing blocks away.
      let touch = false;
      if (Math.abs(pointer.x) <= 1) {
        ray.setFromCamera(pointer, camera);
        normal.set(0, 0, 1);
        plane.setFromNormalAndCoplanarPoint(normal, group.position);
        if (ray.ray.intersectPlane(plane, hit)) { hit.applyMatrix4(inv.copy(group.matrixWorld).invert()); touch = true; }
      }

      const lit = (A.unit ? 1 - g : 0) + (B.unit ? g : 0), u = A.unit ?? B.unit ?? 1;
      glow.position.set((SCREEN.x - 7 - 1.5) * u, (SCREEN.y - 8.5) * u, 0);
      glow.intensity = lit * (night ? 26 : 7);
      const mA = mixes[A.tone!] ?? mixes.main, mB = mixes[B.tone!] ?? mixes.main;
      const hue = A.tint || B.tint || mA !== mB ? `${i0}|${t.toFixed(3)}` : A.tone!, recolour = hue !== painted;
      painted = hue;
      const yaw = look.x * 0.55 - 0.1, pitch = -look.y * 0.3, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

      // A finished shape with no pointer near it only turns as a whole: its blocks can stay as they are.
      const pose = (t === 0 || t === 1) && !now.wave && !now.unit && !touch && !pushing && !recolour ? `${i0 + t}` : "";
      const settled = pose !== "" && pose === posed;
      posed = pose; pushing = false;

      const reach = 2.3;
      if (!settled) for (let i = 0; i < N; i++) {
        const k = smooth(clamp(t * 1.6 - delay[i] * 0.6)), j = i * 3, bump = Math.sin(k * Math.PI);
        p.set(A.at[j] + (B.at[j] - A.at[j]) * k, A.at[j + 1] + (B.at[j + 1] - A.at[j + 1]) * k, A.at[j + 2] + (B.at[j + 2] - A.at[j + 2]) * k);
        p.z += bump * (3 + arc[i] * 3); p.y += bump * arc[i] * 2.2;
        const wA = A.wave ? 1 - k : 0, wB = B.wave ? k : 0;
        if (wA + wB > 0) p.y += (wA + wB) * (Math.sin(p.x * 0.42 + time * 0.9) + Math.cos(p.z * 0.6 + time * 0.7)) * 0.62;
        if (recolour) {
          const from = A.tint?.[i] ? tints[A.tint[i]!] : mA[i], to = B.tint?.[i] ? tints[B.tint[i]!] : mB[i];
          mesh.setColorAt(i, cA.copy(from).lerp(to, k));
        }
        for (const [shape, weight] of [[A, 1 - k], [B, k]] as const) {
          const part = shape.part?.[i];
          if (!part || weight < 0.02) continue;
          const f = shape.unit!;
          if (part === 1) { // the head turns to follow the pointer
            const hx = p.x - (NECK.x - 7) * f, hy = p.y - (NECK.y - 8.5) * f, hz = p.z;
            const x1 = hx * cp - hy * sp, y1 = hx * sp + hy * cp;
            p.x += (x1 * cy + hz * sy - hx) * weight; p.y += (y1 - hy) * weight; p.z += (-x1 * sy + hz * cy - hz) * weight;
          } else if (!soft) p.y += Math.max(0, Math.sin(time * 11 + (part === 2 ? 0 : 2.4) + Math.sin(time * 1.7) * 2)) * 0.45 * f * weight; // typing
        }
        if (touch) {
          const dx = p.x - hit.x, dy = p.y - hit.y, d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / reach);
          push[i] += (f * f - push[i]) * 0.14;
          if (push[i] > 0.002) { p.x += (dx / (d + 0.3)) * push[i] * 1.1; p.y += (dy / (d + 0.3)) * push[i] * 1.1; p.z += push[i] * (2.4 + arc[i]); }
        } else push[i] *= 0.92;
        if (push[i] > 0.001) pushing = true;
        const r = k * Math.PI * (arc[i] > 0 ? 1 : -1) + push[i] * arc[i] * 1.6; // half turns land square
        e.set(r, bump * arc[i] * 1.2 + push[i] * arc[i], 0);
        sc.setScalar(Math.max(0.0001, A.size[i] + (B.size[i] - A.size[i]) * k));
        mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), sc));
      }
      if (!settled) mesh.instanceMatrix.needsUpdate = true;
      if (recolour) mesh.instanceColor!.needsUpdate = true;
      renderer.render(scene, camera);
    },
    dispose() { skin?.dispose(); scene.environment?.dispose(); geo.dispose(); mat.dispose(); wall.geometry.dispose(); mesh.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); },
  };
}

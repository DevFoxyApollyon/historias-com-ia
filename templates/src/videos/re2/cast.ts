// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, KID, fxNote, fxBurst, fxSplash, fxStars, fxCreak, fxRing, fxBlob, fxShadow, fxContact, fxPlank, fxDrum, fxPuff,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, glide, HX, CX, LX, RX, KX, OX, TX } from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; sx?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = { 2: [T_SINK] };
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- crowd by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };


// ---------------- Resident Evil 2 cast (original designs: no game likeness) ----------------
const BOOT = "#2a2220";
const LEON: Outfit = { jacket: "#2c3e66", pants: "#24304e", boots: BOOT, hat: "hair", hair: "#7a5232", skin: "#f2c9a4" };
const CLAIRE: Outfit = { jacket: "#8a4a2a", pants: "#3a3f4a", boots: BOOT, hat: "bob", hair: "#8a3a22", skin: "#f6d3b0" };
const ADA: Outfit = { jacket: "#1e1e26", pants: "#1e1e26", boots: "#101014", hat: "bob", hair: "#141016", skin: "#f0d0b4" };
const SHERRY: Outfit = { jacket: "#3f6aa0", pants: "#e8e2d4", boots: "#6a3a2a", hat: "bob", hair: "#e6cf86", skin: "#f8dcc0", build: "kid" };
const BIRKIN: Outfit = { jacket: "#ecebe6", pants: "#4a4a55", boots: "#3a3030", hat: "hair", hair: "#c9b07a", skin: "#efd2b8", glasses: "#2a2a2a" };
const SOLDIER: Outfit = { jacket: "#16181e", pants: "#16181e", boots: "#0c0c10", hat: "beanie", cap: "#1c1e24", skin: "#d8b89a" };
const GIANT: Outfit = { jacket: "#2a2d30", pants: "#22252a", boots: "#121214", hat: null, skin: "#9a9a9e", build: "stout" };
const GMON: Outfit = { jacket: "#5a2a30", pants: "#3a1a20", boots: "#1a0a10", hat: null, skin: "#8a5a5e", build: "stout" };
const ZOMB: Outfit = { jacket: "#5e5a4c", pants: "#3e3a34", boots: "#2a2420", hat: "hair", hair: "#2e2a24", skin: "#a7b394" };
const ZOMB2: Outfit = { jacket: "#6a4a44", pants: "#34383e", boots: "#2a2420", hat: "bob", hair: "#4a3a2a", skin: "#9fae95" };
const ZOMB3: Outfit = { jacket: "#2c3e66", pants: "#24304e", boots: BOOT, hat: "cap", cap: "#24304e", skin: "#a3b090" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const leon = W(1, LEON, "leon"), claire = W(2, CLAIRE, "claire"), ada = W(3, ADA, "ada"), sherry = W(4, SHERRY, "sherry");
const birkin = W(5, BIRKIN, "birkin"), giant = W(6, GIANT, "giant"), gmon = W(7, GMON, "gmon");
const sold = [W(8, SOLDIER, "s1"), W(9, SOLDIER, "s2"), W(10, SOLDIER, "s3")];
const zs = [W(11, ZOMB, "z1"), W(12, ZOMB2, "z2"), W(13, ZOMB3, "z3"), W(14, ZOMB, "z4"), W(15, ZOMB2, "z5"), W(16, ZOMB3, "z6")];

const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, extra: Partial<Place> = {}) => {
  const blinkable = fo.expr !== "zombie";
  const pl = person(cam, who, x, y, z, { side: false, mirror: false }, { blink: blinkable ? lidAt(t, who.i) : 0, ...fo }, {}, sc);
  Object.assign(pl, extra);
  out.places.push(pl);
  if (fo.mode !== "sit" && fo.mode !== "fall" && !extra.roll) blob(out, x, y, z, sc, 0.8);
};
const burst = (out: Stage, key: string, t: number, x: number, y: number, z: number, size: number, col: string, dur = 0.5) => {
  if (t < 0 || t > dur) return;
  const k = Math.round((t / dur) * 10) / 10;
  out.fx.push({ key: `burst|${col}|${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, col, 12, 50, 240), x, y, z, w: size, h: size });
};
/** grey smoke puffs rising from a point */
const smoke = (out: Stage, t: number, x: number, y: number, z: number, n = 5, size = 2.2) => {
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.35 + i / n) % 1 + 1) % 1, k = Math.round(u * 8) / 8;
    out.fx.push({ key: `puff|${k}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, 0.3 + 0.6 * k), x: x + Math.sin(i * 2.1) * 0.2 * size * u, y: y + u * 2 * size, z: z + 0.3 * u,
      w: size * (0.6 + u), h: size * (0.6 + u), soft: true, op: 0.6 * (1 - u) } as FxPlace);
  }
};
const glow = (out: Stage, col: string, x: number, y: number, z: number, s: number, op = 1) => out.fx.push({ key: `glow|${col}`, cw: 256, ch: 256, draw: (p) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}, x, y, z, w: s, h: s, soft: true, op } as FxPlace);
const INK = "#241726";
/** a rat running to the right on a 256 x 128 canvas (k = leg frame) */
const ratDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = INK; g.lineWidth = 7;
  g.beginPath(); g.moveTo(70, 76); g.bezierCurveTo(40, 70, 30, 100, 6, 92); g.stroke();
  g.strokeStyle = "#9a7a74"; g.lineWidth = 3; g.stroke();
  for (const [x, d] of [[90, k ? 8 : -8], [160, k ? -8 : 8]]) { g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(x, 84); g.lineTo(x + d, 112); g.stroke(); }
  g.fillStyle = "#5a4a44"; g.beginPath(); g.ellipse(125, 74, 58, 30, -0.05, 0, 7); g.fill(); g.lineWidth = 7; g.stroke();
  g.beginPath(); g.moveTo(170, 56); g.quadraticCurveTo(232, 66, 244, 82); g.quadraticCurveTo(210, 96, 172, 92); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#c48a8a"; g.beginPath(); g.ellipse(176, 50, 14, 16, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#ff3a2a"; g.beginPath(); g.arc(206, 70, 6, 0, 7); g.fill();
};
const rat = (out: Stage, t: number, i: number, x: number, y: number, z: number, s = 0.55, dir = 1) => {
  const k = Math.floor(t * 12 + i) % 2;
  out.fx.push({ key: `rat|${k}`, cw: 256, ch: 128, draw: ratDraw(k), x, y: y + s * 0.25, z, w: s * dir, h: s / 2 });
};
/** the metal case */
const caseDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = "#b8bcc4";
  g.beginPath(); g.roundRect(14, 50, 232, 140, 14); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(96, 50); g.lineTo(96, 24); g.lineTo(164, 24); g.lineTo(164, 50); g.stroke();
  g.fillStyle = "#8a8e98"; g.fillRect(18, 108, 224, 10); g.fillStyle = "#3a3e48"; g.fillRect(118, 100, 24, 26);
};
const vialDraw = (col: string) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = col; g.beginPath(); g.roundRect(26, 120, 68, 220, 30); g.fill();
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(26, 60, 68, 280, 30); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(38, 140, 10, 150);
  g.fillStyle = "#3a3e48"; g.beginPath(); g.roundRect(20, 20, 80, 46, 8); g.fill(); g.stroke();
};
const syringeDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 6;
  g.fillStyle = "#b46ae0"; g.fillRect(70, 40, 120, 40); g.strokeRect(70, 40, 160, 40);
  g.beginPath(); g.moveTo(230, 60); g.lineTo(300, 60); g.stroke(); g.strokeRect(20, 48, 50, 24); g.strokeRect(6, 36, 14, 48);
};
const eyeDraw = (open: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#a83a3e"; g.beginPath(); g.ellipse(128, 128, 118, 96, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#f4eed8"; g.beginPath(); g.ellipse(128, 128, 84, 62 * open, 0, 0, 7); g.fill(); g.stroke();
  if (open > 0.3) { g.fillStyle = "#e8a020"; g.beginPath(); g.arc(128, 128, 44 * Math.min(1, open), 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#120a0a"; g.beginPath(); g.ellipse(128, 128, 10, 36 * open, 0, 0, 7); g.fill(); }
};
const paperDraw = (sd: number, torn: boolean) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  let s = sd * 9301 + 7; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  g.beginPath(); g.moveTo(10, 10); g.lineTo(290, 10);
  if (torn) { g.lineTo(290, 220); for (let x = 290; x > 10; x -= 24) g.lineTo(x - 12, 200 + r() * 60); g.lineTo(10, 240); }
  else { g.lineTo(290, 390); g.lineTo(10, 390); }
  g.closePath(); g.fillStyle = "#f2eee2"; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  g.save(); g.clip(); g.fillStyle = "#9a9a9e";
  for (let y = 44; y < 380; y += 26) g.fillRect(34, y, 150 + r() * 100, 7);
  g.fillStyle = "#4a4e58"; g.fillRect(34, 26, 120, 12); g.restore();
};
const FLOOR = 0;

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  switch (s.crowd) {
    case "skyline": case "facts": case "lesson":
      for (const [x, z] of [[TX - 25, 60], [TX + 30, 55], [TX + 8, 120]]) smoke(out, t, x, 8, z, 5, 12);
      break;
    case "leon": {
      const on = Math.floor(t * 4) % 2;
      glow(out, on ? "rgba(255,40,40,0.9)" : "rgba(60,110,255,0.9)", on ? 2.35 : 2.85, 1.75, 10.85, 2.4);
      put(out, cam, leon, 0.55, FLOOR, 12.8, { mode: "stand", expr: t < 7.6 ? "smile" : "neutral", look: t < 7.6 ? 0 : -1 }, t);
      break;
    }
    case "zombies":
      put(out, cam, leon, 0.6, FLOOR, 9, { mode: "stand", back: true, prop: "pistol" }, t);
      zs.forEach((w, i) => put(out, cam, w, -2.6 + i * 1.0 + 0.4 * Math.sin(i * 3), FLOOR, -1 - (i % 3) * 3 + 0.5 * (t - T.streets), { mode: "stroll", phase: ph(0.9, i * 0.17), expr: "zombie", prop: "claws" }, t));
      break;
    case "claire": {
      const photo = t >= T.brother;
      put(out, cam, claire, 13.9, 0.12, 19.6, { mode: "stand", expr: photo ? (t < 18.2 ? "worried" : "sad") : "stern", prop: photo ? ["sign", "CHRIS?"] : null, look: photo ? 0 : 1 }, t, 0.95);
      break;
    }
    case "meet": {
      const k = u(T.meet, T.flee), r = u(T.flee, T.truck);
      put(out, cam, leon, -1.4 + 0.9 * k, FLOOR, 4 + 2.6 * r, { mode: r > 0 ? "march" : "stand", phase: ph(1.6), expr: k < 0.6 ? "shock" : "stern" }, t);
      put(out, cam, claire, 1.4 - 0.9 * k, FLOOR, 4.2 + 2.6 * r, { mode: r > 0 ? "march" : "stand", phase: ph(1.6, 0.5), expr: k < 0.6 ? "shock" : "stern" }, t, 0.95);
      zs.slice(0, 4).forEach((w, i) => put(out, cam, w, -2.5 + i * 1.6, FLOOR, -6 - (i % 2) * 2 + 0.5 * (t - T.meet), { mode: "stroll", phase: ph(0.9, i * 0.2), expr: "zombie", prop: "claws" }, t));
      break;
    }
    case "truck": {
      const hit = T.truck + 0.7;
      put(out, cam, leon, -1.0, FLOOR, 2.6, { mode: "stand", back: true }, t);
      put(out, cam, claire, 0.9, FLOOR, -9.5, { mode: "stand", expr: t < hit ? "stern" : "shock" }, t, 0.95);
      burst(out, "crash", t - hit, 0.5, 1.8, -3, 7, "#ffb03a", 0.7);
      if (t > hit) { smoke(out, t, -0.5, 3.2, -4, 6, 2.8); glow(out, "rgba(255,150,50,0.9)", 0, 1.8, -2.6, 7, 0.8 + 0.2 * Math.sin(t * 9)); }
      break;
    }
    case "station": {
      const k = u(T.station, T.lobby);
      put(out, cam, leon, -2.2, FLOOR, 49 + 4 * k, { mode: "march", phase: ph(1.2), back: true, lift: 40 }, t);
      put(out, cam, claire, 2.6, FLOOR, 50.5 + 4 * k, { mode: "march", phase: ph(1.2, 0.4), back: true, lift: 40 }, t, 0.95);
      break;
    }
    case "lobby":
      put(out, cam, leon, HX - 0.8, FLOOR, 0.6, { mode: "stand", back: true, prop: "pistol" }, t);
      put(out, cam, claire, HX + 0.9, FLOOR, 0.2, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, zs[2], HX + 3.4, FLOOR, -4.2 + 0.4 * (t - T.lobby), { mode: "stroll", phase: ph(0.8), expr: "zombie", prop: "claws" }, t);
      put(out, cam, zs[0], HX - 3.2, FLOOR, -5.4 + 0.4 * (t - T.lobby), { mode: "stroll", phase: ph(0.8, 0.5), expr: "zombie", prop: "claws" }, t);
      break;
    case "sewer": {
      const n = t < T.sewers ? 4 : t < T.rats ? 10 : 22;
      for (let i = 0; i < n; i++) {
        const sd = i % 2 ? 1 : -1, speed = 3 + 1.5 * ((i * 7) % 5) / 5, z = -12 + (((t * speed + i * 3.7) % 14) + 14) % 14;
        rat(out, t, i, RX + sd * (2.3 + 0.6 * ((i * 3) % 4) / 4), 0, z, 0.85, 1);
      }
      break;
    }
    case "birkin": {
      put(out, cam, birkin, LX, FLOOR, -2, { mode: "stand", expr: t < T.top ? "neutral" : "smile", look: t < T.top ? 1 : 0 }, t);
      out.fx.push({ key: "case", cw: 260, ch: 200, draw: caseDraw, x: LX + 0.42, y: 0.72, z: -1.85, w: 0.5, h: 0.38 });
      break;
    }
    case "vial":
      put(out, cam, birkin, LX, FLOOR, -2.4, { mode: "stand", expr: "grin" }, t);
      glow(out, "rgba(190,90,255,0.9)", LX, 1.5, -1.25, 1.1, 0.7 + 0.3 * Math.sin(t * 5));
      out.fx.push({ key: "vial|g", cw: 120, ch: 360, draw: vialDraw("#b45ae8"), x: LX, y: 1.5, z: -1.2, w: 0.16, h: 0.48 });
      break;
    case "soldiers": {
      const fell = t > T.shoot + 0.3, took = t > T.shoot + 1.1, go = u(T.shoot + 1.4, T.dying);
      sold.forEach((w, i) => put(out, cam, w, LX - 2.2 + i * 0.6 - 2.5 * go, FLOOR, 1.3 - 0.35 * i, { mode: go > 0 ? "march" : "stand", phase: ph(1.4, i * 0.3), back: go === 0, expr: "stern", prop: "pistol" }, t));
      if (!fell) put(out, cam, birkin, LX + 1.3, FLOOR, -2.2, { mode: "stand", expr: t < T.shoot - 1 ? "neutral" : "shock", wave: t > T.shoot - 1 ? 0.6 : undefined }, t);
      else put(out, cam, birkin, LX + 1.3, FLOOR - 0.35, -2.2, { mode: "fall", expr: "pained" }, t);
      if (!took) out.fx.push({ key: "case", cw: 260, ch: 200, draw: caseDraw, x: LX + (fell ? 0.9 : 1.7), y: fell ? 0.2 : 0.72, z: -1.9, w: 0.5, h: 0.38 });
      else out.fx.push({ key: "case", cw: 260, ch: 200, draw: caseDraw, x: LX - 1.45 - 2.5 * go, y: 0.72, z: 1.0, w: 0.5, h: 0.38 });
      [0, 0.15, 0.32].forEach((d, i) => burst(out, "shot" + i, t - T.shoot - d, LX - 1.9 + i * 0.6, 1.35, 0.9, 0.9, "#fff2b0", 0.2));
      break;
    }
    case "inject": {
      const done = t > T.inject + 0.3;
      put(out, cam, birkin, LX, FLOOR - 0.38, -2, { mode: "sit", expr: done ? "shock" : "pained", headTilt: done ? 0 : 8 }, t);
      if (t > T.inject - 1.2) out.fx.push({ key: "syringe", cw: 310, ch: 120, draw: syringeDraw, x: LX + 0.55, y: 0.3, z: -1.8, w: 0.36, h: 0.14, rot: done ? 0.5 : 0.2 });
      if (done) glow(out, "rgba(190,90,255,0.9)", LX, 0.9, -1.8, 2.4, Math.max(0, 1 - (t - T.inject) / 1.5));
      break;
    }
    case "monster": {
      const sc = 1.2 + 0.5 * glide((t - T.bigger) / 0.6) + 0.5 * glide((t - T.less) / 0.6), shake = 0.03 * Math.sin(t * 20);
      put(out, cam, gmon, LX + shake, FLOOR, -3, { mode: "stand", expr: t < T.less ? "zombie" : "pained", prop: "claws" }, t, sc);
      const open = clamp01((t - T.monster - 0.6) / 0.5);
      out.fx.push({ key: `eye|${q(open, 8)}`, cw: 256, ch: 256, draw: eyeDraw(q(open, 8)), x: LX + 0.38 * sc + shake, y: 1.62 * sc, z: -2.92, w: 0.42 * sc, h: 0.42 * sc });
      break;
    }
    case "sherry": {
      const ok = t > T.promise + 0.4;
      put(out, cam, sherry, CX - 0.75, FLOOR, -7, { mode: "stand", expr: ok ? "relief" : t < T.lost ? "worried" : "sad", look: ok ? 0 : -1 }, t, 0.95);
      put(out, cam, claire, CX + 0.25, FLOOR, -5.0, { mode: "stand", back: true, wave: t > T.lost ? 0.8 : undefined }, t, 0.95);
      break;
    }
    case "chaser": {
      const k = u(T.chaser, T.ada);
      put(out, cam, leon, CX - 0.2, FLOOR, -6.5 + 5 * k, { mode: "march", phase: ph(1.5), expr: "worried", look: q(Math.sin(t * 2), 4) }, t);
      put(out, cam, giant, CX + 0.25, FLOOR, -16 + 6 * k, { mode: "march", phase: ph(0.55), expr: "stern", lift: 30 }, t, 1.3);
      break;
    }
    case "ada": {
      const talk = t > T.says;
      put(out, cam, leon, HX - 0.55, FLOOR, 0.1, { mode: "stand", expr: talk ? "smile" : "stern", facing: 1 }, t);
      put(out, cam, ada, HX + 0.55, FLOOR, -0.1, { mode: "stand", expr: talk ? "smile_closed" : "smile", facing: -1 }, t, 0.95);
      break;
    }
    case "sample":
      put(out, cam, ada, LX, FLOOR, -1, { mode: "stand", back: true }, t, 0.95);
      glow(out, "rgba(190,90,255,0.9)", LX + 0.3, 1.95, -1.05, 0.9, 0.8);
      out.fx.push({ key: "vial|g", cw: 120, ch: 360, draw: vialDraw("#b45ae8"), x: LX + 0.3, y: 1.95, z: -1.0, w: 0.12, h: 0.36 });
      break;
    case "vaccine": {
      const come = u(T.vaccine - 0.6, T.vaccine + 0.4), cured = t > T.vaccine + 1.8;
      if (!cured) put(out, cam, sherry, LX - 0.35, FLOOR - 0.12, -1, { mode: "sit", expr: "pained", headTilt: 10 }, t, 0.95);
      else put(out, cam, sherry, LX - 0.35, FLOOR, -1, { mode: "stand", expr: "relief" }, t, 0.95);
      put(out, cam, claire, LX + 1.6 - 1.1 * come, FLOOR, -0.7, { mode: come > 0 && come < 1 ? "march" : "stand", phase: ph(1.6), expr: cured ? "smile" : "worried", facing: -1 }, t, 0.95);
      if (t > T.vaccine - 0.6 && !cured) { glow(out, "rgba(90,255,140,0.9)", LX + 1.6 - 1.1 * come - 0.2, 1.3, -0.6, 0.6, 0.8);
        out.fx.push({ key: "vial|v", cw: 120, ch: 360, draw: vialDraw("#4ad87a"), x: LX + 1.6 - 1.1 * come - 0.2, y: 1.3, z: -0.55, w: 0.1, h: 0.3 }); }
      if (t < T.vaccine) for (let i = 0; i < 3; i++) glow(out, "rgba(190,90,255,0.6)", LX - 0.35 + 0.2 * Math.sin(t * 3 + i * 2), 0.6 + 0.2 * i, -0.95, 0.5, 0.6);
      break;
    }
    case "destroy": {
      const k = u(T.end, T.train);
      put(out, cam, leon, LX - 0.7, FLOOR, -5 + 6 * k, { mode: "march", phase: ph(1.7), expr: "stern" }, t);
      put(out, cam, claire, LX + 0.7, FLOOR, -5.3 + 6 * k, { mode: "march", phase: ph(1.7, 0.5), expr: "stern" }, t, 0.95);
      put(out, cam, sherry, LX, FLOOR, -5.6 + 6 * k, { mode: "march", phase: ph(1.9, 0.25), expr: "worried" }, t, 0.95);
      [0.5, 1.2, 1.8, 2.3].forEach((d, i) => burst(out, "d" + i, t - T.destroy - d * 0.9, LX + (i % 2 ? 3 : -3), 3.6, -6 + i, 3, i % 2 ? "#ff8a2a" : "#ffd04a", 0.6));
      break;
    }
    case "train":
      [[-0.7, leon, 1], [0, sherry, 0.95], [0.7, claire, 0.95]].forEach(([dx, w, sc]) =>
        put(out, cam, w as Who, KX + (dx as number), 0.75, -20.7, { mode: "stand", back: true }, t, sc as number));
      [0.2, 0.9, 1.5].forEach((d, i) => burst(out, "tb" + i, t - T.train - d, KX + (i - 1) * 1.5, 2.4, -40, 7, "#ff8a2a", 0.7));
      break;
    case "rear": {
      const calm = t > T.behind + 1.2;
      put(out, cam, leon, KX - 0.75, 0.75, -20.6, { mode: "stand", expr: calm ? "relief" : "stern" }, t);
      put(out, cam, sherry, KX, 0.75, -20.75, { mode: "stand", expr: calm ? "smile" : "worried" }, t, 0.95);
      put(out, cam, claire, KX + 0.75, 0.75, -20.6, { mode: "stand", expr: calm ? "smile" : "stern" }, t, 0.95);
      break;
    }
    case "papers": {
      const torn = t > T.scrapped + 0.6;
      out.fx.push({ key: `paper|1|${torn}`, cw: 300, ch: 400, draw: paperDraw(1, torn), x: OX - 0.2, y: 0.82, z: -1.0, w: 0.42, h: 0.56, flat: true, rot: 0.15 });
      if (t > T.scrapped) for (let i = 0; i < 9; i++) {
        const a = t - T.scrapped - i * 0.25; if (a < 0) continue;
        const y = 2.6 - ((a * 0.45) % 2.2), x = OX - 1.4 + i * 0.35 + 0.15 * Math.sin(a * 2 + i);
        out.fx.push({ key: `paper|${i + 2}|true`, cw: 300, ch: 400, draw: paperDraw(i + 2, true), x, y, z: -0.2 + 0.3 * Math.sin(i), w: 0.3, h: 0.4, rot: q(Math.sin(a * 1.5 + i), 8) });
      }
      break;
    }
    case "claire2":
      put(out, cam, claire, 0, FLOOR, 12, { mode: "stand", expr: t < T.claire2 + 0.8 ? "stern" : "smile", look: q(Math.sin(t * 0.8), 4) }, t, 0.95);
      break;
    case "end":
      put(out, cam, leon, TX - 0.75, FLOOR, 0, { mode: "stand", back: true }, t);
      put(out, cam, sherry, TX, FLOOR, 0.1, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, claire, TX + 0.75, FLOOR, 0, { mode: "stand", back: true }, t, 0.95);
      break;
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

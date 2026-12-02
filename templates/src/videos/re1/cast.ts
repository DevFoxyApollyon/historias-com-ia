// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, KID, fxNote, fxBurst, fxSplash, fxStars, fxCreak, fxRing, fxBlob, fxShadow, fxContact, fxPlank, fxDrum,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, glide, CX, LX, TX } from "./story";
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


// ---------------- Resident Evil 1 cast (original designs: no game likeness) ----------------
const BOOT = "#2a2220";
const CHRIS: Outfit = { jacket: "#4b6a45", pants: "#2f3a33", boots: BOOT, hat: "hair", hair: "#33241c", skin: "#f0c49c" };
const JILL: Outfit = { jacket: "#36588f", pants: "#2c3346", boots: BOOT, hat: "bob", hair: "#3e2a22", skin: "#f5d0aa" };
const BARRY: Outfit = { jacket: "#7a4e30", pants: "#3a3a3e", boots: BOOT, hat: "hair", hair: "#9a4a28", moustache: "#9a4a28", build: "stout", skin: "#eab48c" };
const WESKER: Outfit = { jacket: "#1c1e24", pants: "#1c1e24", boots: "#111114", hat: "hair", hair: "#e2c35a", glasses: "#0c0c10", skin: "#f3d2b0" };
const ROOKIE: Outfit = { jacket: "#5c6b78", pants: "#2f3440", boots: BOOT, hat: "cap", cap: "#3a4a5a", skin: "#e8c09a" };
const ZOMB: Outfit = { jacket: "#5e5a4c", pants: "#3e3a34", boots: "#2a2420", hat: "hair", hair: "#2e2a24", skin: "#a7b394" };
const ZOMB2: Outfit = { jacket: "#6a4a44", pants: "#34383e", boots: "#2a2420", hat: "hair", hair: "#4a3a2a", skin: "#9fae95" };
const TYRANT: Outfit = { jacket: "#c4aeae", pants: "#4a3a46", boots: "#2a2224", hat: null, skin: "#cdb7b4", build: "stout" };
const SUIT: Outfit = { jacket: "#22252e", pants: "#22252e", boots: "#111114", hat: "hair", hair: "#8a8a90", skin: "#e9c9a8" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const chris = W(1, CHRIS, "chris"), jill = W(2, JILL, "jill"), barry = W(3, BARRY, "barry"), wesker = W(4, WESKER, "wesker");
const rookie = W(5, ROOKIE, "rookie"), zomb = W(6, ZOMB, "zomb"), zomb2 = W(7, ZOMB2, "zomb2"), tyrant = W(8, TYRANT, "tyrant"), suit = W(9, SUIT, "suit");

const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, sx = 1) => {
  const blinkable = fo.expr !== "zombie";
  const pl = person(cam, who, x, y, z, { side: false, mirror: false }, { blink: blinkable ? lidAt(t, who.i) : 0, ...fo }, {}, sc);
  pl.sx = sx;
  out.places.push(pl);
  if (fo.mode !== "sit" && fo.mode !== "fall") blob(out, x, y, z, sc, 0.8);
};
/** a dog on a 400 x 240 canvas, side view, running (phase 0..1), red eye */
const dogDraw = (ph: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const s = Math.sin(ph * Math.PI * 2), col = "#3b3436", ink = "#140e12";
  const leg = (x: number, a: number) => p.band([[x, 140], [x + 34 * Math.sin(a), 212]], col, 15, 4, "round");
  leg(130, 0.6 * s); leg(150, -0.6 * s); leg(268, -0.6 * s); leg(290, 0.6 * s);
  p.ell(210, 125, 118, 44, col, 5, 0, 360, -4 + 4 * s);
  for (let k = 0; k < 4; k++) p.stroke([[180 + k * 20, 100], [174 + k * 20, 150]], 3, "#5a2a2e"); // ribs
  p.band([[96, 112], [40, 96 - 14 * s]], col, 12, 4, "round"); // tail
  p.ell(332, 92, 46, 34, col, 5, 0, 360, -12);
  p.poly([[350, 92], [392, 102], [388, 120], [345, 118]], col, 4); // snout
  p.poly([[312, 64], [322, 30], [336, 66]], col, 4); // ear
  p.ell(346, 86, 7, 6, "#ff2a1a", 0);
  for (const x of [360, 372, 382]) p.poly([[x, 117], [x + 4, 128], [x + 8, 117]], "#f2efe0", 1.5);
  void ink;
};
const burst = (out: Stage, key: string, t: number, x: number, y: number, z: number, size: number, col: string, dur = 0.5) => {
  if (t < 0 || t > dur) return;
  const k = Math.round((t / dur) * 10) / 10;
  out.fx.push({ key: `burst|${col}|${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, col, 12, 50, 240), x, y, z, w: size, h: size });
};
const FLOOR = 0;

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const dog = (x: number, z: number, i: number, dir = 1) =>
    out.fx.push({ key: `dog|${ph(2.6, i * 0.3)}`, cw: 400, ch: 240, draw: dogDraw(ph(2.6, i * 0.3)), x, y: 0.55, z, w: 1.7 * dir, h: 1.02 });
  const team = (z: number, expr: Expr, extra: (who: Who) => Partial<FrontOpts> = () => ({})) => {
    put(out, cam, chris, -2.4, FLOOR, z, { mode: "stand", expr, prop: "torch", ...extra(chris) }, t);
    put(out, cam, jill, -0.8, FLOOR, z + 0.2, { mode: "stand", expr, prop: "torch", ...extra(jill) }, t, 0.95);
    put(out, cam, barry, 0.8, FLOOR, z, { mode: "stand", expr, ...extra(barry) }, t, 1.04);
    put(out, cam, wesker, 2.2, FLOOR, z + 0.1, { mode: "stand", expr: "neutral", ...extra(wesker) }, t);
  };
  switch (s.crowd) {
    case "alpha": team(1, "stern"); put(out, cam, rookie, 3.6, FLOOR, 1.3, { mode: "stand", expr: "nervous" }, t, 0.97); break;
    case "dogs": {
      const scared = t >= T.dogs - 2 / FPS;
      const upLook = t >= T.flee + 0.3 ? { headTilt: -6 } : {};
      team(1, scared ? (t < T.dogs + 1.2 ? "shock" : "worried") : "stern", () => upLook);
      // three dogs come out of the trees at the rookie
      const k = clamp01((t - T.dogs + 0.6) / (T.dies - T.dogs + 0.6));
      const down = t >= T.dies;
      if (!down) put(out, cam, rookie, 3.6, FLOOR, 1.3, { mode: "stand", expr: scared ? "shock" : "nervous" }, t, 0.97);
      else if (t < T.dies + 0.5) put(out, cam, rookie, 3.6 + (t - T.dies) * 1.2, FLOOR - (t - T.dies) * 0.6, 1.3, { mode: "fall", expr: "shock" }, t, 0.97);
      [[-8, 6], [-10, 2], [-6, 9]].forEach(([x0, z0], i) => {
        const kk = clamp01(k - i * 0.08);
        if (down) dog(3.2 + i * 0.5, 0.6 + i * 0.6, i);
        else if (kk > 0) dog(x0 + (3.2 + i * 0.5 - x0) * kk, z0 + (0.6 + i * 0.6 - z0) * kk, i);
      });
      burst(out, "dies", t - T.dies, 3.6, 0.9, 1.3, 2.6, "#e8402e", 0.4);
      break;
    }
    case "run": {
      const k = (t - T.run) / (T.mansion - T.run), z = 14 + 16 * k;
      put(out, cam, jill, -0.7, FLOOR, z + 1.2, { mode: "march", phase: ph(1.8), expr: "worried", lift: 70 }, t, 0.95);
      put(out, cam, chris, 0.9, FLOOR, z + 0.4, { mode: "march", phase: ph(1.8, 0.4), expr: "worried", lift: 70 }, t);
      put(out, cam, barry, -1.9, FLOOR, z - 0.8, { mode: "march", phase: ph(1.8, 0.7), expr: "pained", lift: 70 }, t, 1.04);
      put(out, cam, wesker, 2.2, FLOOR, z - 1.5, { mode: "march", phase: ph(1.8, 0.2), expr: "neutral", lift: 70 }, t);
      dog(-3 + Math.sin(t * 3), z - 7, 0); dog(2.5, z - 9.5, 1, -1);
      break;
    }
    case "mansion": {
      const k = (t - T.mansion) / (T.inside - T.mansion), z = 31 + 8 * k;
      for (const [who, x, o, sc] of [[jill, -0.6, 0, 0.95], [chris, 0.8, 0.4, 1], [barry, -1.6, 0.7, 1.04], [wesker, 1.8, 0.2, 1]] as [Who, number, number, number][])
        put(out, cam, who, x, FLOOR, z + (o * 2 - 1) * 0.5, { mode: "march", phase: ph(1.8, o), back: true, lift: 70 }, t, sc);
      break;
    }
    case "hall": {
      const hx = 200;
      put(out, cam, chris, hx - 1.8, FLOOR, -1.2, { mode: "stand", expr: "worried", look: -1, prop: "torch" }, t);
      put(out, cam, jill, hx - 0.6, FLOOR, -0.8, { mode: "stand", expr: "worried", look: q(Math.sin(t * 2), 4) }, t, 0.95);
      put(out, cam, barry, hx + 0.6, FLOOR, -1.0, { mode: "stand", expr: "stern" }, t, 1.04);
      put(out, cam, wesker, hx + 1.8, FLOOR, -1.4, { mode: "stand", expr: "neutral", look: 1 }, t);
      break;
    }
    case "kneel": {
      // crouched over a body, seen from behind; it turns around (card flip) on "Ele vira devagar"
      const k = clamp01((t - T.turn) / 0.9), turned = k >= 0.5, sx = Math.max(0.05, Math.abs(Math.cos(Math.PI * k)));
      put(out, cam, zomb, CX, FLOOR + 0.38, -4.5, { mode: "sit", expr: "zombie", back: !turned, headTilt: turned ? 8 : 0 }, t, 1, sx);
      break;
    }
    case "zombie":
      put(out, cam, zomb, CX, FLOOR + 0.38, -4.5, { mode: "sit", expr: "zombie", headTilt: 8 + 2 * Math.sin(t * 2) }, t);
      break;
    case "locked": {
      const shake = t < T.locked + 1.2 ? Math.sin(t * 40) * 0.02 : 0;
      put(out, cam, jill, CX + 0.35 + shake, FLOOR, -0.6, { mode: "stand", expr: t < T.locked ? "stern" : "worried", facing: 1, look: 1, prop: "torch" }, t, 0.95);
      const k = (t - T.trap) / (T.below - T.trap);
      put(out, cam, zomb2, CX - 0.4, FLOOR, -9 + 4 * k, { mode: "stroll", phase: ph(0.7), expr: "zombie", prop: "claws", tilt: 4 }, t);
      put(out, cam, zomb, CX + 0.6, FLOOR, -11 + 4.5 * k, { mode: "stroll", phase: ph(0.7, 0.5), expr: "zombie", prop: "claws", tilt: -5 }, t);
      break;
    }
    case "lab":
      put(out, cam, chris, LX - 1.0, FLOOR, 4.6, { mode: "stand", back: true }, t);
      put(out, cam, jill, LX + 1.0, FLOOR, 4.8, { mode: "stand", back: true }, t, 0.95);
      break;
    case "wesker":
      put(out, cam, wesker, LX, FLOOR, -5, { mode: "stand", expr: t < T.wesker ? "neutral" : "smile", prop: t >= T.wesker + 0.6 ? "pistol" : null }, t);
      break;
    case "tank":
      put(out, cam, tyrant, LX, FLOOR + 0.3, -9.4, { mode: "stand", expr: "neutral", blink: 1 }, t, 1.55);
      put(out, cam, wesker, LX + 0.2, FLOOR, -5, { mode: "stand", expr: "smile", prop: "pistol" }, t);
      put(out, cam, chris, LX - 1.6, FLOOR, 0.2, { mode: "stand", back: true }, t);
      put(out, cam, jill, LX + 1.6, FLOOR, 0.4, { mode: "stand", back: true }, t, 0.95);
      break;
    case "attack": {
      const k = glide((t - T.wakes - 0.3) / 1.6), z = -9.4 + 2.8 * k;
      put(out, cam, tyrant, LX - 0.2, FLOOR + 0.3 * (1 - k), z, { mode: k > 0.02 && k < 0.98 ? "stroll" : "stand", phase: ph(0.9), expr: "zombie", prop: "claws" }, t, 1.55);
      if (t < T.attacks + 0.25) put(out, cam, wesker, LX + 1.0, FLOOR, -5.4, { mode: "stand", expr: t < T.wakes + 0.2 ? "smile" : "shock", facing: -1, look: -1, prop: t < T.wakes + 0.6 ? "pistol" : null }, t);
      else if (t < T.attacks + 0.9) { const d = (t - T.attacks - 0.25) / 0.65; put(out, cam, wesker, LX + 1.0 + d * 1.5, FLOOR - d * 0.4, -5.4, { mode: "fall", expr: "shock" }, t); }
      burst(out, "glass", t - T.wakes, LX, 2.0, -8.2, 3.6, "#e9fbff", 0.5);
      burst(out, "hit", t - T.attacks - 0.2, LX + 1.0, 1.6, -5.0, 2.0, "#ff3b2e", 0.3);
      break;
    }
    case "roof": {
      const Y = 11.05, gone = t >= T.shot + 0.45;
      put(out, cam, jill, 1.9, Y, 52.3, { mode: "stand", expr: t < T.launcher ? "worried" : "stern", facing: 1, look: 1, prop: t >= T.launcher ? "launcher" : "torch" }, t, 0.95);
      put(out, cam, chris, 3.1, Y, 51.6, { mode: "stand", expr: "worried", facing: 1, look: 1, headTilt: t > T.pilot && t < T.launcher ? -8 : 0 }, t);
      const k = clamp01((t - T.roof) / (T.shot - T.roof));
      if (!gone) put(out, cam, tyrant, -3.0 + 1.4 * k, Y, 52.8, { mode: "stroll", phase: ph(0.8), expr: "zombie", prop: "claws", facing: -1 }, t, 1.55);
      burst(out, "rocket", t - T.shot - 0.27, -1.6, Y + 1.6, 52.6, 4.2, "#ffb03a", 0.6);
      burst(out, "rocket2", t - T.shot - 0.4, -1.6, Y + 1.8, 52.7, 5.6, "#ff6a1e", 0.7);
      break;
    }
    case "explode":
      [[-8, 8, 46, 0.0], [6, 9, 50, 0.5], [0, 12, 55, 1.0], [-3, 6, 44, 1.6], [9, 10, 58, 2.3], [-10, 11, 57, 3.0]].forEach(([x, y, z, d], i) =>
        burst(out, "ex" + i, t - T.game - d, x, y, z, 20, i % 2 ? "#ff8a2a" : "#ffd04a", 0.9));
      break;
    case "city":
      put(out, cam, suit, TX + 0.3, 39.0, 74.4, { mode: "stand", expr: "smile", look: -1 }, t);
      break;
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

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
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, glide, HX, LX, RX, KX, WRECK } from "./story";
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


// ---------------- Resident Evil 0 cast (original designs: no game likeness) ----------------
const BOOT = "#2a2220";
const REBECCA: Outfit = { jacket: "#3f7a6a", pants: "#3a3f4a", boots: BOOT, hat: "cap", cap: "#2f5a46", skin: "#f6d3b0" };
const BILLY: Outfit = { jacket: "#e2ddd0", pants: "#4a5640", boots: BOOT, hat: "hair", hair: "#2a1e18", skin: "#e2b088" };
const MARCUS: Outfit = { jacket: "#e8e4d8", pants: "#5a5a60", boots: "#3a3030", hat: "hair", hair: "#dcdcdc", skin: "#e9d2bc", build: "stout" };
const LEECHMAN: Outfit = { jacket: "#3a1820", pants: "#2a1016", boots: "#1a0a10", hat: "hair", hair: "#1a0a10", skin: "#6a3040" };
const QUEEN: Outfit = { jacket: "#3a1820", pants: "#2a1016", boots: "#1a0a10", hat: null, skin: "#5a2a36", build: "stout" };
const MP: Outfit = { jacket: "#5a6a4a", pants: "#4a5640", boots: BOOT, hat: "cap", cap: "#4a5640", skin: "#e8c09a" };
const SHADE: Outfit = { jacket: "#16181e", pants: "#16181e", boots: "#0c0c10", hat: "hair", hair: "#16181e", skin: "#d8b89a" };
const ZOMB: Outfit = { jacket: "#5e5a4c", pants: "#3e3a34", boots: "#2a2420", hat: "hair", hair: "#2e2a24", skin: "#a7b394" };
const ZOMB2: Outfit = { jacket: "#6a4a44", pants: "#34383e", boots: "#2a2420", hat: "bob", hair: "#4a3a2a", skin: "#9fae95" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const rebecca = W(1, REBECCA, "rebecca"), billy = W(2, BILLY, "billy"), marcus = W(3, MARCUS, "marcus"), leechman = W(4, LEECHMAN, "leechman");
const queen = W(5, QUEEN, "queen"), mp = W(6, MP, "mp"), mp2 = W(7, MP, "mp2"), shade1 = W(8, SHADE, "shade1"), shade2 = W(9, SHADE, "shade2");
const zomb = W(10, ZOMB, "zomb"), zomb2 = W(11, ZOMB2, "zomb2");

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
    out.fx.push({ key: `puff|${k}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, 0.3 + 0.6 * k), x: x + Math.sin(i * 2.1) * 0.4 * u, y: y + u * 4, z: z + 0.3 * u,
      w: size * (0.6 + u), h: size * (0.6 + u), soft: true, op: 0.6 * (1 - u) } as FxPlace);
  }
};
/** a crawl of leeches on a 512 x 512 canvas */
const leechDraw = (seed: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  let s = seed * 9301 + 7; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 26; i++) {
    const x = 40 + r() * 432, y = 40 + r() * 432, a = r() * 6.28, l = 22 + r() * 26;
    p.band([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], i % 3 ? "#2a1418" : "#4a1c24", 12 + r() * 6, 3, "round");
  }
};
const leeches = (out: Stage, t: number, x: number, y: number, z: number, size: number, n = 1, op = 1) => {
  for (let i = 0; i < n; i++) {
    const sd = (i * 3 + Math.floor(t * 2.5)) % 6;
    out.fx.push({ key: `leech|${sd}`, cw: 512, ch: 512, draw: leechDraw(sd + 1), x: x + Math.sin(i * 2.3) * size * 0.35, y: y + Math.cos(i * 1.7) * size * 0.3, z,
      w: size, h: size, soft: true, op } as FxPlace);
  }
};
/** the founder's portrait: a framed card */
const portraitDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#6a4a1e"; g.fillRect(0, 0, 400, 520); g.fillStyle = "#2a3a30"; g.fillRect(28, 28, 344, 464);
  g.save(); g.translate(50, 40); g.scale(0.5, 0.5); bodyFront(new Pen(g), MARCUS, { mode: "stand", expr: "stern" }); g.restore();
  g.strokeStyle = "#c9a24a"; g.lineWidth = 10; g.strokeRect(14, 14, 372, 492);
};
const FLOOR = 0;

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  switch (s.crowd) {
    case "crash":
      burst(out, "impact", t - T.impact, WRECK[0], 1.2, WRECK[2], 6, "#ffb03a", 0.6);
      if (t > T.impact) smoke(out, t, WRECK[0], 1.6, WRECK[2], 6, 2.6);
      break;
    case "rebecca":
      smoke(out, t, WRECK[0], 1.6, WRECK[2], 6, 2.6);
      put(out, cam, rebecca, 0, FLOOR, 1, { mode: "stand", expr: t < 12.4 ? "worried" : "stern", prop: "torch", look: q(Math.sin(t * 1.3), 4) }, t, 0.95);
      break;
    case "truck":
      put(out, cam, mp, 2.6, FLOOR + 0.18, -24.2, { mode: "stand", expr: "dazed", blink: 1 }, t, 1, { roll: Math.PI / 2 });
      put(out, cam, mp2, -1.8, FLOOR + 0.18, -23.0, { mode: "stand", expr: "dazed", blink: 1 }, t, 1, { roll: -Math.PI / 2 });
      put(out, cam, rebecca, 1.9, FLOOR, -21.2, { mode: "stand", back: true, prop: "torch" }, t, 0.95);
      break;
    case "sheet":
      put(out, cam, rebecca, 1.2, FLOOR, -21.5, { mode: "stand", expr: t < 20.6 ? "worried" : "shock", prop: ["sign", "CONDENADO"] }, t, 0.95);
      break;
    case "billy":
      put(out, cam, billy, -6, FLOOR, -30, { mode: "stand", expr: "stern", look: 1 }, t);
      break;
    case "cabin": {
      const seats: [number, number][] = [[-0.95, 3], [0.95, 1.2], [-0.95, -0.8], [0.95, -2.8], [-0.95, -4.6]];
      seats.forEach(([dx, z], i) => put(out, cam, i % 2 ? zomb2 : zomb, KX + dx, FLOOR + 0.45, z, { mode: "sit", expr: "zombie", headTilt: 6 * Math.sin(t + i) }, t, 0.95));
      const op = t < T.leeches ? 0.35 : 1;
      for (const z of [4, 1, -2, -5]) { leeches(out, t, KX - 1.35, 1.8, z, 1.6, 1, op); leeches(out, t + 0.4, KX + 1.35, 1.9, z + 1.4, 1.6, 1, op); }
      break;
    }
    case "standoff": {
      const k = clamp01((t - T.trust) / 1.0);
      put(out, cam, rebecca, KX - 0.45, FLOOR, 2.4, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, billy, KX + 0.4, FLOOR, -1.2, { mode: "stand", expr: k > 0.5 ? "smile" : "neutral", wave: 0.7 }, t);
      break;
    }
    case "save": {
      const k = clamp01((t - T.saves) / 0.45), dead1 = t > T.saves + 0.45, dead2 = t > T.again + 0.3;
      put(out, cam, rebecca, KX + 0.3, FLOOR, 2.4, { mode: "stand", expr: t < T.saves + 1.1 ? "shock" : t < T.again ? "relief" : "worried" }, t, 0.95);
      if (!dead1) put(out, cam, zomb, KX - 0.9 + 0.6 * k, FLOOR, 1.6, { mode: "stroll", phase: ph(1.2), expr: "zombie", prop: "claws" }, t, 0.95);
      else if (t < T.saves + 0.9) put(out, cam, zomb, KX - 0.6, FLOOR - 0.3, 1.6, { mode: "fall", expr: "zombie" }, t, 0.95);
      if (t > T.again - 0.6 && !dead2) put(out, cam, zomb2, KX + 1.0, FLOOR, 0.2, { mode: "stroll", phase: ph(1.2), expr: "zombie", prop: "claws" }, t, 0.95);
      put(out, cam, billy, KX - 0.2, FLOOR, -0.2, { mode: "stand", expr: "stern", prop: t > T.saves + 0.2 ? "pistol" : null }, t);
      burst(out, "s1", t - T.saves - 0.4, KX - 0.6, 1.4, 1.6, 1.4, "#fff2b0", 0.3);
      burst(out, "s2", t - T.again - 0.25, KX + 1.0, 1.4, 0.2, 1.4, "#fff2b0", 0.3);
      break;
    }
    case "war": {
      for (let i = 0; i < 6; i++) {
        const x = -3.5 + i * 1.4;
        if (i === 3) continue;
        put(out, cam, i % 2 ? mp : mp2, x, FLOOR, -1 - (i % 2) * 0.8, { mode: "march", phase: ph(1.6, i * 0.2), expr: "stern" }, t, 1);
      }
      put(out, cam, billy, 0.7, FLOOR, 0.6, { mode: "stand", expr: "worried", look: -1 }, t);
      out.fx.push({ key: "glow|warfire", cw: 256, ch: 256, draw: (p) => { const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,120,40,0.9)"); gr.addColorStop(1, "rgba(255,120,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); },
        x: 0, y: 2, z: -8, w: 14, h: 10, soft: true } as FxPlace);
      break;
    }
    case "billyClose":
      put(out, cam, billy, KX, FLOOR, -1, { mode: "stand", expr: t < T.tried + 1.6 ? "sad" : "stern", look: -1 }, t);
      break;
    case "facility": {
      const k = (t - T.facility) / (T.owner - T.facility), z = 24 + 5 * k;
      put(out, cam, rebecca, RX - 0.7, FLOOR, z, { mode: "march", phase: ph(1.2), back: true, lift: 40 }, t, 0.95);
      put(out, cam, billy, RX + 0.7, FLOOR, z - 0.5, { mode: "march", phase: ph(1.2, 0.4), back: true, lift: 40 }, t);
      break;
    }
    case "marcus":
      out.fx.push({ key: "portrait", cw: 400, ch: 520, draw: portraitDraw, x: HX, y: 2.1, z: -8.8, w: 1.5, h: 1.95 });
      put(out, cam, rebecca, HX - 0.8, FLOOR, 0.2, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, billy, HX + 0.8, FLOOR, 0.0, { mode: "stand", back: true }, t);
      if (t >= T.marcus - 0.2) put(out, cam, marcus, HX, 4.5, -7.4, { mode: "stand", expr: "smile", look: q(Math.sin(t), 4) }, t);
      break;
    case "murder": {
      const shot = t >= T.killed, back = t >= T.memory;
      if (!back) {
        if (!shot) put(out, cam, marcus, LX, FLOOR, -5, { mode: "stand", expr: "neutral" }, t);
        else if (t < T.killed + 0.7) { const d = (t - T.killed) / 0.7; put(out, cam, marcus, LX + d * 0.8, FLOOR - d * 0.5, -5, { mode: "fall", expr: "shock" }, t); }
        put(out, cam, shade1, LX - 1.1, FLOOR, -1.2, { mode: "stand", back: true }, t);
        put(out, cam, shade2, LX + 1.1, FLOOR, -1.0, { mode: "stand", back: true }, t);
        burst(out, "gun", t - T.killed, LX - 0.6, 1.5, -2, 1.2, "#fff2b0", 0.25);
      } else {
        const k = clamp01((t - T.memory) / 2.5);
        put(out, cam, leechman, LX, FLOOR - 1.6 * (1 - k), -5, { mode: "stand", expr: "stern" }, t);
        leeches(out, t, LX, 1.2, -4.8, 2.2, 4, 0.9);
      }
      if (t > T.killed + 0.6) leeches(out, t, LX, 0.4, -4.6, 2.0, 2, clamp01((t - T.killed - 0.6) / 1.5));
      break;
    }
    case "queen": {
      const k = glide((t - T.revenge) / 2.2);
      put(out, cam, queen, LX, FLOOR - 2.5 * (1 - k), -5.6, { mode: "stand", expr: "zombie", prop: t > T.food ? "claws" : null }, t, 1.9);
      leeches(out, t, LX - 1.4, 0.5, -6, 2.4, 2); leeches(out, t + 0.3, LX + 1.4, 0.6, -6.2, 2.4, 2);
      break;
    }
    case "fight": {
      put(out, cam, queen, LX, FLOOR, -5.6, { mode: "stand", expr: t < T.explodes - 1.2 ? "zombie" : "pained", prop: "claws" }, t, 1.9);
      put(out, cam, rebecca, LX - 0.6, FLOOR, -0.2, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, billy, LX + 0.6, FLOOR, -0.4, { mode: "stand", back: true }, t);
      [0.3, 1.1, 1.9, 2.6].forEach((d, i) => burst(out, "f" + i, t - T.together - d, LX + (i % 2 ? 0.4 : -0.4), 2.6 + 0.3 * i, -5.2, 1.6, "#fff2b0", 0.3));
      break;
    }
    case "explode":
      [[RX - 5, 8, 34, 0.0], [RX + 4, 10, 38, 0.4], [RX, 15, 36, 0.9], [RX - 2, 5, 31, 1.4]].forEach(([x, y, z, d], i) =>
        burst(out, "ex" + i, t - T.explodes - d, x, y, z, 18, i % 2 ? "#ff8a2a" : "#ffd04a", 0.9));
      break;
    case "report": {
      const signing = t >= T.report;
      put(out, cam, rebecca, -0.7, FLOOR, 1.1, { mode: "stand", expr: t < T.decides ? "sad" : "smile", prop: signing ? ["sign", "MORTO."] : null, facing: 1 }, t, 0.95);
      put(out, cam, billy, 0.8, FLOOR, 0.8, { mode: "stand", expr: signing ? (t < T.report + 1.2 ? "shock" : "smile_closed") : "sad", facing: -1 }, t);
      break;
    }
    case "part": {
      const k = (t - T.letGo) / (T.game - T.letGo);
      put(out, cam, rebecca, -0.2, FLOOR, 3 + 9 * k, { mode: "stroll", phase: ph(0.9), back: true }, t, 0.95);
      put(out, cam, billy, 1.2 + 6 * k, FLOOR, 1.5 - 1.5 * k, { mode: "stroll", phase: ph(0.9, 0.5), expr: "smile", facing: 1 }, t);
      break;
    }
    case "city":
      put(out, cam, shade1, -400 + 0.3, 39.0, 74.4, { mode: "stand", expr: "smile", look: -1 }, t);
      break;
    case "end":
      put(out, cam, billy, -0.8, FLOOR, 0.5, { mode: "stand", expr: t < T.you + 1.2 ? "neutral" : "smile", look: 1 }, t);
      break;
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

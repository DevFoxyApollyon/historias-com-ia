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
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, BOOM, FIRE, glide, HX, CX, LX, RX, KX, OX, TX } from "./story";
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


// ---------------- Resident Evil 3 cast (original designs: no game likeness) ----------------
const BOOT = "#2a2220";
const JILL: Outfit = { jacket: "#3c6e8c", pants: "#2a2b36", boots: BOOT, hat: "bob", hair: "#4a2c1c", skin: "#f3cfae" };
const CARLOS: Outfit = { jacket: "#56603e", pants: "#3a3c32", boots: BOOT, hat: "hair", hair: "#1e1814", skin: "#d8a47e" };
const NICK: Outfit = { jacket: "#3a4436", pants: "#2e3430", boots: "#1a1a1a", hat: "hair", hair: "#e8e6e0", skin: "#e8c8ac" };
const MERC: Outfit = { jacket: "#4e5a3a", pants: "#3a3e30", boots: BOOT, hat: "beanie", cap: "#3a402e", skin: "#d8b89a" };
const COP: Outfit = { jacket: "#3a4a68", pants: "#2a3248", boots: BOOT, hat: "hair", hair: "#6a4a2a", skin: "#f0c8a0" };
const COP2: Outfit = { jacket: "#3a4a68", pants: "#2a3248", boots: BOOT, hat: "cap", cap: "#24304e", skin: "#e8c09a" };
const SOLDIER: Outfit = { jacket: "#5a6478", pants: "#3e4658", boots: "#1c1c22", hat: "beanie", cap: "#2e3440", skin: "#d8b89a" };
const HUNTER: Outfit = { jacket: "#18181c", pants: "#1e1e22", boots: "#0c0c0e", hat: null, skin: "#8e7f86", build: "stout" };
const ZOMB: Outfit = { jacket: "#5e5a4c", pants: "#3e3a34", boots: "#2a2420", hat: "hair", hair: "#2e2a24", skin: "#a7b394" };
const ZOMB2: Outfit = { jacket: "#6a4a44", pants: "#34383e", boots: "#2a2420", hat: "bob", hair: "#4a3a2a", skin: "#9fae95" };
const ZOMB3: Outfit = { jacket: "#e6e4dc", pants: "#9aa0a8", boots: "#2a2420", hat: "hair", hair: "#3a2e24", skin: "#a3b090" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const jill = W(1, JILL, "jill"), carlos = W(2, CARLOS, "carlos"), nick = W(3, NICK, "nick"), cop = W(4, COP, "cop"), cop2 = W(5, COP2, "cop2");
const hunter = W(6, HUNTER, "hunter");
const mercs = [W(7, MERC, "m1"), W(8, MERC, "m2"), W(9, MERC, "m3")];
const sold = [W(10, SOLDIER, "s1"), W(11, SOLDIER, "s2"), W(12, SOLDIER, "s3")];
const zs = [W(13, ZOMB, "z1"), W(14, ZOMB2, "z2"), W(15, ZOMB3, "z3"), W(16, ZOMB, "z4"), W(17, ZOMB2, "z5"), W(18, ZOMB3, "z6")];
const HS = 1.35; // the hunter is a head and a half taller than everyone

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
/** a page with "1.9" crossed out and a big "3" written over it (k = how much of the "3" is drawn) */
const nineDraw = (cross: number, three: number) => (p: Pen) => {
  paperDraw(1, false)(p);
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = "round"; g.lineJoin = "round";
  g.fillStyle = "#f2eee2"; g.fillRect(24, 60, 252, 200);
  g.fillStyle = "#2a2a34"; g.font = "bold 120px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1.9", 150, 160);
  if (cross > 0) { g.strokeStyle = "#c22a22"; g.lineWidth = 16; g.beginPath(); g.moveTo(40, 210); g.lineTo(40 + 220 * cross, 210 - 110 * cross); g.stroke(); }
  if (three > 0) { g.save(); g.beginPath(); g.rect(0, 250, 300 * three, 150); g.clip();
    g.fillStyle = "#c22a22"; g.font = "bold 150px sans-serif"; g.fillText("3", 150, 325); g.restore(); }
};
/** the missile, nose to the right, flame on the left */
const missileDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  const fl = g.createLinearGradient(0, 0, 150, 0); fl.addColorStop(0, "rgba(255,120,30,0)"); fl.addColorStop(1, "rgba(255,230,140,1)");
  g.fillStyle = fl; g.beginPath(); g.moveTo(150, 46); g.lineTo(0, 64); g.lineTo(150, 82); g.fill();
  g.strokeStyle = INK; g.lineWidth = 7; g.fillStyle = "#c8ccd2";
  g.beginPath(); g.moveTo(150, 44); g.lineTo(420, 44); g.quadraticCurveTo(500, 52, 506, 64); g.quadraticCurveTo(500, 76, 420, 84); g.lineTo(150, 84); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#7a2a26"; g.fillRect(400, 47, 14, 34);
  g.fillStyle = "#8a8e98"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(150, 64 + s * 20); g.lineTo(186, 64 + s * 20); g.lineTo(150, 64 + s * 52); g.closePath(); g.fill(); g.stroke(); }
};
/** a tired body lying on the ground (a fallen card, rolled flat-ish) */
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1) =>
  put(out, cam, who, x, FLOOR + 0.22 * sc, z, { mode: "stand", expr: "dazed" }, t, sc, { roll: side * 1.48 });

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  switch (s.crowd) {
    case "skyline": case "facts": case "lesson": case "missile":
      for (const [x, z] of [[TX - 25, 60], [TX + 30, 55], [TX + 8, 120]]) smoke(out, t, x, 8, z, 5, 12);
      if (s.crowd === "missile") {
        const k = u(T.meanwhile, T.fight), mx = TX + 40 - 60 * k, my = 70 - 30 * k, mz = 120 - 50 * k;
        if (t > T.missile - 0.6) {
          for (let i = 1; i < 7; i++) glow(out, "rgba(255,210,150,0.6)", mx + 5 * i, my + 2.5 * i, mz + 2 * i, 6 + 2 * i, 0.5 * (1 - i / 7));
          out.fx.push({ key: "missile", cw: 512, ch: 128, draw: missileDraw, x: mx, y: my, z: mz, w: 18, h: 4.5, rot: -0.42 });
          glow(out, "rgba(255,190,90,0.9)", mx + 7, my + 3.5, mz + 3, 10, 0.9);
        }
      }
      break;
    case "jill": {
      const k = u(T.jill, T.jill + 1.4);
      put(out, cam, jill, -0.4 + 0.6 * k, FLOOR, -2.2 + 0.8 * k, { mode: k < 1 ? "march" : "stand", phase: ph(1.6), expr: "stern", prop: "pistol", look: t > T.jill + 1.6 ? q(Math.sin(t * 1.2), 4) : 0 }, t);
      break;
    }
    case "warn": {
      const laugh = t > T.noone;
      put(out, cam, jill, HX - 0.9, FLOOR, -0.3, { mode: "stand", expr: t < T.warned ? "stern" : laugh ? "sad" : "worried", facing: 1, wave: t > T.warned && !laugh ? 0.7 : undefined }, t, 0.95);
      put(out, cam, cop, HX + 0.4, FLOOR, -0.8, { mode: "stand", expr: laugh ? "laugh" : "neutral", facing: -1 }, t);
      put(out, cam, cop2, HX + 1.3, FLOOR, -1.4, { mode: "stand", expr: laugh ? "grin" : "neutral", facing: -1 }, t);
      break;
    }
    case "streets":
      put(out, cam, jill, 0.6, FLOOR, 9, { mode: "stand", back: true, prop: "pistol" }, t, 0.95);
      zs.forEach((w, i) => put(out, cam, w, -2.6 + i * 1.0 + 0.4 * Math.sin(i * 3), FLOOR, -1 - (i % 3) * 3 + 0.5 * (t - T.city), { mode: "stroll", phase: ph(0.9, i * 0.17), expr: "zombie", prop: "claws" }, t));
      break;
    case "station": {
      const k = u(T.colleague - 0.6, T.drop);
      put(out, cam, jill, 0.9, FLOOR, 42.2, { mode: "stand", back: true, prop: "pistol" }, t, 0.95);
      put(out, cam, cop, 0.4, FLOOR, 56.8 - 7.5 * k, { mode: k > 0 ? "march" : "stand", phase: ph(1.9), expr: "shock", wave: t > T.colleague ? 0.9 : undefined }, t);
      break;
    }
    case "drop": {
      const hit = T.drop + 0.55, k = clamp01((t - T.drop) / 0.55);
      put(out, cam, jill, 1.6, FLOOR, 44, { mode: "stand", expr: t < hit ? "stern" : "shock", prop: "pistol", facing: -1 }, t, 0.95);
      if (t < hit + 0.35) put(out, cam, cop, 0.6, FLOOR, 48.2, { mode: "stand", expr: t < hit ? "shock" : "pained", facing: -1 }, t);
      else lie(out, cam, cop, 0.9, 47.8, t);
      put(out, cam, hunter, 0.0, FLOOR + 14 * (1 - k * k), 50, { mode: "stand", expr: "stern", prop: "claws" }, t, HS);
      burst(out, "land", t - hit, 0.0, 1.0, 50, 6, "#d8d0c0", 0.6);
      if (t > hit) smoke(out, t, 0, 0.3, 50.2, 4, 1.6);
      break;
    }
    case "nemesis": {
      const turn = t > T.weapon + 0.2;
      put(out, cam, hunter, 0, FLOOR, 49.5, { mode: "stand", expr: "stern", look: turn ? 0 : -1, prop: "claws" }, t, HS);
      if (t > T.hunt - 1.5) glow(out, "rgba(255,60,40,0.7)", 0.12 * HS, 1.75 * HS, 49.3, 0.4, 0.5 + 0.5 * Math.sin(t * 8));
      break;
    }
    case "hunt": {
      const k = u(T.hunt, T.carlos);
      put(out, cam, jill, CX - 0.2, FLOOR, -6.5 + 5 * k, { mode: "march", phase: ph(1.6), expr: "worried", look: q(Math.sin(t * 2), 4) }, t, 0.95);
      put(out, cam, hunter, CX + 0.25, FLOOR, -16 + 6 * k, { mode: "march", phase: ph(0.55), expr: "stern", lift: 30 }, t, HS);
      break;
    }
    case "carlos": {
      const close = t > T.merc;
      put(out, cam, carlos, 0.6, FLOOR, -17.5, { mode: "stand", expr: close ? "smile" : "neutral", prop: "pistol", look: close ? 0 : 1 }, t);
      [[-0.7, -19], [1.7, -19.6], [-1.6, -20.6]].forEach(([x, z], i) => put(out, cam, mercs[i], x, FLOOR, z, { mode: "stand", expr: "stern", prop: "pistol", facing: i % 2 ? -1 : 1 }, t));
      if (!close) put(out, cam, jill, 2.6, FLOOR, -15.5, { mode: "stand", expr: "stern", facing: -1 }, t, 0.95);
      break;
    }
    case "umbrella": {
      [[-1.6, -4.2], [0.9, -6.2], [-0.4, -8.4]].forEach(([x, z], i) => lie(out, cam, sold[i], x, z, t));
      put(out, cam, carlos, 1.4, FLOOR, -1.2, { mode: "stand", facing: -1, expr: t < T.nobody + 1 ? "worried" : "shock", look: q(Math.sin(t * 0.9), 4) }, t);
      break;
    }
    case "tram": {
      const lit = t > T.tram + 1.6;
      put(out, cam, jill, 0.3, FLOOR, -20.2, { mode: "stand", expr: lit ? "smile" : "stern", facing: -1 }, t, 0.95);
      put(out, cam, carlos, 0.9, FLOOR, -22.6, { mode: "stand", expr: lit ? "grin" : "worried", facing: -1, wave: lit ? 0.6 : undefined }, t);
      if (!lit) burst(out, "spark", (t - T.tram) % 0.7, -0.35, 1.3, -21.5, 0.8, "#ffe28a", 0.25);
      break;
    }
    case "traitor": {
      const go = u(T.sell + 1.0, T.tower);
      put(out, cam, nick, OX + 1.0 + 1.6 * go, FLOOR, -2.4, { mode: go > 0 ? "march" : "stand", phase: ph(1.3), expr: t < T.sell ? "neutral" : "grin", facing: go > 0 ? 1 : 0 }, t);
      if (t < T.sell + 0.6) out.fx.push({ key: "case", cw: 260, ch: 200, draw: caseDraw, x: OX + 0.6, y: 0.99, z: -1.0, w: 0.5, h: 0.38 });
      else out.fx.push({ key: "case", cw: 260, ch: 200, draw: caseDraw, x: OX + 1.45 + 1.6 * go, y: 0.72, z: -2.25, w: 0.5, h: 0.38 });
      break;
    }
    case "tower": {
      const hit = T.infect + 0.2;
      if (t < hit) put(out, cam, jill, -0.5, FLOOR, -79.5, { mode: "stand", expr: "shock", prop: "pistol", facing: 1 }, t, 0.95);
      else lie(out, cam, jill, -0.6, -79.3, t, 0.95);
      put(out, cam, hunter, 1.1 - 0.4 * u(T.tower, hit), FLOOR, -81.5, { mode: t < hit ? "march" : "stand", phase: ph(0.6), expr: "stern", prop: "claws", lift: 30 }, t, HS);
      burst(out, "hit", t - hit, -0.3, 1.2, -79.5, 2.6, "#c07aff", 0.5);
      if (t > hit) for (let i = 0; i < 3; i++) glow(out, "rgba(190,90,255,0.7)", -0.6 + 0.3 * Math.sin(t * 3 + i * 2), 0.3 + 0.2 * i, -79.1, 0.7, 0.7);
      break;
    }
    case "faint":
      put(out, cam, jill, OX - 2.5, FLOOR, -2, { mode: "sit", expr: "pained", headTilt: 14 }, t, 0.95);
      for (let i = 0; i < 3; i++) glow(out, "rgba(190,90,255,0.55)", OX - 2.75 + 0.15 * Math.sin(t * 3 + i * 2), 0.35 + 0.12 * i, -1.9, 0.28, 0.5);
      break;
    case "hospital": {
      const k = u(T.hospital, T.back), vial = t > T.back - 1.6;
      put(out, cam, carlos, CX - 0.1, FLOOR, -9 + 6.8 * k, { mode: "march", phase: ph(1.8), expr: vial ? "grin" : "stern", look: vial ? 0 : q(Math.sin(t * 2), 4) }, t);
      zs.slice(0, 4).forEach((w, i) => put(out, cam, w, CX + (i % 2 ? 0.7 : -0.6), FLOOR, -14 - i * 1.6 + 4 * k, { mode: "stroll", phase: ph(0.9, i * 0.2), expr: "zombie", prop: "claws" }, t));
      if (vial) { const z = -9 + 6.8 * k; glow(out, "rgba(90,255,140,0.9)", CX + 0.25, 1.25, z + 0.1, 0.5, 0.8);
        out.fx.push({ key: "vial|v", cw: 120, ch: 360, draw: vialDraw("#4ad87a"), x: CX + 0.25, y: 1.25, z: z + 0.12, w: 0.09, h: 0.27 }); }
      break;
    }
    case "cured": {
      const ok = t > T.back + 0.8;
      if (!ok) put(out, cam, jill, OX - 2.5, FLOOR, -2, { mode: "sit", expr: "pained", headTilt: 12 }, t, 0.95);
      else put(out, cam, jill, OX - 2.5, FLOOR, -2, { mode: "sit", expr: "relief" }, t, 0.95);
      put(out, cam, carlos, OX - 1.75, FLOOR, -1.4, { mode: "stand", expr: ok ? "smile" : "worried", facing: -1 }, t);
      if (!ok) { glow(out, "rgba(90,255,140,0.9)", OX - 2.05, 1.05, -1.3, 0.5, 0.8);
        out.fx.push({ key: "vial|v", cw: 120, ch: 360, draw: vialDraw("#4ad87a"), x: OX - 2.05, y: 1.05, z: -1.28, w: 0.09, h: 0.27 }); }
      break;
    }
    case "fight": {
      const down = t > FIRE + 0.5;
      put(out, cam, jill, LX - 0.85, FLOOR, 1.0, { mode: "stand", facing: 1, expr: "stern", prop: "launcher" }, t, 0.95);
      if (!down) put(out, cam, hunter, LX + 1.5, FLOOR, -4.6 + 0.8 * u(T.fight, FIRE), { mode: "march", phase: ph(0.6), expr: "stern", prop: "claws", lift: 30 }, t, HS);
      else lie(out, cam, hunter, LX + 1.5, -3.8, t, HS, -1);
      burst(out, "rocket", t - FIRE, LX + 1.4, 1.8, -3.6, 3.4, "#ffb03a", 0.6);
      if (t > FIRE) smoke(out, t, LX + 1.4, 0.6, -3.9, 4, 1.4);
      break;
    }
    case "heli": {
      const b = t - BOOM;
      if (b > 0) {
        const r = Math.min(1, b / 0.8);
        glow(out, "rgba(255,250,235,1)", TX - 20, 18, 160, 40 + 260 * r, Math.max(0, 1 - Math.max(0, b - 0.4) / 1.4));
        glow(out, "rgba(255,150,60,0.9)", TX - 20, 12, 160, 60 + 180 * r, 0.9);
      }
      break;
    }
    case "choice": {
      put(out, cam, jill, 0.3, FLOOR, 1.6, { mode: "stand", back: true, prop: "pistol" }, t, 0.95);
      put(out, cam, hunter, -0.2, FLOOR, -6, { mode: "march", phase: ph(0.5), expr: "stern", prop: "claws", lift: 30 }, t, HS);
      break;
    }
    case "papers": {
      const cross = u(T.smaller - 1.6, T.smaller - 0.8), three = u(T.detour + 1.4, T.detour + 2.2);
      out.fx.push({ key: `nine|${q(cross, 6)}|${q(three, 6)}`, cw: 300, ch: 400, draw: nineDraw(q(cross, 6), q(three, 6)), x: OX - 0.05, y: 0.81, z: -0.72, w: 0.42, h: 0.56, flat: true, rot: 0.05 });
      break;
    }
    case "end":
      put(out, cam, jill, TX - 0.45, FLOOR, 0, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, carlos, TX + 0.45, FLOOR, 0.05, { mode: "stand", back: true }, t);
      break;
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

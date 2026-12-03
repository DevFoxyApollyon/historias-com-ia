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
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, BOOM, BLAST, glide, HX, CX, LX, RX, KX, OX, TX, IX, SX } from "./story";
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


// ---------------- Code: Veronica cast (original designs: no game likeness) ----------------
const BOOT = "#2a2220";
const CLAIRE: Outfit = { jacket: "#8a4a2a", pants: "#3a3f4a", boots: BOOT, hat: "bob", hair: "#8a3a22", skin: "#f6d3b0" };
const STEVE: Outfit = { jacket: "#6a6a72", pants: "#3a3e4a", boots: BOOT, hat: "hair", hair: "#b8502a", skin: "#f4d0b2" };
const CHRIS: Outfit = { jacket: "#3e5236", pants: "#2e3328", boots: BOOT, hat: "hair", hair: "#3a2a1e", skin: "#e8c09a" };
const WESKER: Outfit = { jacket: "#141418", pants: "#141418", boots: "#08080a", hat: "hair", hair: "#d8c070", skin: "#ecd0b4", glasses: "#050505" };
const ALFRED: Outfit = { jacket: "#8a1e24", pants: "#2a1a1e", boots: "#1a1012", hat: "hair", hair: "#e0c890", skin: "#f0d4bc" };
const ALFRED2: Outfit = { ...ALFRED, hat: "bob" };
const ALEXIA: Outfit = { jacket: "#e8e4f0", pants: "#e8e4f0", boots: "#c8c4d0", hat: "bob", hair: "#f0d890", skin: "#f4dcc8", dress: "#e8e4f0" };
const AMON: Outfit = { jacket: "#8a3a5a", pants: "#5a2038", boots: "#2a0a18", hat: null, skin: "#c0607a", build: "stout" };
const SMON: Outfit = { jacket: "#5a4a52", pants: "#3a2e34", boots: "#1a1014", hat: null, skin: "#9a8a90", build: "stout" };
const KIDA: Outfit = { jacket: "#e8e4f0", pants: "#e8e4f0", boots: "#6a5a4a", hat: "bob", hair: "#f0d890", skin: "#f4dcc8", build: "kid", dress: "#e8e4f0" };
const KIDB: Outfit = { jacket: "#8a1e24", pants: "#2a1a1e", boots: "#3a2a20", hat: "hair", hair: "#f0d890", skin: "#f4dcc8", build: "kid" };
const SOLDIER: Outfit = { jacket: "#16181e", pants: "#16181e", boots: "#0c0c10", hat: "beanie", cap: "#1c1e24", skin: "#d8b89a" };
const ZP: Outfit = { jacket: "#c8823a", pants: "#c8823a", boots: "#2a2420", hat: "hair", hair: "#2e2a24", skin: "#a7b394" };
const ZP2: Outfit = { jacket: "#c8823a", pants: "#c8823a", boots: "#2a2420", hat: null, skin: "#9fae95" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const claire = W(1, CLAIRE, "claire"), steve = W(2, STEVE, "steve"), chris = W(3, CHRIS, "chris"), wesker = W(4, WESKER, "wesker");
const alfred = W(5, ALFRED, "alfred"), alfred2 = W(5, ALFRED2, "alfred2"), alexia = W(6, ALEXIA, "alexia"), amon = W(7, AMON, "amon"), smon = W(8, SMON, "smon");
const kida = W(9, KIDA, "kida"), kidb = W(10, KIDB, "kidb");
const sold = [W(11, SOLDIER, "s1"), W(12, SOLDIER, "s2"), W(13, SOLDIER, "s3")];
const zs = [W(14, ZP, "z1"), W(15, ZP2, "z2"), W(16, ZP, "z3"), W(17, ZP2, "z4"), W(18, ZP, "z5"), W(19, ZP2, "z6")];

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
/** a page with a big red "3?" */
const threeDraw = (k: number) => (p: Pen) => {
  paperDraw(1, false)(p);
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#f2eee2"; g.fillRect(24, 60, 252, 300);
  if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, 300 * k, 400); g.clip();
    g.fillStyle = "#c22a22"; g.font = "bold 190px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("3?", 150, 210); g.restore(); }
};
/** a painted background in a gold frame: a hallway in flat perspective (how the older games showed their rooms) */
const paintedDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = "#c9a040"; g.fillRect(0, 0, 400, 300); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(4, 4, 392, 292);
  g.save(); g.beginPath(); g.rect(30, 30, 340, 240); g.clip();
  g.fillStyle = "#6e2c2c"; g.fillRect(30, 30, 340, 240);
  g.fillStyle = "#4a2a1c"; g.beginPath(); g.moveTo(30, 270); g.lineTo(160, 170); g.lineTo(240, 170); g.lineTo(370, 270); g.fill();
  g.fillStyle = "#8a1e24"; g.beginPath(); g.moveTo(150, 270); g.lineTo(190, 170); g.lineTo(210, 170); g.lineTo(250, 270); g.fill();
  g.fillStyle = "#b8a890"; g.beginPath(); g.moveTo(30, 30); g.lineTo(160, 110); g.lineTo(240, 110); g.lineTo(370, 30); g.fill();
  g.fillStyle = "#3a2418"; g.fillRect(160, 110, 80, 60); g.fillStyle = "#ffd890"; g.fillRect(188, 120, 24, 30);
  g.strokeStyle = "rgba(36,23,38,0.6)"; g.lineWidth = 4;
  for (const [a, b2, c2, d2] of [[30, 30, 160, 110], [370, 30, 240, 110], [30, 270, 160, 170], [370, 270, 240, 170]]) { g.beginPath(); g.moveTo(a, b2); g.lineTo(c2, d2); g.stroke(); }
  g.restore(); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(30, 30, 340, 240);
};
/** the gold frame of the twins' portrait (the two children stand in front of it as small cards) */
const frameDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#c9a040"; g.fillRect(0, 0, 360, 240); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(4, 4, 352, 232);
  const gr = g.createLinearGradient(0, 24, 0, 216); gr.addColorStop(0, "#3a4a5e"); gr.addColorStop(1, "#6a5a48");
  g.fillStyle = gr; g.fillRect(24, 24, 312, 192); g.lineWidth = 5; g.strokeRect(24, 24, 312, 192);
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
    case "search":
      put(out, cam, claire, OX - 1.2, FLOOR, -1.8, { mode: "stand", expr: t < T.brother ? "stern" : "worried", prop: ["sign", "CHRIS?"], look: t < T.brother ? 1 : 0 }, t, 0.95);
      break;
    case "paris": {
      const k = u(T.paris, T.invade);
      put(out, cam, claire, LX - 0.2, FLOOR, -6 + 7 * k, { mode: "march", phase: ph(1.8), expr: "stern", prop: "pistol" }, t, 0.95);
      break;
    }
    case "caught": {
      const k = u(T.invade, T.caught);
      put(out, cam, claire, LX + 0.6, FLOOR, -1.4, { mode: "stand", expr: t < T.caught ? "shock" : "stern", wave: t > T.caught ? 1 : undefined }, t, 0.95);
      sold.forEach((w, i) => put(out, cam, w, LX - 2.4 + i * 1.1 + 0.8 * k, FLOOR, 1.4 - 1.2 * i - 0.6 * k, { mode: k < 1 ? "march" : "stand", phase: ph(1.5, i * 0.3), expr: "stern", prop: "pistol", facing: 1 }, t));
      break;
    }
    case "attack":
      [[-12, 4, -6], [10, 6, -10], [-2, 8, -14], [16, 3, 2]].forEach(([x, y, z], i) => burst(out, "a" + i, t - T.attacked - i * 0.4, IX + x, y, z, 14, i % 2 ? "#ff8a2a" : "#ffd04a", 0.7));
      if (t > T.attacked) for (const [x, z] of [[-12, -6], [10, -10], [-2, -14]]) smoke(out, t, IX + x, 6, z, 4, 5);
      break;
    case "yard":
      put(out, cam, claire, IX + 0.6, FLOOR, 9, { mode: "stand", back: true, prop: "pistol" }, t, 0.95);
      zs.forEach((w, i) => put(out, cam, w, IX - 2.6 + i * 1.0 + 0.4 * Math.sin(i * 3), FLOOR, -1 - (i % 3) * 3 + 0.5 * (t - T.virus), { mode: "stroll", phase: ph(0.9, i * 0.17), expr: "zombie", prop: "claws" }, t));
      break;
    case "steve": {
      const met = t > T.steve + 1.0;
      put(out, cam, claire, IX - 0.55, FLOOR, 0.1, { mode: "stand", expr: met ? "smile" : "shock", facing: 1, prop: "pistol" }, t, 0.95);
      put(out, cam, steve, IX + 0.6, FLOOR, -0.1, { mode: "stand", expr: t < T.father ? "grin" : "sad", facing: -1, prop: "pistol" }, t, 0.92);
      break;
    }
    case "twins":
      out.fx.push({ key: "frame", cw: 360, ch: 240, draw: frameDraw, x: HX, y: 3.4, z: -8.86, w: 1.8, h: 1.2 });
      put(out, cam, kida, HX - 0.28, 2.95, -8.8, { mode: "stand", expr: "smile_closed" }, t, 0.42, { roll: 0.0001 });
      put(out, cam, kidb, HX + 0.28, 2.95, -8.8, { mode: "stand", expr: "neutral" }, t, 0.42, { roll: 0.0001 });
      break;
    case "alfred": {
      const as = t > T.sister;
      put(out, cam, as ? alfred2 : alfred, HX, FLOOR, -0.5, { mode: "stand", expr: as ? "smile_closed" : t < T.unstable ? "grin" : "laugh", headTilt: as ? 10 : 0, look: as ? 0 : q(Math.sin(t * 2.2), 4) }, t);
      break;
    }
    case "ice": {
      put(out, cam, alexia, LX, 0.4, -9.4, { mode: "stand", expr: "neutral", blink: 1 }, t, 0.95);
      if (t > T.inject) glow(out, "rgba(190,90,255,0.8)", LX, 1.4, -9.2, 1.6, 0.5 + 0.3 * Math.sin(t * 3));
      break;
    }
    case "awake": {
      const out1 = t > T.awake + 0.3;
      if (!out1) put(out, cam, alexia, LX, 0.4, -9.4, { mode: "stand", expr: "neutral", blink: 1 }, t, 0.95);
      else put(out, cam, alexia, LX, FLOOR, -8.4 + 0.6 * u(T.awake + 0.3, T.monster), { mode: "stand", expr: "smile" }, t, 0.95);
      burst(out, "ice", t - T.awake - 0.3, LX, 1.8, -8.2, 3.6, "#d8f0ff", 0.5);
      break;
    }
    case "smonster": {
      const k = glide((t - T.monster - 0.6) / 1.0), sc = 0.95 + 0.6 * k;
      if (k <= 0) put(out, cam, steve, LX, FLOOR, -4, { mode: "stand", expr: "pained", headTilt: 8 }, t, 0.92);
      else put(out, cam, smon, LX + 0.03 * Math.sin(t * 20), FLOOR, -4, { mode: "stand", expr: "zombie", prop: ["hammer", 0.4] }, t, sc);
      if (k > 0 && k < 1) glow(out, "rgba(190,90,255,0.9)", LX, 1.4 * sc, -3.8, 3, 1 - k);
      break;
    }
    case "protect":
      put(out, cam, claire, LX - 1.0, FLOOR, 0.4, { mode: "stand", expr: "shock", facing: 1 }, t, 0.95);
      put(out, cam, smon, LX - 0.1, FLOOR, -2.2, { mode: "stand", back: true, prop: ["hammer", 0.4] }, t, 1.55);
      put(out, cam, alexia, LX + 1.3, FLOOR, -5.2, { mode: "stand", expr: "stern", facing: -1 }, t, 0.95);
      break;
    case "goodbye":
      put(out, cam, claire, LX - 0.75, FLOOR, -2.1, { mode: "sit", expr: t < T.words ? "worried" : "sad" }, t, 0.95);
      lie(out, cam, steve, LX + 1.25, -1.9, t, 0.9);
      break;
    case "chris": {
      const k = u(T.chris, T.reunite);
      put(out, cam, chris, HX + 1.6 - 1.05 * k, FLOOR, -0.1, { mode: k < 1 ? "march" : "stand", phase: ph(1.6), expr: t > T.reunite ? "relief" : "smile", facing: -1 }, t);
      put(out, cam, claire, HX - 0.5, FLOOR, 0.1, { mode: "stand", expr: t > T.reunite ? "relief" : "shock", facing: 1, wave: t > T.reunite ? 0.6 : undefined }, t, 0.95);
      break;
    }
    case "wesker": {
      const lit = t > T.wesker - 0.3;
      if (t < T.wesker) put(out, cam, chris, CX - 0.35, FLOOR, -2.2, { mode: "stand", back: true, prop: "pistol" }, t);
      put(out, cam, wesker, CX + 0.05, FLOOR, -8.2, { mode: "stand", expr: t > T.captain ? "grin" : "neutral" }, t);
      if (lit) glow(out, "rgba(255,90,40,0.8)", CX + 0.05, 1.58, -8.0, 0.35, t > T.dead2 ? 0.9 : 0.4);
      break;
    }
    case "laser": {
      const down = t > BLAST + 0.5;
      put(out, cam, chris, LX - 0.85, FLOOR, 1.0, { mode: "stand", facing: 1, expr: "stern", prop: "launcher" }, t);
      if (!down) put(out, cam, amon, LX + 1.5, FLOOR, -4.6, { mode: "stand", expr: "zombie", prop: "claws" }, t, 1.6);
      else lie(out, cam, amon, LX + 1.5, -3.8, t, 1.6, -1);
      if (t > BLAST - 0.5 && t < BLAST + 0.4) for (let i = 0; i <= 12; i++) { const k = i / 12;
        glow(out, "rgba(160,220,255,1)", LX - 0.45 + 1.9 * k, 1.25 + 1.0 * k, 0.9 - 5.3 * k, 0.6, 0.9); }
      burst(out, "zap", t - BLAST, LX + 1.5, 2.2, -4.4, 3.6, "#a8e0ff", 0.6);
      if (t > BLAST) smoke(out, t, LX + 1.4, 0.6, -4.0, 4, 1.4);
      break;
    }
    case "escape":
      [[-14, 6, 26], [4, 8, 30], [18, 5, 24]].forEach(([x, y, z], i) => burst(out, "b" + i, t - BOOM - i * 0.35, SX + x, y, z, 22, i % 2 ? "#ff8a2a" : "#ffd04a", 0.8));
      if (t > BOOM) for (const [x, z] of [[-14, 26], [4, 30], [18, 24]]) smoke(out, t, SX + x, 8, z, 4, 7);
      break;
    case "painted":
      out.fx.push({ key: "painted", cw: 400, ch: 300, draw: paintedDraw, x: OX - 0.05, y: 0.81, z: -0.72, w: 0.56, h: 0.42, flat: true, rot: 0.05 });
      break;
    case "real3": {
      const k = q(u(T.many + 1.2, T.many + 2.0), 6);
      out.fx.push({ key: `three|${k}`, cw: 300, ch: 400, draw: threeDraw(k), x: OX - 0.05, y: 0.81, z: -0.72, w: 0.42, h: 0.56, flat: true, rot: 0.05 });
      break;
    }
    case "lesson":
      put(out, cam, claire, SX, FLOOR, 0, { mode: "stand", expr: t < T.friend ? "sad" : "neutral", look: q(Math.sin(t * 0.7), 4) }, t, 0.95);
      break;
    case "end":
      put(out, cam, claire, SX - 0.45, FLOOR, 0, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, chris, SX + 0.45, FLOOR, 0.05, { mode: "stand", back: true }, t);
      break;
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

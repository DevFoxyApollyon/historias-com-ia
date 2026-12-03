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
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, glide, HX, LX, OX, TX, carZ, trainZ, STOP, S } from "./story";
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



// ---------------- End of Beginning cast (original designs: no real likeness) ----------------
const BOOT = "#2a2220";
const MAN: Outfit = { jacket: "#4e5a3c", pants: "#2e3440", boots: BOOT, hat: "hair", hair: "#6a4428", skin: "#f0c8a0" };
const YOUNG: Outfit = { jacket: "#c8553d", pants: "#3a5a8a", boots: "#e8e2d4", hat: "hair", hair: "#6a4428", skin: "#f2cca6" };
const F1: Outfit = { jacket: "#2e6a6a", pants: "#2a2a30", boots: BOOT, hat: "beanie", cap: "#c8a040", skin: "#c8946a" };
const F2: Outfit = { jacket: "#6a3a6a", pants: "#3a3a44", boots: BOOT, hat: "bob", hair: "#2a1a14", skin: "#f4d2b4" };
const P1: Outfit = { jacket: "#8a7a5a", pants: "#3a3a40", boots: BOOT, hat: "cap", cap: "#2e4a7a", skin: "#8a5a3e" };
const P2: Outfit = { jacket: "#3a6a8a", pants: "#e0d8c8", boots: BOOT, hat: "bob", hair: "#c8a060", skin: "#f6d6b8" };
const P3: Outfit = { jacket: "#a83a3a", pants: "#2a2a30", boots: BOOT, hat: "hair", hair: "#1a1410", skin: "#d8a882" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const man = W(1, MAN, "man"), young = W(2, YOUNG, "young"), f1 = W(3, F1, "f1"), f2 = W(4, F2, "f2");
const ps = [W(5, P1, "p1"), W(6, P2, "p2"), W(7, P3, "p3"), W(8, P1, "p4"), W(9, P2, "p5")];

const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, extra: Partial<Place> = {}) => {
  const pl = person(cam, who, x, y, z, { side: false, mirror: false }, { blink: lidAt(t, who.i), ...fo }, {}, sc);
  Object.assign(pl, extra);
  out.places.push(pl);
  if (fo.mode !== "sit" && fo.mode !== "fall" && !extra.roll) blob(out, x, y, z, sc, 0.8);
};
const glow = (out: Stage, col: string, x: number, y: number, z: number, s: number, op = 1) => out.fx.push({ key: `glow|${col}`, cw: 256, ch: 256, draw: (p) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}, x, y, z, w: s, h: s, soft: true, op } as FxPlace);
const INK = "#241726";
/** an electric guitar, neck up and to the right, on a 256 x 512 canvas */
const guitarDraw = (body: string) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#8a6038"; g.beginPath(); g.roundRect(112, 20, 32, 280, 8); g.fill(); g.stroke();
  g.fillStyle = "#3a2a20"; g.beginPath(); g.roundRect(100, 4, 56, 50, 10); g.fill(); g.stroke();
  g.fillStyle = body; g.beginPath();
  g.ellipse(128, 330, 74, 62, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(128, 425, 98, 76, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = body; g.fillRect(70, 330, 116, 90);
  g.fillStyle = "#f2ece0"; g.beginPath(); g.roundRect(104, 360, 48, 26, 6); g.fill(); g.lineWidth = 6; g.stroke();
  g.fillStyle = "#2a2a2e"; g.fillRect(96, 440, 64, 14);
  g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 2; for (const dx of [-8, 0, 8]) { g.beginPath(); g.moveTo(128 + dx, 30); g.lineTo(128 + dx, 450); g.stroke(); }
};
/** a record seen from above */
const vinylDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#121216"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = "rgba(255,255,255,0.08)"; g.lineWidth = 2; for (let r = 90; r < 246; r += 7) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,0.28)"; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 170, -0.5, 0.3); g.stroke();
  g.fillStyle = "#d8a040"; g.beginPath(); g.arc(256, 256, 78, 0, 7); g.fill();
  g.fillStyle = "#c0503a"; g.beginPath(); g.arc(256, 256, 78, 0, 1.6); g.lineTo(256, 256); g.fill();
  g.fillStyle = "#121216"; g.beginPath(); g.arc(256, 256, 8, 0, 7); g.fill();
};
/** a phone screen: a feed of travel videos scrolling (mode 0, k = scroll) or a chart climbing (mode 1, k = growth) */
const thumb = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, i: number) => {
  const skies = [["#ffb36b", "#6a4f8c"], ["#9cc8f0", "#3a7ad0"], ["#ff9a6a", "#4a3a7a"], ["#1a2440", "#0a0f1e"]][i % 4];
  const gr = g.createLinearGradient(0, y + h, 0, y); gr.addColorStop(0, skies[0]); gr.addColorStop(1, skies[1]);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = i % 4 === 3 ? "#2a3048" : "#3a3a52";
  for (let k = 0; k < 9; k++) { const bw = w / 9, bh = h * (0.2 + 0.45 * Math.abs(Math.sin(i * 3.1 + k * 1.7))); g.fillRect(x + k * bw, y + h - bh, bw - 2, bh); }
  if (i % 4 === 3) { g.fillStyle = "#ffd88a"; for (let k = 0; k < 30; k++) g.fillRect(x + ((k * 37 + i * 11) % w), y + h - 4 - ((k * 23) % (h * 0.5)), 3, 3); }
  g.fillStyle = "#2e5a7a"; g.fillRect(x, y + h - 10, w, 10);
  g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.moveTo(x + w / 2 - 12, y + h / 2 - 16); g.lineTo(x + w / 2 + 16, y + h / 2); g.lineTo(x + w / 2 - 12, y + h / 2 + 16); g.fill();
  g.fillStyle = "#ff4a6a"; g.font = "bold 22px sans-serif"; g.fillText("♥ " + (12 + i * 37) % 99 + "K", x + 10, y + 30);
};
const phoneDraw = (mode: number, k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(6, 6, 348, 708, 46); g.fill();
  g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
  g.save(); g.beginPath(); g.roundRect(24, 24, 312, 672, 32); g.clip();
  g.fillStyle = "#f4f0ea"; g.fillRect(24, 24, 312, 672);
  if (mode === 0) {
    const off = k * 900;
    for (let i = 0; i < 8; i++) { const y = 40 + i * 300 - off; if (y > -300 && y < 700) thumb(g, 36, y, 288, 280, i); }
  } else {
    g.fillStyle = "#1e2230"; g.fillRect(24, 24, 312, 672);
    g.fillStyle = "#ffd04a"; g.font = "bold 64px sans-serif"; g.textAlign = "center"; g.fillText("TOP 20", 180, 120);
    const hs = [0.18, 0.26, 0.3, 0.42, 0.55, 0.7, 0.86, 1.0];
    hs.forEach((h, i) => { const bh = 420 * h * Math.min(1, Math.max(0, k * 1.4 - i * 0.05)); g.fillStyle = i === hs.length - 1 ? "#ffd04a" : "#5a8ad0"; g.fillRect(44 + i * 36, 640 - bh, 28, bh); });
    g.strokeStyle = "#ff5a5a"; g.lineWidth = 10; g.lineCap = "round";
    const ax = 300, ay = 640 - 420 * Math.min(1, k) - 20; g.beginPath(); g.moveTo(60, 600); g.lineTo(ax, ay); g.stroke();
    g.beginPath(); g.moveTo(ax - 34, ay + 4); g.lineTo(ax, ay); g.lineTo(ax - 8, ay + 34); g.stroke();
  }
  g.restore();
  g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(140, 30, 80, 20, 10); g.fill();
};
/** a soft beam of stage light, wide at the bottom */
const beamDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(255,245,210,0.75)"); gr.addColorStop(1, "rgba(255,245,210,0.12)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(110, 0); g.lineTo(146, 0); g.lineTo(250, 512); g.lineTo(6, 512); g.closePath(); g.fill();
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
  const walkers = (n: number, x0: number, z0: number, dir: number, speed: number, gap = 7) => {
    for (let i = 0; i < n; i++) {
      const z = z0 + ((((t * speed * dir + i * gap) % (gap * n)) + gap * n) % (gap * n)) - gap * n / 2;
      put(out, cam, ps[i % ps.length], x0 + (i % 2) * 0.9, 0.15, z, { mode: "stroll", phase: ph(1.0, i * 0.23), expr: i % 2 ? "smile" : "neutral", back: dir < 0 }, t, 0.97);
    }
  };
  switch (s.crowd) {
    case "drive":
      put(out, cam, man, TX + 1.9 + 0.45, 0.2, carZ(t) - 0.25, { mode: "sit", back: true }, t);
      break;
    case "ltrain":
      walkers(3, -7.4, 6, 1, 1.2);
      break;
    case "young": {
      const z = -5 + 1.3 * (t - T.young);
      put(out, cam, young, 7.0, 0.15, z, { mode: "stroll", phase: ph(1.1), expr: t < 12 ? "grin" : "laugh", look: 1 }, t, 0.97);
      put(out, cam, f1, 7.9, 0.15, z - 0.4, { mode: "stroll", phase: ph(1.1, 0.5), expr: "laugh", look: -1 }, t);
      walkers(2, -7.2, 0, -1, 1.1);
      break;
    }
    case "band": {
      const bob = q(Math.sin(t * 9), 3) * 6;
      put(out, cam, young, HX - 0.1, FLOOR, -0.6, { mode: "stand", expr: "laugh", headTilt: bob }, t, 0.97);
      out.fx.push({ key: "guitar|r", cw: 256, ch: 512, draw: guitarDraw("#b8322e"), x: HX - 0.05, y: 0.95, z: -0.45, w: 0.42, h: 0.84, rot: -0.9 });
      put(out, cam, f2, HX - 1.15, FLOOR, -1.0, { mode: "stand", expr: "grin", headTilt: -bob }, t, 0.95);
      out.fx.push({ key: "guitar|b", cw: 256, ch: 512, draw: guitarDraw("#2e4a7a"), x: HX - 1.1, y: 0.92, z: -0.86, w: 0.44, h: 0.9, rot: -0.85 });
      put(out, cam, f1, HX + 0.95, FLOOR, -2.7, { mode: "stand", expr: "grin", headTilt: bob }, t);
      break;
    }
    case "walk": {
      const z = -5 + 1.2 * (t - T.walk), sad = t > T.notfit;
      put(out, cam, man, 7.0, 0.15, z, { mode: "stroll", phase: ph(0.9), expr: sad ? "worried" : "neutral", look: sad ? q(Math.sin(t * 1.5), 2) : 1 }, t);
      walkers(2, -7.2, 0, -1, 1.1);
      break;
    }
    case "same":
      put(out, cam, man, 6.9, 0.15, 3.0, { mode: "stand", expr: t < T.him ? "neutral" : "sad", look: t < T.him ? -1 : 0 }, t);
      walkers(4, -7.3, 4, 1, 1.1, 8);
      break;
    case "cross": {
      // the young man comes up the sidewalk behind him, passes and walks off without a look back
      const k = u(T.cross, T.djo), z = 1.2 - 8.5 * k, gone = z < 0.3;
      put(out, cam, man, 7.4, 0.15, 0.4, { mode: "stand", expr: t < 27.4 ? "shock" : t < 30.8 ? "neutral" : "sad", look: 1 }, t);
      put(out, cam, young, 8.5, 0.15, z, { mode: "stroll", phase: ph(1.1), expr: "grin", look: 0, back: gone }, t, 0.97);
      break;
    }
    case "stage":
      out.fx.push({ key: "beam", cw: 256, ch: 512, draw: beamDraw, x: LX, y: 2.6, z: -0.7, w: 2.6, h: 4.4, soft: true, op: 0.55 } as FxPlace);
      glow(out, "rgba(255,240,200,0.6)", LX, 0.5, -0.4, 3.2, 0.6);
      out.fx.push({ key: "guitar|r", cw: 256, ch: 512, draw: guitarDraw("#b8322e"), x: LX + 0.5, y: 0.88, z: -0.5, w: 0.4, h: 0.8, rot: 0.12 });
      for (let i = 0; i < 10; i++) { const a = (t * 0.15 + i * 0.1) % 1; glow(out, "rgba(255,250,230,0.9)", LX - 0.8 + ((i * 0.37) % 1.6), 0.6 + 3 * a, -0.6 + 0.2 * Math.sin(i), 0.06, 0.7); }
      break;
    case "vinyl":
      out.fx.push({ key: "vinyl", cw: 512, ch: 512, draw: vinylDraw, x: OX, y: 0.87, z: -1.01, w: 0.5, h: 0.5, flat: true, rot: -t * 3.5 });
      break;
    case "phone": {
      const mode = t < T.viral ? 0 : 1, k = mode === 0 ? q((t - T.later) / (T.viral - T.later), 24) : q(clamp01((t - T.viral) / 3.5), 24);
      out.fx.push({ key: `phone|${mode}|${k}`, cw: 360, ch: 720, draw: phoneDraw(mode, k), x: OX, y: 1.2, z: 0.6, w: 0.36, h: 0.72 });
      break;
    }
    case "title":
      put(out, cam, man, 4.1, 6.55, -24.5, { mode: "stand", back: true }, t);
      break;
    case "goodbye": {
      const dz = trainZ(S(t)) - STOP;
      put(out, cam, young, 1.85, 6.55, -26 + dz, { mode: "stand", expr: t < T.nosad ? "smile" : "relief", wave: t > T.bye + 0.6 ? 1 : undefined }, t, 0.97);
      put(out, cam, man, 4.0, 6.55, -22.2, { mode: "stand", back: true, wave: t > T.bye + 1.3 ? 1 : undefined }, t);
      break;
    }
    case "road": case "end":
      put(out, cam, man, TX - 1.9 - 0.45, 0.42, carZ(t) + 0.25, { mode: "sit", expr: t < T.rest ? "smile_closed" : "relief" }, t);
      break;
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

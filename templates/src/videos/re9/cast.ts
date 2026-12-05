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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, GRAB, SUNUP, OPEN, KILL, glide, SUBT, Crowd, HX, CX, LX, DX, KX, QX, FX, WX, GX } from "./story";
import { celular, chat } from "../comum/telas";
import { vestirDeJogo } from "../comum/games";
import { LIGHTS } from "./lights";
import { particulas, Tipo } from "../comum/clima";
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



// ---------------- Resident Evil Requiem cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Grace Ashcroft (as on the cover): shoulder-length blonde hair, dark red-brown leather jacket over a white top, dark trousers
const GRACE: Outfit = { jacket: "#5a2e2a", aberta: "#ece8e0", pants: "#2a2a34", boots: "#1e1a18", hat: "bob", hair: "#e8cc80", skin: "#f4dcc8",
  fofo: true, seed: 101 };
// Leon (older): dark jacket with a fur collar, grey shirt, brown hair with the fringe, stubble; sick = pale, dark eyes
const LEON: Outfit = vestirDeJogo("sobrevivente", { jacket: "#2e2c2e", aberta: "#6a6a6e", gola: "#8a7a68", golaForma: "camisa", pants: "#2a3040", calca: "jeans", boots: "#2a2420", hat: "hair",
  hair: "#7a5a3a", barba: "#7a5a3a", mochila: undefined, skin: "#f0cca8", seed: 104 });
const LEON_S: Outfit = { ...LEON, skin: "#d8ccc4" };
// Victor Gideon: worn white lab coat, grey hair, villain; the monster: huge, grey, red eyes
const VICTOR: Outfit = { jacket: "#e8e6de", aberta: "#4a4a52", pants: "#3a3a42", boots: "#1e1e22", hat: "hair", hair: "#b8b8b8", skin: "#e8ccb0",
  fofo: true, seed: 107, vilao: true };
const VICTOR_M: Outfit = { jacket: "#5a5a62", pants: "#4a4a52", boots: "#2a2a30", hat: null, skin: "#8a8a92", fofo: true, seed: 108, vilao: true, olhos: "#ff2a1e" };
// Emily: a little blind girl in a white gown
const EMILY: Outfit = { jacket: "#f4f2ee", pants: "#f4f2ee", dress: "#f4f2ee", boots: "#c8c0b8", hat: "long", hair: "#c8a070", skin: "#f4e0d4", build: "kid",
  fofo: true, seed: 110 };
// the Girl: a giant pale girl, long black hair, red eyes
const GIRL: Outfit = { jacket: "#dcd8d4", pants: "#dcd8d4", dress: "#dcd8d4", boots: "#a8a4a0", hat: "long", hair: "#141018", skin: "#e4dcdc", build: "kid",
  fofo: true, seed: 112, vilao: true, olhos: "#ff2a1e" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const grace = W(1, GRACE, "grace"), leon = W(2, LEON, "leon"), leonS = W(2, LEON_S, "leonS"), victor = W(3, VICTOR, "victor"),
  victorM = W(3, VICTOR_M, "victorM"), emily = W(4, EMILY, "emily"), girl = W(5, GIRL, "girl");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, extra: Partial<Place> = {}) => {
  const blinkable = fo.expr !== "zombie";
  const still = !fo.mode || fo.mode === "stand";
  const pl = person(cam, who, x, y, z, { side: false, mirror: false },
    { blink: blinkable ? lidAt(t, who.i) : 0, ...(still ? { idle: q(t, 15) } : {}), ...(WET ? { molhado: true } : {}), ...(SNOW ? { neve: true } : {}), ...fo }, {}, sc);
  Object.assign(pl, extra);
  out.places.push(pl);
  if (fo.mode !== "fall" && !extra.roll) blob(out, x, y, z, sc, 0.8);
};
const burst = (out: Stage, key: string, t: number, x: number, y: number, z: number, size: number, col: string, dur = 0.5) => {
  if (t < 0 || t > dur) return;
  const k = Math.round((t / dur) * 10) / 10;
  out.fx.push({ key: `burst|${col}|${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, col, 12, 50, 240), x, y, z, w: size, h: size });
};
/** puffs rising from a point (smoke, the black mould) */
const smoke = (out: Stage, t: number, x: number, y: number, z: number, n = 5, size = 2.2, op = 0.6) => {
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.35 + i / n) % 1 + 1) % 1, k = Math.round(u * 8) / 8;
    out.fx.push({ key: `puff|${k}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, 0.3 + 0.6 * k), x: x + Math.sin(i * 2.1) * 0.2 * size * u, y: y + u * 2 * size, z: z + 0.3 * u,
      w: size * (0.6 + u), h: size * (0.6 + u), soft: true, op: op * (1 - u) } as FxPlace);
  }
};
const glow = (out: Stage, col: string, x: number, y: number, z: number, s: number, op = 1) => out.fx.push({ key: `glow|${col}`, cw: 256, ch: 256, draw: (p) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}, x, y, z, w: s, h: s, soft: true, op } as FxPlace);
const INK = "#241726";
const FLOOR = 0;
/** the keypad: four letter boxes, n letters of HOPE typed, the cursor blinking; open = green frame */
const keypadDraw = (n: number, blink: boolean, open: boolean) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 12;
  g.fillStyle = "#2a2e36"; g.beginPath(); g.roundRect(10, 10, 580, 380, 30); g.fill(); g.stroke();
  g.fillStyle = open ? "#4af0c0" : "#ff4a3a"; g.beginPath(); g.arc(540, 50, 18, 0, 7); g.fill();
  for (let i = 0; i < 4; i++) { const x = 50 + i * 130;
    g.fillStyle = "#0e1418"; g.beginPath(); g.roundRect(x, 90, 110, 150, 14); g.fill(); g.lineWidth = 6; g.strokeStyle = open ? "#4af0c0" : "#5a6470"; g.stroke();
    if (i < n) { g.fillStyle = open ? "#bff8ff" : "#7ad8ff"; g.font = "bold 110px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("HOPE"[i], x + 55, 170); }
    else if (i === n && blink) { g.fillStyle = "#7ad8ff"; g.fillRect(x + 30, 200, 50, 12); } }
  g.fillStyle = "#4a5260"; for (let k = 0; k < 10; k++) { g.beginPath(); g.roundRect(40 + k * 53, 280, 40, 70, 8); g.fill(); }
};
/** Elpis: a glass capsule with a pale blue glow */
const elpisDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#5a6068"; g.beginPath(); g.roundRect(60, 20, 180, 50, 12); g.fill(); g.stroke(); g.beginPath(); g.roundRect(60, 330, 180, 50, 12); g.fill(); g.stroke();
  const gr = g.createLinearGradient(80, 0, 220, 0); gr.addColorStop(0, "#5ac8ff"); gr.addColorStop(0.5, "#e8fbff"); gr.addColorStop(1, "#5ac8ff");
  g.fillStyle = gr; g.beginPath(); g.roundRect(80, 70, 140, 260, 30); g.fill(); g.stroke();
};
/** a small tape recorder */
const recDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#3a3a42"; g.beginPath(); g.roundRect(20, 40, 360, 220, 24); g.fill(); g.stroke();
  g.fillStyle = "#d8d0c0"; g.beginPath(); g.roundRect(60, 70, 280, 120, 14); g.fill(); g.stroke();
  g.fillStyle = "#2a2a30"; for (const x of [130, 270]) { g.beginPath(); g.arc(x, 130, 34, 0, 7); g.fill(); }
  g.fillStyle = "#e84a3a"; g.beginPath(); g.arc(320, 225, 14, 0, 7); g.fill();
};
/** the mother's photo: a polaroid of a woman with short brown hair, red blazer */
const photoDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8;
  g.fillStyle = "#f4f0e6"; g.beginPath(); g.roundRect(10, 10, 280, 340, 10); g.fill(); g.stroke();
  g.fillStyle = "#8aa0b8"; g.fillRect(34, 34, 232, 230);
  g.fillStyle = "#a83a32"; g.beginPath(); g.ellipse(150, 280, 90, 70, 0, Math.PI, 0); g.fill();
  g.fillStyle = "#f2d4bc"; g.beginPath(); g.arc(150, 150, 62, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#5a3a26"; g.beginPath(); g.arc(150, 136, 66, Math.PI * 1.05, Math.PI * 1.95); g.fill();
  g.fillStyle = INK; for (const x of [128, 172]) { g.beginPath(); g.arc(x, 158, 6, 0, 7); g.fill(); }
  g.lineWidth = 5; g.beginPath(); g.arc(150, 172, 16, 0.3, Math.PI - 0.3); g.stroke();
};
/** a case file folder (flat on the desk) */
const fileDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8;
  g.fillStyle = ["#e0c890", "#d8b878", "#e8d4a0"][k % 3]; g.beginPath(); g.roundRect(10, 30, 380, 260, 10); g.fill(); g.stroke();
  g.fillStyle = "#f4f2ec"; g.fillRect(60, 60, 200, 150); g.fillStyle = "#3a3a40"; for (let y = 80; y < 200; y += 22) g.fillRect(80, y, 150, 6);
  g.fillStyle = "#c83a32"; g.fillRect(270, 60, 90, 40);
};
/** a plain game controller (no brand) seen from above */
const padDraw = (col: string) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = col;
  g.beginPath(); g.moveTo(90, 70); g.lineTo(310, 70); g.bezierCurveTo(390, 70, 400, 230, 360, 250); g.bezierCurveTo(320, 270, 290, 190, 250, 190);
  g.lineTo(150, 190); g.bezierCurveTo(110, 190, 80, 270, 40, 250); g.bezierCurveTo(0, 230, 10, 70, 90, 70); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#1a1a1e"; g.fillRect(80, 112, 60, 18); g.fillRect(101, 91, 18, 60);
  for (const [x, y, c] of [[300, 96, "#e04a3a"], [328, 122, "#3a8ae0"], [272, 122, "#e0c23a"], [300, 148, "#3ac25a"]] as [number, number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); }
  g.fillStyle = "#2a2a30"; for (const x of [160, 240]) { g.beginPath(); g.arc(x, 170, 24, 0, 7); g.fill(); g.stroke(); }
};
/** a pile of n plain game cases (spines in four colours, no text), seen from the front */
const casesDraw = (n: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 6;
  for (let i = 0; i < n; i++) { const y = 480 - (i + 1) * 36, x = 60 + ((i * 37) % 3) * 14;
    g.fillStyle = ["#2a5aa8", "#3a7a3a", "#a83a2a", "#6a3a8a"][i % 4]; g.fillRect(x, y, 380, 32); g.strokeRect(x, y, 380, 32);
    g.fillStyle = "#f2eee2"; g.fillRect(x + 24, y + 10, 90, 12); }
};
/** a small red heart (the Lady goes viral) */
const heartDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = INK; g.lineWidth = 8; g.fillStyle = "#ff4a6a";
  g.beginPath(); g.moveTo(64, 110); g.bezierCurveTo(0, 60, 20, 10, 64, 40); g.bezierCurveTo(108, 10, 128, 60, 64, 110); g.fill(); g.stroke();
};
/** a body lying on the ground (a fallen card, rolled flat-ish) */
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1, y = FLOOR) =>
  put(out, cam, who, x, y + 0.22 * sc, z, { mode: "stand", expr: "dazed", blink: 1 }, t, sc, { roll: side * 1.48 });

/** subtitle index at time t: faces change with every subtitle (CLAUDE.md, kit comum 1) */
const subAt = (t: number) => { let i = 0; while (i < SUBT.length && SUBT[i] <= t + 0.05) i++; return i; };
/** expression for this subtitle: cycles through the list from the subtitle at `a` (never the same for 3 subtitles) */
const ex = (t: number, a: number, ...l: Expr[]): Expr => l[Math.max(0, subAt(t) - subAt(a)) % l.length];
/** the mouth moves while someone speaks (speech) */
const talk = (t: number) => q(0.5 + 0.5 * Math.sin(t * 15) * Math.sin(t * 4.3), 4);
/** weather in every scene (comum/clima.ts): a box of particles 1.5..5 m in front of the camera */
const CLIMA: Record<Crowd, [Tipo, number]> = {
  hook: ["poeira", 40], office: ["poeira", 20], hotel: ["poeira", 60], victor: ["poeira", 50], leon: ["chuva", 70], hospital: ["poeira", 30],
  girl: ["poeira", 50], elpis: ["poeira", 50], ruins: ["poeira", 60], tapes: ["poeira", 30], hope: ["poeira", 30], cure: ["poeira", 20],
  final: ["poeira", 70], facts: ["poeira", 40], sales: ["poeira", 20], lesson: ["petalas", 20], endq: ["petalas", 30],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  // the weather follows the feeling (kit comum 12: climaNoTempo)
  let tt = t;
  if (crowd === "cure" && t > T.cure) n = Math.round(20 * (1 - clamp01((t - T.cure) / 1.0)));     // the dust settles with the cure
  if (crowd === "lesson") tt = T.end + (t - T.end) * 0.4;
  if (n <= 0) return;
  FWD.crossVectors(UP, cam.right).normalize();
  const c = cam.pos.clone().addScaledVector(FWD, 3.2), sm = tipo === "chuva" ? 3.5 : 2.4;
  for (const f of particulas(tipo, tt, { x: [c.x - sm, c.x + sm], y: [c.y - 2.2, c.y + 1.8], z: [c.z - sm, c.z + sm] }, n, 7)) out.fx.push(f as FxPlace);
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  WET = false;
  SNOW = ["crash", "village", "miranda", "jars", "facts"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const keypad = (n: number, open: boolean) => {
    const bl = Math.floor(t * 3) % 2 === 0;
    out.fx.push({ key: `keypad|${n}|${bl}|${open}`, cw: 600, ch: 400, draw: keypadDraw(n, bl, open), x: KX + 0.05, y: 1.0, z: -1.6, w: 0.6, h: 0.4 });
    if (open) glow(out, "rgba(120,220,255,0.9)", KX + 0.05, 1.0, -1.55, 1.6, 0.7);
  };
  const elpis = (x: number, y: number, z: number, h = 0.3) => {
    out.fx.push({ key: "elpis", cw: 300, ch: 400, draw: elpisDraw, x, y: y + h / 2, z, w: h * 0.75, h });
    glow(out, "rgba(120,210,255,0.9)", x, y + h / 2, z + 0.02, h * 3, 0.7);
  };
  switch (s.crowd) {
    case "hook": {
      keypad(Math.floor(t * 2.5) % 4, false);
      put(out, cam, grace, KX + 0.8, FLOOR, -1.2, { expr: ex(t, 0, "sweat", "assustado", "worried", "nervous"), facing: -1, encolher: 0.3 }, t);
      break;
    }
    case "office": {
      [[-0.25, -0.6, 0.2], [0.15, -0.5, -0.3], [0.35, -0.75, 0.5]].forEach(([x, z, r], i) =>
        out.fx.push({ key: `file${i}`, cw: 400, ch: 300, draw: fileDraw(i), x: LX + x, y: 0.81 + i * 0.002, z, w: 0.42, h: 0.31, flat: true, rot: r }));
      if (t > T.grace - 0.3) put(out, cam, grace, LX + 0.1, FLOOR, -1.4, { expr: ex(t, T.grace, "determined", "pensativo", "worried", "olhaBaixo"),
        maos: t > T.invest ? "rosto" : undefined }, t);
      break;
    }
    case "hotel": {
      const z = Math.max(-0.4, 2.0 - 1.2 * (t - T.caso));
      put(out, cam, grace, HX + 0.2, FLOOR, z, { mode: z > -0.4 ? "anda" : "stand", phase: ph(1.5), expr: ex(t, T.caso, "worried", "pensativo", "sad", "choro"),
        maos: t > T.mesmo ? "segurar" : undefined }, t);
      if (t > T.mesmo) out.fx.push({ key: "photo", cw: 300, ch: 360, draw: photoDraw, x: HX + 0.22, y: 0.72, z: z + 0.12, w: 0.2, h: 0.24 });
      break;
    }
    case "victor": {
      const grabbed = t > GRAB;
      put(out, cam, grace, HX + 0.2, FLOOR, -0.4, { expr: grabbed ? ex(t, GRAB, "shock", "assustado", "choro") : ex(t, T.la, "sad", "olhaBaixo"), encolher: grabbed ? 0.4 : 0 }, t);
      if (t > T.la + 0.4) put(out, cam, victor, HX - 0.35, FLOOR, -0.8, { expr: ex(t, T.la, "grin", "piscadinha", "grin", "laugh"), reach: grabbed ? 1 : undefined }, t);
      break;
    }
    case "leon": {
      const sick = t > T.sick;
      put(out, cam, leonS, QX, FLOOR, 0, { expr: sick ? ex(t, T.sick, "pained", "sweat") : ex(t, T.leon, "determined", "stern"), prop: sick ? null : "pistol",
        maos: sick ? "boca" : undefined, encolher: sick ? 0.4 : 0 }, t);
      break;
    }
    case "hospital": {
      put(out, cam, grace, CX + 0.5, FLOOR, -2.8, { expr: ex(t, T.hosp, "worried", "smile_closed", "worried"), reach: -1 }, t);
      put(out, cam, emily, CX - 0.3, FLOOR, -2.8, { expr: ex(t, T.hosp, "linha", "smile_closed", "linha"), reach: 1 }, t);
      put(out, cam, leonS, CX - 1.0, FLOOR, -3.4, { expr: ex(t, T.hosp, "stern", "pained"), prop: "pistol" }, t); // left: the gurneys fill x +0.9..+1.5
      break;
    }
    case "girl": {
      const gone = t > SUNUP + 0.9;
      if (!gone) put(out, cam, girl, CX - 0.4, FLOOR, -6.5, { expr: t > SUNUP ? "shock" : ex(t, T.girl, "grin", "laugh"), encolher: 0.3 }, t, 2.7);
      put(out, cam, grace, CX + 0.85, FLOOR, -1.8, { expr: t > SUNUP ? ex(t, SUNUP, "relief", "surprised") : ex(t, T.girl, "assustado", "shock"), facing: -1 }, t);
      put(out, cam, emily, CX + 1.2, FLOOR, -1.6, { expr: "linha" }, t);
      if (t > SUNUP) {
        glow(out, "rgba(255,230,160,0.95)", CX - 1.4, 1.8, -5.5, 4 + 3 * clamp01((t - SUNUP) / 0.5), 0.9);
        burst(out, "sun", t - SUNUP, CX - 0.4, 2.2, -6.3, 3.2, "#ffe6a0", 0.6);
        smoke(out, t, CX - 0.4, 0.2, -6.5, 7, 1.6, 0.6 * (1 - clamp01((t - SUNUP - 1.2) / 1.0)));
      }
      break;
    }
    case "elpis": {
      put(out, cam, victor, KX - 0.4, FLOOR, -1.8, { expr: ex(t, T.elpis, "grin", "laugh", "piscadinha"), maos: "acenar" }, t);
      elpis(KX + 0.4, 0.8, -1.5);
      break;
    }
    case "ruins": {
      put(out, cam, grace, FX - 0.3, FLOOR, -1.5, { expr: ex(t, T.hidden, "worried", "determined", "pensativo") }, t);
      put(out, cam, victor, FX + 0.45, FLOOR, -1.7, { expr: ex(t, T.hidden, "grin", "stern", "grin") }, t);
      break;
    }
    case "tapes": {
      put(out, cam, grace, KX - 0.9, FLOOR, -0.6, { expr: ex(t, T.tapes, "olhaBaixo", "choro", "sad", "determined"), maos: "segurar" }, t);
      out.fx.push({ key: "rec", cw: 400, ch: 300, draw: recDraw, x: KX - 0.88, y: 0.72, z: -0.48, w: 0.26, h: 0.2 });
      out.fx.push({ key: `note|${Math.floor(t * 2) % 2}`, cw: 200, ch: 200, draw: (p) => fxNote(p, 0), x: KX - 0.72 + 0.05 * Math.sin(t * 3), y: 0.92 + 0.15 * ((t * 0.8) % 1), z: -0.45, w: 0.12, h: 0.12 });
      break;
    }
    case "hope": {
      const n = t >= T.hope ? 4 : Math.min(3, Math.floor((t - T.word) / 0.55) + 1);
      keypad(n, t > OPEN);
      put(out, cam, grace, KX + 0.8, FLOOR, -1.2, { expr: t > OPEN ? ex(t, OPEN, "feliz", "relief") : ex(t, T.word, "determined", "pensativo"), facing: -1 }, t);
      break;
    }
    case "cure": {
      const ok = t > T.cure;
      elpis(KX + 0.4, 0.8, -1.5, 0.26);
      put(out, cam, grace, KX - 0.3, FLOOR, -1.0, { expr: ex(t, T.notweapon, "determined", "smile", "relief", "feliz"), give: t > T.cure - 0.3 && t < T.saves + 0.6 ? 1 : undefined }, t);
      put(out, cam, ok ? leon : leonS, KX + 0.95, FLOOR, -1.0, { expr: ok ? ex(t, T.cure, "relief", "smile", "smile_closed") : ex(t, T.notweapon, "pained", "dazed"), facing: -1 }, t);
      if (ok) burst(out, "cure", t - T.cure, KX + 0.95, 1.0, -0.9, 0.9, "#9ae8ff", 0.5);
      break;
    }
    case "final": {
      const dead = t > KILL + 0.2;
      if (dead) put(out, cam, victorM, KX - 0.3, 0.65, -3.2, { mode: "stand", expr: "dazed", blink: 1 }, t, 3.2, { roll: -1.48 });
      else put(out, cam, victorM, KX - 0.3, FLOOR, -3.2, { expr: ex(t, T.monster, "grin", "laugh", "shock"), encolher: 0.2 }, t, 3.2);
      put(out, cam, leon, KX + 0.9, FLOOR, -0.3, { expr: ex(t, T.monster, "determined", "stern", "relief"), prop: dead ? null : "pistol", facing: -1 }, t);
      put(out, cam, grace, KX + 1.45, FLOOR, -0.6, { expr: dead ? "relief" : ex(t, T.monster, "assustado", "shock") }, t);
      burst(out, "kill", t - KILL, KX + 0.4, 1.0, -0.4, 0.5, "#ffe08a", 0.25);
      burst(out, "hit", t - KILL - 0.1, KX - 0.3, 3.4, -3.1, 2.4, "#ff8a4a", 0.5);
      if (dead) smoke(out, t, KX - 0.3, 0.2, -3.2, 6, 1.8, 0.4);
      break;
    }
    case "facts": {
      put(out, cam, grace, FX - 0.3, FLOOR, -1.0 - 0.5 * (t - T.game), { mode: "anda", phase: ph(1.5), expr: "determined" }, t);
      put(out, cam, leon, FX + 0.4, FLOOR, -1.2 - 0.5 * (t - T.game), { mode: "anda", phase: ph(1.5, 0.3), expr: "smile_closed" }, t);
      break;
    }
    case "sales": {
      if (t > T.sold) { const n = Math.min(15, 1 + Math.floor((t - T.sold) * 3) + (t > T.eight ? 5 : 0));
        out.fx.push({ key: `cases|${n}`, cw: 500, ch: 500, draw: casesDraw(n), x: GX - 1.3, y: 0.8 + 0.45, z: -2.05, w: 0.9, h: 0.9 }); }
      if (t > T.fastest) burst(out, "rec", t - T.fastest, GX - 1.3, 1.45, -2.1, 0.6, "#ffd84a", 0.5);
      break;
    }
    case "lesson": {
      put(out, cam, grace, WX + 0.3, 0.05, -1.2, { expr: ex(t, T.end, "sad", "smile_closed", "smile", "feliz"), reach: -1,
        sinal: t > T.daughter ? "coracao" : undefined, sinalT: pop(T.daughter) }, t);
      put(out, cam, emily, WX - 0.15, 0.05, -1.2, { expr: ex(t, T.end, "smile_closed", "linha", "smile_closed"), reach: 1 }, t);
      break;
    }
    case "endq": {
      put(out, cam, leon, WX - 0.6, 0.05, -1.3, { expr: ex(t, T.which, "smile", "piscadinha"), maos: "acenar" }, t);
      put(out, cam, grace, WX + 0.1, 0.05, -1.2, { expr: ex(t, T.which, "pensativo", "olhaLado", "smile"), sinal: t > T.fav ? "pergunta" : undefined, sinalT: pop(T.fav) }, t);
      put(out, cam, emily, WX + 0.6, 0.05, -1.1, { expr: "smile_closed" }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

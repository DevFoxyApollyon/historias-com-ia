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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, GRENADE, MUTATE, AIM, CHOICE, BLAST, glide, SUBT, Crowd, HX, CX, LX, KX, SX, BTX, DY } from "./story";
import { celular, chat } from "../comum/telas";
import { vestirDeJogo } from "../comum/games";
import { amassaEstica, estalo, soluco } from "../comum/animacao";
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
  scale?: number; sx?: number; sy?: number; tilt?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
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



// ---------------- Resident Evil Dead Aim cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Bruce McGivern: brown leather jacket over a grey shirt, dark trousers, short brown hair
const BRUCE: Outfit = vestirDeJogo("agente", { jacket: "#6a4028", aberta: "#9a9a9e", pants: "#2e3038", boots: "#2a1e16", hat: "tufos", hair: "#5a3a22",
  mochila: undefined, skin: "#ecc8a8", seed: 41 });
// Fong Ling: dark navy suit, black chin-length bob
const FONG: Outfit = vestirDeJogo("agente", { jacket: "#1e2a44", aberta: undefined, pants: "#1e2a44", boots: "#14141a", hat: "bob", hair: "#121016",
  mochila: undefined, skin: "#f0d4b8", seed: 66 });
// Morpheus D. Duvall: white suit, long blond hair, a villain
const MORPH: Outfit = { jacket: "#eeeae0", pants: "#e4e0d6", boots: "#d8d4ca", hat: "long", hair: "#e8d08a", skin: "#f2dcc8", fofo: true, seed: 72, vilao: true,
  gravata: "#8a2030" } as Outfit;
// after the t+G virus: pale grey skin, white hair, red eyes (no joke about the body)
const MORPH2: Outfit = { ...MORPH, skin: "#c8c8d4", hair: "#f4f2f8", jacket: "#d8d0e0", pants: "#c8c0d0", olhos: "#ff2a1e" } as Outfit;
// infected passengers: party clothes gone grey-green, red eyes
const ZOMB: Outfit = { jacket: "#3a3a48", pants: "#2a2a34", boots: "#1a1a20", hat: "espetado", hair: "#6a6050", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const ZOMB2: Outfit = { ...ZOMB, jacket: "#6a2a3a", hat: "long", hair: "#4a3020", seed: 96 };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const bruce = W(1, BRUCE, "bruce"), fong = W(2, FONG, "fong"), morph = W(3, MORPH, "morph"), morph2 = W(4, MORPH2, "morph2"),
  zomb = W(5, ZOMB, "zomb"), zomb2 = W(6, ZOMB2, "zomb2");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  bruce: [...scare(GRENADE, 0.16), { t: T.bruce, tipo: "pousa", forca: 0.1 }, ...scare(AIM, 0.12), ...scare(CHOICE, 0.12), ...scare(BLAST, 0.14)],
  fong: [{ t: T.fong, tipo: "pousa", forca: 0.1 }, ...scare(T.apagar, 0.12), ...scare(AIM, 0.16), { t: T.para, tipo: "pousa", forca: 0.1 }, ...scare(T.salvar, 0.12)],
  morph: [{ t: T.roubou, tipo: "estica", forca: 0.14 }, { t: GRENADE, tipo: "amassa", forca: 0.18 }],
  morph2: [{ t: MUTATE, tipo: "estica", forca: 0.22 }, { t: T.missao, tipo: "estica", forca: 0.16 }],
  zomb: [{ t: T.zumbis, tipo: "estica", forca: 0.16 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { bruce: [GRENADE, BLAST], fong: [AIM], morph2: [MUTATE] };
const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, extra: Partial<Place> = {}) => {
  const td = Math.floor(t * 15) / 15; // squash and lean change "on twos", with the drawing
  const hits = HITS[who.okey];
  if (hits && !extra.roll) { const [hx, hy] = amassaEstica(td, hits); extra = { sx: hx, sy: hy, ...extra }; }
  for (const t0 of LEAN[who.okey] ?? []) if (td >= t0 && td < t0 + 0.5 && !extra.roll) extra = { tilt: 0.1 * (1 - estalo(td, t0 + 0.22, 0.12, 0.05)), ...extra };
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
const glow = (out: Stage, col: string, x: number, y: number, z: number, s: number, op = 1) => out.fx.push({ key: `glow|${col}`, cw: 256, ch: 256, draw: (p) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}, x, y, z, w: s, h: s, soft: true, op } as FxPlace);
const INK = "#241726";
const FLOOR = 0;
/** the tattoo insert: a forearm with a line tattoo (a generic swirl, no real symbol). st 0 = plain, 1 = red target on it, 2 = bandage */
const tattooDraw = (st: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = "#1e2a44"; g.strokeStyle = INK; g.lineWidth = 12;
  g.beginPath(); g.roundRect(-40, 70, 200, 200, 40); g.fill(); g.stroke();                                      // sleeve
  g.fillStyle = "#f0d4b8"; g.beginPath(); g.moveTo(150, 90); g.lineTo(700, 110); g.quadraticCurveTo(760, 170, 700, 230); g.lineTo(150, 250); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f0d4b8"; g.beginPath(); g.ellipse(735, 170, 55, 62, 0, 0, 7); g.fill(); g.stroke();          // hand
  g.strokeStyle = "#e8b8a0"; g.lineWidth = 6; g.beginPath(); g.moveTo(200, 230); g.lineTo(640, 214); g.stroke();
  if (st < 2) { g.strokeStyle = "#2a3a5a"; g.lineWidth = 9;                                                     // the tattoo: a swirl and a wave
    g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i * 0.22, r = 4 + i * 0.9; const x = 390 + Math.cos(a) * r, y = 165 + Math.sin(a) * r * 0.7; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.beginPath(); g.moveTo(280, 150); g.bezierCurveTo(320, 110, 340, 200, 380, 140); g.stroke();
    g.beginPath(); g.moveTo(470, 190); g.bezierCurveTo(500, 230, 540, 140, 580, 180); g.stroke(); }
  if (st === 1) { g.strokeStyle = "#ff2a2a"; g.lineWidth = 8; g.beginPath(); g.arc(400, 168, 70, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(300, 168); g.lineTo(500, 168); g.moveTo(400, 68); g.lineTo(400, 268); g.stroke(); }
  if (st === 2) { g.fillStyle = "#f6f2ea"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(310, 112, 180, 110, 18); g.fill(); g.stroke();
    g.strokeStyle = "#d8d0c4"; g.lineWidth = 5; for (const y of [140, 165, 190]) { g.beginPath(); g.moveTo(322, y); g.lineTo(478, y + 4); g.stroke(); }
    g.strokeStyle = "#2a3a5a"; g.lineWidth = 9; g.beginPath(); g.moveTo(280, 150); g.bezierCurveTo(300, 125, 305, 170, 310, 150); g.stroke(); }
};
/** a missile with a green band (no markings), nose up, in a 160x520 canvas */
const missileDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.fillStyle = "#c8ccd0"; g.beginPath(); g.moveTo(80, 10); g.quadraticCurveTo(140, 80, 130, 140); g.lineTo(130, 440); g.lineTo(30, 440); g.lineTo(30, 140); g.quadraticCurveTo(20, 80, 80, 10); g.fill(); g.stroke();
  g.fillStyle = "#3aa04a"; g.fillRect(31, 200, 98, 40); g.strokeRect(31, 200, 98, 40);
  g.fillStyle = "#6a6e74"; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(80 + sd * 50, 380); g.lineTo(80 + sd * 78, 500); g.lineTo(80 + sd * 50, 470); g.closePath(); g.fill(); g.stroke(); }
};
/** the stolen vial: a glass tube of glowing blue liquid */
const vialDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8;
  g.fillStyle = "#e8f0f4"; g.beginPath(); g.roundRect(30, 20, 60, 200, 26); g.fill(); g.stroke();
  g.fillStyle = "#38b8ff"; g.beginPath(); g.roundRect(36, 90, 48, 124, 20); g.fill();
  g.fillStyle = "#5a5e66"; g.fillRect(26, 10, 68, 26); g.strokeRect(26, 10, 68, 26);
};
/** a target reticle (red = satellite, green = light gun) */
const reticleDraw = (col: string) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = col; g.lineWidth = 10; g.lineCap = "round";
  g.beginPath(); g.arc(200, 200, 150, 0, 7); g.stroke(); g.beginPath(); g.arc(200, 200, 70, 0, 7); g.stroke();
  for (const [a, b, c, d] of [[200, 20, 200, 120], [200, 280, 200, 380], [20, 200, 120, 200], [280, 200, 380, 200]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  g.fillStyle = col; g.beginPath(); g.arc(200, 200, 10, 0, 7); g.fill();
};
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1, y = FLOOR, expr: Expr = "dazed") =>
  put(out, cam, who, x, y + 0.22 * sc, z, { mode: "stand", expr, blink: 1 }, t, sc, { roll: side * 1.48 });

/** subtitle index at time t: faces change with every subtitle (CLAUDE.md, kit comum 1) */
const subAt = (t: number) => { let i = 0; while (i < SUBT.length && SUBT[i] <= t + 0.05) i++; return i; };
/** expression for this subtitle: cycles through the list from the subtitle at `a` (never the same for 3 subtitles) */
const ex = (t: number, a: number, ...l: Expr[]): Expr => l[Math.max(0, subAt(t) - subAt(a)) % l.length];
/** weather in every scene (comum/clima.ts): a box of particles 1.5..5 m in front of the camera */
const CLIMA: Record<Crowd, [Tipo, number]> = {
  tattoo: ["chuva", 70], ship: ["chuva", 12], morpheus: ["poeira", 30], zombies: ["poeira", 40], ransom: ["poeira", 30], bruce: ["chuva", 70],
  fong: ["poeira", 25], forbidden: ["luzinhas", 25], grenade: ["chuva", 70], virus: ["chuva", 60], island: ["chuva", 40], betrayal: ["poeira", 30],
  chip: ["poeira", 40], intime: ["poeira", 20], y2003: ["luzinhas", 25], choice: ["poeira", 40], chooses: ["neve", 60], boat: ["bolhas", 20], endq: ["petalas", 15],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  let tt = t;
  if (crowd === "chooses" && t > BLAST) tt = BLAST + (t - BLAST) * 0.4;   // the ash slows down after the blast
  if (n <= 0) return;
  FWD.crossVectors(UP, cam.right).normalize();
  const c = cam.pos.clone().addScaledVector(FWD, 3.2), sm = 2.4;
  for (const f of particulas(tipo, tt, { x: [c.x - sm, c.x + sm], y: [c.y - 2.2, c.y + 1.8], z: [c.z - sm, c.z + sm] }, n, 7)) out.fx.push(f as FxPlace);
};

/** hand height of an adult card (where props are drawn) */
const HAND = 0.72;
/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  SNOW = false;
  WET = ["tattoo", "bruce", "grenade", "virus"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const tattoo = (x: number, y: number, z: number, st: number, w = 1.2) => out.fx.push({ key: `tattoo|${st}`, cw: 800, ch: 340, draw: tattooDraw(st), x, y, z, w, h: w * 0.425 });
  const reticle = (col: string, x: number, y: number, z: number, w: number, rot = 0) => out.fx.push({ key: `ret|${col}`, cw: 400, ch: 400, draw: reticleDraw(col), x, y, z, w, h: w, rot });
  switch (s.crowd) {
    case "tattoo": {
      if (t < T.governo) { tattoo(SX, DY + 1.25, 20.5, 0, 1.3); glow(out, "rgba(170,190,255,0.8)", SX - 0.5, DY + 1.9, 20.0, 1.6, 0.4); }
      else put(out, cam, fong, SX + 0.3, DY, 17, { expr: ex(t, T.governo, "determined", "olhaLado", "stern"), facing: -1, prop: "pistol" }, t);
      break;
    }
    case "ship": break;
    case "morpheus": {
      put(out, cam, morph, HX + 0.2, FLOOR, -1.6, { expr: ex(t, T.ex, "grin", "stern", "grin", "laugh"), maos: "segurar" }, t);
      out.fx.push({ key: "vial", cw: 120, ch: 240, draw: vialDraw, x: HX + 0.32, y: HAND + 0.12, z: -1.5, w: 0.07, h: 0.14 });
      if (t > T.soltou) glow(out, "rgba(80,190,255,0.9)", HX + 0.32, HAND + 0.15, -1.45, 0.8 * pop(T.soltou), 0.7);
      break;
    }
    case "zombies": {
      const k = u(T.passageiros, 20.0);
      ([[-0.9, -12, 0, zomb], [0.6, -13.5, 1, zomb2], [-0.2, -16, 2, zomb], [1.0, -17.5, 3, zomb2]] as [number, number, number, Who][]).forEach(([x, z, i, w]) =>
        put(out, cam, w, CX + x, FLOOR, z + 4 * k, { expr: "zombie", mode: "anda", phase: ph(0.9, i * 0.3), encolher: 0.35, facing: x < 0 ? 1 : -1 }, t));
      break;
    }
    case "ransom": {
      glow(out, "rgba(120,220,255,0.9)", KX - 1.2, 2.2, -4.6, 3.6, 0.6);
      for (const [x, i] of [[-2.2, 0], [-1.2, 1], [-0.2, 2]] as [number, number][]) if (t > T.misseis + i * 0.25)
        out.fx.push({ key: "missile", cw: 160, ch: 520, draw: missileDraw, x: KX + x, y: 2.0 + 0.1 * Math.sin(t * 3 + i), z: -4.4, w: 0.36, h: 1.17 });
      put(out, cam, morph, KX + 0.6, FLOOR, -1.0, { expr: ex(t, 20.0, "grin", "stern", "grin", "laugh", "stern"), facing: -1, maos: t > T.bilhoes ? "acenar" : undefined }, t);
      break;
    }
    case "bruce": {
      const k = u(T.americanos, T.bruce - 0.2);
      put(out, cam, bruce, SX - 0.6, DY, 12 + 4 * glide(k), { expr: ex(t, T.americanos, "determined", "stern", "determined"), ...(k < 1 ? { mode: "anda", phase: ph(1.2) } : {}),
        prop: "pistol", facing: k < 1 ? undefined : 1 }, t);
      break;
    }
    case "fong": {
      put(out, cam, fong, CX + 0.3, FLOOR, -2.5, { expr: ex(t, T.chinaf, "stern", "determined", "piscadinha"), prop: "pistol", facing: -1 }, t);
      glow(out, "rgba(200,140,255,0.8)", CX - 0.8, 2.4, -3.0, 2.0, 0.4);
      break;
    }
    case "forbidden": {
      put(out, cam, bruce, HX - 0.8, FLOOR, 0, { expr: ex(t, T.governos, "annoyed", "emburrado", "olhaLado", "determined", "smile_closed"), facing: 1, maos: "bolso" }, t);
      put(out, cam, fong, HX + 0.8, FLOOR, 0, { expr: ex(t, T.governos, "stern", "annoyed", "olhaLado", "smile_closed", "determined"), facing: -1 }, t);
      break;
    }
    case "grenade": {
      const boom = t > GRENADE, fall = t > GRENADE + 0.15;
      put(out, cam, bruce, SX - 0.3, DY, 16, { expr: boom ? ex(t, GRENADE, "assustado", "determined", "smile_closed") : ex(t, 36.9, "annoyed", "sweat"), maos: boom ? undefined : "nuca",
        facing: 1 }, t);
      if (!fall) put(out, cam, morph, SX + 0.9, DY, 15.6, { expr: "grin", facing: -1, reach: -1 }, t);
      else lie(out, cam, morph, SX + 1.6, 15.0, t, 1, -1, DY, "pained");
      burst(out, "gren", t - GRENADE, SX + 1.1, DY + 1.0, 15.6, 2.4, "#ffb050", 0.6);
      if (boom) glow(out, "rgba(255,170,80,0.9)", SX + 1.1, DY + 1.0, 15.4, 3.2 * (1 - u(GRENADE, GRENADE + 1.2)), 0.8);
      if (t > GRENADE - 0.4) put(out, cam, fong, SX - 1.7, DY, 16.6, { expr: ex(t, GRENADE, "determined", "piscadinha", "smile"), facing: 1, prop: t < T.salva ? "pistol" : undefined }, t);
      break;
    }
    case "virus": {
      const m = t > MUTATE - 0.1;
      put(out, cam, m ? morph2 : morph, SX + 0.5, DY, 14, { expr: m ? ex(t, MUTATE, "grin", "stern") : ex(t, T.ferido, "pained", "stern", "grin", "laugh"), maos: !m && t > T.injeta ? "peito" : undefined,
        encolher: !m ? 0.25 : 0 }, t);
      if (!m && t > T.injeta) out.fx.push({ key: "vial", cw: 120, ch: 240, draw: vialDraw, x: SX + 0.42, y: DY + HAND + 0.2, z: 14.1, w: 0.07, h: 0.14, rot: 0.6 });
      if (m) { glow(out, "rgba(255,60,120,0.85)", SX + 0.5, DY + 1.1, 13.8, 3.0 * pop(MUTATE), 0.55); burst(out, "mut", t - MUTATE, SX + 0.95, DY + 1.6, 14.1, 0.9, "#ff70b0", 0.4); }
      break;
    }
    case "island": {
      if (t > T.base) {
        glow(out, "rgba(120,255,200,0.8)", KX, 1.4, -3.8, 3.4, 0.5);
        put(out, cam, zomb, KX + 1.6, FLOOR, -3.4, { expr: "zombie", encolher: 0.4 }, t, 1.35, { op: 0.65 } as Partial<Place>);
        put(out, cam, zomb2, KX - 1.5, FLOOR, -3.8, { expr: "zombie", encolher: 0.4, facing: 1 }, t, 1.2, { op: 0.55 } as Partial<Place>);
      }
      break;
    }
    case "betrayal": {
      put(out, cam, fong, KX - 0.5, FLOOR, -0.4, { expr: ex(t, T.la, "neutral", "surprised", "marejado", "shock"), maos: t < T.apagar ? "orelha" : "peito", facing: 1,
        blink: t > T.apagar ? 0 : undefined }, t);
      if (t > T.apagar) put(out, cam, bruce, KX + 0.7, FLOOR, -0.2, { expr: "worried", facing: -1 }, t);
      break;
    }
    case "chip": {
      put(out, cam, fong, KX - 0.5, FLOOR, -0.4, { expr: ex(t, T.satelite, "assustado", "shock"), facing: 1, encolher: 0.3, blink: 0 }, t);
      if (t > AIM - 0.1) { const k = clamp01((t - AIM + 0.1) / 0.5); reticle("#ff2a2a", KX - 0.82, 0.62, -0.25, 0.7 - 0.4 * k, t * 1.5);
        glow(out, "rgba(255,40,40,0.9)", KX - 0.6, 2.6, -0.6, 1.6, 0.5 + 0.3 * Math.sin(t * 14)); }
      break;
    }
    case "intime": {
      if (t < T.para) tattoo(LX - 0.4, 1.25, 0.6, t < T.tempo ? 1 : 2, 0.95);
      else {
        put(out, cam, fong, LX - 0.5, FLOOR, -0.3, { expr: ex(t, T.para, "relief", "smile_closed"), facing: 1, maos: "peito" }, t);
        put(out, cam, bruce, LX + 0.5, FLOOR, -0.3, { expr: ex(t, T.para, "sweat", "smile"), facing: -1, maos: "nuca" }, t);
      }
      break;
    }
    case "y2003": {
      const walk = t > T.anda && t < T.primeira, k = u(T.anda, T.primeira);
      put(out, cam, bruce, LX - 0.3 + (walk ? 0.6 * k : 0), FLOOR, -0.3, { expr: ex(t, T.re, "determined", "stern", "piscadinha", "determined"), prop: "pistol", facing: 1,
        ...(walk ? { mode: "anda", phase: ph(1.2) } : {}) }, t);
      if (t > T.pistola && !walk) reticle("#6aff7a", LX + 0.9, 1.1, -0.6, 0.6, 0);
      break;
    }
    case "choice": {
      put(out, cam, morph2, KX + 0.9, FLOOR, -0.7, { expr: ex(t, T.fim, "grin", "laugh", "stern", "grin"), facing: -1, reach: -1 }, t, 1.12);
      put(out, cam, fong, KX, FLOOR, -0.4, { expr: ex(t, T.fim, "assustado", "worried", "marejado", "determined"), facing: 1, encolher: 0.25 }, t);
      put(out, cam, bruce, KX - 1.4, FLOOR, 0.4, { expr: ex(t, T.fim, "determined", "sweat", "stern", "determined"), facing: 1, maos: "peito" }, t);
      break;
    }
    case "chooses": {
      const blown = t > BLAST;
      if (t < CHOICE + 0.15) put(out, cam, morph2, KX + 0.9, FLOOR, -0.7, { expr: "shock", facing: -1 }, t, 1.12);
      burst(out, "choose", t - CHOICE, KX + 0.9, 1.2, -0.6, 2.6, "#ffffff", 0.5);
      const k = u(BLAST, T.fogem - 0.3);
      put(out, cam, fong, KX - 0.2 + (blown ? 0 : 0), FLOOR, blown ? -2 + 3 * k : -0.4, { expr: blown ? "assustado" : "relief", ...(blown ? { mode: "anda", phase: ph(2.2) } : { facing: -1 }) }, t);
      put(out, cam, bruce, KX - 1.0, FLOOR, blown ? -2.2 + 3 * k : -0.2, { expr: blown ? "determined" : ex(t, 76.9, "determined", "smile_closed"),
        ...(blown ? { mode: "anda", phase: ph(2.2, 0.5) } : { facing: 1 }) }, t);
      if (blown) { burst(out, "blast", t - BLAST, KX + 1.5, 1.5, -4, 5, "#ff9040", 0.8); glow(out, "rgba(255,130,40,0.95)", KX + 1.2, 1.8, -4.2, 7 * (0.85 + 0.15 * Math.sin(t * 17)), 0.75); }
      break;
    }
    case "boat":
    case "endq": {
      const end = s.crowd === "endq", hug = !end && t > T.quem - 0.2;
      put(out, cam, bruce, BTX - (hug ? 0.35 : 0.5), 0.05, hug ? -0.15 : 0, { expr: end ? ex(t, T.qual, "smile", "piscadinha") : ex(t, T.fogem, "relief", "smile_closed", "smile", "love", "smile_closed"),
        facing: 1, hug: hug ? 1 : undefined, maos: end ? "acenar" : undefined }, t);
      put(out, cam, fong, BTX + (hug ? 0.35 : 0.5), 0.05, hug ? 0.1 : 0, { expr: end ? ex(t, T.qual, "smile_closed", "smile") : ex(t, T.fogem, "relief", "olhaBaixo", "marejado", "smile", "shy"),
        facing: -1, sinal: end ? "pergunta" : hug ? "coracao" : undefined, sinalT: end ? pop(T.qual + 0.2) : pop(T.quem) }, t);
      if (!end && t > T.tatuagem2 && t < T.quem) tattoo(BTX + 0.45, 1.15, 1.35, 2, 1.25);
      if (!end && t > T.fogem + 0.8) { const k = u(T.fogem + 0.8, T.fogem + 3.5);   // the flare climbs from Fong's hand
        glow(out, "rgba(255,60,40,0.95)", BTX + 0.9, 1.2 + 14 * glide(k), -1.5 - 3 * k, 1.2 + 0.6 * Math.sin(t * 20), 0.9); }
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

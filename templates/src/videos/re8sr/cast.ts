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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, ENTER, PUSH, GONE, REVEAL, SHATTER, WIN, glide, SUBT, Crowd, HX, CX, LX, DX, KX, QX, FX, WX, GX } from "./story";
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



// ---------------- Shadows of Rose cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Rose (16): dark brown shoulder-length hair, dark hooded jacket over a light top, dark trousers
const ROSE: Outfit = { jacket: "#2e2a36", aberta: "#e8e2d8", pants: "#26242c", boots: "#1e1a1c", hat: "long", hair: "#4a2c1c", skin: "#f4dcc8",
  gola: "#3a3644", golaForma: "redonda", fofo: true, seed: 61 };
// Ethan: dark brown leather jacket over a grey T-shirt, jeans, short brown hair (as in the RE8 video)
const ETHAN: Outfit = vestirDeJogo("sobrevivente", { jacket: "#4a3020", aberta: "#8a8a8e", pants: "#3a4a6a", calca: "jeans", boots: "#2a2420", hat: "hair",
  hair: "#5a3e2a", barba: undefined, mochila: undefined, skin: "#f2d4b8", seed: 47 });
// Mother Miranda: black hooded cloak, pale face, yellow eyes, villain
const MIRANDA: Outfit = { jacket: "#16141a", pants: "#16141a", dress: "#16141a", boots: "#0e0c10", hat: "capuz", cap: "#16141a", hair: "#d8c8a0", skin: "#ece4e0",
  capa: "#16141a", fofo: true, seed: 81, vilao: true, olhos: "#e8c040" };
// the masked Duke: tall dark suit, top hat, a plain white mask for a face (our own design), villain
const DUKE: Outfit = { jacket: "#2a1e2a", pants: "#1e161e", boots: "#0e0c10", hat: "tophat", cap: "#1a141a", hair: "#2a2028", skin: "#f6f4ee", gola: "#e8e0d0",
  golaForma: "redonda", fofo: true, seed: 71, vilao: true, olhos: "#e8c040" };
// the mould shapes: black, spiky, red eyes
const MOLD: Outfit = { jacket: "#16141a", pants: "#16141a", boots: "#0e0c10", hat: "espetado", hair: "#16141a", skin: "#2a2630", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
// the school shadows (bullying): grey-violet kids
const SHADOW_A: Outfit = { jacket: "#5a5070", pants: "#4a4260", boots: "#2a2434", hat: "hair", hair: "#3a3450", skin: "#8a84a0", build: "kid", fofo: true, seed: 97, vilao: true };
const SHADOW_B: Outfit = { ...SHADOW_A, hat: "rabo", cap: "#2a2436", seed: 98 };
// Eveline: a little girl in a black dress, long dark hair, villain
const EVELINE: Outfit = { jacket: "#1a1820", pants: "#1a1820", dress: "#1a1820", boots: "#0e0c10", hat: "long", hair: "#2a2028", skin: "#f0e4e0", build: "kid",
  fofo: true, seed: 99, vilao: true };
// the BSAA soldiers who keep away from her (no logos)
const SOLDIER: Outfit = vestirDeJogo("soldado", { jacket: "#3a4a3a", colete: "#2a3a2a", pants: "#2a2e2a", hat: "hair", hair: "#3a2a20", skin: "#e8c09a", seed: 33 });
const SOLDIER2: Outfit = vestirDeJogo("soldado", { jacket: "#3a4a3a", colete: "#2a3a2a", pants: "#2a2e2a", hat: "hair", hair: "#c8a060", skin: "#f2d4b8", seed: 35 });
// the dolls on the dollhouse table: white dress, blonde hair, tiny
const DOLL: Outfit = { jacket: "#f4f0ea", pants: "#f4f0ea", dress: "#f4f0ea", boots: "#3a2a20", hat: "long", hair: "#f0d070", skin: "#f8e8e0", build: "kid", fofo: true, seed: 88 };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const rose = W(1, ROSE, "rose"), ethan = W(2, ETHAN, "ethan"), miranda = W(3, MIRANDA, "miranda"), duke = W(4, DUKE, "duke"), mold = W(5, MOLD, "mold"),
  shA = W(6, SHADOW_A, "shA"), shB = W(7, SHADOW_B, "shB"), eveline = W(8, EVELINE, "eveline"), sold1 = W(9, SOLDIER, "sold1"), sold2 = W(10, SOLDIER2, "sold2"),
  doll = W(11, DOLL, "doll");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  rose: [...scare(T.castelo), ...scare(T.eveline), ...scare(T.miranda, 0.2), ...scare(REVEAL, 0.14), { t: SHATTER, tipo: "estica", forca: 0.22 },
    { t: T.orgulho, tipo: "estica", forca: 0.14 }, { t: T.jogou, tipo: "pousa", forca: 0.1 }],
  ethan: [{ t: REVEAL, tipo: "pousa", forca: 0.2 }],
  miranda: [{ t: T.miranda, tipo: "estica", forca: 0.22 }, ...scare(REVEAL, 0.12), { t: WIN, tipo: "amassa", forca: 0.2 }],
  eveline: [...scare(PUSH, 0.2)],
  duke: [{ t: T.duque, tipo: "estica", forca: 0.12 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { rose: [T.castelo, T.eveline, T.miranda, REVEAL] };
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
/** the purifying crystal: a white-blue gem with facets and a shine (k = 0 whole .. 1 broken in half) */
const crystalDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  const gr = g.createLinearGradient(60, 40, 240, 380); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.45, "#bfe6ff"); gr.addColorStop(1, "#6aa8e8");
  g.fillStyle = gr; g.beginPath(); g.moveTo(150, 20); g.lineTo(250, 150); g.lineTo(190, 380); g.lineTo(110, 380); g.lineTo(50, 150); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(150, 20); g.lineTo(150, 380); g.moveTo(50, 150); g.lineTo(150, 190); g.lineTo(250, 150); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.moveTo(95, 120); g.lineTo(125, 80); g.lineTo(130, 200); g.lineTo(100, 220); g.closePath(); g.fill();
};
/** a crystal shard (the broken crystal) */
const shardDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8; g.fillStyle = "#cfeeff";
  g.beginPath(); g.moveTo(64, 8); g.lineTo(118, 70); g.lineTo(70, 120); g.lineTo(14, 60); g.closePath(); g.fill(); g.stroke();
};
/** the father's letter: an open sheet with handwriting lines and a small heart (no readable text) */
const letterDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = "#f6efd8";
  g.beginPath(); g.roundRect(20, 20, 260, 340, 12); g.fill(); g.stroke();
  g.strokeStyle = "#5a6a9a"; g.lineWidth = 6; g.lineCap = "round";
  for (let i = 0; i < 7; i++) { const y = 70 + i * 38; g.beginPath(); g.moveTo(50, y); for (let x = 50; x < 240 - (i === 6 ? 90 : 0); x += 18) g.lineTo(x + 9, y + (x % 36 ? -5 : 4)); g.stroke(); }
  g.fillStyle = "#e85a7a"; g.beginPath(); g.moveTo(230, 330); g.bezierCurveTo(200, 300, 215, 280, 230, 296); g.bezierCurveTo(245, 280, 260, 300, 230, 330); g.fill();
};
/** a plain headstone with a rose on top (no names) */
const graveDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 12; g.fillStyle = "#8e8a96";
  g.beginPath(); g.moveTo(50, 480); g.lineTo(50, 160); g.bezierCurveTo(50, 30, 290, 30, 290, 160); g.lineTo(290, 480); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#6e6a78"; g.fillRect(90, 200, 160, 10); g.fillRect(110, 240, 120, 10);
  g.fillStyle = "#c83a4a"; g.beginPath(); g.arc(170, 455, 26, 0, 7); g.fill(); g.lineWidth = 7; g.stroke();
  g.strokeStyle = "#3a7a3a"; g.beginPath(); g.moveTo(150, 470); g.lineTo(90, 485); g.stroke();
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
  hook: ["poeira", 30], rose: ["poeira", 20], mind: ["poeira", 40], castle: ["poeira", 70], voice: ["luzinhas", 30], dolls: ["poeira", 30], bully: ["poeira", 30],
  letter: ["poeira", 20], eveline: ["poeira", 50], crystal: ["neve", 40], miranda: ["neve", 50], father: ["neve", 40], fim: ["neve", 60], pride: ["petalas", 25],
  facts: ["neve", 50], grave: ["petalas", 35], lesson: ["petalas", 25], endq: ["poeira", 20],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  // the weather follows the feeling (kit comum 12: climaNoTempo)
  let tt = t;
  if (crowd === "pride" && t > T.nunca) n = Math.round(25 * (1 - clamp01((t - T.nunca) / 1.0)));   // everything stops while the father speaks
  if (crowd === "fim") tt = T.ouve + (t - T.ouve) * 0.5;                                           // slow snow at the climax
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
  SNOW = ["crystal", "miranda", "father", "fim", "facts"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  /** the purifying crystal (card), h = height in metres, with its cold glow */
  const crystal = (x: number, y: number, z: number, h = 0.32, lit = 1) => {
    glow(out, "rgba(170,220,255,0.9)", x, y, z - 0.02, h * 3.2, 0.75 * lit);
    out.fx.push({ key: "crystal", cw: 300, ch: 400, draw: crystalDraw, x, y: y + 0.02 * Math.sin(t * 2), z, w: h * 0.75, h });
  };
  /** golden powers in her hands (left and right hand of a card at x, z) */
  const hands = (x: number, z: number, k = 1, sc = 1) => { if (k <= 0) return;
    for (const sd of [-1, 1]) glow(out, "rgba(255,200,80,0.95)", x + sd * 0.34 * sc, 0.5 * sc, z + 0.08, (0.32 + 0.05 * Math.sin(t * 6 + sd)) * k * sc, 0.9 * k); };
  /** Michael: a floating golden light with a bright core */
  const orb = (x: number, y: number, z: number, k = 1) => { if (k <= 0) return;
    glow(out, "rgba(255,210,110,0.9)", x, y + 0.05 * Math.sin(t * 3), z, 0.9 * k, 0.8 * k);
    glow(out, "rgba(255,250,220,1)", x, y + 0.05 * Math.sin(t * 3), z + 0.01, 0.28 * k, k); };
  switch (s.crowd) {
    case "hook": {
      crystal(CX - 0.1, 1.15, -2.6, 0.42);
      put(out, cam, rose, CX + 0.55, FLOOR, -1.9, { expr: ex(t, 0, "pensativo", "olhaBaixo", "sad", "determined"), facing: -1 }, t, 0.95);
      break;
    }
    case "rose": {
      const k = t > T.poderes ? 1 : 0.5;
      put(out, cam, rose, LX - 0.2, FLOOR, 0.6, { expr: ex(t, T.rose, "olhaBaixo", "sad", "pensativo", "worried", "sad", "marejado"), encolher: t > T.todo ? 0.4 : 0.15 }, t, 0.95);
      hands(LX - 0.2, 0.6, k, 0.95);
      put(out, cam, sold1, LX + 1.0, FLOOR, -1.6, { expr: ex(t, T.rose, "stern", "assustado", "worried"), facing: -1, maos: t > T.todo ? "peito" : undefined }, t);
      put(out, cam, sold2, LX - 1.2, FLOOR, -1.6, { expr: ex(t, T.rose, "worried", "shock", "assustado"), facing: 1, encolher: t > T.todo ? 0.3 : 0 }, t);
      break;
    }
    case "mind": {
      const shut = t > T.entra;
      put(out, cam, rose, LX - 0.2, FLOOR, 0.6, { expr: shut ? "linha" : ex(t, T.ate, "surprised", "pensativo", "determined", "determined"),
        sinal: t > T.cristal && t < T.entra ? "brilho" : undefined, sinalT: pop(T.cristal), maos: shut ? "peito" : undefined }, t, 0.95);
      hands(LX - 0.2, 0.6, shut ? 0.6 : 1, 0.95);
      if (t > T.cristal && t < T.entra) crystal(LX + 0.35, 1.45, 0.5, 0.26 * pop(T.cristal));
      if (t > ENTER - 0.2) { const k = u(ENTER - 0.2, ENTER + 1.0);
        smoke(out, t, LX - 0.9, 0.0, 0.9, 6, 1.0 + 0.8 * k, 0.6 * k); smoke(out, t + 0.5, LX + 0.6, 0.0, 1.0, 6, 1.0 + 0.8 * k, 0.6 * k); }
      break;
    }
    case "castle": {
      put(out, cam, duke, HX - 0.6, FLOOR, -3.2, { expr: ex(t, T.castelo, "grin", "stern", "grin", "laugh"), maos: t > T.duque ? "acenar" : undefined }, t, 1.4);
      for (const [x, z, i] of [[-2.6, -4.2, 0], [2.4, -5.0, 1]] as V3[])
        put(out, cam, mold, HX + x, FLOOR, z, { expr: "grin", encolher: 0.4, mode: "anda", phase: ph(1.2, i * 0.5) }, t, 1.1);
      put(out, cam, rose, HX + 0.55, FLOOR, -0.3, { expr: ex(t, T.castelo, "assustado", "shock", "sweat", "assustado"), facing: -1, encolher: 0.3 }, t, 0.95);
      smoke(out, t, HX - 2.2, 0.0, -2.5, 4, 1.2, 0.35);
      break;
    }
    case "voice": {
      const ox = HX + 0.95 - 0.2 * glide(u(T.chama, T.chama + 1.2));
      orb(ox, 1.25, -0.5, pop(T.voz));
      put(out, cam, rose, HX + 0.3, FLOOR, -0.3, { expr: ex(t, T.voz, "surprised", "relief", "olhosGrandes", "smile_closed"), facing: 1 }, t, 0.95);
      break;
    }
    case "dolls": {
      for (const [x, i] of [[-1.2, 0], [-0.55, 1], [0.55, 2]] as [number, number][])
        put(out, cam, doll, DX + x, 0.805, -1.0, { expr: ex(t, T.depois, "grin", "laugh", "grin"), seed: i } as FrontOpts, t, 0.36, { roll: 0.0001 });
      put(out, cam, rose, DX - 0.2, FLOOR, 0.0, { expr: ex(t, T.depois, "worried", "sad", "assustado"), encolher: 0.35 }, t, 0.95);
      break;
    }
    case "bully": {
      for (const [x, i] of [[-1.15, 0], [0.75, 1]] as [number, number][])
        put(out, cam, i ? shB : shA, DX + x, FLOOR, -0.05, { expr: ex(t, T.revive, "laugh", "grin", "laugh"), maos: i ? "boca" : "acenar" }, t, 1.0);
      put(out, cam, rose, DX - 0.25, FLOOR, 0.3, { expr: ex(t, T.revive, "chorando", "berreiro", "berreiro"), encolher: 0.45 + 0.3 * soluco(t, 1), blink: 0, maos: t > T.bullying ? "rosto" : "peito" }, t, 0.95);
      break;
    }
    case "letter": {
      put(out, cam, rose, QX, FLOOR, -0.5, { expr: ex(t, T.carta, "surprised", "marejado", "chorando", "smile_closed", "smile_closed"), maos: "segurar", encolher: t > T.escrita && t < T.bebe ? 0.25 * soluco(t, 1) : 0 }, t, 0.95);
      out.fx.push({ key: "letter", cw: 300, ch: 380, draw: letterDraw, x: QX + 0.02, y: 0.72, z: -0.38, w: 0.26, h: 0.33 });
      break;
    }
    case "eveline": {
      const pushed = t > PUSH, k = glide(u(PUSH, PUSH + 0.8)), fade = t > PUSH + 1.0;
      if (!fade) put(out, cam, eveline, CX - 0.05, FLOOR, -2.6 - 1.4 * k, { expr: pushed ? "shock" : ex(t, T.eveline, "grin", "laugh", "grin"), reach: pushed ? undefined : 1 }, t);
      if (pushed) smoke(out, t, CX - 0.05, 0.0, -3.6, 5, 0.9, 0.5 * (1 - u(PUSH + 0.8, PUSH + 1.8)));
      put(out, cam, rose, CX + 0.5, FLOOR, -1.2, { expr: pushed ? ex(t, PUSH, "relief", "surprised") : ex(t, T.eveline, "shock", "assustado", "sweat"), facing: -1, encolher: pushed ? 0 : 0.4 }, t, 0.95);
      if (t > T.michael2) orb(CX + 0.2 - 0.15 * k, 1.2, -1.9, pop(T.michael2));
      burst(out, "push", t - PUSH, CX + 0.05, 1.0, -2.3, 1.6, "#ffd870", 0.4);
      break;
    }
    case "crystal": {
      const k = 1 - u(GONE, GONE + 0.8);
      put(out, cam, rose, FX + 0.7, FLOOR, 0.6, { expr: t > GONE ? ex(t, GONE, "relief", "surprised") : ex(t, T.chega, "determined", "pensativo"), reach: 1 }, t, 0.95);
      hands(FX + 0.7, 0.6, k, 0.95);
      crystal(FX + 1.25, 0.6, 0.65, 0.3, 1 + 0.6 * (1 - k));
      if (t > GONE && k > 0) glow(out, "rgba(255,200,80,0.9)", FX + 0.7 + 0.55 * (1 - k), 0.55, 0.66, 0.4 * k, k);
      break;
    }
    case "miranda": {
      const k = pop(T.miranda);
      crystal(FX + 1.25, 0.6, 0.65, 0.3, 1.2);
      if (k > 0) put(out, cam, miranda, FX - 0.7, FLOOR, -0.7, { expr: ex(t, T.miranda, "grin", "piscadinha", "grin", "laugh"), maos: t > T.corpo ? "acenar" : undefined }, t, 1.05);
      if (t < T.miranda + 0.8) smoke(out, t, FX - 0.7, 0.0, -0.8, 5, 1.0, 0.5 * (1 - u(T.miranda, T.miranda + 0.8)));
      put(out, cam, rose, FX + 0.7, FLOOR, 0.6, { expr: ex(t, T.ai, "shock", "assustado", "sweat", "marejado"), facing: -1, encolher: 0.35 }, t, 0.95);
      break;
    }
    case "father": {
      const there = t > REVEAL;
      crystal(FX + 1.25, 0.6, 0.65, 0.3, 1.2);
      put(out, cam, miranda, FX - 0.7, FLOOR, -0.7, { expr: there ? ex(t, REVEAL, "shock", "stern") : ex(t, T.mostra, "grin", "stern") }, t, 1.05);
      put(out, cam, rose, FX + 0.7, FLOOR, 0.6, { expr: there ? ex(t, REVEAL, "olhosGrandes", "marejado") : ex(t, T.mostra, "surprised", "pensativo"), facing: -1 }, t, 0.95);
      if (!there) orb(FX - 0.15, 1.1 + 0.2 * u(T.mostra, REVEAL), 0.1, 1 + 0.5 * u(T.quem, REVEAL));
      else put(out, cam, ethan, FX - 0.15, FLOOR, 0.1, { expr: ex(t, REVEAL, "determined", "stern"), facing: -1, prop: "pistol" }, t);
      if (there) glow(out, "rgba(255,210,110,0.9)", FX - 0.15, 1.0, 0.0, 2.2 * (1 - u(REVEAL, REVEAL + 1.2)), 0.8);
      break;
    }
    case "fim": {
      const broke = t > SHATTER, fell = t > WIN;
      put(out, cam, ethan, FX - 0.15, FLOOR, 0.1, { expr: ex(t, T.ouve, "determined", "stern", "smile_closed", "relief"), facing: -1, prop: fell ? null : "pistol" }, t);
      if (fell) lie(out, cam, miranda, FX - 0.75, -0.9, t, 1.05, 1);
      else put(out, cam, miranda, FX - 0.7, FLOOR, -0.7, { expr: ex(t, T.ouve, "stern", "shock", "pained") }, t, 1.05);
      put(out, cam, rose, FX + 0.7, FLOOR, 0.6, { expr: ex(t, T.ouve, "determined", "determined", "feliz", "smile_closed"), reach: broke ? undefined : 1 }, t, 0.95);
      if (!broke) crystal(FX + 1.25, 0.6, 0.65, 0.3, 1.2);
      else { const k = u(SHATTER, SHATTER + 0.9);
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3;
          out.fx.push({ key: "shard", cw: 128, ch: 128, draw: shardDraw, x: FX + 1.25 + Math.cos(a) * 0.7 * k, y: Math.max(0.03, 0.6 + Math.sin(a) * 0.5 * k - 0.9 * k * k), z: 0.65 + 0.2 * Math.sin(a * 2) * k,
            w: 0.1, h: 0.1, rot: t * 4 + i }); } }
      hands(FX + 0.7, 0.6, broke ? clamp01((t - SHATTER) / 0.5) * 1.3 : 0, 0.95);
      burst(out, "shatter", t - SHATTER, FX + 1.25, 0.65, 0.7, 0.8, "#cfeeff", 0.45);
      burst(out, "win", t - WIN, FX - 0.7, 1.0, -0.6, 1.2, "#ffd870", 0.4);
      if (broke) glow(out, "rgba(255,200,90,0.8)", FX + 0.9, 0.8, 0.5, 1.2 + 0.4 * u(SHATTER, WIN), 0.35);
      break;
    }
    case "pride": {
      put(out, cam, ethan, FX - 0.15, FLOOR, 0.1, { expr: ex(t, T.diz, "smile_closed", "smile", "smile_closed", "feliz"), facing: 1, fala: t > T.nunca && t < T.game - 0.3 ? talk(t) : 0 }, t);
      put(out, cam, rose, FX + 0.7, FLOOR, 0.6, { expr: ex(t, T.diz, "marejado", "surprised", "chorando", "feliz"), facing: -1, encolher: t > T.orgulho ? 0.2 * soluco(t, 0.8) : 0,
        sinal: t > T.orgulho ? "coracao" : undefined, sinalT: pop(T.orgulho) }, t, 0.95);
      glow(out, "rgba(255,220,150,0.7)", FX + 0.35, 1.2, 0.0, 2.4, 0.5);
      break;
    }
    case "facts": {
      put(out, cam, rose, FX + 0.6, FLOOR, 1.5, { expr: "smile_closed" }, t, 0.95);
      break;
    }
    case "grave": {
      out.fx.push({ key: "grave", cw: 340, ch: 500, draw: graveDraw, x: WX - 0.45, y: 0.05 + 0.36, z: -2.3, w: 0.5, h: 0.72 });
      put(out, cam, rose, WX + 0.35, 0.05, -1.9, { expr: ex(t, T.visita, "olhaBaixo", "sad", "smile_closed", "determined"), facing: -1, maos: t > T.parte ? "peito" : undefined }, t, 0.95);
      break;
    }
    case "lesson": {
      out.fx.push({ key: "grave", cw: 340, ch: 500, draw: graveDraw, x: WX - 0.45, y: 0.05 + 0.36, z: -2.3, w: 0.5, h: 0.72 });
      put(out, cam, rose, WX + 0.35, 0.05, -1.9, { expr: ex(t, T.entrou, "pensativo", "smile_closed", "smile", "feliz"), maos: t > T.ouvido ? "peito" : undefined }, t, 0.95);
      hands(WX + 0.35, -1.9, 0.6, 0.95);
      if (t > T.saiu) orb(WX + 0.95, 1.3, -1.8, pop(T.saiu));
      break;
    }
    case "endq": {
      put(out, cam, rose, GX + 0.3, FLOOR, -1.2, { expr: ex(t, T.jogou, "smile", "piscadinha", "feliz"), maos: "acenar", sinal: t > T.sor ? "pergunta" : undefined, sinalT: pop(T.sor) }, t, 0.95);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

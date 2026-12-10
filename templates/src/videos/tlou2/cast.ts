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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, DEATH, SPARE, LEAVE, LETGO, LATE, glide, SUBT, Crowd, HX, CX, LX, DX, KX, QX, FX, WX, GX, TX, IX, VX } from "./story";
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



// ---------------- The Last of Us Part II cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Ellie, 19: olive jacket over a plaid-red shirt, jeans, backpack, longer auburn hair tied back
const ELLIE: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#4e5a36", manga: "#7a3a34", pants: "#3a4a6a", calca: "jeans", boots: "#5a3a24", hat: "rabo",
  hair: "#7a4228", mochila: "#5a5a3a", estampa: undefined, skin: "#f2d2b8", seed: 58 });
// Joel, older: the same teal shirt, grey hair and beard
const JOEL: Outfit = vestirDeJogo("sobrevivente", { jacket: "#2e5a64", aberta: "#8e9094", pants: "#3a4a6a", calca: "jeans", boots: "#3a2a1e", hat: "tufos",
  hair: "#8a8278", barba: "#8a8278", mochila: undefined, skin: "#ecc8a8", seed: 47 });
// Joel in her memory: a soft, pale version
const JOEL_M: Outfit = { ...JOEL, jacket: "#7aa0a8", aberta: "#d8dcdc", pants: "#8a9ab0", hair: "#c8c4bc", barba: "#c8c4bc" };
// Dina: blue jacket, brown hair tied back
const DINA: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#3a5a8a", manga: "#c8c0b0", pants: "#3a3a44", calca: "jeans", boots: "#4a3020", hat: "rabo",
  hair: "#3a2418", mochila: undefined, estampa: undefined, skin: "#d8b090", seed: 77 });
// Abby: strong, grey top, blonde braid; a villain until the sea
const ABBY: Outfit = vestirDeJogo("soldado", { jacket: "#7a7a76", colete: undefined, coldre: undefined, pants: "#4a4a3a", hat: "rabo", hair: "#d8c080",
  skin: "#f0d0b0", vilao: true, seed: 81 });
const ABBY_B: Outfit = { ...ABBY, vilao: false, jacket: "#a8a098", hair: "#c8b890", skin: "#e8d0c0" };
// Lev: a thin boy, shaved hair, the cult's beige clothes
const LEV: Outfit = { jacket: "#c8b48a", pants: "#8a7a5a", boots: "#4a3a2a", hat: "tufos", hair: "#2a2018", skin: "#c8a080", build: "kid", fofo: true, seed: 92 };
// the infected (grey-green, fungus plates, red eyes), the cult (hooded, beige) and the militia (dark uniform)
const INFECTED: Outfit = { jacket: "#4a5444", pants: "#3a4038", boots: "#1a1c18", hat: "espetado", hair: "#a8a070", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const SERAPH: Outfit = { jacket: "#b0a080", pants: "#8a7a5a", boots: "#3a2a1a", hat: "capuz", cap: "#9a8a6a", hair: "#3a2a1a", skin: "#d8b898", fofo: true, seed: 97, vilao: true };
const WLF: Outfit = vestirDeJogo("soldado", { jacket: "#3a4048", colete: "#2a3038", pants: "#2a3038", hat: "tufos", hair: "#1a1a20", skin: "#e0c0a8", vilao: true, seed: 33 });
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const ellie = W(1, ELLIE, "ellie"), joel = W(2, JOEL, "joel"), joelM = W(3, JOEL_M, "joelM"), dina = W(4, DINA, "dina"), abby = W(5, ABBY, "abby"),
  abbyB = W(6, ABBY_B, "abbyB"), lev = W(7, LEV, "lev"), inf = W(8, INFECTED, "inf"), seraph = W(9, SERAPH, "seraph"), wlf = W(10, WLF, "wlf");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  ellie: [...scare(DEATH, 0.2), ...scare(T.gravida, 0.12), ...scare(SPARE, 0.14), ...scare(T.dorme, 0.08), { t: LETGO, tipo: "pousa", forca: 0.14 },
    ...scare(T.dedos, 0.1), { t: LATE, tipo: "pousa", forca: 0.1 }, { t: T.qual, tipo: "pousa", forca: 0.1 }],
  joel: [...scare(T.infectados, 0.12)],
  abby: [{ t: T.vingar, tipo: "estica", forca: 0.18 }, { t: SPARE, tipo: "amassa", forca: 0.1 }],
  inf: [{ t: T.infectados, tipo: "estica", forca: 0.16 }],
  dina: [{ t: T.gravida, tipo: "estica", forca: 0.12 }, ...scare(LEAVE, 0.1)],
  lev: [{ t: SPARE, tipo: "estica", forca: 0.12 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { ellie: [DEATH, SPARE], abby: [T.vingar] };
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
/** a hand-drawn flame (k = drawing 0..2, so it flickers "on twos") */
const flameDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  const w = [0, 14, -10][k], tip = [30, 18, 40][k];
  const fl = (sc: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(150, 390);
    g.bezierCurveTo(150 - 120 * sc, 380, 150 - 110 * sc, 220, 150 + w * sc, tip + (1 - sc) * 220);
    g.bezierCurveTo(150 + 110 * sc, 220, 150 + 120 * sc, 380, 150, 390); g.closePath(); g.fill(); };
  fl(1, "#ff7a2a"); g.stroke(); fl(0.62, "#ffc23a"); fl(0.3, "#fff2b0");
};
/** Joel's acoustic guitar: wooden body, dark sound hole, long neck (in a 300x700 canvas, head at the top) */
const guitarDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#4a2a1a"; g.beginPath(); g.roundRect(118, 10, 64, 80, 12); g.fill(); g.stroke();                              // head
  g.fillStyle = "#6a3e22"; g.beginPath(); g.rect(130, 80, 40, 300); g.fill(); g.stroke();                                         // neck
  g.fillStyle = "#c8843a"; g.beginPath(); g.ellipse(150, 450, 100, 85, 0, 0, 7); g.fill(); g.stroke();                           // upper bout
  g.beginPath(); g.ellipse(150, 590, 130, 105, 0, 0, 7); g.fill(); g.stroke();                                                    // lower bout
  g.beginPath(); g.ellipse(150, 450, 98, 83, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(150, 520, 108, 60, 0, 0, 7); g.fill();  // join the bouts
  g.fillStyle = "#1e120c"; g.beginPath(); g.arc(150, 470, 34, 0, 7); g.fill();                                                    // sound hole
  g.fillStyle = "#3a2214"; g.beginPath(); g.roundRect(105, 610, 90, 22, 6); g.fill();                                              // bridge
  g.strokeStyle = "#e8e0c8"; g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const x = 138 + i * 5; g.beginPath(); g.moveTo(x, 70); g.lineTo(x, 620); g.stroke(); }
  g.fillStyle = "#e8b878"; g.beginPath(); g.ellipse(120, 560, 30, 14, -0.5, 0, 7); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1;
};
/** a sleeping baby wrapped in a blanket */
const babyDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.fillStyle = "#e8d8a8"; g.beginPath(); g.ellipse(150, 120, 135, 95, -0.15, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#f6dccb"; g.beginPath(); g.arc(95, 105, 52, 0, 7); g.fill(); g.lineWidth = 7; g.stroke();
  g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = "round";
  for (const x of [78, 112]) { g.beginPath(); g.arc(x, 102, 9, 0.2, Math.PI - 0.2); g.stroke(); }
  g.fillStyle = "#f2a0a8"; for (const x of [70, 120]) { g.beginPath(); g.arc(x, 120, 8, 0, 7); g.fill(); }
};
/** a white bandage on a hand (no wound) */
const bandDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8; g.fillStyle = "#f4f0e8";
  g.beginPath(); g.roundRect(20, 30, 160, 110, 40); g.fill(); g.stroke();
  g.strokeStyle = "#c8c0b4"; g.lineWidth = 5; for (const y of [60, 85, 110]) { g.beginPath(); g.moveTo(34, y); g.lineTo(166, y + 8); g.stroke(); }
};
/** a body lying on the ground (a fallen card, rolled flat-ish) */
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1, y = FLOOR, expr: Expr = "dazed") =>
  put(out, cam, who, x, y + 0.22 * sc, z, { mode: "stand", expr, blink: 1 }, t, sc, { roll: side * 1.48 });

/** subtitle index at time t: faces change with every subtitle (CLAUDE.md, kit comum 1) */
const subAt = (t: number) => { let i = 0; while (i < SUBT.length && SUBT[i] <= t + 0.05) i++; return i; };
/** expression for this subtitle: cycles through the list from the subtitle at `a` (never the same for 3 subtitles) */
const ex = (t: number, a: number, ...l: Expr[]): Expr => l[Math.max(0, subAt(t) - subAt(a)) % l.length];
/** weather in every scene (comum/clima.ts): a box of particles 1.5..5 m in front of the camera. Silent Hill: ash falls like snow */
const CLIMA: Record<Crowd, [Tipo, number]> = {
  guitar: ["poeira", 30], years: ["neve", 50], lie: ["poeira", 25], abby: ["neve", 60], father: ["poeira", 40], joel: ["poeira", 50], revenge: ["folhas", 25],
  seattle: ["chuva", 90], dina: ["poeira", 25], spared: ["poeira", 40], farm: ["folhas", 30], stay: ["folhas", 25], sea: ["petalas", 15], y2020: ["folhas", 20],
  sales: ["luzinhas", 30], home: ["poeira", 40], forgive: ["vagalumes", 40], late: ["folhas", 30], endq: ["poeira", 20],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  let tt = t;
  if (crowd === "joel" && t > T.morrer) tt = T.morrer + (t - T.morrer) * 0.35;     // the dust slows down when he dies
  if (crowd === "late" && t > T.tarde) tt = T.tarde + (t - T.tarde) * 0.4;         // the leaves slow down at "too late"
  if (n <= 0) return;
  FWD.crossVectors(UP, cam.right).normalize();
  const c = cam.pos.clone().addScaledVector(FWD, 3.2), sm = 2.4;
  for (const f of particulas(tipo, tt, { x: [c.x - sm, c.x + sm], y: [c.y - 2.2, c.y + 1.8], z: [c.z - sm, c.z + sm] }, n, 7)) out.fx.push(f as FxPlace);
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  WET = false;
  SNOW = ["years", "abby"].includes(s.crowd);
  WET = s.crowd === "seattle";
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  /** the guitar, standing (h = height, rot = lean) */
  const guitar = (x: number, y: number, z: number, h = 1.0, rot = 0.12) => out.fx.push({ key: "guitar", cw: 300, ch: 700, draw: guitarDraw, x, y, z, w: h * 0.43, h, rot });
  const baby = (x: number, y: number, z: number, h = 0.24) => out.fx.push({ key: "baby", cw: 300, ch: 240, draw: babyDraw, x, y, z, w: h * 1.25, h });
  switch (s.crowd) {
    case "guitar": {
      guitar(QX - 1.55, 0.5, -1.3);
      glow(out, "rgba(200,210,255,0.8)", QX - 1.0, 1.6, -1.5, 2.6, 0.3);
      break;
    }
    case "years": {
      put(out, cam, joel, FX + 0.55, FLOOR, 0.2, { expr: ex(t, T.quatro, "neutral", "olhaBaixo", "worried", "pensativo"), facing: -1, maos: "bolso" }, t);
      put(out, cam, ellie, FX - 0.7, FLOOR, 0.4, { expr: ex(t, T.quatro, "olhaLado", "annoyed", "emburrado", "annoyed"), facing: -1 }, t);
      break;
    }
    case "lie": {
      glow(out, "rgba(170,240,255,0.9)", LX + 2.1, 2.1, -2.0, 2.4, 0.5);
      put(out, cam, ellie, LX + 0.3, FLOOR, 0.2, { expr: ex(t, T.mas, "surprised", "shock", "marejado", "chorando"), maos: t > T.quase ? "rosto" : "peito",
        encolher: t > T.quase ? 0.3 + 0.2 * soluco(t, 0.8) : 0, blink: t > T.quase ? 0 : undefined }, t);
      break;
    }
    case "abby": {
      const back = u(T.infectados + 0.6, T.infectados + 1.4);
      put(out, cam, abby, FX + 0.3, FLOOR, 0.6, { expr: ex(t, T.umdia, "assustado", "sweat", "relief", "smile_closed", "neutral"), encolher: t < T.infectados ? 0.3 : 0 }, t);
      if (back < 1) for (const [x, z, i] of [[-1.5, -1.0, 0], [2.1, -1.4, 1], [1.0, -2.8, 2]] as V3[])
        put(out, cam, inf, FX + x, FLOOR, z - 2 * back, { expr: "zombie", facing: x < 0 ? 1 : -1, mode: "anda", phase: ph(0.9, i * 0.3), encolher: 0.35 }, t, 1.05);
      if (t > T.estranha) { const k = glide(u(T.estranha, T.infectados + 0.3));
        put(out, cam, joel, FX + 5 - 3.3 * k, FLOOR, 0.2, { expr: ex(t, T.estranha, "determined", "neutral", "smile_closed"), facing: -1, ...(k < 1 ? { mode: "anda", phase: ph(1.6) } : {}),
          prop: t < T.nome ? "pistol" : undefined }, t); }
      break;
    }
    case "father": {
      glow(out, "rgba(255,90,60,0.9)", CX - 0.1, 1.2, -4.4, 3.4, 0.45);
      put(out, cam, abby, CX - 0.1, FLOOR, -3.6, { expr: ex(t, T.filha, "stern", "olhaBaixo", "annoyed", "stern", "grin"), maos: t < T.vingar ? "peito" : undefined }, t);
      break;
    }
    case "joel": {
      const z = -6 + 4.2 * glide(u(T.chega, T.morrer));
      glow(out, "rgba(255,80,50,0.9)", CX, 1.2, -8.5, 3.0, 0.5);
      put(out, cam, abby, CX - 0.4, FLOOR, -8.2, { expr: "stern", facing: 1 }, t, 1.0, { op: 0.85 } as Partial<Place>);
      if (t < T.morrer) put(out, cam, ellie, CX + 0.2, FLOOR, z, { expr: ex(t, T.chega, "assustado", "shock"), mode: "anda", phase: ph(1.6) }, t);
      else put(out, cam, ellie, CX + 0.2, FLOOR, -1.8, { expr: "berreiro", blink: 0, encolher: 0.4 + 0.3 * soluco(t, 1), maos: "rosto" }, t);
      break;
    }
    case "revenge": {
      const k = u(T.larga, T.dina);
      put(out, cam, ellie, TX - 0.6, FLOOR, -4 + 3 * k, { expr: ex(t, T.larga, "determined", "annoyed", "determined", "stern"), ...(k < 1 ? { mode: "anda", phase: ph(1.1) } : {}) }, t);
      put(out, cam, dina, TX + 0.35, FLOOR, -4.3 + 3 * k, { expr: ex(t, T.larga, "worried", "neutral", "smile_closed", "worried"), ...(k < 1 ? { mode: "anda", phase: ph(1.2, 0.4) } : {}) }, t);
      break;
    }
    case "seattle": {
      for (const [x, z, i] of [[-2.4, -7, 0], [-1.6, -9.5, 1]] as V3[]) put(out, cam, seraph, IX + x, FLOOR, z, { expr: "stern", facing: 1, mode: "anda", phase: ph(0.8, i * 0.5) }, t);
      for (const [x, z, i] of [[2.0, -6, 0], [2.6, -8.5, 1]] as V3[]) put(out, cam, wlf, IX + x, FLOOR, z, { expr: "stern", facing: -1, prop: "pistol" }, t);
      put(out, cam, ellie, IX - 0.6, FLOOR, 0.6, { expr: ex(t, T.seattle, "determined", "sweat", "assustado", "determined"), encolher: 0.15 }, t);
      put(out, cam, dina, IX + 0.4, FLOOR, 0.3, { expr: ex(t, T.seattle, "worried", "assustado", "worried"), facing: -1 }, t);
      break;
    }
    case "dina": {
      put(out, cam, ellie, KX - 0.5, FLOOR, 0.4, { expr: ex(t, T.meio, "neutral", "surprised", "olhosGrandes", "smile"), facing: 1, maos: t > T.gravida + 0.4 ? "boca" : undefined }, t);
      put(out, cam, dina, KX + 0.4, FLOOR, 0.2, { expr: ex(t, T.meio, "shy", "smile_closed", "love"), facing: -1, maos: "peito",
        sinal: t > T.gravida ? "coracao" : undefined, sinalT: pop(T.gravida) }, t);
      break;
    }
    case "spared": {
      if (t < T.perde) put(out, cam, ellie, KX - 0.2, FLOOR, 0.3, { expr: ex(t, T.mata, "annoyed", "stern"), prop: "pistol", facing: 1 }, t);
      else lie(out, cam, ellie, KX + 1.3, 0.7, t, 1, 1, FLOOR, ex(t, T.perde, "pained", "dazed", "marejado") as Expr);
      put(out, cam, abby, KX + 0.7, FLOOR, -0.6, { expr: ex(t, T.mata, "annoyed", "stern", "stern", "olhaBaixo"), facing: -1, reach: t > T.fim ? 1 : undefined }, t);
      if (t > T.fim - 0.3) put(out, cam, lev, KX + 1.55, FLOOR, -0.9, { expr: ex(t, T.fim, "worried", "determined"), reach: -1 }, t);
      break;
    }
    case "farm": {
      put(out, cam, dina, VX - 0.5, FLOOR, 0.2, { expr: ex(t, T.meses, "smile", "smile_closed", "love", "smile"), maos: "segurar" }, t);
      baby(VX - 0.22, 0.68, 0.3);
      put(out, cam, ellie, VX + 0.6, FLOOR, 0.0, { expr: ex(t, T.meses, "smile_closed", "smile", "pensativo", "olhaLado"), facing: -1 }, t);
      break;
    }
    case "stay": {
      put(out, cam, dina, VX - 0.5, FLOOR, 0.2, { expr: ex(t, T.dorme, "worried", "marejado", "chorando", "chorando"), reach: t > T.pede && t < T.vai ? 1 : undefined,
        blink: t > T.vai ? 0 : undefined, encolher: t > T.vai ? 0.3 + 0.2 * soluco(t, 0.8) : 0 }, t);
      if (t < T.vai) put(out, cam, ellie, VX + 0.6, FLOOR, 0.0, { expr: ex(t, T.dorme, "sleepy", "sweat", "olhaBaixo", "marejado"), facing: -1 }, t);
      else { const k = u(T.vai, T.mar); put(out, cam, ellie, VX + 0.6, FLOOR, -0.4 - 3.4 * k, { back: true, mode: "anda", phase: ph(0.9) }, t); }
      break;
    }
    case "sea": {
      lie(out, cam, abbyB, WX + 1.6, -0.25, t, 1, 1, FLOOR, "dazed");
      put(out, cam, ellie, WX + 0.2, FLOOR, 0.3, { expr: ex(t, T.mar, "annoyed", "annoyed", "marejado", "chorando", "berreiro"), blink: t > T.lembra ? 0 : undefined,
        encolher: t > T.solta ? 0.35 + 0.3 * soluco(t, 1) : 0, maos: t > T.solta ? "rosto" : undefined }, t);
      if (t > T.lembra - 0.2) { const k = clamp01((t - T.lembra + 0.2) / 0.6);
        glow(out, "rgba(255,240,210,0.9)", WX + 1.8, 1.0, -1.05, 2.6 * k, 0.6);
        put(out, cam, joelM, WX + 1.8, FLOOR, -1.0, { expr: ex(t, T.lembra, "smile_closed", "smile") }, t, 1, { op: 0.75 * k } as Partial<Place>); }
      break;
    }
    case "y2020": {
      const k = u(T.tlou, T.vendeu);
      put(out, cam, ellie, TX - 0.1, FLOOR, -2 - 5 * k, { back: true, mode: "anda", phase: ph(0.9) }, t);
      break;
    }
    case "sales": {
      put(out, cam, ellie, GX + 0.3, FLOOR, -1.2, { expr: ex(t, T.vendeu, "olhosGrandes", "estrelas", "feliz", "smile"), maos: "segurar",
        sinal: t > T.milhoes ? "brilho" : undefined, sinalT: pop(T.milhoes) }, t);
      guitar(GX + 0.5, 0.6, -1.08, 0.8, 1.25);
      break;
    }
    case "home": {
      const holding = t > T.tenta;
      if (!holding) guitar(QX - 1.55, 0.5, -1.3);
      put(out, cam, ellie, QX - 0.4, FLOOR, -0.5, { expr: ex(t, T.volta, "olhaBaixo", "marejado", "pensativo", "marejado", "chorando"), maos: holding ? "segurar" : "peito",
        blink: t > T.dedos ? 0 : undefined, encolher: t > T.luta ? 0.2 + 0.2 * soluco(t, 0.7) : 0 }, t);
      if (holding) guitar(QX - 0.2, 0.6, -0.38, 0.8, 1.25);
      if (t > T.dedos) out.fx.push({ key: "band", cw: 200, ch: 170, draw: bandDraw, x: QX - 0.08, y: 0.68, z: -0.33, w: 0.1, h: 0.085 });
      break;
    }
    case "forgive": {
      glow(out, "rgba(255,200,120,0.9)", FX, 2.2, -0.6, 2.8, 0.45);
      put(out, cam, ellie, FX - 0.5, FLOOR, 0.4, { expr: ex(t, T.noite, "olhaBaixo", "pensativo", "marejado", "marejado"), facing: 1, maos: t > T.quero ? "peito" : undefined }, t);
      put(out, cam, joel, FX + 0.55, FLOOR, 0.2, { expr: ex(t, T.noite, "neutral", "olhaBaixo", "surprised", "marejado", "smile_closed"), facing: -1,
        sinal: t > T.perdoar ? "coracao" : undefined, sinalT: pop(T.perdoar) }, t);
      break;
    }
    case "late": {
      guitar(VX + 0.9, 0.5, 0.2, 1.0, -0.18);
      const k = u(T.ia, T.qual);
      if (t < T.ia + 0.6) put(out, cam, ellie, VX - 0.2, FLOOR, 0.0, { expr: "marejado", facing: 1 }, t);
      else put(out, cam, ellie, VX - 0.2, FLOOR, -0.2 - 3.4 * k, { back: true, mode: "anda", phase: ph(0.8) }, t);
      break;
    }
    case "endq": {
      put(out, cam, ellie, GX + 0.3, FLOOR, -1.2, { expr: ex(t, T.qual, "smile", "piscadinha"), maos: "acenar", sinal: "pergunta", sinalT: pop(T.qual + 0.2) }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, CRASH, SAVE, NAME, KILL, MISSILE, BLAST, glide, SUBT, Crowd, HX, CX, LX, KX, TX, NX, STX, HPX, PAD, WRECK } from "./story";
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



// ---------------- Resident Evil Survivor cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Ark Thompson: dark brown leather jacket open over a white T-shirt, jeans, short spiky brown hair
const ARK: Outfit = vestirDeJogo("agente", { jacket: "#4a2e1e", aberta: "#eeeae2", pants: "#33405a", calca: "jeans", boots: "#2a1e16", hat: "espetado", hair: "#6a4a2a",
  mochila: undefined, skin: "#ecc8a8", seed: 44 });
// Andy Holland: a hurt survivor, torn green work shirt, tired
const ANDY: Outfit = vestirDeJogo("sobrevivente", { jacket: "#4a5a3a", aberta: undefined, pants: "#3a3630", boots: "#2a2420", hat: "tufos", hair: "#3a2a1e",
  barba: "#3a2a1e", mochila: undefined, skin: "#e8c0a0", seed: 52 });
// Lott Klein: a boy in a blue shirt and shorts-coloured trousers, brown hair
const LOTT: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#3a6aa8", manga: "#3a6aa8", pants: "#6a5a40", boots: "#3a2a1e", hat: "tufos", hair: "#6a4224",
  mochila: undefined, estampa: undefined, skin: "#f2d2b8", build: "kid", seed: 59 });
// Lily Klein: a little girl, pink dress, blond hair in a ponytail
const LILY: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#e88aa8", manga: "#f4e8ec", pants: "#f4e8ec", saia: "#e88aa8", boots: "#8a3a4a", hat: "rabo",
  hair: "#d8b060", mochila: undefined, estampa: undefined, skin: "#f6dcc4", build: "kid", seed: 61 });
// Vincent Goldman: dark suit, slicked hair, glasses, a villain
const VINC: Outfit = { jacket: "#2a2a34", pants: "#24242c", boots: "#141418", hat: "tufos", hair: "#2a2420", skin: "#eed4bc", fofo: true, seed: 74, vilao: true,
  gravata: "#6a1a24", glasses: "#241726", gola: "#f2f0ea", golaForma: "camisa" } as Outfit;
// the Tyrant Hypnos: huge, pale grey skin, a long dark coat, red eyes
const TYRANT: Outfit = { jacket: "#2e3038", pants: "#26282e", boots: "#141418", hat: "espetado", hair: "#a8acb4", skin: "#b4b8c0", fofo: true, seed: 88, vilao: true,
  olhos: "#ff2a1e", capa: "#2a2c34" } as Outfit;
// the Hunter: a green clawed creature (no gore), red eyes
const HUNTER: Outfit = { jacket: "#3a6a3a", pants: "#2e5a30", boots: "#24401e", hat: "espetado", hair: "#2a4a2a", skin: "#5a8a4a", fofo: true, seed: 91, vilao: true, olhos: "#ff2a1e" };
// the townspeople, turned: grey-green, red eyes
const ZOMB: Outfit = { jacket: "#3a3a48", pants: "#2a2a34", boots: "#1a1a20", hat: "espetado", hair: "#6a6050", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const ZOMB2: Outfit = { ...ZOMB, jacket: "#6a2a3a", hat: "long", hair: "#4a3020", seed: 96 };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const ark = W(1, ARK, "ark"), andy = W(2, ANDY, "andy"), lott = W(3, LOTT, "lott"), lily = W(4, LILY, "lily"), vinc = W(5, VINC, "vinc"),
  tyrant = W(6, TYRANT, "tyrant"), hunter = W(7, HUNTER, "hunter"), zomb = W(8, ZOMB, "zomb"), zomb2 = W(9, ZOMB2, "zomb2");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  ark: [{ t: T.sai, tipo: "pousa", forca: 0.1 }, ...scare(T.vincent, 0.14), ...scare(SAVE, 0.12), ...scare(NAME, 0.16), ...scare(KILL, 0.14), ...scare(MISSILE, 0.12)],
  andy: [{ t: T.vincent, tipo: "estica", forca: 0.14 }],
  lott: [...scare(SAVE, 0.16), { t: T.naoe, tipo: "estica", forca: 0.1 }],
  lily: [{ t: T.esperaram, tipo: "pousa", forca: 0.12 }],
  vinc: [{ t: T.verdade, tipo: "estica", forca: 0.1 }, { t: KILL - 0.4, tipo: "amassa", forca: 0.16 }],
  tyrant: [{ t: T.tyrant, tipo: "estica", forca: 0.16 }, { t: T.pula, tipo: "estica", forca: 0.22 }],
  hunter: [{ t: T.atras + 0.3, tipo: "estica", forca: 0.18 }],
  zomb: [{ t: T.zumbi, tipo: "estica", forca: 0.16 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { ark: [T.vincent, NAME, KILL], lott: [SAVE] };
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
/** a smoke puff (grey, soft) */
const smokeDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(70,70,80,0.75)"); gr.addColorStop(0.6, "rgba(60,60,70,0.4)"); gr.addColorStop(1, "rgba(60,60,70,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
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
  crash: ["poeira", 50], city: ["chuva", 50], andy: ["chuva", 40], believe: ["chuva", 40], kids: ["bolhas", 18], house: ["poeira", 20], factory: ["poeira", 40],
  truth: ["poeira", 25], detective: ["luzinhas", 20], destruct: ["poeira", 50], vincent: ["poeira", 30], y2000: ["luzinhas", 20], station: ["poeira", 20],
  tyrant: ["petalas", 10], dawn: ["neve", 40], echo: ["poeira", 40], away: ["petalas", 15], endq: ["petalas", 15],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  let tt = t;
  if (crowd === "dawn" && t > BLAST) tt = BLAST + (t - BLAST) * 0.4;   // the ash slows down after the blast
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
  WET = ["city", "andy", "believe"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const reticle = (col: string, x: number, y: number, z: number, w: number, rot = 0) => out.fx.push({ key: `ret|${col}`, cw: 400, ch: 400, draw: reticleDraw(col), x, y, z, w, h: w, rot });
  /** smoke puffs climbing from the wreck, looping */
  const smoke = () => { for (let i = 0; i < 6; i++) { const k = ((t * 0.22 + i / 6) % 1);
    out.fx.push({ key: "smoke", cw: 256, ch: 256, draw: smokeDraw, x: WRECK[0] + 0.6 * Math.sin(i * 2.1) + 1.4 * k, y: 1.6 + 7 * k, z: WRECK[2] + 0.5, w: 2 + 4 * k, h: 2 + 4 * k, soft: true, op: 0.8 * (1 - k) } as FxPlace); } };
  const PY = PAD[1];
  switch (s.crowd) {
    case "crash": {
      burst(out, "crash", t - CRASH, WRECK[0], 1.2, WRECK[2] + 1.5, 4.5, "#ffa040", 0.7);
      if (t > CRASH) smoke();
      if (t > 2.4) { const k = u(2.4, T.sai);
        put(out, cam, ark, TX - 0.6, FLOOR, -15.2 + 2.7 * glide(k), { expr: ex(t, 2.8, "assustado", "olhaLado", "pensativo", "olhosGrandes"),
          ...(k < 1 ? { mode: "anda", phase: ph(1.1) } : {}), encolher: k < 1 ? 0.3 : 0.1 }, t); }
      break;
    }
    case "city": {
      if (t < T.inteira) put(out, cam, ark, TX - 0.3, FLOOR, -36 - 3 * u(T.logo, T.inteira), { expr: "neutral", mode: "anda", phase: ph(1.0), back: true }, t);
      const k = u(T.logo, T.primeiro);
      ([[-1.2, -58, 0, zomb], [0.5, -60, 1, zomb2], [1.6, -57, 2, zomb], [-0.2, -63, 3, zomb2], [2.4, -64, 4, zomb]] as [number, number, number, Who][]).forEach(([x, z, i, w]) =>
        put(out, cam, w, TX + x, FLOOR, z + 6 * k, { expr: "zombie", mode: "anda", phase: ph(0.9, i * 0.3), encolher: 0.35, facing: x < 0 ? 1 : -1 }, t));
      break;
    }
    case "andy":
    case "believe": {
      const b = s.crowd === "believe";
      put(out, cam, andy, TX + 0.6, FLOOR, -30, { expr: b ? "emburrado" : ex(t, T.primeiro, "worried", "annoyed", "emburrado", "annoyed", "stern"), facing: -1,
        reach: !b && t > T.diz ? -1 : undefined }, t);
      put(out, cam, ark, TX - 0.7, FLOOR, -30, { expr: b ? ex(t, T.sem, "marejado", "olhaBaixo") : ex(t, T.primeiro, "neutral", "surprised", "sweat", "olhosGrandes", "assustado"),
        facing: 1, maos: b ? "peito" : undefined, encolher: b ? 0.25 : 0, blink: b ? 0 : undefined }, t);
      break;
    }
    case "kids": {
      const run = t > T.fogem - 0.3, k = u(T.fogem - 0.3, T.fica);
      put(out, cam, lott, NX + 1.9, FLOOR, -3 - 9 * k, { expr: run ? "assustado" : ex(t, T.depois, "worried", "emburrado", "stern"), ...(run ? { mode: "anda", phase: ph(2.0), back: true } : { facing: 1 }) }, t);
      put(out, cam, lily, NX + 2.7, FLOOR, -3 - 9 * k, { expr: run ? "assustado" : ex(t, T.depois, "assustado", "worried", "marejado"), ...(run ? { mode: "anda", phase: ph(2.0, 0.5), back: true } : { facing: -1, encolher: 0.3 }) }, t);
      if (t > T.confiam) put(out, cam, ark, NX - 2.0, FLOOR, -1, { expr: "worried", facing: 1, maos: "acenar" }, t);
      break;
    }
    case "house": {
      const go = t > T.sozinho, k = u(T.sozinho, T.atras);
      put(out, cam, lily, LX - 0.7, FLOOR, -1.6, { expr: go ? ex(t, T.sozinho, "worried", "marejado") : ex(t, T.fica, "marejado", "olhaBaixo"), facing: go ? 1 : 0, maos: go ? "acenar" : "peito", blink: go ? undefined : 0 }, t);
      if (go) put(out, cam, lott, LX + 0.2 + 1.6 * k, FLOOR, -0.6, { expr: ex(t, T.sozinho, "determined", "stern", "determined"), mode: "anda", phase: ph(1.2) }, t);
      break;
    }
    case "factory": {
      const hit = t > SAVE, down = t > SAVE + 0.15;
      put(out, cam, ark, KX - 1.4, FLOOR, 0.3, { expr: hit ? ex(t, SAVE, "determined", "relief") : "stern", prop: hit && t > T.monstro ? undefined : "pistol", facing: 1 }, t);
      put(out, cam, lott, KX - 0.1, FLOOR, -0.6, { expr: hit ? "relief" : "assustado", encolher: hit ? 0.1 : 0.35, facing: hit ? -1 : 1, blink: hit ? undefined : 0 }, t);
      if (!down) put(out, cam, hunter, KX + 1.3, FLOOR, -1.6, { expr: "zombie", facing: -1, reach: -1, encolher: 0.2 }, t, 1.15);
      else lie(out, cam, hunter, KX + 1.9, -1.6, t, 1.15, -1, FLOOR, "dazed");
      burst(out, "save", t - SAVE, KX + 1.3, 1.2, -1.5, 2.4, "#ffe070", 0.5);
      break;
    }
    case "truth":
    case "detective": {
      const d = s.crowd === "detective";
      put(out, cam, lott, KX + 0.4, FLOOR, -0.4, { expr: d ? ex(t, T.detetive, "smile", "smile_closed", "smile") : ex(t, T.conta, "worried", "determined", "stern", "smile"), facing: -1 }, t);
      put(out, cam, ark, KX - 0.6, FLOOR, -0.4, { expr: d ? ex(t, T.detetive, "relief", "smile_closed", "smile") : t > 43.7 ? "olhosGrandes" : ex(t, T.conta, "pensativo", "surprised"),
        facing: 1, maos: d && t > T.leon - 0.3 ? "nuca" : undefined, sinal: !d && t > 43.7 ? "exclamacao" : undefined, sinalT: pop(43.8) }, t);
      break;
    }
    case "destruct": {
      const k = u(T.auto, T.caminho);
      put(out, cam, lott, CX + 0.4, FLOOR, -3 - 6 * k, { expr: "assustado", mode: "anda", phase: ph(2.2), back: true }, t);
      put(out, cam, ark, CX - 0.6, FLOOR, -1.0, { expr: ex(t, T.auto, "assustado", "sweat", "determined"), facing: 0, maos: "acenar" }, t);
      break;
    }
    case "vincent": {
      const dead = t > KILL + 0.1, ty = t > KILL - 0.6;
      put(out, cam, ark, HX - 1.0, FLOOR, 0, { expr: ex(t, T.caminho, "stern", "surprised", "assustado", "determined"), prop: "pistol", facing: 1 }, t);
      if (!dead) put(out, cam, vinc, HX + 0.6, FLOOR, -1.6, { expr: t > KILL - 0.5 ? "assustado" : ex(t, T.caminho, "grin", "stern", "laugh", "grin"), facing: -1 }, t);
      if (ty) put(out, cam, tyrant, HX + 1.6, FLOOR, -3.0, { expr: "zombie", facing: -1, encolher: 0.1 }, t, 1.45);
      burst(out, "kill", t - KILL, HX + 0.8, 1.2, -1.8, 3, "#ffffff", 0.5);
      break;
    }
    case "y2000": {
      const walk = t > T.primeira && t < T.anos, k = u(T.primeira, T.anos);
      put(out, cam, ark, STX - 0.3 + (walk ? 0.6 * k : 0), FLOOR, -0.3, { expr: ex(t, T.re, "determined", "stern", "piscadinha", "determined"), prop: "pistol", facing: 1,
        ...(walk ? { mode: "anda", phase: ph(1.2) } : {}) }, t);
      if (t > T.anos) reticle("#6aff7a", STX + 0.9, 1.1, -0.6, 0.6, 0);
      break;
    }
    case "station": {
      put(out, cam, ark, STX - 0.6, FLOOR, 0, { expr: ex(t, T.estacao, "relief", "smile", "love"), facing: 1, maos: "acenar" }, t);
      put(out, cam, lott, STX + 1.0, FLOOR, -0.3, { expr: ex(t, T.estacao, "estrelas", "smile", "feliz"), facing: -1, maos: "acenar", pulo: q(Math.max(0, Math.sin((t - T.estacao) * 9)) * 0.15, 15) }, t);
      put(out, cam, lily, STX + 1.8, FLOOR, -0.3, { expr: ex(t, T.estacao, "feliz", "love", "smile"), facing: -1, maos: "acenar", sinal: "coracao", sinalT: pop(T.esperaram) }, t);
      break;
    }
    case "tyrant": {
      const jump = t > T.pula, gone = t > MISSILE + 0.5, k = u(T.pula - 0.1, T.pula + 0.35);
      put(out, cam, ark, HPX - 1.6, PY, 1.4, { expr: ex(t, T.heliponto, "assustado", "determined", "stern", "determined"), prop: "pistol", facing: 1 }, t);
      put(out, cam, lott, HPX + 1.5, PY, -0.6, { expr: gone ? "relief" : "assustado", facing: -1, encolher: gone ? 0 : 0.3 }, t);
      put(out, cam, lily, HPX + 2.3, PY, -0.6, { expr: gone ? "relief" : "marejado", facing: -1, encolher: gone ? 0 : 0.35, blink: gone ? undefined : 0 }, t);
      if (t > T.volta - 0.2 && !gone) put(out, cam, tyrant, jump ? HPX + 3.4 - 3.0 * k : HPX + 3.6, PY + (jump ? 2.1 * Math.sin(k * Math.PI / 2) + 0.5 * Math.sin(k * Math.PI) : 0),
        jump ? -3.0 - 1.0 * k : -3.0, { expr: "zombie", facing: -1, reach: -1 }, t, 1.4);
      burst(out, "m1", t - MISSILE, HPX + 0.4, PY + 3.4, -4, 3.4, "#ffb050", 0.6);
      burst(out, "m2", t - MISSILE - 0.4, HPX + 0.9, PY + 3.0, -4.2, 4, "#ff8030", 0.6);
      break;
    }
    case "dawn": {
      const k = u(T.amanhecer, T.tres - 0.1);
      if (t < T.tres) for (const [w, x, o] of [[ark, -0.9, 0], [lott, 0, 0.3], [lily, 0.8, 0.6]] as [Who, number, number][])
        put(out, cam, w, HPX + x, PY, 2.4 - 3.2 * k, { expr: "relief", mode: "anda", phase: ph(1.3, o), back: true }, t);
      if (t > BLAST) { burst(out, "island", t - BLAST, HPX + 60, 30, -258, 90, "#ffa040", 1.2);
        glow(out, "rgba(255,140,50,0.9)", HPX + 60, 25, -255, 120 * (0.85 + 0.15 * Math.sin(t * 9)), 0.7); }
      break;
    }
    case "echo": smoke(); break;
    case "away": break;
    case "endq": {
      put(out, cam, ark, HPX - 1.4, PY, 0.4, { expr: ex(t, T.qual, "smile", "piscadinha"), facing: 1, maos: "acenar" }, t);
      put(out, cam, lott, HPX - 0.4, PY, 0.4, { expr: ex(t, T.qual, "smile_closed", "feliz"), facing: -1, sinal: "pergunta", sinalT: pop(T.qual + 0.2) }, t);
      put(out, cam, lily, HPX + 0.4, PY, 0.4, { expr: ex(t, T.qual, "feliz", "smile"), facing: -1, maos: "acenar" }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

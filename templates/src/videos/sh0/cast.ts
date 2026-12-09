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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, SWERVE, FIGHT, JOIN, SEAL, glide, SUBT, Crowd, HX, CX, LX, DX, KX, QX, FX, WX, GX, TX, truckAt, seatOf } from "./story";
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



// ---------------- Silent Hill: Origins cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Travis Grady: trucker, brown leather jacket over a light T-shirt, jeans, short brown hair
const TRAVIS: Outfit = vestirDeJogo("sobrevivente", { jacket: "#5a3420", aberta: "#d8d2c4", pants: "#3a4a6a", calca: "jeans", boots: "#2a2420", hat: "hair",
  hair: "#5a3e2a", barba: undefined, mochila: undefined, skin: "#f2d4b8", seed: 52 });
// Travis as a little boy: a plain T-shirt, jeans, the same hair
const TRAVIS_KID: Outfit = { jacket: "#c8c2b4", pants: "#3a4a6a", boots: "#2a2420", hat: "hair", hair: "#5a3e2a", skin: "#f2d4b8", build: "kid", fofo: true, seed: 52 };
// Alessa's spirit: a little girl, long black hair, navy dress
const ALESSA: Outfit = { jacket: "#2a3050", pants: "#2a3050", dress: "#2a3050", boots: "#1a1a22", hat: "long", hair: "#141218", skin: "#f4e8e4", build: "kid", fofo: true, seed: 64 };
// Alessa burnt: all wrapped in white bandages (no wound shown)
const ALESSA_B: Outfit = { jacket: "#ece8e0", pants: "#ece8e0", dress: "#ece8e0", boots: "#d8d4cc", hat: "capuz", cap: "#ece8e0", hair: "#ece8e0", skin: "#f0ece4",
  build: "kid", fofo: true, seed: 65 };
// Dahlia: older woman, long dark dress, grey hair tied up, villain
const DAHLIA: Outfit = { jacket: "#2a1e2a", pants: "#2a1e2a", dress: "#2a1e2a", boots: "#100c10", hat: "bob", hair: "#a8a4a0", skin: "#ecdcd0", gola: "#4a3a4a",
  golaForma: "redonda", fofo: true, seed: 73, vilao: true };
// Kaufmann: doctor's white coat, dark trousers and tie, slicked dark hair, villain
const KAUFMANN: Outfit = { jacket: "#ecece8", aberta: "#6a7a8a", pants: "#2e2e34", boots: "#141418", hat: "hair", hair: "#2a2420", skin: "#ecd0b8", gravata: "#6a2a2a",
  fofo: true, seed: 75, vilao: true };
// the Butcher: big, rust-stained apron, a grey metal mask, red eyes
const BUTCHER: Outfit = { jacket: "#6a4a3a", pants: "#3a2e2a", boots: "#1a1410", hat: "capuz", cap: "#6e6e76", hair: "#6e6e76", skin: "#7a7a82", fofo: true, seed: 91,
  vilao: true, olhos: "#ff2a1e" };
// the town's monsters: grey shapes with red eyes
const SHADE: Outfit = { jacket: "#3a3840", pants: "#3a3840", boots: "#1a1820", hat: "espetado", hair: "#2a2830", skin: "#5a5862", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
// the mother's and the father's monster shapes: tall, grey, red eyes (no blood)
const MOM_M: Outfit = { jacket: "#4a4650", pants: "#4a4650", dress: "#4a4650", boots: "#1a1820", hat: "long", hair: "#2a2630", skin: "#6e6a78", fofo: true, seed: 83,
  vilao: true, olhos: "#ff2a1e" };
const DAD_M: Outfit = { jacket: "#44464e", pants: "#34363e", boots: "#1a1820", hat: "hair", hair: "#2a2830", skin: "#6a6e78", fofo: true, seed: 84, vilao: true, olhos: "#ff2a1e" };
// the demon: black, spiky, red eyes, huge
const DEMON: Outfit = { jacket: "#120e14", pants: "#120e14", boots: "#0a080c", hat: "espetado", hair: "#120e14", skin: "#2a2026", fofo: true, seed: 96, vilao: true, olhos: "#ff2a1e" };
// Harry Mason: olive jacket over a light shirt, jeans, brown hair; his wife: plum sweater, dark bob
const HARRY: Outfit = vestirDeJogo("sobrevivente", { jacket: "#4e5a3a", aberta: "#e0d8c8", pants: "#3a4a6a", calca: "jeans", boots: "#2a2420", hat: "hair",
  hair: "#7a5a3a", barba: undefined, mochila: undefined, skin: "#f2d4b8", seed: 41 });
const WIFE: Outfit = { jacket: "#7a4a6a", pants: "#3a3440", boots: "#2a2024", hat: "bob", hair: "#3a2a20", skin: "#f4dcc8", gola: "#e8e0d8", golaForma: "redonda", fofo: true, seed: 43 };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const travis = W(1, TRAVIS, "travis"), kid = W(2, TRAVIS_KID, "kid"), alessa = W(3, ALESSA, "alessa"), alessaB = W(4, ALESSA_B, "alessaB"), dahlia = W(5, DAHLIA, "dahlia"),
  kauf = W(6, KAUFMANN, "kauf"), butcher = W(7, BUTCHER, "butcher"), shade = W(8, SHADE, "shade"), momM = W(9, MOM_M, "momM"), dadM = W(10, DAD_M, "dadM"),
  demon = W(11, DEMON, "demon"), harry = W(12, HARRY, "harry"), wife = W(13, WIFE, "wife");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  travis: [...scare(SWERVE, 0.18), ...scare(T.queimada), ...scare(T.monstros, 0.18), ...scare(T.mostra, 0.12), ...scare(FIGHT, 0.14),
    { t: JOIN, tipo: "estica", forca: 0.16 }, { t: SEAL, tipo: "estica", forca: 0.22 }, ...scare(T.semana, 0.14), { t: T.qual, tipo: "pousa", forca: 0.1 }],
  kid: [...scare(T.mae, 0.2)],
  momM: [{ t: T.mae, tipo: "estica", forca: 0.2 }, { t: FIGHT, tipo: "estica", forca: 0.18 }],
  dadM: [{ t: FIGHT, tipo: "estica", forca: 0.18 }],
  butcher: [{ t: T.monstros, tipo: "estica", forca: 0.18 }],
  dahlia: [{ t: T.queriam, tipo: "estica", forca: 0.12 }],
  demon: [{ t: T.hora + 0.3, tipo: "estica", forca: 0.2 }],
  alessa: [{ t: T.bebe, tipo: "pousa", forca: 0.12 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { travis: [SWERVE, T.queimada, T.monstros, FIGHT] };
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
/** the Flauros: a golden pyramid with glowing lines (no logo) */
const pyramidDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#d8a83a"; g.beginPath(); g.moveTo(150, 20); g.lineTo(280, 270); g.lineTo(150, 230); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f0c85a"; g.beginPath(); g.moveTo(150, 20); g.lineTo(20, 270); g.lineTo(150, 230); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#fff4c0"; g.lineWidth = 6; g.lineCap = "round";
  for (const [a, b, c, d] of [[150, 70, 150, 200], [95, 170, 150, 140], [205, 170, 150, 140], [70, 230, 120, 215]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
};
/** one piece of the Flauros (a small golden triangle) */
const pieceDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8; g.fillStyle = "#e8b84a";
  g.beginPath(); g.moveTo(64, 10); g.lineTo(118, 112); g.lineTo(10, 112); g.closePath(); g.fill(); g.stroke();
};
/** a sleeping baby wrapped in a white blanket */
const babyDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.fillStyle = "#f6f2ea"; g.beginPath(); g.ellipse(150, 120, 135, 95, -0.15, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#f6dccb"; g.beginPath(); g.arc(95, 105, 52, 0, 7); g.fill(); g.lineWidth = 7; g.stroke();
  g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = "round";
  for (const x of [78, 112]) { g.beginPath(); g.arc(x, 102, 9, 0.2, Math.PI - 0.2); g.stroke(); }
  g.fillStyle = "#f2a0a8"; for (const x of [70, 120]) { g.beginPath(); g.arc(x, 120, 8, 0, 7); g.fill(); }
  g.strokeStyle = "#d8d0c4"; g.lineWidth = 5; g.beginPath(); g.moveTo(160, 80); g.lineTo(250, 150); g.moveTo(150, 120); g.lineTo(230, 185); g.stroke();
};
/** an empty wooden chair (the father): front view */
const chairDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10; g.fillStyle = "#7a5034";
  g.beginPath(); g.roundRect(60, 20, 180, 220, 14); g.fill(); g.stroke();
  g.fillStyle = "#5e3c26"; for (const x of [95, 140, 185]) { g.fillRect(x - 8, 50, 16, 170); }
  g.fillStyle = "#8a5c3c"; g.beginPath(); g.roundRect(40, 240, 220, 40, 10); g.fill(); g.stroke();
  g.fillStyle = "#6a4430"; for (const x of [50, 230]) { g.beginPath(); g.rect(x, 280, 20, 200); g.fill(); g.stroke(); }
};
/** a script page: lines of writing and scribbles (no readable text) */
const pageDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8; g.fillStyle = "#f6f2e6";
  g.beginPath(); g.rect(14, 14, 200, 270); g.fill(); g.stroke();
  g.strokeStyle = "#6a6a7a"; g.lineWidth = 5; g.lineCap = "round";
  for (let i = 0; i < 8; i++) { const y = 50 + i * 28; g.beginPath(); g.moveTo(36, y); g.lineTo(i % 3 ? 190 : 140, y); g.stroke(); }
  g.strokeStyle = "#d83a3a"; g.lineWidth = 7; g.beginPath(); g.moveTo(40, 120); g.lineTo(180, 160); g.moveTo(40, 160); g.lineTo(180, 120); g.stroke();
};
/** a wall calendar: one week circled */
const calDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#f6f2ea"; g.beginPath(); g.roundRect(14, 14, 300, 340, 12); g.fill(); g.stroke();
  g.fillStyle = "#d84a3a"; g.fillRect(19, 19, 290, 60);
  g.strokeStyle = "#b8b4ac"; g.lineWidth = 4;
  for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(24 + i * 40, 90); g.lineTo(24 + i * 40, 340); g.stroke(); }
  for (let j = 0; j <= 5; j++) { g.beginPath(); g.moveTo(24, 90 + j * 50); g.lineTo(304, 90 + j * 50); g.stroke(); }
  g.strokeStyle = "#d83a3a"; g.lineWidth = 9; g.beginPath(); g.ellipse(164, 165, 150, 32, 0, 0, 7); g.stroke();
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
  hook: ["luzinhas", 40], drive: ["poeira", 30], girl: ["poeira", 30], fire: ["luzinhas", 40], faint: ["luzinhas", 30], town: ["neve", 50], cult: ["poeira", 40],
  memory: ["neve", 40], mother: ["poeira", 25], father: ["poeira", 20], both: ["poeira", 40], flauros: ["neve", 30], ritual: ["poeira", 60], baby: ["luzinhas", 30],
  leave: ["neve", 25], facts: ["neve", 40], week: ["poeira", 20], cheryl: ["petalas", 20], end: ["neve", 25], endq: ["poeira", 20],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  let tt = t;
  if (crowd === "memory" && t > T.mostra) tt = T.mostra + (t - T.mostra) * 0.4;   // the ash slows down when he remembers
  if (crowd === "ritual") tt = T.hora + (t - T.hora) * 1.8;                         // the room churns during the ritual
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
  SNOW = ["town", "memory", "flauros"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const f = Math.round(t * FPS);
  /** a flame on the floor or a wall, flickering on twos */
  const flame = (x: number, y: number, z: number, h: number, i = 0) => {
    const k = Math.floor(f / 2 + i) % 3;
    glow(out, "rgba(255,140,40,0.9)", x, y + h * 0.4, z - 0.02, h * 2.2, 0.55);
    out.fx.push({ key: `flame|${k}`, cw: 300, ch: 400, draw: flameDraw(k), x, y: y + h * 0.5, z, w: h * 0.75, h });
  };
  /** the corridor burns: flames along both walls */
  const burning = () => {
    for (const [x, z, h, i] of [[-1.25, -1.6, 0.9, 0], [1.25, -2.4, 1.1, 1], [-1.2, -4.6, 1.3, 2], [1.2, -5.6, 1.0, 0], [-1.1, -7.4, 1.2, 1], [1.1, -8.6, 1.4, 2]] as [number, number, number, number][])
      flame(CX + x, 0, z, h, i);
    smoke(out, t, CX - 0.6, 1.6, -5, 5, 1.2, 0.35);
  };
  /** the Flauros in someone's hand (x, z of the card), lifted by `up` metres */
  const pyramid = (x: number, y: number, z: number, h = 0.24, lit = 1) => {
    glow(out, "rgba(255,210,110,0.9)", x, y, z - 0.02, h * 3.4, 0.7 * lit);
    out.fx.push({ key: "pyramid", cw: 300, ch: 300, draw: pyramidDraw, x, y, z, w: h, h: h * 0.9 });
  };
  const baby = (x: number, y: number, z: number, h = 0.26) => out.fx.push({ key: "baby", cw: 300, ch: 240, draw: babyDraw, x, y, z, w: h * 1.25, h });
  /** Travis at the wheel of the truck (pose from story.truckAt) */
  const driver = (expr: Expr, extra: FrontOpts = {}) => {
    const tk = truckAt(f); if (!tk.vis) return;
    const [x, y, z] = seatOf(tk);
    put(out, cam, travis, x, y, z, { expr, ...extra }, t, 0.95, { roll: 0.0001 });
  };
  /** Alessa's spirit: the girl with a faint cold glow behind her */
  const spirit = (x: number, z: number, k = 1, fo: FrontOpts = {}) => { if (k <= 0) return;
    glow(out, "rgba(190,210,255,0.8)", x, 0.75, z - 0.05, 2.0 * k, 0.45 * k);
    put(out, cam, alessa, x, FLOOR, z, { expr: "linha", ...fo }, t, 1); };
  /** Silent Hill fog: soft grey-white banks between the camera and the town, thicker far away */
  if (["town", "memory", "flauros"].includes(s.crowd)) for (const [x, z, w, op] of [[-4, -3.5, 9, 0.45], [3.5, -4.2, 9, 0.45], [0, -7, 14, 0.7], [-7, -9, 14, 0.7], [7, -9.5, 14, 0.7]] as [number, number, number, number][])
    glow(out, "rgba(214,216,226,0.95)", FX + x, 1.6, z, w, op);
  switch (s.crowd) {
    case "hook": {
      burning();
      const z = -3.5 + 0.5 * u(0, T.travis);
      put(out, cam, travis, CX + 0.1, FLOOR, z, { expr: ex(t, 0, "determined", "sweat", "determined", "pained", "determined"), mode: "anda", phase: ph(0.9) }, t);
      lie(out, cam, alessaB, CX + 0.55, z + 0.14, t, 0.7, 1, 0.42, "linha");
      break;
    }
    case "drive": {
      driver(ex(t, T.travis, "neutral", "pensativo", "olhaLado", "surprised", "worried"));
      break;
    }
    case "girl": {
      spirit(TX + 0.05, -1.0, t < T.segue - 0.3 ? 1 : 0);
      driver(ex(t, T.menina, "olhosGrandes", "shock", "assustado"));
      if (t > SWERVE) burst(out, "swerve", t - SWERVE, TX + 1.2, 1.2, -4.6, 1.6, "#fff0c0", 0.45);
      break;
    }
    case "fire": {
      burning();
      if (t < T.dentro) spirit(CX - 0.3, -5.6, 1 - u(T.dentro - 0.5, T.dentro));
      if (t > T.dentro - 0.2) lie(out, cam, alessaB, CX + 0.1, -4.2, t, 0.7, 1, FLOOR, "linha");
      put(out, cam, travis, CX + 0.75, FLOOR, -2.2, { expr: ex(t, T.segue, "worried", "determined", "surprised", "shock", "olhosGrandes", "marejado"), facing: -1,
        encolher: t > T.queimada ? 0.3 : 0, maos: t > T.alessa ? "boca" : undefined }, t);
      break;
    }
    case "faint": {
      burning();
      if (t < T.desmaia) {
        put(out, cam, travis, CX + 0.1, FLOOR, -3.0, { expr: ex(t, T.tira, "pained", "sweat"), mode: "anda", phase: ph(0.7) }, t);
        lie(out, cam, alessaB, CX + 0.55, -2.86, t, 0.7, 1, 0.42, "linha");
      } else {
        lie(out, cam, travis, CX + 0.75, -2.5, t, 1, 1, FLOOR, "dazed");
        lie(out, cam, alessaB, CX - 0.2, -3.4, t, 0.7, 1, FLOOR, "linha");
        smoke(out, t, CX, 0.2, -2.8, 6, 1.4, 0.55 * u(T.desmaia, T.desmaia + 0.6));
      }
      break;
    }
    case "town": {
      const up = t > T.acorda + 0.5;
      if (!up) lie(out, cam, travis, FX + 0.75, 0.6, t, 1, 1, FLOOR, "dazed");
      else put(out, cam, travis, FX + 0.3, FLOOR, 0.6, { expr: ex(t, T.acorda, "dazed", "worried", "shock", "assustado"), encolher: t > T.monstros ? 0.35 : 0.1 }, t);
      if (t > T.vazia + 0.4) for (const [x, z, i] of [[-1.3, -1.6, 0], [1.9, -2.2, 1]] as V3[])
        put(out, cam, shade, FX + x, FLOOR, z, { expr: "grin", encolher: 0.4, mode: "anda", phase: ph(1.1, i * 0.5) }, t, 1.05);
      if (t > T.monstros) put(out, cam, butcher, FX + 3.2, FLOOR, -1.6, { expr: "stern", facing: -1 }, t, 1.45);
      break;
    }
    case "cult": {
      for (const x of [-0.6, 0.4]) flame(HX + x, 0.72, -3.0, 0.16, x > 0 ? 1 : 0);
      lie(out, cam, alessaB, HX + 0.4, -3.3, t, 0.7, 1, 0.7, "linha");
      put(out, cam, dahlia, HX - 1.5, FLOOR, -3.9, { expr: ex(t, T.seita, "stern", "grin", "grin", "laugh", "stern"), maos: t > T.queriam ? "peito" : undefined }, t);
      put(out, cam, kauf, HX + 1.3, FLOOR, -3.9, { expr: ex(t, T.seita, "grin", "stern", "grin", "laugh"), maos: t > T.deus ? "acenar" : undefined }, t);
      break;
    }
    case "memory": {
      put(out, cam, travis, FX + 0.3, FLOOR, 0.6, { expr: ex(t, T.quer, "determined", "worried", "olhaBaixo", "marejado"), encolher: t > T.mostra ? 0.3 : 0,
        maos: t > T.esquecido ? "peito" : undefined, sinal: t > T.mostra && t < T.esquecido ? "reticencias" : undefined, sinalT: pop(T.mostra) }, t);
      break;
    }
    case "mother": {
      const away = u(T.internada, T.internada + 1.0);
      put(out, cam, kid, LX - 0.3, FLOOR, 0.4, { expr: ex(t, T.crianca, "smile", "assustado", "berreiro", "chorando", "marejado"), blink: t > T.mae ? 0 : undefined,
        encolher: t > T.mae ? 0.4 + 0.3 * soluco(t, 1) : 0, maos: t > T.internada ? "rosto" : undefined }, t);
      if (away < 1) put(out, cam, momM, LX + 0.75, FLOOR, -1.2 - 0.9 * away, { expr: t > T.mae ? "stern" : "neutral", reach: t > T.mae && t < T.internada ? -1 : undefined }, t, 1.1);
      break;
    }
    case "father": {
      out.fx.push({ key: "chair", cw: 300, ch: 500, draw: chairDraw, x: QX - 0.5, y: 0.5, z: -0.9, w: 0.55, h: 0.95 });
      put(out, cam, travis, QX + 0.45, FLOOR, -0.4, { expr: ex(t, T.pai, "olhaBaixo", "marejado", "chorando"), blink: t > T.culpa ? 0 : undefined,
        encolher: t > T.culpa ? 0.25 + 0.2 * soluco(t, 0.8) : 0.1, maos: t > T.vida ? "peito" : undefined }, t);
      break;
    }
    case "both": {
      put(out, cam, momM, LX - 1.25, FLOOR, -0.6, { expr: "grin" }, t, 1.1);
      put(out, cam, dadM, LX + 1.25, FLOOR, -0.8, { expr: "stern" }, t, 1.1);
      put(out, cam, travis, LX, FLOOR, 0.6, { expr: ex(t, T.enfrenta, "determined", "annoyed", "determined"), facing: t > T.monstro ? -1 : 1, prop: "pistol" }, t);
      break;
    }
    case "flauros": {
      const k = u(T.junta, JOIN), hx = FX + 0.58, hy = 0.66, hz = 0.7;
      put(out, cam, travis, FX + 0.3, FLOOR, 0.6, { expr: ex(t, T.caminho, "pensativo", "surprised", "olhosGrandes", "determined", "determined"), maos: "segurar" }, t);
      if (t < JOIN) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6, r = 0.9 * (1 - glide(k));
        out.fx.push({ key: "piece", cw: 128, ch: 128, draw: pieceDraw, x: hx + Math.cos(a) * r, y: hy + 0.25 + Math.sin(a) * r * 0.6, z: hz + 0.02, w: 0.1, h: 0.1, rot: (1 - k) * (i + 1) * 2 });
        glow(out, "rgba(255,210,110,0.9)", hx + Math.cos(a) * r, hy + 0.25 + Math.sin(a) * r * 0.6, hz, 0.25, 0.6); }
      else pyramid(hx, hy + 0.08, hz, 0.24, 1 + 0.6 * (1 - u(JOIN, JOIN + 0.8)));
      burst(out, "join", t - JOIN, hx, hy + 0.1, hz + 0.05, 0.35, "#ffe08a", 0.35);
      break;
    }
    case "ritual": {
      for (const x of [-0.6, 0.4]) flame(HX + x, 0.72, -3.0, 0.16, x > 0 ? 1 : 0);
      lie(out, cam, alessaB, HX + 0.4, -3.3, t, 0.7, 1, 0.7, "linha");
      put(out, cam, dahlia, HX - 1.5, FLOOR, -3.9, { expr: t > SEAL ? "shock" : "grin" }, t);
      put(out, cam, kauf, HX + 1.3, FLOOR, -3.9, { expr: t > SEAL ? "assustado" : "laugh" }, t);
      const hx = HX + 0.9 + 0.3, hy = 1.25, hz = -0.5;
      const sk = 1 - glide(u(SEAL, SEAL + 0.7));
      if (sk > 0.02) { const dx = (hx - HX) * (1 - sk), dz = (hz + 5.5) * (1 - sk);
        put(out, cam, demon, HX + dx, FLOOR + (hy - 0.5) * (1 - sk), -5.5 + dz, { expr: t > T.prende2 ? "shock" : "grin" }, t, 2.3 * sk + 0.05);
        smoke(out, t, HX + dx, 0.2, -5.4 + dz, 6, 1.8 * sk, 0.55 * sk); }
      put(out, cam, travis, HX + 0.9, FLOOR, -0.6, { expr: ex(t, T.hora, "determined", "annoyed", "determined", "relief"), facing: -1, maos: "segurar", wave: 1 }, t);
      pyramid(hx, hy, hz, 0.22, 1 + 1.4 * u(T.prende2, SEAL) * (1 - u(SEAL + 0.4, SEAL + 1.2)));
      burst(out, "seal", t - SEAL, hx, hy, hz + 0.05, 1.4, "#ffd870", 0.45);
      break;
    }
    case "baby": {
      lie(out, cam, alessaB, HX + 0.4, -3.3, t, 0.7, 1, 0.7, "linha");
      spirit(HX + 0.1, -1.6, 1, { expr: ex(t, T.divide, "linha", "smile_closed", "smile_closed"), maos: "segurar" });
      if (t > T.alma) { const k = pop(T.alma); baby(HX + 0.12, 0.56, -1.5, 0.26 * k); glow(out, "rgba(255,230,170,0.9)", HX + 0.12, 0.58, -1.55, 0.9 * k, 0.6); }
      put(out, cam, travis, HX + 1.1, FLOOR, -0.8, { expr: ex(t, T.divide, "surprised", "relief", "smile_closed") , facing: -1 }, t);
      break;
    }
    case "leave": {
      if (t < T.embora) {
        const k = u(T.leva, T.embora);
        spirit(TX + 3.1, -2.2 - 2.6 * k, 1 - u(T.embora - 0.5, T.embora), t > T.leva ? { back: true, mode: "anda", phase: ph(0.8) } : { expr: "smile_closed", maos: "segurar" });
        if (t < T.leva) baby(TX + 3.12, 0.56, -2.1, 0.26);
      }
      break;
    }
    case "facts": break;
    case "week": {
      out.fx.push({ key: "cal", cw: 330, ch: 370, draw: calDraw, x: GX - 0.75, y: 1.55, z: -2.7, w: 0.5, h: 0.56 });
      put(out, cam, travis, GX + 0.25, FLOOR, -1.2, { expr: ex(t, T.roteiro, "surprised", "sweat", "olhosGrandes", "feliz"), maos: t > T.meses ? "acenar" : undefined }, t);
      for (let i = 0; i < 7; i++) { const a = t * (1.6 + 0.2 * i) + i * 0.9, r = 0.55 + 0.1 * (i % 3);
        out.fx.push({ key: "page", cw: 228, ch: 300, draw: pageDraw, x: GX + 0.25 + Math.cos(a) * r, y: 0.7 + 0.25 * i % 1.2 + 0.15 * Math.sin(a * 1.3), z: -1.2 + Math.sin(a) * r * 0.6,
          w: 0.18, h: 0.24, rot: Math.round(a * 2) * 0.4 }); }
      break;
    }
    case "cheryl": {
      put(out, cam, harry, QX - 0.4, FLOOR, -0.5, { expr: ex(t, T.aquele, "smile", "smile_closed", "feliz", "smile", "relief", "feliz"), facing: 1 }, t);
      put(out, cam, wife, QX + 0.5, FLOOR, -0.5, { expr: ex(t, T.aquele, "smile_closed", "feliz", "smile", "love", "smile_closed"), maos: "segurar",
        sinal: t > T.cheryl ? "coracao" : undefined, sinalT: pop(T.cheryl) }, t);
      baby(QX + 0.52, 0.56, -0.38, 0.26);
      break;
    }
    case "end": {
      driver(ex(t, T.entrou, "pensativo", "smile_closed", "relief", "smile_closed"));
      break;
    }
    case "endq": {
      put(out, cam, travis, GX + 0.3, FLOOR, -1.2, { expr: ex(t, T.qual, "smile", "piscadinha"), maos: "acenar", sinal: "pergunta", sinalT: pop(T.qual + 0.2) }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

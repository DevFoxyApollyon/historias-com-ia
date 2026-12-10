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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, SHOT_, IMMUNE, FIGHT, DIE, SAVE, glide, SUBT, Crowd, HX, CX, LX, DX, KX, QX, FX, WX, GX, TX } from "./story";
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



// ---------------- The Last of Us cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Joel: open teal plaid-coloured shirt over a grey T-shirt, jeans, short brown hair and beard, a watch
const JOEL: Outfit = vestirDeJogo("sobrevivente", { jacket: "#2e5a64", aberta: "#8e9094", pants: "#3a4a6a", calca: "jeans", boots: "#3a2a1e", hat: "tufos",
  hair: "#4a3424", barba: "#4a3424", mochila: undefined, skin: "#ecc8a8", seed: 47 });
// Ellie, 14: wine T-shirt over a grey long sleeve, jeans, backpack, auburn ponytail
const ELLIE: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#7a2a34", manga: "#8a8a90", pants: "#3a4a6a", calca: "jeans", boots: "#5a3a24", hat: "rabo",
  hair: "#7a4228", mochila: "#5a5a3a", estampa: undefined, skin: "#f2d2b8", build: "kid", seed: 58 });
// Sarah: lilac T-shirt, jeans, light brown hair
const SARAH: Outfit = { jacket: "#a88ac8", pants: "#4a5a7a", boots: "#e8e4dc", hat: "long", hair: "#9a6a44", skin: "#f4d8c0", build: "kid", fofo: true, seed: 61 };
// Tess: brown jacket, dark hair tied back
const TESS: Outfit = vestirDeJogo("sobrevivente", { jacket: "#6a4a30", aberta: "#c8c0b0", pants: "#3a3a40", boots: "#2a2018", hat: "rabo", hair: "#2a1e18",
  barba: undefined, mochila: undefined, skin: "#ecd0b8", seed: 66 });
// Marlene, leader of the Fireflies: dark jacket with an olive armband colour, dark hair
const MARLENE: Outfit = { jacket: "#3a3a32", aberta: "#6a7a4a", pants: "#2a2a30", boots: "#1a1814", hat: "bob", hair: "#1a1410", skin: "#9a6a4a", fofo: true, seed: 71 };
// soldier: dark uniform, helmet-like hair, villain
const SOLDIER: Outfit = vestirDeJogo("soldado", { jacket: "#3a4048", colete: "#2a3038", pants: "#2a3038", hat: "tufos", hair: "#1a1a20", skin: "#e0c0a8", vilao: true, seed: 33 });
// the infected: grey-green, fungus plates on the head, red eyes (no blood)
const INFECTED: Outfit = { jacket: "#4a5444", pants: "#3a4038", boots: "#1a1c18", hat: "espetado", hair: "#a8a070", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
// hunters: winter coats, villains
const HUNTER: Outfit = vestirDeJogo("sobrevivente", { jacket: "#4a3a2e", aberta: undefined, pants: "#2e2e34", boots: "#1a1410", hat: "tufos", hair: "#2a2018",
  barba: "#2a2018", mochila: undefined, cachecol: "#6a2a24", skin: "#e0c0a0", vilao: true, seed: 88 });
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const joel = W(1, JOEL, "joel"), ellie = W(2, ELLIE, "ellie"), sarah = W(3, SARAH, "sarah"), tess = W(4, TESS, "tess"), marlene = W(5, MARLENE, "marlene"),
  soldier = W(6, SOLDIER, "soldier"), inf = W(7, INFECTED, "inf"), hunter = W(8, HUNTER, "hunter");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  joel: [...scare(SHOT_, 0.2), ...scare(T.naovirou, 0.14), ...scare(T.corre, 0.12), ...scare(DIE, 0.18), { t: SAVE, tipo: "estica", forca: 0.18 }, { t: T.qual, tipo: "pousa", forca: 0.1 }],
  ellie: [{ t: IMMUNE, tipo: "estica", forca: 0.16 }, ...scare(FIGHT, 0.16), { t: T.sorri, tipo: "estica", forca: 0.14 }, ...scare(T.pergunta, 0.08)],
  inf: [{ t: T.monstros, tipo: "estica", forca: 0.18 }],
  soldier: [{ t: SHOT_, tipo: "amassa", forca: 0.12 }],
  hunter: [{ t: FIGHT, tipo: "estica", forca: 0.14 }],
  tess: [{ t: T.fica, tipo: "pousa", forca: 0.1 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { joel: [SHOT_, DIE], ellie: [FIGHT] };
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
/** the cracked wristwatch (h = hour hand angle, m = minute hand angle) */
const watchDraw = (h: number, m: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12;
  g.fillStyle = "#4a3424"; g.beginPath(); g.roundRect(105, 0, 90, 300, 20); g.fill(); g.stroke();                 // strap
  g.fillStyle = "#b8b8bc"; g.beginPath(); g.arc(150, 150, 100, 0, 7); g.fill(); g.stroke();                       // case
  g.fillStyle = "#f4f0e4"; g.beginPath(); g.arc(150, 150, 80, 0, 7); g.fill(); g.lineWidth = 6; g.stroke();        // face
  g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.arc(150 + Math.sin(a) * 66, 150 - Math.cos(a) * 66, i % 3 ? 4 : 7, 0, 7); g.fill(); }
  g.lineWidth = 9; g.beginPath(); g.moveTo(150, 150); g.lineTo(150 + Math.sin(h) * 40, 150 - Math.cos(h) * 40); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(150, 150); g.lineTo(150 + Math.sin(m) * 60, 150 - Math.cos(m) * 60); g.stroke();
  g.strokeStyle = "#6a6a78"; g.lineWidth = 4; g.beginPath(); g.moveTo(98, 92); g.lineTo(140, 140); g.lineTo(128, 182); g.moveTo(140, 140); g.lineTo(200, 128); g.lineTo(222, 160); g.stroke(); // the crack
  g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(115, 110, 22, 10, -0.7, 0, 7); g.fill();
};
/** a giraffe in profile, flat and outlined (k = walk drawing 0..3) */
const giraffeDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 10; g.fillStyle = "#e8b860";
  const sw = [0, 14, 0, -14][k];
  for (const [x, d] of [[150, sw], [190, -sw], [300, -sw], [340, sw]] as [number, number][]) { g.beginPath(); g.moveTo(x, 560); g.lineTo(x + d, 780); g.lineTo(x + d + 14, 780); g.lineTo(x + 22, 560); g.closePath(); g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(250, 520, 150, 80, -0.08, 0, 7); g.fill(); g.stroke();                                   // body
  g.beginPath(); g.moveTo(330, 480); g.lineTo(400, 120); g.lineTo(440, 130); g.lineTo(390, 500); g.closePath(); g.fill(); g.stroke(); // neck
  g.beginPath(); g.ellipse(445, 115, 55, 30, 0.35, 0, 7); g.fill(); g.stroke();                                     // head
  g.lineWidth = 7; g.beginPath(); g.moveTo(420, 88); g.lineTo(415, 55); g.moveTo(438, 88); g.lineTo(440, 55); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(452, 106, 6, 0, 7); g.fill();
  g.fillStyle = "#9a5a2a"; for (const [x, y, r] of [[180, 500, 24], [240, 540, 20], [300, 495, 22], [210, 470, 16], [270, 470, 14], [360, 420, 14], [378, 330, 13], [392, 240, 11], [350, 560, 16]] as V3[]) {
    g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0.4, 0, 7); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(102, 500); g.lineTo(80, 600); g.stroke();
};
/** a cordyceps mushroom: thin stalk, orange cap */
const mushDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.fillStyle = "#e8dcc0"; g.beginPath(); g.moveTo(112, 280); g.bezierCurveTo(110, 200, 140, 150, 128, 90); g.lineTo(150, 90); g.bezierCurveTo(160, 150, 136, 200, 144, 280); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#e07a2a"; g.beginPath(); g.ellipse(140, 70, 70, 50, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#f6c070"; for (const [x, y] of [[115, 55], [160, 50], [140, 85]]) { g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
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
  hook: ["poeira", 25], fungus: ["luzinhas", 50], sarah: ["luzinhas", 40], years: ["poeira", 40], ellie: ["poeira", 35], immune: ["poeira", 30], tess: ["poeira", 50],
  road: ["folhas", 25], winter: ["neve", 60], alone: ["neve", 70], giraffes: ["petalas", 30], cure: ["poeira", 20], joel: ["poeira", 40], y2013: ["folhas", 20],
  sales: ["neve", 30], swear: ["vagalumes", 25], second: ["vagalumes", 40], endq: ["poeira", 20],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  let tt = t;
  if (crowd === "alone" && t > T.corre) tt = T.corre + (t - T.corre) * 0.4;        // the snow slows down when he runs to her
  if (crowd === "sarah" && t > T.morre) tt = T.morre + (t - T.morre) * 0.35;       // the embers slow down when she dies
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
  SNOW = ["winter", "alone", "sales"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const f = Math.round(t * FPS);
  /** a flame on the ground, flickering on twos */
  const flame = (x: number, y: number, z: number, h: number, i = 0) => {
    const k = Math.floor(f / 2 + i) % 3;
    glow(out, "rgba(255,140,40,0.9)", x, y + h * 0.4, z - 0.02, h * 2.2, 0.55);
    out.fx.push({ key: `flame|${k}`, cw: 300, ch: 400, draw: flameDraw(k), x, y: y + h * 0.5, z, w: h * 0.75, h });
  };
  /** the first night: fires along both sides of the road */
  const fires = () => {
    for (const [x, z, h, i] of [[-4.2, -6, 1.6, 0], [4.4, -9, 2.0, 1], [-5.0, -14, 2.4, 2], [4.8, -18, 1.8, 0], [-4.6, -24, 2.6, 1]] as [number, number, number, number][])
      flame(TX + x, 0, z, h, i);
    smoke(out, t, TX - 4.6, 2.2, -14, 5, 2.4, 0.35);
  };
  /** the watch (stopped at the hour of that night), held in a hand */
  const watch = (x: number, y: number, z: number, h = 0.16) => out.fx.push({ key: "watch", cw: 300, ch: 300, draw: watchDraw(2.2, 5.1), x, y, z, w: h, h });
  /** a giraffe walking slowly (x moves with t) */
  const giraffe = (x0: number, z: number, h: number, i: number, dir = 1) => {
    const k = Math.floor(f / 4 + i) % 4, x = x0 + dir * 0.25 * (t - T.primavera);
    out.fx.push({ key: `giraffe|${k}|${dir}`, cw: 520, ch: 800, draw: giraffeDraw(k), x, y: h * 0.49, z, w: h * 0.65 * dir, h } as FxPlace);
  };
  /** Ellie carried in Joel's arms (a lying card across his chest) */
  const carried = (x: number, z: number) => put(out, cam, ellie, x + 0.5, 0.62, z + 0.12, { mode: "stand", expr: "sleepy", blink: 1 }, t, 0.75, { roll: 1.48 });
  switch (s.crowd) {
    case "hook": {
      put(out, cam, joel, TX + 0.1 - 0.0, FLOOR, -3.1, { expr: ex(t, 0, "olhaBaixo", "marejado", "olhaBaixo", "pensativo"), maos: "segurar" }, t);
      watch(TX + 0.38, 0.7, -3.0);
      glow(out, "rgba(255,220,150,0.8)", TX + 0.38, 0.75, -3.05, 0.5, 0.25);
      break;
    }
    case "fungus": {
      fires();
      for (const [x, z, i] of [[-1.0, -4.0, 0], [0.9, -5.4, 1], [-0.2, -7.0, 2]] as V3[]) {
        const zz = z + 0.6 * u(T.fungo, T.foge);
        put(out, cam, inf, TX + x, FLOOR, zz, { expr: ex(t, T.fungo, "zombie", "grin", "zombie"), mode: "anda", phase: ph(0.9, i * 0.33), encolher: 0.35 }, t, 1.05);
      }
      break;
    }
    case "sarah": {
      fires();
      if (t < T.morre) {
        const k = u(T.foge, T.soldado), z = -6 + 2.4 * glide(k), run = t < T.soldado;
        put(out, cam, joel, TX + 0.2, FLOOR, z, { expr: ex(t, T.foge, "determined", "sweat", "assustado", "shock"), ...(run ? { mode: "anda", phase: ph(1.2) } : {}), reach: 1 }, t);
        put(out, cam, sarah, TX - 0.62, FLOOR, z + 0.1, { expr: ex(t, T.foge, "assustado", "worried", "assustado"), ...(run ? { mode: "anda", phase: ph(1.3, 0.3) } : {}), reach: -1 }, t);
      } else {
        lie(out, cam, sarah, TX + 1.05, -2.6, t, 1, 1, FLOOR, "sleepy");
        put(out, cam, joel, TX + 0.4, FLOOR, -3.0, { expr: ex(t, T.morre, "berreiro", "berreiro", "chorando"), blink: 0, encolher: 0.4 + 0.3 * soluco(t, 1), maos: "rosto" }, t);
      }
      if (t > T.soldado - 0.3 && t < T.morre) put(out, cam, soldier, TX + 1.4, FLOOR, -1.7, { expr: "stern", facing: -1, prop: "pistol" }, t);
      burst(out, "shot", t - SHOT_, TX + 0.95, 0.98, -1.6, 0.45, "#fff0c0", 0.3);
      break;
    }
    case "years": {
      put(out, cam, joel, KX - 0.5, FLOOR, 0.4, { expr: ex(t, T.anos, "neutral", "olhaBaixo", "stern", "neutral", "pensativo") }, t);
      put(out, cam, tess, KX + 0.3, FLOOR, 0.2, { expr: ex(t, T.anos, "neutral", "smile_closed", "stern", "neutral"), facing: -1, maos: "bolso" }, t);
      break;
    }
    case "ellie": {
      put(out, cam, joel, KX - 0.5, FLOOR, 0.4, { expr: ex(t, T.recebe, "annoyed", "stern", "surprised", "annoyed") }, t);
      put(out, cam, tess, KX + 0.1, FLOOR, 0.2, { expr: ex(t, T.recebe, "neutral", "surprised", "neutral"), facing: 1 }, t);
      put(out, cam, marlene, KX + 1.9, FLOOR, -0.5, { expr: ex(t, T.recebe, "stern", "neutral", "smile_closed"), facing: -1, maos: t > T.levar ? "acenar" : undefined }, t);
      if (t > T.menina - 0.2) put(out, cam, ellie, KX + 1.0, FLOOR, 0.0, { expr: ex(t, T.menina, "determined", "annoyed", "determined"), maos: t > T.ellie ? "bolso" : undefined,
        sinal: t > T.ellie ? "exclamacao" : undefined, sinalT: pop(T.ellie) }, t);
      break;
    }
    case "immune": {
      put(out, cam, joel, KX - 0.5, FLOOR, 0.4, { expr: ex(t, T.mordida, "annoyed", "olhosGrandes", "shock", "pensativo", "surprised"), prop: t < T.naovirou ? "pistol" : undefined, facing: 1 }, t);
      put(out, cam, tess, KX + 0.1, FLOOR, 0.2, { expr: ex(t, T.mordida, "assustado", "surprised", "olhosGrandes"), facing: 1 }, t);
      put(out, cam, ellie, KX + 1.0, FLOOR, 0.0, { expr: ex(t, T.mordida, "worried", "determined", "estrelas", "determined"), maos: "peito",
        sinal: t > IMMUNE ? "brilho" : undefined, sinalT: pop(IMMUNE) }, t);
      break;
    }
    case "tess": {
      put(out, cam, tess, CX - 0.2, FLOOR, -5.6, { expr: ex(t, T.tess, "marejado", "smile_closed", "determined"), maos: t > T.fica ? "acenar" : "peito" }, t);
      const k = u(T.tess, T.naoqueria), z = -4.5 + 2.9 * k;
      if (t < T.fica - 0.1 || t > T.fugirem - 0.1) {
        put(out, cam, joel, CX + 0.45, FLOOR, z, { expr: ex(t, T.tess, "marejado", "determined", "pained"), mode: "anda", phase: ph(1.1) }, t);
        put(out, cam, ellie, CX - 0.5, FLOOR, z + 0.3, { expr: ex(t, T.tess, "chorando", "marejado"), mode: "anda", phase: ph(1.2, 0.4) }, t);
      }
      break;
    }
    case "road": {
      const k = u(T.naoqueria, T.atravessa);
      put(out, cam, joel, TX + 0.4, FLOOR, -4 + 2 * k, { expr: ex(t, T.naoqueria, "stern", "annoyed", "neutral", "smile_closed"), ...(t < T.atravessa ? { mode: "anda", phase: ph(0.9) } : {}) }, t);
      put(out, cam, ellie, TX - 0.7, FLOOR, -6 + 5 * k, { expr: ex(t, T.naoqueria, "determined", "smile", "feliz", "smile"), ...(t < T.atravessa ? { mode: "anda", phase: ph(1.2, 0.5) } : {}),
        maos: t > T.comela ? "acenar" : undefined }, t);
      break;
    }
    case "winter": {
      lie(out, cam, joel, FX + 0.9, 0.5, t, 1, 1, FLOOR, ex(t, T.inverno, "dazed", "pained", "dazed", "pained") as Expr);
      put(out, cam, ellie, FX - 0.9, FLOOR, 1.2, { expr: ex(t, T.inverno, "worried", "marejado", "determined", "worried"), maos: t > T.cuida ? "peito" : undefined,
        encolher: 0.2 }, t);
      break;
    }
    case "alone": {
      put(out, cam, ellie, FX + 0.3, FLOOR, 0.6, { expr: ex(t, T.enfrenta, "determined", "assustado", "annoyed", "relief"), encolher: t < T.corre ? 0.25 : 0 }, t);
      const back = u(T.corre + 0.6, T.corre + 1.4);
      for (const [x, z, i] of [[-1.5, -1.0, 0], [2.1, -1.4, 1], [1.0, -2.8, 2]] as V3[])
        put(out, cam, hunter, FX + x - Math.sign(x) * 0.0, FLOOR, z - 1.5 * back, { expr: ex(t, T.enfrenta, "grin", "stern", "grin", "assustado"), facing: x < 0 ? 1 : -1 }, t, 1.02);
      if (t > T.corre) { const k = glide(u(T.corre, T.salvar + 0.3));
        put(out, cam, joel, FX + 5 - 3.2 * k, FLOOR, 0.2, { expr: ex(t, T.corre, "determined", "annoyed"), facing: -1, ...(k < 1 ? { mode: "anda", phase: ph(1.6) } : {}), prop: "pistol" }, t); }
      break;
    }
    case "giraffes": {
      giraffe(TX - 2.4, -6, 5.0, 0);
      giraffe(TX + 2.2, -9, 4.2, 1, -1);
      put(out, cam, ellie, TX - 0.5, FLOOR, 0.6, { expr: ex(t, T.primavera, "surprised", "olhosGrandes", "estrelas", "feliz", "love"), facing: -1,
        sinal: t > T.sorri ? "coracao" : t > T.girafas ? "exclamacao" : undefined, sinalT: pop(t > T.sorri ? T.sorri : T.girafas), maos: t > T.sorri ? "peito" : undefined }, t);
      put(out, cam, joel, TX + 1.1, FLOOR, 0.3, { expr: ex(t, T.primavera, "surprised", "smile_closed", "smile", "relief"), facing: -1 }, t);
      break;
    }
    case "cure": {
      lie(out, cam, ellie, LX + 2.75, -1.95, t, 0.85, 1, 0.55, "sleepy");
      glow(out, "rgba(170,240,255,0.9)", LX + 2.1, 2.1, -2.0, 2.4, 0.55);
      put(out, cam, marlene, LX - 0.9, FLOOR, -0.6, { expr: ex(t, T.hospital, "stern", "neutral", "olhaBaixo", "stern", "marejado"), facing: 1, maos: t > T.verdade ? "peito" : undefined }, t);
      put(out, cam, joel, LX + 0.4, FLOOR, 0.4, { expr: ex(t, T.hospital, "worried", "pensativo", "surprised", "shock", "olhosGrandes"), facing: -1 }, t);
      break;
    }
    case "joel": {
      if (t < SAVE) {
        lie(out, cam, ellie, LX + 2.75, -1.95, t, 0.85, 1, 0.55, "sleepy");
        put(out, cam, joel, LX + 0.6, FLOOR, -0.4, { expr: ex(t, T.naodeixa, "annoyed", "determined"), facing: 1 }, t);
      } else {
        const k = u(SAVE, T.tlou), x = LX + 0.2, z = -0.6 + 1.2 * k;
        put(out, cam, joel, x, FLOOR, z, { expr: ex(t, SAVE, "determined", "marejado", "determined"), mode: "anda", phase: ph(0.9) }, t);
        carried(x - 0.1, z);
      }
      glow(out, "rgba(170,240,255,0.9)", LX + 2.1, 2.1, -2.0, 2.4, 0.4);
      break;
    }
    case "y2013": {
      const k = u(T.tlou, T.vendeu);
      put(out, cam, joel, TX + 0.3, FLOOR, -2 - 5 * k, { back: true, mode: "anda", phase: ph(0.9) }, t);
      put(out, cam, ellie, TX - 0.5, FLOOR, -2.2 - 5 * k, { back: true, mode: "anda", phase: ph(1.1, 0.4) }, t);
      break;
    }
    case "sales": {
      put(out, cam, ellie, FX + 0.3, FLOOR, 0.6, { expr: ex(t, T.vendeu, "olhosGrandes", "surprised", "pensativo", "annoyed", "sweat", "olhaLado"), maos: "segurar" }, t);
      out.fx.push({ key: "mush", cw: 280, ch: 300, draw: mushDraw, x: FX + 0.58, y: 0.76, z: 0.72, w: 0.16, h: 0.17 });
      break;
    }
    case "swear": {
      put(out, cam, ellie, TX - 0.4, FLOOR, 0.3, { expr: ex(t, T.volta, "pensativo", "worried", "marejado", "olhaBaixo", "smile_closed"), facing: 1,
        sinal: t > T.pergunta && t < T.jura ? "pergunta" : undefined, sinalT: pop(T.pergunta) }, t);
      put(out, cam, joel, TX + 0.5, FLOOR, 0.2, { expr: ex(t, T.volta, "neutral", "olhaBaixo", "olhaLado", "linha", "neutral"), facing: -1, maos: "segurar" }, t);
      watch(TX + 0.78, 0.68, 0.3);
      break;
    }
    case "second": {
      const k = u(T.perdeuf, T.qual);
      put(out, cam, joel, TX + 0.35, FLOOR, -0.5 - 4 * k, { back: true, mode: "anda", phase: ph(0.9) }, t);
      put(out, cam, ellie, TX - 0.5, FLOOR, -0.7 - 4 * k, { back: true, mode: "anda", phase: ph(1.1, 0.4) }, t);
      break;
    }
    case "endq": {
      put(out, cam, joel, GX + 0.75, FLOOR, -1.2, { expr: ex(t, T.qual, "smile", "piscadinha"), maos: "acenar", sinal: "pergunta", sinalT: pop(T.qual + 0.2) }, t);
      put(out, cam, ellie, GX - 0.2, FLOOR, -1.0, { expr: ex(t, T.qual, "feliz", "smile"), maos: "acenar" }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

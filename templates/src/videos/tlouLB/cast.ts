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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, SURP, WATER, RIP, BITE, STAYS, glide, SUBT, Crowd, CX, QX, FX, TX, MX } from "./story";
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



// ---------------- The Last of Us: Left Behind cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Ellie, 14 (same as videos/tlou): wine T-shirt over a grey long sleeve, jeans, backpack, auburn ponytail
const ELLIE: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#7a2a34", manga: "#8a8a90", pants: "#3a4a6a", calca: "jeans", boots: "#5a3a24", hat: "rabo",
  hair: "#7a4228", mochila: "#5a5a3a", estampa: undefined, skin: "#f2d2b8", build: "kid", seed: 58 });
// Ellie in winter: a heavy brown coat over it
const ELLIE_W: Outfit = { ...ELLIE, jacket: "#6a4a32", manga: "#6a4a32", cachecol: "#8a3a34" } as Outfit;
// Riley: brown skin, short dark hair, dark olive hooded jacket over a grey shirt
const RILEY: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#3e4632", manga: "#3e4632", pants: "#2e3440", calca: "jeans", boots: "#2a2018", hat: "tufos",
  hair: "#1e1410", mochila: undefined, estampa: undefined, skin: "#9a6a48", build: "kid", seed: 63 });
// Joel (from videos/tlou): teal shirt, dark hair and beard; here hurt, lying down
const JOEL: Outfit = vestirDeJogo("sobrevivente", { jacket: "#2e5a64", aberta: "#8e9094", pants: "#3a4a6a", calca: "jeans", boots: "#3a2a1e", hat: "tufos",
  hair: "#4a3424", barba: "#4a3424", mochila: undefined, skin: "#ecc8a8", seed: 47 });
// the infected (grey-green, red eyes) and the hunters (winter coats), both villains
const INFECTED: Outfit = { jacket: "#4a5444", pants: "#3a4038", boots: "#1a1c18", hat: "espetado", hair: "#a8a070", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const HUNTER: Outfit = vestirDeJogo("sobrevivente", { jacket: "#4a3a2e", aberta: undefined, pants: "#2e2e34", boots: "#1a1410", hat: "tufos", hair: "#2a2018",
  barba: "#2a2018", mochila: undefined, cachecol: "#6a2a24", skin: "#e0c0a0", vilao: true, seed: 88 });
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const ellie = W(1, ELLIE, "ellie"), ellieW = W(2, ELLIE_W, "ellieW"), riley = W(3, RILEY, "riley"), joel = W(4, JOEL, "joel"),
  inf = W(5, INFECTED, "inf"), hunter = W(6, HUNTER, "hunter");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  ellie: [...scare(SURP, 0.16), ...scare(WATER, 0.1), { t: T.rindo, tipo: "pousa", forca: 0.08 }, ...scare(T.cidade, 0.1), ...scare(RIP, 0.1),
    ...scare(T.infectados, 0.16), { t: T.qual, tipo: "pousa", forca: 0.1 }],
  ellieW: [...scare(T.inverno, 0.1), ...scare(T.kit, 0.12), { t: STAYS, tipo: "pousa", forca: 0.1 }],
  riley: [{ t: SURP, tipo: "estica", forca: 0.2 }, ...scare(WATER, 0.12), { t: RIP, tipo: "estica", forca: 0.14 }, ...scare(T.infectados, 0.14)],
  inf: [{ t: T.infectados, tipo: "estica", forca: 0.16 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { ellie: [SURP, T.infectados], riley: [RIP] };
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
/** the Firefly pendant: a ball chain and a plain bronze tag with one engraved line (no logo), in a 200x400 canvas */
const pendantDraw = (cord: boolean) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round";
  if (cord) { g.fillStyle = "#b8b4a8"; for (let y = 10; y < 250; y += 16) { g.beginPath(); g.arc(100, y, 5, 0, 7); g.fill(); } }
  g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = "#c89a4a";
  g.beginPath(); g.ellipse(100, 310, 62, 78, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#e8c47a"; g.beginPath(); g.ellipse(84, 288, 20, 30, -0.4, 0, 7); g.fill();
  g.strokeStyle = "#7a5a2a"; g.lineWidth = 6; g.beginPath(); g.moveTo(70, 330); g.quadraticCurveTo(100, 300, 130, 330); g.stroke();
  g.fillStyle = "#ffe8a0"; g.beginPath(); g.arc(100, 345, 7, 0, 7); g.fill();
};
/** a toy water pistol: orange body, blue tank (300x170, nozzle to the right) */
const waterGunDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.fillStyle = "#ff8a2a"; g.beginPath(); g.roundRect(30, 40, 220, 60, 26); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(60, 90, 50, 70, 14); g.fill(); g.stroke();
  g.fillStyle = "#3aa0ff"; g.beginPath(); g.roundRect(120, 10, 90, 40, 14); g.fill(); g.stroke();
  g.fillStyle = "#ffd23a"; g.beginPath(); g.roundRect(245, 58, 40, 24, 8); g.fill(); g.stroke();
};
/** a spray of water drops (k = drawing 0..2, "on twos") */
const sprayDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = "#bfe8ff";
  for (let i = 0; i < 7; i++) { const x = 30 + i * 52 + k * 14, y = 100 + Math.sin(i * 1.7 + k) * 26, r = 14 - Math.abs(i - 3) * 1.5;
    g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, 7); g.fill(); g.stroke(); }
};
/** the medical kit: grey-white case, green band, handle (no cross symbol) */
const kitDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.fillStyle = "#3a3a3a"; g.beginPath(); g.roundRect(100, 10, 100, 40, 14); g.stroke();
  g.fillStyle = "#e8e6de"; g.beginPath(); g.roundRect(20, 40, 260, 150, 20); g.fill(); g.stroke();
  g.fillStyle = "#4a8a5a"; g.fillRect(20, 100, 260, 30); g.strokeRect(20, 100, 260, 30);
};
/** a hanging thread for the hook shot */
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1, y = FLOOR, expr: Expr = "dazed") =>
  put(out, cam, who, x, y + 0.22 * sc, z, { mode: "stand", expr, blink: 1 }, t, sc, { roll: side * 1.48 });

/** subtitle index at time t: faces change with every subtitle (CLAUDE.md, kit comum 1) */
const subAt = (t: number) => { let i = 0; while (i < SUBT.length && SUBT[i] <= t + 0.05) i++; return i; };
/** expression for this subtitle: cycles through the list from the subtitle at `a` (never the same for 3 subtitles) */
const ex = (t: number, a: number, ...l: Expr[]): Expr => l[Math.max(0, subAt(t) - subAt(a)) % l.length];
/** weather in every scene (comum/clima.ts): a box of particles 1.5..5 m in front of the camera */
const CLIMA: Record<Crowd, [Tipo, number]> = {
  hook: ["poeira", 30], winter: ["neve", 60], alone: ["neve", 25], remember: ["poeira", 30], riley: ["poeira", 20], fireflies: ["vagalumes", 30],
  carousel: ["luzinhas", 40], booth: ["luzinhas", 25], water: ["bolhas", 30], farewell: ["poeira", 25], stay: ["petalas", 30], pendant: ["vagalumes", 35],
  bitten: ["poeira", 50], together: ["poeira", 25], y2014: ["poeira", 30], kiss: ["luzinhas", 40], kit: ["neve", 70], shelter: ["neve", 15], endq: ["poeira", 15],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  let tt = t;
  if (crowd === "together") tt = 60.9 + (t - 60.9) * 0.35;                       // the dust slows down: their last hours
  if (crowd === "shelter" && t > STAYS) tt = STAYS + (t - STAYS) * 0.4;         // slow snow at "this time, she stays"
  if (n <= 0) return;
  FWD.crossVectors(UP, cam.right).normalize();
  const c = cam.pos.clone().addScaledVector(FWD, 3.2), sm = 2.4;
  for (const f of particulas(tipo, tt, { x: [c.x - sm, c.x + sm], y: [c.y - 2.2, c.y + 1.8], z: [c.z - sm, c.z + sm] }, n, 7)) out.fx.push(f as FxPlace);
};

/** hand height of a kid card (where props are drawn) */
const HAND = 0.5;
/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  SNOW = ["winter", "kit"].includes(s.crowd);
  WET = false;
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const pendant = (x: number, y: number, z: number, h = 0.22, cord = false, rot = 0, op?: number) =>
    out.fx.push({ key: `pendant|${cord}`, cw: 200, ch: 400, draw: pendantDraw(cord), x, y, z, w: h * 0.5, h, rot, ...(op !== undefined ? { soft: true, op } : {}) } as FxPlace);
  const gun = (x: number, z: number, flip: boolean) => out.fx.push({ key: "wgun", cw: 300, ch: 170, draw: waterGunDraw, x, y: HAND + 0.05, z, w: flip ? -0.26 : 0.26, h: 0.15 });
  const spray = (x: number, z: number, flip: boolean) => { const k = Math.floor(t * 15) % 3;
    out.fx.push({ key: `spray|${k}`, cw: 400, ch: 200, draw: sprayDraw(k), x, y: HAND + 0.12, z, w: flip ? -0.5 : 0.5, h: 0.25 }); };
  const medkit = (x: number, y: number, z: number, h = 0.2) => out.fx.push({ key: "medkit", cw: 300, ch: 200, draw: kitDraw, x, y, z, w: h * 1.5, h });
  switch (s.crowd) {
    case "hook": {
      if (t < T.foi) pendant(MX + 0.6, 1.25, -3.2, 0.5, true, 0.04 * Math.sin(t * 2.1));
      else pendant(MX + 0.6, 1.3, -3.2, 0.3, true, 0.04 * Math.sin(t * 2.1));
      glow(out, "rgba(190,200,255,0.8)", MX + 0.6, 2.6, -3.6, 2.4, 0.35);
      break;
    }
    case "winter": {
      lie(out, cam, joel, FX + 1.25, 0.5, t, 1, 1, FLOOR, ex(t, T.inverno, "dazed", "pained", "dazed") as Expr);
      put(out, cam, ellieW, FX - 0.7, FLOOR, 0.8, { expr: ex(t, T.inverno, "assustado", "worried", "marejado", "determined"), facing: 1,
        maos: t > T.muito && t < T.emboscada ? "boca" : undefined }, t);
      break;
    }
    case "alone": {
      const k = u(T.ellie, T.abandonado - 0.3), z = 1.5 - 3.5 * glide(k);
      put(out, cam, ellieW, MX - 0.2, FLOOR, z, { expr: ex(t, T.ellie, "determined", "worried", "sweat", "determined"), ...(k < 1 ? { mode: "anda", phase: ph(1.3) } : {}),
        prop: "torch" }, t);
      glow(out, "rgba(255,245,200,0.9)", MX - 0.05, HAND + 0.1, z + 0.1, 0.8, 0.7);
      break;
    }
    case "remember": {
      put(out, cam, ellieW, MX - 1.6, FLOOR, -3.0, { expr: ex(t, T.dentro, "olhaLado", "surprised", "marejado"), facing: -1, maos: t > T.outra ? "peito" : undefined }, t);
      if (t > T.outra) glow(out, "rgba(200,140,255,0.9)", MX - 2.6, 1.2, -4.0, 2.6 * pop(T.outra), 0.5);
      break;
    }
    case "riley": {
      const k = glide(clamp01((t - SURP + 0.25) / 0.2));
      put(out, cam, ellie, CX - 0.35, FLOOR, -1.9, { expr: ex(t, T.semanas, "neutral", "tedio", "assustado", "olhosGrandes", "feliz"), facing: 1 }, t);
      if (t > SURP - 0.25) put(out, cam, riley, CX + 1.0 - 0.55 * k, FLOOR, -2.6 + 0.4 * k, { expr: ex(t, T.surpresa, "laugh", "piscadinha", "smile"), facing: -1,
        maos: t < T.nome ? "acenar" : undefined }, t);
      break;
    }
    case "fireflies": {
      const walk = t > T.leva, k = u(T.leva, T.andam), z0 = walk ? -7 + 2.5 * k : 0;
      if (!walk) {
        put(out, cam, riley, MX + 0.5, FLOOR, -3.2, { expr: ex(t, T.entrou, "smile", "determined", "smile_closed"), facing: -1, maos: "segurar" }, t);
        pendant(MX + 0.45, HAND + 0.1, -3.1, 0.26);
        put(out, cam, ellie, MX - 0.45, FLOOR, -3.0, { expr: ex(t, T.entrou, "annoyed", "emburrado", "olhaLado"), facing: 1 }, t);
      } else {
        put(out, cam, riley, MX + 0.4, FLOOR, z0 - 0.2, { expr: "smile", mode: "anda", phase: ph(1.3) }, t);
        put(out, cam, ellie, MX - 0.4, FLOOR, z0, { expr: ex(t, T.leva, "surprised", "olhosGrandes"), mode: "anda", phase: ph(1.3, 0.5) }, t);
      }
      break;
    }
    case "carousel": {
      put(out, cam, ellie, MX - 3.45, FLOOR, -8.8, { expr: ex(t, T.andam, "laugh", "feliz"), facing: 1, sinal: "nota", sinalT: pop(T.andam + 0.2) }, t);
      put(out, cam, riley, MX - 2.55, FLOOR, -8.8, { expr: ex(t, T.andam, "smile", "laugh"), facing: -1, maos: "acenar" }, t);
      break;
    }
    case "booth": {
      const arcade = t > T.jogam, bx = arcade ? MX + 3.6 : MX - 3.6;
      const faces: Expr[] = ["piscadinha", "gatinho", "laugh", "estrelas", "feliz"];
      const fi = Math.floor((t - T.fotos) / 0.55);
      put(out, cam, ellie, bx - 0.4, FLOOR, 0.8, { expr: arcade ? ex(t, T.jogam, "determined", "laugh") : faces[fi % 5], facing: 1, maos: arcade ? undefined : "paz" }, t);
      put(out, cam, riley, bx + 0.4, FLOOR, 0.8, { expr: arcade ? ex(t, T.jogam, "grin", "feliz") : faces[(fi + 2) % 5], facing: -1, maos: arcade ? "segurar" : "pazDupla" }, t);
      break;
    }
    case "water": {
      const fight = t > WATER - 0.2, k = Math.floor(t * 3) % 2;
      put(out, cam, ellie, MX - 0.55, FLOOR, -3.5, { expr: ex(t, T.fazem, "determined", "laugh", "feliz", "laugh", "smile"), facing: 1 }, t);
      put(out, cam, riley, MX + 0.55, FLOOR, -3.7, { expr: ex(t, T.fazem, "grin", "surprised", "laugh", "feliz", "laugh"), facing: -1 }, t);
      gun(MX - 0.35, -3.45, false); gun(MX + 0.35, -3.65, true);
      if (fight) { if (k) spray(MX - 0.05, -3.5, false); else spray(MX + 0.05, -3.7, true); }
      if (fight) burst(out, "wsplash", t - WATER, MX + 0.5, 0.95, -3.6, 0.6, "#bfe8ff", 0.4);
      break;
    }
    case "farewell": {
      put(out, cam, riley, MX + 0.45, FLOOR, -16.8, { expr: ex(t, T.conta, "worried", "olhaBaixo", "sad", "marejado"), facing: -1, maos: t > T.aquela ? "peito" : undefined }, t);
      put(out, cam, ellie, MX - 0.45, FLOOR, -16.8, { expr: ex(t, T.conta, "neutral", "surprised", "shock", "marejado", "marejado"), facing: 1,
        blink: t > T.aquela ? 0 : undefined }, t);
      break;
    }
    case "stay": {
      const asks = t > T.pede, sway = 0.07 * Math.sin(Math.floor(t * 6) / 6 * 4.2);
      put(out, cam, ellie, MX - 0.45, 0.6, -19, { expr: ex(t, T.dancam, "laugh", "feliz", "marejado", "chorando"), facing: 1, reach: asks ? 1 : undefined,
        blink: asks ? 0 : undefined, encolher: asks ? 0.2 + 0.2 * soluco(t, 0.7) : 0 }, t, 1, asks ? {} : { tilt: sway });
      put(out, cam, riley, MX + 0.45, 0.6, -19, { expr: ex(t, T.dancam, "laugh", "smile", "worried", "marejado"), facing: -1, reach: asks ? -1 : undefined }, t, 1,
        asks ? {} : { tilt: -sway });
      pendant(MX + 0.45, 0.6 + 0.8, -18.92, 0.2);
      break;
    }
    case "pendant": {
      const ripped = t > RIP, kissing = t > T.beija - 0.3;
      put(out, cam, riley, MX + 0.45, 0.6, -19, { expr: ex(t, 50.0, "determined", "smile", "love", "apaixonado"), facing: -1, maos: !ripped ? "peito" : undefined,
        headTilt: kissing ? -6 : 0, sinal: kissing ? "coracao" : undefined, sinalT: pop(T.beija) }, t);
      put(out, cam, ellie, MX - 0.45, 0.6, -19, { expr: ex(t, 50.0, "marejado", "olhosGrandes", "shy", "apaixonado"), facing: 1, headTilt: kissing ? 6 : 0,
        sinal: kissing ? "coracao" : undefined, sinalT: pop(T.beija + 0.1) }, t);
      if (!ripped) pendant(MX + 0.45, 0.6 + 0.8, -18.92, 0.2);
      else { const k = clamp01((t - RIP) / 0.7); pendant(MX + 0.45 + 1.2 * k, 0.6 + 0.85 + 0.5 * Math.sin(k * Math.PI) - 1.4 * k * k, -18.8, 0.13, false, k * 6); }
      break;
    }
    case "bitten": {
      const run = t > T.fogem;
      if (!run) {
        put(out, cam, ellie, MX - 0.45, 0.6, -19, { expr: ex(t, T.mas, "olhaLado", "assustado"), facing: 1 }, t);
        put(out, cam, riley, MX + 0.45, 0.6, -19, { expr: ex(t, T.mas, "surprised", "assustado"), facing: -1 }, t);
        const k = u(T.infectados - 0.3, T.fogem);
        for (const [x, i] of [[-2.2, 0], [2.4, 1], [0.9, 2]] as [number, number][])
          put(out, cam, inf, MX + x, FLOOR, -24 + 3 * k, { expr: "zombie", facing: x < 0 ? 1 : -1, mode: "anda", phase: ph(0.9, i * 0.3), encolher: 0.35 }, t, 1.05);
      } else {
        const k = u(T.fogem, BITE);
        put(out, cam, ellie, MX - 0.4, FLOOR, -8 + 4.5 * k, { expr: "assustado", mode: "anda", phase: ph(2.2) }, t);
        put(out, cam, riley, MX + 0.4, FLOOR, -8.3 + 4.5 * k, { expr: "sweat", mode: "anda", phase: ph(2.2, 0.5) }, t);
        for (const [x, i] of [[-1.4, 0], [1.6, 1]] as [number, number][])
          put(out, cam, inf, MX + x, FLOOR, -13 + 4 * k, { expr: "zombie", mode: "anda", phase: ph(1.6, i * 0.4), encolher: 0.35 }, t, 1.05, { op: 0.9 } as Partial<Place>);
      }
      break;
    }
    case "together": {
      put(out, cam, ellie, MX - 0.35, FLOOR, -3.4, { expr: ex(t, 60.9, "marejado", "chorando", "berreiro", "berreiro", "olhaBaixo"), facing: 1, blink: 0,
        encolher: 0.3 + 0.3 * soluco(t, 1), maos: t > T.escolhem && t < T.soque ? "rosto" : undefined }, t);
      put(out, cam, riley, MX + 0.35, FLOOR, -3.4, { expr: ex(t, 60.9, "marejado", "chorando", "smile_closed", "marejado", "olhaLado"), facing: -1,
        encolher: 0.2 + 0.2 * soluco(t + 0.4, 0.7) }, t);
      glow(out, "rgba(160,170,255,0.8)", MX, 2.4, -4.2, 2.6, 0.3);
      break;
    }
    case "y2014": {
      pendant(MX + 1.6, 0.02, -19.0, 0.13, false, 1.4);
      break;
    }
    case "kiss": {
      put(out, cam, ellie, MX - 0.45, 0.6, -19, { expr: ex(t, T.beijo, "shy", "estrelas", "feliz"), facing: 1, sinal: "brilho", sinalT: pop(T.premio) }, t);
      put(out, cam, riley, MX + 0.45, 0.6, -19, { expr: ex(t, T.beijo, "smile", "feliz", "piscadinha"), facing: -1 }, t);
      if (t > T.premio) out.fx.push({ key: `stars|${Math.floor(t * 6) % 3}`, cw: 400, ch: 400, draw: (p) => fxStars(p, (Math.floor(t * 6) % 3) / 3),
        x: MX, y: 2.4, z: -19.2, w: 1.4, h: 1.4 });
      break;
    }
    case "kit": {
      const run = t > T.passa;
      if (!run) {
        put(out, cam, ellieW, TX + 1.2, FLOOR, -3.6, { expr: ex(t, T.volta, "worried", "sweat", "estrelas", "determined"), facing: 1, maos: t > T.kit ? "segurar" : undefined }, t);
        if (t > T.kit) medkit(TX + 1.25, HAND, -3.5, 0.18);
      } else {
        const k = u(T.passa, 83.4);
        put(out, cam, ellieW, TX - 0.2, FLOOR, -6 + 5 * k, { expr: ex(t, T.passa, "assustado", "determined", "sweat"), mode: "anda", phase: ph(2.0) }, t);
        medkit(TX - 0.05, HAND, -5.9 + 5 * k, 0.16);
        put(out, cam, inf, TX + 2.4, FLOOR, -12, { expr: "zombie", facing: -1, mode: "anda", phase: ph(0.9) }, t, 1.05, { op: 0.75 } as Partial<Place>);
        if (t > T.homens - 0.2) for (const [x, i] of [[-2.6, 0], [-3.4, 1]] as [number, number][])
          put(out, cam, hunter, TX + x, FLOOR, -14 - i, { expr: "stern", facing: 1 }, t, 1, { op: 0.7 } as Partial<Place>);
      }
      break;
    }
    case "shelter":
    case "endq": {
      lie(out, cam, joel, QX + 1.6, 0.3, t, 1, 1, FLOOR, t > STAYS ? "smile_closed" : "dazed");
      glow(out, "rgba(255,150,60,0.9)", QX + 0.2, 0.5, -1.4, 2.2 * (0.9 + 0.1 * Math.sin(t * 17)), 0.6);
      const end = s.crowd === "endq";
      put(out, cam, ellieW, QX - 0.5, FLOOR, -0.5, { expr: end ? ex(t, T.qual, "smile", "piscadinha") : ex(t, 83.4, "worried", "determined", "marejado", "chorando", "smile_closed", "smile"),
        facing: 1, maos: end ? "acenar" : t > T.perdeu && t < STAYS ? "peito" : undefined, blink: !end && t > T.perdeu && t < STAYS ? 0 : undefined,
        sinal: end ? "pergunta" : undefined, sinalT: pop(T.qual + 0.2) }, t);
      if (!end && t > T.perdeu && t < T.ela + 0.5) pendant(QX - 1.1, 1.55, -0.6, 0.22, true, 0.05 * Math.sin(t * 2), 0.7 * clamp01((t - T.perdeu) / 0.6));
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, SHOOT, KILL, CUT, glide, beastY, SUBT, Crowd, BX, CX, LX, DX, QX, FX, WX, GX } from "./story";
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



// ---------------- Resident Evil 7 cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Ethan: dark grey jacket over a light T-shirt, jeans, short brown hair; after the chainsaw his hands are bandaged
const ETHAN: Outfit = vestirDeJogo("sobrevivente", { jacket: "#3a3e46", aberta: "#d8d4c8", pants: "#3a4a6a", calca: "jeans", boots: "#2a2420", hat: "hair",
  hair: "#5a3e2a", barba: undefined, mochila: undefined, skin: "#f2d4b8", seed: 47 });
const ETHAN_F: Outfit = { ...ETHAN, luvas: "#f2eee4" };
// Mia: grey long-sleeve top, jeans, brown hair tied back; infected = grey skin, red eyes inside the eyes, villain face
const MIA: Outfit = { jacket: "#8a8a90", pants: "#3a4a6a", calca: "jeans", boots: "#2a2420", hat: "rabo", hair: "#5a3a26", cap: "#3a2418", skin: "#f4d8c2",
  gola: "#8a8a90", golaForma: "redonda", fofo: true, seed: 52 };
const MIA_Z: Outfit = { ...MIA, skin: "#b0a8a0", jacket: "#6a6a70", olhos: "#ff2a1e", vilao: true };
// Jack Baker: bald, dirty white T-shirt, brown trousers, suspenders look (belt), the villain face
const JACK: Outfit = { jacket: "#d8d0bc", pants: "#5a4430", boots: "#2a1e18", hat: null, skin: "#e8c4a4", belt: "#3a2418", barba: undefined,
  gola: "#d8d0bc", golaForma: "redonda", fofo: true, seed: 63, vilao: true };
const JACK_Z: Outfit = { ...JACK, skin: "#c0a490", jacket: "#b8ac94", olhos: "#ff2a1e" };
// Marguerite: a dirty long dress, hair in a bun; Lucas: cap, hoodie
const MARG: Outfit = { jacket: "#6a5a4a", pants: "#6a5a4a", dress: "#6a5a4a", boots: "#2a2018", hat: "rabo", hair: "#3a2a1e", cap: "#2a1a12", skin: "#d8bca0",
  fofo: true, seed: 66, vilao: true, olhos: "#ff2a1e" };
const LUCAS: Outfit = { jacket: "#8a6a3a", pants: "#3a3a34", boots: "#1e1a18", hat: "cap", cap: "#a8382a", hair: "#2a1e18", skin: "#e8c8a8", hoodie: true,
  fofo: true, seed: 69, vilao: true };
// Zoe: tank top, brown hair tied back, the good one (round, sweet)
const ZOE: Outfit = vestirDeJogo("aventureira", { jacket: "#c8c0a8", manga: undefined, pants: "#3a3a44", hat: "rabo", hair: "#4a2e1e", cap: "#2a1a12",
  luvas: undefined, coldre: undefined, mochila: undefined, cinturao: undefined, skin: "#f2d6bc", seed: 72 });
// Eveline: a little girl in a black dress, long black hair; the old lady in the wheelchair (grey hair, pale)
const EVE: Outfit = { jacket: "#18161c", pants: "#18161c", dress: "#18161c", boots: "#0e0c10", hat: "long", hair: "#141018", skin: "#f0dcd0", build: "kid",
  fofo: true, seed: 75, vilao: true };
const EVE_Z: Outfit = { ...EVE, olhos: "#ff2a1e", skin: "#d8c8c4" };
const OLD: Outfit = { jacket: "#5a5058", pants: "#5a5058", dress: "#5a5058", boots: "#2a2428", hat: "long", hair: "#d8d4d0", skin: "#c8b8b0", fofo: true, seed: 78 };
const OLD_Z: Outfit = { ...OLD, olhos: "#ff2a1e", vilao: true };
// the giant Eveline in the swamp: the mould, dark and grey, red eyes
const EVE_M: Outfit = { ...EVE, jacket: "#2a2a26", dress: "#2a2a26", pants: "#2a2a26", skin: "#7a7a6e", hair: "#1a1a16", olhos: "#ff2a1e" };
// Chris (RE7 ending): black tactical jacket, short hair
const CHRIS: Outfit = vestirDeJogo("soldado", { jacket: "#1e2026", colete: "#2a2e36", pants: "#2a2a30", hat: "hair", hair: "#4a3424", skin: "#e8c09a", seed: 31 });
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const ethan = W(1, ETHAN, "ethan"), ethanF = W(1, ETHAN_F, "ethanF"), mia = W(2, MIA, "mia"), miaZ = W(2, MIA_Z, "miaZ"), jack = W(3, JACK, "jack"),
  jackZ = W(3, JACK_Z, "jackZ"), marg = W(4, MARG, "marg"), lucas = W(5, LUCAS, "lucas"), zoe = W(6, ZOE, "zoe"), eve = W(7, EVE, "eve"),
  eveZ = W(7, EVE_Z, "eveZ"), old = W(8, OLD, "old"), oldZ = W(8, OLD_Z, "oldZ"), eveM = W(7, EVE_M, "eveM"), chris = W(9, CHRIS, "chris");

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
/** puffs rising from a point (smoke, or the green virus mist) */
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
/** two red eyes on a zombie card (head height hy) */
/** red eyes are drawn inside the eyes now (Outfit.olhos); kept as a no-op so the scenes read the same */
const eyes = (_out: Stage, _x: number, _hy: number, _z: number, _sc = 1) => {};
const INK = "#241726";
const FLOOR = 0, STAGE = 0.48;
/** the chainsaw (side view, blade to the right), no brand: orange body, grey bar, teeth; running = teeth shifted */
const sawDraw = (run: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.fillStyle = "#9aa0a8"; g.beginPath(); g.roundRect(250, 100, 330, 70, 35); g.fill(); g.stroke();
  g.fillStyle = "#3a3a40"; for (let x = 262 + (run % 2) * 14; x < 570; x += 28) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x + 10, 84); g.lineTo(x + 20, 100); g.fill(); g.beginPath(); g.moveTo(x, 170); g.lineTo(x + 10, 186); g.lineTo(x + 20, 170); g.fill(); }
  g.fillStyle = "#e07a1e"; g.beginPath(); g.roundRect(40, 70, 240, 140, 30); g.fill(); g.stroke();
  g.fillStyle = "#2a2a30"; g.beginPath(); g.roundRect(70, 30, 150, 50, 22); g.fill(); g.stroke();
  g.fillStyle = "#f2c23a"; g.fillRect(70, 110, 160, 16);
};
/** the wheelchair, side view */
const chairDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = "round";
  g.fillStyle = "#3a3a40"; g.beginPath(); g.arc(170, 300, 90, 0, 7); g.stroke(); g.beginPath(); g.arc(170, 300, 16, 0, 7); g.fill();
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineWidth = 4; g.beginPath(); g.moveTo(170, 300); g.lineTo(170 + Math.cos(a) * 86, 300 + Math.sin(a) * 86); g.stroke(); }
  g.lineWidth = 12; g.beginPath(); g.arc(330, 360, 30, 0, 7); g.stroke();
  g.strokeStyle = "#6a6a72"; g.beginPath(); g.moveTo(110, 60); g.lineTo(130, 220); g.lineTo(320, 220); g.lineTo(330, 330); g.stroke();
  g.fillStyle = "#5a3a3a"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(118, 190, 210, 36, 10); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(96, 60, 40, 150, 12); g.fill(); g.stroke();
};
/** the serum: a syringe with green liquid */
const serumDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8;
  g.fillStyle = "#e8f0f0"; g.beginPath(); g.roundRect(60, 100, 300, 70, 20); g.fill(); g.stroke();
  g.fillStyle = "#5aff8a"; g.beginPath(); g.roundRect(70, 110, 200, 50, 14); g.fill();
  g.fillStyle = "#3a3a40"; g.fillRect(360, 122, 40, 26); g.strokeRect(360, 122, 40, 26);
  g.beginPath(); g.moveTo(400, 135); g.lineTo(480, 135); g.lineWidth = 6; g.stroke();
  g.fillStyle = "#3a3a40"; g.fillRect(10, 90, 50, 90); g.strokeRect(10, 90, 50, 90);
};
/** a VR headset (no brand), seen from the front-top */
const vrDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.strokeStyle = "#2a2a30"; g.lineWidth = 22; g.beginPath(); g.ellipse(250, 150, 210, 110, 0, Math.PI, 0); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 10; g.fillStyle = "#f2f0ec"; g.beginPath(); g.roundRect(80, 120, 340, 170, 60); g.fill(); g.stroke();
  g.fillStyle = "#1e1e26"; g.beginPath(); g.roundRect(110, 150, 280, 100, 40); g.fill();
  g.fillStyle = "#4ad8ff"; for (const x of [180, 320]) { g.beginPath(); g.arc(x, 200, 22, 0, 7); g.fill(); }
};
/** the ropes over Ethan at the dinner table (a card just in front of his body) */
const ropeDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = "round";
  for (const y of [70, 170]) { g.strokeStyle = INK; g.lineWidth = 34; g.beginPath(); g.moveTo(20, y); g.quadraticCurveTo(250, y + 30, 480, y); g.stroke();
    g.strokeStyle = "#c8a46a"; g.lineWidth = 22; g.stroke(); g.strokeStyle = "#8a6a3a"; g.lineWidth = 4; g.setLineDash([14, 14]); g.stroke(); g.setLineDash([]); }
};
/** the dinner plates: a grey mess on each (no gore) */
const plateDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = INK; g.lineWidth = 8;
  g.fillStyle = "#e8e4d8"; g.beginPath(); g.ellipse(128, 128, 110, 110, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#6a6a4a"; g.beginPath(); g.ellipse(128, 128, 60, 50, 0.4, 0, 7); g.fill();
  g.fillStyle = "#4a5a3a"; for (const [x, y] of [[110, 110], [150, 140], [120, 150]]) { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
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
  hook: ["poeira", 40], lost: ["poeira", 25], msg: ["poeira", 15], road: ["poeira", 45], basement: ["poeira", 40], saw: ["poeira", 60], dinner: ["poeira", 30],
  jack: ["poeira", 40], fungus: ["poeira", 80], eveline: ["poeira", 60], zoe: ["poeira", 25], old: ["poeira", 40], fight: ["chuva", 70],
  chris: ["poeira", 40], facts: ["poeira", 40], vr: ["poeira", 25], lesson: ["poeira", 35], end: ["petalas", 30],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  // the weather follows the feeling (kit comum 12: climaNoTempo)
  let tt = t;
  if (crowd === "saw" && t > CUT) tt = CUT + (t - CUT) * 0.25;                                  // the dust hangs after the cut
  if (crowd === "fight" && t > KILL) n = Math.round(70 * (1 - clamp01((t - KILL) / 1.2)));      // the rain stops when Eveline falls
  if (crowd === "lesson" && t > T.holding) tt = T.holding + (t - T.holding) * 0.4;              // slow dust once he holds her hand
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
  WET = s.crowd === "fight" && t < KILL + 1;
  SNOW = false;
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  /** the chainsaw held at hand height beside someone at (x, z); dir = blade side */
  const saw = (x: number, y: number, z: number, dir: number, up = 0) => out.fx.push({ key: `saw|${Math.floor(t * 20) % 2}|${dir}`, cw: 600, ch: 260,
    draw: sawDraw(Math.floor(t * 20) % 2), x: x + dir * 0.45, y: y + 0.5 + up, z: z + 0.08, w: 0.95 * dir, h: 0.42, rot: dir * up * 0.6 });
  const mould = (x: number, z: number, n = 5, size = 1.2, op = 0.35) => smoke(out, t, x, 0.1, z, n, size, op);
  switch (s.crowd) {
    case "hook": {
      put(out, cam, miaZ, BX - 0.55, FLOOR, -1.6, { expr: "grin" }, t);
      saw(BX - 0.55, FLOOR, -1.6, 1, 0.25);
      put(out, cam, ethan, BX + 0.45, FLOOR, 0.6 - 0.25 * u(T.andfoi, T.cortou), { expr: ex(t, 0, "assustado", "shock", "sweat"), encolher: 0.3 }, t);
      break;
    }
    case "lost": case "msg": {
      const phone = t > T.until - 0.2;
      put(out, cam, ethan, QX + 0.2, FLOOR, -0.2, { expr: ex(t, T.lost, "sad", "olhaBaixo", "pensativo", "surprised", "worried"), maos: phone ? undefined : "bolso",
        prop: phone ? "phone" : null, sinal: t > T.msg && t < T.come ? "exclamacao" : undefined, sinalT: clamp01((t - T.msg) / 0.3) }, t);
      if (s.crowd === "msg") {
        const n = t > T.come + 0.5 ? 2 : 1;
        out.fx.push({ key: `chat|mia|${n}`, cw: 360, ch: 720, draw: (p) => celular(p.g, chat({ nome: "Mia", status: "visto há 3 anos", hora: "02:13",
          msgs: [{ de: "outro", txt: "Ethan..." }, { de: "outro", txt: "Vem me buscar." }] }, n)), x: QX + 0.36, y: 1.0, z: 0.15, w: 0.24, h: 0.48 });
      }
      break;
    }
    case "road": {
      const z = 2.4 - 1.1 * (t - T.path);
      put(out, cam, ethan, FX + 0.35, FLOOR, Math.max(-4, z), { mode: z > -4 ? "anda" : "stand", phase: ph(1.5), expr: ex(t, T.path, "determined", "worried", "pensativo", "sweat", "assustado") }, t);
      break;
    }
    case "basement": {
      const turn = t > T.notmia;
      put(out, cam, turn ? miaZ : mia, BX - 0.4, FLOOR, -2.4, turn ? { expr: ex(t, T.notmia, "grin") } : { back: t < T.basement + 0.4, expr: ex(t, T.finds, "sad", "olhaBaixo", "worried") }, t);
      put(out, cam, ethan, BX + 0.55, FLOOR, 0.6, t < T.but ? { back: true } : { expr: ex(t, T.but, "surprised", "assustado"), facing: -1 }, t);
      break;
    }
    case "saw": {
      const cut = t > CUT, z = -1.4 + 0.9 * glide(u(T.saw, CUT));
      put(out, cam, miaZ, BX - 0.2, FLOOR, z, { expr: ex(t, T.saw, "grin", "laugh"), facing: 1 }, t);
      saw(BX - 0.2, FLOOR, z, 1, cut ? -0.15 : 0.3 * Math.sin(t * 5));
      if (cut) lie(out, cam, ethanF, BX + 0.6, 0.0, t, 1, 1);
      else put(out, cam, ethan, BX + 0.95, FLOOR, -0.1, { expr: ex(t, T.saw, "assustado", "shock"), encolher: 0.4, facing: -1 }, t);
      burst(out, "cut", t - CUT, BX + 0.42, 0.62, 0.05, 0.7, "#ffd07a", 0.3);
      break;
    }
    case "dinner": {
      const red = t > T.welcome;
      put(out, cam, jack, DX - 0.25, FLOOR, -2.0, { expr: ex(t, T.wakes, "grin", "stern", "grin", "laugh", "piscadinha", "grin"), fala: t > T.welcome && t < T.jack ? talk(t) : 0,
        maos: t > T.welcome ? "acenar" : undefined }, t);
      put(out, cam, marg, DX - 1.25, FLOOR, -2.1, { expr: ex(t, T.wakes, "grin", "laugh", "stern") }, t);
      put(out, cam, lucas, DX + 0.75, FLOOR, -2.1, { expr: ex(t, T.wakes, "annoyed", "grin", "tedio"), maos: "bolso" }, t);
      put(out, cam, ethanF, DX + 1.6, FLOOR, -0.6, { expr: ex(t, T.wakes, "dazed", "assustado", "shock", "sweat", "nervous", "assustado"), encolher: 0.3, facing: -1 }, t);
      out.fx.push({ key: "ropes", cw: 500, ch: 240, draw: ropeDraw, x: DX + 1.6, y: 0.78, z: -0.55, w: 0.62, h: 0.3 });
      for (const x of [-1.0, -0.25, 0.55]) out.fx.push({ key: "plate", cw: 256, ch: 256, draw: plateDraw, x: DX + x, y: 0.815, z: -1.0, w: 0.32, h: 0.32, flat: true });
      if (red) glow(out, "rgba(255,90,60,0.6)", DX - 0.25, 1.9, -2.2, 2.6, 0.5);
      break;
    }
    case "jack": {
      const up = t > T.gets;
      if (up) put(out, cam, jackZ, DX - 0.6, FLOOR, 1.2, { expr: ex(t, T.gets, "grin", "laugh") }, t);
      else lie(out, cam, jack, DX - 0.6, 1.2, t, 1, -1);
      put(out, cam, ethanF, DX + 1.3, FLOOR, 1.8, { expr: up ? ex(t, T.gets, "shock", "assustado") : ex(t, T.jack, "determined", "sweat"), prop: "pistol", facing: -1 }, t);
      burst(out, "shot", t - SHOOT, DX + 0.78, 0.72, 1.85, 0.5, "#ffe08a", 0.25);
      break;
    }
    case "fungus": {
      put(out, cam, marg, CX - 0.5, FLOOR, -3.0, { expr: ex(t, T.mother, "grin", "pained", "zombie"), maos: t > T.infected ? "boca" : undefined }, t);
      put(out, cam, lucas, CX + 0.6, FLOOR, -4.2, { expr: ex(t, T.mother, "laugh", "grin", "annoyed"), encolher: t > T.infected ? 0.3 : 0 }, t);
      mould(CX - 0.4, -3.2, 6, 1.4, 0.4); mould(CX + 0.5, -4.6, 4, 1.2, 0.3);
      break;
    }
    case "eveline": {
      const fam = t > T.family;
      put(out, cam, t > T.eveline ? eveZ : eve, CX, FLOOR, -6.5, { expr: ex(t, T.controls, "neutral", "grin", "piscadinha", "grin", "sad", "olhaBaixo") }, t, 0.78);
      if (fam) { put(out, cam, jackZ, CX - 0.9, FLOOR, -7.4, { expr: "grin" }, t); put(out, cam, marg, CX + 0.9, FLOOR, -7.4, { expr: "grin" }, t);
        put(out, cam, lucas, CX + 0.2, FLOOR, -8.2, { expr: "grin" }, t); }
      mould(CX, -6.8, 4, 0.8, 0.2);
      break;
    }
    case "zoe": {
      const give = t > T.only && t < T.choose;
      put(out, cam, zoe, LX - 0.55, FLOOR, -0.8, { expr: ex(t, T.zoe, "worried", "smile", "determined", "worried", "sad"), give: give ? 1 : undefined }, t);
      put(out, cam, ethanF, LX + 0.7, FLOOR, -0.4, { expr: ex(t, T.zoe, "neutral", "worried", "pensativo", "olhaLado", "sweat"),
        sinal: t > T.choose ? "pergunta" : undefined, sinalT: clamp01((t - T.choose) / 0.3) }, t);
      if (t > T.mia) put(out, cam, miaZ, LX - 1.6, FLOOR, -1.6, { expr: "sad" }, t, 1);
      out.fx.push({ key: "serum", cw: 500, ch: 260, draw: serumDraw, x: give ? LX + 0.08 : LX + 0.05, y: give ? 0.95 : 0.82, z: give ? -0.5 : -0.6, w: 0.3, h: 0.16, flat: !give });
      glow(out, "rgba(90,255,140,0.8)", LX + 0.05, give ? 0.95 : 0.85, -0.55, 0.35, 0.8);
      break;
    }
    case "old": {
      const was = t > T.was;
      out.fx.push({ key: "chair", cw: 400, ch: 420, draw: chairDraw, x: CX, y: 0.5, z: -3.45, w: 1.0, h: 1.05 });
      put(out, cam, was ? oldZ : old, CX + 0.05, FLOOR, -3.4, { expr: was ? ex(t, T.was, "grin") : ex(t, T.oldlady, "sleepy", "dazed", "olhaBaixo"), encolher: 0.5 }, t, 0.85);
      if (was) { put(out, cam, eveZ, CX - 0.75, FLOOR, -3.9, { expr: "grin", sinal: "exclamacao", sinalT: clamp01((t - T.was) / 0.3) }, t, 0.72); mould(CX, -3.6, 5, 1.2, 0.35); }
      break;
    }
    case "fight": {
      const fell = t > KILL + 0.3;
      put(out, cam, ethanF, WX + 0.25, 0.05, -1.6, fell ? { expr: ex(t, KILL, "relief", "smile_closed") } : t > T.ends ? { expr: ex(t, T.ends, "determined", "stern"), prop: "pistol" } : { back: true, prop: "pistol" }, t);
      const by = beastY(t);
      if (by > -6.5) put(out, cam, eveM, WX, by, -12, { expr: "grin", encolher: 0.2 }, t, 4.5, { roll: t > KILL ? 0.3 * clamp01((t - KILL) / 1) : 0.0001 });
      if (t > T.ends) burst(out, "kill", t - KILL, WX - 0.2, 0.75, -1.5, 0.5, "#ffe08a", 0.25);
      burst(out, "beast", t - KILL - 0.15, WX, by + 3.0, -12.5, 4, "#c8c8a8", 0.6);
      if (t > KILL) smoke(out, t, WX, 0, -12, 8, 3.5, 0.5 * (1 - clamp01((t - KILL - 1) / 1.5)));
      break;
    }
    case "chris": {
      const down = t > T.who;
      put(out, cam, ethanF, WX - 0.3, 0.05, -1.4, { expr: ex(t, T.finally, "relief", "surprised", "smile"), }, t);
      put(out, cam, mia, WX - 1.0, 0.05, -1.8, { expr: ex(t, T.finally, "sad", "surprised", "smile_closed") }, t);
      if (down) put(out, cam, chris, WX + 1.0, 0.05, -2.6 + 0.8 * glide(u(T.who, T.chris)), { mode: t < T.chris ? "anda" : "stand", phase: ph(1.5),
        expr: ex(t, T.who, "determined", "smile"), facing: t > T.chris ? -1 : 0, reach: t > T.chris + 0.4 ? -1 : undefined }, t);
      break;
    }
    case "facts": {
      const z = -1 - 0.6 * (t - T.game);
      put(out, cam, ethan, FX + 0.35, FLOOR, z, { mode: "anda", phase: ph(1.5), expr: "determined" }, t);
      break;
    }
    case "vr": {
      out.fx.push({ key: "vr", cw: 500, ch: 320, draw: vrDraw, x: GX - 2.0, y: 0.96, z: -1.9, w: 0.42, h: 0.27 });
      if (t > T.vr) glow(out, "rgba(80,220,255,0.7)", GX - 2.0, 0.95, -1.95, 0.5 + 0.06 * Math.sin(t * 5), 0.7);
      if (t > T.sold) { const n = Math.min(15, 1 + Math.floor((t - T.sold) * 5));
        out.fx.push({ key: `cases|${n}`, cw: 500, ch: 500, draw: casesDraw(n), x: GX - 1.3, y: 0.8 + 0.45, z: -2.05, w: 0.9, h: 0.9 }); }
      if (t > T.million) burst(out, "rec", t - T.million, GX - 1.3, 1.45, -2.1, 0.6, "#ffd84a", 0.5);
      break;
    }
    case "lesson": {
      const hold = t > T.butleft - 0.2;
      put(out, cam, ethanF, WX + 0.3, 0.05, -1.2, { expr: hold ? ex(t, T.butleft, "smile_closed", "relief", "smile") : ex(t, T.end, "sad", "olhaBaixo"), reach: hold ? -1 : undefined }, t);
      put(out, cam, mia, WX - 0.3, 0.05, -1.2, { expr: hold ? ex(t, T.butleft, "smile", "feliz", "smile_closed") : ex(t, T.end, "sad", "worried"), reach: hold ? 1 : undefined,
        sinal: t > T.holding ? "coracao" : undefined, sinalT: clamp01((t - T.holding) / 0.3) }, t);
      break;
    }
    case "end": {
      put(out, cam, mia, WX - 0.8, 0.05, -1.2, { expr: ex(t, T.you, "smile", "feliz"), maos: "acenar" }, t);
      put(out, cam, ethanF, WX, 0.05, -1.25, { expr: ex(t, T.you, "pensativo", "olhaLado"), sinal: t > T.save ? "pergunta" : undefined, sinalT: clamp01((t - T.save) / 0.3) }, t);
      put(out, cam, zoe, WX + 0.8, 0.05, -1.2, { expr: ex(t, T.you, "smile_closed", "piscadinha") }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

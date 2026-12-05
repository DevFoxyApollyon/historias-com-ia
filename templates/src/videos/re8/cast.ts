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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, SHOOT, FAKE, WIN, BOOM, glide, SUBT, Crowd, HX, CX, LX, DX, KX, QX, FX, WX, GX } from "./story";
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



// ---------------- Resident Evil Village cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Ethan: dark brown leather jacket over a grey T-shirt, jeans, short brown hair
const ETHAN: Outfit = vestirDeJogo("sobrevivente", { jacket: "#4a3020", aberta: "#8a8a8e", pants: "#3a4a6a", calca: "jeans", boots: "#2a2420", hat: "hair",
  hair: "#5a3e2a", barba: undefined, mochila: undefined, skin: "#f2d4b8", seed: 47 });
// Mia: a light blouse, jeans, brown hair tied back
const MIA: Outfit = { jacket: "#e8dcc8", pants: "#3a4a6a", calca: "jeans", boots: "#2a2420", hat: "rabo", hair: "#5a3a26", cap: "#3a2418", skin: "#f4d8c2",
  gola: "#e8dcc8", golaForma: "redonda", fofo: true, seed: 52 };
// "Mia" who was shot: the same clothes, a cold stare (it was Miranda)
const MIA_F: Outfit = { ...MIA, vilao: true, olhos: "#e8c040" };
// Mother Miranda: black hooded cloak, pale face, villain
const MIRANDA: Outfit = { jacket: "#16141a", pants: "#16141a", dress: "#16141a", boots: "#0e0c10", hat: "capuz", cap: "#16141a", hair: "#d8c8a0", skin: "#ece4e0",
  capa: "#16141a", fofo: true, seed: 81, vilao: true, olhos: "#e8c040" };
// Lady Dimitrescu: long white dress, pearls (white collar), black hair, pale, very tall (scale 1.45); the wide hat is a card
const DIMI: Outfit = { jacket: "#f2eee8", pants: "#f2eee8", dress: "#f2eee8", boots: "#2a2428", hat: "bob", hair: "#18141a", skin: "#f0e2de", gola: "#ffffff",
  golaForma: "redonda", luvas: "#2a2428", fofo: true, seed: 84, vilao: true, olhos: "#e8c040" };
// Donna Beneviento: black dress, black veil (hood); Angie the doll: white dress, blonde hair, tiny
const DONNA: Outfit = { jacket: "#1a1820", pants: "#1a1820", dress: "#1a1820", boots: "#0e0c10", hat: "capuz", cap: "#22202a", hair: "#2a2028", skin: "#f0e4e0",
  fofo: true, seed: 87, vilao: true };
const ANGIE: Outfit = { jacket: "#f4f0ea", pants: "#f4f0ea", dress: "#f4f0ea", boots: "#3a2a20", hat: "long", hair: "#f0d070", skin: "#f8e8e0", build: "kid",
  fofo: true, seed: 88, vilao: true };
// Moreau: grey-blue skin, hunched, torn clothes, yellow eyes
const MOREAU: Outfit = { jacket: "#4a4a3e", pants: "#3a3a32", boots: "#2a2a24", hat: null, skin: "#8a9aa8", fofo: true, seed: 90, vilao: true, olhos: "#e8d040" };
// Heisenberg: long coat, hat, dark glasses, stubble, the hammer
const HEIS: Outfit = { jacket: "#5a4a38", pants: "#3a342c", boots: "#1e1a16", hat: "tophat", cap: "#3a3228", hair: "#4a3a2a", skin: "#e8c8a8", glasses: "#141414",
  barba: "#6a5a48", aberta: "#c8b898", fofo: true, seed: 93, vilao: true };
// Chris: black tactical jacket, vest, short hair
const CHRIS: Outfit = vestirDeJogo("soldado", { jacket: "#1e2026", colete: "#2a2e36", pants: "#2a2a30", hat: "hair", hair: "#4a3424", skin: "#e8c09a", seed: 31 });
// the lycans: furry shapes with red eyes, far in the snow
const LYCAN: Outfit = { jacket: "#4a3a2e", pants: "#4a3a2e", boots: "#2a2018", hat: "espetado", hair: "#3a2a20", skin: "#5a4a3a", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const ethan = W(1, ETHAN, "ethan"), mia = W(2, MIA, "mia"), miaF = W(2, MIA_F, "miaF"), miranda = W(3, MIRANDA, "miranda"), dimi = W(4, DIMI, "dimi"),
  donna = W(5, DONNA, "donna"), angie = W(6, ANGIE, "angie"), moreau = W(7, MOREAU, "moreau"), heis = W(8, HEIS, "heis"), chris = W(9, CHRIS, "chris"),
  lycan = W(10, LYCAN, "lycan");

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
/** a glass jar with an amber glow inside (no blood): Rose's piece */
const jarDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#8a6a3a"; g.beginPath(); g.roundRect(70, 20, 160, 50, 14); g.fill(); g.stroke();
  const gr = g.createRadialGradient(150, 230, 10, 150, 230, 140); gr.addColorStop(0, "#fff2b0"); gr.addColorStop(0.5, "#ffb040"); gr.addColorStop(1, "#c86a1a");
  g.fillStyle = gr; g.beginPath(); g.roundRect(40, 70, 220, 300, 50); g.fill(); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.roundRect(70, 110, 30, 200, 15); g.fill();
};
/** baby Rose: a pink blanket bundle with a tiny sleeping face */
const roseDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
  g.fillStyle = "#f4a0b8"; g.beginPath(); g.ellipse(200, 150, 180, 110, -0.15, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#ffe4d4"; g.beginPath(); g.ellipse(300, 115, 62, 56, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#f8c0d0"; g.beginPath(); g.ellipse(300, 115, 80, 74, 0, Math.PI * 0.95, Math.PI * 2.05); g.lineTo(300, 115); g.fill();
  g.lineWidth = 6; g.lineCap = "round"; for (const x of [282, 318]) { g.beginPath(); g.arc(x, 120, 9, 0.2, Math.PI - 0.2); g.stroke(); }
  g.fillStyle = "#ff9aa8"; for (const x of [270, 330]) { g.beginPath(); g.arc(x, 138, 9, 0, 7); g.fill(); }
  g.strokeStyle = "#e07a98"; g.lineWidth = 6; g.beginPath(); g.moveTo(60, 150); g.quadraticCurveTo(200, 230, 330, 200); g.stroke();
};
/** Lady Dimitrescu's wide white hat with a black band (front view) */
const hatDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 12;
  g.fillStyle = "#f4f2ee"; g.beginPath(); g.ellipse(300, 170, 280, 52, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(170, 170); g.bezierCurveTo(170, 40, 430, 40, 430, 170); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#1a1418"; g.beginPath(); g.moveTo(176, 140); g.bezierCurveTo(250, 128, 350, 128, 424, 140); g.lineTo(428, 168); g.bezierCurveTo(350, 158, 250, 158, 172, 168); g.closePath(); g.fill();
};
/** a gear (metal flying in the factory) */
const gearDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = "#8a8e96";
  g.beginPath(); for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, r = k % 2 ? 110 : 88; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#2a2a30"; g.beginPath(); g.arc(128, 128, 34, 0, 7); g.fill(); g.stroke();
};
/** a bent steel bar / blade */
const barDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9; g.fillStyle = "#6a6e78";
  g.beginPath(); g.moveTo(20, 60); g.lineTo(380, 30); g.lineTo(390, 70); g.lineTo(30, 100); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#b8bcc4"; g.fillRect(60, 52, 280, 8);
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
  hook: ["poeira", 30], family: ["poeira", 20], chris: ["poeira", 30], crash: ["neve", 80], village: ["neve", 90], miranda: ["neve", 70], dimi: ["poeira", 40],
  donna: ["poeira", 30], moreau: ["poeira", 30], heis: ["poeira", 60], jars: ["neve", 50], mia: ["poeira", 25], truth: ["poeira", 40], end: ["neve", 40],
  facts: ["neve", 60], sales: ["poeira", 20], lesson: ["neve", 25], endq: ["poeira", 35],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  // the weather follows the feeling (kit comum 12: climaNoTempo)
  let tt = t;
  if (crowd === "end" && t > T.hands) n = Math.round(40 * (1 - clamp01((t - T.hands) / 1.0)));   // the snow stops when he hands Rose over
  if (crowd === "lesson") tt = T.end + (t - T.end) * 0.4;                                          // slow snow at the end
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
  /** one jar (card) at x,y,z; s = height in metres */
  const jar = (x: number, y: number, z: number, h = 0.22, lit = 1) => {
    out.fx.push({ key: "jar", cw: 300, ch: 400, draw: jarDraw, x, y: y + h / 2, z, w: h * 0.75, h });
    glow(out, "rgba(255,170,60,0.85)", x, y + h / 2, z + 0.02, h * 2.6, 0.7 * lit);
  };
  const rose = (x: number, y: number, z: number, w = 0.42) => out.fx.push({ key: "rose", cw: 400, ch: 280, draw: roseDraw, x, y, z: z + 0.1, w, h: w * 0.7 });
  /** Dimitrescu: the tall card plus the hat on her head */
  const lady = (x: number, z: number, fo: FrontOpts, sc = 1.45) => {
    put(out, cam, dimi, x, FLOOR, z, fo, t, sc);
    out.fx.push({ key: "hat", cw: 600, ch: 240, draw: hatDraw, x, y: 1.38 * sc, z: z + 0.04, w: 0.92 * sc, h: 0.37 * sc });
  };
  switch (s.crowd) {
    case "hook": {
      put(out, cam, ethan, DX - 0.15, FLOOR, -2.0, { expr: ex(t, 0, "sad", "olhaBaixo", "worried"), encolher: 0.2 }, t);
      [-0.85, -0.5, 0.2, 0.55].forEach((x, i) => jar(DX + x - 0.15, 0.805, -1.0, 0.24, 0.8 + 0.2 * Math.sin(t * 3 + i)));
      break;
    }
    case "family": {
      put(out, cam, ethan, QX - 0.35, FLOOR, -0.6, { expr: ex(t, T.three, "smile", "feliz", "smile_closed", "apaixonado"), reach: 1 }, t);
      put(out, cam, mia, QX + 0.45, FLOOR, -0.5, { expr: ex(t, T.three, "smile_closed", "feliz", "smile", "apaixonado"), maos: "segurar",
        sinal: t > T.rose ? "coracao" : undefined, sinalT: pop(T.rose) }, t);
      rose(QX + 0.48, 0.72, -0.5);
      break;
    }
    case "chris": {
      const cz = 1.6 - 1.4 * glide(u(T.chris, T.chris + 1.6)), shot = t > SHOOT + 0.1, took = t > T.takes + 0.3;
      put(out, cam, chris, QX + 1.5, FLOOR, cz, { mode: t > T.chris && t < T.chris + 1.6 ? "anda" : "stand", phase: ph(1.5),
        expr: ex(t, T.night, "stern", "determined", "stern", "determined"), prop: t > T.chris + 1.2 && !took ? "pistol" : null, facing: -1, maos: took ? "segurar" : undefined }, t);
      if (shot) put(out, cam, mia, QX + 0.45, 0.22, -0.3, { mode: "stand", expr: "dazed", blink: 1 }, t, 1, { roll: 1.48 });
      else put(out, cam, mia, QX + 0.45, FLOOR, -0.5, { expr: ex(t, T.night, "worried", "assustado", "shock"), maos: "segurar" }, t);
      put(out, cam, ethan, QX - 0.55, FLOOR, -0.7, { expr: ex(t, T.night, "surprised", "assustado", "shock", "choro"), encolher: shot ? 0.4 : 0.1, reach: shot ? 1 : undefined }, t);
      if (took) rose(QX + 1.52, 0.72, cz);
      else rose(QX + (shot ? 0.15 : 0.48), shot ? 0.12 : 0.72, shot ? -0.1 : -0.5);
      burst(out, "shot", t - SHOOT, QX + 1.0, 1.05, 0.05, 0.5, "#ffe08a", 0.25);
      break;
    }
    case "crash": {
      const up = t > T.wakes + 0.6;
      if (up) put(out, cam, ethan, FX + 0.6, FLOOR, 1.5, { expr: ex(t, T.wakes, "dazed", "worried"), encolher: 0.35 }, t);
      else lie(out, cam, ethan, FX + 0.6, 1.5, t, 1, -1);
      break;
    }
    case "village": {
      put(out, cam, ethan, FX + 0.6, FLOOR, 1.5, { expr: ex(t, T.near, "worried", "pensativo", "assustado"), encolher: 0.3 }, t);
      for (const [x, z] of [[-7, -18], [6, -22]]) put(out, cam, lycan, FX + x, FLOOR, z, { expr: "grin", encolher: 0.4 }, t, 1.1);
      break;
    }
    case "miranda": {
      put(out, cam, miranda, FX + 0.2, FLOOR, -0.5, { expr: ex(t, T.there, "grin", "stern", "grin", "piscadinha", "grin"), maos: t > T.jars ? "acenar" : undefined }, t, 1.05);
      if (t > T.body - 0.1) {
        lady(FX - 1.6, -2.8, { expr: "grin" });
        put(out, cam, donna, FX - 0.6, FLOOR, -2.4, { expr: "neutral" }, t);
        put(out, cam, moreau, FX + 0.85, FLOOR, -2.4, { expr: "grin", encolher: 0.5 }, t, 0.92);
        put(out, cam, heis, FX + 1.75, FLOOR, -2.5, { expr: "grin", prop: ["hammer", 0] }, t);
      }
      if (t > T.jars) [-1.6, -0.6, 0.85, 1.75].forEach((x, i) => { const k = pop(T.jars + i * 0.25); if (k > 0) jar(FX + x + 0.28, 0.5 + 0.05 * Math.sin(t * 2 + i), -2.2, 0.24 * k); });
      break;
    }
    case "dimi": {
      lady(HX, -3, { expr: ex(t, T.dimi, "grin", "piscadinha", "laugh") });
      put(out, cam, ethan, HX + 0.75, FLOOR, -0.2, { expr: ex(t, T.dimi, "assustado", "shock", "sweat"), encolher: 0.3, facing: -1, prop: "pistol" }, t);
      break;
    }
    case "donna": {
      put(out, cam, donna, DX - 0.25, FLOOR, -2.0, { expr: ex(t, T.donna, "neutral", "olhaBaixo", "neutral") }, t);
      put(out, cam, angie, DX + 0.1, 0.805, -1.2, { expr: ex(t, T.donna, "grin", "laugh", "piscadinha", "grin"), fala: t > T.speaks ? talk(t) : 0,
        sinal: t > T.speaks ? "reticencias" : undefined, sinalT: pop(T.speaks) }, t, 0.42, { roll: 0.0001 });
      break;
    }
    case "moreau": {
      put(out, cam, moreau, WX + 0.1, 0.05, -2.0, { expr: ex(t, T.moreau, "sad", "pained", "grin", "sad"), encolher: 0.6 }, t, 0.95);
      break;
    }
    case "heis": {
      const fly = t > T.metal - 0.1;
      put(out, cam, heis, KX, FLOOR, -2.0, { expr: ex(t, T.heis, "grin", "laugh", "piscadinha", "grin"), prop: ["hammer", fly ? 0.8 : 0], maos: t > T.mind ? "rosto" : undefined }, t);
      if (fly) for (let i = 0; i < 7; i++) {
        const k = glide(u(T.metal + i * 0.08, T.metal + 0.7 + i * 0.08)), a = i * 0.9 + t * 0.6, r = 1.0 + 0.25 * (i % 3);
        const x = KX + Math.cos(a) * r, y = 0.2 + k * (1.6 + 0.35 * Math.sin(t * 2 + i)), z = -2.3 + Math.sin(a) * 0.5;
        if (i % 2) out.fx.push({ key: "gear", cw: 256, ch: 256, draw: gearDraw, x, y, z, w: 0.38, h: 0.38, rot: t * (i % 3 ? 2 : -2) });
        else out.fx.push({ key: "bar", cw: 400, ch: 120, draw: barDraw, x, y, z, w: 0.8, h: 0.24, rot: 0.3 * Math.sin(t + i) });
      }
      break;
    }
    case "jars": {
      put(out, cam, ethan, FX + 0.6, FLOOR, -0.3, { expr: ex(t, T.faces, "determined", "stern", "determined", "smile_closed"), prop: t < T.onebyone ? "pistol" : null }, t);
      const n = t < T.onebyone ? 0 : Math.min(4, 1 + Math.floor((t - T.onebyone) / 0.45));
      for (let i = 0; i < n; i++) jar(FX + 0.6 - 0.18 + i * 0.12, 0.02, 1.4, 0.15, 1);
      break;
    }
    case "mia": {
      const real = t < T.shot, mir = t > FAKE;
      if (real) put(out, cam, mia, LX - 0.75, FLOOR, -0.4, { expr: ex(t, T.mia, "smile", "relief", "smile_closed") }, t);
      else put(out, cam, mir ? miranda : miaF, LX - 0.75, FLOOR, -0.4, mir ? { expr: ex(t, FAKE, "grin", "stern", "sad", "grin"), maos: t > T.wanted ? "segurar" : undefined,
        sinal: t > T.daughter ? "coracao" : undefined, sinalT: pop(T.daughter) } : { expr: "neutral" }, t);
      if (mir && t > T.wanted) rose(LX - 0.72, 0.72, -0.4);
      put(out, cam, ethan, LX + 0.5, FLOOR, 0.2, { expr: ex(t, T.mia, "surprised", "relief", "shock", "assustado", "worried", "nervous"), facing: -1 }, t);
      break;
    }
    case "truth": {
      put(out, cam, ethan, CX, FLOOR, -3.0, { expr: ex(t, T.truth, "olhaBaixo", "choro", "sad", "choro", "dazed"), maos: t > T.dead && t < T.fungus ? "rosto" : undefined, encolher: 0.3 }, t);
      if (t > T.fungus - 0.2) { smoke(out, t, CX - 0.3, 0.05, -3.2, 5, 1.0, 0.45); smoke(out, t + 0.4, CX + 0.35, 0.05, -3.3, 4, 0.9, 0.4); }
      break;
    }
    case "end": {
      const fell = t > WIN + 0.15, gave = t > T.hands + 0.5, away = t > T.stays, gone = t > BOOM + 0.25;
      if (!gone) put(out, cam, ethan, FX + 0.6, FLOOR, 0.6, { expr: ex(t, T.beats, "determined", "stern", "smile_closed", "relief", "smile_closed", "sad"),
        prop: t < T.hands ? "pistol" : null, give: t > T.hands && !gave ? 1 : undefined }, t);
      if (fell) lie(out, cam, miranda, FX - 0.7, -0.9, t, 1, 1);
      else put(out, cam, miranda, FX - 0.7, FLOOR, -0.9, { expr: ex(t, T.beats, "stern", "shock") }, t);
      if (t > T.hands - 0.3) {
        const cx = FX + 1.5 + (away ? 2.4 * glide(u(T.stays, T.explodes)) : 0), cz = 0.8 + (away ? 2.0 * glide(u(T.stays, T.explodes)) : 0);
        put(out, cam, chris, cx, FLOOR, cz, { mode: away && t < T.explodes ? "anda" : "stand", phase: ph(1.5), expr: ex(t, T.hands, "sad", "determined", "sad"), facing: -1,
          maos: gave ? "segurar" : undefined }, t);
        if (gave) rose(cx + 0.02, 0.72, cz);
      }
      if (t > T.hands - 0.3 && !gave) rose(FX + 0.6 + 0.4 * glide(u(T.hands, T.hands + 0.5)), 0.72, 0.6);
      else if (t < T.hands - 0.3) rose(FX + 0.62, 0.72, 0.6);
      burst(out, "win", t - WIN, FX - 0.1, 1.05, -0.2, 0.5, "#ffe08a", 0.25);
      if (t > BOOM) {
        const k = clamp01((t - BOOM) / 0.6);
        burst(out, "boom", t - BOOM, FX + 0.6, 1.4, 0.4, 5.5, "#ff8a2a", 0.7);
        glow(out, "rgba(255,150,50,0.95)", FX + 0.6, 1.6, 0.2, 3 + 6 * k, 1 - 0.5 * clamp01((t - BOOM - 0.8) / 1.5));
        smoke(out, t, FX + 0.6, 0.2, 0.0, 8, 2.6, 0.55);
      }
      break;
    }
    case "facts": {
      put(out, cam, ethan, FX + 0.6, FLOOR, 1.5 - 0.5 * (t - T.game), { mode: "anda", phase: ph(1.5), expr: "determined" }, t);
      break;
    }
    case "sales": {
      if (t > T.sold) { const n = Math.min(15, 1 + Math.floor((t - T.sold) * 4) + (t > T.twelve ? 4 : 0));
        out.fx.push({ key: `cases|${n}`, cw: 500, ch: 500, draw: casesDraw(n), x: GX - 1.3, y: 0.8 + 0.45, z: -2.05, w: 0.9, h: 0.9 }); }
      if (t > T.twelve) burst(out, "rec", t - T.twelve, GX - 1.3, 1.45, -2.1, 0.6, "#ffd84a", 0.5);
      if (t > T.ladyd - 0.1) {
        lady(GX + 0.4, -1.2, { expr: ex(t, T.ladyd, "piscadinha", "grin", "laugh"), maos: "acenar", sinal: t > T.viral ? "coracao" : undefined, sinalT: pop(T.viral) }, 1.0);
        if (t > T.viral) for (let i = 0; i < 5; i++) { const k = ((t - T.viral) * 0.4 + i / 5) % 1;
          out.fx.push({ key: "heart", cw: 128, ch: 128, draw: heartDraw, x: GX + 0.4 + Math.sin(i * 2.3) * 0.7, y: 1.2 + k * 1.4, z: -1.0, w: 0.16, h: 0.16 }); }
      }
      break;
    }
    case "lesson": {
      [-0.18, -0.06, 0.06, 0.18].forEach((x, i) => jar(FX + 0.6 + x, 0.02, 1.2, 0.15, 0.9 + 0.1 * Math.sin(t * 2 + i)));
      put(out, cam, mia, FX + 0.3, FLOOR, 0.2, { expr: ex(t, T.end, "sad", "smile_closed", "smile", "feliz"), maos: "segurar",
        sinal: t > T.forher ? "coracao" : undefined, sinalT: pop(T.forher) }, t);
      rose(FX + 0.33, 0.72, 0.2);
      break;
    }
    case "endq": {
      lady(HX - 1.5, -3.0, { expr: ex(t, T.which, "grin", "piscadinha") });
      put(out, cam, donna, HX - 0.5, FLOOR, -2.8, { expr: "neutral" }, t);
      put(out, cam, angie, HX - 0.18, 0.55, -2.6, { expr: ex(t, T.which, "grin", "laugh") }, t, 0.4, { roll: 0.0001 });
      put(out, cam, moreau, HX + 0.55, FLOOR, -2.8, { expr: ex(t, T.which, "sad", "grin"), encolher: 0.5, sinal: t > T.youface ? "pergunta" : undefined, sinalT: pop(T.youface) }, t, 0.92);
      put(out, cam, heis, HX + 1.5, FLOOR, -2.9, { expr: ex(t, T.which, "grin", "laugh"), prop: ["hammer", 0] }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

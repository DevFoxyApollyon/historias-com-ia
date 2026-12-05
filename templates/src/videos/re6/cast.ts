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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, SHOOT, KILL, glide, beastY, SUBT, Crowd, HX, LX, OX, TOX, CNX, NVX, TRX, CRX } from "./story";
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



// ---------------- Resident Evil 6 cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Leon (the user's reference): dark-brown leather tactical vest, blue-purple shirt, dark trousers, thigh holster,
// fingerless gloves, light-brown hair with a fringe over the eye
const LEON: Outfit = vestirDeJogo("agente", { jacket: "#5a5aa0", colete: "#4a2e20", pants: "#26262e", boots: "#2a1e18", hat: "bob", hair: "#b88e5e",
  luvas: "#2a2220", coldre: "#3a2418", cinturao: "#3a2418", belt: null, skin: "#f6dcc4", seed: 55 });
// Helena: dark blue top, dark trousers, brown hair tied back
const HELENA: Outfit = vestirDeJogo("agente", { jacket: "#1e2c52", pants: "#2a2a34", boots: "#1a1a1e", hat: "rabo", hair: "#4a2e1e", cap: "#2a1a12",
  luvas: undefined, coldre: "#2a2018", belt: "#2a2018", skin: "#f4d8c0", seed: 58 });
// Benford: dark suit, white shirt, red tie, grey hair
const BENFORD: Outfit = { jacket: "#2a2e3c", pants: "#2a2e3c", boots: "#141418", hat: "hair", hair: "#c8c8c6", gola: "#f2f0ea", golaForma: "camisa",
  gravata: "#a82a2a", skin: "#f0d4bc", fofo: true, seed: 61 };
const BENFORD_Z: Outfit = { ...BENFORD, skin: "#a8b298", gravata: "#5a1a1a", jacket: "#26282e", olhos: "#ff2a1e" };
// Simmons: black suit, purple tie, slicked dark hair
const SIMMONS: Outfit = { jacket: "#18181e", pants: "#18181e", boots: "#0c0c10", hat: "hair", hair: "#3a2a20", gola: "#f2f0ea", golaForma: "camisa",
  gravata: "#5a2a7a", skin: "#ecd0b8", fofo: true, seed: 64, vilao: true };
const SIMMONS_Z: Outfit = { ...SIMMONS, skin: "#8a7a8e", jacket: "#2a1a24", pants: "#2a1a24", gola: "#6a5a6a", olhos: "#ff2a1e" };
// Chris: olive shirt and vest, short brown hair
const CHRIS: Outfit = vestirDeJogo("soldado", { jacket: "#56603e", colete: "#3e4630", pants: "#4a4a3c", hair: "#4a3424", skin: "#e8c09a", seed: 31 });
// Piers: blue-grey shirt, sand vest, a cap
const PIERS: Outfit = vestirDeJogo("soldado", { jacket: "#4a5a6a", colete: "#8a7a5a", pants: "#3a3e44", hat: "cap", cap: "#3a3a32", hair: "#2a2018", skin: "#f0d0b0", seed: 34 });
// Jake: dark jacket open over a white shirt, shaved ginger hair
const JAKE: Outfit = vestirDeJogo("sobrevivente", { jacket: "#26304a", aberta: "#e8e6e0", pants: "#3a3a30", hat: "hair", hair: "#c8865a", barba: undefined, mochila: undefined, skin: "#f2d2b6", seed: 43 });
// Sherry: blue jacket, short blonde hair
const SHERRY: Outfit = vestirDeJogo("loira", { jacket: "#3a6aaa", gola: "#3a6aaa", pants: "#2a2a34", boots: "#2a2420", hat: "bob", hair: "#ecd28e", seed: 58 + 9 });
// Ada: red top, black trousers, short black hair
const ADA: Outfit = vestirDeJogo("agente", { jacket: "#b81e2a", pants: "#16161c", boots: "#0e0e12", hat: "bob", hair: "#141018", coldre: "#16161c", luvas: undefined, skin: "#f4dcc6", seed: 70 });
// zombies: everyday clothes, grey-green skin, red eyes
const ZB: Outfit[] = ["#c8c2b4", "#7a3a34", "#3e5a7a", "#8a7a4a", "#5a4a6a"].map((c, i) => ({
  jacket: c, pants: ["#3a3a44", "#4a4034", "#2e2e30"][i % 3], boots: "#2a2420", hat: i % 2 ? "hair" : "tufos", hair: ["#2a1e1a", "#5a3a26", "#1a1414"][i % 3],
  skin: "#a6b096", olhos: "#ff2a1e", fofo: true, seed: 80 + i } as Outfit));
// the audience in the hall
const AUD: Outfit[] = ["#2a2e3c", "#4a3a3a", "#3a4a5a", "#5a4a3a", "#2e3a2e", "#6a3a4a"].map((c, i) => ({
  jacket: c, pants: "#22242c", boots: "#141418", hat: i % 3 === 1 ? "long" : "hair", hair: ["#2a1e1a", "#c8a060", "#4a2e1e", "#1a1414", "#8a5a3a", "#d0d0cc"][i],
  gola: "#f2f0ea", golaForma: "camisa", fofo: true, seed: 90 + i } as Outfit));
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const leon = W(1, LEON, "leon"), helena = W(2, HELENA, "helena"), benford = W(3, BENFORD, "benford"), benZ = W(3, BENFORD_Z, "benZ"),
  simmons = W(4, SIMMONS, "simmons"), simZ = W(4, SIMMONS_Z, "simZ"), chris = W(5, CHRIS, "chris"), piers = W(6, PIERS, "piers"),
  jake = W(7, JAKE, "jake"), sherry = W(8, SHERRY, "sherry"), ada = W(9, ADA, "ada");
const zb = Array.from({ length: 10 }, (_, i) => W(20 + i, ZB[i % 5], "zb" + i));
const aud = Array.from({ length: 14 }, (_, i) => W(40 + i, AUD[i % 6], "aud" + i));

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
/** the secret file: a folder with a stamped red seal (no text); k = how much of it has burned away */
const fileDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.save(); g.beginPath(); g.rect(0, 0, 500, 400 - 380 * k); g.clip();
  g.fillStyle = "#d8b878"; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); g.moveTo(10, 40); g.lineTo(150, 40); g.lineTo(175, 14); g.lineTo(300, 14); g.lineTo(300, 40); g.lineTo(490, 40); g.lineTo(490, 390); g.lineTo(10, 390); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f2eee2"; g.fillRect(40, 70, 420, 300); g.strokeRect(40, 70, 420, 300);
  g.fillStyle = "#9a9a9e"; for (let y = 110; y < 350; y += 26) g.fillRect(70, y, 200 + ((y * 7) % 130), 8);
  g.strokeStyle = "#c22a22"; g.lineWidth = 12; g.beginPath(); g.arc(380, 140, 50, 0, 7); g.stroke(); g.beginPath(); g.moveTo(345, 105); g.lineTo(415, 175); g.stroke();
  g.restore();
  if (k > 0) { const y = 400 - 380 * k; g.fillStyle = "#1a1210"; for (let x = 0; x < 500; x += 30) { g.beginPath(); g.arc(x + 15, y, 18, 0, 7); g.fill(); }
    g.fillStyle = "#ff9a2a"; for (let x = 10; x < 500; x += 46) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y - 40 - (x % 3) * 12); g.lineTo(x + 28, y); g.fill(); } }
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
  hook: ["poeira", 30], speech: ["poeira", 40], virus: ["poeira", 50], monster: ["poeira", 40], friend: ["poeira", 40], helena: ["chuva", 70],
  simmons: ["poeira", 25], cross: ["chuva", 70], chris: ["poeira", 40], jake: ["neve", 70], ada: ["bolhas", 40], night: ["chuva", 70],
  piers: ["bolhas", 60], escape: ["neve", 40], facts: ["poeira", 40], quatro: ["poeira", 25], lesson: ["poeira", 40], end: ["petalas", 30],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  // the weather follows the feeling (kit comum 12: climaNoTempo)
  let tt = t;
  if (crowd === "friend" && t > SHOOT) tt = SHOOT + (t - SHOOT) * 0.25;                       // the dust hangs: slow motion after the shot
  if (crowd === "night" && t > KILL) n = Math.round(70 * (1 - clamp01((t - KILL) / 1.2)));      // the rain stops when Simmons falls
  if (crowd === "lesson" && t > T.gun) tt = T.gun + (t - T.gun) * 0.4;                          // slow dust once the gun is down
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
  WET = s.crowd === "helena" || s.crowd === "cross" || (s.crowd === "night" && t < KILL + 1);
  SNOW = s.crowd === "jake" || s.crowd === "escape";
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  /** a shambling zombie walking toward +z from (x, z0) */
  const shamble = (w: Who, x: number, z0: number, i: number, sp = 0.35, sc = 1) => {
    const z = z0 + sp * ((t * 1.0 + i * 0.37) % 6);
    put(out, cam, w, x, FLOOR, z, { mode: "stroll", phase: ph(0.8, i * 0.21), expr: "zombie", prop: i % 3 === 0 ? "claws" : null }, t, sc);
    eyes(out, x, 1.12 * sc, z, sc);
  };
  switch (s.crowd) {
    case "hook": {
      put(out, cam, benford, HX, STAGE, -3.9, { expr: ex(t, 0, "sad", "worried", "pensativo", "sad") }, t);
      put(out, cam, leon, HX + 0.35, FLOOR, 0.6, { back: true, prop: "pistol", expr: "sweat" }, t);
      break;
    }
    case "speech": case "virus": {
      const virus = s.crowd === "virus", sick = virus && t > T.spread;
      put(out, cam, benford, HX, STAGE, -3.9, virus
        ? { expr: ex(t, T.speech, "smile", "worried", "pained", "shock"), maos: sick ? "boca" : undefined, encolher: sick ? 0.4 : 0 }
        : { expr: ex(t, T.y2013, "smile", "determined", "smile_closed", "feliz", "smile"), fala: t < T.leon ? talk(t) : 0, maos: t > T.truth && t < T.leon ? "peito" : undefined }, t);
      put(out, cam, leon, HX + 1.3, STAGE, -4.15, virus
        ? { expr: ex(t, T.speech, "surprised", "worried", "determined"), prop: t > T.virusC ? "pistol" : null }
        : { expr: ex(t, T.y2013, "stern", "neutral", "smile_closed", "determined", "smile"), maos: undefined }, t);
      aud.forEach((w, i) => {
        const x = HX - 3.6 + (i % 7) * 1.2 + 0.25 * Math.sin(i * 1.7), z = 0.8 + Math.floor(i / 7) * 1.9 + (i % 2) * 0.4;
        const fall = virus ? T.spread + 0.25 + ((i * 7) % 14) * 0.18 : 99;
        if (t > fall + 0.3) lie(out, cam, w, x, z, t, 1, i % 2 ? 1 : -1);
        else put(out, cam, w, x, FLOOR, z, { back: true, expr: "neutral", encolher: t > fall ? 0.6 : 0 }, t);
      });
      if (sick) smoke(out, t, HX - 1, 0.2, 1.5, 6, 2.4, 0.35);
      break;
    }
    case "monster": {
      put(out, cam, benZ, HX - 1.4, FLOOR, 0.6, { expr: "zombie", encolher: 0.3 }, t);
      eyes(out, HX - 1.4, 1.12, 0.6);
      break;
    }
    case "friend": {
      const down = t > SHOOT + 0.1;
      if (down) lie(out, cam, benZ, HX - 1.0, 0.1, t, 1, -1);
      else { const z = 0.1 + 0.5 * u(T.choice, SHOOT); put(out, cam, benZ, HX - 1.0, FLOOR, z, { mode: "stroll", phase: ph(0.7), expr: "zombie" }, t); eyes(out, HX - 1.0, 1.12, z); }
      put(out, cam, leon, HX + 0.6, FLOOR, 1.4, { expr: down ? ex(t, T.shoot, "choro", "sad") : ex(t, T.choice, "cry", "sweat"), prop: "pistol", facing: -1 }, t);
      burst(out, "shot", t - SHOOT, HX + 0.15, 0.6, 1.45, 0.6, "#ffe08a", 0.25);
      break;
    }
    case "helena": {
      const k = glide(u(T.beside + 0.3, T.helena + 0.6));
      put(out, cam, leon, TOX - 0.75, FLOOR, 0.8, { expr: ex(t, T.beside, "sad", "stern", "worried", "determined"), prop: "pistol" }, t);
      put(out, cam, helena, TOX + 1.8 - 1.55 * k, FLOOR, 0.9, { mode: k < 1 ? "anda" : "stand", phase: ph(1.6), expr: ex(t, T.beside, "neutral", "determined", "stern", "olhaLado"),
        facing: -1, maos: t > T.knows ? "peito" : undefined }, t);
      [0, 1, 2, 3].forEach((i) => shamble(zb[i], TOX - 2 + i * 1.3, -20 + (i % 2) * 2, i));
      break;
    }
    case "simmons": {
      if (t < T.hide || t > T.price) put(out, cam, simmons, OX - 0.9, FLOOR, -0.5, { expr: ex(t, T.simmons, "grin", "neutral", "stern", "piscadinha", "grin"),
        maos: t < T.advisor ? "bolso" : undefined, fala: t > T.price ? 0 : undefined }, t);
      const k = q(clamp01((t - T.hide - 1.0) / 2.2), 10);
      out.fx.push({ key: `file|${k}`, cw: 500, ch: 400, draw: fileDraw(k), x: OX + 0.05, y: 0.81, z: -1.0, w: 0.75, h: 0.6, flat: true, rot: 0.04 });
      if (t > T.hide + 1.0 && t < T.price) glow(out, "rgba(255,140,40,0.9)", OX + 0.05, 0.95, -1.0, 0.9, 0.8);
      break;
    }
    case "cross": {
      const z = -6 + 1.7 * (t - T.cross);
      put(out, cam, leon, TOX - 0.5, FLOOR, z, { mode: "anda", phase: ph(1.7), expr: ex(t, T.cross, "determined", "stern", "sweat"), prop: "pistol" }, t);
      put(out, cam, helena, TOX + 0.6, FLOOR, z - 0.2, { mode: "anda", phase: ph(1.7, 0.5), expr: ex(t, T.cross, "stern", "determined", "worried"), prop: "pistol" }, t);
      zb.slice(0, 7).forEach((w, i) => shamble(w, TOX - 2.6 + i * 0.9, z - 7 - (i % 3) * 1.6, i, 0.25));
      break;
    }
    case "chris": {
      const z = -9 + 2.2 * (t - T.other);
      put(out, cam, chris, CNX - 0.4, FLOOR, Math.min(0, z), { mode: z < 0 ? "march" : "stand", phase: ph(2.2), expr: ex(t, T.other, "determined", "stern", "sweat"), prop: "pistol" }, t);
      put(out, cam, piers, CNX + 0.8, FLOOR, Math.min(0, z + 0.3), { mode: z + 0.3 < 0 ? "march" : "stand", phase: ph(2.2, 0.5), expr: ex(t, T.other, "stern", "determined", "smile_closed", "piscadinha"), prop: "pistol" }, t);
      zb.slice(4, 7).forEach((w, i) => shamble(w, CNX - 1.4 + i * 1.3, Math.min(0, z) - 8 - i, i + 4, 0.3));
      break;
    }
    case "jake": {
      put(out, cam, jake, NVX - 0.5, FLOOR, 1.6, { expr: ex(t, T.jake, "annoyed", "emburrado", "tedio", "annoyed"), maos: "bolso", vento: 0.3 * Math.sin(t * 0.9) }, t);
      put(out, cam, sherry, NVX + 0.4, FLOOR, 1.4, { expr: ex(t, T.jake, "smile", "feliz", "worried", "surprised"), maos: t > T.cure && t < T.wesker ? "peito" : undefined,
        sinal: t > T.wesker ? "exclamacao" : undefined, sinalT: clamp01((t - T.wesker) / 0.3), vento: 0.3 * Math.sin(t * 0.9 + 1) }, t, 0.96);
      if (t > T.cure && t < T.wesker + 0.5) glow(out, "rgba(255,50,60,0.9)", NVX - 0.78, 0.5, 1.75, 0.22 + 0.05 * Math.sin(t * 6), 0.9);
      break;
    }
    case "ada": {
      const two = t > T.notada, sim = t > T.bysim;
      put(out, cam, ada, LX, FLOOR, 0, { expr: two ? ex(t, T.notada, "surprised", "stern", "annoyed") : ex(t, T.ada, "piscadinha", "smile_closed"), maos: undefined }, t);
      if (two) put(out, cam, ada, LX + 0.75, FLOOR, 0.1, { expr: ex(t, T.notada, "neutral", "grin", "piscadinha"), facing: -1 }, t);
      for (const tz of [0, 3]) put(out, cam, ada, LX - 6.2, 0.35, tz, { expr: "sleepy", blink: 1, encolher: 0.2 }, t, 0.92);
      if (sim) put(out, cam, simmons, LX - 0.6, FLOOR, -2.4, { expr: ex(t, T.bysim, "grin", "laugh"), maos: undefined }, t);
      break;
    }
    case "night": {
      const turn = t > T.beast - 0.2, fight = t > T.ends, fell = t > KILL + 0.3;
      const crew: [Who, number, number, Expr[], number][] = [
        [leon, -1.0, -1.6, ["determined", "stern"], 1], [helena, -1.8, -1.2, ["stern", "determined"], 1], [chris, 0.9, -1.4, ["determined", "stern"], 1],
        [piers, 1.7, -1.0, ["smile_closed", "stern"], 1], [jake, -0.2, 0.4, ["tedio", "annoyed"], 1], [sherry, 0.6, 0.6, ["worried", "surprised"], 0.96], [ada, 2.6, 0.2, ["piscadinha", "smile_closed"], 1],
      ];
      for (const [w, x, z, xs, sc] of crew) {
        if (w === leon && fight && !fell) continue;
        put(out, cam, w, TRX + x, FLOOR, z, fell ? { expr: ex(t, KILL, "relief", "smile_closed") } : turn ? { back: true, prop: w === sherry ? null : "pistol" } : { expr: ex(t, T.four, ...xs) }, t, sc);
      }
      if (fight && !fell) {
        put(out, cam, leon, TRX - 1.0, FLOOR, -1.6, { expr: ex(t, T.ends, "determined", "stern"), prop: "pistol" }, t);
        burst(out, "kill", t - KILL, TRX - 1.45, 0.55, -1.5, 0.5, "#ffe08a", 0.25);
      }
      const by = beastY(t);
      if (by > -6.5) { put(out, cam, simZ, TRX, by, -6.5, { expr: "zombie", encolher: 0.2 }, t, 5, { roll: t > KILL ? 0.3 * clamp01((t - KILL) / 1) : 0.0001 }); eyes(out, TRX, by + 1.12 * 5, -6.4, 5); }
      burst(out, "beast", t - KILL - 0.15, TRX, by + 3.2, -7.2, 4, "#ff8a3a", 0.5);
      break;
    }
    case "piers": {
      const close = t > T.save;
      put(out, cam, piers, LX + 0.1, FLOOR, -4.5, { expr: ex(t, T.sacrifice, "smile_closed", "sad", "relief"), maos: "acenar" }, t);
      put(out, cam, chris, close ? LX - 1.0 : LX - 1.9, FLOOR, close ? 0.2 : 1.0, close ? { expr: ex(t, T.save, "choro", "cry") } : { back: true }, t);
      break;
    }
    case "escape": {
      const z = -1 + 1.6 * (t - T.jakesherry);
      put(out, cam, jake, NVX - 0.35, FLOOR, Math.min(3.4, z), { mode: z < 3.4 ? "anda" : "stand", phase: ph(1.6), expr: ex(t, T.jakesherry, "smile_closed", "piscadinha"), maos: "bolso" }, t);
      put(out, cam, sherry, NVX + 0.5, FLOOR, Math.min(3.5, z + 0.1), { mode: z + 0.1 < 3.5 ? "anda" : "stand", phase: ph(1.6, 0.5), expr: ex(t, T.jakesherry, "feliz", "smile") }, t, 0.96);
      break;
    }
    case "facts": {
      // four heroes walking to the same crossing from four sides
      const k = glide(u(T.game, T.campaigns - 0.6));
      const ends: [Who, number, number, number, number][] = [[leon, 0, -26, -0.6, 2.2], [chris, 0, 16, 0.6, 4.6], [jake, -18, 0.6, -1.6, 3.4], [ada, 14, 0.4, 1.6, 3.4]];
      for (const [w, x0, z0, x1, z1] of ends) put(out, cam, w, CRX + x0 + (x1 - x0) * k, FLOOR, z0 + (z1 - z0) * k, { mode: k < 1 ? "anda" : "stand", phase: ph(1.6, x0 * 0.1), expr: "smile" }, t);
      break;
    }
    case "quatro": {
      const pads: [string, number, number, number][] = [["#2a5aa8", -0.3, -1.12, 0.2], ["#3a7a3a", 0.12, -1.18, -0.15], ["#a83a2a", -0.22, -0.82, -0.3], ["#6a3a8a", 0.22, -0.84, 0.25]];
      pads.forEach(([c, x, z, r], i) => { if (t > T.campaigns + i * 0.35) out.fx.push({ key: "pad" + c, cw: 400, ch: 300, draw: padDraw(c), x: OX + x, y: 0.81 + i * 0.001, z, w: 0.3, h: 0.22, flat: true, rot: r }); });
      if (t > T.sold) { const n = Math.min(12, 1 + Math.floor((t - T.sold) * 4));
        out.fx.push({ key: `cases|${n}`, cw: 500, ch: 500, draw: casesDraw(n), x: OX + 0.95, y: 0.81 + 0.5, z: -1.0, w: 1.0, h: 1.0 }); }
      if (t > T.record) burst(out, "rec", t - T.record, OX + 0.95, 1.55, -1.05, 0.6, "#ffd84a", 0.5);
      break;
    }
    case "lesson": {
      const front = t > T.lost, holstered = t > T.thistime + 0.3;
      put(out, cam, leon, CRX - 4.7, 0.15, 5.6, front
        ? { expr: t > T.down ? ex(t, T.down, "relief", "smile_closed") : ex(t, T.lost, "sad", "pensativo", "olhaBaixo", "sad", "linha"), prop: holstered ? null : "pistol",
            sinal: t > T.down ? "brilho" : undefined, sinalT: clamp01((t - T.down) / 0.3) }
        : { back: true, prop: "pistol" }, t);
      break;
    }
    case "end": {
      const row: [Who, number, FrontOpts][] = [
        [chris, -5.28, { expr: ex(t, T.you, "smile_closed", "smile"), maos: undefined }],
        [leon, -4.56, { expr: ex(t, T.you, "smile", "feliz"), maos: "acenar", sinal: t > T.which ? "pergunta" : undefined, sinalT: clamp01((t - T.which) / 0.3) }],
        [ada, -3.84, { expr: ex(t, T.you, "piscadinha", "smile_closed") }],
        [jake, -3.12, { expr: ex(t, T.you, "tedio", "piscadinha"), maos: "bolso" }],
      ];
      for (const [w, x, fo] of row) put(out, cam, w, CRX + x, 0.15, 6.0, fo, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

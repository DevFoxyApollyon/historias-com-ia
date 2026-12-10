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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, MONSTER, ARM, WIN, HILDA_DOWN, glide, SUBT, Crowd, HX, CX, LX, KX, TX, HPX, PAD, WRECK } from "./story";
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



// ---------------- Darkside Chronicles (Operação Javier) cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Leon: dark tactical jacket with a vest, light-brown hair with a fringe
const LEON: Outfit = vestirDeJogo("agente", { jacket: "#2a3038", aberta: undefined, colete: "#3a4a3a", pants: "#2a2e36", boots: "#1e1a16", hat: "tufos", hair: "#b08a5a",
  mochila: undefined, skin: "#f0d0b4", seed: 33 });
// Krauser: green military vest over a black sleeveless shirt, short blond hair
const KRAUSER: Outfit = vestirDeJogo("soldado", { jacket: "#1e1e22", manga: "#e0b896", colete: "#4a5a34", pants: "#4a5034", boots: "#2a2418", hat: "espetado", hair: "#d8c080",
  mochila: undefined, skin: "#e0b896", seed: 37 });
// Manuela: long black hair, a light dress
const MANUELA: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#e8e0d0", manga: "#e8e0d0", pants: "#e8e0d0", saia: "#e8e0d0", boots: "#6a4a3a", hat: "long",
  hair: "#141018", mochila: undefined, estampa: undefined, skin: "#e2b892", seed: 64 });
// Javier Hidalgo: white suit, moustache, a villain
const JAVIER: Outfit = { jacket: "#eeeae0", pants: "#e4e0d6", boots: "#6a4a30", hat: "tufos", hair: "#2a2018", moustache: "#2a2018", skin: "#d8ac88", fofo: true, seed: 71,
  vilao: true, gravata: "#2a2a34", gola: "#1e1e24", golaForma: "camisa" } as Outfit;
// Hilda before and after the virus: a dark dress; then a huge dark shape with red eyes (no gore)
const HILDA: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#3a1e2a", manga: "#3a1e2a", pants: "#3a1e2a", saia: "#3a1e2a", boots: "#1e1418", hat: "long",
  hair: "#2a1a14", mochila: undefined, estampa: undefined, skin: "#e4c0a0", seed: 67 });
const HILDA2: Outfit = { jacket: "#2a1424", pants: "#24101e", boots: "#140a10", hat: "long", hair: "#1a0e14", skin: "#8a7a8a", fofo: true, seed: 68, vilao: true,
  olhos: "#ff2a1e", saia: "#2a1424", capa: "#1a0a14" } as Outfit;
// the V-Complex: a giant dark shape (Javier merged), red eyes
const VCOMP: Outfit = { jacket: "#2a2a1e", pants: "#22221a", boots: "#141410", hat: "espetado", hair: "#3a3a24", skin: "#6a6a4a", fofo: true, seed: 86, vilao: true,
  olhos: "#ff2a1e", capa: "#1e1e16" } as Outfit;
// the villagers, turned: grey-green, red eyes
const ZOMB: Outfit = { jacket: "#6a5a3a", pants: "#3a3428", boots: "#1a1a14", hat: "espetado", hair: "#3a2a1e", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const ZOMB2: Outfit = { ...ZOMB, jacket: "#a83a2a", hat: "long", hair: "#1e1410", seed: 96 };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const leon = W(1, LEON, "leon"), krauser = W(2, KRAUSER, "krauser"), manuela = W(3, MANUELA, "manuela"), javier = W(4, JAVIER, "javier"),
  hilda = W(5, HILDA, "hilda"), hilda2 = W(6, HILDA2, "hilda2"), vcomp = W(7, VCOMP, "vcomp"), zomb = W(8, ZOMB, "zomb"), zomb2 = W(9, ZOMB2, "zomb2");

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  leon: [{ t: T.leon, tipo: "pousa", forca: 0.1 }, ...scare(MONSTER, 0.14), ...scare(T.fim, 0.12), { t: T.heroi, tipo: "estica", forca: 0.12 }],
  krauser: [{ t: T.parceiro, tipo: "pousa", forca: 0.1 }, ...scare(ARM, 0.2), ...scare(T.exercito2, 0.1)],
  manuela: [{ t: T.filha, tipo: "pousa", forca: 0.1 }, { t: T.ajudar, tipo: "estica", forca: 0.16 }],
  javier: [{ t: T.umbrella, tipo: "estica", forca: 0.12 }],
  hilda2: [{ t: MONSTER, tipo: "estica", forca: 0.24 }],
  vcomp: [{ t: T.funde, tipo: "estica", forca: 0.2 }],
  zomb: [{ t: T.zumbis, tipo: "estica", forca: 0.16 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { leon: [MONSTER], krauser: [ARM], manuela: [T.ajudar] };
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
/** the insert: Krauser's bare forearm with a white bandage wrapped round it (no wound shown) */
const armDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12;
  g.fillStyle = "#4a5a34"; g.beginPath(); g.roundRect(-40, 70, 200, 200, 40); g.fill(); g.stroke();
  g.fillStyle = "#e0b896"; g.beginPath(); g.moveTo(150, 90); g.lineTo(700, 110); g.quadraticCurveTo(760, 170, 700, 230); g.lineTo(150, 250); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(735, 170, 55, 62, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#f6f2ea"; g.beginPath(); g.roundRect(290, 100, 230, 140, 22); g.fill(); g.stroke();
  g.strokeStyle = "#d8d0c4"; g.lineWidth = 6; for (const x of [330, 370, 410, 450, 490]) { g.beginPath(); g.moveTo(x, 108); g.lineTo(x - 18, 232); g.stroke(); }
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
  bandage: ["chuva", 50], y2002: ["chuva", 50], javier: ["poeira", 30], village: ["neve", 50], manuela: ["vagalumes", 25], cure: ["vagalumes", 25],
  hilda: ["poeira", 40], arm: ["poeira", 50], vcomplex: ["poeira", 60], together: ["luzinhas", 30], rescue: ["petalas", 12], y2009: ["luzinhas", 20],
  hero: ["luzinhas", 20], unfit: ["poeira", 20], wesker: ["poeira", 30], echo: ["poeira", 20], endq: ["poeira", 20],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  let tt = t;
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
  WET = ["bandage", "y2002", "manuela", "cure"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const reticle = (col: string, x: number, y: number, z: number, w: number, rot = 0) => out.fx.push({ key: `ret|${col}`, cw: 400, ch: 400, draw: reticleDraw(col), x, y, z, w, h: w, rot });
  const arm = (x: number, y: number, z: number, w = 1.2) => out.fx.push({ key: "arm", cw: 800, ch: 340, draw: armDraw, x, y, z, w, h: w * 0.425 });
  /** the village burns: fire glows and smoke at the end of the road */
  const fires = () => {
    for (const [dx, dz, w] of [[0, 0, 3], [-3.4, 2, 2.2], [3.2, -1.5, 2.6], [-1.2, -4, 2]] as V3[])
      glow(out, "rgba(255,140,40,0.9)", WRECK[0] + dx, 0.9 + w * 0.2, WRECK[2] + dz, w * (0.9 + 0.12 * Math.sin(t * 17 + dz)), 0.85);
    for (let i = 0; i < 5; i++) { const k = ((t * 0.2 + i / 5) % 1);
      out.fx.push({ key: "smoke", cw: 256, ch: 256, draw: smokeDraw, x: WRECK[0] + 2 * Math.sin(i * 2.1) + 1.4 * k, y: 2 + 8 * k, z: WRECK[2] - 1, w: 3 + 5 * k, h: 3 + 5 * k, soft: true, op: 0.7 * (1 - k) } as FxPlace); }
  };
  const blue = (x: number, y: number, z: number, s2: number, op = 0.6) => glow(out, "rgba(90,170,255,0.9)", x, y, z, s2, op);
  switch (s.crowd) {
    case "bandage": {
      if (t < T.braco0) arm(TX, 1.25, -20, 1.3);
      else put(out, cam, krauser, TX + 0.3, FLOOR, -22, { expr: ex(t, T.braco0, "stern", "olhaBaixo", "emburrado"), facing: -1, maos: "peito" }, t);
      break;
    }
    case "y2002": {
      const k = u(T.quatro, T.leon - 0.2);
      put(out, cam, leon, TX - 0.5, FLOOR, -30 + 4 * glide(k), { expr: ex(t, T.quatro, "determined", "smile_closed", "determined", "stern"), ...(k < 1 ? { mode: "anda", phase: ph(1.2) } : { facing: 1 }), prop: "pistol" }, t);
      put(out, cam, krauser, TX + 0.5, FLOOR, -30 + 4 * glide(k), { expr: ex(t, T.quatro, "stern", "grin", "stern", "piscadinha"), ...(k < 1 ? { mode: "anda", phase: ph(1.2, 0.5) } : { facing: -1 }) }, t);
      break;
    }
    case "javier": {
      put(out, cam, javier, HX + 0.2, FLOOR, -1.6, { expr: ex(t, T.alvo, "grin", "stern", "laugh", "grin"), maos: t > T.umbrella ? "acenar" : undefined }, t);
      break;
    }
    case "village": {
      fires();
      const k = u(T.mas, T.selva);
      ([[-1.2, -50, 0, zomb], [0.6, -51.5, 1, zomb2], [1.6, -49, 2, zomb], [-0.2, -53, 3, zomb2]] as [number, number, number, Who][]).forEach(([x, z, i, w]) =>
        put(out, cam, w, TX + x, FLOOR, z + 3 * k, { expr: "zombie", mode: "anda", phase: ph(0.9, i * 0.3), encolher: 0.35, facing: x < 0 ? 1 : -1 }, t));
      break;
    }
    case "manuela":
    case "cure": {
      const c = s.crowd === "cure", go = !c && t > T.guia, k = u(T.guia, T.conta);
      if (!c) fires();
      put(out, cam, manuela, TX, FLOOR, -38 - (go ? 3 * k : 0), { expr: go ? "determined" : c ? ex(t, T.conta, "olhaBaixo", "marejado", "chorando", "marejado") : ex(t, T.selva, "worried", "shy", "determined"),
        ...(go ? { mode: "anda", phase: ph(1.1), back: true } : {}), maos: c ? "peito" : undefined, blink: c ? 0 : undefined }, t);
      if (c && t > T.virus) blue(TX + 0.25, 0.75, -37.9, 0.9 * pop(T.virus), 0.6);
      put(out, cam, leon, TX - 1.0, FLOOR, -35.5 - (go ? 3 * k : 0), { expr: go ? "determined" : c ? ex(t, T.conta, "worried", "marejado") : "surprised",
        ...(go ? { mode: "anda", phase: ph(1.1, 0.4), back: true } : { facing: 1 }) }, t);
      put(out, cam, krauser, TX + 1.0, FLOOR, -35.5 - (go ? 3 * k : 0), { expr: go ? "stern" : c ? "olhaLado" : "annoyed",
        ...(go ? { mode: "anda", phase: ph(1.1, 0.8), back: true } : { facing: -1 }) }, t);
      break;
    }
    case "hilda": {
      const m = t > MONSTER - 0.1;
      put(out, cam, leon, HX - 1.0, FLOOR, 0, { expr: m ? "assustado" : ex(t, T.mansao, "stern", "worried"), prop: "pistol", facing: 1 }, t);
      put(out, cam, krauser, HX - 1.8, FLOOR, 0.5, { expr: m ? "determined" : "stern", facing: 1 }, t);
      if (!m) put(out, cam, hilda, HX + 1.2, FLOOR, -2.6, { expr: ex(t, T.mansao, "worried", "marejado", "olhaBaixo"), facing: -1, maos: t > T.toma ? "boca" : "peito" }, t);
      else { put(out, cam, hilda2, HX + 1.4, FLOOR, -2.8, { expr: "zombie", facing: -1, reach: -1 }, t, 1.6); burst(out, "turn", t - MONSTER, HX + 1.4, 1.6, -2.6, 2.6, "#ff5080", 0.5); }
      break;
    }
    case "arm": {
      const down = t > HILDA_DOWN;
      if (!down) put(out, cam, hilda2, HX + 1.4, FLOOR, -2.8, { expr: "zombie", facing: -1, reach: -1 }, t, 1.6);
      burst(out, "down", t - HILDA_DOWN, HX + 1.4, 1.6, -2.6, 3.4, "#ffffff", 0.5);
      put(out, cam, leon, HX - 0.6, FLOOR, 0, { expr: down ? ex(t, HILDA_DOWN, "determined", "worried") : "determined", prop: down ? undefined : "pistol", facing: 1 }, t);
      const hurt = t > ARM;
      put(out, cam, krauser, HX - 1.6, FLOOR, 0.4, { expr: hurt ? ex(t, ARM, "pained", "annoyed") : "stern", maos: hurt ? "peito" : undefined, encolher: hurt ? 0.3 : 0, facing: 1, blink: hurt ? 0 : undefined }, t);
      burst(out, "arm", t - ARM, HX - 1.4, 1.0, 0.5, 1.4, "#ffd060", 0.4);
      break;
    }
    case "vcomplex":
    case "together": {
      const tg = s.crowd === "together", gone = tg && t > WIN + 0.1;
      if (!gone) put(out, cam, vcomp, HX + 1.0, FLOOR, -4.2, { expr: "zombie", facing: -1, reach: -1 }, t, 2.3);
      put(out, cam, leon, HX - 1.0, FLOOR, 0.4, { expr: gone ? "relief" : ex(t, T.fim, "assustado", "determined"), prop: gone ? undefined : "pistol", facing: 1 }, t);
      put(out, cam, krauser, HX - 1.9, FLOOR, 0.8, { expr: gone ? "smile_closed" : "pained", maos: "peito", facing: 1 }, t);
      put(out, cam, manuela, HX - 0.2, FLOOR, 0.6, { expr: tg ? (gone ? "relief" : ex(t, T.usa, "determined", "stern", "determined")) : "assustado", facing: 1, encolher: tg ? 0 : 0.3 }, t);
      if (tg && !gone) blue(HX - 0.2, 1.1, 0.7, 1.4 + 1.6 * u(T.usa, T.ajudar), 0.55);
      if (tg) { burst(out, "help", t - T.ajudar, HX + 0.6, 1.4, -2, 3, "#80c0ff", 0.5); burst(out, "win", t - WIN, HX + 1.0, 2.2, -4, 5, "#ffffff", 0.7); }
      break;
    }
    case "rescue": break;
    case "y2009": {
      const walk = t > T.era && t < T.trilhos, k = u(T.era, T.trilhos);
      put(out, cam, leon, LX - 0.3 + (walk ? 0.6 * k : 0), FLOOR, -0.3, { expr: ex(t, T.re, "determined", "stern", "piscadinha", "determined"), prop: "pistol", facing: 1,
        ...(walk ? { mode: "anda", phase: ph(1.2) } : {}) }, t);
      if (t > T.trilhos) reticle("#6aff7a", LX + 0.9, 1.1, -0.6, 0.6, 0);
      break;
    }
    case "hero": {
      put(out, cam, leon, LX - 0.3, FLOOR, -0.3, { expr: ex(t, T.heroi0, "smile", "estrelas"), facing: 1, maos: "nuca" }, t);
      break;
    }
    case "unfit": {
      put(out, cam, leon, LX - 0.5, FLOOR, -0.3, { expr: ex(t, T.krauser2, "worried", "marejado", "worried"), facing: 1 }, t);
      put(out, cam, krauser, LX + 0.6, FLOOR, -0.3, { expr: ex(t, T.krauser2, "olhaBaixo", "emburrado", "annoyed", "emburrado"), facing: -1, maos: "peito" }, t);
      break;
    }
    case "wesker": {
      const k = u(T.larga, T.curativo2);
      put(out, cam, krauser, CX - 0.2, FLOOR, -1.5 - 6 * k, { expr: "stern", mode: "anda", phase: ph(0.9), back: true, jeito: "largado" } as FrontOpts, t);
      break;
    }
    case "echo":
    case "endq": {
      const e = s.crowd === "echo";
      if (e && t < T.mesma) arm(CX, 1.25, -4, 1.3);
      else put(out, cam, leon, CX + 0.2, FLOOR, -1.0, { expr: e ? ex(t, T.mesma, "marejado", "olhaBaixo", "marejado") : ex(t, T.qual, "pensativo", "smile_closed"), facing: e ? -1 : 0,
        sinal: e ? undefined : "pergunta", sinalT: pop(T.qual + 0.2), blink: e ? 0 : undefined }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

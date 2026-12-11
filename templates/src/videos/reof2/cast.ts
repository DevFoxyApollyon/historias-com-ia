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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, SHOT, BOOMT, MISSILE, OFF, ON, glide, SUBT, Crowd, CX, LX, DX, TX, STX, HPX, PAD, WRECK, PAPER, RUX, FLX, LBX, GMX } from "./story";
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




// ---------------- Resident Evil Outbreak File #2 cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Alyssa Ashcroft: reporter, dark blazer over a white collar, short blond bob
const ALYSSA: Outfit = vestirDeJogo("loira", { jacket: "#2e2e3a", pants: "#2a2a34", boots: "#1a1a20", hat: "bob", hair: "#e2c27a", gola: "#f2efe8", golaForma: "camisa", seed: 44 });
// Kevin Ryman: Raccoon police uniform, brown hair
const KEVIN: Outfit = vestirDeJogo("policial", { hair: "#5a3a22", hat: "espetado", seed: 47 });
// David King: handyman, dark work jacket, tool belt, black hair
const DAVID: Outfit = vestirDeJogo("sobrevivente", { jacket: "#2a3040", aberta: "#6a7080", pants: "#2a2a30", hat: "tufos", hair: "#1a1a1e", barba: undefined, mochila: undefined, cinturao: "#7a5a30", seed: 50 });
// Mark Wilkins: security guard, olive uniform, big
const MARK: Outfit = vestirDeJogo("soldado", { jacket: "#5a6a44", colete: undefined, pants: "#3a4030", hat: "tufos", hair: "#1a1612", skin: "#8a5a3a", build: "stout", seed: 53 });
// Cindy Lennox: waitress, pink uniform with a white apron collar, blond ponytail
const CINDY: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#d87a8a", manga: "#d87a8a", pants: "#3a3040", hat: "rabo", hair: "#e8c880", mochila: undefined, estampa: undefined, cap: undefined,
  gola: "#f4f0ea", golaForma: "redonda", seed: 56 });
// Yoko Suzuki: student, blue top, a backpack, short black hair
const YOKO: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#3a5aa8", manga: "#3a5aa8", pants: "#2a2a34", hat: "bob", hair: "#16161c", mochila: "#c8a060", estampa: undefined, cap: undefined, seed: 59 });
// Jim Chapman: subway staffer, teal uniform, short black hair
const JIM: Outfit = vestirDeJogo("sobrevivente", { jacket: "#2e6a72", aberta: undefined, pants: "#2a3038", hat: "tufos", hair: "#141414", barba: undefined, mochila: undefined, skin: "#8a5a3a", seed: 62 });
// George Hamilton: surgeon, white coat, blue tie
const GEORGE: Outfit = vestirDeJogo("agente", { jacket: "#eeeeea", pants: "#3a3a44", boots: "#2a2420", hat: "tufos", hair: "#3a2a20", luvas: undefined, coldre: undefined, belt: undefined,
  gola: "#f8f8f4", golaForma: "camisa", gravata: "#3a4a8a", seed: 65 });
// Al: an old man of the woods, red plaid shirt, grey hair and beard, a villain
const AL: Outfit = vestirDeJogo("sobrevivente", { jacket: "#8a3a2a", aberta: undefined, pants: "#4a4034", hat: "tufos", hair: "#b8b4aa", barba: "#b8b4aa", mochila: undefined,
  estampa: "#5a2418", estampaForma: "listras", vilao: true, seed: 68 });
// Linda: scientist, white lab coat, brown ponytail
const LINDA: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#f0f0ec", manga: "#f0f0ec", pants: "#4a4a54", hat: "rabo", hair: "#5a3a26", mochila: undefined, estampa: undefined, cap: undefined,
  gola: "#a8c0d8", golaForma: "camisa", seed: 71 });
// Marvin: a hurt police officer
const MARVIN: Outfit = vestirDeJogo("policial", { hair: "#141414", hat: "tufos", skin: "#7a4a30", seed: 74 });
// Alyssa's friend in the flashback: a grey coat, dark hair
const FRIEND: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#7a8090", manga: "#7a8090", pants: "#3a3a44", hat: "long", hair: "#3a2a24", mochila: undefined, estampa: undefined, cap: undefined, seed: 77 });
// the townspeople, turned: grey-green, red eyes
const ZOMB: Outfit = { jacket: "#3a3a48", pants: "#2a2a34", boots: "#1a1a20", hat: "espetado", hair: "#6a6050", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const ZOMB2: Outfit = { ...ZOMB, jacket: "#6a2a3a", hat: "long", hair: "#4a3020", seed: 96 };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const alyssa = W(1, ALYSSA, "alyssa"), kevin = W(2, KEVIN, "kevin"), david = W(3, DAVID, "david"), mark = W(4, MARK, "mark"), cindy = W(5, CINDY, "cindy"),
  yoko = W(6, YOKO, "yoko"), jim = W(7, JIM, "jim"), george = W(8, GEORGE, "george"), al = W(9, AL, "al"), linda = W(10, LINDA, "linda"),
  marvin = W(11, MARVIN, "marvin"), friend = W(12, FRIEND, "friend"), zomb = W(13, ZOMB, "zomb"), zomb2 = W(14, ZOMB2, "zomb2");
const EIGHT = [alyssa, kevin, david, mark, cindy, yoko, jim, george];

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  alyssa: [...scare(T.apagado, 0.12), ...scare(T.reconhece, 0.16), ...scare(MISSILE, 0.12), { t: T.filha, tipo: "pousa", forca: 0.1 }],
  cindy: [...scare(T.fogo, 0.14)],
  jim: [...scare(BOOMT, 0.18)],
  yoko: [...scare(T.sobe, 0.12)],
  kevin: [...scare(T.elefante, 0.14), { t: ON, tipo: "pousa", forca: 0.12 }],
  mark: [...scare(SHOT, 0.12)],
  al: [{ t: T.al, tipo: "estica", forca: 0.1 }, { t: T.planta, tipo: "estica", forca: 0.14 }],
  zomb: [{ t: T.zumbi, tipo: "estica", forca: 0.16 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { alyssa: [T.reconhece], jim: [BOOMT], kevin: [T.elefante] };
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
/** the 2016 newspaper (our own design, no real masthead): headline bars, a photo, the byline ALYSSA ASHCROFT and the year */
const paperDraw = (lit: boolean) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#efe8d6"; g.fillRect(0, 0, 600, 800);
  g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, 590, 790);
  g.fillStyle = INK; g.font = "900 64px Arial Black, Arial, sans-serif"; g.textAlign = "center"; g.fillText("O DIÁRIO", 300, 86);
  g.fillRect(30, 104, 540, 6); g.font = "700 30px Arial, sans-serif"; g.fillText("2016", 300, 146); g.fillRect(30, 162, 540, 4);
  g.fillStyle = "#3a3440"; for (const [y, w] of [[200, 520], [244, 470]] as [number, number][]) g.fillRect(300 - w / 2, y, w, 26);
  g.fillStyle = "#8a8478"; g.fillRect(40, 300, 250, 200); g.fillStyle = "#6a6458"; g.beginPath(); g.moveTo(40, 500); g.lineTo(130, 380); g.lineTo(200, 450); g.lineTo(240, 410); g.lineTo(290, 500); g.fill();
  g.fillStyle = "#9a9488"; for (let i = 0; i < 9; i++) g.fillRect(310, 304 + i * 22, i === 8 ? 140 : 250, 9);
  for (let i = 0; i < 9; i++) g.fillRect(40, 560 + i * 22, i % 4 === 3 ? 380 : 520, 9);
  if (lit) { g.fillStyle = "rgba(255,214,90,0.55)"; g.fillRect(36, 512, 528, 40); }
  g.fillStyle = "#b0262e"; g.font = "800 30px Arial, sans-serif"; g.textAlign = "left"; g.fillText("POR ALYSSA ASHCROFT", 44, 543);
};
/** a pen lying next to the paper */
const penDraw = (p: Pen) => { const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK; g.fillRect(0, 10, 256, 14); g.fillStyle = "#2a4aa8"; g.fillRect(4, 12, 200, 10); g.fillStyle = "#c8c8cc"; g.beginPath(); g.moveTo(236, 10); g.lineTo(256, 17); g.lineTo(236, 24); g.fill(); };
/** the zombie elephant: a big grey cartoon silhouette with a red eye (no gore) */
const elephantDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  const body = "#5a5a68", dark = "#3a3a46";
  g.fillStyle = dark; for (const x of [150, 230, 400, 470]) g.fillRect(x, 360, 64, 140);
  g.fillStyle = body; g.beginPath(); g.ellipse(310, 300, 210, 140, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(130, 230, 100, 95, 0, 0, 7); g.fill();
  g.fillStyle = dark; g.beginPath(); g.ellipse(170, 220, 70, 95, -0.2, 0, 7); g.fill();
  g.strokeStyle = body; g.lineWidth = 46; g.lineCap = "round"; g.beginPath(); g.moveTo(70, 270); g.quadraticCurveTo(20, 360, 60, 440); g.stroke();
  g.fillStyle = "#e8e2d0"; g.beginPath(); g.moveTo(80, 290); g.quadraticCurveTo(40, 330, 30, 300); g.lineTo(70, 280); g.fill();
  g.fillStyle = "#ff2a1e"; g.beginPath(); g.arc(100, 205, 15, 0, 7); g.fill(); g.fillStyle = "#ffd0c0"; g.beginPath(); g.arc(104, 201, 5, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.ellipse(310, 300, 210, 140, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(130, 230, 100, 95, 0, 0, 7); g.stroke();
};
/** a giant vine of the plant that took the hospital (dark green, curling) */
const vineDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = "round";
  for (const [w, c] of [[60, INK], [44, "#2e5a2a"], [14, "#4a8a3a"]] as [number, string][]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(128 + 40 * Math.sin(k), 1000);
    for (let y = 1000; y > 60; y -= 40) g.lineTo(128 + 60 * Math.sin(y / 120 + k * 2), y);
    g.stroke(); }
  g.fillStyle = "#c83a4a"; g.beginPath(); g.arc(128 + 60 * Math.sin(60 / 120 + k * 2), 60, 34, 0, 7); g.fill();
};

/** subtitle index at time t: faces change with every subtitle (CLAUDE.md, kit comum 1) */
const subAt = (t: number) => { let i = 0; while (i < SUBT.length && SUBT[i] <= t + 0.05) i++; return i; };
/** expression for this subtitle: cycles through the list from the subtitle at `a` (never the same for 3 subtitles) */
const ex = (t: number, a: number, ...l: Expr[]): Expr => l[Math.max(0, subAt(t) - subAt(a)) % l.length];
/** weather in every scene (comum/clima.ts): a box of particles 1.5..5 m in front of the camera */
const CLIMA: Record<Crowd, [Tipo, number]> = {
  paper: ["poeira", 15], reporter: ["chuva", 50], erased: ["chuva", 40], bar: ["chuva", 50], virus: ["chuva", 40], zoo: ["poeira", 40], fire: ["poeira", 50],
  metro: ["poeira", 30], forest: ["luzinhas", 18], hospital: ["poeira", 25], wife: ["poeira", 35], marvin: ["poeira", 25], linda: ["luzinhas", 15],
  missile: ["poeira", 30], y2004: ["luzinhas", 18], only: ["petalas", 14], echo: ["poeira", 15],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  const [tipo, n] = CLIMA[crowd];
  if (n <= 0) return;
  FWD.crossVectors(UP, cam.right).normalize();
  const c = cam.pos.clone().addScaledVector(FWD, 3.2), sm = 2.4;
  for (const f of particulas(tipo, t, { x: [c.x - sm, c.x + sm], y: [c.y - 2.2, c.y + 1.8], z: [c.z - sm, c.z + sm] }, n, 7)) out.fx.push(f as FxPlace);
};

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  SNOW = false;
  WET = ["reporter", "erased", "bar", "virus"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const paper = (lit: boolean) => {
    out.fx.push({ key: `paper|${lit}`, cw: 600, ch: 800, draw: paperDraw(lit), x: PAPER[0], y: PAPER[1], z: PAPER[2], w: 0.42, h: 0.56, flat: true, rot: 0.12 });
    out.fx.push({ key: "pen", cw: 256, ch: 34, draw: penDraw, x: PAPER[0] + 0.36, y: PAPER[1] + 0.004, z: PAPER[2] + 0.08, w: 0.16, h: 0.022, flat: true, rot: 1.2 });
  };
  /** smoke puffs climbing from the burning helicopter, looping */
  const smoke = () => { for (let i = 0; i < 6; i++) { const k = ((t * 0.22 + i / 6) % 1);
    out.fx.push({ key: "smoke", cw: 256, ch: 256, draw: smokeDraw, x: WRECK[0] + 0.6 * Math.sin(i * 2.1) + 1.4 * k, y: 1.6 + 7 * k, z: WRECK[2] + 0.5, w: 2 + 4 * k, h: 2 + 4 * k, soft: true, op: 0.8 * (1 - k) } as FxPlace); } };
  const PY = PAD[1];
  switch (s.crowd) {
    case "paper": paper(t > T.assinada); break;
    case "reporter": {
      put(out, cam, alyssa, RUX - 0.6, FLOOR, 0.6, { expr: ex(t, T.anos, "determined", "smile", "pensativo"), maos: "segurar", facing: 1 }, t);
      put(out, cam, kevin, RUX + 1.6, FLOOR, -4 + 1.2 * u(T.anos, T.umbrella), { expr: "neutral", mode: "anda", phase: ph(1.0), facing: -1 }, t);
      put(out, cam, george, RUX - 2.0, FLOOR, -7, { expr: "neutral", facing: 1 }, t);
      break;
    }
    case "erased": {
      const late = t > T.arklay;
      put(out, cam, alyssa, RUX - 0.6, FLOOR, 0.6, { expr: late ? "olhaBaixo" : ex(t, T.umbrella, "pensativo", "assustado", "sweat"), maos: late ? "peito" : "rosto", facing: 1, encolher: 0.15 }, t);
      if (late) put(out, cam, zomb, RUX + 1.4, FLOOR, -6, { expr: "zombie", mode: "anda", phase: ph(0.8), encolher: 0.35, facing: -1 }, t);
      break;
    }
    case "bar": {
      const run = t > T.oito, k = u(T.oito, T.todos);
      ([[-2.2, -10, zomb], [-0.6, -13, zomb2], [1.0, -11, zomb], [2.4, -14, zomb2], [0.2, -17, zomb]] as [number, number, Who][]).forEach(([x, z, w], i) =>
        put(out, cam, w, RUX + x, FLOOR, z + 3 * u(T.agora, T.todos), { expr: "zombie", mode: "anda", phase: ph(0.9, i * 0.3), encolher: 0.35, facing: x < 0 ? 1 : -1 }, t));
      if (run) EIGHT.forEach((w, i) => {
        const x = -2.1 + (i % 4) * 1.4 + (i > 3 ? 0.7 : 0), z = (i > 3 ? -2.2 : -0.8) + 2.4 * k;
        put(out, cam, w, RUX + x, FLOOR, z, { expr: ex(t, T.oito, "assustado", "sweat", "determined"), mode: "anda", phase: ph(2.0, i * 0.37), ...(w === alyssa || w === kevin ? { prop: "pistol" as const } : {}) }, t);
      });
      break;
    }
    case "virus": {
      put(out, cam, yoko, RUX + 0.2, FLOOR, 0.4, { expr: ex(t, T.todos, "sweat", "assustado", "marejado", "sweat"), maos: "peito", facing: -1, encolher: 0.25, blink: t > T.sobe ? 0 : undefined }, t);
      put(out, cam, alyssa, RUX - 0.7, FLOOR, 0.4, { expr: ex(t, T.todos, "worried", "determined", "sweat"), facing: 1 }, t);
      put(out, cam, david, RUX + 1.4, FLOOR, -1.2, { expr: "stern", facing: -1 }, t);
      break;
    }
    case "zoo": {
      const k = u(T.zoo, T.quando);
      EIGHT.slice(0, 5).forEach((w, i) => put(out, cam, w, TX - 1.2 + i * 0.6, FLOOR, -4 - 7 * k - (i % 2) * 0.8,
        { expr: ex(t, T.zoo, "assustado", "sweat", "determined"), mode: "anda", phase: ph(2.1, i * 0.4), back: t < T.elefante || t > T.resgate }, t));
      // the elephant follows from behind (toward -z)
      const ez = 6 - 5.5 * k;
      out.fx.push({ key: "elephant", cw: 600, ch: 520, draw: elephantDraw, x: TX - 0.6, y: 2.3, z: ez, w: 5.2, h: 4.5, rot: 0.04 * Math.sin(t * 6) });
      out.fx.push({ key: `blob|contact|#2a2638`, cw: 128, ch: 128, draw: (p) => fxContact(p, "#2a2638"), x: TX - 0.6, y: 0.02, z: ez, w: 4.4, h: 1.6, flat: true });
      if (t > T.resgate) smoke();
      break;
    }
    case "fire": {
      smoke();
      put(out, cam, cindy, TX - 0.6, FLOOR, -11.5, { expr: ex(t, T.quando, "olhosGrandes", "marejado", "chorando"), maos: t > T.fogo ? "boca" : undefined, facing: 1, blink: t > T.fogo ? 0 : undefined }, t);
      put(out, cam, mark, TX - 1.8, FLOOR, -10.6, { expr: "worried", facing: 1 }, t);
      put(out, cam, kevin, TX + 0.6, FLOOR, -10.8, { expr: ex(t, T.quando, "surprised", "stern"), facing: 1 }, t);
      break;
    }
    case "metro": {
      put(out, cam, jim, STX - 0.5, FLOOR, 0.2, { expr: t > BOOMT ? ex(t, BOOMT, "assustado", "sweat") : ex(t, T.metro, "smile", "surprised"), facing: -1, encolher: t > BOOMT ? 0.35 : 0 }, t);
      put(out, cam, david, STX - 1.4, FLOOR, 0.6, { expr: t > BOOMT ? "assustado" : "stern", facing: -1 }, t);
      put(out, cam, yoko, STX + 0.4, FLOOR, 0.8, { expr: t > BOOMT ? "assustado" : "worried", facing: -1, encolher: 0.2 }, t);
      burst(out, "train", t - BOOMT, STX - 3.0, 0.8, -2.8, 6, "#ffa040", 0.8);
      if (t > BOOMT) glow(out, "rgba(255,140,50,0.8)", STX - 3.0, 0.8, -2.6, 6 * (0.85 + 0.15 * Math.sin(t * 13)), 0.6);
      break;
    }
    case "forest": {
      put(out, cam, al, FLX + 0.1, FLOOR, -4.0, { expr: ex(t, T.floresta, "smile", "grin", "smile_closed", "grin"), maos: "acenar", facing: -1 }, t);
      const walk = t > T.promete, k = u(T.promete, T.leva);
      ([[alyssa, -0.75], [kevin, 0.95], [cindy, -1.35]] as [Who, number][]).forEach(([w, x], i) =>
        put(out, cam, w, FLX + x, FLOOR, (i === 2 ? -0.6 : -1.0) - 1.0 * k, walk ? { expr: "neutral", mode: "anda", phase: ph(1.0, i * 0.3), back: true } : { expr: ex(t, T.floresta, "worried", "pensativo"), facing: 1 }, t));
      break;
    }
    case "hospital": {
      const fb = t > T.investigado, gone = t > T.amiga + 0.9;
      if (!fb) {
        put(out, cam, alyssa, LX - 0.4, FLOOR, -0.6, { expr: t > T.reconhece ? ex(t, T.reconhece, "olhosGrandes", "assustado") : "worried", facing: 1, maos: t > T.reconhece ? "boca" : undefined }, t);
        put(out, cam, kevin, LX + 0.6, FLOOR, -0.2, { expr: "stern", facing: -1 }, t);
        put(out, cam, yoko, LX - 1.5, FLOOR, 0.2, { expr: "worried", facing: 1, encolher: 0.2 }, t);
      } else {
        put(out, cam, alyssa, LX - 0.05, FLOOR, -1.0, { expr: gone ? "marejado" : ex(t, T.investigado, "determined", "smile"), maos: gone ? "peito" : "segurar", facing: 1, blink: gone ? 0 : undefined }, t);
        if (!gone) put(out, cam, friend, LX + 0.85, FLOOR, -1.0, { expr: ex(t, T.investigado, "smile", "smile_closed"), facing: -1 }, t);
        else glow(out, "rgba(200,220,255,0.7)", LX + 0.85, 1.0, -1.0, 1.6 * (1 - u(T.amiga + 0.9, T.amiga + 1.6)), 0.8);
      }
      break;
    }
    case "wife": {
      const vines = t > T.esposa;
      put(out, cam, al, LX + 0.9, FLOOR, -1.0, { expr: ex(t, T.alimentar, "grin", "laugh", "grin"), facing: -1 }, t);
      if (vines) {
        put(out, cam, alyssa, LX - 0.15, FLOOR, 0.4, { expr: ex(t, T.esposa, "assustado", "olhosGrandes"), facing: 1, encolher: 0.3 }, t);
        const k = u(T.esposa, T.planta + 0.6);
        [[-2.2, 0], [-0.9, 1.3], [1.0, 2.1], [2.3, 0.7]].forEach(([x, ph0], i) =>
          out.fx.push({ key: `vine|${i}`, cw: 256, ch: 1024, draw: vineDraw(ph0 + q(t, 6) * 0.6), x: LX + x, y: 0.2 + 1.2 * k, z: -2.3, w: 0.7, h: 2.8 * k + 0.01 }));
        glow(out, "rgba(200,60,80,0.6)", LX + 0.6, 1.6, -2.2, 4, 0.6);
      }
      break;
    }
    case "marvin": {
      const k = u(T.delegacia, T.deixam);
      if (t < T.deixam) {
        ([[alyssa, -0.6], [kevin, 0.2], [mark, 0.9]] as [Who, number][]).forEach(([w, x], i) =>
          put(out, cam, w, CX + x, FLOOR, -0.4 - 1.0 * k - 0.2 * i, { expr: "worried", mode: "anda", phase: ph(1.0, i * 0.3), back: true }, t));
        put(out, cam, marvin, CX + 0.1, FLOOR, -6.5, { expr: "marejado", maos: "acenar", facing: 0 }, t);
      } else {
        put(out, cam, marvin, CX + 0.1, FLOOR, -6.5, { expr: ex(t, T.deixam, "marejado", "olhaBaixo", "relief"), maos: "peito", facing: 0, blink: 0 }, t);
        if (t > T.mesmo) put(out, cam, kevin, CX - 0.4, FLOOR, -2.0, { expr: ex(t, T.mesmo, "marejado", "olhaBaixo", "determined"), facing: 1, blink: 0 }, t);
      }
      break;
    }
    case "linda": {
      const hit = t > SHOT, carried = t > T.carregam;
      if (!carried) {
        if (!hit) put(out, cam, linda, LBX + 0.7, FLOOR, -1.4, { expr: ex(t, T.lab, "worried", "determined", "smile"), facing: -1, maos: "segurar" }, t);
        else lie(out, cam, linda, LBX + 0.6, -1.4, t, 0.85, -1, FLOOR, "pained");
        put(out, cam, mark, LBX - 0.3, FLOOR, -1.0, { expr: hit ? "assustado" : "stern", facing: 1 }, t);
        put(out, cam, alyssa, LBX - 1.1, FLOOR, -0.6, { expr: hit ? "olhosGrandes" : "worried", facing: 1 }, t);
      } else {
        const k = u(T.carregam, T.fogem);
        const mx = LBX - 0.4 + 0.3 * k, mz = -1.0 + 0.8 * k;
        put(out, cam, mark, mx, FLOOR, mz, { expr: ex(t, T.carregam, "determined", "sweat"), mode: "anda", phase: ph(1.1) }, t);
        lie(out, cam, linda, mx + 0.05, mz + 0.12, t, 0.72, -1, 0.62, "pained");
        put(out, cam, alyssa, mx - 0.85, FLOOR, mz - 0.4, { expr: "determined", prop: "pistol", facing: -1 }, t);
      }
      burst(out, "shot", t - SHOT, LBX + 0.9, 1.1, -1.5, 1.6, "#ffffff", 0.35);
      break;
    }
    case "missile": {
      const k = u(T.fogem, T.missil);
      if (t < T.missil + 0.3) ([[alyssa, -0.9], [kevin, 0], [mark, 0.9]] as [Who, number][]).forEach(([w, x], i) =>
        put(out, cam, w, HPX + x, PY, 2.4 - 3.0 * k, { expr: "determined", mode: "anda", phase: ph(1.6, i * 0.3), back: true }, t));
      burst(out, "missile", t - MISSILE, HPX + 30, 18, -160, 120, "#ffffff", 1.0);
      if (t > MISSILE) glow(out, "rgba(255,190,120,0.95)", HPX + 30, 14, -158, 160 * (1 - 0.4 * u(MISSILE, MISSILE + 2)), 1);
      break;
    }
    case "y2004": {
      const off = t > OFF && t < ON, party = t > ON;
      ([[kevin, -1.3], [yoko, -0.5], [david, 0.3], [cindy, 1.0]] as [Who, number][]).forEach(([w, x], i) =>
        put(out, cam, w, GMX + x, FLOOR, 0.5, { expr: party ? ex(t, ON, "feliz", "estrelas", "smile") : off ? (i % 2 ? "choro" : "olhaBaixo") : ex(t, T.re + i * 0.3, "determined", "smile", "stern"),
          maos: party ? "acenar" : "segurar", facing: x < 0 ? -1 : 1, pulo: party ? q(Math.max(0, Math.sin((t - ON) * 9 + i)) * 0.15, 15) : 0,
          sinal: party && i === 1 ? "brilho" : undefined, sinalT: pop(ON) }, t));
      if (!off) glow(out, "rgba(140,120,255,0.8)", GMX - 2.2, 1.1, -2.2, 1.8, 0.8);
      break;
    }
    case "only": {
      // eight in a line; one by one they turn to light until only Alyssa is left
      EIGHT.forEach((w, i) => {
        const x = -2.9 + i * 0.85, at = T.so + 0.18 * (i < 1 ? 99 : i), there = t < at;
        if (w === alyssa) put(out, cam, alyssa, HPX - 0.2, PY, 0.4, { expr: t > T.cidade ? ex(t, T.cidade, "marejado", "determined") : t > T.viva ? "smile" : "neutral", facing: 0, maos: t > T.cidade ? "peito" : undefined }, t);
        else if (there) put(out, cam, w, HPX + (x < -0.2 ? x - 0.5 : x + 0.6), PY, 0.6 + 0.2 * (i % 2), { expr: "relief", facing: x < 0 ? 1 : -1 }, t);
        else glow(out, "rgba(255,230,200,0.8)", HPX + (x < -0.2 ? x - 0.5 : x + 0.6), PY + 1.0, 0.6, 1.4 * (1 - u(at, at + 0.6)), 0.8);
      });
      break;
    }
    case "echo": {
      paper(true);
      put(out, cam, alyssa, DX - 0.6, FLOOR, 0.0, { expr: t > T.qual ? ex(t, T.qual, "smile", "piscadinha") : t > T.filha ? ex(t, T.filha, "love", "smile", "feliz") : ex(t, T.respondeu, "determined", "smile_closed"),
        maos: t > T.qual ? "acenar" : t > T.filha ? "peito" : "segurar", facing: 1, sinal: t > T.qual ? "pergunta" : t > T.filha ? "coracao" : undefined, sinalT: t > T.qual ? pop(T.qual + 0.2) : pop(T.filha) }, t);
      break;
    }
  }
  clima(out, s.crowd, t, cam);
  return out;
};
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1, y = FLOOR, expr: Expr = "dazed") =>
  put(out, cam, who, x, y + 0.22 * sc, z, { mode: "stand", expr, blink: 1 }, t, sc, { roll: side * 1.48 });
export { FPS, T_WAR, T_NOT, smooth, clamp01, glide, HPX, STX };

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
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, BITE, RELEASE, GONE, CURE, SHUT, OPEN, glide, SUBT, Crowd, HX, HPX, PAD, BARX, RUX, LABX, HOSX, UNX, SEATS, ROW } from "./story";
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





// ---------------- Resident Evil Outbreak cast: the game's outfits, colours and hair, in the channel's round ("fofo") style ----------------
// Kevin Ryman: police uniform, dark vest, brown hair
const KEVIN: Outfit = vestirDeJogo("policial", { jacket: "#2e4064", pants: "#1e2636", hat: "tufos", hair: "#6a4428", skin: "#ecc8a8", seed: 101 });
// David King: dark leather jacket, slicked black hair, gloves (the handyman)
const DAVID: Outfit = vestirDeJogo("agente", { jacket: "#2a2a30", pants: "#3a3a46", hat: "espetado", hair: "#1e1a1a", luvas: "#4a3a2a", coldre: undefined, belt: undefined,
  skin: "#e8c4a4", seed: 102 });
// Mark Wilkins: big security guard, khaki uniform, grey hair and beard
const MARK: Outfit = vestirDeJogo("sobrevivente", { jacket: "#7a7458", pants: "#4a4838", boots: "#2a2420", hat: "tufos", hair: "#b8b6ae", barba: "#b8b6ae",
  mochila: undefined, aberta: undefined, gola: "#7a7458", golaForma: "camisa", skin: "#e2b898", seed: 103 });
// Alyssa Ashcroft: beige trench coat, short brown bob (the reporter)
const ALYSSA: Outfit = vestirDeJogo("loira", { jacket: "#c8b088", pants: "#3a3236", boots: "#4a3020", hat: "bob", hair: "#5a3a26", gola: "#c8b088", golaForma: "camisa",
  cinturao: "#8a7050", skin: "#f6dcc8", seed: 104 });
// Cindy Lennox: waitress, white blouse, dark vest, blond ponytail
const CINDY: Outfit = vestirDeJogo("loira", { jacket: "#f2eee6", colete: "#2e2e3a", pants: "#2e2e3a", boots: "#2a2228", hat: "rabo", hair: "#e8c880",
  gola: "#f2eee6", golaForma: "camisa", skin: "#fbe2cc", seed: 105 });
// Yoko Suzuki: purple top, short black hair, a big backpack (the student)
const YOKO: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#7a5a9a", manga: "#7a5a9a", pants: "#4a4a5a", boots: "#3a3040", hat: "bob", hair: "#1a1a1e", cap: undefined,
  mochila: "#8a6a4a", estampa: undefined, skin: "#f6dcc8", seed: 106 });
// Jim Chapman: blue subway uniform and cap, nervous
const JIM: Outfit = vestirDeJogo("policial", { jacket: "#2a5a8a", pants: "#26344a", colete: undefined, coldre: undefined, cinturao: "#1a1a1a", hat: "cap", cap: "#2a5a8a",
  hair: "#1a1410", skin: "#9a6a48", seed: 107 });
// George Hamilton: white doctor's coat over a blue shirt and a tie
const GEORGE: Outfit = { jacket: "#f2f2ee", aberta: "#8aa6c8", gravata: "#6a2a2a", pants: "#3a3a46", boots: "#2a2228", hat: "tufos", hair: "#2a2420",
  skin: "#dcac8c", fofo: true, seed: 108 } as Outfit;
// Will: the bartender, white shirt, black vest, red tie
const WILL: Outfit = { jacket: "#f2eee6", colete: "#24242a", gravata: "#8a1a1a", pants: "#24242a", boots: "#1a1a1a", hat: "tufos", hair: "#6a4a2a", skin: "#ecc8a8",
  gola: "#f2eee6", golaForma: "camisa", fofo: true, seed: 109 } as Outfit;
// Greg Mueller: lab coat, grey hair, glasses, a villain
const MUELLER: Outfit = { jacket: "#e8ecee", aberta: "#4a4a5a", pants: "#2a2a30", boots: "#141418", hat: "tufos", hair: "#8a8a8a", glasses: "#241726", skin: "#eed4bc",
  fofo: true, seed: 110, vilao: true } as Outfit;
// the Thanatos: a huge pale Tyrant, dark trousers, red eyes (no gore)
const THANATOS: Outfit = { jacket: "#a0a6ae", pants: "#2a2c30", boots: "#141418", hat: "espetado", hair: "#7a7e86", skin: "#a8acb4", fofo: true, seed: 111, vilao: true,
  olhos: "#ff2a1e" } as Outfit;
// the zombie at the door: grey-green, red eyes
const ZOMB: Outfit = { jacket: "#3a3a48", pants: "#2a2a34", boots: "#1a1a20", hat: "espetado", hair: "#6a6050", skin: "#7a8a6e", fofo: true, seed: 95, vilao: true, olhos: "#ff2a1e" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const kevin = W(1, KEVIN, "kevin"), david = W(2, DAVID, "david"), mark = W(3, MARK, "mark"), alyssa = W(4, ALYSSA, "alyssa"), cindy = W(5, CINDY, "cindy"),
  yoko = W(6, YOKO, "yoko"), jim = W(7, JIM, "jim"), george = W(8, GEORGE, "george"), will = W(9, WILL, "will"), mueller = W(10, MUELLER, "mueller"),
  thanatos = W(11, THANATOS, "thanatos"), zomb = W(12, ZOMB, "zomb");
/** the eight, in the order the narration names them */
const EIGHT: Who[] = [kevin, david, mark, alyssa, cindy, yoko, jim, george];
/** Mark is the big one */
const SIZE: Record<string, number> = { mark: 1.08, thanatos: 1.45 };

/** weather on the cards for this stage (rain wets them, snow sits on them) */
let WET = false, SNOW = false;
/** squash & stretch moments per character (style rule 37): the card squashes before a scare and stretches on it, "on twos" */
type Hit = { t: number; tipo: "amassa" | "estica" | "pousa"; forca?: number };
const scare = (t0: number, k = 0.16): Hit[] => [{ t: t0, tipo: "amassa", forca: k * 0.7 }, { t: t0, tipo: "estica", forca: k }];
const HITS: Record<string, Hit[]> = {
  kevin: [...scare(BITE, 0.12), ...scare(RELEASE, 0.1)], david: scare(BITE, 0.14), mark: scare(BITE, 0.1), alyssa: [...scare(BITE, 0.14), { t: T.mae, tipo: "estica", forca: 0.12 }],
  cindy: scare(BITE, 0.16), yoko: scare(BITE, 0.14), jim: [...scare(BITE, 0.2), ...scare(RELEASE, 0.16)], george: [...scare(BITE, 0.12), { t: CURE, tipo: "estica", forca: 0.16 }],
  zomb: [{ t: BITE - 0.1, tipo: "estica", forca: 0.18 }], thanatos: [{ t: RELEASE, tipo: "estica", forca: 0.2 }],
  mueller: [{ t: RELEASE, tipo: "estica", forca: 0.1 }],
};
/** the body leans in a scare and snaps back (estalo) */
const LEAN: Record<string, number[]> = { cindy: [BITE], jim: [BITE, RELEASE], david: [BITE] };
const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = SIZE[who.okey] ?? 1, extra: Partial<Place> = {}) => {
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
/** the Daylight vaccine: a small glass vial with a green-cyan glow and a silver cap (our drawing) */
const vialDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = "#8affd8"; g.strokeStyle = INK; g.lineWidth = 10;
  g.beginPath(); g.roundRect(70, 80, 116, 300, 40); g.fill(); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.roundRect(92, 110, 22, 220, 11); g.fill();
  g.fillStyle = "#c8ccd4"; g.beginPath(); g.roundRect(60, 30, 136, 70, 16); g.fill(); g.stroke();
  g.fillStyle = "#3ac8a0"; g.beginPath(); g.roundRect(78, 250, 100, 116, 30); g.fill();
};
/** a leech on a wall or a bed: a dark green slug, no gore */
const leechDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#2a3a24"; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); g.ellipse(128, 128, 100, 40, 0.3, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = "rgba(150,180,120,0.5)"; g.lineWidth = 5;
  for (const k of [-50, -15, 20, 55]) { g.beginPath(); g.moveTo(128 + k, 100 + k * 0.3); g.lineTo(128 + k - 8, 156 + k * 0.3); g.stroke(); }
};
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1, y = FLOOR, expr: Expr = "dazed") =>
  put(out, cam, who, x, y + 0.22 * sc, z, { mode: "stand", expr, blink: 1 }, t, sc, { roll: side * 1.48 });

/** subtitle index at time t: faces change with every subtitle (CLAUDE.md, kit comum 1) */
const subAt = (t: number) => { let i = 0; while (i < SUBT.length && SUBT[i] <= t + 0.05) i++; return i; };
/** expression for this subtitle: cycles through the list from the subtitle at `a` (never the same for 3 subtitles) */
const ex = (t: number, a: number, ...l: Expr[]): Expr => l[Math.max(0, subAt(t) - subAt(a)) % l.length];
/** weather in every scene (comum/clima.ts): a box of particles 1.5..5 m in front of the camera */
const CLIMA: Record<Crowd, [Tipo, number]> = {
  door: ["poeira", 25], bar: ["poeira", 30], will: ["poeira", 35], lineup: ["chuva", 45], virus: ["chuva", 40], lab: ["neve", 40], hosp: ["poeira", 30],
  hotel: ["luzinhas", 40], yoko: ["neve", 30], alyssa: ["chuva", 40], grace: ["chuva", 30], y2003: ["chuva", 35], univ: ["poeira", 25], daylight: ["luzinhas", 18],
  thanatos: ["poeira", 45], cure: ["luzinhas", 30], bad: ["chuva", 50], board: ["petalas", 12], lift: ["petalas", 15], endq: ["petalas", 15],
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
  WET = ["lineup", "virus", "alyssa", "grace", "y2003"].includes(s.crowd);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const pop = (a: number) => clamp01((t - a) / 0.3);
  const vial = (x: number, y: number, z: number, w = 0.12) => {
    glow(out, "rgba(120,255,210,0.9)", x, y, z + 0.02, w * 4.5, 0.8 + 0.2 * Math.sin(t * 6));
    out.fx.push({ key: "vial", cw: 256, ch: 400, draw: vialDraw, x, y, z: z + 0.03, w, h: w * 1.56 });
  };
  const leech = (x: number, y: number, z: number, w: number, rot: number) => out.fx.push({ key: "leech", cw: 256, ch: 256, draw: leechDraw, x, y, z, w, h: w, rot });
  /** the eight at the counter (who is looking where, by the time) */
  const atBar = (scared: boolean, look: -1 | 0 | 1 = 0) => EIGHT.forEach((w, i) => {
    const [x, , z] = SEATS[i];
    put(out, cam, w, x, FLOOR, z, scared
      ? { expr: ex(t, BITE, ...(["assustado", "olhosGrandes", "sweat", "assustado"] as Expr[]).slice(i % 2)), facing: look || 1, encolher: 0.3, blink: 0,
        maos: i % 3 === 0 ? "boca" : i % 3 === 1 ? "peito" : undefined }
      : { expr: ex(t, T.no, ...(["smile", "laugh", "smile_closed", "feliz", "piscadinha", "smile"] as Expr[]).slice(i % 4)), facing: i % 2 ? -1 : 1,
        maos: i === 4 ? "segurar" : i === 0 ? "bolso" : undefined }, t);
  });
  /** the eight in a row on the street; `named` = index of the one the narration is naming */
  const inRow = (named: number, happy = false) => EIGHT.forEach((w, i) => {
    const [x, , z] = ROW(i);
    const me = i === named;
    const fo: FrontOpts = happy
      ? { expr: ex(t, T.re, ...(["smile", "determined", "feliz", "smile_closed"] as Expr[]).slice(i % 3)), facing: 0 }
      : { expr: me ? ex(t, T.policial, "determined", "olhaLado") : (["worried", "olhaLado", "stern", "worried"] as Expr[])[i % 4], facing: 0 };
    if (w === kevin) Object.assign(fo, { prop: "pistol", facing: 1 });
    if (w === alyssa) fo.maos = "peito";
    if (w === cindy) fo.maos = "peito";
    if (w === jim) Object.assign(fo, { expr: happy ? "smile" : "sweat", encolher: happy ? 0 : 0.3 });
    if (w === george) fo.maos = "bolso";
    if (w === mark) fo.maos = "nuca";
    if (me) Object.assign(fo, { sinal: "exclamacao", sinalT: pop(SUBT[subAt(t) - 1] ?? 0) });
    put(out, cam, w, x, FLOOR, z, fo, t);
  });
  switch (s.crowd) {
    case "door":
    case "bar":
    case "will": {
      // the zombie: outside behind the door's window, then it walks in toward the end of the counter
      const zx = t < OPEN ? BARX + 4.15 : t < T.homem ? BARX + 4.15 - 0.55 * u(OPEN, T.homem) : BARX + 3.6 - 1.2 * u(T.homem, BITE);
      const zz = t < OPEN ? -6.3 : t < T.homem ? -6.3 + 2.0 * u(OPEN, T.homem) : -4.3 + 0.4 * u(T.homem, BITE);
      const walking = t > OPEN && t < BITE;
      if (t < T.noite) put(out, cam, zomb, zx, FLOOR, zz, { expr: "zombie", facing: t > T.homem ? -1 : 0, encolher: 0.3, reach: t > T.homem ? -1 : undefined,
        ...(walking ? { mode: "anda", phase: ph(0.8) } : {}) }, t);
      else put(out, cam, zomb, BARX + 1.6, FLOOR, -3.95, { expr: "zombie", facing: 0, encolher: 0.3 }, t);
      // Will behind the counter (gone after the attack: off screen)
      if (t < BITE + 0.4) put(out, cam, will, BARX + 1.1, FLOOR, -3.95, { expr: t > T.homem ? ex(t, T.homem, "surprised", "assustado") : ex(t, 0, "smile", "smile_closed", "laugh"),
        facing: t > T.homem ? 1 : 0, maos: t > T.homem ? "peito" : "acenar", encolher: t > T.homem ? 0.3 : 0 }, t);
      atBar(t > BITE, 1);
      burst(out, "bite", t - BITE, BARX - 0.4, 1.2, -1.0, 2.6, "#ff5040", 0.45);
      break;
    }
    case "lineup": {
      const named = [T.policial, T.faztudo, T.seguranca, T.reporter, T.garconete, T.estudante, T.metro, T.cirurgiao].filter((x) => t >= x).length - 1;
      inRow(t < T.ninguem ? named : -1);
      break;
    }
    case "virus": {
      for (const i of [5, 6, 7]) { const [x, , z] = ROW(i), w = EIGHT[i];
        put(out, cam, w, x, FLOOR, z, w === jim ? { expr: ex(t, T.todos, "olhaBaixo", "sweat", "marejado"), maos: "segurar", encolher: 0.25, blink: 0 }
          : { expr: ex(t, T.todos, "worried", "olhaBaixo"), facing: i === 5 ? 1 : -1 }, t); }
      break;
    }
    case "lab": {
      const k = u(T.fogem, T.hospital);
      ([[kevin, -0.75, 0, 0], [yoko, 0.05, -0.7, 0.3], [jim, 0.8, -0.3, 0.6]] as [Who, number, number, number][]).forEach(([w, x, dz, o]) =>
        put(out, cam, w, LABX + x, FLOOR, -4.5 + dz + 3.6 * k, { expr: ex(t, T.fogem, "assustado", "determined", "sweat"), mode: "anda", phase: ph(2.2, o),
          ...(w === kevin ? { prop: "pistol", facing: 1 } : {}) }, t));
      break;
    }
    case "hosp": {
      put(out, cam, cindy, HOSX + 0.4, FLOOR, -0.9, { expr: ex(t, T.hospital, "assustado", "sweat", "olhosGrandes"), maos: "boca", encolher: 0.35, facing: -1 }, t);
      put(out, cam, george, HOSX + 1.3, FLOOR, -1.2, { expr: ex(t, T.hospital, "worried", "determined", "assustado"), facing: -1 }, t);
      ([[-2.2, 0.92, -3.4, 0.4, 0.2], [-1.6, 0.9, -2.6, 0.32, -0.6], [-3.4, 1.7, -2.4, 0.36, 1.2], [-3.45, 1.1, -3.6, 0.3, 0.4], [0.5, 2.2, -4.9, 0.34, -0.3], [2.6, 1.3, -4.9, 0.3, 0.8]] as number[][])
        .forEach(([x, y, z, w, r], i) => leech(HOSX + x + 0.04 * Math.sin(t * 3 + i), y, z, w, r + 0.15 * Math.sin(t * 2 + i)));
      break;
    }
    case "hotel": {
      const k = u(T.hotel, T.yoko);
      ([[mark, -0.75, 0, 0], [alyssa, 0.05, -0.9, 0.35], [david, 0.8, -0.4, 0.7]] as [Who, number, number, number][]).forEach(([w, x, dz, o]) =>
        put(out, cam, w, HX + x, FLOOR, -5.5 + dz + 3.8 * k, { expr: ex(t, T.hotel, "assustado", "sweat", "determined"), mode: "anda", phase: ph(2.2, o), vento: 0.4 }, t));
      break;
    }
    case "yoko": {
      put(out, cam, yoko, LABX, FLOOR, -1.5, { expr: ex(t, T.yoko, "pensativo", "olhaBaixo", "marejado", "olhaLado", "marejado"), maos: t < T.umbrella ? "nuca" : "rosto",
        sinal: t > T.umbrella ? "pergunta" : undefined, sinalT: pop(T.umbrella), blink: t > T.nada ? 0 : undefined }, t);
      put(out, cam, kevin, LABX - 1.4, FLOOR, -2.6, { expr: "worried", facing: 1 }, t);
      break;
    }
    case "alyssa":
    case "grace": {
      const g = s.crowd === "grace";
      put(out, cam, alyssa, RUX - 1.0, FLOOR, 1.0, { expr: g ? ex(t, T.ela, "determined", "smile_closed", "olhosGrandes", "estrelas", "smile") : ex(t, T.alyssa, "stern", "determined", "olhaLado", "pensativo"),
        maos: g ? (t > T.mae ? "peito" : undefined) : t > T.apagada ? "rosto" : "bolso", sinal: g && t > T.mae ? "brilho" : undefined, sinalT: pop(T.mae + 0.1) }, t);
      put(out, cam, kevin, RUX + 0.4, FLOOR, -0.6, { expr: g ? "smile" : "worried", facing: -1, prop: "pistol" }, t);
      put(out, cam, cindy, RUX + 1.3, FLOOR, -1.2, { expr: g ? "feliz" : "sweat", facing: -1 }, t);
      break;
    }
    case "y2003": inRow(-1, true); break;
    case "univ": {
      const k = u(T.dias, T.amigo), walk = t < T.amigo;
      put(out, cam, george, UNX, FLOOR, 2.6 - 3.1 * k, { expr: ex(t, T.dias, "determined", "worried", "determined", "worried", "olhaBaixo"), ...(walk ? { mode: "anda", phase: ph(1.2) } : {}) }, t);
      put(out, cam, cindy, UNX - 0.55, FLOOR, 3.5 - 3.1 * k, { expr: ex(t, T.dias, "worried", "sweat"), ...(walk ? { mode: "anda", phase: ph(1.2, 0.4) } : {}) }, t);
      put(out, cam, kevin, UNX + 0.55, FLOOR, 3.5 - 3.1 * k, { expr: ex(t, T.dias, "stern", "determined"), ...(walk ? { mode: "anda", phase: ph(1.2, 0.7) } : {}) }, t);
      break;
    }
    case "daylight": {
      vial(UNX + 1.5, 0.86, -1.6);
      put(out, cam, mueller, UNX - 0.4, FLOOR, -5.4, { expr: ex(t, T.ex, "grin", "stern", "laugh", "grin"), facing: 1, maos: "bolso" }, t);
      put(out, cam, george, UNX + 0.3, FLOOR, -0.3, { expr: ex(t, T.morto, "marejado", "olhaBaixo", "marejado"), maos: "peito", blink: 0 }, t);
      break;
    }
    case "thanatos": {
      if (t < GONE) put(out, cam, mueller, UNX - 0.7, FLOOR, -5.3, { expr: t > RELEASE ? "laugh" : "grin", facing: 1 }, t);
      if (t > RELEASE - 0.1) put(out, cam, thanatos, UNX + 0.5, FLOOR, -6.0, { expr: "zombie", facing: -1, reach: t > T.thanatos ? -1 : undefined, encolher: 0.1 }, t);
      burst(out, "gone", t - GONE, UNX - 0.7, 1.0, -5.2, 2.4, "#ffffff", 0.5);
      put(out, cam, george, UNX - 0.65, FLOOR, -2.3, { expr: ex(t, T.esse, "stern", "assustado", "olhosGrandes"), facing: 1 }, t);
      put(out, cam, kevin, UNX + 0.7, FLOOR, -2.5, { expr: ex(t, T.esse, "determined", "assustado"), facing: -1, prop: "pistol" }, t);
      break;
    }
    case "cure": {
      const after = t > CURE + 0.3;
      put(out, cam, george, UNX + 0.35, FLOOR, -1.2, { expr: after ? ex(t, CURE, "relief", "smile") : ex(t, T.melhor, "determined", "stern", "determined"), maos: "segurar" }, t);
      if (!after || t < T.derrubar) vial(UNX + 0.35, 0.8, -1.12, 0.1);
      put(out, cam, cindy, UNX - 0.45, FLOOR, -0.6, { expr: after ? "feliz" : "worried", facing: 1 }, t);
      put(out, cam, kevin, UNX + 0.95, FLOOR, -0.4, { expr: after ? "smile" : "stern", facing: -1 }, t);
      if (!after) put(out, cam, thanatos, UNX + 0.5, FLOOR, -6.0, { expr: "zombie", facing: -1, reach: -1 }, t);
      burst(out, "cure", t - CURE, UNX + 0.5, 1.6, -5.9, 4.2, "#c8fff0", 0.6);
      burst(out, "cure2", t - CURE - 0.35, UNX + 0.5, 1.4, -5.9, 5, "#ffffff", 0.6);
      break;
    }
    case "bad": break;
    case "board": {
      if (t < SHUT) {
        const k = u(T.tudo, SHUT);
        ([[george, 0, 0], [cindy, 1, 0.3], [kevin, 2, 0.6], [alyssa, 3, 0.15]] as [Who, number, number][]).forEach(([w, i, o]) => {
          // spread across the view (lateral) so nobody hides behind another; end >= 0.4 m clear of the helicopter
          const lat = (i - 1.5) * 0.65, alo = (i % 2) * 0.5, a = clamp01(k * 0.95);
          const bx = HPX + 3.4 + (2.6 - 3.4) * a, bz = 1.4 + (-1.6 - 1.4) * a;
          put(out, cam, w, bx + lat * 0.92 - alo * 0.4, PAD[1], bz - lat * 0.4 - alo * 0.92, { expr: "relief", mode: "anda", phase: ph(1.2, o), back: true }, t);
        });
      } else if (t > SHUT + 0.3) vial(HPX + 1.0, PAD[1] + 1.42, PAD[2] + 0.05, 0.09);
      break;
    }
    case "lift":
    case "endq": break;
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, GAROTO, GAROTA, KID } from "./toon";
import { FPS, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, HX, LX, OX, KX, BX, AT, PHONE, SUBS, busRun } from "./story";
import { celular, chat } from "../comum/telas";
import { particulas, Tipo, Area, climaNoTempo } from "../comum/clima";
import { LIGHTS } from "./lights";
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



// ---------------- Everything On Fire cast (comum/toon: the fixed couple GAROTA = Lia, GAROTO = Theo) ----------------
// Extras are dressed nothing like the couple (no black hoodie, no blue headphones, no black medium-long hair).
const AMIGA1: Outfit = { jacket: "#e8b83a", pants: "#3a4a6a", boots: "#f2ece4", hat: "bob", hair: "#d8a860", skin: "#f4d2b4" };
const AMIGA2: Outfit = { jacket: "#3aa68a", pants: "#2a2a34", boots: "#8a4a3a", hat: "beanie", cap: "#e0566a", skin: "#c99067" };
const AMIGO: Outfit = { jacket: "#c8643a", pants: "#4a4a3a", boots: "#2a2220", hat: "cap", cap: "#3a6ab8", skin: "#ecd0b6" };
const FILHO: Outfit = { ...KID, jacket: "#f08a2c", cap: "#e2453c" };
const FILHA: Outfit = { ...KID, jacket: "#7ac8e0", pants: "#e0708a", hat: "bob", hair: "#2a1e1a", cap: undefined };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const lia = W(1, GAROTA, "lia"), theo = W(2, GAROTO, "theo"), a1 = W(3, AMIGA1, "a1"), a2 = W(4, AMIGA2, "a2"), amigo = W(5, AMIGO, "amigo");
const filho = W(6, FILHO, "filho"), filha = W(7, FILHA, "filha");

const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, extra: Partial<Place> = {}) => {
  const pl = person(cam, who, x, y, z, { side: false, mirror: false }, { blink: lidAt(t, who.i), ...fo }, {}, sc);
  Object.assign(pl, extra);
  out.places.push(pl);
  if (fo.mode !== "sit" && fo.mode !== "fall" && !extra.roll) blob(out, x, y, z, sc, 0.8);
};
const glow = (out: Stage, col: string, x: number, y: number, z: number, s: number, op = 1) => out.fx.push({ key: `glow|${col}`, cw: 256, ch: 256, draw: (p) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}, x, y, z, w: s, h: s, soft: true, op } as FxPlace);
const INK = "#241726";
const fxp = (out: Stage, tipo: Tipo, t: number, a: Area, n = 40, seed = 1) => { for (const f of particulas(tipo, t, a, n, seed)) out.fx.push(f as unknown as FxPlace); };

/** expression per subtitle: the face changes with every new subtitle inside the shot (CLAUDE.md, kit rule 1) */
const ex = (t: number, a: number, list: Expr[]): Expr => {
  const i = SUBS.filter((x) => x <= t + 1 / FPS).length - SUBS.filter((x) => x <= a + 1 / FPS).length;
  return list[Math.max(0, i) % list.length];
};

// ---------------- props ----------------
/** a flame tongue, phase 0..9 (redrawn every frame: the fire never holds still) */
const flameDraw = (ph: number, v: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  const lay = (col: string, k: number, wob: number) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(128 - 100 * k, 500);
    const n = 3 + (v % 2);
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = 128 - 100 * k + 200 * k * u, tipY = 500 - 420 * k * (0.55 + 0.45 * Math.abs(Math.sin(ph * 0.63 + i * 2.1 + v)));
      g.quadraticCurveTo(x - 20 * k + wob * Math.sin(ph + i), tipY + 120 * k, x, tipY);
    }
    g.lineTo(128 + 100 * k, 500); g.closePath(); g.fill();
  };
  g.strokeStyle = INK; g.lineWidth = 8;
  lay("#e0263a", 1, 14); g.stroke(); lay("#ff8a2a", 0.72, 10); lay("#ffd860", 0.42, 6);
};
/** an ember: small orange dot with a halo */
const emberDraw = (p: Pen) => { const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,240,180,1)"); gr.addColorStop(0.3, "rgba(255,150,60,0.9)"); gr.addColorStop(1, "rgba(255,90,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); };
/** the borrowed guitar, lying on the bed */
const guitarDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 8;
  g.fillStyle = "#5a3420"; g.beginPath(); g.roundRect(230, 20, 52, 300, 10); g.fill(); g.stroke();
  g.fillStyle = "#3a2214"; g.beginPath(); g.roundRect(220, 0, 72, 60, 14); g.fill(); g.stroke();
  g.fillStyle = "#d89a4a"; g.beginPath(); g.ellipse(256, 380, 120, 92, 0, 0, 7); g.ellipse(256, 520, 150, 120, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(256, 380, 120, 92, 0, Math.PI * 1.08, Math.PI * 1.92, false); g.stroke(); g.beginPath(); g.ellipse(256, 520, 150, 120, 0, -0.2, Math.PI + 0.2, false); g.stroke();
  g.fillStyle = "#241410"; g.beginPath(); g.arc(256, 430, 38, 0, 7); g.fill();
  g.fillStyle = "#3a2214"; g.fillRect(206, 560, 100, 18);
  g.strokeStyle = "#f4ead8"; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(256 + i * 7, 40); g.lineTo(256 + i * 7, 570); g.stroke(); }
  // a paper tag on the neck: borrowed
  g.fillStyle = "#fbf6ea"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(292, 110, 90, 50, 8); g.fill(); g.stroke();
};
/** the profile screen (no real app): avatar, name, a grid of posts; off = scroll (px) */
const FONT = "'Segoe UI', Inter, Arial, sans-serif";
const perfil = (off: number, bloqueado = false) => (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.fillStyle = "#101018"; g.fillRect(x, y, w, h);
  g.save(); g.translate(0, -off);
  g.fillStyle = "#2f7de1"; g.beginPath(); g.arc(x + w / 2, y + 140, 62, 0, 7); g.fill();
  g.fillStyle = "#fff6ea"; g.beginPath(); g.arc(x + w / 2, y + 152, 34, 0, 7); g.fill();
  g.fillStyle = "#24242c"; g.beginPath(); g.arc(x + w / 2, y + 140, 62, Math.PI * 1.1, Math.PI * 1.9); g.fill();
  g.font = `800 30px ${FONT}`; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText("Theo", x + w / 2, y + 250);
  g.font = `500 16px ${FONT}`; g.fillStyle = "#9a9aa8"; g.fillText("128 publicações", x + w / 2, y + 278);
  const cell = (w - 6) / 3, cols = ["#3a4a7a", "#7a3a5a", "#2a6a6a", "#8a6a3a", "#4a3a7a", "#6a7a8a", "#3a5a3a", "#8a4a3a", "#2a3a5a"];
  for (let i = 0; i < 30; i++) {
    const cx = x + (i % 3) * (cell + 3), cy = y + 310 + Math.floor(i / 3) * (cell + 3);
    g.fillStyle = cols[(i * 4) % 9]; g.fillRect(cx, cy, cell, cell);
    g.fillStyle = "rgba(255,240,210,0.35)"; g.beginPath(); g.arc(cx + cell * (0.3 + 0.4 * ((i * 37) % 10) / 10), cy + cell * 0.4, cell * 0.16, 0, 7); g.fill();
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(cx, cy + cell * 0.7, cell, cell * 0.3);
  }
  g.restore();
  if (bloqueado) {
    g.fillStyle = "#d6283a"; g.fillRect(x, y + h - 110, w, 110);
    g.font = `800 22px ${FONT}`; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText("Contato bloqueado", x + w / 2, y + h - 62);
    g.font = `500 15px ${FONT}`; g.fillText("Você bloqueou este número", x + w / 2, y + h - 36);
  }
};
/** the feed: short videos of the song spreading, counters climbing (k 0..1) */
const feed = (k: number) => (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.fillStyle = "#0c0a18"; g.fillRect(x, y, w, h);
  const off = k * 1500;
  for (let i = 0; i < 9; i++) {
    const cy = y + 20 + i * 290 - off; if (cy < y - 290 || cy > y + h) continue;
    const gr = g.createLinearGradient(0, cy, 0, cy + 270); gr.addColorStop(0, ["#6a1a2a", "#3a1a4a", "#7a3a1a"][i % 3]); gr.addColorStop(1, "#140a14");
    g.fillStyle = gr; g.fillRect(x + 12, cy, w - 24, 270);
    for (let j = 0; j < 5; j++) { const fx = x + 30 + j * 56, fh = 40 + 30 * Math.abs(Math.sin(i * 2 + j)); g.fillStyle = "#ff7a2a"; g.beginPath(); g.moveTo(fx, cy + 270); g.quadraticCurveTo(fx + 20, cy + 270 - fh * 1.6, fx + 26, cy + 270 - fh * 2); g.quadraticCurveTo(fx + 34, cy + 270 - fh, fx + 52, cy + 270); g.fill(); }
    g.fillStyle = "#ffffff"; g.font = `800 26px ${FONT}`; g.textAlign = "left"; g.fillText("♪ Everything On Fire", x + 26, cy + 44);
    const n = Math.round((40 + i * 37) * (1 + 6 * k));
    g.fillStyle = "#ff4a6a"; g.font = `800 24px ${FONT}`; g.fillText(`♥ ${n}K`, x + 26, cy + 82);
  }
};
const phoneCard = (out: Stage, key: string, tela: (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void, p: V3) =>
  out.fx.push({ key, cw: 360, ch: 720, draw: (pp) => celular(pp.g, tela), x: p[0], y: p[1], z: p[2], w: 0.36, h: 0.72 });

/** someone seated: card y so the hips rest on a seat of top `seat` */

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], a = s.a / FPS, f = Math.round(t * FPS);
  LNAME = s.light;
  findSun(cam, SUN);
  const u = (p: number, q2: number) => clamp01((t - p) / (q2 - p));
  const busOutside = () => {
    // lights of the city sliding past the windows, plus warm bokeh dots
    const run = busRun(t);
    for (let i = 0; i < 14; i++) {
      const x = BX + 30 - (((run + i * 4.3) % 60) + 60) % 60, y = 0.9 + 1.3 * ((i * 0.37) % 1);
      glow(out, i % 3 ? "rgba(255,200,120,0.9)" : "rgba(120,200,255,0.8)", x, y, -3.4, 0.9 + 0.6 * ((i * 0.53) % 1));
    }
    fxp(out, "luzinhas", t, { x: [BX - 3, BX + 2], y: [0.9, 2.0], z: [-2.2, -1.6] }, 10, 7);
  };
  const busLia = (fo: FrontOpts) => put(out, cam, lia, AT.bus[0], AT.bus[1], AT.bus[2], { mode: "sit", ...fo }, t);
  switch (s.crowd) {
    case "phone1": {
      const blocked = t < T.profile;
      phoneCard(out, blocked ? "tela|bloq" : `tela|perfil|${Math.round(u(T.profile, T.ask) * 120)}`, blocked ? chat({ nome: "Theo", status: "bloqueado", hora: "01:12",
        msgs: [{ de: "outro", txt: "tá acordada?", hora: "00:41" }, { de: "eu", txt: "tô", hora: "00:44" }, { de: "outro", txt: "a gente precisa conversar", hora: "00:52" }] }) : perfil(u(T.profile, T.ask) * 120), PHONE);
      if (blocked) out.fx.push({ key: "tela|banner", cw: 360, ch: 120, draw: (p) => { const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#d6283a"; g.beginPath(); g.roundRect(20, 10, 320, 100, 22); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.font = `800 26px ${FONT}`; g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText("⊘  Contato bloqueado", 180, 72); }, x: PHONE[0], y: PHONE[1] - 0.12, z: PHONE[2] + 0.02, w: 0.32, h: 0.107 });
      fxp(out, "poeira", t, { x: [OX - 0.5, OX + 0.5], y: [0.8, 1.6], z: [0.1, 0.45] }, 14, 2);
      break;
    }
    case "bar": case "barface": {
      const [x, y, z] = AT.bar;
      put(out, cam, a1, x - 0.7, y, z - 0.1, { mode: "stand", expr: ex(t, a, ["laugh", "smile"]), look: 1 }, t);
      put(out, cam, lia, x, y, z, { mode: "stand", expr: ex(t, a, s.crowd === "bar" ? ["smile_closed", "nervous"] : ["shy", "sad"]), look: s.crowd === "bar" ? 1 : 0 }, t);
      put(out, cam, a2, x + 0.7, y, z - 0.15, { mode: "stand", expr: ex(t, a, ["grin", "surprised"]), look: -1 }, t);
      fxp(out, "luzinhas", t, { x: [x - 3, x + 3], y: [2.4, 3.4], z: [z - 6, z - 1] }, 26, 3);
      break;
    }
    case "cafe": case "cafeface": {
      const [x, y, z] = AT.cafe;
      put(out, cam, lia, x, y, z, { mode: "stand", expr: ex(t, a, s.crowd === "cafe" ? ["worried", "neutral"] : ["determined", "stern"]), look: 1, wave: s.crowd === "cafeface" ? -1 : undefined }, t);
      put(out, cam, amigo, x - 0.1, y, z + 0.75, { mode: "stand", expr: ex(t, a, ["smile", "surprised"]), look: -1 }, t);
      fxp(out, "petalas", t, { x: [x - 2, x + 1], y: [0.2, 3.2], z: [z - 3, z + 3] }, 30, 4);
      break;
    }
    case "busphone": {
      phoneCard(out, `tela|busperfil|${f}`, perfil(60 + u(s.a / FPS, s.b / FPS) * 900), [BX - 0.65, 1.0, 0.25]);
      busOutside();
      break;
    }
    case "bus": busLia({ expr: ex(t, a, ["sad", "neutral", "sleepy", "worried", "sad", "smile_closed"]), look: q(Math.sin(t * 0.5), 2) * 0.4, prop: "phone" }); busOutside(); break;
    case "busface": busLia({ expr: ex(t, a, ["cry", "sad"]), look: 0.4 }); busOutside(); break;
    case "wake": busLia({ expr: ex(t, a, ["surprised", "sad", "worried"]), look: -0.5 }); busOutside(); break;
    case "count": busLia({ expr: ex(t, a, ["determined", "worried", "determined"]), look: 0, wave: 1 }); busOutside(); break;
    case "london": {
      out.fx.push({ key: "guitar", cw: 512, ch: 640, draw: guitarDraw, x: LX + 0.85, y: 0.95, z: -2.2, w: 0.62, h: 0.78, rot: -1.2 });
      fxp(out, "poeira", t, { x: [LX - 1.5, LX + 2], y: [0.5, 2.4], z: [-3, -0.5] }, 40, 5);
      fxp(out, "notas", t, { x: [LX - 1.6, LX - 0.3], y: [1.0, 2.4], z: [-3.2, -2.8] }, 6, 6);
      break;
    }
    case "kitchen": case "kitchenface": {
      const [x, , z] = AT.kitchen, k = s.crowd === "kitchenface";
      put(out, cam, lia, x - 0.35, 0, z, { mode: "stand", expr: ex(t, a, k ? ["annoyed", "laugh"] : ["love", "smile", "laugh", "blush"]), look: 1 }, t);
      put(out, cam, theo, x + 0.45, 0, z - 0.05, { mode: "stand", expr: ex(t, a, k ? ["sweat", "annoyed"] : ["smile_closed", "grin", "laugh", "blush"]), look: -1 }, t);
      const hop = Math.abs(Math.sin(t * 7)) * 0.12;
      put(out, cam, filho, x - 1.25, hop, z + 0.3, { mode: "stand", expr: ex(t, a, ["laugh", "grin", "shock"]), wave: 1 }, t);
      put(out, cam, filha, x + 1.35, 0, z + 0.25, { mode: "stand", expr: ex(t, a, ["grin", "laugh", "cry"]), look: -1 }, t);
      fxp(out, "bolhas", t, { x: [x - 2.4, x + 2.4], y: [0.6, 2.6], z: [z - 1.2, z + 1.2] }, 26, 8);
      break;
    }
    case "dreamhug": {
      const [x, , z] = AT.kitchen;
      put(out, cam, theo, x - 0.05, 0, z - 0.12, { mode: "stand", expr: "smile_closed", hug: 1 }, t);
      put(out, cam, lia, x + 0.5, 0, z, { mode: "stand", expr: ex(t, a, ["relief", "love"]) }, t);
      fxp(out, "petalas", t, { x: [x - 1.6, x + 1.8], y: [0.4, 2.6], z: [z - 1, z + 1.4] }, 26, 9);
      break;
    }
    case "sofa": {
      const [x, y, z] = AT.room;
      put(out, cam, theo, x - 0.58, y, z - 0.12, { mode: "sit", expr: ex(t, a, ["sad", "worried"]), hug: 1 }, t);
      put(out, cam, lia, x, y, z, { mode: "sit", expr: ex(t, a, ["cry", "cry"]), headTilt: -8 }, t);
      fxp(out, "chuva", t, { x: [OX - 0.9, OX + 0.9], y: [0.9, 2.3], z: [-2.15, -2.1] }, 50, 10);
      break;
    }
    case "fire": case "firewide": {
      const [x, y, z] = AT.fire, wide = s.crowd === "firewide";
      put(out, cam, theo, x - 0.28, y, z, { mode: "stand", expr: ex(t, a, wide ? ["smile_closed"] : ["determined", "smile_closed"]), reach: 1, back: wide }, t);
      put(out, cam, lia, x + 0.28, y, z, { mode: "stand", expr: ex(t, a, wide ? ["relief"] : ["worried", "relief"]), reach: -1, back: wide }, t);
      // the burning street: flames on both rows of shopfronts and over the road far away
      for (let i = 0; i < 26; i++) {
        const sd = i % 2 ? 1 : -1, zz = z - 4 - (i >> 1) * 3.2 - 1.2 * ((i * 0.37) % 1), xx = HX + sd * (8.6 + 0.8 * ((i * 0.61) % 1)), hgt = 3 + 3 * ((i * 0.43) % 1);
        out.fx.push({ key: `flame|${i % 3}|${(f + i * 3) % 10}`, cw: 256, ch: 512, draw: flameDraw((f + i * 3) % 10, i % 3), x: xx, y: hgt * 0.5 + 0.3, z: zz, w: hgt * 0.55, h: hgt });
        if (i % 2 === 0) glow(out, "rgba(255,120,40,0.75)", xx, hgt * 0.6, zz + 0.5, hgt * 1.6);
      }
      for (let i = 0; i < 6; i++) out.fx.push({ key: `flame|${i % 3}|${(f + i * 5) % 10}`, cw: 256, ch: 512, draw: flameDraw((f + i * 5) % 10, i % 3), x: HX - 4 + i * 1.7, y: 2.2, z: z - 40, w: 2.6, h: 4.8 });
      // embers in slow motion while the narration is silent and the song rises (climaNoTempo)
      const cl = climaNoTempo(t, [{ t: 0, n: 40 }, { t: T.fire + 1.9, n: 70, lento: 0.3 }]);
      for (let i = 0; i < cl.n; i++) {
        const r1 = (i * 0.618) % 1, r2 = (i * 0.377) % 1, k = ((cl.tempo * (0.25 + 0.2 * r2) + r1) % 1);
        out.fx.push({ key: "ember", cw: 64, ch: 64, draw: emberDraw, x: HX - 6 + 12 * r2 + 0.4 * Math.sin(cl.tempo * 2 + i), y: 0.2 + 7 * k, z: z - 2 - 16 * r1, w: 0.12, h: 0.12, soft: true, op: Math.min(1, 4 * (1 - k)) } as FxPlace);
      }
      fxp(out, "poeira", t, { x: [x - 2, x + 2], y: [0.2, 2.5], z: [z - 1, z + 2] }, 20, 11);
      break;
    }
    case "feed": {
      phoneCard(out, `tela|feed|${f}`, feed(u(s.a / FPS, s.b / FPS)), [OX, 1.29, 0.6]);
      fxp(out, "notas", t, { x: [OX - 0.6, OX + 0.6], y: [0.9, 1.7], z: [0.1, 0.4] }, 6, 12);
      break;
    }
    case "roomface": case "last": {
      const [x, y, z] = AT.room, last = s.crowd === "last";
      put(out, cam, lia, x, y, z, { mode: "sit", expr: ex(t, a, last ? ["sad", "worried", "sad"] : ["sad", "neutral", "smile_closed", "worried"]), prop: "phone", look: 0 }, t);
      glow(out, "rgba(150,200,255,0.5)", x, 0.62, z + 0.3, 0.55, last ? 0.8 : 0.5); // the screen glows in her lap
      fxp(out, last ? "poeira" : "notas", t, { x: [x - 1, x + 1], y: [0.6, 1.8], z: [z + 0.3, z + 0.9] }, last ? 24 : 8, 13);
      break;
    }
    case "phone2": {
      phoneCard(out, `tela|perfil2|${Math.round(u(T.open, T.why) * 80)}`, perfil(u(T.open, T.why) * 80, true), PHONE);
      fxp(out, "poeira", t, { x: [OX - 0.5, OX + 0.5], y: [0.8, 1.6], z: [0.1, 0.45] }, 14, 14);
      break;
    }
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

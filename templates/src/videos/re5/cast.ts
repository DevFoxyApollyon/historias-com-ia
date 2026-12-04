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
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, BOOM, BLAST, SHOT, CRASH, ROCKET, PUNCH, glide, deviceOn, weskerY, SUBT, Crowd, HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX, VOX } from "./story";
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


// ---------------- Resident Evil 5 cast: the game's outfits, colours and hair, drawn in the channel's flat style ----------------
const BOOT = "#2a2220";
// Chris 2009: tight olive shirt, tactical vest straps, khaki trousers, short brown hair, big arms
const CHRIS: Outfit = { jacket: "#56603e", pants: "#6a6450", boots: BOOT, hat: "hair", hair: "#4a3424", skin: "#e0b48c", belt: "#2a2a22", build: "stout" };
// Chris 2006: BSAA blue-green field uniform
const CHRIS06: Outfit = { jacket: "#3e5a5e", pants: "#2e3a40", boots: BOOT, hat: "hair", hair: "#4a3424", skin: "#e0b48c", belt: "#22282a", build: "stout" };
// Sheva: khaki tactical vest over a blue top, dark trousers, hair tied back
const SHEVA: Outfit = { jacket: "#8a6a44", pants: "#3a3a40", boots: "#24201c", hat: "hair", hair: "#1e140e", skin: "#8a5a3a", belt: "#2e2a22" };
// Jill 2006: BSAA blue uniform and beret
const JILL06: Outfit = { jacket: "#36588a", pants: "#2a3446", boots: BOOT, hat: "beanie", cap: "#2a3a5a", skin: "#f2d2b4", belt: "#1e2430" };
// Jill 2009: dark navy battle suit, pale blonde hair (the device glows on her chest)
const JILL09: Outfit = { jacket: "#1c2846", pants: "#1c2846", boots: "#10141e", hat: "bob", hair: "#e6d8b2", skin: "#f4dcc8" };
// Wesker: long black coat, black sunglasses, slicked blond hair
const WESKER: Outfit = { jacket: "#141418", pants: "#141418", boots: "#08080a", hat: "hair", hair: "#d8c070", skin: "#ecd0b4", glasses: "#050505" };
// Spencer: old man in a dark red dressing gown, white hair and moustache
const SPENCER: Outfit = { jacket: "#5a2228", pants: "#3a1a1e", boots: "#1a1012", hat: "hair", hair: "#e8e8e6", moustache: "#e0e0de", skin: "#e8d0c0", dress: "#5a2228" };
// Excella: white dress, dark hair
const EXCELLA: Outfit = { jacket: "#f0ece6", pants: "#f0ece6", boots: "#2a2420", hat: "bob", hair: "#2a1a14", skin: "#e8c4a0", dress: "#f0ece6" };
// Josh: green vest, dark beret
const JOSH: Outfit = { jacket: "#4e5a3a", pants: "#3a3a30", boots: BOOT, hat: "beanie", cap: "#2a3424", skin: "#6a4028", belt: "#2a2a22" };
// Majini: everyday clothes, red eyes
const MJ: Outfit[] = [
  { jacket: "#d8d2c4", pants: "#4a4a52", boots: BOOT, hat: "hair", hair: "#1a1410", skin: "#6a4030" },
  { jacket: "#a83a2e", pants: "#3a3a30", boots: BOOT, hat: null, skin: "#5a3424" },
  { jacket: "#d0a83a", pants: "#4a4034", boots: BOOT, hat: "hair", hair: "#1a1410", skin: "#7a4a32" },
  { jacket: "#3e6a8a", pants: "#2e2e30", boots: BOOT, hat: "cap", cap: "#5a5040", skin: "#64402c" },
  { jacket: "#7a5a8a", pants: "#3a3430", boots: BOOT, hat: "beanie", cap: "#c8823a", skin: "#5e3a28", dress: "#7a5a8a" },
];
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const chris = W(1, CHRIS, "chris"), chris06 = W(1, CHRIS06, "chris06"), sheva = W(2, SHEVA, "sheva"), jill06 = W(3, JILL06, "jill06"), jill = W(3, JILL09, "jill09");
const wesker = W(4, WESKER, "wesker"), spencer = W(5, SPENCER, "spencer"), excella = W(6, EXCELLA, "excella"), josh = W(7, JOSH, "josh");
const mj = Array.from({ length: 12 }, (_, i) => W(10 + i, MJ[i % 5], "mj" + i));

const put = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, extra: Partial<Place> = {}) => {
  const blinkable = fo.expr !== "zombie";
  const pl = person(cam, who, x, y, z, { side: false, mirror: false }, { blink: blinkable ? lidAt(t, who.i) : 0, ...fo }, {}, sc);
  Object.assign(pl, extra);
  out.places.push(pl);
  if (fo.mode !== "sit" && fo.mode !== "fall" && !extra.roll) blob(out, x, y, z, sc, 0.8);
};
const burst = (out: Stage, key: string, t: number, x: number, y: number, z: number, size: number, col: string, dur = 0.5) => {
  if (t < 0 || t > dur) return;
  const k = Math.round((t / dur) * 10) / 10;
  out.fx.push({ key: `burst|${col}|${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, col, 12, 50, 240), x, y, z, w: size, h: size });
};
/** grey smoke puffs rising from a point */
const smoke = (out: Stage, t: number, x: number, y: number, z: number, n = 5, size = 2.2) => {
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.35 + i / n) % 1 + 1) % 1, k = Math.round(u * 8) / 8;
    out.fx.push({ key: `puff|${k}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, 0.3 + 0.6 * k), x: x + Math.sin(i * 2.1) * 0.2 * size * u, y: y + u * 2 * size, z: z + 0.3 * u,
      w: size * (0.6 + u), h: size * (0.6 + u), soft: true, op: 0.6 * (1 - u) } as FxPlace);
  }
};
const glow = (out: Stage, col: string, x: number, y: number, z: number, s: number, op = 1) => out.fx.push({ key: `glow|${col}`, cw: 256, ch: 256, draw: (p) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
}, x, y, z, w: s, h: s, soft: true, op } as FxPlace);
const INK = "#241726";
const paperDraw = (sd: number, torn: boolean) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  let s = sd * 9301 + 7; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  g.beginPath(); g.moveTo(10, 10); g.lineTo(290, 10);
  if (torn) { g.lineTo(290, 220); for (let x = 290; x > 10; x -= 24) g.lineTo(x - 12, 200 + r() * 60); g.lineTo(10, 240); }
  else { g.lineTo(290, 390); g.lineTo(10, 390); }
  g.closePath(); g.fillStyle = "#f2eee2"; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  g.save(); g.clip(); g.fillStyle = "#9a9a9e";
  for (let y = 44; y < 380; y += 26) g.fillRect(34, y, 150 + r() * 100, 7);
  g.fillStyle = "#4a4e58"; g.fillRect(34, 26, 120, 12); g.restore();
};
const FLOOR = 0;
/** a folder with a photo of Jill clipped to it */
const folderDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = "#d8b878"; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); g.moveTo(10, 40); g.lineTo(150, 40); g.lineTo(175, 14); g.lineTo(300, 14); g.lineTo(300, 40); g.lineTo(490, 40); g.lineTo(490, 390); g.lineTo(10, 390); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f2eee2"; g.fillRect(290, 70, 180, 300); g.strokeRect(290, 70, 180, 300);
  g.fillStyle = "#9a9a9e"; for (let y = 100; y < 360; y += 24) g.fillRect(306, y, 110 + (y % 48), 7);
  g.fillStyle = "#fbf7ea"; g.fillRect(40, 70, 220, 290); g.strokeRect(40, 70, 220, 290);
  g.save(); g.beginPath(); g.rect(52, 82, 196, 230); g.clip();
  const gr = g.createLinearGradient(0, 82, 0, 312); gr.addColorStop(0, "#5a6a8a"); gr.addColorStop(1, "#9aa6b8"); g.fillStyle = gr; g.fillRect(52, 82, 196, 230);
  g.setTransform(0.5, 0, 0, 0.5, 0, 22);
  bodyFront(new Pen(g), JILL09, { mode: "stand", expr: "neutral", light: -2.4, seed: 3 });
  g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(52, 82, 196, 230);
  g.fillStyle = "#c22a22"; g.font = "900 30px sans-serif"; g.textAlign = "center"; g.fillText("VIVA?", 150, 345);
  g.fillStyle = "#9aa0a8"; g.fillRect(140, 58, 22, 40); g.strokeRect(140, 58, 22, 40);
};
/** the parasite: a pale, many-legged thing (k grows it out of the host) */
const plagaDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round";
  const cx = 256, by = 500, top = by - 60 - 300 * k;
  const legs = (col: string, w: number) => { g.strokeStyle = col; g.lineWidth = w;
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.42, l = 150 * k;
      g.beginPath(); g.moveTo(cx, top + 70); g.quadraticCurveTo(cx + Math.cos(a) * l * 0.6, top + 30 + Math.sin(a) * l * 0.2, cx + Math.cos(a) * l, top + 70 + Math.sin(a) * l * 0.5); g.stroke(); } };
  legs(INK, 16); legs("#c8b6a0", 8);
  g.fillStyle = "#b89a88"; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.moveTo(cx - 30, by); g.quadraticCurveTo(cx - 50, top + 120, cx - 20, top + 40); g.quadraticCurveTo(cx, top, cx + 20, top + 40); g.quadraticCurveTo(cx + 50, top + 120, cx + 30, by); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#8a2a2a"; g.beginPath(); g.ellipse(cx, top + 46, 16, 22, 0, 0, 7); g.fill(); g.stroke();
};
/** the new virus: a vial of black liquid with tendrils climbing out (k) */
const vialDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = "rgba(220,235,240,0.5)"; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.roundRect(176, 230, 160, 250, 30); g.fill(); g.stroke();
  g.fillStyle = "#0c0a10"; g.beginPath(); g.roundRect(184, 300, 144, 172, 24); g.fill();
  g.fillStyle = "#3a3e48"; g.beginPath(); g.roundRect(166, 200, 180, 44, 10); g.fill(); g.stroke();
  for (let i = 0; i < 5; i++) { const x0 = 200 + i * 28, l = 220 * k * (0.6 + 0.4 * ((i * 37) % 10) / 10);
    g.strokeStyle = INK; g.lineWidth = 16; g.beginPath(); g.moveTo(x0, 300); g.bezierCurveTo(x0 - 40, 300 - l * 0.4, x0 + 50, 300 - l * 0.7, x0 + (i - 2) * 20, 300 - l); g.stroke();
    g.strokeStyle = "#16121c"; g.lineWidth = 9; g.stroke(); }
};
/** the control device: dark casing with a red light (on/off) */
const deviceDraw = (on: boolean) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = "#2a2c34"; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.roundRect(40, 70, 176, 116, 26); g.fill(); g.stroke();
  for (const x of [70, 186]) { g.fillStyle = "#4a4e58"; g.beginPath(); g.arc(x, 128, 12, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = on ? "#ff2a1e" : "#4a1a1a"; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill(); g.stroke();
  if (on) { g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.arc(118, 118, 9, 0, 7); g.fill(); }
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
/** a speed streak behind Wesker */
const streakDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "rgba(20,20,26,0)"); gr.addColorStop(1, "rgba(20,20,26,0.75)");
  g.fillStyle = gr; for (let i = 0; i < 6; i++) g.fillRect(0, 40 + i * 30, 512, 10);
};
/** glass shards flying out of the window */
const shardDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = INK; g.lineWidth = 4; g.fillStyle = "rgba(200,220,255,0.85)";
  for (let i = 0; i < 14; i++) { const x = 40 + (i * 97) % 430, y = 40 + (i * 53) % 430, r = 14 + (i % 4) * 8;
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.7, y + r * 0.6); g.lineTo(x - r * 0.6, y + r * 0.3); g.closePath(); g.fill(); g.stroke(); }
};
/** a body lying on the ground (a fallen card, rolled flat-ish) */
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1) =>
  put(out, cam, who, x, FLOOR + 0.22 * sc, z, { mode: "stand", expr: "dazed" }, t, sc, { roll: side * 1.48 });

/** subtitle index at time t: faces change with every subtitle (CLAUDE.md, kit comum 1) */
const subAt = (t: number) => { let i = 0; while (i < SUBT.length && SUBT[i] <= t + 0.05) i++; return i; };
/** expression for this subtitle: cycles through the list from the subtitle at `a` (never the same for 3 subtitles) */
const ex = (t: number, a: number, ...l: Expr[]): Expr => l[Math.max(0, subAt(t) - subAt(a)) % l.length];
/** weather in every scene (comum/clima.ts): a box of particles 1.5..5 m in front of the camera */
const CLIMA: Record<Crowd, [Tipo, number]> = {
  hook: ["poeira", 40], manor: ["chuva", 70], spencer: ["poeira", 40], fast: ["poeira", 40], window: ["chuva", 60], cliff: ["chuva", 70],
  dead: ["chuva", 60], africa: ["poeira", 60], sheva: ["poeira", 50], majini: ["poeira", 50], photo: ["poeira", 25], wesker: ["bolhas", 40],
  uroboros: ["bolhas", 40], jill: ["poeira", 40], free: ["poeira", 40], escape: ["poeira", 50], heli: ["chuva", 60], volcano: ["luzinhas", 30],
  rescue: ["luzinhas", 30], facts: ["poeira", 50], duo: ["poeira", 25], punch: ["luzinhas", 30], lesson: ["poeira", 50], end: ["poeira", 30],
};
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3();
const clima = (out: Stage, crowd: Crowd, t: number, cam: CamInfo) => {
  let [tipo, n] = CLIMA[crowd];
  // the weather follows the feeling (kit comum 12: climaNoTempo)
  let tt = t;
  if (crowd === "dead" && t > T.notbelieve) tt = T.notbelieve + (t - T.notbelieve) * 0.25;   // rain in slow motion: he doesn't believe it
  if (crowd === "window" && t > CRASH) n = 110;                                                  // the storm comes in through the broken glass
  if (crowd === "volcano" && t > ROCKET) n = Math.round(30 + 50 * clamp01((t - ROCKET) / 1.5));  // embers after the rockets
  if (crowd === "free" && t > T.off) n = 15;                                                     // calm once the light is off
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
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const V = VX;
  /** the device on Jill's chest (x, y, z of the chest centre) */
  const dev = (x: number, y: number, z: number, sc: number, on: boolean) => {
    out.fx.push({ key: `dev|${on}`, cw: 256, ch: 256, draw: deviceDraw(on), x, y, z, w: 0.26 * sc, h: 0.26 * sc });
    if (on) glow(out, "rgba(255,40,30,0.95)", x, y, z + 0.02, 0.7 * sc, 0.8);
  };
  switch (s.crowd) {
    case "hook": {
      put(out, cam, jill, LX, FLOOR, -0.5, { mode: "stand", expr: ex(t, 0, "sleepy", "dazed", "sad"), blink: 0.4 }, t);
      dev(LX, 1.2, -0.45, 1, deviceOn(t));
      break;
    }
    case "manor": case "cliff": case "africa": case "facts": case "rescue": case "heli": break;
    case "spencer": {
      const k = u(T.inside, T.inside + 1.6);
      put(out, cam, spencer, HX, 0.05, -2.6, { mode: "sit", expr: "dazed", headTilt: 14, blink: 1 }, t, 0.95);
      put(out, cam, wesker, HX + 1.0, FLOOR, -3.6, { mode: "stand", expr: ex(t, T.inside, "neutral", "stern", "grin") }, t);
      put(out, cam, chris06, HX - 1.4, FLOOR, 1.6 - 0.6 * k, { mode: k < 1 ? "march" : "stand", phase: ph(1.5), expr: "stern", prop: "pistol", back: true }, t);
      put(out, cam, jill06, HX - 0.4, FLOOR, 1.9 - 0.6 * k, { mode: k < 1 ? "march" : "stand", phase: ph(1.5, 0.3), expr: "stern", prop: "pistol", back: true }, t, 0.95);
      break;
    }
    case "fast": {
      // close on Chris; Wesker blinks from place to place behind him
      const hop = Math.floor((t - T.fast) * 2.2), xs = [0.9, -1.0, 1.5, -0.4, 1.1, -1.3, 0.5, 1.4];
      const x = xs[hop % xs.length], prev = xs[(hop + xs.length - 1) % xs.length];
      put(out, cam, wesker, HX + x, FLOOR, -2.4, { mode: "stand", expr: ex(t, T.fast, "grin", "laugh", "grin", "stern") }, t);
      if ((t - T.fast) * 2.2 - hop < 0.35) out.fx.push({ key: "streak", cw: 512, ch: 256, draw: streakDraw, x: HX + (x + prev) / 2, y: 1.2, z: -2.4, w: Math.abs(x - prev) + 0.4, h: 0.9 });
      put(out, cam, chris06, HX - 0.3, FLOOR, 1.2, { mode: "stand", expr: ex(t, T.fast, "shock", "sweat", "pained", "worried"), prop: "pistol" }, t);
      if (t > T.cant) put(out, cam, jill06, HX - 1.5, FLOOR, 0.2, { mode: "stand", expr: "determined", facing: 1 }, t, 0.95);
      break;
    }
    case "window": {
      const k = glide(u(T.tackle + 0.2, CRASH)), out2 = t > CRASH + 0.15;
      if (!out2) {
        put(out, cam, wesker, HX + 4.8 + 2.2 * k, FLOOR + 0.4 * k, 2.4, { mode: "stand", expr: k > 0.3 ? "shock" : "grin" }, t);
        put(out, cam, jill06, HX + 3.6 + 2.6 * k, FLOOR + 0.5 * k, 2.6, { mode: k > 0 ? "fall" : "march", phase: ph(2), expr: "determined" }, t, 0.95, { roll: -0.5 * k });
      }
      if (t > CRASH - 0.1 && t < CRASH + 1.2) { const kk = q(clamp01((t - CRASH + 0.1) / 1.3), 8);
        out.fx.push({ key: "shards", cw: 512, ch: 512, draw: shardDraw, x: HX + 7.5 + 2 * kk, y: 2.6 - 0.8 * kk, z: 2.4, w: 2.6 + 2 * kk, h: 2.6 + 2 * kk }); }
      put(out, cam, chris06, HX - 0.4, FLOOR, 3.4, { mode: "stand", expr: ex(t, T.tackle, "stern", "shock", "surprised"), facing: 1, prop: "pistol" }, t);
      break;
    }
    case "dead": {
      const turn = t > T.notbelieve;
      put(out, cam, chris06, HX + 6.2, FLOOR, 2.6, { mode: "stand", back: !turn, expr: ex(t, T.notbelieve, "sad", "determined") }, t);
      break;
    }
    case "sheva": {
      const k = u(T.beside, T.sheva);
      put(out, cam, chris, V - 0.45, FLOOR, 4.4, { mode: "stand", expr: ex(t, T.beside, "stern", "determined", "smile"), prop: "pistol" }, t);
      put(out, cam, sheva, V + 1.6 - 0.65 * glide(k), FLOOR, 4.5, { mode: k < 1 ? "march" : "stand", phase: ph(1.6), expr: ex(t, T.beside, "neutral", "smile_closed", "determined"), prop: "pistol", facing: -1 }, t, 0.93);
      break;
    }
    case "majini": {
      const turned = t > T.turn;
      put(out, cam, chris, V - 0.4, FLOOR, 6.2, { mode: "stand", back: true, prop: "pistol" }, t);
      put(out, cam, sheva, V + 1.3, FLOOR, 6.4, { mode: "stand", back: true, prop: "pistol" }, t, 0.93);
      mj.forEach((w, i) => {
        const x = -4 + (i % 6) * 1.6 + 0.3 * Math.sin(i * 2.1), z = -1 - Math.floor(i / 6) * 2.6 - (i % 2) * 0.8;
        put(out, cam, w, V + x, FLOOR, z + (turned ? 0.8 * (t - T.turn) : 0), turned ? { mode: "stroll", phase: ph(0.9, i * 0.2), expr: "zombie", prop: i % 3 === 0 ? ["hammer", 0.2] : null } : { mode: "stand", back: true }, t);
        if (turned) for (const dx of [-0.07, 0.07]) glow(out, "rgba(255,40,30,0.85)", V + x + dx, 1.66, z + 0.8 * (t - T.turn) + 0.05, 0.12, 0.8);
      });
      if (t > T.parasite) { const k = q(glide(u(T.parasite + 0.1, T.parasite + 1.4)), 10);
        out.fx.push({ key: `plaga|${k}`, cw: 512, ch: 512, draw: plagaDraw(k), x: V + 0.8, y: 1.95, z: -0.2 + 0.8 * (t - T.turn), w: 1.0, h: 1.0 }); }
      break;
    }
    case "photo":
      out.fx.push({ key: "folder", cw: 500, ch: 400, draw: folderDraw, x: OX + 0.05, y: 0.81, z: -0.9, w: 0.75, h: 0.6, flat: true, rot: 0.04 });
      break;
    case "wesker":
      put(out, cam, wesker, LX - 0.55, FLOOR, -1.4, { mode: "stand", expr: ex(t, T.wesker, "neutral", "grin", "stern", "laugh") }, t);
      put(out, cam, excella, LX + 0.7, FLOOR, -1.2, { mode: "stand", expr: ex(t, T.wesker, "smile_closed", "shy", "smile"), facing: -1 }, t, 0.95);
      break;
    case "uroboros": {
      const k = q(glide(u(T.uroboros - 0.3, T.world + 1.0)), 10);
      out.fx.push({ key: `vial|${k}`, cw: 512, ch: 512, draw: vialDraw(k), x: LX + 3.6, y: 1.42, z: -3.45, w: 0.62, h: 0.62 });
      put(out, cam, wesker, LX + 3.3, FLOOR, -6.2, { mode: "stand", expr: ex(t, T.plan, "grin", "determined", "laugh") }, t);
      break;
    }
    case "jill": {
      const on = deviceOn(t), fight = t > T.fight;
      put(out, cam, jill, LX, FLOOR, -1.0, { mode: "stand", expr: ex(t, T.jill, "sleepy", "dazed", "annoyed", "stern"), blink: fight ? undefined : 0.4, facing: fight ? -1 : 0 }, t);
      dev(LX, 1.2, -0.95, 1, on);
      if (fight) {
        put(out, cam, chris, LX - 1.5, FLOOR, 0.6, { mode: "stand", expr: ex(t, T.fight, "worried", "sweat", "determined"), facing: 1 }, t);
        put(out, cam, sheva, LX - 2.4, FLOOR, -0.2, { mode: "stand", expr: ex(t, T.fight, "surprised", "worried", "nervous"), facing: 1 }, t, 0.93);
      }
      break;
    }
    case "free": {
      const weak = t > T.weak, go = t > T.stay + 1.2;
      put(out, cam, jill, LX, weak ? 0.05 : FLOOR, -1.0, { mode: weak ? "sit" : "stand", expr: t < T.off ? "pained" : ex(t, T.off, "dazed", "cry", "sad", "relief", "determined"), wave: t > T.stay && t < T.stay + 2 ? 0.6 : undefined, facing: 0 }, t);
      if (t < T.off) dev(LX + 0.55, 1.25, -0.6, 1, true);
      else out.fx.push({ key: "dev|false", cw: 256, ch: 256, draw: deviceDraw(false), x: LX + 0.7, y: 0.02, z: -0.4, w: 0.26, h: 0.26, flat: true, rot: 0.4 });
      burst(out, "pull", t - T.pull, LX + 0.2, 1.2, -0.7, 1.4, "#ff6a4a", 0.35);
      if (!go) put(out, cam, chris, LX + 0.7, FLOOR, -0.4, { mode: "stand", expr: t < T.off ? "determined" : ex(t, T.off, "relief", "worried", "sad"), facing: -1 }, t);
      else put(out, cam, chris, LX + 0.9 + 0.6 * (t - T.stay - 1.2), FLOOR, -0.4 - 2.4 * (t - T.stay - 1.2), { mode: "march", phase: ph(2), back: true }, t);
      if (!go) put(out, cam, sheva, LX - 1.2, FLOOR, -0.4, { mode: "stand", expr: ex(t, T.pull, "worried", "relief", "smile_closed"), facing: 1 }, t, 0.93);
      else put(out, cam, sheva, LX - 0.2 + 0.6 * (t - T.stay - 1.2), FLOOR, -0.6 - 2.4 * (t - T.stay - 1.2), { mode: "march", phase: ph(2, 0.4), back: true }, t, 0.93);
      break;
    }
    case "escape": {
      const z = -10 + 1.6 * (t - T.dlc);
      put(out, cam, jill, CX - 0.35, FLOOR, Math.min(-1.2, z), { mode: "march", phase: ph(2.2), expr: ex(t, T.dlc, "determined", "stern", "sweat"), prop: "pistol" }, t);
      put(out, cam, josh, CX + 0.45, FLOOR, Math.min(-1.0, z + 0.4), { mode: "march", phase: ph(2.2, 0.5), expr: ex(t, T.dlc, "stern", "sweat", "determined"), prop: "pistol" }, t);
      mj.slice(0, 5).forEach((w, i) => put(out, cam, w, CX - 0.8 + 0.4 * i, FLOOR, Math.min(-1.2, z) - 3.5 - 1.4 * i, { mode: "march", phase: ph(1.6, i * 0.2), expr: "zombie", prop: "claws" }, t));
      break;
    }
    case "volcano": {
      const sunk = t > T.sinks;
      put(out, cam, chris, VOX - 1.0, FLOOR, 2.6, { mode: "stand", expr: ex(t, T.volcano, "determined", "stern", "shock"), prop: "launcher", back: !sunk, facing: 1 }, t);
      put(out, cam, sheva, VOX + 0.9, FLOOR, 2.8, { mode: "stand", expr: ex(t, T.volcano, "stern", "determined", "surprised"), prop: "launcher", back: !sunk, facing: -1 }, t, 0.93);
      put(out, cam, wesker, VOX, weskerY(t), -14, { mode: "stand", expr: t > ROCKET ? ex(t, ROCKET, "pained", "shock") : "annoyed" }, t, 1.3, { roll: 0.0001 });
      if (t > ROCKET - 0.6 && t < ROCKET) { const k = (t - ROCKET + 0.6) / 0.6;
        for (const sx of [-1, 0.9]) glow(out, "rgba(255,210,120,1)", VOX + sx * (1 - k), 1.4 - 6 * k, 2.4 - 16 * k, 0.7, 1); }
      burst(out, "rk", t - ROCKET, VOX, -3.6, -13.6, 5, "#ffb03a", 0.7);
      if (t > ROCKET) smoke(out, t, VOX, -4.5, -13.5, 4, 2.4);
      break;
    }
    case "duo":
      out.fx.push({ key: "padA", cw: 400, ch: 300, draw: padDraw("#3a3e48"), x: OX - 0.17, y: 0.81, z: -0.9, w: 0.32, h: 0.24, flat: true, rot: 0.12 });
      out.fx.push({ key: "padB", cw: 400, ch: 300, draw: padDraw("#8a2a2a"), x: OX + 0.2, y: 0.812, z: -0.88, w: 0.32, h: 0.24, flat: true, rot: -0.1 });
      break;
    case "punch": {
      const swing = glide(u(PUNCH - 0.45, PUNCH));
      put(out, cam, chris, VOX - 0.6 + 0.5 * swing, FLOOR, -1.2, { mode: "stand", expr: ex(t, T.ah, "nervous", "sweat", "determined", "stern"), facing: 1, prop: ["hammer", 1 - swing] }, t);
      put(out, cam, sheva, VOX - 2.0, FLOOR, 0.6, { mode: "stand", expr: ex(t, T.ah, "worried", "surprised", "shock"), facing: 1 }, t, 0.93);
      burst(out, "punch", t - PUNCH, VOX + 0.2, 1.5, -1.0, 1.6, "#ffe08a", 0.3);
      break;
    }
    case "lesson":
      put(out, cam, chris, V - 0.4, FLOOR, 16.2, { mode: "stand", back: true }, t);
      put(out, cam, jill, V + 0.6, FLOOR, 16.3, { mode: "stand", back: true }, t, 0.95);
      put(out, cam, sheva, V - 1.4, FLOOR, 16.4, { mode: "stand", back: true }, t, 0.93);
      break;
    case "end":
      out.fx.push({ key: "dev|false", cw: 256, ch: 256, draw: deviceDraw(false), x: V + 0.9, y: 0.04, z: 15.6, w: 0.26, h: 0.26, flat: true, rot: 0.4 });
      break;
  }
  clima(out, s.crowd, t, cam);
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

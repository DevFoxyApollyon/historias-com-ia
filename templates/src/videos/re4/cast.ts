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
import { FPS, D0, SHOTS, V3, smooth, clamp01, T_SINK, T_WAR, T_NOT, T, BOOM, BLAST, SHOT, glide, jetAt, HX, CX, LX, RX, KX, OX, CHX, TX, IX, SX, VX } from "./story";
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


// ---------------- Resident Evil 4 cast: the game's outfits, colours and hair, drawn in the channel's flat style ----------------
const BOOT = "#2a2220";
// Leon: brown leather jacket with a fur collar, dark blue trousers, dirty-blond fringe, holster belt
const LEON: Outfit = { jacket: "#74502f", pants: "#33404e", boots: BOOT, hat: "hair", hair: "#c49a5a", skin: "#f0cfa8", belt: "#2a2420", collar: "#d8c8a6" };
// Ashley: orange sweater over a green tartan skirt, short blonde bob
const ASHLEY: Outfit = { jacket: "#d27a32", pants: "#3a5a3e", boots: "#4a3428", hat: "bob", hair: "#e8c46a", skin: "#f6d8bc", dress: "#3a5a3e" };
// villagers (ganados): worn peasant shirts and vests, caps, head scarves, moustaches
const G1: Outfit = { jacket: "#6a5a3a", pants: "#3a3428", boots: BOOT, hat: "cap", cap: "#4a4030", moustache: "#3a2a1e", skin: "#d4ac88" };
const G2: Outfit = { jacket: "#7a6a4a", pants: "#2e2a24", boots: BOOT, hat: "hair", hair: "#2a2018", skin: "#d8b08c", belt: "#3a2a1e" };
const G3: Outfit = { jacket: "#5a4a3e", pants: "#3a3030", boots: "#2a2020", hat: "beanie", cap: "#3a2c2a", skin: "#d8b494", dress: "#3a3030" };
const G4: Outfit = { jacket: "#8a7a5a", pants: "#40382c", boots: BOOT, hat: "beanie", cap: "#5a4a3a", moustache: "#2e241c", skin: "#cfa684" };
const G5: Outfit = { jacket: "#4e5a3e", pants: "#3a3428", boots: BOOT, hat: "hair", hair: "#4a3a2a", skin: "#d6ae8a", moustache: "#4a3a2a" };
// the sect: hooded dark robes; the leader in purple with long dark hair and a staff
const MONK: Outfit = { jacket: "#2a1a2e", pants: "#2a1a2e", boots: "#140c16", hat: "beanie", cap: "#1e1222", skin: "#c8b0a4", dress: "#2a1a2e" };
const MONKR: Outfit = { jacket: "#6a1a22", pants: "#6a1a22", boots: "#1a0a0c", hat: "beanie", cap: "#4a1016", skin: "#c8b0a4", dress: "#6a1a22" };
const SADDLER: Outfit = { jacket: "#3e1f52", pants: "#3e1f52", boots: "#1a0c22", hat: "bob", hair: "#2a2420", moustache: "#2a2420", skin: "#e0c4b0", dress: "#3e1f52" };
const MONSTER: Outfit = { jacket: "#5a3446", pants: "#3e2232", boots: "#1e0c16", hat: null, skin: "#8e5a6c", build: "stout" };
// Salazar: small, dark violet coat with gold buttons and a tall hat
const SALAZAR: Outfit = { jacket: "#2e1e40", pants: "#2e1e40", boots: "#140c1c", hat: "cap", cap: "#24162e", skin: "#ecd6c6", buttons: "#d0a840", build: "kid" };
// Krauser: olive sleeveless top, grey-green fatigues, blond crew cut, knife
const KRAUSER: Outfit = { jacket: "#4a5236", pants: "#5a5c48", boots: "#1c1c18", hat: "hair", hair: "#c8a860", skin: "#d4a07a", belt: "#2a2a20" };
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const leon = W(1, LEON, "leon"), ashley = W(2, ASHLEY, "ashley"), saddler = W(3, SADDLER, "saddler"), salazar = W(4, SALAZAR, "salazar");
const krauser = W(5, KRAUSER, "krauser"), monster = W(6, MONSTER, "monster");
const GS = [G1, G2, G3, G4, G5];
const vill = Array.from({ length: 14 }, (_, i) => W(10 + i, GS[i % 5], "g" + i));
const monks = [W(30, MONK, "m1"), W(31, MONK, "m2"), W(32, MONK, "m3"), W(33, MONK, "m4")];
const reds = [W(34, MONKR, "r1"), W(35, MONKR, "r2")];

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
/** a manila folder with Ashley's photo clipped to it */
const folderDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round";
  g.fillStyle = "#d8b878"; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); g.moveTo(10, 40); g.lineTo(150, 40); g.lineTo(175, 14); g.lineTo(300, 14); g.lineTo(300, 40); g.lineTo(490, 40); g.lineTo(490, 390); g.lineTo(10, 390); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f2eee2"; g.fillRect(290, 70, 180, 300); g.strokeRect(290, 70, 180, 300);
  g.fillStyle = "#9a9a9e"; for (let y = 100; y < 360; y += 24) g.fillRect(306, y, 110 + (y % 48), 7);
  g.fillStyle = "#fbf7ea"; g.fillRect(40, 70, 220, 290); g.strokeRect(40, 70, 220, 290);
  g.save(); g.beginPath(); g.rect(52, 82, 196, 230); g.clip();
  const gr = g.createLinearGradient(0, 82, 0, 312); gr.addColorStop(0, "#8ab0d0"); gr.addColorStop(1, "#cfdbe0"); g.fillStyle = gr; g.fillRect(52, 82, 196, 230);
  g.setTransform(0.5, 0, 0, 0.5, 0, 22);
  bodyFront(new Pen(g), ASHLEY, { mode: "stand", expr: "smile", light: -2.4, seed: 2 });
  g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(52, 82, 196, 230);
  g.fillStyle = "#4a4e58"; g.fillRect(70, 326, 150, 12);
  g.fillStyle = "#9aa0a8"; g.fillRect(140, 58, 22, 40); g.strokeRect(140, 58, 22, 40);
};
/** the parasite: a pale, many-legged thing (k grows it out of the host's neck) */
const plagaDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = "round"; g.lineCap = "round";
  const cx = 256, by = 500, top = by - 60 - 300 * k;
  g.strokeStyle = INK; g.lineWidth = 16;
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.42, l = 150 * k;
    g.beginPath(); g.moveTo(cx, top + 70); g.quadraticCurveTo(cx + Math.cos(a) * l * 0.6, top + 70 + Math.sin(a) * l * 0.2 - 40, cx + Math.cos(a) * l, top + 70 + Math.sin(a) * l * 0.5); g.stroke(); }
  g.strokeStyle = "#c8b6a0"; g.lineWidth = 8; g.stroke();
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.42, l = 150 * k;
    g.beginPath(); g.moveTo(cx, top + 70); g.quadraticCurveTo(cx + Math.cos(a) * l * 0.6, top + 70 + Math.sin(a) * l * 0.2 - 40, cx + Math.cos(a) * l, top + 70 + Math.sin(a) * l * 0.5); g.stroke(); }
  g.fillStyle = "#b89a88"; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.moveTo(cx - 30, by); g.quadraticCurveTo(cx - 50, top + 120, cx - 20, top + 40); g.quadraticCurveTo(cx, top, cx + 20, top + 40); g.quadraticCurveTo(cx + 50, top + 120, cx + 30, by); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#8a2a2a"; g.beginPath(); g.ellipse(cx, top + 46, 16, 22, 0, 0, 7); g.fill(); g.stroke();
};
/** veins of the parasite on the skin: purple branches (k = how far they spread) */
const veinDraw = (k: number) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = "round"; g.strokeStyle = "rgba(120,40,150,0.85)";
  const br = (x: number, y: number, a: number, l: number, d: number) => {
    if (d > 4 || l < 6) return;
    const x2 = x + Math.cos(a) * l * k, y2 = y + Math.sin(a) * l * k;
    g.lineWidth = 9 - d * 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    br(x2, y2, a - 0.5, l * 0.7, d + 1); br(x2, y2, a + 0.45, l * 0.65, d + 1);
  };
  br(128, 250, -Math.PI / 2, 90, 0);
};
/** the drawings on the desk: a stack of crossed-out versions, then the page that became another game */
const versionDraw = (n: number) => (p: Pen) => {
  paperDraw(n, false)(p);
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#f2eee2"; g.fillRect(24, 60, 252, 120);
  g.fillStyle = "#3a3e48"; g.font = "bold 92px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("RE4", 150, 120);
  g.strokeStyle = "#c22a22"; g.lineWidth = 14; g.lineCap = "round";
  g.beginPath(); g.moveTo(40, 70); g.lineTo(260, 170); g.moveTo(260, 70); g.lineTo(40, 170); g.stroke();
};
const dmcDraw = (k: number) => (p: Pen) => {
  paperDraw(9, false)(p);
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#f2eee2"; g.fillRect(24, 60, 252, 300);
  g.fillStyle = "#3a3e48"; g.font = "bold 70px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("RE4", 150, 100);
  g.strokeStyle = "#3a3e48"; g.lineWidth = 9; g.beginPath(); g.moveTo(70, 100); g.lineTo(230, 100); g.stroke();
  if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, 300 * k, 400); g.clip();
    g.fillStyle = "#c22a22"; g.font = "900 54px sans-serif";
    g.fillText("DEVIL", 150, 190); g.fillText("MAY", 150, 245); g.fillText("CRY", 150, 300); g.restore(); }
};
/** a body lying on the ground (a fallen card, rolled flat-ish) */
const lie = (out: Stage, cam: CamInfo, who: Who, x: number, z: number, t: number, sc = 1, side = 1) =>
  put(out, cam, who, x, FLOOR + 0.22 * sc, z, { mode: "stand", expr: "dazed" }, t, sc, { roll: side * 1.48 });

/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const ph = (rate: number, off = 0) => q(((t * rate + off) % 1 + 1) % 1, 12);
  const u = (a: number, b: number) => clamp01((t - a) / (b - a));
  const V = VX;
  // villagers working round the plaza (hammering, carrying), then frozen by the bell
  const workers = (stopAt: number, look: boolean) => {
    const spots: [number, number][] = [[-4.4, -1.5], [-1.8, -3.6], [1.0, -1.0], [3.4, -3.0], [5.6, -0.8], [-6.2, -4.6], [2.2, -6.4], [-3.0, -7.4]];
    spots.forEach(([x, z], i) => {
      const stop = t > stopAt + 0.15 * (i % 3);
      const hit = Math.abs(Math.sin(t * 5 + i)) ;
      put(out, cam, vill[i], V + x, FLOOR, z, { mode: "stand", expr: stop ? "neutral" : "stern", prop: stop ? null : i % 2 ? ["hammer", q(hit, 4)] : ["sickle", q(hit, 4)],
        headTilt: stop && look ? -8 : 0, look: stop && look ? 0.6 * (i % 2 ? 1 : -1) : 0 }, t);
    });
  };
  switch (s.crowd) {
    case "bell":
      workers(T.drop, true);
      break;
    case "road":
      break;
    case "leon":
      put(out, cam, leon, V + 1.7, FLOOR, 60.4, { mode: "stand", expr: t < T.gov ? "stern" : "neutral", look: t < T.gov ? 0 : 0.5 }, t);
      break;
    case "photo": {
      out.fx.push({ key: "folder", cw: 500, ch: 400, draw: folderDraw, x: OX + 0.05, y: 0.81, z: -0.9, w: 0.75, h: 0.6, flat: true, rot: 0.04 });
      break;
    }
    case "arrive": {
      const k = u(T.car, T.photo);
      put(out, cam, leon, V + 0.4, FLOOR, 5.0 - 3.4 * glide(k), { mode: k < 1 ? "march" : "stand", phase: ph(1.6), expr: t < T.nobody ? "neutral" : "worried", prop: t > T.photo ? ["sign", "ASHLEY?"] : null, facing: -1 }, t);
      [[-2.2, -1.2], [-0.4, -3.2], [1.6, -2.4], [3.0, -0.4], [-3.6, -3.8]].forEach(([x, z], i) =>
        put(out, cam, vill[i], V + x, FLOOR, z, { mode: "stand", expr: "stern", look: q(0.4 * Math.sin(i * 2 + 1), 4) }, t));
      break;
    }
    case "sickle": {
      const raise = q(glide(u(T.sickle + 0.3, T.sickle + 1.4)), 6), hit = t > SHOT;
      put(out, cam, leon, V - 0.9, FLOOR, 3.0, { mode: "stand", expr: "stern", prop: "pistol", facing: 1 }, t);
      if (!hit) put(out, cam, vill[3], V + 1.3, FLOOR, 0.6, { mode: "stand", expr: "zombie", prop: ["sickle", 1 - raise], facing: -1 }, t);
      else lie(out, cam, vill[3], V + 1.5, 0.4, t, 1, 1);
      burst(out, "muzzle", t - SHOT, V - 0.55, 1.4, 3.0, 0.7, "#ffd04a", 0.2);
      burst(out, "hit", t - SHOT - 0.05, V + 1.3, 1.6, 0.7, 1.1, "#ff8a2a", 0.3);
      [[3.2, -2.6], [-0.2, -3.8]].forEach(([x, z], i) => put(out, cam, vill[5 + i], V + x, FLOOR, z, { mode: "stand", expr: "stern" }, t));
      break;
    }
    case "mob": {
      put(out, cam, leon, V + 1.0, FLOOR, 5.6, { mode: "stand", back: true, prop: "pistol" }, t);
      vill.forEach((w, i) => {
        const x = -4.2 + (i % 7) * 1.35 + 0.3 * Math.sin(i * 2.7), z = -3 - Math.floor(i / 7) * 2.4 - (i % 3) * 0.9 + 1.4 * (t - T.mob);
        put(out, cam, w, V + x, FLOOR, z, { mode: "march", phase: ph(1.3, i * 0.13), expr: "zombie", prop: i % 3 === 0 ? "torch" : i % 3 === 1 ? ["sickle", 0.2] : ["hammer", 0.1] }, t);
      });
      break;
    }
    case "bell2": {
      const go = t > T.leave;
      put(out, cam, leon, V + 0.6, FLOOR, 5.2, { mode: "stand", back: true, prop: "pistol" }, t);
      vill.slice(0, 9).forEach((w, i) => {
        const x0 = -3.6 + (i % 5) * 1.6, z0 = -2 - Math.floor(i / 5) * 2.2, k = go ? t - T.leave - 0.1 * i : 0;
        if (!go) put(out, cam, w, V + x0, FLOOR, z0, { mode: "stand", expr: "neutral", headTilt: -8 }, t);
        else put(out, cam, w, V + x0 + 0.15 * k, FLOOR, z0 - 1.1 * Math.max(0, k), { mode: "stroll", phase: ph(1.0, i * 0.2), back: true }, t);
      });
      break;
    }
    case "plaga": {
      const k = q(glide(u(T.parasite + 0.1, T.parasite + 1.6)), 10);
      put(out, cam, vill[1], V, FLOOR, 0, { mode: "stand", expr: t < T.ctrl ? "stern" : "zombie", blink: 0 }, t);
      if (t > T.ctrl) for (const dx of [-0.07, 0.07]) glow(out, "rgba(255,40,30,0.9)", V + dx, 1.67, 0.08, 0.12, 0.9);
      if (t > T.parasite) out.fx.push({ key: `plaga|${k}`, cw: 512, ch: 512, draw: plagaDraw(k), x: V, y: 1.95, z: 0.05, w: 0.9, h: 0.9 });
      break;
    }
    case "cult":
      put(out, cam, saddler, CHX, 0.45, -8.4, { mode: "stand", expr: t < T.leader ? "stern" : "grin", prop: "staff" }, t, 1.08);
      [[-2.2, -5.4], [2.2, -5.4], [-1.4, -4.2], [1.4, -4.2]].forEach(([x, z], i) => put(out, cam, monks[i], CHX + x, FLOOR, z, { mode: "stand", back: true }, t));
      break;
    case "ashley": {
      const k = u(T.found, T.found + 1.6);
      put(out, cam, ashley, CHX - 4.4, FLOOR, -0.45, { mode: "stand", expr: t < T.found + 1.2 ? "worried" : "relief" }, t, 0.92);
      put(out, cam, leon, CHX - 1.6 - 1.4 * glide(k), FLOOR, 0.25, { mode: k < 1 ? "march" : "stand", phase: ph(1.5), expr: "smile", facing: -1 }, t);
      break;
    }
    case "infected": {
      const k = q(glide(u(T.infected, T.castle)), 10);
      put(out, cam, leon, CHX + 1.0, FLOOR, 1.6, { mode: "stand", expr: t < T.infected ? "worried" : "pained", headTilt: t > T.grows ? 6 : 0 }, t);
      if (t > T.infected) out.fx.push({ key: `vein|${k}`, cw: 256, ch: 256, draw: veinDraw(k), x: CHX + 1.06, y: 1.38, z: 1.66, w: 0.34, h: 0.34 });
      if (t > T.grows) glow(out, "rgba(170,70,255,0.8)", CHX + 1.05, 1.32, 1.7, 0.5, 0.4 + 0.3 * Math.sin(t * 6));
      break;
    }
    case "castle":
      break;
    case "salazar":
      put(out, cam, salazar, HX, FLOOR, -0.6, { mode: "stand", expr: "laugh", headTilt: q(Math.sin(t * 9), 3) * 6 }, t, 0.95);
      reds.forEach((w, i) => put(out, cam, w, HX + (i ? 1.4 : -1.4), FLOOR, -1.6, { mode: "stand", expr: "stern" }, t, 1.15));
      break;
    case "krauser": {
      const lunge = t > T.knife ? glide(u(T.knife, T.knife + 0.4)) : 0;
      put(out, cam, leon, IX - 0.75, FLOOR, 0.2, { mode: "stand", expr: t < T.other ? "shock" : "stern", prop: t > T.knife ? "knife" : "pistol", facing: 1 }, t);
      put(out, cam, krauser, IX + 0.85 - 0.35 * lunge, FLOOR, -0.2, { mode: "stand", expr: t < T.other ? "grin" : "stern", prop: t > T.other ? "knife" : null, facing: -1 }, t, 1.05);
      burst(out, "clash", t - T.knife - 0.4, IX + 0.1, 1.5, 0.1, 0.8, "#f4f0d8", 0.25);
      break;
    }
    case "laser": {
      const on = t > T.laser + 0.3, out2 = t > T.laser + 1.8;
      put(out, cam, leon, LX - 0.7, FLOOR, 0, { mode: "stand", expr: on && !out2 ? "pained" : out2 ? "relief" : "worried" }, t);
      put(out, cam, ashley, LX + 0.7, FLOOR, 0.1, { mode: "stand", expr: on && !out2 ? "pained" : out2 ? "relief" : "worried" }, t, 0.92);
      if (on && !out2) for (const x of [-0.7, 0.7]) for (let i = 0; i <= 8; i++) glow(out, "rgba(255,60,50,1)", LX + x, 4.2 - i * 0.32, 0.05, 0.22, 0.9);
      if (out2) for (const x of [-0.7, 0.7]) { const kk = q(clamp01((t - T.laser - 1.8) / 0.8), 6);
        out.fx.push({ key: `plaga|0.5`, cw: 512, ch: 512, draw: plagaDraw(0.5), x: LX + x, y: 0.15 + 0.3 * (1 - kk), z: 0.4, w: 0.45, h: 0.45 }); }
      break;
    }
    case "final": {
      const down = t > BLAST + 0.4;
      put(out, cam, leon, IX - 1.1, FLOOR, 4.4, { mode: "stand", facing: 1, expr: "stern", prop: t > T.ends - 0.6 ? "launcher" : "pistol" }, t);
      if (!down) put(out, cam, monster, IX + 1.6, FLOOR, -1.6, { mode: "stand", expr: "zombie", prop: "claws" }, t, 2.0);
      else lie(out, cam, monster, IX + 1.6, -1.0, t, 2.0, -1);
      if (t > BLAST - 0.35 && t < BLAST) { const k = (t - BLAST + 0.35) / 0.35; glow(out, "rgba(255,210,120,1)", IX - 0.6 + 2.2 * k, 1.5 + 1.2 * k, 4.2 - 5.4 * k, 0.6, 1); }
      burst(out, "rocket", t - BLAST, IX + 1.6, 2.6, -1.2, 5, "#ffb03a", 0.7);
      if (t > BLAST) smoke(out, t, IX + 1.6, 0.8, -1.0, 4, 1.8);
      break;
    }
    case "jetski":
    case "end": {
      const J = jetAt(Math.round(t * FPS)), x = J.pos[0], y = J.pos[1] + 0.42, z = J.pos[2];
      put(out, cam, leon, x, y, z + 0.3, { mode: "sit", expr: "stern", back: s.crowd === "end" }, t, 0.95);
      put(out, cam, ashley, x, y + 0.05, z - 0.45, { mode: "sit", expr: "shock", back: s.crowd === "end" }, t, 0.9);
      if (s.crowd === "jetski") {
        [[-12, 6, -6], [10, 8, -10], [-2, 10, -14], [4, 4, 10]].forEach(([dx, dy, dz], i) => burst(out, "b" + i, t - BOOM - i * 0.3, IX + dx, dy, dz, 26, i % 2 ? "#ff8a2a" : "#ffd04a", 0.8));
        if (t > BOOM) for (const [dx, dz] of [[-12, -6], [10, -10], [-2, -14]]) smoke(out, t, IX + dx, 9, dz, 4, 8);
      }
      break;
    }
    case "shoulder": {
      put(out, cam, leon, V, FLOOR, 0, { mode: "stand", back: true, prop: "pistol" }, t);
      vill.slice(0, 6).forEach((w, i) => put(out, cam, w, V - 2.6 + i * 1.0, FLOOR, -6 - (i % 2) * 1.4 + 0.5 * (t - T.camera), { mode: "march", phase: ph(1.2, i * 0.2), expr: "zombie", prop: i % 2 ? ["sickle", 0.2] : "torch" }, t));
      break;
    }
    case "dmc": {
      if (t < T.first) [0, 1, 2].forEach((i) => out.fx.push({ key: `ver|${i}`, cw: 300, ch: 400, draw: versionDraw(i + 1), x: OX - 0.12 + 0.12 * i, y: 0.81 + 0.002 * i, z: -0.9 + 0.03 * i, w: 0.36, h: 0.48, flat: true, rot: -0.2 + 0.18 * i }));
      else { const k = q(u(T.dmc - 0.2, T.dmc + 0.6), 6); out.fx.push({ key: `dmc|${k}`, cw: 300, ch: 400, draw: dmcDraw(k), x: OX + 0.05, y: 0.81, z: -0.9, w: 0.42, h: 0.56, flat: true, rot: 0.04 }); }
      break;
    }
    case "lesson": {
      const k = t - T.lesson;
      put(out, cam, leon, V + 0.5, FLOOR, 19 - 0.9 * k, { mode: "stroll", phase: ph(0.9), back: true }, t);
      put(out, cam, ashley, V + 1.5, FLOOR, 19.2 - 0.9 * k, { mode: "stroll", phase: ph(0.9, 0.3), back: true }, t, 0.92);
      break;
    }
    case "facts":
      break;
  }
  return out;
};
export { FPS, T_WAR, T_NOT, smooth, clamp01 };

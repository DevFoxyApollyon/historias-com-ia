// Resident Evil 6 world: the speech hall (200), lab (320), office (620) and the kit sets on +x (story.ts).
// (inherited notes) Resident Evil 4 world: a Spanish-style village at dusk with its church and bell, the forest road, a castle on a cliff,
// the church inside, the castle hall, the lab with the laser machine and the sect island in the ocean
// Resident Evil 1 world (original designs, no game art or logos). Sets far apart on x (story.ts):
//   forest + mansion (x ~ 0): clearing at the origin, dirt path to the mansion facade at z = 42, flat roof + helipad (y 11)
//   hall (x 200), corridor (x 260), underground lab (x 320), city at dawn with a white tower (x -400).
// A helicopter group is posed per frame (heliAt). Characters are the template's flat cards (cast.ts).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, addVeg, VegKind } from "./build";
import { ctex, rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, FxPlace, stage } from "./cast";
import { Pen } from "./toon";
import { FPS, SHOTS, camAt, baseCam, ShotDef, V3, flashAt, alarmAt, heliAt, tankBroken, truckAt, tunnelAt, bellAt, carAt, jetAt, boulderAt, tintAt, HX, CX, LX, OX, TOX, CNX, NVX, TRX, CRX, C3 } from "./story";
import type { Add, Mat, Montado } from "../comum/kitcenarios";
import { ruaNeon, terraco } from "../comum/kitcenarios";
import { ruaChuva, cabanaNeve, cruzamento, LUZ_TODOS } from "../comum/kitcidade";
import { montaMoveis, Moveis } from "../comum/movimento";
import { moldura } from "../comum/transicoes";

export const loadKit = async (): Promise<Kit> => ({});

const discTex = () => ctex("moonDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(170,170,190,0.35)";
  for (const [x, y, r] of [[48, 50, 9], [74, 70, 12], [60, 84, 6], [82, 44, 5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
});
const noisy = (key: string, base: string, dots: [string, string], n = 3000, sz = 3) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? dots[0] : dots[1]; g.fillRect(r() * 512, r() * 512, sz, sz); }
});
const checker = (key: string, a: string, b: string, n = 4) => ctex(key, 512, 512, (g) => {
  const s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
});
const planksTex = () => ctex("re1planks", 512, 512, (g, r) => {
  g.fillStyle = "#6a4630"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = r() < 0.5 ? "#5e3e2a" : "#74503a"; g.fillRect(i * 64 + 2, 0, 60, 512);
    g.fillStyle = "#2c1c14"; g.fillRect(i * 64, 0, 3, 512);
  }
});
const tapeTex = () => ctex("tape", 512, 32, (g) => {
  g.fillStyle = "#f0c232"; g.fillRect(0, 0, 512, 32);
  g.fillStyle = "#1b1712"; for (let x = -32; x < 512; x += 48) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 20, 0); g.lineTo(x + 34, 0); g.lineTo(x + 14, 32); g.fill(); }
});
const padTex = () => ctex("helipad", 512, 512, (g) => {
  g.fillStyle = "#3e4248"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#e9e6da"; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 210, 0, 7); g.stroke();
  g.fillStyle = "#e9e6da"; g.fillRect(170, 140, 44, 232); g.fillRect(298, 140, 44, 232); g.fillRect(214, 234, 84, 44);
});
/** the clock face: cream dial, twelve ticks, hands at a quarter to midnight */
const clockTex = () => ctex("clockface", 512, 512, (g) => {
  g.fillStyle = "#efe6c8"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  g.strokeStyle = "#2a2420"; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 238, 0, 7); g.stroke();
  g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.lineWidth = i % 3 ? 10 : 20;
    g.beginPath(); g.moveTo(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200); g.lineTo(256 + Math.sin(a) * 225, 256 - Math.cos(a) * 225); g.stroke(); }
  const hand = (a: number, l: number, w: number) => { g.lineWidth = w; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.sin(a) * l, 256 - Math.cos(a) * l); g.stroke(); };
  hand(-0.13, 130, 22); hand(-Math.PI / 2, 190, 14);
  g.fillStyle = "#2a2420"; g.beginPath(); g.arc(256, 256, 18, 0, 7); g.fill();
});
const glowDraw = (col: string) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(0.25, col.replace(/[\d.]+\)$/, "0.35)")); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) => boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile);
const cyl = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0);
const glowBasic = (c: C3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });

type Glow = { pos: V3; s: number; col: string; set: string };
const SETS: Record<string, string> = {
  hook: "hall", speech: "hall", virus: "hall", monster: "hall", friend: "hall", helena: "city", simmons: "office", cross: "city",
  chris: "china", jake: "snow", ada: "lab", night: "roof", piers: "lab", escape: "snow", facts: "cross", quatro: "office", lesson: "cross", end: "cross",
};
const setOf = (s: ShotDef) => SETS[s.crowd] ?? (s.inside ? "lab" : "street");

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1f2c36", 8, 80);
  private moon: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private heli = new THREE.Group(); private rotor = new THREE.Group(); private tailRotor = new THREE.Group();
  private tank: THREE.Object3D[] = [];
  private truckG = new THREE.Group(); private tunnel = new THREE.Group();
  private carG = new THREE.Group(); private jet = new THREE.Group(); private bell = new THREE.Group();
  private boulder = new THREE.Group(); private doorway = new THREE.Group(); private pane: THREE.Mesh | null = null;
  private glows: Glow[] = [];
  private fires: { pos: V3; s: number; set: string }[] = [];
  private moveis: { set: string; mo: Moveis }[] = [];
  /** a frame-inside-the-frame (moldura) only exists in its own shot: elsewhere it would wall off the set */
  private frames: { crowd: string; g: THREE.Group }[] = [];
  private frame(b: Batch, crowd: string) { const g = new THREE.Group(); b.build(g); this.root.add(g); this.frames.push({ crowd, g }); }
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private col = new THREE.Color();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + lights ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() }, stars: { value: 1 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; uniform float stars; varying vec3 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ vec3 d = normalize(vP); float el = asin(clamp(d.y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          vec2 g = floor(vec2(atan(d.z, d.x), el) * 260.0);
          float s = step(0.9975, h(g)) * smoothstep(0.08, 0.35, el) * stars;
          gl_FragColor = vec4(c + vec3(s) * 0.9, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.15, 1.15, 1.05), fog: false, depthWrite: false })); // under the bloom threshold-ish
    this.moon.frustumCulled = false; this.moon.layers.set(NOINK); R.add(this.moon);
    this.hemi = new THREE.HemisphereLight("#3a4290", "#1d1830", 0.5);
    this.sun = new THREE.DirectionalLight("#9fb2ff", 1.6);
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k + 10, LOOK.day.cloud));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2, d = 600 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(0.45, 0.5, 0.55), transparent: true, depthWrite: false, fog: false }));
      const w = 180 + (i % 4) * 40;
      m.position.set(Math.cos(a) * d, 150 + (i % 4) * 50, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    const M = {
      ground: lam("re1ground", () => ({ map: rep(noisy("forestFloor", "#2e3b2a", ["rgba(80,70,50,0.35)", "rgba(10,20,10,0.35)"], 5000, 4), 40, 40) })),
      dirt: lam("re1dirt", () => ({ map: rep(noisy("dirt", "#4a3f33", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.15)"]), 1, 14) })),
      stoneW: lam("re1stone", () => ({ map: rep(noisy("mansionStone", "#8e8470", ["rgba(255,255,255,0.07)", "rgba(40,30,20,0.12)"], 4000, 5), 8, 4) })),
      trim: lam("re1trim", () => ({ color: "#c9bfa8" })),
      roofM: lam("re1roof", () => ({ color: "#3e3a44" })),
      wood: lam("re1wood", () => ({ color: "#5a3a26" })),
      darkWood: lam("re1darkwood", () => ({ color: "#3a2418" })),
      winDark: lam("re1windark", () => ({ color: "#1b2230" })),
      tape: lam("re1tape", () => ({ map: rep(tapeTex(), 2, 1) })),
      pad: lam("re1pad", () => ({ map: padTex() })),
      heliBody: lam("re1heli", () => ({ color: "#2f3a4c" })),
      heliStripe: lam("re1helistripe", () => ({ color: "#d9d4c6" })),
      heliGlass: lam("re1heliglass", () => ({ color: "#5e7898" })),
      metal: lam("re1metal", () => ({ color: "#4a4e56" })),
      marble: lam("re1marble", () => ({ map: rep(checker("marble", "#d9d4c8", "#2a2a2e"), 4, 4) })),
      redWall: lam("re1redwall", () => ({ color: "#6e2c2c" })),
      wainscot: lam("re1wainscot", () => ({ color: "#4a2a1c" })),
      carpet: lam("re1carpet", () => ({ color: "#8a1e24" })),
      ceil: lam("re1ceil", () => ({ color: "#b8a890" })),
      corrWall: lam("re1corrwall", () => ({ color: "#5e6a58" })),
      planks: lam("re1floor", () => ({ map: rep(planksTex(), 1, 8) })),
      body: lam("re1body", () => ({ color: "#45566a" })),
      blood: lam("re1blood", () => ({ color: "#4a0c10" })),
      labFloor: lam("re1labfloor", () => ({ map: rep(checker("labtile", "#c6ccd0", "#b4bbc0", 8), 6, 8) })),
      labWall: lam("re1labwall", () => ({ color: "#c2ccd0" })),
      labDark: lam("re1labdark", () => ({ color: "#2e3438" })),
      pipe: lam("re1pipe", () => ({ color: "#7c8a8e" })),
      cityGround: lam("re1cityground", () => ({ color: "#5b5f73" })),
      cityA: lam("re1cityA", () => ({ color: "#6a5f80" })), cityB: lam("re1cityB", () => ({ color: "#7d6f8c" })),
      tower: lam("re1tower", () => ({ color: "#eceef0" })),
      truck: lam("re0truck", () => ({ color: "#4f5a3c" })), truckDark: lam("re0truckdark", () => ({ color: "#2e3524" })), tire: lam("re0tire", () => ({ color: "#1c1c20" })),
      trainBody: lam("re0train", () => ({ color: "#2e4a3a" })), trainStripe: lam("re0trainstripe", () => ({ color: "#d8ccaa" })), rail: lam("re0rail", () => ({ color: "#5a5654" })),
      sleeper: lam("re0sleeper", () => ({ color: "#3a2a20" })), concrete: lam("re0concrete", () => ({ map: rep(noisy("concrete", "#7a7a72", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.12)"], 4000, 5), 6, 3) })),
      asphalt: lam("re2asphalt", () => ({ map: rep(noisy("asphalt", "#33343a", ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.18)"], 6000, 3), 60, 60) })),
      lane: lam("re2lane", () => ({ color: "#cfc6a0" })), walk: lam("re2walk", () => ({ color: "#6a6862" })),
      brick: lam("re2brick", () => ({ color: "#6a3a30" })), carRed: lam("re2carred", () => ({ color: "#7a2a26" })), carBlue: lam("re2carblue", () => ({ color: "#2e4060" })),
      police: lam("re2police", () => ({ color: "#d8d8d8" })), sludge: lam("re2sludge", () => ({ color: "#121a10" })),
      sewerStone: lam("re2sewer", () => ({ map: rep(noisy("sewerstone", "#4e5446", ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.18)"], 4000, 5), 2, 12) })),
      sewerDark: lam("re2sewerdark", () => ({ color: "#2c302a" })), tunnelWall: lam("re2tunnel", () => ({ color: "#4a4844" })),
      officeWall: lam("re2office", () => ({ color: "#8a8070" })),
      cabWall: lam("re0cabwall", () => ({ color: "#6a4430" })), seat: lam("re0seat", () => ({ color: "#7a2a2e" })), towerBand: lam("re1towerband", () => ({ color: "#59647a" })),
    };
    const winWarm = glowBasic([2.2, 1.5, 0.7]), winBlue = glowBasic([0.3, 0.42, 0.7]), screen = glowBasic([0.5, 1.6, 1.1]);
    const panel = glowBasic([2.4, 2.5, 2.6]), office = glowBasic([1.3, 0.95, 0.6]);
    const fireWin = glowBasic([2.6, 1.0, 0.3]), canopyLight = glowBasic([1.6, 1.7, 1.8]);

    // ================= office (x 620): desk, shelves, a lamp, the window at night =================
    const of = new Batch(), ox = OX;
    of.add(new THREE.PlaneGeometry(8, 10).rotateX(-Math.PI / 2).translate(ox, 0, 0), M.planks);
    of.add(new THREE.PlaneGeometry(8, 10).rotateX(Math.PI / 2).translate(ox, 3, 0), M.ceil);
    of.add(new THREE.PlaneGeometry(8, 3).translate(ox, 1.5, -4), M.officeWall);
    for (const sd of [-1, 1]) of.add(new THREE.PlaneGeometry(10, 3).rotateY(-sd * Math.PI / 2).translate(ox + sd * 4, 1.5, 0), M.officeWall);
    of.add(new THREE.PlaneGeometry(8, 3).rotateY(Math.PI).translate(ox, 1.5, 5), M.officeWall);
    of.add(B(ox - 1.4, 0.72, -1.6, ox + 1.4, 0.8, -0.4), M.darkWood);
    for (const x of [-1.3, 1.2]) of.add(B(ox + x, 0, -1.55, ox + x + 0.1, 0.72, -0.45), M.darkWood);
    for (const x of [-3.2, 2.2]) { of.add(B(ox + x, 0, -3.9, ox + x + 1, 2.2, -3.5), M.wood);
      for (let y = 0.5; y < 2.2; y += 0.55) of.add(B(ox + x + 0.05, y, -3.85, ox + x + 0.95, y + 0.35, -3.6), y % 1 > 0.5 ? M.carRed : M.carBlue); }
    of.add(B(ox + 0.8, 0.8, -1.3, ox + 1.0, 0.82, -1.1), M.metal); of.add(B(ox + 0.88, 0.82, -1.22, ox + 0.92, 1.25, -1.18), M.metal);
    of.build(R);
    const ofw = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4).translate(ox - 0.6, 1.8, -3.98), winBlue); R.add(ofw);
    this.glows.push({ pos: [ox + 0.9, 1.3, -1.0], s: 2.2, col: "rgba(255,200,120,0.7)", set: "office" });
    this.glows.push({ pos: [ox - 0.6, 1.8, -3.7], s: 2.6, col: "rgba(140,170,255,0.3)", set: "office" });

    // ================= hall =================
    const h = new Batch(), hx = HX;
    h.add(new THREE.PlaneGeometry(16, 18).rotateX(-Math.PI / 2).translate(hx, 0, 0), M.marble);
    h.add(B(hx - 1.2, 0, -8.9, hx + 1.2, 0.03, 8.9), M.carpet);
    h.add(new THREE.PlaneGeometry(16, 18).rotateX(Math.PI / 2).translate(hx, 9, 0), M.ceil);
    h.add(new THREE.PlaneGeometry(16, 9).translate(hx, 4.5, -9), M.redWall);
    h.add(new THREE.PlaneGeometry(16, 9).rotateY(Math.PI).translate(hx, 4.5, 9), M.redWall);
    h.add(new THREE.PlaneGeometry(18, 9).rotateY(Math.PI / 2).translate(hx - 8, 4.5, 0), M.redWall);
    h.add(new THREE.PlaneGeometry(18, 9).rotateY(-Math.PI / 2).translate(hx + 8, 4.5, 0), M.redWall);
    h.add(B(hx - 8, 0, -9, hx + 8, 1.2, -8.92), M.wainscot); h.add(B(hx - 8, 0, -9, hx - 7.92, 1.2, 9), M.wainscot); h.add(B(hx + 7.92, 0, -9, hx + 8, 1.2, 9), M.wainscot);
    // balcony + two staircases + columns
    h.add(B(hx - 8, 4.2, -9, hx + 8, 4.5, -6.2), M.darkWood);
    h.add(B(hx - 8, 4.5, -6.3, hx + 8, 5.4, -6.2), M.wood);
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 14; k++) {
        const z0 = -0.6 - k * 0.4, y1 = (k + 1) * 0.3;
        h.add(B(hx + sd * 5.2 - 1.2, 0, z0 - 0.4, hx + sd * 5.2 + 1.2, y1, z0), M.darkWood);
      }
      h.add(B(hx + sd * 5.2 - 1.2, 0.3, -1.0, hx + sd * 5.2 - 1.1, 1.3, -0.9), M.wood);
      for (const x of [3.2, 7.2]) h.add(cyl(0.22, 0.22, 4.2, 14).translate(hx + sd * x, 0, -6.4), M.trim);
    }
    for (const x of [-2, 2]) h.add(B(hx + x - 0.8, 0, -8.95, hx + x + 0.8, 2.8, -8.88), M.darkWood);
    h.add(B(hx - 0.06, 6.6, -1.06, hx + 0.06, 9, -0.94), M.metal);
    h.add(cyl(0.9, 0.5, 0.35, 16).translate(hx, 6.3, -1), M.metal);
    h.build(R);
    this.glows.push({ pos: [hx, 6.4, -1], s: 5, col: "rgba(255,200,120,0.85)", set: "hall" });
    for (const sd of [-1, 1]) this.glows.push({ pos: [hx + sd * 7.6, 3, 2], s: 2.2, col: "rgba(255,180,100,0.7)", set: "hall" });

    // ================= corridor =================
    const c = new Batch(), cx = CX;
    c.add(new THREE.PlaneGeometry(3.2, 30).rotateX(-Math.PI / 2).translate(cx, 0, -10), M.planks);
    c.add(B(cx - 0.5, 0, -24, cx + 0.5, 0.03, 4), M.carpet);
    c.add(new THREE.PlaneGeometry(3.2, 30).rotateX(Math.PI / 2).translate(cx, 3.2, -10), M.ceil);
    c.add(new THREE.PlaneGeometry(30, 3.2).rotateY(Math.PI / 2).translate(cx - 1.6, 1.6, -10), M.corrWall);
    c.add(new THREE.PlaneGeometry(30, 3.2).rotateY(-Math.PI / 2).translate(cx + 1.6, 1.6, -10), M.corrWall);
    c.add(new THREE.PlaneGeometry(3.2, 3.2).translate(cx, 1.6, -25), M.corrWall);
    c.add(new THREE.PlaneGeometry(3.2, 3.2).rotateY(Math.PI).translate(cx, 1.6, 5), M.corrWall);
    for (const sd of [-1, 1]) c.add(B(sd < 0 ? cx - 1.6 : cx + 1.55, 0, -25, sd < 0 ? cx - 1.55 : cx + 1.6, 0.9, 5), M.wainscot);
    for (const z of [-1.2, -8, -15, -21]) { // doors on the right wall
      c.add(B(cx + 1.5, 0, z - 0.6, cx + 1.58, 2.3, z + 0.6), M.darkWood);
      c.add(B(cx + 1.45, 1.0, z + 0.38, cx + 1.5, 1.1, z + 0.48), M.metal);
    }
    for (const z of [2, -5, -12, -19]) { // windows on the left wall (moonlight)
      const g = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6).rotateY(Math.PI / 2).translate(cx - 1.56, 1.85, z), winBlue); R.add(g);
      c.add(B(cx - 1.55, 1.0, z - 0.8, cx - 1.45, 1.08, z + 0.8), M.trim);
      c.add(B(cx - 1.55, 1.82, z - 0.72, cx - 1.5, 1.88, z + 0.72), M.darkWood); c.add(B(cx - 1.55, 1.05, z - 0.03, cx - 1.5, 2.65, z + 0.03), M.darkWood);
      this.glows.push({ pos: [cx - 1.3, 1.85, z], s: 1.6, col: "rgba(140,170,255,0.3)", set: "corr" });
    }
    // the body on the floor and the blood
        c.build(R);
    this.glows.push({ pos: [cx, 2.9, -6], s: 2.2, col: "rgba(255,200,120,0.5)", set: "corr" });

    // ================= lab =================
    const l = new Batch(), lx = LX;
    l.add(new THREE.PlaneGeometry(16, 24).rotateX(-Math.PI / 2).translate(lx, 0, -1), M.labFloor);
    l.add(new THREE.PlaneGeometry(16, 24).rotateX(Math.PI / 2).translate(lx, 5, -1), M.labWall);
    l.add(new THREE.PlaneGeometry(16, 5).translate(lx, 2.5, -13), M.labWall);
    l.add(new THREE.PlaneGeometry(16, 5).rotateY(Math.PI).translate(lx, 2.5, 11), M.labWall);
    l.add(new THREE.PlaneGeometry(24, 5).rotateY(Math.PI / 2).translate(lx - 8, 2.5, -1), M.labWall);
    l.add(new THREE.PlaneGeometry(24, 5).rotateY(-Math.PI / 2).translate(lx + 8, 2.5, -1), M.labWall);
    for (let k = 0; k < 4; k++) l.add(new THREE.CylinderGeometry(0.25, 0.25, 16, 12).rotateZ(Math.PI / 2).translate(lx, 3.6 + k * 0.32, -12.6), M.pipe);
    for (const x of [-6.2, 6.2]) for (let z = 6; z >= -6; z -= 3) {
      l.add(cyl(0.62, 0.62, 0.35).translate(lx + x, 0, z), M.labDark);
      l.add(cyl(0.6, 0.6, 0.22).translate(lx + x, 2.55, z), M.labDark);
      const liq = new THREE.Mesh(cyl(0.44, 0.44, 2.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.1, 0.5), transparent: true, opacity: 0.55, depthWrite: false }));
      liq.position.set(lx + x, 0.35, z); liq.layers.set(NOINK); R.add(liq);
      const glass = new THREE.Mesh(cyl(0.5, 0.5, 2.2), new THREE.MeshBasicMaterial({ color: "#d8fff0", transparent: true, opacity: 0.18, depthWrite: false }));
      glass.position.set(lx + x, 0.35, z); glass.layers.set(NOINK); R.add(glass);
      this.glows.push({ pos: [lx + x * 0.92, 1.4, z], s: 2.2, col: "rgba(110,255,150,0.55)", set: "lab" });
    }
    for (const x of [-3.6, 3.6]) { // consoles with screens
      l.add(B(lx + x - 0.9, 0, -4.6, lx + x + 0.9, 1.0, -3.8), M.labDark);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.55).rotateX(-0.5).translate(lx + x, 1.18, -3.95), screen); R.add(sc);
    }
    for (let z = 8; z >= -10; z -= 4.5) { const pnl = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.6).rotateX(Math.PI / 2).translate(lx, 4.98, z), panel); pnl.layers.set(NOINK); R.add(pnl); }
    // the big tank
    l.add(cyl(1.75, 1.75, 0.4).translate(lx, 0, -9.4), M.labDark);
    l.add(cyl(1.7, 1.7, 0.3).translate(lx, 4.2, -9.4), M.labDark);
    for (let k = 0; k < 4; k++) l.add(cyl(0.08, 0.08, 4.2).translate(lx + 1.62 * Math.cos(k * 1.57 + 0.78), 0, -9.4 + 1.62 * Math.sin(k * 1.57 + 0.78)), M.labDark);
    l.build(R);
    const tLiq = new THREE.Mesh(cyl(1.5, 1.5, 3.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.85, 1.2), transparent: true, opacity: 0.35, depthWrite: false }));
    const tGlass = new THREE.Mesh(cyl(1.6, 1.6, 3.8), new THREE.MeshBasicMaterial({ color: "#e0fff4", transparent: true, opacity: 0.16, depthWrite: false }));
    for (const m of [tLiq, tGlass]) { m.position.set(lx, 0.4, -9.4); m.layers.set(NOINK); m.renderOrder = 2; R.add(m); this.tank.push(m); }
    this.glows.push({ pos: [lx, 2.2, -8.0], s: 4.5, col: "rgba(110,255,170,0.45)", set: "lab" });


    // ================= the speech hall: stage, podium, two plain flags (no emblem), a red curtain =================
    const sp = new Batch(), curtain = lam("re6curtain", () => ({ color: "#7a1a24" })), flagA = lam("re6flagA", () => ({ map: rep(checker("re6flag", "#2a3a6a", "#e8e4dc", 2), 1, 3) }));
    sp.add(B(HX - 5, 0, -6.4, HX + 5, 0.45, -2.8), M.darkWood);
    sp.add(B(HX - 5, 0.45, -6.4, HX + 5, 0.48, -2.8), M.carpet);
    sp.add(B(HX - 0.42, 0.48, -3.5, HX + 0.42, 1.12, -3.05), M.wood); // podium (Benford stands behind it, z -3.9)
    sp.add(B(HX - 0.48, 1.08, -3.56, HX + 0.48, 1.16, -3.0), M.darkWood);
    for (const sd of [-1, 1]) {
      sp.add(cyl(0.04, 0.04, 3.2, 8).translate(HX + sd * 2.6, 0.48, -5.6), M.metal);
      sp.add(new THREE.PlaneGeometry(1.1, 1.6).translate(HX + sd * 2.6 + 0.58, 2.8, -5.6), flagA);
    }
    for (let k = 0; k < 9; k++) sp.add(B(HX - 6 + k * 1.34, 0.48, -8.85 + (k % 2) * 0.12, HX - 4.7 + k * 1.34, 7.5, -8.7 + (k % 2) * 0.12), curtain);
    sp.build(R);
    for (const sd of [-1, 0, 1]) this.glows.push({ pos: [HX + sd * 2.2, 4.6, -4.4], s: 3.2, col: "rgba(255,226,170,0.55)", set: "hall" });
    // the friend shot is filmed through the half-open hall door (frame inside the frame)
    const km: Mat = (k, p) => lam(k, () => p);
    const pid = SHOTS.find((x) => x.crowd === "friend")!, kd = new Batch();
    moldura(kd, km, "porta", baseCam(pid.id, pid.a), 0.3); this.frame(kd, "friend");

    // ================= kit sets (comum/kitcenarios + kitcidade) =================
    const kits: [string, (b: Add, m: Mat, o: V3) => Montado, number, string][] = [
      ["city", ruaChuva, TOX, "ruaChuva"], ["china", ruaNeon, CNX, "ruaNeon"], ["snow", cabanaNeve, NVX, "cabanaNeve"],
      ["roof", terraco, TRX, "terraco"], ["cross", cruzamento, CRX, "cruzamento"],
    ];
    for (const [set, fn, x, nome] of kits) {
      const kb = new Batch(), r = fn(kb, km, [x, 0, 0]);
      kb.build(R);
      for (const g of r.glows) this.glows.push({ ...g, set });
      // what moves: no traffic or strollers in the infected city, only the rain
      const mv = (r.movem ?? []).filter((m) => set !== "city" || (m.tipo !== "carro" && m.tipo !== "pessoa"));
      if (mv.length) { const L2 = (LUZ_TODOS as Record<string, { cor: string; forca: number }>)[nome]; const mo = montaMoveis(mv, L2?.cor, L2?.forca, !!r.molhado); R.add(mo.grupo); this.moveis.push({ set, mo }); }
    }
    // Tall Oaks burns: two wrecked cars on fire in the rain
    const wb = new Batch(), wreck = lam("re6wreck", () => ({ color: "#2a2426" }));
    for (const [x, z, yaw] of [[1.8, -7, 0.4], [-1.2, -16, -0.3]] as V3[]) {
      const m = new THREE.Matrix4().makeRotationY(yaw).premultiply(at(TOX + x, 0, z));
      wb.add(B(-0.9, 0.25, -2.0, 0.9, 1.0, 2.0), wreck, m); wb.add(B(-0.8, 1.0, -0.9, 0.8, 1.5, 1.0), wreck, m);
      this.fires.push({ pos: [TOX + x, 1.6, z], s: 3.6, set: "city" });
    }
    wb.build(R);
    for (const [x, z] of [[-3.4, -4], [2.8, -2.4], [3.6, 3.2]] as [number, number][]) this.fires.push({ pos: [TRX + x, 1.0, z], s: 2.8, set: "roof" });


    // ---- the mansion window on the hall's +x wall (night outside); broken after the crash ----
    const wf = new Batch();
    wf.add(B(HX + 7.85, 0.9, 0.9, HX + 7.98, 1.05, 3.9), M.darkWood); wf.add(B(HX + 7.85, 4.25, 0.9, HX + 7.98, 4.4, 3.9), M.darkWood);
    for (const z of [0.9, 3.75]) wf.add(B(HX + 7.85, 0.9, z, HX + 7.98, 4.4, z + 0.15), M.darkWood);
    wf.build(R);
    const wNight = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 3.2).rotateY(-Math.PI / 2).translate(HX + 7.97, 2.65, 2.4), glowBasic([0.22, 0.3, 0.55])); R.add(wNight);
    this.pane = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 3.2).rotateY(-Math.PI / 2).translate(HX + 7.95, 2.65, 2.4), new THREE.MeshBasicMaterial({ color: "#a8c0e8", transparent: true, opacity: 0.35, depthWrite: false }));
    this.pane.layers.set(NOINK); R.add(this.pane);
    // the hall door, seen from the corridor: the Spencer shot is filmed through it (frame within the frame)
    {
      const dx = HX + 0.35, dz = 3.25, w = 0.95, h = 2.25, wood = M.darkWood, wall = lam("re5doorwall", () => ({ color: "#4a2a30" }));
      const bx = (x0: number, y0: number, x1: number, y1: number, m: THREE.Material) => { const g = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.12), m); g.position.set((x0 + x1) / 2, (y0 + y1) / 2, dz); this.doorway.add(g); };
      bx(dx - w / 2 - 0.16, 0, dx - w / 2, h + 0.16, wood); bx(dx + w / 2, 0, dx + w / 2 + 0.16, h + 0.16, wood); bx(dx - w / 2 - 0.16, h, dx + w / 2 + 0.16, h + 0.16, wood);
      bx(dx - 4, 0, dx - w / 2 - 0.16, 6, wall); bx(dx + w / 2 + 0.16, 0, dx + 4, 6, wall); bx(dx - w / 2 - 0.16, h + 0.16, dx + w / 2 + 0.16, 6, wall);
      R.add(this.doorway);
    }
    this.glows.push({ pos: [HX + 7.4, 2.65, 2.4], s: 3.5, col: "rgba(140,170,255,0.35)", set: "hall" });

  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s: ShotDef = SHOTS[id - 1], L: LightPreset = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.08; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light];
    const dawn = !!s.dawn, set0 = setOf(s);
    const dir = s.inside ? V(0.4, 0.8, 0.45).normalize() : dawn ? V(-0.6, 0.3, 0.75).normalize() : V(0.55, 0.78, -0.3).normalize();
    this.sun.castShadow = !s.inside;
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(dawn ? "#ffc89a" : L.sunCol); this.sun.intensity = L.sunI;
    const Rr = s.inside ? 14 : 70;
    this.sun.position.copy(focus).addScaledVector(dir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 500; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    const fl = flashAt(f), al = alarmAt(f);
    const tint: C3 = tintAt(s, f / FPS);
    const tw: C3 = [tint[0] * (1 + 0.35 * al), tint[1] * (1 - 0.25 * al), tint[2] * (1 - 0.25 * al)];
    const lit: C3 = dawn ? [1.35, 1.02, 0.86] : L.lit, shd: C3 = dawn ? [0.42, 0.36, 0.56] : L.shade;
    TONE.uLitCol.value.set(lit[0] * tw[0] + fl * 1.4, lit[1] * tw[1] + fl * 1.2, lit[2] * tw[2] + fl * 0.9);
    TONE.uShadeCol.value.set(shd[0] * tw[0] + fl * 0.7, shd[1] * tw[1] + fl * 0.6, shd[2] * tw[2] + fl * 0.4);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    const ct: C3 = dawn ? [1.0, 0.88, 0.8] : L.charTint;
    CHAR.uCharTint.value.set(ct[0] * tw[0] + fl, ct[1] * tw[1] + fl, ct[2] * tw[2] + fl); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    const skyC = dawn ? ["#f2b48a", "#e39a86", "#a6809e", "#56609a", "#2c3470"] : K.sky.c;
    skyC.forEach((hx, i) => { untone(hx, su["c" + i].value); (su["c" + i].value as THREE.Color).lerp(this.col.setRGB(1.0, 0.8, 0.6), fl * 0.6); });
    su.stars.value = dawn ? 0 : 1;
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(dawn ? "#c89a96" : L.fog, this.fog.color);
    this.fog.near = dawn ? 60 : L.fogNear; this.fog.far = dawn ? 520 : L.fogFar;
    if (set0 === "city" || set0 === "china") { this.fog.near = 22; this.fog.far = 110; }
    if (set0 === "snow") { untone(dawn ? "#d8b8c8" : "#6a6a98", this.fog.color); this.fog.near = 18; this.fog.far = 90; }
    if (set0 === "roof") { untone("#3a2030", this.fog.color); this.fog.near = 25; this.fog.far = 120; }
    if (set0 === "cross") { this.fog.near = 40; this.fog.far = 200; }
    scene.fog = this.fog; scene.background = null;
    const moonDir = V(-0.25, 0.32, 1).normalize();
    this.moon.visible = !s.inside && !dawn && set0 !== "city";
    if (set0 === "city") su.stars.value = 0;
    this.moon.position.copy(cam.position).addScaledVector(moonDir, 900);
    this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.6)));
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);

    // helicopter
    const H = heliAt(f);
    this.heli.visible = H.vis;
    this.heli.position.set(...H.pos); this.heli.rotation.set(H.pitch, H.yaw, H.roll, "YXZ");
    this.rotor.rotation.y = H.rotor; this.tailRotor.rotation.x = H.rotor * 1.7;
    const CR = carAt(f);
    this.carG.visible = CR.vis; this.carG.position.set(...CR.pos); this.carG.rotation.y = CR.yaw;
    const J = jetAt(f);
    this.jet.visible = J.vis; this.jet.position.set(...J.pos); this.jet.rotation.set(0, J.yaw, J.roll, "YXZ");
    this.bell.rotation.x = bellAt(f); this.bell.visible = false;
    const BO = boulderAt(f);
    this.boulder.visible = BO.vis; this.boulder.position.set(...BO.pos); this.boulder.rotation.set(BO.rot * 0.4, 0, -BO.rot);
    if (this.pane) this.pane.visible = true;
    this.doorway.visible = false;
    for (const fr of this.frames) fr.g.visible = fr.crowd === s.crowd;
    for (const m of this.moveis) { m.mo.grupo.visible = m.set === set0; if (m.mo.grupo.visible) m.mo.atualiza(t, cam); }
    const TK = truckAt(f);
    this.truckG.visible = TK.vis; this.truckG.position.set(...TK.pos); this.truckG.rotation.y = TK.yaw;
    this.tunnel.position.z = tunnelAt(f);
    // the tank breaks when the creature wakes up
    const broken = tankBroken(f);
    for (const m of this.tank) m.visible = !broken;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: dir });
    const set = setOf(s);
    for (const g of this.glows) {
      if (g.set !== set) continue;
      if (broken && g.pos[2] === -8.0) continue;
      st.fx.push({ key: `glow|${g.col}`, cw: 256, ch: 256, draw: glowDraw(g.col), x: g.pos[0], y: g.pos[1], z: g.pos[2], w: g.s, h: g.s, soft: true } as FxPlace);
    }
    if (set === "hall" && al > 0) st.fx.push({ key: "glow|alarm", cw: 256, ch: 256, draw: glowDraw("rgba(255,40,30,0.7)"), x: HX, y: 5.6, z: -2, w: 12, h: 12, soft: true, op: al * 0.5 } as FxPlace);
    const fire = (x: number, y: number, z: number, w: number, op = 1) =>
      st.fx.push({ key: "glow|fire", cw: 256, ch: 256, draw: glowDraw("rgba(255,140,40,0.9)"), x, y, z, w, h: w, soft: true, op } as FxPlace);
    // fires flicker (two sizes alternating fast, like a drawn flame)
    for (const fz of this.fires) if (fz.set === set) fire(fz.pos[0], fz.pos[1], fz.pos[2], fz.s * (0.9 + 0.12 * Math.sin(t * 17 + fz.pos[2])), s.crowd === "night" && t > 57.4 ? 0.45 : 0.85);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++);
      const [w, hgt, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, hgt, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * (p.sx ?? 1), sc2, sc2);
      a.mesh.castShadow = false;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(Math.abs(p.w), p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.soft.opacity = (p as FxPlace & { op?: number }).op ?? 1;
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      e2.mesh.renderOrder = p.soft ? 3 : 0;
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}
export type { V3 };

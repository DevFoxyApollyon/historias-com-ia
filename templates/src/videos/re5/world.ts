// Resident Evil 4 world: a Spanish-style village at dusk with its church and bell, the forest road, a castle on a cliff,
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
import { SEA as SEA_Y } from "./story";
import { FPS, SHOTS, camAt, ShotDef, V3, flashAt, alarmAt, heliAt, tankBroken, truckAt, tunnelAt, bellAt, carAt, jetAt, boulderAt, tintAt, HX, CX, LX, TX, RX, KX, OX, CHX, IX, VX, VOX, BELL, CASTLE, BOOM, CRASH, C3 } from "./story";
import { fxPuff } from "./toon";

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
  hook: "lab", manor: "village", cliff: "village", spencer: "hall", fast: "hall", window: "hall", dead: "hall",
  africa: "village", sheva: "village", majini: "village", facts: "village", lesson: "village", end: "village",
  photo: "office", duo: "office", wesker: "lab", uroboros: "lab", jill: "lab", free: "lab", escape: "corr", heli: "island",
  volcano: "volcano", rescue: "volcano", punch: "volcano",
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

    // ---- Leon's car: a dark 4x4, nose toward -z (posed per frame) ----
    const carB = new Batch(), carM = lam("re4car", () => ({ color: "#3e4a40" }));
    carB.add(B(-0.95, 0.35, -2.3, 0.95, 1.15, 2.3), carM);
    carB.add(B(-0.88, 1.15, -1.1, 0.88, 1.85, 1.9), carM);
    carB.add(B(-0.9, 1.22, -1.0, 0.9, 1.78, 1.8), M.winDark);
    carB.add(B(-0.96, 0.6, -2.32, 0.96, 0.8, -2.28), M.metal);
    for (const [dx, dz] of [[-0.9, -1.45], [0.9, -1.45], [-0.9, 1.45], [0.9, 1.45]]) carB.add(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16).rotateZ(Math.PI / 2).translate(dx, 0.38, dz), M.tire);
    carB.build(this.carG); R.add(this.carG);
    // ---- the jet ski: white and blue hull, dark seat, nose toward -z ----
    const jb = new Batch(), jw = lam("re4jetw", () => ({ color: "#e4e6ea" })), jbl = lam("re4jetb", () => ({ color: "#2a5aa8" }));
    jb.add(B(-0.5, 0, -1.2, 0.5, 0.42, 1.3), jw);
    jb.add(new THREE.ConeGeometry(0.5, 0.9, 4, 1).rotateY(Math.PI / 4).scale(1, 0.6, 1).rotateX(-Math.PI / 2).translate(0, 0.21, -1.65), jw);
    jb.add(B(-0.52, 0.12, -1.2, 0.52, 0.24, 1.3), jbl);
    jb.add(B(-0.26, 0.42, -0.6, 0.26, 0.66, 1.0), M.labDark);
    jb.add(B(-0.06, 0.42, -0.95, 0.06, 0.95, -0.8), M.metal); jb.add(B(-0.42, 0.9, -0.92, 0.42, 0.96, -0.84), M.metal);
    jb.build(this.jet); R.add(this.jet);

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
    of.add(B(ox - 0.5, 0.8, -1.4, ox + 0.3, 1.25, -1.0), M.labDark);
    of.build(R);
    const ofw = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4).translate(ox - 0.6, 1.8, -3.98), winBlue); R.add(ofw);
    const sc2 = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.38).translate(ox - 0.1, 1.04, -0.98), screen); R.add(sc2);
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


    // ================= prison island (x -800): rock in a dark ocean, the prison block, walls, a guard tower =================
    const water = lam("cvwater", () => ({ color: "#1c3150" })), rock = lam("cvrock", () => ({ map: rep(noisy("cvrock", "#4e4a46", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.2)"], 4000, 5), 8, 2) }));
    const isl = new Batch(), ix = IX;
    isl.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(ix, -4, 0), water); // x -1250..-350: clear of the village ground
    isl.add(cyl(78, 70, 5.7, 40).translate(ix, -6, 0), rock); // top at -0.3, under the yard slab
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.3, r = 70 + 6 * hh(i, 3);
      isl.add(new THREE.ConeGeometry(6 + 5 * hh(i, 4), 8 + 10 * hh(i, 5), 6).translate(ix + Math.cos(a) * r, 0, Math.sin(a) * r), rock); }
    isl.add(B(ix - 30, -0.3, -25, ix + 30, 0, 25), M.concrete);
    isl.add(B(ix - 18, 0, -16, ix + 18, 9, -9), M.concrete);
    isl.add(B(ix - 18.3, 9, -16.3, ix + 18.3, 9.5, -8.7), M.trim);
    for (const sd of [-1, 1]) isl.add(B(ix + sd * 16 - 0.3, 0, -9, ix + sd * 16 + 0.3, 4, 20), M.concrete);
    isl.add(cyl(1.6, 1.4, 14, 12).translate(ix + 14, 0, 16), M.concrete); isl.add(B(ix + 12, 14, 14, ix + 16, 16.5, 18), M.concrete);
    isl.add(new THREE.ConeGeometry(3, 2, 4).rotateY(Math.PI / 4).translate(ix + 14, 17.5, 16), M.roofM);
    for (let x = -15; x <= 15; x += 3) for (const y of [2, 5.5]) {
      isl.add(B(ix + x - 0.6, y, -9.02, ix + x + 0.6, y + 1.6, -8.98), M.winDark);
      for (let k = -0.4; k <= 0.41; k += 0.2) isl.add(B(ix + x + k - 0.03, y, -8.97, ix + x + k + 0.03, y + 1.6, -8.93), M.metal);
    }
    isl.add(B(ix - 1.6, 0, -9.05, ix + 1.6, 3.2, -8.95), M.metal);
    for (let x = -14; x <= 14; x += 4) isl.add(cyl(0.06, 0.06, 4.2, 6).translate(ix + x, 4, 20), M.metal);
    isl.build(R);
    this.glows.push({ pos: [ix + 14, 15.3, 14], s: 6, col: "rgba(255,240,200,0.7)", set: "island" });
    for (let x = -12; x <= 12; x += 8) this.glows.push({ pos: [x + ix, 8.4, -8.6], s: 3, col: "rgba(255,210,150,0.5)", set: "island" });

    // ================= village (x -1600): dirt plaza, stone houses, the church and its bell tower, the road south
    // through the forest, the castle on its cliff to the north-west =================
    const grass = lam("re5sand", () => ({ map: rep(noisy("re5sand", "#a8875a", ["rgba(255,230,180,0.18)", "rgba(80,50,20,0.2)"], 5000, 4), 40, 60) }));
    const mud = lam("re4mud", () => ({ map: rep(noisy("re4mud", "#6e5a42", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.15)"]), 4, 4) }));
    const plaster = lam("re5mudwall", () => ({ map: rep(noisy("re5mudwall", "#b07a4e", ["rgba(255,255,255,0.08)", "rgba(60,40,20,0.12)"], 3000, 5), 2, 2) }));
    const tile = lam("re5tin", () => ({ color: "#8a8478" })), tileD = lam("re5rust", () => ({ color: "#8a5234" }));
    const bark = lam("re4bark", () => ({ color: "#3e2c20" })), leafA = lam("re5leafA", () => ({ color: "#5a6a2e" })), leafB = lam("re5leafB", () => ({ color: "#6e7232" }));
    const cliff = lam("re4cliff", () => ({ map: rep(noisy("re4cliff", "#5a544c", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.2)"], 4000, 5), 8, 3) }));
    const vb = new Batch(), vx = VX;
    vb.add(new THREE.PlaneGeometry(400, 600).rotateX(-Math.PI / 2).translate(vx, 0, 0), grass); // x -1800..-1400
    vb.add(B(vx - 15, 0, -17, vx + 15, 0.03, 14), mud); // the plaza
    vb.add(B(vx - 2.2, 0, 14, vx + 2.2, 0.03, 290), mud); // the road (starts where the plaza ends: no overlap)
    // a ridge-roofed prism: ridge along x, width d along z, height h, base centred at the origin
    const prism = (w: number, d: number, h: number) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]), { depth: w, bevelEnabled: false })
      .rotateY(Math.PI / 2).translate(-w / 2, 0, 0);
    const winLit = glowBasic([2.0, 1.3, 0.6]);
    const house = (cx: number, cz: number, w: number, d: number, h: number, yaw: number, i: number) => {
      const m = new THREE.Matrix4().makeRotationY(yaw).premultiply(at(vx + cx, 0, cz));
      vb.add(B(-w / 2, 0, -d / 2, w / 2, h, d / 2, 3), i % 3 === 0 ? M.stoneW : plaster, m);
      vb.add(B(-w / 2, 0, -d / 2, w / 2, 0.6, d / 2), M.stoneW, new THREE.Matrix4().makeScale(1.0, 1, 1).premultiply(m).multiply(new THREE.Matrix4().makeScale(1.0, 1, 1)));
      vb.add(prism(w + 0.6, d + 0.8, 2.2).translate(0, h, 0), i % 2 ? tile : tileD, m);
      vb.add(B(-0.55, 0, d / 2, 0.55, 2.1, d / 2 + 0.06), M.darkWood, m); // the door, on the +z face
      for (const sx of [-1, 1]) {
        const lit = hh(i * 7 + sx, 3) < 0.45;
        vb.add(B(sx * w * 0.28 - 0.45, 2.6, d / 2, sx * w * 0.28 + 0.45, 3.6, d / 2 + 0.04), M.darkWood, m);
        const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.8), lit ? winLit : M.winDark);
        wm.applyMatrix4(new THREE.Matrix4().makeTranslation(sx * w * 0.28, 3.1, d / 2 + 0.06).premultiply(m)); R.add(wm);
        if (lit) { const pz = new THREE.Vector3(sx * w * 0.28, 3.1, d / 2 + 0.5).applyMatrix4(m); this.glows.push({ pos: [pz.x, pz.y, pz.z], s: 1.6, col: "rgba(255,190,110,0.45)", set: "village" }); }
      }
    };
    // houses round the plaza, doors toward its centre (+z face turned to the plaza)
    const ring: [number, number, number, number, number][] = [[-12, -7, 7, 6, 5], [-13, 4, 6, 7, 4.5], [12.5, -7, 6, 7, 5.5], [13, 5, 7, 6, 4.5],
      [-8, 13, 6, 5, 4], [8, 13, 6, 5, 4.2], [-15, -22, 8, 6, 5], [-24, 0, 6, 7, 4.5], [24, -6, 7, 6, 5], [22, 16, 6, 6, 4], [-21, 18, 6, 6, 4], [16, -24, 6, 6, 4.4]];
    ring.forEach(([x, z, w, d, h], i) => house(x, z, w, d, h, Math.atan2(-x, -z), i));
    // a well in the middle of the plaza, a cart, firewood
    vb.add(cyl(1.0, 1.0, 0.8, 16).translate(vx - 3.5, 0, -4), M.stoneW);
    for (const sx of [-1, 1]) vb.add(B(vx - 3.5 + sx * 0.9 - 0.07, 0.8, -4.07, vx - 3.5 + sx * 0.9 + 0.07, 2.4, -3.93), M.wood);
    vb.add(B(vx - 4.5, 2.4, -4.08, vx - 2.5, 2.52, -3.92), M.wood);
    vb.add(B(vx + 6.5, 0.5, 4, vx + 8.5, 0.9, 6.6), M.wood); for (const dz of [4.3, 6.3]) vb.add(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12).rotateZ(Math.PI / 2).translate(vx + 6.45, 0.5, dz), M.darkWood);
    for (let k = 0; k < 5; k++) vb.add(new THREE.CylinderGeometry(0.14, 0.14, 1.2, 8).rotateZ(Math.PI / 2).translate(vx - 9.5, 0.15 + 0.26 * (k % 3), -12 + 0.3 * k), M.wood);
    // the church: nave with a red-tile roof, its door to the plaza (z -18), the bell tower on its east side
    vb.add(B(vx - 3, 0, -34, vx + 3.8, 8, -18, 4), M.stoneW);
    vb.add(prism(7.4, 17, 3.4).rotateY(Math.PI / 2).translate(vx + 0.4, 8, -26), tile);
    vb.add(B(vx - 1.0, 0, -18, vx + 1.8, 3.6, -17.94), M.darkWood);
    vb.add(B(vx + 3.8, 0, -23, vx + 8.2, 12, -19, 4), M.stoneW);
    vb.add(B(vx + 3.8, 12, -23, vx + 8.2, 12.4, -19), M.trim);
    for (const [dx, dz] of [[3.8, -23], [7.6, -23], [3.8, -19.6], [7.6, -19.6]]) vb.add(B(vx + dx, 12.4, dz, vx + dx + 0.6, 15.6, dz + 0.6), M.stoneW);
    vb.add(B(vx + 3.8, 15.6, -23, vx + 8.2, 16, -19), M.trim);
    vb.add(new THREE.ConeGeometry(3.2, 3.6, 4, 1).rotateY(Math.PI / 4).translate(vx + 6, 17.8, -21), tile);
    vb.add(B(vx + 3.9, 15.2, -21.06, vx + 8.1, 15.32, -20.94), M.darkWood); // the beam the bell hangs from
    // trees: the forest along the road and round the village
    let ti = 0;
    const tree = (x: number, z: number, s: number) => {
      vb.add(cyl(0.22 * s, 0.16 * s, 2.2 * s, 6).translate(x, 0, z), bark);
      vb.add(new THREE.ConeGeometry(1.7 * s, 3.6 * s, 7).translate(x, 2.0 * s + 1.8 * s, z), ti % 2 ? leafA : leafB);
      vb.add(new THREE.ConeGeometry(1.3 * s, 2.8 * s, 7).translate(x, 3.8 * s + 1.4 * s, z), ti % 2 ? leafB : leafA);
      ti++;
    };
    for (let i = 0; i < 260; i++) {
      const z = 26 + 260 * hh(i, 21), sd = hh(i, 22) < 0.5 ? -1 : 1, x = sd * (4.5 + 36 * hh(i, 23) ** 1.4);
      tree(vx + x, z, 1.2 + 1.3 * hh(i, 24));
    }
    for (let i = 0; i < 90; i++) {
      const a = hh(i, 25) * Math.PI * 2, d = 34 + 60 * hh(i, 26), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (z > 0 && Math.abs(x) < 8) continue;
      tree(vx + x, z, 1.4 + 1.4 * hh(i, 27));
    }
    // the castle on its cliff
    const [kx2, , kz2] = CASTLE;
    vb.add(cyl(34, 30, 22, 24).translate(kx2, 0, kz2), cliff);
    vb.add(B(kx2 - 16, 22, kz2 - 10, kx2 + 16, 36, kz2 + 10, 4), M.stoneW);
    for (let x = -16; x < 16; x += 2.4) vb.add(B(kx2 + x, 36, kz2 + 9.4, kx2 + x + 1.2, 37.2, kz2 + 10), M.stoneW);
    for (const [dx, dz, r, hgt] of [[-16, 10, 3.2, 26], [16, 10, 3.2, 24], [-6, -6, 3.8, 34], [10, -8, 2.8, 30]]) {
      vb.add(cyl(r, r, hgt, 16).translate(kx2 + dx, 22, kz2 + dz), M.stoneW);
      vb.add(new THREE.ConeGeometry(r * 1.25, r * 2.2, 16).translate(kx2 + dx, 22 + hgt + r * 1.1, kz2 + dz), M.roofM);
    }
    for (const [dx, dy] of [[-10, 27], [-4, 31], [3, 27], [9, 31]]) {
      const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2).translate(kx2 + dx, dy, kz2 + 10.04), winLit); R.add(w2);
      this.glows.push({ pos: [kx2 + dx, dy, kz2 + 11], s: 4, col: "rgba(255,190,110,0.5)", set: "village" });
    }
    vb.build(R);
    // the bell: hangs from its beam, swings on x (bellAt)
    const bb = new Batch(), bronze = lam("re4bronze", () => ({ color: "#a8823a" }));
    bb.add(cyl(0.95, 0.5, 1.3, 20).translate(0, -1.45, 0), bronze);
    bb.add(cyl(0.98, 0.98, 0.12, 20).translate(0, -1.5, 0), bronze);
    bb.add(B(-0.08, -0.15, -0.08, 0.08, 0, 0.08), M.metal);
    bb.build(this.bell); this.bell.position.set(BELL[0], 15.2, BELL[2]); R.add(this.bell);

    // ================= church inside (x 720): stone nave, pews, the altar, a coloured window =================
    const ch = new Batch(), chx = CHX, flag = lam("re4flag", () => ({ map: rep(checker("re4flag", "#5e5850", "#4e4842", 6), 3, 6) }));
    ch.add(new THREE.PlaneGeometry(10, 22).rotateX(-Math.PI / 2).translate(chx, 0, 0), flag);
    ch.add(new THREE.PlaneGeometry(10, 22).rotateX(Math.PI / 2).translate(chx, 6.5, 0), M.darkWood);
    ch.add(new THREE.PlaneGeometry(10, 6.5).translate(chx, 3.25, -11), M.stoneW);
    ch.add(new THREE.PlaneGeometry(10, 6.5).rotateY(Math.PI).translate(chx, 3.25, 11), M.stoneW);
    for (const sd of [-1, 1]) ch.add(new THREE.PlaneGeometry(22, 6.5).rotateY(-sd * Math.PI / 2).translate(chx + sd * 5, 3.25, 0), M.stoneW);
    for (let z = -3; z <= 7; z += 1.7) for (const sd of [-1, 1]) {
      ch.add(B(chx + sd * 1.1, 0.42, z, chx + sd * 3.9, 0.5, z + 0.6), M.wood);
      ch.add(B(chx + sd * 1.1, 0.5, z + 0.5, chx + sd * 3.9, 1.05, z + 0.6), M.wood);
      for (const ex of [1.15, 3.8]) ch.add(B(chx + sd * ex - 0.05, 0, z, chx + sd * ex + 0.05, 0.42, z + 0.6), M.darkWood);
    }
    ch.add(B(chx - 3, 0, -11, chx + 3, 0.45, -7), M.stoneW);
    ch.add(B(chx - 1.4, 0.45, -8.6, chx + 1.4, 1.5, -7.8), M.carpet);
    for (const sd of [-1, 1]) { ch.add(cyl(0.05, 0.05, 1.6, 8).translate(chx + sd * 2.2, 0.45, -8.2), M.metal); this.glows.push({ pos: [chx + sd * 2.2, 2.2, -8.2], s: 1.2, col: "rgba(255,200,120,0.8)", set: "church" }); }
    // the side door Ashley is locked behind: a dark frame and a heavy bar
    ch.add(B(chx - 4.98, 0, -2.2, chx - 4.9, 2.6, 0.2), M.darkWood);
    ch.build(R);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6).translate(chx, 3.6, -10.97), glowBasic([1.4, 0.5, 1.6])); R.add(win);
    this.glows.push({ pos: [chx, 3.6, -10.5], s: 5, col: "rgba(200,90,255,0.45)", set: "church" });
    for (const z of [-4, 4]) this.glows.push({ pos: [chx, 5.6, z], s: 3.5, col: "rgba(255,190,110,0.4)", set: "church" });

    // ---- BSAA helicopter (nose toward +z, origin on the ground under its centre) ----
    const hb = new Batch();
    hb.add(B(-0.9, 0.55, -1.6, 0.9, 2.1, 1.7), M.heliBody);
    hb.add(B(-0.92, 1.0, -1.62, 0.92, 1.2, 1.72), M.heliStripe);
    hb.add(B(-0.8, 1.15, 1.7, 0.8, 2.0, 2.3), M.heliGlass);
    hb.add(B(-0.25, 1.3, -6.2, 0.25, 1.75, -1.6), M.heliBody);
    hb.add(B(-0.06, 1.5, -6.4, 0.06, 2.9, -5.7), M.heliBody);
    for (const x of [-0.85, 0.75]) { hb.add(B(x, 0, -1.4, x + 0.1, 0.08, 1.9), M.metal); hb.add(B(x + 0.02, 0.05, 0.9, x + 0.08, 0.6, 1.0), M.metal); hb.add(B(x + 0.02, 0.05, -1.0, x + 0.08, 0.6, -0.9), M.metal); }
    hb.add(cyl(0.14, 0.14, 0.4, 10).translate(0, 2.1, 0), M.metal);
    hb.build(this.heli);
    const rb = new Batch();
    rb.add(B(-4.8, 0, -0.14, 4.8, 0.05, 0.14), M.metal); rb.add(B(-0.14, 0, -4.8, 0.14, 0.05, 4.8), M.metal);
    rb.build(this.rotor); this.rotor.position.set(0, 2.5, 0); this.heli.add(this.rotor);
    const tb2 = new Batch(); tb2.add(B(-0.03, -0.7, -0.08, 0.03, 0.7, 0.08), M.metal); tb2.build(this.tailRotor);
    this.tailRotor.position.set(0.12, 2.3, -6.1); this.heli.add(this.tailRotor);
    R.add(this.heli);
    // a helipad on the island yard (a thin slab above the concrete: no coplanar faces)
    R.add(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.04, 40).translate(IX + 3, 0.02, -2), M.pad));

    // ================= volcano (x -2300): a rock ledge over a lava lake inside a crater =================
    const vo = new Batch(), vox = VOX, rockV = lam("re5rock", () => ({ map: rep(noisy("re5rock", "#3a2e2a", ["rgba(255,140,60,0.06)", "rgba(0,0,0,0.25)"], 4000, 5), 6, 3) }));
    const crater = new THREE.CylinderGeometry(70, 46, 90, 40, 1, true).translate(vox, 36, -20);
    crater.scale(1, 1, 1); vo.add(crater, rockV);
    vo.add(B(vox - 9, -7, -6, vox + 9, 0, 9, 3), rockV); // the ledge (top y 0)
    for (let i = 0; i < 26; i++) { const a = hh(i, 41) * Math.PI * 2, d = 14 + 30 * hh(i, 42), x = vox + Math.cos(a) * d, z = -20 + Math.sin(a) * d;
      if (z > -8) continue; vo.add(new THREE.ConeGeometry(2 + 4 * hh(i, 43), 6 + 10 * hh(i, 44), 6).translate(x, -6, z), rockV); }
    vo.build(R);
    const crMesh = R.children[R.children.length - 1] as THREE.Mesh; if (crMesh?.material) ((crMesh.material as THREE.Material).side = THREE.DoubleSide);
    const lava = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2).translate(vox, -6, -20), glowBasic([1.55, 0.5, 0.1]));
    lava.layers.set(NOINK); R.add(lava);
    for (const [x, z] of [[-6, -14], [8, -18], [0, -26], [-14, -22], [14, -10]]) this.glows.push({ pos: [vox + x, -4.5, z], s: 10, col: "rgba(255,120,30,0.5)", set: "volcano" });
    // the boulder (posed per frame)
    const bo = new Batch(); bo.add(new THREE.IcosahedronGeometry(2.1, 1), rockV); bo.build(this.boulder); R.add(this.boulder);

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
    if (set0 === "city" && !dawn) { this.fog.near = 40; this.fog.far = 320; }
    if (set0 === "island") { this.fog.near = 60; this.fog.far = 520; }
    if (set0 === "village") { this.fog.near = dawn ? 45 : 60; this.fog.far = dawn ? 420 : 480; }
    if (set0 === "tunnel") { this.fog.near = 20; this.fog.far = 160; }
    if (set0 === "volcano") { untone("#4a1c10", this.fog.color); this.fog.near = 30; this.fog.far = 160; }
    scene.fog = this.fog; scene.background = null;
    const moonDir = V(-0.25, 0.32, 1).normalize();
    this.moon.visible = !s.inside && !dawn && set0 !== "volcano" && s.crowd !== "manor" && s.crowd !== "cliff";
    if (set0 === "volcano" || s.crowd === "manor" || s.crowd === "cliff") su.stars.value = 0;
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
    if (this.pane) this.pane.visible = f < Math.round(CRASH * FPS);
    this.doorway.visible = s.crowd === "spencer";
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
    if (set === "lab" && al > 0) st.fx.push({ key: "glow|alarm", cw: 256, ch: 256, draw: glowDraw("rgba(255,40,30,0.7)"), x: LX, y: 4.6, z: -2, w: 9, h: 9, soft: true, op: al * 0.6 } as FxPlace);
    const fire = (x: number, y: number, z: number, w: number, op = 1) =>
      st.fx.push({ key: "glow|fire", cw: 256, ch: 256, draw: glowDraw("rgba(255,140,40,0.9)"), x, y, z, w, h: w, soft: true, op } as FxPlace);
    const fstart = (c: string) => SHOTS.find((x) => x.crowd === c)!.a;
    if (set === "volcano") for (const [x, y, z] of [[VOX - 10, -3, -16], [VOX + 9, -3, -22], [VOX - 2, -3, -30]] as V3[]) fire(x, y, z, 14, 0.7);
    void fstart;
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

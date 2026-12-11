// The Last of Us Part II world (from videos/tlou, plus rainy Seattle at -800, the farm at -1600 and the beach at 1400): the ruined corridor (260), the hospital room (320), the Boston quarantine warehouse (800), the kit sets on +x:
// the snowy town (cabanaNeve, 1200), the game room (quartoGamer, 1600), and the road through ruins and pines (-400, night or dawn).
// Original designs, no game art or logos.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, addVeg, VegKind } from "./build";
import { ctex, rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, FxPlace, stage } from "./cast";
import { Pen } from "./toon";
import { FPS, SHOTS, camAt, baseCam, ShotDef, V3, flashAt, alarmAt, heliAt, tankBroken, truckAt, tunnelAt, bellAt, carAt, jetAt, boulderAt, tintAt, carouselAt, HX, CX, LX, DX, KX, QX, FX, WX, GX, TX, IX, VX, MX, SX, BTX, DY, SEA_Y, ISLAND, C3, HPX, STX, NX, WRECK, PAD, RUX, FLX, LBX, GMX, T, S } from "./story";
import type { Add, Mat, Montado } from "../comum/kitcenarios";
import { quartoGamer, ruaChuva, LUZ_TODOS } from "../comum/kitcidade";
import { florestaMorta } from "../comum/kitsombrio";
import { laboratorio } from "../comum/kitepocas";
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
  paper: "dining", reporter: "rua", erased: "rua", bar: "rua", virus: "rua", zoo: "road", fire: "road", metro: "station", forest: "forest",
  hospital: "trailer", wife: "trailer", marvin: "corr", linda: "lab", missile: "pad", y2004: "gamer", only: "pad", echo: "dining",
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
  private carousel = new THREE.Group(); private carG = new THREE.Group(); private jet = new THREE.Group(); private bell = new THREE.Group();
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

    // ---- helicopter (nose toward +z, origin on the ground under its centre) ----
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
    // ---- Ethan's car (a plain old sedan) ----
    const cb = new Batch(), carM = lam("re7car", () => ({ color: "#4a5a6a" }));
    cb.add(B(-0.9, 0.3, -2.1, 0.9, 0.95, 2.1), carM); cb.add(B(-0.82, 0.95, -1.1, 0.82, 1.45, 0.9), carM);
    cb.add(B(-0.84, 1.0, -1.0, 0.84, 1.4, 0.8), M.heliGlass);
    for (const x of [-0.92, 0.82]) for (const z of [-1.4, 1.3]) cb.add(cyl(0.34, 0.34, 0.1, 12).rotateZ(Math.PI / 2).translate(x + 0.05, 0.34, z), M.tire);
    cb.build(this.carG); R.add(this.carG);

    // rotting wallpaper, mouldy wood
    const wallpaper = lam("re7wallpaper", () => ({ map: rep(noisy("re7paper", "#6a5a3e", ["rgba(40,50,20,0.25)", "rgba(255,240,200,0.08)"], 5000, 6), 3, 2) }));
    const mouldy = lam("re7mouldy", () => ({ map: rep(noisy("re7mould", "#3a3a28", ["rgba(20,30,10,0.4)", "rgba(120,130,80,0.15)"], 6000, 8), 4, 4) }));
    const brickM = lam("re7brick", () => ({ map: rep(noisy("re7brickn", "#5a3a2e", ["rgba(0,0,0,0.25)", "rgba(255,220,180,0.06)"], 5000, 7), 4, 2) }));
    const bulb = glowBasic([2.6, 2.0, 1.1]);

    // ================= the castle hall (x 200): marble, red walls, carpet, two staircases, a balcony, a chandelier =================
    { const h = new Batch(), hx = HX;
    h.add(new THREE.PlaneGeometry(16, 18).rotateX(-Math.PI / 2).translate(hx, 0, 0), M.marble);
    h.add(B(hx - 1.2, 0, -8.9, hx + 1.2, 0.03, 8.9), M.carpet);
    h.add(new THREE.PlaneGeometry(16, 18).rotateX(Math.PI / 2).translate(hx, 9, 0), M.ceil);
    h.add(new THREE.PlaneGeometry(16, 9).translate(hx, 4.5, -9), M.redWall);
    h.add(new THREE.PlaneGeometry(16, 9).rotateY(Math.PI).translate(hx, 4.5, 9), M.redWall);
    h.add(new THREE.PlaneGeometry(18, 9).rotateY(Math.PI / 2).translate(hx - 8, 4.5, 0), M.redWall);
    h.add(new THREE.PlaneGeometry(18, 9).rotateY(-Math.PI / 2).translate(hx + 8, 4.5, 0), M.redWall);
    h.add(B(hx - 8, 0, -9, hx + 8, 1.2, -8.92), M.wainscot); h.add(B(hx - 8, 0, -9, hx - 7.92, 1.2, 9), M.wainscot); h.add(B(hx + 7.92, 0, -9, hx + 8, 1.2, 9), M.wainscot);
    h.add(B(hx - 8, 4.2, -9, hx + 8, 4.5, -6.2), M.darkWood);
    h.add(B(hx - 8, 4.5, -6.3, hx + 8, 5.4, -6.2), M.wood);
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 14; k++) { const z0 = -0.6 - k * 0.4, y1 = (k + 1) * 0.3; h.add(B(hx + sd * 5.2 - 1.2, 0, z0 - 0.4, hx + sd * 5.2 + 1.2, y1, z0), M.darkWood); }
      for (const x of [3.2, 7.2]) h.add(cyl(0.22, 0.22, 4.2, 14).translate(hx + sd * x, 0, -6.4), M.trim);
    }
    for (const x of [-2, 2]) h.add(B(hx + x - 0.8, 0, -8.95, hx + x + 0.8, 2.8, -8.88), M.darkWood);
    h.add(B(hx - 0.06, 6.6, -1.06, hx + 0.06, 9, -0.94), M.metal);
    h.add(cyl(0.9, 0.5, 0.35, 16).translate(hx, 6.3, -1), M.metal);
    // the cult's altar in the middle of the hall (Alessa lies on it), with a dark cloth
    h.add(B(hx - 0.75, 0, -3.65, hx + 0.6, 0.7, -2.95), M.darkWood);
    h.add(B(hx - 0.78, 0.6, -3.68, hx + 0.63, 0.7, -2.92), lam("sh0altarcloth", () => ({ color: "#5a1a22" })));
    h.build(R);
    this.glows.push({ pos: [hx, 6.4, -1], s: 5, col: "rgba(255,200,120,0.85)", set: "hall" });
    for (const sd of [-1, 1]) this.glows.push({ pos: [hx + sd * 7.6, 3, 2], s: 2.2, col: "rgba(255,180,100,0.7)", set: "hall" }); }

    // ================= the factory (x 800): concrete, brick, pipes, gears on the wall, a furnace glow =================
    const bs = new Batch(), bx = KX;
    bs.add(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2).translate(bx, 0, 0), M.concrete);
    bs.add(new THREE.PlaneGeometry(12, 12).rotateX(Math.PI / 2).translate(bx, 4.2, 0), M.sewerDark);
    bs.add(new THREE.PlaneGeometry(12, 4.2).translate(bx, 2.1, -5), brickM);
    for (const sd of [-1, 1]) bs.add(new THREE.PlaneGeometry(12, 4.2).rotateY(-sd * Math.PI / 2).translate(bx + sd * 6, 2.1, 0), brickM);
    for (let k = 0; k < 3; k++) bs.add(new THREE.CylinderGeometry(0.12, 0.12, 12, 8).rotateZ(Math.PI / 2).translate(bx, 3.7 - k * 0.3, -4.7), M.pipe);
    for (const [x, y, r] of [[-3.2, 2.6, 1.1], [-1.6, 3.2, 0.7], [2.4, 2.4, 1.3], [3.9, 3.4, 0.6]] as V3[]) {
      bs.add(new THREE.CylinderGeometry(r, r, 0.18, 18).rotateX(Math.PI / 2).translate(bx + x, y, -4.85), M.metal);
      bs.add(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.24, 12).rotateX(Math.PI / 2).translate(bx + x, y, -4.8), M.labDark); }
    for (const x of [-4.6, 3.4]) bs.add(B(bx + x, 0, -2.4, bx + x + 1.4, 1.1, -1.4), M.metal); // anvils / presses
    bs.add(B(bx + 4.6, 0, -4.8, bx + 5.9, 2.4, -3.4), M.labDark); // furnace
    bs.build(R);
    const furn = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8).rotateY(-Math.PI / 2).translate(bx + 4.58, 0.9, -4.1), glowBasic([2.6, 1.0, 0.3])); R.add(furn);
    this.glows.push({ pos: [bx + 4.3, 1.0, -4.1], s: 3.6, col: "rgba(255,140,50,0.8)", set: "factory" });
    this.glows.push({ pos: [bx, 3.6, -1.5], s: 4, col: "rgba(255,210,150,0.45)", set: "factory" });
    const km: Mat = (k, p) => lam(k, () => p);

    // ================= corridor (x 260): the rotten hall of the Baker house =================
    const c = new Batch(), cx = CX;
    c.add(new THREE.PlaneGeometry(3.2, 30).rotateX(-Math.PI / 2).translate(cx, 0, -10), M.planks);
    c.add(new THREE.PlaneGeometry(3.2, 30).rotateX(Math.PI / 2).translate(cx, 3.2, -10), mouldy);
    c.add(new THREE.PlaneGeometry(30, 3.2).rotateY(Math.PI / 2).translate(cx - 1.6, 1.6, -10), wallpaper);
    c.add(new THREE.PlaneGeometry(30, 3.2).rotateY(-Math.PI / 2).translate(cx + 1.6, 1.6, -10), wallpaper);
    c.add(new THREE.PlaneGeometry(3.2, 3.2).translate(cx, 1.6, -25), wallpaper);
    c.add(new THREE.PlaneGeometry(3.2, 3.2).rotateY(Math.PI).translate(cx, 1.6, 5), wallpaper);
    for (const sd of [-1, 1]) c.add(B(sd < 0 ? cx - 1.6 : cx + 1.55, 0, -25, sd < 0 ? cx - 1.55 : cx + 1.6, 0.9, 5), M.wainscot);
    for (const z of [-1.2, -8, -15, -21]) { c.add(B(cx + 1.5, 0, z - 0.6, cx + 1.58, 2.3, z + 0.6), M.darkWood); c.add(B(cx + 1.45, 1.0, z + 0.38, cx + 1.5, 1.1, z + 0.48), M.metal); }
    for (const z of [0, -6, -12]) { c.add(B(cx - 1.55, 1.3, z - 0.4, cx - 1.5, 1.9, z + 0.4), M.darkWood); c.add(B(cx - 1.54, 1.38, z - 0.32, cx - 1.49, 1.82, z + 0.32), M.labDark); } // picture frames
    c.add(new THREE.PlaneGeometry(3.2, 30).rotateX(Math.PI / 2).translate(cx, 3.19, -10), lam("sh0soot", () => ({ color: "#1e1612" }))); // soot on the ceiling
    c.build(R);
    for (const z of [-2, -7]) { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6).translate(cx, 2.9, z), bulb); lb.layers.set(NOINK); R.add(lb);
      this.glows.push({ pos: [cx, 2.9, z], s: 2.4, col: "rgba(255,200,120,0.5)", set: "corr" }); }

    // ================= Zoe's trailer (x 320): small, yellow lamp, a table with the serum =================
    const tr = new Batch(), lx = LX, trailerW = lam("sh0sanwall", () => ({ color: "#9ab4a8" }));
    tr.add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(lx, 0, 0), M.labFloor);
    tr.add(new THREE.PlaneGeometry(6, 6).rotateX(Math.PI / 2).translate(lx, 2.4, 0), M.ceil);
    tr.add(new THREE.PlaneGeometry(6, 2.4).translate(lx, 1.2, -2.6), trailerW);
    for (const sd of [-1, 1]) tr.add(new THREE.PlaneGeometry(6, 2.4).rotateY(-sd * Math.PI / 2).translate(lx + sd * 3, 1.2, 0), trailerW);
    // the sanatorium: an iron bed with white sheets, a cabinet, a barred window
    tr.add(B(lx + 1.4, 0.35, -2.5, lx + 2.9, 0.55, -1.4), lam("sh0sheet", () => ({ color: "#e8ece8" })));
    for (const x of [1.45, 2.85]) for (const z of [-2.45, -1.45]) tr.add(B(lx + x - 0.03, 0, z - 0.03, lx + x + 0.03, 0.35, z + 0.03), M.metal);
    tr.add(B(lx + 1.4, 0.35, -2.55, lx + 2.9, 1.0, -2.5), M.metal);
    tr.add(B(lx - 2.9, 0, -2.5, lx - 2.0, 1.6, -2.1), lam("sh0cabinet", () => ({ color: "#c8d0cc" })));
    tr.build(R);
    const tw = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7).translate(lx - 0.6, 1.5, -2.58), winBlue); R.add(tw);
    { const bars = new Batch(); for (let k = 0; k < 5; k++) bars.add(B(lx - 1.15 + k * 0.27, 1.15, -2.57, lx - 1.12 + k * 0.27, 1.85, -2.55), M.metal); bars.build(R); }
    this.glows.push({ pos: [lx - 0.2, 2.1, -1.2], s: 3.2, col: "rgba(255,220,130,0.7)", set: "trailer" });

    // ================= dining room (x 620): long table, plates, candles, rotten wallpaper =================
    const dn = new Batch(), dx = DX;
    dn.add(new THREE.PlaneGeometry(9, 10).rotateX(-Math.PI / 2).translate(dx, 0, 0), M.planks);
    dn.add(new THREE.PlaneGeometry(9, 10).rotateX(Math.PI / 2).translate(dx, 3, 0), mouldy);
    dn.add(new THREE.PlaneGeometry(9, 3).translate(dx, 1.5, -4), wallpaper);
    for (const sd of [-1, 1]) dn.add(new THREE.PlaneGeometry(10, 3).rotateY(-sd * Math.PI / 2).translate(dx + sd * 4.5, 1.5, 0), wallpaper);
    dn.add(B(dx - 4.5, 0, -4, dx + 4.5, 0.9, -3.92), M.wainscot);
    dn.add(B(dx - 1.6, 0.74, -1.5, dx + 1.1, 0.8, -0.5), M.darkWood); // the table
    for (const x of [-1.5, 1.0]) for (const z of [-1.4, -0.6]) dn.add(B(dx + x - 0.04, 0, z - 0.04, dx + x + 0.04, 0.74, z + 0.04), M.darkWood);
    dn.add(B(dx - 1.6, 0.8, -1.45, dx + 1.1, 0.805, -0.55), lam("re7cloth", () => ({ color: "#c8c0a8" })));
    for (const x of [-1.25, -0.25, 0.75]) dn.add(B(dx + x - 0.22, 0, -2.6, dx + x + 0.22, 1.2, -2.5), M.darkWood); // chair backs behind the family
    dn.add(B(dx + 1.85, 0, -0.85, dx + 2.25, 1.3, -0.75), M.darkWood); // Ethan's chair back
    for (const x of [-2.8, 2.2]) { dn.add(B(dx + x, 0, -3.9, dx + x + 1.1, 1.9, -3.5), M.wood); dn.add(B(dx + x + 0.1, 1.0, -3.88, dx + x + 1.0, 1.6, -3.6), M.labDark); }
    for (const x of [-0.8, 0.3]) dn.add(cyl(0.03, 0.03, 0.22, 8).translate(dx + x, 0.805, -1.0), lam("re7candle", () => ({ color: "#f0e6c8" })));
    dn.build(R);
    for (const x of [-0.8, 0.3]) this.glows.push({ pos: [dx + x, 1.08, -1.0], s: 1.0, col: "rgba(255,180,90,0.9)", set: "dining" });
    this.glows.push({ pos: [dx - 0.25, 2.6, -1.0], s: 4.2, col: "rgba(255,190,110,0.45)", set: "dining" });

    // ================= the village (x 1200): houses with lit windows along the snow, the castle on the hill behind =================
    { const vb = new Batch(), fx = FX, wall = lam("re8house", () => ({ color: "#8a7a6a" })), roofV = lam("re8roof", () => ({ color: "#e8ecf4" })),
      stone = lam("re8castle", () => ({ color: "#4a4a56" })), hill = lam("re8hill", () => ({ color: "#c8d0e4" }));
    const houses: [number, number, number][] = [[-9, -12, 0.2], [-13, -20, -0.3], [9, -14, -0.2], [14, -22, 0.4], [-6, -26, 0.1], [7, -30, -0.1], [-15, -32, 0.3]];
    houses.forEach(([x, z, yaw], i) => {
      const w = 4 + (i % 3) * 0.6, d = 4, h = 3 + (i % 2) * 0.8;
      vb.add(B(-w / 2, 0, -d / 2, w / 2, h, d / 2).rotateY(yaw).translate(fx + x, 0, z), wall);
      vb.add(new THREE.CylinderGeometry(0.01, w * 0.78, 2.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, d / w).rotateY(yaw).translate(fx + x, h + 1.1, z), roofV);
    });
    vb.build(R);
    houses.forEach(([x, z], i) => { if (i % 2) return; const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.9).translate(FX + x, 1.5, z + 2.03), winWarm); R.add(wm);
      this.glows.push({ pos: [FX + x, 1.5, z + 2.4], s: 2.4, col: "rgba(255,190,110,0.55)", set: "village" }); });
    }
    // ================= the road (x -400): wet asphalt through a pine forest, a lone street lamp; the truck drives it =================
    { const rb2 = new Batch(), rx = TX, pine = lam("sh0pine", () => ({ color: "#1e2e26" })), trunk = lam("sh0trunk", () => ({ color: "#3a2a20" }));
    rb2.add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(rx, -0.02, -100), M.ground);
    rb2.add(new THREE.PlaneGeometry(7, 400).rotateX(-Math.PI / 2).translate(rx, 0, -100), M.asphalt);
    for (let z = 40; z > -300; z -= 6) rb2.add(B(rx - 0.07, 0.001, z - 1.6, rx + 0.07, 0.012, z), M.lane);
    for (const sd of [-1, 1]) rb2.add(B(rx + sd * 3.35 - 0.06, 0.001, -300, rx + sd * 3.35 + 0.06, 0.012, 40), M.lane);
    for (let i = 0; i < 90; i++) { const sd = i % 2 ? 1 : -1, x = rx + sd * (6 + 14 * hh(i, 1)), z = 30 - i * 3.6 - 3 * hh(i, 2), h = 5 + 5 * hh(i, 3);
      rb2.add(cyl(0.18, 0.14, 1.2, 6).translate(x, 0, z), trunk); rb2.add(new THREE.ConeGeometry(1.4 + h * 0.12, h, 7).translate(x, 1.0 + h / 2, z), pine); }
    for (let z = 20; z > -200; z -= 14) rb2.add(B(rx + 3.9, 0, z, rx + 4.0, 0.7, z + 0.1), M.trim); // guard posts
    rb2.add(cyl(0.08, 0.06, 5.5, 8).translate(rx + 4.4, 0, -14), M.metal); rb2.add(B(rx + 3.3, 5.3, -14.1, rx + 4.4, 5.4, -13.9), M.metal);
    // ruined buildings of an empty city, overgrown (the giraffes walk between them)
    { const conc = lam("tlouruin", () => ({ color: "#8a8478" })), vine = lam("tlouvine", () => ({ color: "#4a6a34" })), dark = lam("tlouwin", () => ({ color: "#2a2a30" }));
      for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, x = rx + sd * (11 + 4 * hh(i, 7)), z = -14 - i * 9, w2 = 5 + 2 * hh(i, 8), h = 8 + 10 * hh(i, 9);
        rb2.add(B(x - w2 / 2, 0, z - 3, x + w2 / 2, h, z + 3), conc);
        for (let k = 0; k < Math.floor(h / 2.6); k++) rb2.add(B(x - w2 / 2 + 0.6, 1.4 + k * 2.6, z + 3, x + w2 / 2 - 0.6, 2.4 + k * 2.6, z + 3.05), dark);
        rb2.add(B(x - w2 / 2 - 0.05, 0, z + 1, x - w2 / 2 + 1.2, h * 0.7, z + 3.1), vine); } }
    rb2.build(R);
    const lampM = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6).translate(rx + 3.35, 5.2, -14), glowBasic([2.6, 2.2, 1.4])); lampM.layers.set(NOINK); R.add(lampM);
    this.glows.push({ pos: [rx + 3.35, 5.0, -14], s: 4, col: "rgba(255,220,150,0.7)", set: "road" });
    this.glows.push({ pos: [rx + 3.0, 0.4, -14], s: 5, col: "rgba(255,210,140,0.35)", set: "road" }); }
    // ---- Travis's truck (nose toward +z, origin on the ground under the cab): red cab with an open windshield, a long grey trailer ----
    { const tk = new Batch(), red = lam("sh0cab", () => ({ color: "#8a2a24" })), grey = lam("sh0trailer", () => ({ color: "#b8b8b4" })), chrome = lam("sh0chrome", () => ({ color: "#c8ccd0" }));
    tk.add(B(-1.2, 1.0, -11, 1.2, 3.7, -1.2), grey);
    tk.add(B(-1.2, 0.55, -1.2, 1.2, 1.0, 2.8), M.metal);
    tk.add(B(-1.2, 1.0, -0.95, 1.2, 2.75, -0.75), red);                       // cab back
    tk.add(B(-1.2, 2.6, -0.95, 1.2, 2.75, 1.55), red);                        // roof
    for (const sd of [-1, 1]) { tk.add(B(sd < 0 ? -1.22 : 1.12, 1.0, -0.95, sd < 0 ? -1.12 : 1.22, 1.7, 1.55), red);   // doors (window open above)
      tk.add(B(sd * 1.12 - 0.05, 1.45, 1.45, sd * 1.12 + 0.05, 2.6, 1.55), red); }                                    // windshield pillars
    tk.add(B(-1.15, 1.0, 1.45, 1.15, 1.45, 2.8), red);                         // hood
    tk.add(B(-1.0, 0.6, 2.78, 1.0, 1.35, 2.86), chrome);                       // grille
    tk.add(B(-0.75, 1.0, -0.7, -0.15, 1.35, -0.2), lam("sh0seat", () => ({ color: "#3a2a24" })));
    tk.add(cyl(0.2, 0.2, 0.06, 12).rotateX(-1.1).translate(-0.45, 1.5, 1.2), M.tire);                                      // wheel
    for (const sd of [-1, 1]) for (const z of [2.0, -0.4, -7.5, -9.4]) tk.add(cyl(0.5, 0.5, 0.3, 14).rotateZ(Math.PI / 2).translate(sd * 1.05, 0.5, z), M.tire);
    tk.build(this.truckG); R.add(this.truckG);
    for (const sd of [-1, 1]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12).translate(sd * 0.82, 1.0, 2.87), glowBasic([2.8, 2.6, 2.0])); hl.layers.set(NOINK); this.truckG.add(hl); } }

    // ================= the abandoned mall (x 2000): a long hall of dead shops, a carousel, a photo booth, an arcade, the electronics display case =================
    { const mb = new Batch(), mx = MX;
      const tile = lam("lbtile", () => ({ map: rep(checker("lbtile", "#b8b0a0", "#a49c8c", 8), 7, 17) })), wallM = lam("lbwall", () => ({ color: "#6a6270" })),
        glass = lam("lbglass", () => ({ color: "#1e2432" })), frameM = lam("lbframe", () => ({ color: "#3a3640" })), pillar = lam("lbpillar", () => ({ color: "#8a8290" })),
        boothM = lam("lbbooth", () => ({ color: "#a8323a" })), curtain = lam("lbcurtain", () => ({ color: "#d8b048" })), arcadeM = lam("lbarcade", () => ({ color: "#2a3a7a" })),
        caseM = lam("lbcase", () => ({ color: "#6a4a38" })), caseTop = lam("lbcasetop", () => ({ color: "#c8d0d8" })), spk = lam("lbspeaker", () => ({ color: "#1e1e24" })),
        leaves = lam("lbleaves", () => ({ color: "#3e5a32" })), debris = lam("lbdebris", () => ({ color: "#5a5248" }));
      mb.add(new THREE.PlaneGeometry(14, 34).rotateX(-Math.PI / 2).translate(mx, 0, -11), tile);
      mb.add(new THREE.PlaneGeometry(14, 34).rotateX(Math.PI / 2).translate(mx, 6, -11), frameM);
      for (const sd of [-1, 1]) mb.add(new THREE.PlaneGeometry(34, 6).rotateY(-sd * Math.PI / 2).translate(mx + sd * 7, 3, -11), wallM);
      mb.add(new THREE.PlaneGeometry(14, 6).translate(mx, 3, -28), wallM);
      mb.add(new THREE.PlaneGeometry(14, 6).rotateY(Math.PI).translate(mx, 3, 6), wallM);
      // shopfronts on both sides: dark glass between pillars, a dead sign above each
      for (const sd of [-1, 1]) for (let z = 4; z > -27; z -= 5) {
        const x0 = sd < 0 ? mx - 6.95 : mx + 6.85, x1 = x0 + 0.1;
        mb.add(B(x0, 0.2, z - 4.4, x1, 3.0, z - 0.6), glass);
        mb.add(B(sd < 0 ? mx - 7 : mx + 6.6, 0, z - 0.6, sd < 0 ? mx - 6.6 : mx + 7, 4.2, z), pillar);
        mb.add(B(sd < 0 ? mx - 6.95 : mx + 6.75, 3.3, z - 4.2, sd < 0 ? mx - 6.75 : mx + 6.95, 3.9, z - 0.8), frameM);
      }
      // skylight frame in the ceiling
      for (let z = 2; z > -26; z -= 3) mb.add(B(mx - 2, 5.9, z - 0.08, mx + 2, 5.98, z + 0.08), frameM);
      // planters gone wild and some debris (the mall is abandoned)
      for (const [x, z] of [[-5.6, 3], [5.6, -6], [-5.6, -16], [5.6, -24]] as [number, number][]) {
        mb.add(B(mx + x - 0.5, 0, z - 0.5, mx + x + 0.5, 0.5, z + 0.5), debris);
        mb.add(new THREE.IcosahedronGeometry(0.75, 0).scale(1, 0.9, 1).translate(mx + x, 1.0, z), leaves); }
      for (const [x, z, w] of [[1.8, 2.6, 0.5], [-1.2, -6.2, 0.4], [2.6, -15, 0.6], [-2.4, -24, 0.5]] as V3[]) mb.add(B(mx + x - w, 0, z - w * 0.6, mx + x + w, 0.12, z + w * 0.6), debris);
      // the photo booth (x -4.4..-2.8, z -1.0..0.1): red box, a yellow curtain on the front
      mb.add(B(mx - 4.4, 0, -1.0, mx - 2.8, 2.1, 0.1), boothM);
      mb.add(B(mx - 4.2, 0.25, 0.1, mx - 3.0, 1.95, 0.14), curtain);
      mb.add(B(mx - 4.45, 2.1, -1.05, mx - 2.75, 2.4, 0.15), frameM);
      // two arcade cabinets (x 2.8..4.4, z -1.0..-0.4)
      for (const x0 of [2.8, 3.7]) { mb.add(B(mx + x0, 0, -1.0, mx + x0 + 0.7, 1.8, -0.4), arcadeM); mb.add(B(mx + x0 - 0.02, 0.9, -0.45, mx + x0 + 0.72, 1.0, -0.2), frameM); }
      // the display case in front of the electronics store (x -1.6..1.6, z -20..-18, top at 0.6), speakers and dead TVs behind
      mb.add(B(mx - 1.6, 0, -20, mx + 1.6, 0.56, -18), caseM);
      mb.add(B(mx - 1.62, 0.56, -20.02, mx + 1.62, 0.6, -17.98), caseTop);
      for (const x of [-2.6, 2.1]) mb.add(B(mx + x, 0, -21.8, mx + x + 0.5, 1.4, -21.3), spk);
      mb.add(B(mx - 2.0, 0, -22.6, mx + 2.0, 3.2, -22.5), glass);
      mb.build(R);
      // glows: the booth's flash lamp, the arcade screens, the store window, the moon through the skylight, a sign still lit
      for (const x0 of [2.8, 3.7]) { const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4).translate(mx + x0 + 0.35, 1.35, -0.39), screen); R.add(scr);
        this.glows.push({ pos: [mx + x0 + 0.35, 1.35, -0.2], s: 1.2, col: "rgba(120,220,255,0.7)", set: "mall" }); }
      const tvs = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.2).translate(mx, 1.9, -22.45), office); R.add(tvs);
      this.glows.push({ pos: [mx - 3.6, 2.3, 0.3], s: 1.4, col: "rgba(255,240,200,0.6)", set: "mall" });
      this.glows.push({ pos: [mx, 1.9, -22.2], s: 5.0, col: "rgba(255,190,110,0.55)", set: "mall" });
      for (let z = 1; z > -26; z -= 6) this.glows.push({ pos: [mx, 5.6, z], s: 4.2, col: "rgba(150,170,255,0.35)", set: "mall" });
      this.glows.push({ pos: [mx + 6.6, 3.6, -8.5], s: 1.6, col: "rgba(255,80,200,0.7)", set: "mall" });
      // the carousel (centre x -3, z -12): it turns while its lights are on
      const cb2 = new Batch(), gold = lam("lbgold", () => ({ color: "#d8b060" })), cream = lam("lbcream", () => ({ color: "#efe2c8" })),
        roofC = lam("lbroof", () => ({ color: "#b8384a" })), horseA = lam("lbhorseA", () => ({ color: "#f2ece0" })), horseB = lam("lbhorseB", () => ({ color: "#8a5a3a" }));
      cb2.add(cyl(2.2, 2.2, 0.3, 32), cream);
      cb2.add(cyl(0.18, 0.18, 3.0, 12), gold);
      cb2.add(new THREE.ConeGeometry(2.5, 0.9, 24).translate(0, 3.45, 0), roofC);
      cb2.add(cyl(2.45, 2.45, 0.22, 32).translate(0, 2.8, 0), gold);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 1.6, z = Math.sin(a) * 1.6, y = 1.0 + 0.15 * (i % 2);
        cb2.add(cyl(0.035, 0.035, 2.5, 6).translate(x, 0.3, z), gold);
        cb2.add(B(-0.12, -0.2, -0.45, 0.12, 0.2, 0.45).rotateY(-a).translate(x, y, z), i % 2 ? horseB : horseA);
        cb2.add(B(-0.1, 0.1, -0.12, 0.1, 0.55, 0.12).rotateY(-a).translate(x + Math.cos(a + Math.PI / 2) * 0.4, y, z + Math.sin(a + Math.PI / 2) * 0.4), i % 2 ? horseB : horseA); }
      cb2.build(this.carousel); this.carousel.position.set(mx - 3, 0, -12); R.add(this.carousel);
    }

    // ================= the sea, the liner (x 2400, deck at DY), the island ahead (+z), the lifeboat (x 3200) =================
    { const sb = new Batch(), sx = SX;
      const sea = lam("dasea", () => ({ map: rep(noisy("dasea", "#1a2a44", ["rgba(120,160,220,0.18)", "rgba(0,10,30,0.25)"], 6000, 6), 80, 80) })),
        hull = lam("dahull", () => ({ color: "#e8e6e0" })), band = lam("daband", () => ({ color: "#a82a2a" })), hullLow = lam("dahulllow", () => ({ color: "#2a2e3a" })),
        deck = lam("dadeck", () => ({ map: rep(planksTex(), 3, 18) })), white = lam("dawhite", () => ({ color: "#f2f0ea" })), rail = lam("darail", () => ({ color: "#c8ccd0" })),
        boatM = lam("daboat", () => ({ color: "#e86a2a" })), rock = lam("darock", () => ({ color: "#3a4038" })), green = lam("dagreen", () => ({ color: "#2e4a2e" })),
        conc = lam("daconc", () => ({ color: "#8a8a86" }));
      sb.add(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2).translate(sx, SEA_Y, 0), sea);
      // hull (bow toward +z) and the red band; a pointed bow
      sb.add(B(sx - 6, -3, -45, sx + 6, DY, 40), hull);
      sb.add(B(sx - 6.02, DY - 1.4, -45, sx + 6.02, DY - 0.9, 40), band);
      sb.add(B(sx - 6.03, -3, -45, sx + 6.03, 0.6, 40), hullLow);
      sb.add(new THREE.CylinderGeometry(0.01, 6, 3 + DY, 3, 1).rotateY(Math.PI / 6).scale(1, 1, 2.2).translate(sx, (DY - 3) / 2, 40), hull);
      sb.add(new THREE.PlaneGeometry(12, 85).rotateX(-Math.PI / 2).translate(sx, DY + 0.01, -2.5), deck);
      // railings on both sides of the foredeck
      for (const sd of [-1, 1]) { sb.add(B(sx + sd * 5.85 - 0.05, DY + 0.98, -9, sx + sd * 5.85 + 0.05, DY + 1.06, 40), rail);
        for (let z = -9; z <= 40; z += 2) sb.add(B(sx + sd * 5.85 - 0.04, DY, z - 0.04, sx + sd * 5.85 + 0.04, DY + 1.0, z + 0.04), rail); }
      // superstructure (z -10..-38), rows of lit portholes, the bridge on top, a striped funnel
      sb.add(B(sx - 5, DY, -38, sx + 5, DY + 6, -10), white);
      sb.add(B(sx - 4, DY + 6, -30, sx + 4, DY + 8.5, -10.5), white);
      sb.add(B(sx - 3.9, DY + 7.2, -10.55, sx + 3.9, DY + 8.1, -10.45), lam("dabridgewin", () => ({ color: "#2a3a5a" })));
      sb.add(cyl(1.4, 1.2, 5, 16).translate(sx, DY + 8.5, -25), band);
      sb.add(cyl(1.42, 1.42, 1.0, 16).translate(sx, DY + 11.5, -25), hullLow);
      for (const sd of [-1, 1]) for (let z = -36; z < -11; z += 4) { sb.add(B(sx + sd * 6.3 - 0.6, DY + 2.2, z - 1.4, sx + sd * 6.3 + 0.6, DY + 3.0, z + 1.4), boatM); }
      sb.add(B(sx - 0.7, DY, -10.06, sx + 0.7, DY + 2.2, -10.0), lam("dadoor", () => ({ color: "#4a5060" })));
      // crates and a winch on the foredeck (kept away from where the cast stands: x -0.6..1.6, z 13..18)
      sb.add(B(sx + 3.0, DY, 4, sx + 4.4, DY + 1.2, 6), lam("dacrate", () => ({ color: "#6a5a3a" })));
      sb.add(B(sx - 4.4, DY, 8, sx - 3.2, DY + 0.9, 9.4), lam("dacrate2", () => ({ color: "#5a4a30" })));
      sb.add(cyl(0.5, 0.5, 0.8, 12).translate(sx + 2.6, DY, 30), hullLow);
      // the island ahead: a dark rock with green tops and the Umbrella base on its shore (plain grey blocks, no logo)
      const [ix, , iz] = ISLAND;
      sb.add(new THREE.ConeGeometry(70, 34, 9).translate(ix + 20, 17 + SEA_Y, iz + 40), rock);
      sb.add(new THREE.ConeGeometry(40, 22, 7).translate(ix - 45, 11 + SEA_Y, iz + 10), rock);
      sb.add(new THREE.ConeGeometry(30, 14, 7).translate(ix + 22, 34, iz + 40), green);
      for (const [x, w, h] of [[-12, 14, 8], [4, 10, 14], [16, 16, 6]] as V3[]) sb.add(B(ix + x - w / 2, SEA_Y, iz - 22, ix + x + w / 2, h, iz - 10), conc);
      // the lifeboat: an orange open boat (floor at 0.05), gunwales to 0.6
      const bt = BTX;
      sb.add(B(bt - 1.2, -0.6, -2.6, bt + 1.2, 0.05, 2.6), boatM);
      for (const sd of [-1, 1]) sb.add(B(bt + sd * 1.2 - 0.12, 0.05, -2.6, bt + sd * 1.2 + 0.12, 0.6, 2.6), boatM);
      sb.add(B(bt - 1.2, 0.05, -2.7, bt + 1.2, 0.6, -2.5), boatM); sb.add(B(bt - 1.2, 0.05, 2.5, bt + 1.2, 0.6, 2.7), boatM);
      sb.add(new THREE.CylinderGeometry(0.01, 1.2, 1.4, 3, 1).rotateY(Math.PI / 6).scale(1, 1, 1.2).rotateX(Math.PI / 2).translate(bt, -0.25, 3.3), boatM);
      sb.add(B(bt - 1.18, 0.3, -1.0, bt + 1.18, 0.38, -0.6), white);
      sb.build(R);
      // the liner's lights at night
      const wl = new Batch();
      for (const sd of [-1, 1]) for (let z = -36; z < -11; z += 2) for (const y of [DY + 1.2, DY + 4.2]) wl.add(new THREE.CircleGeometry(0.22, 10).rotateY(sd * Math.PI / 2).translate(sx + sd * 5.02, y, z), winWarm);
      for (let x = -4; x <= 4; x += 2) wl.add(new THREE.CircleGeometry(0.22, 10).translate(sx + x, DY + 4.2, -9.98), winWarm);
      for (let z = -40; z < 38; z += 3) for (const sd of [-1, 1]) wl.add(new THREE.CircleGeometry(0.2, 10).rotateY(sd * Math.PI / 2).translate(sx + sd * 6.04, 1.8, z), winWarm);
      wl.build(R);
      for (const z of [-12, -24, -34]) this.glows.push({ pos: [sx, DY + 3.5, z + 1.6], s: 7, col: "rgba(255,200,120,0.4)", set: "sea" });
      this.glows.push({ pos: [sx, DY + 3.0, -9.6], s: 5, col: "rgba(255,210,150,0.5)", set: "deck" });
      for (const z of [5, 22]) this.glows.push({ pos: [sx + 5.8, DY + 3.2, z], s: 3, col: "rgba(255,230,180,0.6)", set: "deck" });
      for (const z of [5, 22]) { const lp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).translate(sx + 5.8, DY + 3.2, z), glowBasic([2.6, 2.3, 1.6])); lp.layers.set(NOINK); R.add(lp);
        const pole = new Batch(); pole.add(cyl(0.05, 0.05, 3.2, 6).translate(sx + 5.8, DY, z), M.metal); pole.build(R); }
      this.glows.push({ pos: [ISLAND[0] - 4, 6, ISLAND[2] - 9], s: 12, col: "rgba(120,255,200,0.4)", set: "deck" });
    }


    // ================= Survivor: the canal (NX), the underground station (STX), the helipad on the sea (HPX), the burning wreck =================
    { const nb = new Batch(), nx = NX, water = lam("svwater", () => ({ map: rep(noisy("svwater", "#1e3a40", ["rgba(120,220,220,0.18)", "rgba(0,20,20,0.25)"], 5000, 6), 4, 20) }));
      nb.add(new THREE.PlaneGeometry(2.6, 40).rotateX(-Math.PI / 2).translate(nx, -0.6, -12), water);
      for (const sd of [-1, 1]) {
        nb.add(B(nx + sd * 1.3 - (sd < 0 ? 2 : 0), -0.6, -32, nx + sd * 1.3 + (sd > 0 ? 2 : 0), 0, 8), M.concrete);           // walkways
        nb.add(new THREE.PlaneGeometry(40, 3.4).rotateY(-sd * Math.PI / 2).translate(nx + sd * 3.3, 1.7, -12), M.sewerStone);   // walls
        for (let z = 4; z > -30; z -= 5) nb.add(B(nx + sd * 1.3 - 0.04, 0, z, nx + sd * 1.3 + 0.04, 0.9, z + 0.06), M.metal);  // rail posts
        nb.add(B(nx + sd * 1.3 - 0.04, 0.86, -30, nx + sd * 1.3 + 0.04, 0.92, 6), M.metal);
        nb.add(cyl(0.12, 0.12, 40, 8).rotateX(Math.PI / 2).translate(nx + sd * 3.1, 2.6, -12), M.pipe);
      }
      nb.add(new THREE.PlaneGeometry(6.6, 40).rotateX(Math.PI / 2).translate(nx, 3.4, -12), M.sewerDark);
      nb.add(new THREE.PlaneGeometry(6.6, 4).translate(nx, 1.4, -32), M.sewerDark);
      nb.build(R);
      for (const z of [-1, -9, -17]) { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6).translate(nx + 3.15, 2.3, z), bulb); lb.layers.set(NOINK); R.add(lb);
        this.glows.push({ pos: [nx + 3.0, 2.3, z], s: 3, col: "rgba(150,255,230,0.55)", set: "canal" }); }
      this.glows.push({ pos: [nx, -0.4, -6], s: 5, col: "rgba(90,200,210,0.35)", set: "canal" }); }
    { const tb = new Batch(), sx2 = STX, tile = lam("svtile", () => ({ map: rep(checker("svtile", "#d8d2c0", "#c8c0aa", 8), 3, 2) })), edge = lam("svedge", () => ({ color: "#e8c040" }));
      tb.add(B(sx2 - 9, -1.2, -1.6, sx2 + 9, 0, 6), M.concrete);                              // platform
      tb.add(B(sx2 - 9, -0.02, -1.6, sx2 + 9, 0.005, -1.3), edge);                             // yellow edge line
      tb.add(new THREE.PlaneGeometry(18, 2.6).rotateX(-Math.PI / 2).translate(sx2, -1.2, -2.9), M.dirt);
      for (const z of [-2.4, -3.4]) tb.add(B(sx2 - 9, -1.2, z - 0.04, sx2 + 9, -1.08, z + 0.04), M.rail);
      tb.add(B(sx2 - 9, -1.1, -3.9, sx2 - 1.5, 1.8, -2.0), M.trainBody);                       // a train car waiting (left)
      tb.add(B(sx2 - 9, 0.5, -2.02, sx2 - 1.5, 0.7, -1.98), M.trainStripe);
      for (let x = -8; x < -2; x += 1.6) tb.add(B(sx2 + x, 0.9, -2.03, sx2 + x + 1.0, 1.5, -1.99), M.heliGlass);
      tb.add(new THREE.PlaneGeometry(18, 4.8).translate(sx2, 1.2, -4.2), tile);                // tiled back wall
      for (const sd of [-1, 1]) tb.add(new THREE.PlaneGeometry(8, 3.6).rotateY(-sd * Math.PI / 2).translate(sx2 + sd * 9, 1.8, 2), tile);
      tb.add(new THREE.PlaneGeometry(18, 8).rotateX(Math.PI / 2).translate(sx2, 3.6, 1), M.ceil);
      for (const x of [-5, 5]) tb.add(B(sx2 + x - 0.25, 0, 2.6, sx2 + x + 0.25, 3.6, 3.1), tile);   // pillars (out of the cast's way)
      tb.add(B(sx2 + 3.2, 0, -1.0, sx2 + 4.6, 0.45, -0.6), M.wood);                            // a bench, nobody sits
      tb.build(R);
      for (const x of [-4, 0, 4]) { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6).translate(sx2 + x, 3.4, 0.5), bulb); lb.layers.set(NOINK); R.add(lb);
        this.glows.push({ pos: [sx2 + x, 3.3, 0.5], s: 3.4, col: "rgba(255,220,150,0.55)", set: "station" }); } }
    { const pb = new Batch(), px = HPX, py = PAD[1];
      pb.add(B(px - 7, -1.2, -11, px + 7, py, 6), M.concrete);
      pb.add(new THREE.CircleGeometry(4.2, 32).rotateX(-Math.PI / 2).translate(px, py + 0.01, PAD[2]), M.pad);
      for (const sd of [-1, 1]) { pb.add(B(px + sd * 6.95 - 0.04, py + 0.9, -11, px + sd * 6.95 + 0.04, py + 0.96, 6), M.metal);
        for (let z = -11; z <= 6; z += 2) pb.add(B(px + sd * 6.95 - 0.03, py, z - 0.03, px + sd * 6.95 + 0.03, py + 0.95, z + 0.03), M.metal); }
      pb.add(B(px - 6.5, py, 3.6, px - 5.2, py + 1.0, 5.2), lam("svcrate", () => ({ color: "#6a5a3a" })));
      pb.add(B(px + 5.0, py, -10.6, px + 6.6, py + 3.2, -8.4), lam("svhut", () => ({ color: "#8a8a86" })));
      pb.add(cyl(0.06, 0.05, 3.2, 6).translate(px + 6.6, py, 2), M.metal);
      pb.build(R);
      const pl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).translate(px + 6.6, py + 3.2, 2), glowBasic([2.6, 0.9, 0.6])); pl.layers.set(NOINK); R.add(pl);
      this.glows.push({ pos: [px + 6.6, py + 3.2, 2], s: 2.4, col: "rgba(255,120,80,0.7)", set: "pad" }); }
    // the wreck burns on the road (fires flicker in update)
    for (const [dx, dy, dz, sz] of [[0, 1.4, 0.4, 2.6], [-1.2, 0.5, 1.6, 1.6], [1.4, 0.4, -1.0, 1.4], [-0.4, 2.4, -2.6, 1.2]] as [number, number, number, number][])
      this.fires.push({ pos: [WRECK[0] + dx, dy, WRECK[2] + dz + 1.2], s: sz, set: "road" });
    this.glows.push({ pos: [WRECK[0], 1.6, WRECK[2] + 2], s: 9, col: "rgba(255,150,60,0.45)", set: "road" });
    // ================= kit sets (comum/kitcenarios + kitcidade) =================
    const kits: [string, (b: Add, m: Mat, o: V3) => Montado, number, string][] = [
      ["rua", ruaChuva, RUX, "ruaChuva"], ["forest", florestaMorta, FLX, "florestaMorta"], ["lab", laboratorio, LBX, "laboratorio"], ["gamer", quartoGamer, GMX, "quartoGamer"],
    ];
    { const pid = SHOTS.find((x) => x.crowd === "marvin")!, kd = new Batch(); moldura(kd, km, "porta", baseCam(pid.id, S(T.deixam) + 1), 0.3); this.frame(kd, "marvin"); }
    for (const [set, fn, x, nome] of kits) {
      const kb = new Batch(), r = fn(kb, km, [x, 0, 0]);
      kb.build(R);
      for (const g of r.glows) this.glows.push({ ...g, set });
      const mv = (r.movem ?? []).filter((m) => m.tipo !== "carro" && m.tipo !== "pessoa");
      if (mv.length) { const L2 = (LUZ_TODOS as Record<string, { cor: string; forca: number }>)[nome]; const mo = montaMoveis(mv, L2?.cor, L2?.forca, !!r.molhado); R.add(mo.grupo); this.moveis.push({ set, mo }); }
    }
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
    const skyC = set0 === "village" ? ["#c8c8dc", "#b8b8d0", "#a8a8c4", "#9090b0", "#7a7aa0"]
      : dawn ? ["#e8c4b0", "#d8b0a8", "#a898a8", "#6a6a90", "#3a3e6a"] : set0 === "road" || set0 === "deck" || set0 === "sea" || set0 === "canal" || set0 === "rua" || set0 === "forest" ? ["#2a3244", "#222a3a", "#1a2030", "#121828", "#0a0e1a"] : K.sky.c;
    skyC.forEach((hx, i) => { untone(hx, su["c" + i].value); (su["c" + i].value as THREE.Color).lerp(this.col.setRGB(1.0, 0.8, 0.6), fl * 0.6); });
    su.stars.value = dawn ? 0 : 1;
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(dawn ? "#c89a96" : L.fog, this.fog.color);
    this.fog.near = dawn ? 60 : L.fogNear; this.fog.far = dawn ? 520 : L.fogFar;
    // Silent Hill fog: the town disappears a few metres away; the road fades into it
    if (set0 === "village") { untone("#b8b8cc", this.fog.color); this.fog.near = 8; this.fog.far = 55; }
    if (set0 === "road") { if (dawn) { untone("#c8b4b0", this.fog.color); this.fog.near = 6; this.fog.far = 55; } else { untone("#283040", this.fog.color); this.fog.near = 5; this.fog.far = 48; } }
    if (set0 === "seattle") { untone("#3a3a4e", this.fog.color); this.fog.near = 6; this.fog.far = 45; }
    if (set0 === "farm" || set0 === "beach") { untone("#e8c0a0", this.fog.color); this.fog.near = 12; this.fog.far = 140; }
    if (set0 === "deck" || set0 === "sea") { untone("#1e2638", this.fog.color); this.fog.near = set0 === "sea" ? 40 : 18; this.fog.far = set0 === "sea" ? 420 : 380; }
    if (set0 === "boat") { untone("#e8c0b0", this.fog.color); this.fog.near = 30; this.fog.far = 600; }
    if (set0 === "mall") { untone("#1a1626", this.fog.color); this.fog.near = 7; this.fog.far = 42; }
    if (set0 === "hall") { untone("#1e2216", this.fog.color); this.fog.near = 6; this.fog.far = 34; }
    if (set0 === "pad") { untone("#e8c0b0", this.fog.color); this.fog.near = 40; this.fog.far = 700; }
    if (set0 === "canal" || set0 === "station") { untone("#14202a", this.fog.color); this.fog.near = 5; this.fog.far = 30; }
    if (set0 === "rua") { untone("#2a3040", this.fog.color); this.fog.near = 8; this.fog.far = 60; }
    if (set0 === "forest") { untone("#2a1a2a", this.fog.color); this.fog.near = 4; this.fog.far = 30; }
    if (set0 === "lab" || set0 === "gamer" || set0 === "dining") { untone("#1e1a1c", this.fog.color); this.fog.near = 10; this.fog.far = 45; }
    if (set0 === "factory" || set0 === "corr") { untone("#1a2028", this.fog.color); this.fog.near = 4; this.fog.far = 22; }
    scene.fog = this.fog; scene.background = null;
    const moonDir = V(-0.25, 0.32, 1).normalize();
    this.moon.visible = !s.inside && !dawn && set0 !== "village";
    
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
    const CA = carouselAt(t);
    this.carousel.rotation.y = CA.rot;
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
    if (set === "mall" && CA.lit) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + CA.rot;
      st.fx.push({ key: "glow|bulb", cw: 256, ch: 256, draw: glowDraw("rgba(255,220,140,0.95)"), x: MX - 3 + Math.cos(a) * 2.45, y: 2.8, z: -12 - Math.sin(a) * 2.45, w: 0.7, h: 0.7, soft: true } as FxPlace); }
    if (set === "mall" && CA.lit) st.fx.push({ key: "glow|carousel", cw: 256, ch: 256, draw: glowDraw("rgba(255,200,120,0.6)"), x: MX - 3, y: 1.6, z: -12, w: 6, h: 6, soft: true, op: 0.5 } as FxPlace);
    if (set === "factory" && al > 0) st.fx.push({ key: "glow|alarm", cw: 256, ch: 256, draw: glowDraw("rgba(255,130,40,0.7)"), x: KX + 3, y: 1.6, z: -3, w: 6, h: 6, soft: true, op: al * 0.4 } as FxPlace);
    const fire = (x: number, y: number, z: number, w: number, op = 1) =>
      st.fx.push({ key: "glow|fire", cw: 256, ch: 256, draw: glowDraw("rgba(255,140,40,0.9)"), x, y, z, w, h: w, soft: true, op } as FxPlace);
    // fires flicker (two sizes alternating fast, like a drawn flame)
    for (const fz of this.fires) if (fz.set === set) fire(fz.pos[0], fz.pos[1], fz.pos[2], fz.s * (0.9 + 0.12 * Math.sin(t * 17 + fz.pos[2])), 0.85);
    // the truck's headlights (they move with it)
    if (TK.vis) { const c2 = Math.cos(TK.yaw), s2 = Math.sin(TK.yaw);
      for (const sd of [-1, 1]) { const lx = sd * 0.82, lz = 3.0, wx = TK.pos[0] + lx * c2 + lz * s2, wz = TK.pos[2] - lx * s2 + lz * c2;
        if (Math.hypot(cam.position.x - wx, cam.position.z - wz) > 4.5) st.fx.push({ key: "glow|head", cw: 256, ch: 256, draw: glowDraw("rgba(255,245,210,0.95)"), x: wx, y: 1.0, z: wz, w: 1.4, h: 1.4, soft: true } as FxPlace); }
      const bx = TK.pos[0] + 5 * s2, bz = TK.pos[2] + 5 * c2;
      st.fx.push({ key: "glow|beam", cw: 256, ch: 256, draw: glowDraw("rgba(255,240,200,0.5)"), x: bx, y: 0.1, z: bz, w: 4, h: 2, soft: true, op: 0.3 } as FxPlace); }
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
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? p.tilt ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * (p.sx ?? 1), sc2 * (p.sy ?? 1), sc2);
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

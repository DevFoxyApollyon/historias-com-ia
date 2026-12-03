// Code: Veronica world (re3 sets plus a prison island in the ocean, an Antarctic base in the snow and a cargo plane)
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
import { FPS, SHOTS, camAt, ShotDef, V3, flashAt, alarmAt, heliAt, planeAt, tankBroken, truckAt, tunnelAt, HX, CX, LX, TX, RX, KX, OX, IX, SX, C3 } from "./story";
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
  search: "office", paris: "lab", caught: "lab", island: "island", attack: "island", yard: "island", steve: "island",
  twins: "hall", alfred: "hall", chris: "hall", orbit: "hall", ice: "lab", awake: "lab", smonster: "lab", protect: "lab", goodbye: "lab",
  laser: "lab", wesker: "corr", antarctica: "snow", escape: "snow", facts: "snow", lesson: "snow", end: "snow", painted: "office", real3: "office",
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
  private truckG = new THREE.Group(); private tunnel = new THREE.Group(); private plane = new THREE.Group();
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
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.9, 1.9, 1.7), fog: false, depthWrite: false }));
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

    // ================= city street at night (x ~ 0): road along z, gas station on the right, police station at the end =================
    const b = new Batch();
    b.add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), M.asphalt);
    for (let z = -78; z < 56; z += 6) b.add(new THREE.PlaneGeometry(0.18, 2.6).rotateX(-Math.PI / 2).translate(0, 0.01, z), M.lane);
    for (const sd of [-1, 1]) b.add(B(sd < 0 ? -9 : 5, 0, -80, sd < 0 ? -5 : 9, 0.15, 58), M.walk);
    // building blocks on both sides (the right side opens for the gas station)
    let bi = 0;
    for (const sd of [-1, 1]) for (let z = -78; z < 50; ) {
      const w = 9 + 5 * hh(bi, 1), hgt = 7 + 10 * hh(bi, 2), x0 = sd < 0 ? -24 : 9.2, x1 = sd < 0 ? -9.2 : 24;
      if (sd > 0 && z + w > 12 && z < 36) { z = 36; continue; }
      b.add(B(x0, 0, z, x1, hgt, z + w - 0.5), bi % 3 === 0 ? M.brick : bi % 3 === 1 ? M.stoneW : M.cityA);
      b.add(B(sd < 0 ? x1 - 0.05 : x0 - 0.15, hgt - 0.2, z - 0.1, sd < 0 ? x1 + 0.15 : x0 + 0.05, hgt + 0.25, z + w - 0.4), M.trim);
      const face = sd < 0 ? x1 + 0.02 : x0 - 0.02;
      for (let y = 3; y < hgt - 1.5; y += 3) for (let zz = z + 1.4; zz < z + w - 1.6; zz += 2.4) {
        const k = hh(bi * 31 + y * 7 + zz, 4), mat = k < 0.12 ? fireWin : k < 0.3 ? winWarm : M.winDark;
        const g = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.4).rotateY(sd < 0 ? Math.PI / 2 : -Math.PI / 2).translate(face, y, zz), mat); R.add(g);
        if (k < 0.12) this.glows.push({ pos: [face + (sd < 0 ? 1 : -1), y, zz], s: 4, col: "rgba(255,120,40,0.7)", set: "street" });
      }
      // shop fronts at street level
      b.add(B(sd < 0 ? x1 : x0 - 0.06, 0.15, z + 0.8, sd < 0 ? x1 + 0.06 : x0, 2.4, z + w - 1.3), M.winDark);
      bi++; z += w;
    }
    // street lamps (a few still on)
    for (let z = -60; z < 52; z += 14) for (const sd of [-1, 1]) {
      const x = sd * 5.6;
      b.add(cyl(0.07, 0.06, 5.2, 8).translate(x, 0.15, z), M.metal);
      b.add(B(x - sd * 0.9, 5.2, z - 0.12, x + sd * 0.05, 5.32, z + 0.12), M.metal);
      if (((z / 14) | 0) % 2 === (sd > 0 ? 0 : 1)) this.glows.push({ pos: [x - sd * 0.8, 5.1, z], s: 3.2, col: "rgba(255,210,150,0.6)", set: "street" });
    }
    // abandoned cars
    const car = (x: number, z: number, yaw: number, mat: THREE.Material) => {
      const m = new THREE.Matrix4().makeRotationY(yaw).premultiply(at(x, 0, z));
      b.add(B(-0.9, 0.3, -2.1, 0.9, 1.0, 2.1).applyMatrix4(m), mat);
      b.add(B(-0.8, 1.0, -1.0, 0.8, 1.55, 1.1).applyMatrix4(m), mat);
      b.add(B(-0.82, 1.05, -0.95, 0.82, 1.48, 1.05).applyMatrix4(m), M.winDark);
      for (const [dx, dz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14).rotateZ(Math.PI / 2).translate(dx, 0.34, dz).applyMatrix4(m), M.tire);
    };
    car(-3.0, -14, 0.4, M.carRed); car(3.2, -24, -0.2, M.carBlue); car(-2.6, 26, 2.8, M.carBlue); car(-3.2, 40, 0.1, M.carRed);
    // the police car Leon came in (lights on top)
    car(2.6, 11, 0.05, M.police);
    b.add(B(2.2, 1.55, 10.7, 3.0, 1.7, 11.0), M.metal);
    // gas station: lot, canopy on four posts, two pumps, the shop
    b.add(B(9, 0, 12, 26, 0.12, 36), M.concrete);
    b.add(B(10.5, 4.2, 16, 19.5, 4.8, 28), M.trim); b.add(B(10.45, 4.2, 15.95, 19.55, 4.35, 28.05), M.carRed);
    for (const [x, z] of [[11.2, 17], [18.8, 17], [11.2, 27], [18.8, 27]]) b.add(cyl(0.18, 0.18, 4.1, 10).translate(x, 0.12, z), M.trim);
    for (const z of [20, 24]) { b.add(B(14.6, 0.12, z - 0.4, 15.4, 1.6, z + 0.4), M.trim); b.add(B(14.55, 0.9, z - 0.3, 14.6, 1.4, z + 0.3), M.winDark); }
    b.add(B(19, 0, 29, 26, 3.6, 35.5), M.brick);
    const shop = new THREE.Mesh(new THREE.PlaneGeometry(5, 2).rotateY(-Math.PI / 2).translate(18.98, 1.4, 32), winWarm); R.add(shop);
    this.glows.push({ pos: [17.8, 1.6, 32], s: 4, col: "rgba(255,200,130,0.6)", set: "street" });
    const under = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 11.4).rotateX(Math.PI / 2).translate(15, 4.18, 22), canopyLight); R.add(under);
    for (const z of [19, 25]) this.glows.push({ pos: [15, 3.9, z], s: 4.5, col: "rgba(220,235,255,0.5)", set: "street" });
    // the motorcycle by the pumps
    b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 16).rotateZ(Math.PI / 2).translate(13.2, 0.45, 20.2), M.tire);
    b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 16).rotateZ(Math.PI / 2).translate(13.2, 0.45, 21.8), M.tire);
    b.add(B(13.08, 0.6, 20.3, 13.32, 0.95, 21.7), M.carRed); b.add(B(13.1, 0.95, 20.6, 13.3, 1.05, 21.3), M.darkWood);
    b.add(B(12.85, 1.15, 21.65, 13.55, 1.2, 21.7), M.metal);
    // the police station: a stone block with columns and steps at the end of the street
    b.add(B(-16, 0, 60, 16, 12, 80, 6), M.stoneW);
    b.add(B(-16.3, 11.6, 59.7, 16.3, 12.4, 80.3), M.trim);
    b.add(B(-6, 0, 56.6, 6, 0.3, 60), M.trim); b.add(B(-5.4, 0.3, 57.4, 5.4, 0.6, 60), M.trim);
    for (const x of [-4.4, -2.2, 2.2, 4.4]) b.add(cyl(0.34, 0.3, 6.2, 16).translate(x, 0.6, 58.4), M.trim);
    b.add(B(-5.6, 6.8, 57.6, 5.6, 7.6, 60), M.trim);
    b.add(new THREE.ConeGeometry(6.6, 2.0, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.3).translate(0, 8.6, 59.2), M.trim);
    b.add(B(-1.4, 0.6, 59.9, 1.4, 4.0, 59.98), M.darkWood); b.add(B(-0.04, 0.6, 59.86, 0.04, 4.0, 59.9), M.metal);
    b.add(B(-1.5, 2.2, 59.84, 1.5, 2.32, 59.88), M.metal); // the bar across the doors
    for (const y of [1.8, 6.8]) for (let x = -14; x <= 14; x += 3.4) {
      if (Math.abs(x) < 6.2) continue;
      const lw = ((x * 3) | 0) % 4 === 0;
      b.add(B(x - 0.75, y - 0.1, 59.9, x + 0.75, y + 2.4, 59.96), M.trim);
      const g = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.1).rotateY(Math.PI).translate(x, y + 1.1, 59.88), lw ? winWarm : M.winDark); R.add(g);
      if (lw) this.glows.push({ pos: [x, y + 1.1, 59.3], s: 3, col: "rgba(255,190,110,0.6)", set: "street" });
    }
    // the old streetcar (x -1.8, along z -30..-18) on its rails, pole up to the wire
    for (const dx of [-0.75, 0.75]) b.add(B(-1.8 + dx - 0.05, 0, -60, -1.8 + dx + 0.05, 0.04, 10), M.rail);
    b.add(B(-3.3, 0.45, -30, -0.3, 3.3, -18), M.carRed);
    b.add(B(-3.32, 1.3, -30.02, -0.28, 1.45, -17.98), M.trainStripe);
    b.add(B(-3.2, 3.3, -29.8, -0.4, 3.55, -18.2), M.roofM);
    b.add(B(-1.85, 3.55, -25, -1.75, 5.6, -24.9), M.metal);
    b.add(B(-1.9, 5.6, -40, -1.7, 5.66, 10), M.metal);
    for (const z of [-29, -19]) for (const x of [-2.9, -0.7]) b.add(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 14).rotateZ(Math.PI / 2).translate(x, 0.4, z), M.tire);
    for (let z = -29; z < -18.6; z += 1.6) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.95).rotateY(Math.PI / 2).translate(-0.27, 2.25, z + 0.7), winWarm); R.add(w);
    }
    b.add(B(-0.29, 0.45, -21.3, -0.25, 2.8, -20.2), M.darkWood); // the door
    this.glows.push({ pos: [-0.1, 2.3, -24], s: 3, col: "rgba(255,200,130,0.5)", set: "street" });
    // the clock tower at the far end of the street (z -96)
    b.add(B(-14, 0, -104, 14, 0.2, -86), M.concrete);
    b.add(B(-4, 0, -100, 4, 20, -92, 4), M.stoneW);
    b.add(B(-4.3, 20, -100.3, 4.3, 20.6, -91.7), M.trim);
    b.add(B(-3.2, 20.6, -99.2, 3.2, 25, -92.8, 2), M.stoneW);
    b.add(new THREE.ConeGeometry(4.9, 5, 4, 1).rotateY(Math.PI / 4).translate(0, 27.5, -96), M.roofM);
    for (const y of [3, 8, 13]) b.add(B(-1, y, -91.96, 1, y + 2.6, -91.9), M.winDark);
    b.add(B(-1.4, 0.2, -91.96, 1.4, 2.8, -91.9), M.darkWood);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40).translate(0, 22.8, -92.75), new THREE.MeshBasicMaterial({ map: clockTex() }));
    clock.rotation.set(0, 0, 0); R.add(clock);
    this.glows.push({ pos: [0, 22.8, -92.3], s: 7, col: "rgba(255,230,170,0.55)", set: "street" });
    b.build(R);

    // ---- the truck that crashes across the street (posed per frame) ----
    const tk = new Batch();
    tk.add(B(-4.2, 0.5, -1.3, 1.8, 3.4, 1.3), M.truck); tk.add(B(1.8, 0.5, -1.2, 4.0, 2.8, 1.2), M.truckDark);
    tk.add(B(3.95, 1.6, -1.0, 4.02, 2.5, 1.0), M.winDark);
    for (const x of [-3.2, -1.2, 3.0]) for (const z of [-1.3, 1.3]) tk.add(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16).rotateX(Math.PI / 2).translate(x, 0.5, z), M.tire);
    tk.build(this.truckG); R.add(this.truckG);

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

    // ================= sewer (x 500): green water channel, two walkways, vaulted ceiling, pipes =================
    const sw = new Batch(), rx = RX;
    sw.add(new THREE.PlaneGeometry(4, 60).rotateX(-Math.PI / 2).translate(rx, -0.7, -10), M.sludge);
    for (const sd of [-1, 1]) {
      sw.add(B(rx + sd * 2 - (sd > 0 ? 0 : 1.6), -0.7, -40, rx + sd * 2 + (sd > 0 ? 1.6 : 0), 0, 20), M.sewerStone);
      sw.add(B(sd < 0 ? rx - 3.7 : rx + 3.6, -0.7, -40, sd < 0 ? rx - 3.6 : rx + 3.7, 3.2, 20, 4), M.sewerStone);
      for (const y of [2.2, 2.6]) sw.add(new THREE.CylinderGeometry(0.16, 0.16, 60, 10).rotateX(Math.PI / 2).translate(rx + sd * 3.35, y, -10), M.pipe);
    }
    // the vault: stepped boxes up to the crown
    for (let k = 0; k < 6; k++) { const a = (k / 6) * (Math.PI / 2), x = 3.6 * Math.cos(a), y = 3.2 + 1.6 * Math.sin(a);
      for (const sd of [-1, 1]) sw.add(B(rx + sd * x - 0.4, y, -40, rx + sd * x + 0.4, y + 0.4, 20), M.sewerStone); }
    sw.add(new THREE.PlaneGeometry(7.4, 60).rotateX(Math.PI / 2).translate(rx, 4.8, -10), M.sewerDark);
    for (let z = 16; z > -40; z -= 7) for (const sd of [-1, 1]) sw.add(B(rx + sd * 3.6 - 0.25, -0.7, z - 0.25, rx + sd * 3.6 + 0.25, 4.6, z + 0.25), M.sewerDark); // ribs
    sw.add(B(rx - 3.7, -0.7, -40, rx + 3.7, 5, -39.9), M.sewerDark);
    sw.build(R);
    for (let z = 10; z > -36; z -= 9) this.glows.push({ pos: [rx + (z % 2 ? 3 : -3), 3.6, z], s: 3.2, col: "rgba(120,255,140,0.5)", set: "sewer" });

    // ================= subway tunnel (x 560): the train stays put, the tunnel slides past (tunnelAt) =================
    const tn = new Batch(), kx = KX;
    tn.add(new THREE.PlaneGeometry(7, 600).rotateX(-Math.PI / 2).translate(kx, 0, 0), M.concrete);
    for (const sd of [-1, 1]) tn.add(new THREE.PlaneGeometry(600, 5).rotateY(-sd * Math.PI / 2).translate(kx + sd * 3.5, 2.5, 0), M.tunnelWall);
    tn.add(new THREE.PlaneGeometry(7, 600).rotateX(Math.PI / 2).translate(kx, 5, 0), M.tunnelWall);
    for (const dx of [-0.75, 0.75]) tn.add(B(kx + dx - 0.06, 0.12, -300, kx + dx + 0.06, 0.26, 300), M.rail);
    for (let z = -300; z < 300; z += 1.2) tn.add(B(kx - 1.3, 0, z, kx + 1.3, 0.12, z + 0.3), M.sleeper);
    for (let z = -300; z < 300; z += 9) for (const sd of [-1, 1]) {
      tn.add(B(kx + sd * 3.5 - 0.2, 0, z, kx + sd * 3.5 + 0.2, 5, z + 0.5), M.sewerDark);
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25).rotateY(-sd * Math.PI / 2).translate(kx + sd * 3.46, 3.6, z + 4.5), panel); lamp.layers.set(NOINK); this.tunnel.add(lamp);
    }
    tn.build(this.tunnel); R.add(this.tunnel);
    // the train: three cars, nose toward +z, rear platform at z -20.5
    const tr = new Batch();
    const cars: [number, number][] = [[-20, -5.4], [-5, 9.6], [10, 25]];
    cars.forEach(([z0, z1]) => {
      tr.add(B(kx - 1.5, 0.6, z0, kx + 1.5, 3.6, z1), M.trainBody);
      tr.add(B(kx - 1.52, 1.7, z0, kx + 1.52, 1.85, z1), M.trainStripe);
      tr.add(B(kx - 1.4, 3.6, z0 + 0.2, kx + 1.4, 3.9, z1 - 0.2), M.roofM);
      for (let z = z0 + 1.4; z < z1 - 1; z += 2.2) for (const sd of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9).rotateY(sd * Math.PI / 2).translate(kx + sd * 1.53, 2.45, z + 0.6), winWarm); R.add(w);
      }
    });
    tr.add(B(kx - 1.5, 0.6, -21.2, kx + 1.5, 0.75, -20), M.metal); // rear platform
    for (const x of [-1.45, 1.45]) tr.add(B(kx + x - 0.04, 0.75, -21.2, kx + x + 0.04, 1.7, -20), M.metal);
    tr.add(B(kx - 1.5, 1.65, -21.25, kx + 1.5, 1.72, -21.15), M.metal);
    tr.add(B(kx - 0.6, 0.75, -20.02, kx + 0.6, 2.9, -19.96), M.winDark);
    tr.build(R);
    this.glows.push({ pos: [kx, 3.0, 25.2], s: 4, col: "rgba(255,230,170,0.8)", set: "tunnel" });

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
    h.add(new THREE.PlaneGeometry(2.4, 18).rotateX(-Math.PI / 2).translate(hx, 0.01, 0), M.carpet);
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
    c.add(new THREE.PlaneGeometry(1.0, 28).rotateX(-Math.PI / 2).translate(cx, 0.01, -10), M.carpet);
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
    c.add(new THREE.CircleGeometry(0.7, 24).rotateX(-Math.PI / 2).translate(cx + 0.6, 0.015, -14.0), M.blood);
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
    isl.add(new THREE.PlaneGeometry(1000, 1000).rotateX(-Math.PI / 2).translate(ix, -4, 0), water);
    isl.add(cyl(78, 70, 6, 40).translate(ix, -6, 0), rock);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.3, r = 70 + 6 * hh(i, 3);
      isl.add(new THREE.ConeGeometry(6 + 5 * hh(i, 4), 8 + 10 * hh(i, 5), 6).translate(ix + Math.cos(a) * r, 0, Math.sin(a) * r), rock); }
    isl.add(new THREE.PlaneGeometry(60, 50).rotateX(-Math.PI / 2).translate(ix, 0.01, 0), M.concrete);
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

    // ================= Antarctic base (x -1300): snow, ice blocks, hangars, a runway =================
    const snow = lam("cvsnow", () => ({ map: rep(noisy("cvsnow", "#e6ecf2", ["rgba(255,255,255,0.3)", "rgba(120,140,170,0.12)"], 4000, 4), 30, 30) }));
    const ice = lam("cvice", () => ({ color: "#a8c8e0" })), hang = lam("cvhangar", () => ({ color: "#8a929c" }));
    const sb = new Batch(), sx = SX;
    sb.add(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2).translate(sx, 0, 0), snow);
    sb.add(new THREE.PlaneGeometry(260, 10).rotateX(-Math.PI / 2).translate(sx, 0.02, 60), M.asphalt);
    for (let x = -120; x < 130; x += 8) sb.add(new THREE.PlaneGeometry(3, 0.3).rotateX(-Math.PI / 2).translate(sx + x, 0.03, 60), M.lane);
    for (const [x, z, w, d, h2] of [[-20, 24, 14, 8, 7], [0, 30, 18, 10, 9], [20, 22, 12, 8, 6]]) {
      sb.add(B(sx + x - w / 2, 0, z - d / 2, sx + x + w / 2, h2, z + d / 2), hang);
      sb.add(B(sx + x - w / 2 - 0.1, h2 - 0.6, z - d / 2 - 0.1, sx + x + w / 2 + 0.1, h2 - 0.2, z + d / 2 + 0.1), M.tape);
      sb.add(B(sx + x - 2, 0, z - d / 2 - 0.05, sx + x + 2, 4, z - d / 2), M.winDark);
    }
    for (let i = 0; i < 40; i++) { const a = hh(i, 8) * Math.PI * 2, d = 90 + 220 * hh(i, 9), x = sx + Math.cos(a) * d, z = Math.sin(a) * d;
      sb.add(new THREE.ConeGeometry(10 + 20 * hh(i, 10), 14 + 40 * hh(i, 11), 5).translate(x, 0, z), ice); }
    sb.build(R);
    for (const x of [-20, 0, 20]) this.glows.push({ pos: [sx + x, 3, 18], s: 4, col: "rgba(255,220,160,0.6)", set: "snow" });

    // ---- cargo plane (nose toward +z, origin under its centre) ----
    const pb = new Batch(), pm = lam("cvplane", () => ({ color: "#c8ccd2" })), pd = lam("cvplanedark", () => ({ color: "#5a6270" }));
    pb.add(new THREE.CylinderGeometry(1.4, 1.4, 16, 16).rotateX(Math.PI / 2).translate(0, 2.4, 0), pm);
    pb.add(new THREE.ConeGeometry(1.4, 3, 16).rotateX(Math.PI / 2).translate(0, 2.4, 9.5), pm);
    pb.add(B(-11, 2.8, -1.2, 11, 3.1, 1.6), pm);
    pb.add(B(-4, 3.0, -9, 4, 3.2, -7.4), pm); pb.add(B(-0.12, 3.0, -9, 0.12, 6.4, -7.2), pd);
    for (const x of [-5, 5]) pb.add(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 12).rotateX(Math.PI / 2).translate(x, 2.4, 0.6), pd);
    pb.add(B(-1.0, 2.9, 8.0, 1.0, 3.4, 8.7), M.heliGlass);
    for (const x of [-1.2, 1.2]) pb.add(B(x - 0.1, 0, -0.5, x + 0.1, 1.2, 0.5), pd);
    pb.build(this.plane); R.add(this.plane);

    // ================= city at dawn =================
    const ct = new Batch(), tx = TX;
    ct.add(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2).translate(tx, 0, 0), M.cityGround);
    for (let i = 0; i < 90; i++) {
      const a = hh(i, 4) * Math.PI * 2, d = 45 + 200 * hh(i, 5), x = tx + Math.cos(a) * d, z = 80 + Math.sin(a) * d;
      if (Math.abs(x - tx) < 14 && z < 80) continue;
      const w = 8 + 10 * hh(i, 6), hgt = 12 + 34 * hh(i, 7);
      ct.add(B(x - w / 2, 0, z - w / 2, x + w / 2, hgt, z + w / 2), i % 2 ? M.cityA : M.cityB);
    }
    // the white tower with one hole for the lit office (x -1.6..1.6, y 39..41.8 on the front)
    ct.add(B(tx - 7, 0, 75, tx + 7, 60, 87), M.tower);
    ct.add(B(tx - 7, 0, 73, tx + 7, 39, 75), M.tower);
    ct.add(B(tx - 7, 41.8, 73, tx + 7, 60, 75), M.tower);
    ct.add(B(tx - 7, 39, 73, tx - 1.6, 41.8, 75), M.tower);
    ct.add(B(tx + 1.6, 39, 73, tx + 7, 41.8, 75), M.tower);
    for (let y = 3; y < 60; y += 3) if (y !== 39) ct.add(B(tx - 7.02, y + 0.9, 72.96, tx + 7.02, y + 1.9, 73), M.towerBand);
    ct.add(B(tx - 1.2, 39, 73.55, tx + 1.2, 39.8, 73.95), M.darkWood); // desk
    ct.build(R);
    const ow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.8).rotateY(Math.PI).translate(tx, 40.4, 74.97), office); R.add(ow);
    this.glows.push({ pos: [tx, 40.4, 74.9], s: 5, col: "rgba(255,200,130,0.35)", set: "city" });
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
    const tint: C3 = s.tint ?? [1, 1, 1];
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
    if (set0 === "snow") { this.fog.near = 80; this.fog.far = 700; }
    if (set0 === "tunnel") { this.fog.near = 20; this.fog.far = 160; }
    scene.fog = this.fog; scene.background = null;
    const moonDir = V(-0.25, 0.32, 1).normalize();
    this.moon.visible = !s.inside && !dawn;
    this.moon.position.copy(cam.position).addScaledVector(moonDir, 900);
    this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.6)));
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);

    // helicopter
    const H = heliAt(f);
    this.heli.visible = H.vis;
    this.heli.position.set(...H.pos); this.heli.rotation.set(H.pitch, H.yaw, H.roll, "YXZ");
    this.rotor.rotation.y = H.rotor; this.tailRotor.rotation.x = H.rotor * 1.7;
    const P = planeAt(f);
    this.plane.visible = P.vis; this.plane.position.set(...P.pos); this.plane.rotation.set(P.pitch, P.yaw, 0, "YXZ");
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
    if (set === "city" && !s.dawn) for (const [x, y, z] of [[TX - 25, 5, 60], [TX + 30, 6, 55], [TX + 8, 4, 120], [TX - 50, 5, 95], [TX + 55, 6, 110]] as V3[]) fire(x, y, z, 34, 0.9);
    if (set === "city" && s.dawn) for (const [x, y, z] of [[TX - 30, 6, 130], [TX + 40, 8, 110]] as V3[]) fire(x, y, z, 30, 0.35);
    if (set === "street") fire(-12, 3, -40, 18, 0.7);
    const fstart = (c: string) => SHOTS.find((x) => x.crowd === c)!.a;
    if (set === "island" && (s.crowd !== "island" && (s.crowd !== "attack" || f > fstart("attack") + 40))) for (const [x, y, z] of [[IX - 12, 5, -6], [IX + 10, 7, -10], [IX - 2, 9, -14]] as V3[]) fire(x, y, z, s.crowd === "attack" ? 22 : 10, 0.8);
    if (s.crowd === "escape" && f > fstart("escape") + 48) for (const [x, y, z] of [[SX - 14, 6, 26], [SX + 4, 8, 30], [SX + 18, 5, 24]] as V3[]) fire(x, y, z, 26, 0.9);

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

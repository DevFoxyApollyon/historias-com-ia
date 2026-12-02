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
import { FPS, SHOTS, camAt, ShotDef, V3, flashAt, alarmAt, heliAt, tankBroken, HX, CX, LX, TX, RX, KX, C3 } from "./story";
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
const setOf = (s: ShotDef) => (s.crowd === "marcus" ? "hall" : ["cabin", "standoff", "save", "billyClose"].includes(s.crowd) ? "cabin"
  : s.inside ? "lab" : s.crowd === "city" ? "city" : ["train", "facility", "explode"].includes(s.crowd) ? "train" : "forest");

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
      cabWall: lam("re0cabwall", () => ({ color: "#6a4430" })), seat: lam("re0seat", () => ({ color: "#7a2a2e" })), towerBand: lam("re1towerband", () => ({ color: "#59647a" })),
    };
    const winWarm = glowBasic([2.2, 1.5, 0.7]), winBlue = glowBasic([0.3, 0.42, 0.7]), screen = glowBasic([0.5, 1.6, 1.1]);
    const panel = glowBasic([2.4, 2.5, 2.6]), office = glowBasic([1.3, 0.95, 0.6]);

    // ================= forest + mansion =================
    const b = new Batch();
    b.add(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), M.ground);
    b.add(new THREE.PlaneGeometry(3, 40).rotateX(-Math.PI / 2).translate(0, 0.01, 21), M.dirt);
    // trees, keeping the clearing, the path and the mansion free
    const free = (x: number, z: number) => Math.hypot(x, z) < 10 || (Math.abs(x) < 4.5 && z > -2 && z < 44) || (Math.abs(x) < 22 && z > 36 && z < 66)
      || (Math.abs(x) < 3.5 && z > -40 && z < -10);
    let n = 0;
    for (let i = 0; i < 900 && n < 260; i++) {
      const x = -80 + 160 * hh(i, 1), z = -80 + 200 * hh(i, 2);
      if (free(x, z)) continue;
      const kinds: VegKind[] = ["cone", "cone", "tall", "round"];
      addVeg(b, kinds[i % 4], x, 0, z, 7 + 6 * hh(i, 3), i * 17 + 3, Math.hypot(x, z) > 30 ? 2 : 1);
      n++;
    }
    // police tape between two trees on the trail
    // the military truck lying on its side on the trail (cargo box, cab, wheels sticking out sideways)
    b.add(B(-1.3, 0, -31, 1.3, 2.4, -25), M.truck); b.add(B(-1.32, 0.9, -31.02, 1.32, 1.05, -24.98), M.truckDark);
    b.add(B(-1.2, 0, -25, 1.2, 2.0, -22.6), M.truck); b.add(B(-1.0, 0.4, -22.62, 1.0, 1.4, -22.55), M.heliGlass);
    for (const z of [-30, -27, -23.6]) for (const y of [0.55, 1.85]) b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16).rotateZ(Math.PI / 2).translate(1.45, y, z), M.tire);
    // mansion: main block, two corner towers, facade details
    b.add(B(-16, 0, 42, 16, 11, 62, 6), M.stoneW);
    for (const x of [-16.6, 12.6]) b.add(B(x, 0, 41.4, x + 4, 14, 45.4, 6), M.stoneW);
    for (const x of [-16.8, 12.4]) b.add(B(x, 14, 41.2, x + 4.4, 14.4, 45.6), M.roofM);
    for (const [x0, z0, x1, z1] of [[-16.3, 41.7, 16.3, 42.3], [-16.3, 61.7, 16.3, 62.3], [-16.3, 41.7, -15.7, 62.3], [15.7, 41.7, 16.3, 62.3]]) b.add(B(x0, 10.8, z0, x1, 11.3, z1), M.trim); // cornice ring
    b.add(B(-16.3, 5.3, 41.85, 16.3, 5.55, 42.1), M.trim); // floor band
    for (const [x0, x1] of [[-16, -12.6], [-12.6, 16]]) b.add(B(x0, 11.3, 42, x1, 11.9, 42.3), M.trim); // parapet front
    b.add(B(-16, 11.3, 61.7, 16, 11.9, 62), M.trim); b.add(B(-16, 11.3, 42, -15.7, 11.9, 62), M.trim); b.add(B(15.7, 11.3, 42, 16, 11.9, 62), M.trim);
    b.add(B(-16, 11.0, 42, 16, 11.02, 62), M.roofM);
    b.add(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2).translate(0, 11.04, 52), M.pad);
    // porch: steps, columns, pediment, double door
    b.add(B(-3.5, 0, 40.2, 3.5, 0.25, 42), M.trim); b.add(B(-3, 0.25, 40.8, 3, 0.5, 42), M.trim);
    for (const x of [-2.9, 2.5]) b.add(cyl(0.22, 0.2, 4.6, 14).translate(x + 0.2, 0.5, 40.9), M.trim);
    b.add(B(-3.4, 5.1, 40.5, 3.4, 5.6, 42), M.trim);
    b.add(B(-1.3, 0.5, 41.9, 1.3, 3.7, 41.98), M.darkWood);
    b.add(B(-0.03, 0.5, 41.86, 0.03, 3.7, 41.92), M.wood);
    // windows: two rows, most dark, a few lit
    const lit = new Set([2, 9, 13]);
    let wi = 0;
    for (const y of [1.6, 6.6]) for (let x = -14; x <= 14; x += 3.5) {
      if (Math.abs(x) < 2.5 && y < 5) continue;
      wi++;
      b.add(B(x - 0.85, y - 0.15, 41.9, x + 0.85, y + 2.55, 41.96), M.trim);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2).rotateY(Math.PI).translate(x, y + 1.15, 41.88), lit.has(wi) ? winWarm : M.winDark);
      R.add(glass);
      b.add(B(x - 0.04, y, 41.82, x + 0.04, y + 2.3, 41.88), M.darkWood); b.add(B(x - 0.7, y + 1.1, 41.82, x + 0.7, y + 1.18, 41.88), M.darkWood);
      if (lit.has(wi)) this.glows.push({ pos: [x, y + 1.1, 41.4], s: 4, col: "rgba(255,190,110,0.8)", set: "forest" });
    }
    b.build(R);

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

    // ================= train in the woods + the old training facility (x 500) =================
    const tr = new Batch(), rx = RX;
    tr.add(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2).translate(rx, 0, 0), M.ground);
    for (const dx of [-0.75, 0.75]) tr.add(B(rx + dx - 0.06, 0.12, -70, rx + dx + 0.06, 0.26, 30), M.rail);
    for (let z = -70; z < 30; z += 1.2) tr.add(B(rx - 1.3, 0, z, rx + 1.3, 0.12, z + 0.3), M.sleeper);
    const cars: [number, number][] = [[-30, -15.4], [-15, -0.4], [0, 14.6], [15, 23]];
    cars.forEach(([z0, z1], ci) => {
      tr.add(B(rx - 1.6, 0.7, z0, rx + 1.6, 4.0, z1), M.trainBody);
      tr.add(B(rx - 1.62, 2.0, z0, rx + 1.62, 2.12, z1), M.trainStripe);
      tr.add(B(rx - 1.5, 4.0, z0 + 0.2, rx + 1.5, 4.3, z1 - 0.2), M.roofM);
      for (const z of [z0 + 1.6, z1 - 1.6]) for (const dx of [-0.8, 0.8]) tr.add(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 14).rotateZ(Math.PI / 2).translate(rx + dx, 0.5, z), M.tire);
      if (ci < 3) for (let z = z0 + 1.5; z < z1 - 1; z += 2.2) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0).rotateY(-Math.PI / 2).translate(rx - 1.63, 2.75, z + 0.6), winWarm); R.add(w);
        if (((z * 7) | 0) % 3 === 0) this.glows.push({ pos: [rx - 2.2, 2.75, z + 0.6], s: 2.6, col: "rgba(255,190,110,0.55)", set: "train" });
      }
    });
    this.glows.push({ pos: [rx, 3.2, 23.4], s: 4, col: "rgba(255,230,170,0.8)", set: "train" });
    // the facility: a grey block with a clock tower
    tr.add(B(rx - 10, 0, 30, rx + 10, 12, 48), M.concrete);
    tr.add(B(rx - 2.5, 12, 34, rx + 2.5, 19, 39), M.concrete); tr.add(B(rx - 2.8, 19, 33.7, rx + 2.8, 19.5, 39.3), M.roofM);
    tr.add(B(rx - 10.3, 11.8, 29.7, rx + 10.3, 12.3, 48.3), M.trim);
    tr.add(B(rx - 1.8, 0, 29.9, rx + 1.8, 3.6, 29.98), M.darkWood);
    for (const y of [2, 6.5]) for (let x = -8.2; x <= 8.2; x += 2.7) {
      if (Math.abs(x) < 2.2 && y < 4) continue;
      tr.add(B(rx + x - 0.6, y, 29.9, rx + x + 0.6, y + 2, 29.96), M.winDark);
    }
    for (let i = 0; i < 500; i++) {
      const x = rx - 70 + 140 * hh(i, 31), z = -80 + 160 * hh(i, 32);
      if (Math.abs(x - rx) < 9 && z < 52) continue;
      if (Math.abs(x - rx) < 14 && z > 26 && z < 52) continue;
      addVeg(tr, i % 3 ? "cone" : "tall", x, 0, z, 7 + 5 * hh(i, 33), i * 13 + 5, 2);
    }
    tr.build(R);

    // ================= train cabin (x 560): seats both sides, aisle, windows, leeches on the walls =================
    const kb = new Batch(), kx = KX;
    kb.add(new THREE.PlaneGeometry(3, 20).rotateX(-Math.PI / 2).translate(kx, 0, 0), M.carpet);
    kb.add(new THREE.PlaneGeometry(3, 20).rotateX(Math.PI / 2).translate(kx, 2.6, 0), M.ceil);
    kb.add(new THREE.PlaneGeometry(20, 2.6).rotateY(Math.PI / 2).translate(kx - 1.5, 1.3, 0), M.cabWall);
    kb.add(new THREE.PlaneGeometry(20, 2.6).rotateY(-Math.PI / 2).translate(kx + 1.5, 1.3, 0), M.cabWall);
    kb.add(new THREE.PlaneGeometry(3, 2.6).translate(kx, 1.3, -10), M.cabWall);
    kb.add(new THREE.PlaneGeometry(3, 2.6).rotateY(Math.PI).translate(kx, 1.3, 10), M.cabWall);
    for (let z = -8; z <= 8; z += 1.8) for (const sd of [-1, 1]) {
      kb.add(B(kx + sd * 0.55, 0, z - 0.25, kx + sd * 1.45, 0.45, z + 0.25), M.seat);
      kb.add(B(kx + sd * 0.55, 0.45, z - 0.3, kx + sd * 1.45, 1.15, z - 0.18), M.seat);
    }
    for (let z = -8; z <= 8; z += 3.6) for (const sd of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8).rotateY(-sd * Math.PI / 2).translate(kx + sd * 1.48, 1.6, z), winBlue); R.add(w);
    }
    for (let z = -8; z <= 8; z += 4) this.glows.push({ pos: [kx, 2.3, z], s: 1.8, col: "rgba(255,210,140,0.55)", set: "cabin" });
    kb.build(R);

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
    c.add(new THREE.CircleGeometry(0.9, 24).rotateX(-Math.PI / 2).translate(cx + 0.1, 0.015, -4.0), M.blood);
    c.add(B(cx - 0.85, 0, -4.05, cx + 0.75, 0.26, -3.65), M.body);
    c.add(new THREE.SphereGeometry(0.15, 12, 8).translate(cx + 0.88, 0.15, -3.85), M.body);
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
    const tLiq = new THREE.Mesh(cyl(1.5, 1.5, 3.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.0, 0.6), transparent: true, opacity: 0.35, depthWrite: false }));
    const tGlass = new THREE.Mesh(cyl(1.6, 1.6, 3.8), new THREE.MeshBasicMaterial({ color: "#e0fff4", transparent: true, opacity: 0.16, depthWrite: false }));
    for (const m of [tLiq, tGlass]) { m.position.set(lx, 0.4, -9.4); m.layers.set(NOINK); m.renderOrder = 2; R.add(m); this.tank.push(m); }
    this.glows.push({ pos: [lx, 2.2, -8.0], s: 4.5, col: "rgba(110,255,170,0.45)", set: "lab" });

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
    const dawn = !!s.dawn;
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
    if (s.crowd === "explode") for (const [x, y, z] of [[RX - 5, 8, 32], [RX + 4, 10, 36], [RX, 15, 35]] as V3[])
      st.fx.push({ key: "glow|fire", cw: 256, ch: 256, draw: glowDraw("rgba(255,140,40,0.9)"), x, y, z, w: 26, h: 26, soft: true, op: Math.min(1, (f - s.a) / 18) } as FxPlace);
    // smoke trail behind the falling helicopter
    if (H.vis && H.smoke && (s.crowd === "flying" || (s.crowd === "crash" && f < s.a + 90))) for (let i = 0; i < 6; i++) {
      const u = i / 6, k = Math.round(((t * 2 + u) % 1) * 8) / 8;
      st.fx.push({ key: `puff|${k}`, cw: 300, ch: 300, draw: (p: Pen) => fxPuff(p, 0.3 + 0.5 * k), x: H.pos[0] + 1.5 * i * 0.6, y: H.pos[1] + 1.8 + 0.4 * i, z: H.pos[2] - 1.5 * i,
        w: 2 + i * 0.6, h: 2 + i * 0.6, soft: true, op: 0.7 * (1 - u) } as FxPlace);
    }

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

// "End of Beginning" world (original designs: a generic lakeside city, no real landmarks, logos or signs).
// Sets far apart on x (story.ts):
//   city street (x ~ 0): road along z, brick blocks, an elevated steel track over the road (deck y 6.0-6.45) with a
//     platform on the +x side (z -36..-10); the 2-car train is posed per frame (trainZ).
//   basement (x 200): brick walls, a bare bulb, drums and amps. Stage (x 320): curtain, one spot, mic and guitar.
//   room (x 620): desk with a record player, shelves, a window at sunset.
//   lake highway (x -400): road along z toward the skyline (z 130-300), the lake on the left (x < -410);
//     the man's car is posed per frame (carAt). Night shots light the tower windows and the road lamps.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, addVeg } from "./build";
import { ctex, rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, FxPlace, stage } from "./cast";
import { Pen } from "./toon";
import { FPS, SHOTS, camAt, ShotDef, V3, flashAt, carAt, trainZ, HX, LX, TX, OX, C3 } from "./story";

export const loadKit = async (): Promise<Kit> => ({});

const discTex = () => ctex("eobDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 50, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const noisy = (key: string, base: string, dots: [string, string], n = 3000, sz = 3) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? dots[0] : dots[1]; g.fillRect(r() * 512, r() * 512, sz, sz); }
});
const brickTex = (key: string, base: string, mortar: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 32, row++) for (let x = (row % 2) * -32; x < 512; x += 64) {
    const k = 0.85 + 0.3 * r(); g.fillStyle = base; g.globalAlpha = 1; g.fillRect(x + 3, y + 3, 58, 26);
    g.fillStyle = k > 1 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)"; g.fillRect(x + 3, y + 3, 58, 26);
  }
});
const planksTex = () => ctex("eobplanks", 512, 512, (g, r) => {
  g.fillStyle = "#6a4630"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { g.fillStyle = r() < 0.5 ? "#5e3e2a" : "#74503a"; g.fillRect(i * 64 + 2, 0, 60, 512); g.fillStyle = "#2c1c14"; g.fillRect(i * 64, 0, 3, 512); }
});
const waterTex = () => ctex("eobwater", 512, 512, (g, r) => {
  g.fillStyle = "#c8ccd8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(10,30,60,0.18)"; g.fillRect(r() * 512, r() * 512, 14 + r() * 30, 2); }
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

type Glow = { pos: V3; s: number; col: string; set: string; night?: boolean };
const SETS: Record<string, string> = {
  drive: "lake", skyline: "lake", cityair: "lake", road: "lake", end: "lake", band: "base", stage: "stage", vinyl: "room", phone: "room",
};
const setOf = (s: ShotDef) => SETS[s.crowd] ?? "street";

// night look (cool moonlight), used by shots with night: true
const NIGHT = {
  lit: [0.6, 0.74, 0.9] as C3, shade: [0.16, 0.2, 0.28] as C3, lift: [0.03, 0.05, 0.08] as C3, charTint: [0.8, 0.88, 0.98] as C3,
  sky: ["#33405a", "#26324a", "#1a2238", "#111830", "#0a0f1e"], e: [0, 4, 10, 20, 45], fog: "#1c2434",
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1f2c36", 8, 80);
  private disc: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private carG = new THREE.Group(); private trainG = new THREE.Group(); private nightG = new THREE.Group(); private dayG = new THREE.Group();
  private glows: Glow[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private col = new THREE.Color();
  /** the lake mirrors the sky: unlit, coloured per shot (sunset or night) */
  private waterMat = new THREE.MeshBasicMaterial({ map: rep(waterTex(), 30, 30), fog: false });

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
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2, 2, 2), fog: false, depthWrite: false }));
    this.disc.frustumCulled = false; this.disc.layers.set(NOINK); R.add(this.disc);
    this.hemi = new THREE.HemisphereLight("#3a4290", "#1d1830", 0.5);
    this.sun = new THREE.DirectionalLight("#ffffff", 2);
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k + 10, LOOK.golden.cloud));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2, d = 600 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], transparent: true, depthWrite: false, fog: false }));
      const w = 180 + (i % 4) * 40;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2.4, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    const M = {
      asphalt: lam("eobasphalt", () => ({ map: rep(noisy("eobasph", "#4a4a50", ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.15)"], 6000, 3), 60, 60) })),
      lane: lam("eoblane", () => ({ color: "#e2d8b0" })), walk: lam("eobwalk", () => ({ color: "#9a958a" })), curb: lam("eobcurb", () => ({ color: "#b8b2a4" })),
      brickR: lam("eobbrickR", () => ({ map: rep(brickTex("eobbr1", "#9a4a36", "#6a5a50"), 3, 3) })),
      brickT: lam("eobbrickT", () => ({ map: rep(brickTex("eobbr2", "#b0724a", "#7a6a5c"), 3, 3) })),
      cream: lam("eobcream", () => ({ color: "#d8c8a4" })), stoneW: lam("eobstone", () => ({ color: "#a89c86" })),
      trim: lam("eobtrim", () => ({ color: "#e8dcc0" })), winDark: lam("eobwindark", () => ({ color: "#26303e" })),
      steel: lam("eobsteel", () => ({ color: "#3e5248" })), steelD: lam("eobsteeld", () => ({ color: "#2a3832" })),
      rail: lam("eobrail", () => ({ color: "#6a6460" })), sleeper: lam("eobsleeper", () => ({ color: "#4a3a2e" })),
      trainB: lam("eobtrain", () => ({ color: "#b4b8be" })), trainS: lam("eobtrainstripe", () => ({ color: "#2e5a8a" })), trainD: lam("eobtraindoor", () => ({ color: "#8a9098" })),
      awnR: lam("eobawnR", () => ({ color: "#a8323a" })), awnG: lam("eobawnG", () => ({ color: "#2f6a4a" })), awnB: lam("eobawnB", () => ({ color: "#2e4a7a" })),
      metal: lam("eobmetal", () => ({ color: "#4a4e56" })), tire: lam("eobtire", () => ({ color: "#1c1c20" })),
      carM: lam("eobcar", () => ({ color: "#7a2e2a" })), carBlue: lam("eobcarblue", () => ({ color: "#3a5a7a" })), carGrey: lam("eobcargrey", () => ({ color: "#8a8a86" })),
      seat: lam("eobseat", () => ({ color: "#2e2a2a" })),
      grass: lam("eobgrass", () => ({ map: rep(noisy("eobgrassT", "#8aae52", ["rgba(255,255,200,0.08)", "rgba(0,30,0,0.15)"], 5000, 4), 80, 80) })),
      sand: lam("eobsand", () => ({ color: "#b8a882" })),
      cityA: lam("eobcityA", () => ({ color: "#7a7488" })), cityB: lam("eobcityB", () => ({ color: "#5e6a80" })), cityC: lam("eobcityC", () => ({ color: "#a49a8a" })),
      glass: lam("eobglass", () => ({ color: "#4a6a8e" })), towerBand: lam("eobband", () => ({ color: "#3a4256" })),
      concrete: lam("eobconcrete", () => ({ map: rep(noisy("eobconc", "#7a7872", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.12)"], 4000, 5), 4, 4) })),
      baseBrick: lam("eobbasebrick", () => ({ map: rep(brickTex("eobbr3", "#7a3e30", "#4a3a34"), 2, 1) })),
      wood: lam("eobwood", () => ({ color: "#6a4630" })), darkWood: lam("eobdarkwood", () => ({ color: "#3a2418" })), planks: lam("eobplanksM", () => ({ map: rep(planksTex(), 2, 2) })),
      curtain: lam("eobcurtain", () => ({ color: "#5a1a22" })), black: lam("eobblack", () => ({ color: "#1a1a1e" })),
      drum: lam("eobdrum", () => ({ color: "#c8c0b0" })), drumRed: lam("eobdrumred", () => ({ color: "#8a2a2a" })), rug: lam("eobrug", () => ({ color: "#6a4a6a" })),
      roomWall: lam("eobroomwall", () => ({ color: "#c8b090" })), ceil: lam("eobceil", () => ({ color: "#d8ccb4" })),
      posterA: lam("eobposA", () => ({ color: "#d8a040" })), posterB: lam("eobposB", () => ({ color: "#4a8aa0" })), posterC: lam("eobposC", () => ({ color: "#c05a6a" })),
    };
    const winWarm = glowBasic([2.2, 1.5, 0.7]), winNight = glowBasic([2.0, 1.4, 0.65]), winSun = glowBasic([2.4, 1.3, 0.6]);
    const headL = glowBasic([3, 3, 2.6]), tailL = glowBasic([3, 0.3, 0.2]);

    // ================= city street (x ~ 0) =================
    const b = new Batch();
    b.add(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), M.asphalt);
    for (let z = -118; z < 118; z += 6) b.add(new THREE.PlaneGeometry(0.16, 2.6).rotateX(-Math.PI / 2).translate(-3.6, 0.01, z), M.lane);
    for (let z = -118; z < 118; z += 6) b.add(new THREE.PlaneGeometry(0.16, 2.6).rotateX(-Math.PI / 2).translate(3.6, 0.01, z), M.lane);
    for (const sd of [-1, 1]) { b.add(B(sd < 0 ? -9.2 : 5, 0, -120, sd < 0 ? -5 : 9.2, 0.15, 120), M.walk); b.add(B(sd < 0 ? -5.15 : 5, 0, -120, sd < 0 ? -5 : 5.15, 0.17, 120), M.curb); }
    // brick blocks with cornices, windows (a few catch the sun) and shop fronts with awnings
    let bi = 0;
    const mats = [M.brickR, M.brickT, M.cream, M.stoneW];
    const awns = [M.awnR, M.awnG, M.awnB];
    for (const sd of [-1, 1]) for (let z = -120; z < 118; ) {
      const w = 8 + 6 * hh(bi, 1), hgt = 9 + 11 * hh(bi, 2), x0 = sd < 0 ? -26 : 9.2, x1 = sd < 0 ? -9.2 : 26;
      b.add(B(x0, 0, z, x1, hgt, z + w - 0.3), mats[bi % 4]);
      b.add(B(sd < 0 ? x1 - 0.05 : x0 - 0.3, hgt - 0.4, z - 0.1, sd < 0 ? x1 + 0.3 : x0 + 0.05, hgt + 0.3, z + w - 0.2), M.trim);
      const face = sd < 0 ? x1 + 0.02 : x0 - 0.02, ry = sd < 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let y = 4.2; y < hgt - 1.2; y += 2.8) for (let zz = z + 1.3; zz < z + w - 1.4; zz += 2.0) {
        const k = hh(bi * 31 + y * 7 + zz, 4);
        b.add(new THREE.PlaneGeometry(1.0, 1.5).rotateY(ry).translate(face, y, zz), k < 0.12 ? winSun : M.winDark);
        b.add(B(sd < 0 ? x1 : x0 - 0.14, y - 0.86, zz - 0.62, sd < 0 ? x1 + 0.14 : x0, y - 0.76, zz + 0.62), M.trim);
      }
      b.add(B(sd < 0 ? x1 : x0 - 0.06, 0.15, z + 0.8, sd < 0 ? x1 + 0.06 : x0, 2.7, z + w - 1.1), M.winDark);
      b.add(B(sd < 0 ? x1 : x0 - 1.4, 2.9, z + 0.6, sd < 0 ? x1 + 1.4 : x0, 3.05, z + w - 0.9), awns[bi % 3]);
      bi++; z += w;
    }
    // sidewalk trees and lamps
    for (let z = -110; z < 112; z += 12) for (const sd of [-1, 1]) {
      if (sd > 0 && z > -40 && z < -6) continue; // keep the platform stairs side clear
      if (!(sd > 0 && z === -2)) // no tree where the man meets his younger self
      addVeg(b, "round", sd * 7.6, 0.15, z + 3, 4.2 + 1.2 * hh(z, sd), z * 13 + sd);
      b.add(cyl(0.07, 0.06, 4.4, 8).translate(sd * 5.5, 0.15, z - 3), M.metal);
      b.add(B(sd * 5.5 - 0.2, 4.5, z - 3.2, sd * 5.5 + 0.2, 4.7, z - 2.8), M.metal);
      this.glows.push({ pos: [sd * 5.5, 4.4, z - 3], s: 2.6, col: "rgba(255,210,150,0.55)", set: "street", night: true });
    }
    // parked cars
    const car = (bt: Batch, x: number, z: number, yaw: number, mat: THREE.Material, glass = true) => {
      const m = new THREE.Matrix4().makeRotationY(yaw).premultiply(at(x, 0, z));
      bt.add(B(-0.9, 0.3, -2.1, 0.9, 1.0, 2.1).applyMatrix4(m), mat);
      if (glass) { bt.add(B(-0.8, 1.0, -1.0, 0.8, 1.55, 1.1).applyMatrix4(m), mat); bt.add(B(-0.82, 1.05, -0.95, 0.82, 1.48, 1.05).applyMatrix4(m), M.winDark); }
      for (const [dx, dz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) bt.add(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14).rotateZ(Math.PI / 2).translate(dx, 0.34, dz).applyMatrix4(m), M.tire);
    };
    car(b, -4.2, -16, 0, M.carBlue); car(b, -4.2, 22, 0, M.carGrey); car(b, 4.2, 30, Math.PI, M.carM); car(b, -4.2, 48, 0, M.carM); car(b, 4.2, -60, Math.PI, M.carGrey);
    // the elevated track: columns, cross beams, girders, deck, rails, sleepers
    for (let z = -115; z <= 115; z += 10) {
      for (const sd of [-1, 1]) b.add(B(sd * 2.4 - 0.18, 0, z - 0.18, sd * 2.4 + 0.18, 6.0, z + 0.18), M.steel);
      b.add(B(-2.7, 5.5, z - 0.22, 2.7, 6.0, z + 0.22), M.steelD);
      for (const sd of [-1, 1]) b.add(B(sd * 2.4 - 0.08, 4.6, z - 0.08, sd * 2.4 + 0.08, 5.5, z + 0.08), M.steelD);
    }
    for (const sd of [-1, 1]) {
      b.add(B(sd * 2.6 - 0.12, 5.6, -120, sd * 2.6 + 0.12, 6.6, 120), M.steel);
      for (let z = -118; z < 118; z += 1.6) b.add(B(sd * 2.6 - 0.14, 5.65, z, sd * 2.6 + 0.14, 6.55, z + 0.12), M.steelD);
    }
    b.add(B(-2.5, 6.0, -120, 2.5, 6.2, 120), M.steelD);
    for (let z = -119; z < 119; z += 0.9) b.add(B(-1.3, 6.2, z, 1.3, 6.3, z + 0.25), M.sleeper);
    for (const dx of [-0.75, 0.75]) b.add(B(dx - 0.06, 6.3, -120, dx + 0.06, 6.42, 120), M.rail);
    // the platform (+x side), canopy, railing, bench, stairs down to the sidewalk
    b.add(B(2.75, 6.0, -36, 5.8, 6.55, -10), M.concrete);
    b.add(B(2.75, 6.52, -36, 2.95, 6.56, -10), M.lane);
    b.add(B(2.9, 9.6, -35, 5.9, 9.8, -11), M.steelD);
    for (let z = -34; z <= -12; z += 4.4) b.add(B(5.3, 6.55, z - 0.1, 5.5, 9.6, z + 0.1), M.steel);
    b.add(B(5.7, 6.55, -36, 5.8, 7.6, -10), M.steel); b.add(B(5.68, 7.5, -36, 5.82, 7.62, -10), M.steelD);
    b.add(B(4.6, 6.55, -20.5, 5.1, 7.0, -18.0), M.wood);
    for (let k = 0; k < 16; k++) b.add(B(5.9, k * 0.4, -10 - k * 0.42 - 0.42, 7.6, k * 0.4 + 0.4, -10 - k * 0.42), M.concrete);
    b.build(R);

    // ---- the elevated train (centre at the group origin, along z) ----
    const tr = new Batch();
    for (const [z0, z1] of [[-15.5, -0.25], [0.25, 15.5]]) {
      tr.add(B(-1.6, 6.45, z0, 1.6, 9.3, z1), M.trainB);
      tr.add(B(-1.62, 7.1, z0, 1.62, 7.3, z1), M.trainS);
      tr.add(B(-1.45, 9.3, z0 + 0.3, 1.45, 9.5, z1 - 0.3), M.metal);
      for (let z = z0 + 1.2; z < z1 - 1; z += 2.0) {
        if (Math.abs(z + 3) < 1.4) continue; // the open door at z -3 (+x side)
        for (const sd of [-1, 1]) tr.add(new THREE.PlaneGeometry(1.2, 1.0).rotateY(sd * Math.PI / 2).translate(sd * 1.62, 8.15, z + 0.6), winWarm);
      }
    }
    tr.add(B(1.55, 6.5, -3.8, 1.61, 9.0, -2.2), M.winDark); // the doorway
    tr.add(B(-1.5, 6.45, 15.5, 1.5, 9.2, 15.9), M.trainS); tr.add(B(-1.5, 6.45, -15.9, 1.5, 9.2, -15.5), M.trainS);
    tr.build(this.trainG); R.add(this.trainG);

    // ---- the man's car: closed body, tinted see-through glass so he shows inside (front toward +z) ----
    const cb = new Batch();
    const glass = new THREE.MeshBasicMaterial({ color: "#3a4a66", transparent: true, opacity: 0.32, depthWrite: false });
    cb.add(B(-0.95, 0.3, -2.25, 0.95, 0.98, 2.25), M.carM);
    cb.add(B(-0.97, 0.28, 2.15, 0.97, 0.5, 2.32), M.metal); cb.add(B(-0.97, 0.28, -2.32, 0.97, 0.5, -2.15), M.metal); // bumpers
    cb.add(B(-0.86, 1.52, -1.15, 0.86, 1.62, 0.72), M.carM); // roof
    for (const z of [-1.15, -0.2, 0.72]) for (const sd of [-1, 1]) cb.add(B(sd * 0.84 - 0.06, 0.98, z - 0.06, sd * 0.84 + 0.06, 1.52, z + 0.06), M.carM); // pillars
    cb.add(new THREE.PlaneGeometry(1.62, 0.54).translate(0, 1.25, 0.74), glass); // windshield
    cb.add(new THREE.PlaneGeometry(1.62, 0.54).translate(0, 1.25, -1.17), glass); // rear window
    for (const sd of [-1, 1]) cb.add(new THREE.PlaneGeometry(1.87, 0.54).rotateY(Math.PI / 2).translate(sd * 0.85, 1.25, -0.22), glass);
    cb.add(B(-0.8, 0.95, 0.55, 0.8, 1.05, 0.7), M.seat); // dashboard
    for (const [dx, dz] of [[-0.95, -1.4], [0.95, -1.4], [-0.95, 1.4], [0.95, 1.4]]) cb.add(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14).rotateZ(Math.PI / 2).translate(dx, 0.35, dz), M.tire);
    for (const sd of [-1, 1]) { cb.add(B(sd * 0.65 - 0.2, 0.62, 2.24, sd * 0.65 + 0.2, 0.8, 2.28), headL); cb.add(B(sd * 0.65 - 0.2, 0.68, -2.28, sd * 0.65 + 0.2, 0.84, -2.24), tailL); }
    cb.build(this.carG); R.add(this.carG);

    // ================= basement (x 200) =================
    const bs = new Batch(), hx = HX;
    bs.add(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(hx, 0, 0), M.concrete);
    bs.add(new THREE.PlaneGeometry(4, 3).rotateX(-Math.PI / 2).translate(hx, 0.01, -0.4), M.rug);
    bs.add(new THREE.PlaneGeometry(9, 9).rotateX(Math.PI / 2).translate(hx, 2.8, 0), M.concrete);
    bs.add(new THREE.PlaneGeometry(9, 2.8).translate(hx, 1.4, -3.5), M.baseBrick);
    for (const sd of [-1, 1]) bs.add(new THREE.PlaneGeometry(9, 2.8).rotateY(-sd * Math.PI / 2).translate(hx + sd * 4.5, 1.4, 0), M.baseBrick);
    bs.add(new THREE.PlaneGeometry(9, 2.8).rotateY(Math.PI).translate(hx, 1.4, 4.5), M.baseBrick);
    for (let k = 0; k < 2; k++) bs.add(new THREE.CylinderGeometry(0.07, 0.07, 9, 8).rotateZ(Math.PI / 2).translate(hx, 2.5 - k * 0.2, -3.3), M.metal);
    // drums behind, two amps, posters (blank colours), a lamp cord
    bs.add(cyl(0.38, 0.38, 0.5).rotateX(Math.PI / 2).translate(hx + 0.9, 0.38, -1.95), M.drum);
    bs.add(cyl(0.26, 0.26, 0.3).translate(hx + 0.4, 0.45, -1.6), M.drumRed); bs.add(cyl(0.26, 0.26, 0.3).translate(hx + 1.45, 0.45, -1.6), M.drumRed);
    for (const x of [0.25, 1.65]) { bs.add(cyl(0.015, 0.015, 1.1).translate(hx + x, 0, -2.0), M.metal); bs.add(cyl(0.22, 0.22, 0.02).translate(hx + x, 1.1, -2.0), M.posterA); }
    for (const x of [-1.9, 2.3]) { bs.add(B(hx + x - 0.4, 0, -2.6, hx + x + 0.4, 0.8, -2.15), M.black); bs.add(B(hx + x - 0.32, 0.1, -2.16, hx + x + 0.32, 0.7, -2.14), M.metal); }
    for (const [x, m] of [[-2.6, M.posterA], [-1.0, M.posterB], [2.9, M.posterC]] as [number, THREE.Material][]) bs.add(B(hx + x - 0.4, 1.2, -3.49, hx + x + 0.4, 2.2, -3.47), m);
    bs.add(cyl(0.01, 0.01, 0.6).translate(hx, 2.2, -0.4), M.black);
    bs.build(R);
    this.glows.push({ pos: [hx, 2.15, -0.4], s: 3.2, col: "rgba(255,190,110,0.9)", set: "base" });

    // ================= small stage (x 320) =================
    const sg = new Batch(), lx = LX;
    sg.add(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2).translate(lx, 0, 4), M.black);
    sg.add(B(lx - 5, 0, -3, lx + 5, 0.4, 1.5), M.planks);
    sg.add(new THREE.PlaneGeometry(10, 6).translate(lx, 3, -3), M.curtain);
    for (let x = -4.6; x <= 4.6; x += 0.5) sg.add(B(lx + x - 0.06, 0.4, -2.98, lx + x + 0.06, 6, -2.9), M.darkWood);
    sg.add(cyl(0.02, 0.02, 1.25).translate(lx - 0.5, 0.4, -0.2), M.metal); sg.add(cyl(0.18, 0.18, 0.03).translate(lx - 0.5, 0.4, -0.2), M.metal);
    sg.add(B(lx + 1.7, 0.4, -1.6, lx + 2.5, 1.2, -1.1), M.black); sg.add(B(lx + 1.78, 0.5, -1.11, lx + 2.42, 1.1, -1.09), M.metal);
    sg.add(B(lx + 0.3, 0.4, -0.65, lx + 0.7, 0.5, -0.35), M.metal);
    sg.build(R);
    this.glows.push({ pos: [lx, 3.2, -0.4], s: 5, col: "rgba(255,240,200,0.4)", set: "stage" });

    // ================= room (x 620) =================
    const of = new Batch(), ox = OX;
    of.add(new THREE.PlaneGeometry(8, 10).rotateX(-Math.PI / 2).translate(ox, 0, 0), M.planks);
    of.add(new THREE.PlaneGeometry(8, 10).rotateX(Math.PI / 2).translate(ox, 3, 0), M.ceil);
    of.add(new THREE.PlaneGeometry(8, 3).translate(ox, 1.5, -4), M.roomWall);
    for (const sd of [-1, 1]) of.add(new THREE.PlaneGeometry(10, 3).rotateY(-sd * Math.PI / 2).translate(ox + sd * 4, 1.5, 0), M.roomWall);
    of.add(new THREE.PlaneGeometry(8, 3).rotateY(Math.PI).translate(ox, 1.5, 5), M.roomWall);
    of.add(B(ox - 1.4, 0.72, -1.6, ox + 1.4, 0.8, -0.4), M.wood);
    for (const x of [-1.3, 1.2]) of.add(B(ox + x, 0, -1.55, ox + x + 0.1, 0.72, -0.45), M.wood);
    for (const x of [-3.2, 2.2]) { of.add(B(ox + x, 0, -3.9, ox + x + 1, 2.2, -3.5), M.darkWood);
      for (let y = 0.5; y < 2.2; y += 0.55) of.add(B(ox + x + 0.05, y, -3.85, ox + x + 0.95, y + 0.35, -3.6), y % 1 > 0.5 ? M.awnR : M.awnB); }
    of.add(B(ox - 0.28, 0.8, -1.3, ox + 0.28, 0.86, -0.72), M.darkWood); // record player base
    of.add(B(ox + 0.18, 0.86, -1.2, ox + 0.21, 0.9, -0.85), M.metal); // tone arm
    for (const x of [-1.2, 0.8]) of.add(B(ox + x, 0.8, -1.4, ox + x + 0.32, 1.25, -1.1), M.black); // speakers
    of.build(R);
    const ofw = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5).translate(ox - 0.4, 1.8, -3.98), glowBasic([2.2, 1.2, 0.7])); R.add(ofw);
    this.glows.push({ pos: [ox - 0.4, 1.8, -3.6], s: 3.4, col: "rgba(255,170,100,0.45)", set: "room" });
    this.glows.push({ pos: [ox + 1.2, 1.4, -1.0], s: 2.0, col: "rgba(255,200,120,0.5)", set: "room" });

    // ================= lake highway + skyline (x -400) =================
    const ct = new Batch(), tx = TX;
    ct.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(tx + 441, -0.02, 0), M.grass);
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(900, 655).rotateX(-Math.PI / 2).translate(tx - 460, -0.3, -207.5), this.waterMat); wm.layers.set(NOINK); R.add(wm); // the lake ends at the city (z 120)
    ct.add(B(tx - 14, -0.3, -500, tx - 9, 0.02, 125), M.sand);
    ct.add(B(tx - 900, -0.3, 120, tx - 9, 0.02, 700), M.concrete); // city ground on the lake side
    ct.add(B(tx - 900, -0.3, 118, tx - 9, 0.4, 121), M.walk); // the lakefront edge
    ct.add(B(tx - 4.5, 0, -500, tx + 4.5, 0.03, 125), M.asphalt);
    for (let z = -496; z < 120; z += 8) ct.add(new THREE.PlaneGeometry(0.16, 3).rotateX(-Math.PI / 2).translate(tx, 0.04, z), M.lane);
    for (const sd of [-1, 1]) ct.add(new THREE.PlaneGeometry(0.14, 620).rotateX(-Math.PI / 2).translate(tx + sd * 4.1, 0.04, -190), M.lane);
    for (const sd of [-1, 1]) {
      ct.add(B(tx + sd * 5 - 0.05, 0.45, -500, tx + sd * 5 + 0.05, 0.75, 125), M.metal);
      for (let z = -496; z < 120; z += 4) ct.add(B(tx + sd * 5 - 0.06, 0, z, tx + sd * 5 + 0.06, 0.6, z + 0.12), M.metal);
    }
    for (let z = -480; z < 120; z += 30) {
      ct.add(cyl(0.1, 0.08, 7, 8).translate(tx + 5.6, 0, z), M.metal); ct.add(B(tx + 3.6, 6.9, z - 0.15, tx + 5.6, 7.1, z + 0.15), M.metal);
      this.glows.push({ pos: [tx + 3.8, 6.8, z], s: 3.6, col: "rgba(255,200,130,0.8)", set: "lake", night: true });
    }
    for (let i = 0; i < 70; i++) { const z = -480 + i * 9 + 4 * hh(i, 3), x = tx + 9 + 30 * hh(i, 2); if (z > 110) continue; addVeg(ct, hh(i, 5) < 0.4 ? "cone" : "round", x, 0, z, 5 + 5 * hh(i, 6), i * 17 + 3, x - tx > 25 ? 1 : 0); }
    // skyline: towers on a jittered grid so none overlap, a few very tall ones; every window exists twice:
    // dark glass by day (dayG) and lit at night (nightG)
    const nb = new Batch(), db = new Batch();
    const winDay = lam("eobwinday", () => ({ color: "#44506a" })), winGlint = glowBasic([1.9, 1.2, 0.75]);
    let i = 0;
    for (let gx = -4; gx <= 3; gx++) for (let gz = 0; gz < 6; gz++, i++) {
      const cx = tx - 10 + gx * 26 + 4 * (hh(i, 11) - 0.5), z = 145 + gz * 26 + 4 * (hh(i, 12) - 0.5);
      if (Math.abs(cx - tx) < 13 && gz === 0) continue; // the road enters the city
      if (hh(i, 16) < 0.18) continue; // a few gaps
      const w = 13 + 8 * hh(i, 13), d = 13 + 8 * hh(i, 14);
      const near = 1 - Math.min(1, Math.abs(cx - (tx - 10)) / 110);
      const hgt = 25 + 70 * hh(i, 15) * (0.4 + 0.6 * near) + (i % 9 === 0 ? 80 : 0);
      ct.add(B(cx - w / 2, 0, z - d / 2, cx + w / 2, hgt, z + d / 2), [M.cityA, M.cityB, M.cityC, M.glass][i % 4]);
      for (let y = 6; y < hgt - 3; y += 9) ct.add(B(cx - w / 2 - 0.05, y, z - d / 2 - 0.05, cx + w / 2 + 0.05, y + 0.5, z + d / 2 + 0.05), M.towerBand);
      if (i % 9 === 0) ct.add(cyl(0.4, 0.2, 22, 6).translate(cx, hgt, z), M.metal);
      const win = (geo: THREE.BufferGeometry, seed: number) => {
        db.add(geo, hh(seed, 23) < 0.08 ? winGlint : winDay);
        if (hh(seed, 21) < 0.42) nb.add(geo, winNight);
      };
      for (let y = 4; y < hgt - 2.5; y += 3.2) {
        if (Math.abs(((y - 6) % 9 + 9) % 9) < 1.2) continue; // keep clear of the bands
        for (let k = -w / 2 + 1.4; k <= w / 2 - 1.4; k += 2.4) win(new THREE.PlaneGeometry(1.3, 1.6).rotateY(Math.PI).translate(cx + k, y, z - d / 2 - 0.06), i * 977 + y * 13 + k * 7);
        for (let k = -d / 2 + 1.4; k <= d / 2 - 1.4; k += 2.4) win(new THREE.PlaneGeometry(1.3, 1.6).rotateY(-Math.PI / 2).translate(cx - w / 2 - 0.06, y, z + k), i * 613 + y * 11 + k * 5);
        for (let k = -d / 2 + 1.4; k <= d / 2 - 1.4; k += 2.4) win(new THREE.PlaneGeometry(1.3, 1.6).rotateY(Math.PI / 2).translate(cx + w / 2 + 0.06, y, z + k), i * 431 + y * 17 + k * 3);
      }
    }
    db.build(this.dayG, false); R.add(this.dayG);
    ct.build(R);
    nb.build(this.nightG, false); R.add(this.nightG);
    this.nightG.traverse((o) => o.layers.set(NOINK));
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  private fwd = new THREE.Vector3(); private rgt = new THREE.Vector3();

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s: ShotDef = SHOTS[id - 1], L: LightPreset = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.08; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light];
    const night = !!s.night, set = setOf(s);
    // sun: camera-relative (frozen at the shot's first frame) outdoors, a fixed key indoors, the moon at night
    const c0 = camAt(id, s.a);
    this.fwd.set(c0.look[0] - c0.pos[0], 0, c0.look[2] - c0.pos[2]).normalize();
    this.rgt.set(-this.fwd.z, 0, this.fwd.x);
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const dir = s.inside ? V(0.4, 0.8, 0.45).normalize() : s.sunDir ? V(...s.sunDir).normalize() : night ? V(0.55, 0.78, -0.3).normalize()
      : V(0, 0, 0).addScaledVector(this.fwd, Math.cos(az) * Math.cos(el)).addScaledVector(this.rgt, Math.sin(az) * Math.cos(el)).setY(Math.sin(el)).normalize();
    this.sun.castShadow = !s.inside && s.crowd !== "ltrain"; // the track lattice threw blotchy stripes on the columns
    this.hemi.color.set(night ? "#3a4290" : L.sky); this.hemi.groundColor.set(night ? "#1d1830" : L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(night ? "#9fb2ff" : L.sunCol); this.sun.intensity = night ? 1.6 : L.sunI;
    const Rr = s.inside ? 14 : set === "lake" ? 60 : 40;
    this.sun.position.copy(focus).addScaledVector(dir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 500; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    const fl = flashAt(f);
    const tw: C3 = s.tint ?? [1, 1, 1];
    // golden outdoors: warmer, lighter shade than the template's blue-violet (the street is a canyon, mostly in shade)
    const lit: C3 = night ? NIGHT.lit : L.lit, shd: C3 = night ? NIGHT.shade : s.light === "golden" && !s.inside ? [0.44, 0.33, 0.42] : L.shade;
    TONE.uLitCol.value.set(lit[0] * tw[0] + fl * 1.4, lit[1] * tw[1] + fl * 1.3, lit[2] * tw[2] + fl * 1.2);
    TONE.uShadeCol.value.set(shd[0] * tw[0] + fl * 0.8, shd[1] * tw[1] + fl * 0.8, shd[2] * tw[2] + fl * 0.8);
    TONE.uShadeLift.value.set(...(night ? NIGHT.lift : L.lift));
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    const ct: C3 = night ? NIGHT.charTint : L.charTint;
    CHAR.uCharTint.value.set(ct[0] * tw[0] + fl, ct[1] * tw[1] + fl, ct[2] * tw[2] + fl); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    const skyC = night ? NIGHT.sky : K.sky.c;
    skyC.forEach((hx, i) => { untone(hx, su["c" + i].value); (su["c" + i].value as THREE.Color).lerp(this.col.setRGB(1, 1, 1), fl * 0.6); });
    su.stars.value = night ? 1 : 0;
    const e = (night ? NIGHT.e : K.sky.e).map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(night ? NIGHT.fog : L.fog, this.fog.color);
    this.fog.near = night ? 60 : L.fogNear; this.fog.far = night ? 600 : L.fogFar;
    if (s.inside) { this.fog.near = 30; this.fog.far = 200; }
    if (set === "lake" && !night) { this.fog.near = 140; this.fog.far = 800; }
    scene.fog = this.fog; scene.background = null;
    // sun disc (golden, low ahead) or moon (night)
    const sdir = night ? V(-0.2, 0.35, 1).normalize() : dir;
    this.disc.visible = !s.inside && (night || s.light === "golden");
    this.disc.position.copy(cam.position).addScaledVector(sdir, 900);
    this.disc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(night ? 1.6 : 3.2)));
    (this.disc.material as THREE.SpriteMaterial).color.set(night ? "#f0f0e0" : L.sunDisc).multiplyScalar(night ? 1.6 : 2.2);
    for (const m of this.clouds) { m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).color.setRGB(night ? 0.25 : 1, night ? 0.28 : 0.85, night ? 0.4 : 0.8); }
    this.nightG.visible = night; this.dayG.visible = !night;
    this.waterMat.color.set(night ? "#1e2a44" : "#8296c8");

    // car + train
    const CA = carAt(f);
    this.carG.visible = CA.vis; this.carG.position.set(...CA.pos); this.carG.rotation.y = CA.yaw;
    if (CA.vis) { // keep the shadow map tight around the car (a wide map left jagged edges on the road)
      this.sun.target.position.set(...CA.pos); this.sun.position.copy(this.sun.target.position).addScaledVector(dir, 200);
      sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.updateProjectionMatrix(); this.sun.shadow.normalBias = L.normalBias;
    }
    const tz = trainZ(f);
    this.trainG.visible = tz > -400; this.trainG.position.set(0, 0, tz);

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: dir });
    for (const g of this.glows) {
      if (g.set !== set) continue;
      if (g.night && !night) continue;
      st.fx.push({ key: `glow|${g.col}`, cw: 256, ch: 256, draw: glowDraw(g.col), x: g.pos[0], y: g.pos[1], z: g.pos[2], w: g.s, h: g.s, soft: true } as FxPlace);
    }
    if (CA.vis && night) {
      const fz = Math.cos(CA.yaw), p = CA.pos;
      for (const sd of [-0.65, 0.65]) {
        st.fx.push({ key: "glow|head", cw: 256, ch: 256, draw: glowDraw("rgba(255,250,220,0.95)"), x: p[0] + sd * fz, y: 0.72, z: p[2] + 2.3 * fz, w: 1.6, h: 1.6, soft: true } as FxPlace);
      }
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

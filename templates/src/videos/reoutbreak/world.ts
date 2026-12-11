// Resident Evil Outbreak world: Jack's Bar (BARX 5000), the rainy street (RUX 6000, kit ruaChuva), the cold lab (LABX 7000, kit
// laboratorio), the hospital room (HOSX 7100, kit quartoHospital), the burning hotel hall (HX 200), the university classroom
// (UNX 7200, kit salaAula) and the helipad over the sea with the city on the horizon (HPX 3600). Original designs, no game art or logos.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, FxPlace, stage } from "./cast";
import { Pen } from "./toon";
import { FPS, SHOTS, camAt, ShotDef, V3, flashAt, alarmAt, heliAt, tintAt, C3, HX, HPX, PAD, BARX, RUX, LABX, HOSX, UNX, DOOR, doorAt, placeOf, SEA_Y } from "./story";
import type { Add, Mat, Montado } from "../comum/kitcenarios";
import { ruaChuva, LUZ_TODOS } from "../comum/kitcidade";
import { laboratorio } from "../comum/kitepocas";
import { quartoHospital, salaAula } from "../comum/kitvida";
import { montaMoveis, Moveis } from "../comum/movimento";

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
const planksTex = () => ctex("obplanks", 512, 512, (g, r) => {
  g.fillStyle = "#6a4630"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = r() < 0.5 ? "#5e3e2a" : "#74503a"; g.fillRect(i * 64 + 2, 0, 60, 512);
    g.fillStyle = "#2c1c14"; g.fillRect(i * 64, 0, 3, 512);
  }
});
const padTex = () => ctex("helipad", 512, 512, (g) => {
  g.fillStyle = "#3e4248"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#e9e6da"; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 210, 0, 7); g.stroke();
  g.fillStyle = "#e9e6da"; g.fillRect(170, 140, 44, 232); g.fillRect(298, 140, 44, 232); g.fillRect(214, 234, 84, 44);
});
/** the bar's neon over the shelves: a cocktail glass shape (no words, no logo) */
const neonTex = () => ctex("obneon", 512, 256, (g) => {
  g.fillStyle = "#140a18"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#ff5ab0"; g.lineWidth = 14; g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath(); g.moveTo(176, 50); g.lineTo(336, 50); g.lineTo(256, 140); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(256, 140); g.lineTo(256, 205); g.moveTo(210, 210); g.lineTo(302, 210); g.stroke();
  g.strokeStyle = "#6ae0ff"; g.beginPath(); g.arc(330, 60, 22, 0, 7); g.stroke();
});
const glowDraw = (col: string) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(0.25, col.replace(/[\d.]+\)$/, "0.35)")); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) => boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile);
const cyl = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0);
const glowBasic = (c: C3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });

type Glow = { pos: V3; s: number; col: string; set: string };
const setOf = (s: ShotDef) => placeOf(s.crowd);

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
  private heli = new THREE.Group(); private rotor = new THREE.Group(); private tailRotor = new THREE.Group(); private heliDoor = new THREE.Group();
  private barDoor = new THREE.Group();
  private glows: Glow[] = [];
  private fires: { pos: V3; s: number; set: string }[] = [];
  private moveis: { set: string; mo: Moveis }[] = [];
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
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.15, 1.15, 1.05), fog: false, depthWrite: false }));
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
      trim: lam("obtrim", () => ({ color: "#c9bfa8" })),
      wood: lam("obwood", () => ({ color: "#5a3a26" })),
      darkWood: lam("obdarkwood", () => ({ color: "#3a2418" })),
      heliBody: lam("obheli", () => ({ color: "#2f3a4c" })),
      heliStripe: lam("obhelistripe", () => ({ color: "#d9d4c6" })),
      heliGlass: lam("obheliglass", () => ({ color: "#5e7898" })),
      heliInside: lam("obheliinside", () => ({ color: "#14181e" })),
      metal: lam("obmetal", () => ({ color: "#4a4e56" })),
      marble: lam("obmarble", () => ({ map: rep(checker("obmarble", "#d9d4c8", "#2a2a2e"), 4, 4) })),
      redWall: lam("obredwall", () => ({ color: "#6e2c2c" })),
      wainscot: lam("obwainscot", () => ({ color: "#4a2a1c" })),
      carpet: lam("obcarpet", () => ({ color: "#8a1e24" })),
      ceil: lam("obceil", () => ({ color: "#b8a890" })),
      planks: lam("obfloor", () => ({ map: rep(planksTex(), 2, 2) })),
      concrete: lam("obconcrete", () => ({ map: rep(noisy("obconcrete", "#7a7a72", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.12)"], 4000, 5), 6, 3) })),
      pad: lam("obpad", () => ({ map: padTex() })),
      barWall: lam("obbarwall", () => ({ map: rep(noisy("obbarwall", "#4a2e26", ["rgba(0,0,0,0.2)", "rgba(255,200,160,0.05)"], 4000, 6), 3, 1) })),
      counterTop: lam("obcountertop", () => ({ color: "#2a1a14" })),
      shelf: lam("obshelf", () => ({ color: "#3a2418" })),
      doorM: lam("obdoor", () => ({ color: "#5a3424" })),
      outside: lam("oboutside", () => ({ color: "#1a2436" })),
      sea: lam("obsea", () => ({ map: rep(noisy("obsea", "#1a2a44", ["rgba(120,160,220,0.18)", "rgba(0,10,30,0.25)"], 6000, 6), 80, 80) })),
      city: lam("obcity", () => ({ color: "#2a2a3a" })),
    };
    const bulb = glowBasic([2.6, 2.0, 1.1]);

    // ---- helicopter (nose toward +z, origin on the ground under its centre); the side door slides along z on +x ----
    const hb = new Batch();
    hb.add(B(-0.9, 0.55, -1.6, 0.9, 2.1, 1.7), M.heliBody);
    hb.add(B(-0.92, 1.0, -1.62, 0.92, 1.2, 1.72), M.heliStripe);
    hb.add(B(-0.8, 1.15, 1.7, 0.8, 2.0, 2.3), M.heliGlass);
    hb.add(B(-0.25, 1.3, -6.2, 0.25, 1.75, -1.6), M.heliBody);
    hb.add(B(-0.06, 1.5, -6.4, 0.06, 2.9, -5.7), M.heliBody);
    hb.add(B(0.905, 0.62, -0.6, 0.93, 1.9, 0.6), M.heliInside); // the open doorway: dark cabin
    for (const x of [-0.85, 0.75]) { hb.add(B(x, 0, -1.4, x + 0.1, 0.08, 1.9), M.metal); hb.add(B(x + 0.02, 0.05, 0.9, x + 0.08, 0.6, 1.0), M.metal); hb.add(B(x + 0.02, 0.05, -1.0, x + 0.08, 0.6, -0.9), M.metal); }
    hb.add(cyl(0.14, 0.14, 0.4, 10).translate(0, 2.1, 0), M.metal);
    hb.build(this.heli);
    { const db = new Batch(); db.add(B(0.94, 0.62, -0.62, 0.99, 1.92, 0.62), M.heliBody); db.add(B(0.985, 1.25, -0.35, 1.0, 1.65, 0.35), M.heliGlass);
      db.add(B(0.985, 1.0, -0.64, 1.0, 1.2, 0.64), M.heliStripe); db.build(this.heliDoor); this.heli.add(this.heliDoor); }
    const rb = new Batch();
    rb.add(B(-4.8, 0, -0.14, 4.8, 0.05, 0.14), M.metal); rb.add(B(-0.14, 0, -4.8, 0.14, 0.05, 4.8), M.metal);
    rb.build(this.rotor); this.rotor.position.set(0, 2.5, 0); this.heli.add(this.rotor);
    const tb2 = new Batch(); tb2.add(B(-0.03, -0.7, -0.08, 0.03, 0.7, 0.08), M.metal); tb2.build(this.tailRotor);
    this.tailRotor.position.set(0.12, 2.3, -6.1); this.heli.add(this.tailRotor);
    R.add(this.heli);

    // ================= Jack's Bar (BARX): planks, dark red walls, a long counter, shelves of bottles, a neon, the door with a window =================
    { const b = new Batch(), x = BARX;
      b.add(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2).translate(x, 0, 0), M.planks);
      b.add(new THREE.PlaneGeometry(10, 10).rotateX(Math.PI / 2).translate(x, 3.0, 0), M.darkWood);
      // back wall in pieces around the door hole (door x +3.2..+4.4, up to 2.05)
      b.add(B(x - 5, 0, -5.08, x + 3.2, 3.0, -5), M.barWall);
      b.add(B(x + 4.4, 0, -5.08, x + 5, 3.0, -5), M.barWall);
      b.add(B(x + 3.2, 2.05, -5.08, x + 4.4, 3.0, -5), M.barWall);
      b.add(B(x + 3.12, 0, -5.12, x + 3.2, 2.12, -4.96), M.darkWood); b.add(B(x + 4.4, 0, -5.12, x + 4.48, 2.12, -4.96), M.darkWood);
      b.add(B(x + 3.12, 2.05, -5.12, x + 4.48, 2.13, -4.96), M.darkWood);
      for (const sd of [-1, 1]) b.add(new THREE.PlaneGeometry(10, 3).rotateY(-sd * Math.PI / 2).translate(x + sd * 5, 1.5, 0), M.barWall);
      b.add(B(x - 5, 0, -4.98, x + 3.1, 0.9, -4.94), M.wainscot);
      // outside the door: the wet night street (a lit wall far behind and a ground)
      b.add(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2).translate(x + 3.8, 0, -8), M.outside);
      b.add(new THREE.PlaneGeometry(8, 5).translate(x + 3.8, 2.5, -10), lam("oboutwall", () => ({ color: "#2a3448" })));
      // shelves with bottles behind the counter (Will stands between them and the counter)
      b.add(B(x - 3.0, 0, -4.95, x + 2.2, 0.95, -4.6), M.shelf);
      for (const y of [1.35, 1.85]) b.add(B(x - 3.0, y, -4.95, x + 2.2, y + 0.05, -4.65), M.shelf);
      const bottles = [glowBasic([0.4, 1.4, 0.5]), glowBasic([1.6, 0.9, 0.3]), glowBasic([1.4, 0.3, 0.4]), glowBasic([0.5, 0.8, 1.6])];
      for (let i = 0; i < 28; i++) { const y = i % 2 ? 1.4 : 1.9, bx = x - 2.85 + (i >> 1) * 0.36 + 0.08 * hh(i, 1);
        b.add(cyl(0.05, 0.04, 0.26 + 0.1 * hh(i, 2), 8).translate(bx, y, -4.8), bottles[i % 4]); }
      // the counter (x -3..2, z -3.2..-2.6) and its top
      b.add(B(x - 3.0, 0, -3.2, x + 2.0, 1.0, -2.6), M.wood);
      b.add(B(x - 3.05, 1.0, -3.25, x + 2.05, 1.06, -2.55), M.counterTop);
      b.add(B(x - 3.0, 0, -2.62, x + 2.0, 0.12, -2.58), M.trim);
      // glasses on the counter, a small table and a jukebox by the side walls
      for (const gx of [-2.4, -1.3, -0.2, 0.9, 1.6]) b.add(cyl(0.05, 0.05, 0.14, 8).translate(x + gx, 1.06, -2.85), lam("obglass", () => ({ color: "#d8e4e8" })));
      b.add(B(x - 4.7, 0, 1.6, x - 3.7, 0.75, 2.6), M.darkWood);
      b.add(B(x + 4.1, 0, 0.2, x + 4.9, 1.5, 1.0), lam("objuke", () => ({ color: "#8a2a3a" })));
      b.build(R);
      const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7).translate(x - 0.5, 2.45, -4.98), new THREE.MeshBasicMaterial({ map: neonTex(), color: new THREE.Color(1.8, 1.8, 1.8) }));
      neon.layers.set(NOINK); R.add(neon);
      const jb = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.5).rotateY(-Math.PI / 2).translate(x + 4.09, 1.05, 0.6), glowBasic([2.4, 1.4, 0.6])); R.add(jb);
      for (const lx of [-2, 0, 2]) { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6).translate(x + lx, 2.75, -1.6), bulb); lb.layers.set(NOINK); R.add(lb);
        this.glows.push({ pos: [x + lx, 2.7, -1.6], s: 3.2, col: "rgba(255,200,120,0.55)", set: "bar" }); }
      this.glows.push({ pos: [x - 0.5, 2.45, -4.9], s: 2.6, col: "rgba(255,90,180,0.6)", set: "bar" });
      this.glows.push({ pos: [x + 4.0, 1.1, 0.6], s: 1.8, col: "rgba(255,160,80,0.6)", set: "bar" });
      this.glows.push({ pos: [x + 3.8, 2.6, -9.5], s: 4, col: "rgba(140,170,255,0.5)", set: "bar" }); // the street light outside
      // the door itself: a panel with a window hole, hinged at x +3.2
      const dg = new Batch(), w = 1.2;
      dg.add(B(0, 0, -0.05, w, 0.78, 0.0), M.doorM); dg.add(B(0, 1.42, -0.05, w, 2.02, 0.0), M.doorM);
      dg.add(B(0, 0.78, -0.05, 0.3, 1.42, 0.0), M.doorM); dg.add(B(w - 0.3, 0.78, -0.05, w, 1.42, 0.0), M.doorM);
      dg.add(B(w - 0.18, 0.95, 0.0, w - 0.1, 1.05, 0.06), M.metal);
      dg.build(this.barDoor); this.barDoor.position.set(DOOR[0], 0, DOOR[2]); R.add(this.barDoor); }

    // ================= the hotel hall (HX): marble, red walls, carpet, two staircases, a chandelier; on fire =================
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
    // the reception desk on the side, out of the runners' way
    h.add(B(hx - 3.6, 0, -4.2, hx - 2.2, 1.1, -3.4), M.darkWood);
    h.build(R);
    this.glows.push({ pos: [hx, 6.4, -1], s: 5, col: "rgba(255,200,120,0.85)", set: "hall" });
    for (const [x, y, z, s] of [[-3.4, 1.2, -7.6, 3], [3.6, 1.0, -7.2, 3.4], [-6.2, 2.4, -2.5, 2.6], [6.0, 2.6, -3.5, 2.8], [-2.9, 1.6, -3.0, 1.6], [2.8, 0.8, -1.0, 1.8], [0, 4.6, -6.6, 3]] as [number, number, number, number][])
      this.fires.push({ pos: [hx + x, y, z], s, set: "hall" });
    this.glows.push({ pos: [hx, 2.0, -5], s: 12, col: "rgba(255,120,40,0.35)", set: "hall" }); }

    // ================= the helipad (HPX): concrete over the sea, rails, a hut; Raccoon City on the horizon =================
    { const pb = new Batch(), px = HPX, py = PAD[1];
      pb.add(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2).translate(px, SEA_Y, 0), M.sea);
      pb.add(B(px - 7, -1.2, -11, px + 7, py, 6), M.concrete);
      pb.add(new THREE.CircleGeometry(4.2, 32).rotateX(-Math.PI / 2).translate(px, py + 0.01, PAD[2]), M.pad);
      for (const sd of [-1, 1]) { pb.add(B(px + sd * 6.95 - 0.04, py + 0.9, -11, px + sd * 6.95 + 0.04, py + 0.96, 6), M.metal);
        for (let z = -11; z <= 6; z += 2) pb.add(B(px + sd * 6.95 - 0.03, py, z - 0.03, px + sd * 6.95 + 0.03, py + 0.95, z + 0.03), M.metal); }
      pb.add(B(px - 6.5, py, 3.6, px - 5.2, py + 1.0, 5.2), lam("obcrate", () => ({ color: "#6a5a3a" })));
      pb.add(B(px + 5.0, py, -10.6, px + 6.6, py + 3.2, -8.4), lam("obhut", () => ({ color: "#8a8a86" })));
      pb.add(cyl(0.06, 0.05, 3.2, 6).translate(px + 6.6, py, 2), M.metal);
      // the city far away: dark towers on the horizon
      for (let i = 0; i < 26; i++) { const x = px - 140 + i * 11 + 4 * hh(i, 3), w = 6 + 5 * hh(i, 4), h = 14 + 34 * hh(i, 5), z = -260 - 30 * hh(i, 6);
        pb.add(B(x - w / 2, SEA_Y, z - 5, x + w / 2, h, z + 5), M.city); }
      pb.build(R);
      const pl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).translate(px + 6.6, py + 3.2, 2), glowBasic([2.6, 0.9, 0.6])); pl.layers.set(NOINK); R.add(pl);
      this.glows.push({ pos: [px + 6.6, py + 3.2, 2], s: 2.4, col: "rgba(255,120,80,0.7)", set: "pad" });
      for (let i = 0; i < 6; i++) this.glows.push({ pos: [px - 120 + i * 48, 8, -255], s: 40, col: "rgba(255,130,60,0.35)", set: "pad" }); // the city burns
    }

    // ================= kit sets: the street, the lab, the hospital, the university =================
    const km: Mat = (k, p) => lam(k, () => p);
    const kits: [string, (b: Add, m: Mat, o: V3) => Montado, number, string][] = [
      ["street", ruaChuva, RUX, "ruaChuva"], ["lab", laboratorio, LABX, "laboratorio"], ["hosp", quartoHospital, HOSX, "quartoHospital"], ["univ", salaAula, UNX, "salaAula"],
    ];
    for (const [set, fn, x, nome] of kits) {
      const kb = new Batch(), r = fn(kb, km, [x, 0, 0]);
      kb.build(R);
      for (const g of r.glows) this.glows.push({ ...g, set });
      const mv = (r.movem ?? []).filter((m) => m.tipo !== "carro" && m.tipo !== "pessoa");
      if (mv.length) { const L2 = (LUZ_TODOS as Record<string, { cor: string; forca: number }>)[nome]; const mo = montaMoveis(mv, L2?.cor, L2?.forca, !!r.molhado); R.add(mo.grupo); this.moveis.push({ set, mo }); }
    }
    // the hospital ceiling light stays; the university gets a lamp over the empty desk
    this.glows.push({ pos: [UNX + 1.5, 1.6, -1.6], s: 2.4, col: "rgba(255,230,180,0.4)", set: "univ" });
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
    const skyC = dawn ? ["#e8c4b0", "#d8b0a8", "#a898a8", "#6a6a90", "#3a3e6a"] : ["#2a3244", "#222a3a", "#1a2030", "#121828", "#0a0e1a"];
    skyC.forEach((hx, i) => { untone(hx, su["c" + i].value); (su["c" + i].value as THREE.Color).lerp(this.col.setRGB(1.0, 0.8, 0.6), fl * 0.6); });
    su.stars.value = dawn ? 0 : 1;
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(dawn ? "#c89a96" : L.fog, this.fog.color);
    this.fog.near = dawn ? 60 : L.fogNear; this.fog.far = dawn ? 520 : L.fogFar;
    if (set0 === "bar") { untone("#1e1418", this.fog.color); this.fog.near = 6; this.fog.far = 30; }
    if (set0 === "street") { untone("#2a3040", this.fog.color); this.fog.near = 8; this.fog.far = 60; }
    if (set0 === "lab" || set0 === "hosp" || set0 === "univ") { untone("#1a2028", this.fog.color); this.fog.near = 6; this.fog.far = 30; }
    if (set0 === "hall") { untone("#2a120a", this.fog.color); this.fog.near = 5; this.fog.far = 30; }
    if (set0 === "pad") { if (dawn) { untone("#e8c0b0", this.fog.color); this.fog.near = 40; this.fog.far = 700; } else { untone("#141a28", this.fog.color); this.fog.near = 20; this.fog.far = 300; } }
    scene.fog = this.fog; scene.background = null;
    const moonDir = V(-0.25, 0.32, 1).normalize();
    this.moon.visible = !s.inside && !dawn;
    this.moon.position.copy(cam.position).addScaledVector(moonDir, 900);
    this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.6)));
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);

    // helicopter + its door, the bar door
    const H = heliAt(f);
    this.heli.visible = H.vis;
    this.heli.position.set(...H.pos); this.heli.rotation.set(H.pitch, H.yaw, H.roll, "YXZ");
    this.rotor.rotation.y = H.rotor; this.tailRotor.rotation.x = H.rotor * 1.7;
    this.heliDoor.position.z = -1.25 * (1 - H.door);
    this.barDoor.rotation.y = doorAt(t);
    for (const m of this.moveis) { m.mo.grupo.visible = m.set === set0; if (m.mo.grupo.visible) m.mo.atualiza(t, cam); }

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: dir });
    const set = set0;
    for (const g of this.glows) {
      if (g.set !== set) continue;
      st.fx.push({ key: `glow|${g.col}`, cw: 256, ch: 256, draw: glowDraw(g.col), x: g.pos[0], y: g.pos[1], z: g.pos[2], w: g.s, h: g.s, soft: true } as FxPlace);
    }
    // the bad ending: the cabin light pulses red inside the helicopter
    if (set === "pad" && al > 0 && H.vis) st.fx.push({ key: "glow|alarm", cw: 256, ch: 256, draw: glowDraw("rgba(255,40,30,0.9)"), x: H.pos[0], y: H.pos[1] + 1.3, z: H.pos[2], w: 6, h: 6, soft: true, op: al * 0.8 } as FxPlace);
    const fire = (x: number, y: number, z: number, w: number, op = 1) =>
      st.fx.push({ key: "glow|fire", cw: 256, ch: 256, draw: glowDraw("rgba(255,140,40,0.9)"), x, y, z, w, h: w, soft: true, op } as FxPlace);
    // fires flicker (two sizes alternating fast, like a drawn flame)
    for (const fz of this.fires) if (fz.set === set) fire(fz.pos[0], fz.pos[1], fz.pos[2], fz.s * (0.9 + 0.12 * Math.sin(t * 17 + fz.pos[2])), 0.85);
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

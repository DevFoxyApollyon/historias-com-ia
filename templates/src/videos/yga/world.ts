// "Young Girl A" world (original designs: no real landmarks, logos or signs). Sets far apart on x (story.ts):
//   classroom (x 200): blackboard on the -z wall, rows of desks, windows on the +z wall, a wall clock, ceiling tubes.
//   Mei's room (x 620, comum quarto): rain on the window, the keyboard on the desk. Bus stop (x 1000, comum pontoOnibus)
//   with a row of lit buildings behind. Neon street (x 1200, comum ruaNeon).
// Every shot is tinted and its sky painted by its palette (comum/clima.ts, story.ts palOf).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, addVeg } from "./build";
import { quarto, pontoOnibus, ruaNeon, Mat, brilho, janelaTex, relogioTex, planta } from "../comum/kitcenarios";
import { moldura } from "../comum/transicoes";
import { ctex, rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, FxPlace, stage } from "./cast";
import { Pen } from "./toon";
import { FPS, SHOTS, camAt, baseCam, ShotDef, V3, flashAt, SX, OX, PX, NX, C3, palOf, DESKS } from "./story";

export const loadKit = async (): Promise<Kit> => ({});

const discTex = () => ctex("tkDisc", 128, 128, (g) => {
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

const moonTex = () => ctex("tkMoon", 512, 512, (g, r) => {
  const gr = g.createRadialGradient(256, 256, 150, 256, 256, 256); gr.addColorStop(0, "rgba(255,250,230,0.5)"); gr.addColorStop(1, "rgba(255,250,230,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#fbf6e4"; g.beginPath(); g.arc(256, 256, 150, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 110, rr = 10 + r() * 28; g.fillStyle = "rgba(190,190,205,0.45)"; g.beginPath(); g.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, rr, 0, 7); g.fill(); }
});

const placa3 = (x: number, y: number, z: number, w: number, h: number) => new THREE.PlaneGeometry(w, h).translate(x, y, z);
/** the keyboard's keys seen from above: white keys with black ones in groups of 2 and 3 */
const keysTex = () => ctex("ygkeys", 512, 128, (g) => {
  g.fillStyle = "#f6f2e8"; g.fillRect(0, 0, 512, 128);
  const n = 28, w = 512 / n;
  g.fillStyle = "#3a3a40"; for (let i = 1; i < n; i++) g.fillRect(i * w - 1, 0, 2, 128);
  g.fillStyle = "#18181c"; for (let i = 0; i < n; i++) { const k = i % 7; if (k === 2 || k === 6) continue; g.fillRect((i + 1) * w - w * 0.3, 0, w * 0.6, 78); }
});
type Glow = { pos: V3; s: number; col: string; set: string; night?: boolean };
const SETS: Record<string, string> = {
  lista: "sala", classe: "sala", classeface: "sala", lista2: "sala", presente: "sala", rua: "neon", ruaface: "neon", jornal: "neon",
  fone: "room", teclado: "room", quartoface: "room", janela: "room", grito: "room", robo: "room", tributo: "room", tributo2: "room",
  ponto: "ponto", pontoface: "ponto", celular2: "ponto", juntos: "ponto",
};
const setOf = (s: ShotDef) => SETS[s.crowd] ?? "room";

// night look (cool moonlight), used by shots with night: true
const NIGHT = {
  lit: [0.62, 0.72, 0.98] as C3, shade: [0.15, 0.16, 0.3] as C3, lift: [0.04, 0.05, 0.1] as C3, charTint: [0.82, 0.86, 1.0] as C3,
  sky: ["#3a3a6a", "#2e2e5c", "#22224a", "#16183a", "#0c0e24"], e: [0, 4, 10, 20, 45], fog: "#1e2040",
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#1f2c36", 8, 80);
  private disc: THREE.Sprite; private moon: THREE.Sprite; private cloud: THREE.Mesh;
  private clouds: THREE.Mesh[] = [];
  private nightG = new THREE.Group(); private dayG = new THREE.Group();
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
          float s = step(0.997, h(g)) * smoothstep(0.08, 0.35, el) * stars;
          gl_FragColor = vec4(c + vec3(s) * 0.9, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2, 2, 2), fog: false, depthWrite: false }));
    this.disc.frustumCulled = false; this.disc.layers.set(NOINK); R.add(this.disc);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: new THREE.Color(1.15, 1.15, 1.15), fog: false, depthWrite: false }));
    this.moon.frustumCulled = false; this.moon.layers.set(NOINK); this.moon.renderOrder = -0.5; R.add(this.moon);
    this.cloud = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloudHD(31, { lit: "#4a4a78", mid: "#34345e", shade: "#24244a" }), transparent: true, depthWrite: false, fog: false }));
    this.cloud.frustumCulled = false; this.cloud.layers.set(NOINK); this.cloud.renderOrder = -0.4; R.add(this.cloud);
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
    const km: Mat = (k, p) => lam(k, () => p);
    const M = {
      floor: lam("ygfloor", () => ({ map: rep(planksTex(), 3, 3) })), wall: lam("ygwall", () => ({ color: "#d8d0b8" })), wallLow: lam("ygwalllow", () => ({ color: "#7a9a8a" })),
      board: lam("ygboard", () => ({ color: "#2a4a3a" })), boardRim: lam("ygboardrim", () => ({ color: "#8a6a4a" })), chalk: lam("ygchalk", () => ({ color: "#f2f2ea" })),
      deskTop: lam("ygdesktop", () => ({ color: "#c8a070" })), metal: lam("ygmetal", () => ({ color: "#4a4e56" })), seat: lam("ygseat", () => ({ color: "#3a6a9a" })),
      trim: lam("ygtrim", () => ({ color: "#e8dcc0" })), ceil: lam("ygceil", () => ({ color: "#ece6d8" })), wood: lam("ygwood", () => ({ color: "#6a4630" })),
      paper: lam("ygpaper", () => ({ color: "#fbf6ea" })), black: lam("ygblack", () => ({ color: "#18181c" })),
      bldA: lam("ygbldA", () => ({ color: "#2a2848" })), bldB: lam("ygbldB", () => ({ color: "#34305a" })),
    };
    const tube = glowBasic([1.9, 1.95, 1.9]), winLit = glowBasic([2.4, 1.6, 0.8]);
    R.add(this.dayG); R.add(this.nightG);

    // ================= classroom (x 200): blackboard wall at z -3.2, windows on the +z wall, desks facing -z =================
    const b = new Batch(), sx = SX;
    b.add(new THREE.PlaneGeometry(8.4, 7).rotateX(-Math.PI / 2).translate(sx, 0, 0), M.floor);
    b.add(new THREE.PlaneGeometry(8.4, 7).rotateX(Math.PI / 2).translate(sx, 3.0, 0), M.ceil);
    // front wall with the blackboard, chalk scribbles (shapes, no words), the clock above
    b.add(new THREE.PlaneGeometry(8.4, 3.0).translate(sx, 1.5, -3.2), M.wall); b.add(new THREE.PlaneGeometry(8.4, 0.9).translate(sx, 0.45, -3.19), M.wallLow);
    b.add(B(sx - 2.6, 0.95, -3.19, sx + 2.6, 2.35, -3.15), M.boardRim); b.add(B(sx - 2.5, 1.0, -3.16, sx + 2.5, 2.3, -3.12), M.board);
    for (let i = 0; i < 7; i++) b.add(B(sx - 2.2 + i * 0.35, 1.9 - (i % 3) * 0.04, -3.12, sx - 2.0 + i * 0.35 + 0.1 * (i % 2), 1.93 - (i % 3) * 0.04, -3.11), M.chalk);
    for (let i = 0; i < 5; i++) b.add(B(sx + 0.4 + i * 0.3, 1.5, -3.12, sx + 0.6 + i * 0.3, 1.53, -3.11), M.chalk);
    b.add(placa3(sx + 2.9, 2.55, -3.18, 0.5, 0.25), brilho("yg|rel0758", relogioTex("07:58"), 1.2));
    // side walls: left plain with a notice board, right with the door (presente is filmed through it)
    b.add(new THREE.PlaneGeometry(7, 3.0).rotateY(Math.PI / 2).translate(sx - 4.2, 1.5, 0), M.wall); b.add(new THREE.PlaneGeometry(7, 3.0).rotateY(-Math.PI / 2).translate(sx + 4.2, 1.5, 0), M.wall);
    b.add(B(sx - 4.19, 1.2, -1.5, sx - 4.15, 2.2, 0.5), M.wood);
    for (const [z, y, c] of [[-1.2, 1.9, "#ffcf4a"], [-0.6, 1.6, "#6af0ff"], [0.0, 1.85, "#ff8a6a"]] as [number, number, string][]) b.add(B(sx - 4.15, y - 0.18, z - 0.2, sx - 4.13, y + 0.18, z + 0.2), km("yg|nota" + c, { color: c }));
    // back wall: big windows with the city by day (depth behind Mei)
    b.add(new THREE.PlaneGeometry(8.4, 0.9).rotateY(Math.PI).translate(sx, 0.45, 3.2), M.wallLow); b.add(new THREE.PlaneGeometry(8.4, 0.6).rotateY(Math.PI).translate(sx, 2.7, 3.2), M.wall);
    for (let i = 0; i < 4; i++) {
      const x = sx - 3.15 + i * 2.1;
      b.add(new THREE.PlaneGeometry(1.8, 1.5).rotateY(Math.PI).translate(x, 1.65, 3.22), brilho("yg|jandia", janelaTex("dia"), 1.15));
      b.add(B(x - 0.95, 0.9, 3.15, x + 0.95, 0.96, 3.3), M.trim); b.add(B(x - 0.03, 0.9, 3.17, x + 0.03, 2.4, 3.22), M.trim);
      if (i < 3) b.add(B(x + 0.9, 0.9, 3.17, x + 1.2, 2.4, 3.25), M.wall);
    }
    b.add(B(sx - 4.2, 0.9, 3.17, sx - 4.05, 2.4, 3.25), M.wall);
    // ceiling tubes (the practical light), teacher's desk with the roll call
    for (const z of [-1.8, 0.2, 2.0]) for (const x of [-1.6, 1.6]) { b.add(B(sx + x - 0.7, 2.93, z - 0.06, sx + x + 0.7, 2.97, z + 0.06), tube); this.glows.push({ pos: [sx + x, 2.85, z], s: 1.6, col: "rgba(235,245,255,0.45)", set: "sala" }); }
    b.add(B(sx - 0.9, 0.72, -2.65, sx + 0.5, 0.78, -1.95), M.wood); b.add(B(sx - 0.85, 0, -2.6, sx + 0.45, 0.72, -2.55), M.wood);
    b.add(B(sx + 0.15, 0.78, -2.5, sx + 0.4, 0.9, -2.3), km("yg|livros", { color: "#c0353a" })); b.add(cyl(0.04, 0.04, 0.12, 12).translate(sx - 0.7, 0.78, -2.4), km("yg|caneca", { color: "#f0ece4" }));
    // desks and chairs: chair seat top 0.45 (people at y 0.35), desk top 0.72 in front of them (toward the board)
    for (const [x, , z] of DESKS) {
      b.add(B(x - 0.32, 0.69, z - 0.72, x + 0.32, 0.73, z - 0.3), M.deskTop);
      for (const dx of [-0.29, 0.29]) b.add(B(x + dx - 0.02, 0, z - 0.7, x + dx + 0.02, 0.69, z - 0.66), M.metal);
      b.add(B(x - 0.2, 0.41, z - 0.15, x + 0.2, 0.45, z + 0.2), M.seat); b.add(B(x - 0.2, 0.45, z + 0.17, x + 0.2, 0.85, z + 0.2), M.seat);
      for (const dx of [-0.18, 0.18]) b.add(B(x + dx - 0.015, 0, z + 0.15, x + dx + 0.015, 0.41, z + 0.19), M.metal);
      b.add(B(x - 0.12, 0.73, z - 0.6, x + 0.1, 0.745, z - 0.45), M.paper);
    }
    planta(b, km, [sx, 0, 0], -3.7, 2.7, 1.2);
    b.build(R);
    // frame inside the frame: the last roll call seen through the classroom door
    const pid = SHOTS.find((x) => x.crowd === "presente")!, kd = new Batch();
    moldura(kd, km, "porta", baseCam(pid.id, pid.a), 0.3); this.frame(kd, "presente");

    // ================= Mei's room (x 620): rain on the window, 23:12 on the clock, the keyboard on the desk =================
    const kq = new Batch(), rq = quarto(kq, km, [OX, 0, 0], { janela: "chuva", hora: "23:12", parede: "#3a3a6a", cama: "#5a5a8a", poster: "#6af0ff" });
    kq.add(B(OX + 0.62, 0.78, -1.62, OX + 1.22, 0.83, -1.47), M.black);
    kq.add(new THREE.PlaneGeometry(0.56, 0.11).rotateX(-Math.PI / 2).translate(OX + 0.92, 0.832, -1.535), km("yg|teclas", { map: keysTex() }));
    kq.add(B(OX + 0.64, 0.83, -1.62, OX + 1.2, 0.86, -1.6), M.black);
    kq.build(R); for (const g of rq.glows) this.glows.push({ ...g, set: "room" });
    const jid = SHOTS.find((x) => x.crowd === "janela")!, kj = new Batch();
    moldura(kj, km, "janela", baseCam(jid.id, jid.a), 0.25); this.frame(kj, "janela");

    // ================= bus stop (x 1000) with lit buildings behind the shelter =================
    const kp = new Batch(), rp = pontoOnibus(kp, km, [PX, 0, 0]);
    for (let i = 0; i < 9; i++) {
      const x0 = PX - 12 + i * 2.8, h = 6 + ((i * 3.7) % 7), z0 = 7 + (i % 3) * 2.5;
      kp.add(B(x0, 0, z0, x0 + 2.6, h, z0 + 2), i % 2 ? M.bldA : M.bldB);
      for (let y = 1.5; y < h - 0.6; y += 1.3) for (let k = 0.4; k < 2.3; k += 0.7) if (((i * 7 + y * 3 + k * 5) | 0) % 3 === 0) kp.add(new THREE.PlaneGeometry(0.4, 0.6).rotateY(Math.PI).translate(x0 + k, y, z0 - 0.01), winLit);
    }
    kp.add(new THREE.PlaneGeometry(40, 12).rotateX(-Math.PI / 2).translate(PX, 0.001, 9), km("yg|asfalto2", { color: "#2a2a34" }));
    kp.build(R); for (const g of rp.glows) this.glows.push({ ...g, set: "ponto" });

    // ================= neon street (x 1200) =================
    const kn = new Batch(), rn = ruaNeon(kn, km, [NX, 0, 0]);
    kn.build(R); for (const g of rn.glows) this.glows.push({ ...g, set: "neon" });
  }

  /** a frame-inside-the-frame (moldura) only exists in its own shot: elsewhere it would wall off the set */
  private frames: { crowd: string; g: THREE.Group }[] = [];
  private frame(b: Batch, crowd: string) { const g = new THREE.Group(); b.build(g); this.root.add(g); this.frames.push({ crowd, g }); }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }
  private fwd = new THREE.Vector3(); private rgt = new THREE.Vector3();

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s: ShotDef = SHOTS[id - 1], L: LightPreset = LIGHTS[s.light];
    for (const fr of this.frames) fr.g.visible = fr.crowd === s.crowd;
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.08; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light];
    const night = !!s.night, set = setOf(s);
    const cov = 0;
    // sun: camera-relative (frozen at the shot's first frame) outdoors, a fixed key indoors, the moon at night
    const c0 = camAt(id, s.a);
    this.fwd.set(c0.look[0] - c0.pos[0], 0, c0.look[2] - c0.pos[2]).normalize();
    this.rgt.set(-this.fwd.z, 0, this.fwd.x);
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const dir = set === "neon" ? V(0.3, 0.8, 0.5).normalize() : set === "room" ? V(0.25, 0.6, -1).normalize() : set === "sala" ? V(0.2, 0.7, 1).normalize() : s.inside ? V(0.4, 0.8, 0.45).normalize() : s.sunDir ? V(...s.sunDir).normalize() : night ? V(0.55, 0.78, -0.3).normalize()
      : V(0, 0, 0).addScaledVector(this.fwd, Math.cos(az) * Math.cos(el)).addScaledVector(this.rgt, Math.sin(az) * Math.cos(el)).setY(Math.sin(el)).normalize();
    this.sun.castShadow = !s.inside;
    this.hemi.color.set(night ? "#3a4290" : L.sky); this.hemi.groundColor.set(night ? "#1d1830" : L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(night ? "#9fb2ff" : L.sunCol); this.sun.intensity = night ? 1.6 : L.sunI;
    const Rr = s.inside ? 14 : 24;
    this.sun.position.copy(focus).addScaledVector(dir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 500; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    const fl = flashAt(f);
    // the shot's palette (comum/clima.ts) tints the light (luz) and the shade (sombra), and paints the sky (ceu)
    const P = palOf(s, t), luz = this.col.set(P.luz), lc: C3 = [luz.r, luz.g, luz.b], lm = Math.max(...lc) || 1;
    const tw: C3 = s.tint ?? (lc.map((v) => 0.45 + 0.55 * (v / lm)) as C3);
    // golden outdoors: warmer, lighter shade than the template's blue-violet (the street is a canyon, mostly in shade)
    const lit: C3 = night ? NIGHT.lit : L.lit, shd0: C3 = night ? NIGHT.shade : s.light === "golden" && !s.inside ? [0.44, 0.33, 0.42] : L.shade;
    const so = this.col.set(P.sombra), sm = Math.max(so.r, so.g, so.b) || 1;
    const shd: C3 = [shd0[0] * (0.55 + 0.45 * so.r / sm), shd0[1] * (0.55 + 0.45 * so.g / sm), shd0[2] * (0.55 + 0.45 * so.b / sm)];
    const dim = 1 - 0.4 * cov;
    TONE.uLitCol.value.set(dim * lit[0] * tw[0] + fl * 1.4, dim * lit[1] * tw[1] + fl * 1.3, dim * lit[2] * tw[2] + fl * 1.2);
    TONE.uShadeCol.value.set(shd[0] * tw[0] + fl * 0.8, shd[1] * tw[1] + fl * 0.8, shd[2] * tw[2] + fl * 0.8);
    TONE.uShadeLift.value.set(...(night ? NIGHT.lift : L.lift));
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    const ct: C3 = night ? NIGHT.charTint : L.charTint;
    CHAR.uCharTint.value.set(ct[0] * tw[0] + fl, ct[1] * tw[1] + fl, ct[2] * tw[2] + fl); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    const sk0 = new THREE.Color(P.ceu[1]), sk1 = new THREE.Color(P.ceu[0]);
    const skyC = [0, 0.25, 0.5, 0.75, 1].map((k) => "#" + sk0.clone().lerp(sk1, k).getHexString());
    skyC.forEach((hx, i) => { untone(hx, su["c" + i].value); (su["c" + i].value as THREE.Color).lerp(this.col.setRGB(1, 1, 1), fl * 0.6); });
    su.stars.value = night ? 1 : 0;
    const e = NIGHT.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(night ? NIGHT.fog : L.fog, this.fog.color);
    this.fog.near = night ? 60 : L.fogNear; this.fog.far = night ? 600 : L.fogFar;
    if (s.inside) { this.fog.near = 30; this.fog.far = 200; }
    scene.fog = this.fog; scene.background = null;
    // sun disc (golden, low ahead), the moon per shot, and the cloud that crosses it
    this.disc.visible = !s.inside && !night && s.light === "golden";
    this.disc.position.copy(cam.position).addScaledVector(dir, 900);
    this.disc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(3.2)));
    (this.disc.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(2.2);
    this.moon.visible = false; this.cloud.visible = false;
    for (const m of this.clouds) { m.visible = !night; m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).color.setRGB(1, 0.85, 0.8); }
    this.nightG.visible = night; this.dayG.visible = !night;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: dir });
    for (const g of this.glows) {
      if (g.set !== set) continue;
      if (g.night && !night) continue;
      st.fx.push({ key: `glow|${g.col}`, cw: 256, ch: 256, draw: glowDraw(g.col), x: g.pos[0], y: g.pos[1], z: g.pos[2], w: g.s, h: g.s, soft: true } as FxPlace);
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

// "Tek It" world (original designs: a generic low city at night, no real landmarks, logos or signs).
// Sets far apart on x (story.ts):
//   rooftop (x 0): roof top at y 0, parapet, water tank, stair hut; a low city of lit-window blocks around it, ground at y -40.
//   street (x 200): road along z, brick blocks both sides, lamps; his lit window on the +x side (HISWIN).
//   studio (x 320): small brick room, a bulb, keyboard, mic. Bedroom (x 620): a window opening in the -z wall, bed, desk.
// The moon is a sprite placed per shot (moonOf), a dark cloud crosses it in shot "moon".
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, addVeg } from "./build";
import { ctex, rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, FxPlace, stage } from "./cast";
import { Pen } from "./toon";
import { FPS, SHOTS, camAt, ShotDef, V3, flashAt, HX, LX, OX, C3, moonOf, cloudOver, HISWIN } from "./story";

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

type Glow = { pos: V3; s: number; col: string; set: string; night?: boolean };
const SETS: Record<string, string> = {
  window: "room", cafune: "room", phone: "room", pack: "room", duo: "studio", leave: "street", lookback: "street", end: "street",
};
const setOf = (s: ShotDef) => SETS[s.crowd] ?? "roof";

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
    const M = {
      asphalt: lam("tkasphalt", () => ({ map: rep(noisy("tkasph", "#4a4a50", ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.15)"], 6000, 3), 60, 60) })),
      lane: lam("tklane", () => ({ color: "#e2d8b0" })), walk: lam("tkwalk", () => ({ color: "#9a958a" })), curb: lam("tkcurb", () => ({ color: "#b8b2a4" })),
      brickR: lam("tkbrickR", () => ({ map: rep(brickTex("tkbr1", "#9a4a36", "#6a5a50"), 3, 3) })),
      brickT: lam("tkbrickT", () => ({ map: rep(brickTex("tkbr2", "#b0724a", "#7a6a5c"), 3, 3) })),
      cream: lam("tkcream", () => ({ color: "#d8c8a4" })), stoneW: lam("tkstone", () => ({ color: "#a89c86" })),
      trim: lam("tktrim", () => ({ color: "#e8dcc0" })), winDark: lam("tkwindark", () => ({ color: "#26303e" })),
      awnR: lam("tkawnR", () => ({ color: "#a8323a" })), awnG: lam("tkawnG", () => ({ color: "#2f6a4a" })), awnB: lam("tkawnB", () => ({ color: "#2e4a7a" })),
      metal: lam("tkmetal", () => ({ color: "#4a4e56" })), tire: lam("tktire", () => ({ color: "#1c1c20" })),
      carM: lam("tkcar", () => ({ color: "#7a2e2a" })), carBlue: lam("tkcarblue", () => ({ color: "#3a5a7a" })), carGrey: lam("tkcargrey", () => ({ color: "#8a8a86" })),
      tar: lam("tktar", () => ({ map: rep(noisy("tktarT", "#5a5560", ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.14)"], 5000, 4), 6, 6) })),
      concrete: lam("tkconcrete", () => ({ map: rep(noisy("tkconc", "#7a7872", ["rgba(255,255,255,0.06)", "rgba(0,0,0,0.12)"], 4000, 5), 4, 4) })),
      cityA: lam("tkcityA", () => ({ color: "#6a6478" })), cityB: lam("tkcityB", () => ({ color: "#5a5f74" })), cityC: lam("tkcityC", () => ({ color: "#8a7a70" })),
      cityD: lam("tkcityD", () => ({ map: rep(brickTex("tkbr4", "#8a4a3a", "#5a4a44"), 6, 12) })),
      tank: lam("tktank", () => ({ color: "#7a5a40" })), tankRoof: lam("tktankroof", () => ({ color: "#4a3a30" })),
      baseBrick: lam("tkbasebrick", () => ({ map: rep(brickTex("tkbr3", "#7a3e30", "#4a3a34"), 2, 1) })),
      wood: lam("tkwood", () => ({ color: "#6a4630" })), darkWood: lam("tkdarkwood", () => ({ color: "#3a2418" })), planks: lam("tkplanksM", () => ({ map: rep(planksTex(), 2, 2) })),
      black: lam("tkblack", () => ({ color: "#1a1a1e" })), rug: lam("tkrug", () => ({ color: "#6a4a6a" })),
      roomWall: lam("tkroomwall", () => ({ color: "#9c8cb8" })), ceil: lam("tkceil", () => ({ color: "#c8bcd8" })),
      sheet: lam("tksheet", () => ({ color: "#e8e0f0" })), blanket: lam("tkblanket", () => ({ color: "#5a6aa8" })), pillow: lam("tkpillow", () => ({ color: "#f4eee6" })),
      posterA: lam("tkposA", () => ({ color: "#d8a040" })), posterB: lam("tkposB", () => ({ color: "#4a8aa0" })), posterC: lam("tkposC", () => ({ color: "#c05a6a" })),
      keys: lam("tkkeys", () => ({ color: "#f2eee4" })),
    };
    const winNight = glowBasic([2.0, 1.4, 0.65]), winBlue = glowBasic([0.9, 1.1, 1.8]), winWarm = glowBasic([2.6, 1.7, 0.8]);
    const winDay = lam("tkwinday", () => ({ color: "#44506a" })), winGlint = glowBasic([1.9, 1.2, 0.75]);

    // ================= rooftop (x 0, roof top y 0) =================
    const rf = new Batch();
    rf.add(B(-7, -40, -6.2, 7, -0.02, 6.2), M.cityD);
    rf.add(B(-6.98, -0.05, -6.18, 6.98, 0, 6.18), M.tar);
    // parapet all round (top y 0.55), coping on top
    for (const [x0, z0, x1, z1] of [[-7, -6.2, 7, -5.95], [-7, 5.95, 7, 6.2], [-7, -6.2, -6.75, 6.2], [6.75, -6.2, 7, 6.2]]) {
      rf.add(B(x0, 0, z0, x1, 0.5, z1), M.cityD); rf.add(B(x0, 0.5, z0, x1, 0.58, z1), M.concrete); // flush coping: a 5 cm overhang made a sliver whose ink line shimmered
    }
    // water tank on legs, stair hut with a door, vents
    for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) rf.add(B(4.2 + dx - 0.08, 0, 2.6 + dz - 0.08, 4.2 + dx + 0.08, 2.2, 2.6 + dz + 0.08), M.metal);
    rf.add(cyl(1.25, 1.25, 2.4, 24).translate(4.2, 2.2, 2.6), M.tank); rf.add(new THREE.ConeGeometry(1.35, 0.9, 24).translate(4.2, 5.05, 2.6), M.tankRoof);
    rf.add(B(-5.6, 0, 1.4, -3.2, 2.7, 4.6), M.concrete); rf.add(B(-4.9, 0, 1.35, -3.9, 2.1, 1.4), M.darkWood);
    for (const [x, z] of [[1.8, 3.8], [-1.2, 4.6]]) rf.add(B(x - 0.5, 0, z - 0.4, x + 0.5, 0.7, z + 0.4), M.metal);
    rf.add(cyl(0.04, 0.03, 3.2, 6).translate(-6.2, 0.58, 5.4), M.metal);
    rf.build(R);
    this.glows.push({ pos: [-4.4, 2.35, 1.3], s: 1.6, col: "rgba(255,200,130,0.8)", set: "roof" });
    // the low city around the roof: blocks on a jittered grid, tops mostly below the roof in front (-z), taller far away
    const ct = new Batch(), nb = new Batch(), db = new Batch();
    ct.add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, -40, 0), M.asphalt);
    let i = 0;
    for (let gx = -9; gx <= 9; gx++) for (let gz = -14; gz <= 6; gz++, i++) {
      const cx = gx * 15 + 4 * (hh(i, 11) - 0.5), cz = gz * 15 + 4 * (hh(i, 12) - 0.5);
      if (Math.abs(cx) < 15 && Math.abs(cz) < 13) continue;
      if (hh(i, 16) < 0.12) continue;
      const w = 9 + 4 * hh(i, 13), d = 9 + 4 * hh(i, 14), dist = Math.hypot(cx, cz);
      const front = cz < 0 && Math.abs(cx) < 50 && dist < 70;
      const top = front ? -16 + 12 * hh(i, 15) : -12 + 22 * hh(i, 15) + (dist > 90 && hh(i, 17) < 0.25 ? 30 : 0);
      ct.add(B(cx - w / 2, -40, cz - d / 2, cx + w / 2, top, cz + d / 2), [M.cityA, M.cityB, M.cityC, M.cityD][i % 4]);
      ct.add(B(cx - w / 2, top, cz - d / 2, cx + w / 2, top + 0.4, cz + d / 2), M.concrete); // flush cap: a 15 cm lip sat right at the ink depth threshold far away and broke into crawling dashes
      if (hh(i, 18) < 0.3) { ct.add(cyl(0.9, 0.9, 1.6, 12).translate(cx + 1.5, top + 1.4, cz), M.tank); for (const k of [-0.6, 0.6]) ct.add(B(cx + 1.5 + k - 0.06, top, cz - 0.06, cx + 1.5 + k + 0.06, top + 1.4, cz + 0.06), M.metal); }
      const win = (geo: THREE.BufferGeometry, seed: number) => {
        db.add(geo, hh(seed, 23) < 0.06 ? winGlint : winDay);
        const k = hh(seed, 21); if (k < 0.34) nb.add(geo, k < 0.05 ? winBlue : winNight);
      };
      const y0 = Math.max(-38, top - 30);
      for (let y = top - 2; y > y0; y -= 3.0) {
        const faceZ = cz < 0 ? cz + d / 2 + 0.06 : cz - d / 2 - 0.06, ry = cz < 0 ? 0 : Math.PI;
        for (let k = -w / 2 + 1.2; k <= w / 2 - 1.2; k += 2.2) win(new THREE.PlaneGeometry(1.1, 1.5).rotateY(ry).translate(cx + k, y, faceZ), i * 977 + y * 13 + k * 7);
        if (dist < 60) {
          const faceX = cx < 0 ? cx + w / 2 + 0.06 : cx - w / 2 - 0.06, rx = cx < 0 ? Math.PI / 2 : -Math.PI / 2;
          for (let k = -d / 2 + 1.2; k <= d / 2 - 1.2; k += 2.2) win(new THREE.PlaneGeometry(1.1, 1.5).rotateY(rx).translate(faceX, y, cz + k), i * 613 + y * 11 + k * 5);
        }
      }
    }
    // our own building's facade windows below the parapet (seen in the front shots)
    for (let y = -2.2; y > -30; y -= 3.0) for (let x = -5.8; x <= 5.8; x += 2.3) {
      const g2 = new THREE.PlaneGeometry(1.1, 1.5).rotateY(Math.PI).translate(x, y, -6.26), sd = Math.round(x * 10 + y * 7);
      db.add(g2, winDay); if (hh(sd, 31) < 0.3) nb.add(g2, winNight);
    }
    db.build(this.dayG, false); R.add(this.dayG);
    ct.build(R);
    nb.build(this.nightG, false); R.add(this.nightG);
    this.nightG.traverse((o) => o.layers.set(NOINK));

    // ================= street (x 200) =================
    const b = new Batch(), sx = HX;
    b.add(new THREE.PlaneGeometry(110, 300).rotateX(-Math.PI / 2).translate(sx, 0, 0), M.asphalt); // narrow: a wider plane reached the studio floor (x 320) and z-fought it
    for (let z = -148; z < 118; z += 6) b.add(new THREE.PlaneGeometry(0.16, 2.6).rotateX(-Math.PI / 2).translate(sx, 0.03, z), M.lane);
    for (const sd of [-1, 1]) { b.add(B(sx + (sd < 0 ? -9.2 : 5.15), 0, -150, sx + (sd < 0 ? -5.15 : 9.2), 0.15, 120), M.walk); b.add(B(sx + (sd < 0 ? -5.15 : 5), 0, -150, sx + (sd < 0 ? -5 : 5.15), 0.17, 120), M.curb); }
    let bi = 0;
    const mats = [M.brickR, M.brickT, M.cream, M.stoneW];
    const awns = [M.awnR, M.awnG, M.awnB];
    for (const sd of [-1, 1]) for (let z = -150; z < 118; ) {
      const w = 8 + 6 * hh(bi, 1), hgt = 9 + 9 * hh(bi, 2), x0 = sx + (sd < 0 ? -26 : 9.2), x1 = sx + (sd < 0 ? -9.2 : 26);
      b.add(B(x0, 0, z, x1, hgt, z + w - 0.3), mats[bi % 4]);
      b.add(B(sd < 0 ? x1 - 0.05 : x0 - 0.3, hgt - 0.4, z - 0.1, sd < 0 ? x1 + 0.3 : x0 + 0.05, hgt + 0.3, z + w - 0.2), M.trim);
      const face = sd < 0 ? x1 + 0.02 : x0 - 0.02, ry = sd < 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let y = 4.4; y < hgt - 1.2; y += 2.8) for (let zz = z + 1.3; zz < z + w - 1.4; zz += 2.0) {
        const k = hh(bi * 31 + y * 7 + zz, 4);
        const nearHis = sd > 0 && Math.abs(zz - HISWIN[2]) < 7;
        if (sd > 0 && Math.abs(zz - HISWIN[2]) < 1.2 && Math.abs(y - HISWIN[1]) < 1.6) continue; // his window goes here
        b.add(new THREE.PlaneGeometry(1.0, 1.5).rotateY(ry).translate(face, y, zz), k < (nearHis ? 0 : 0.18) ? winNight : M.winDark);
        b.add(B(sd < 0 ? x1 : x0 - 0.14, y - 0.86, zz - 0.62, sd < 0 ? x1 + 0.14 : x0, y - 0.76, zz + 0.62), M.trim);
      }
      b.add(B(sd < 0 ? x1 : x0 - 0.06, 0.15, z + 0.8, sd < 0 ? x1 + 0.06 : x0, 2.7, z + w - 1.1), M.winDark);
      b.add(B(sd < 0 ? x1 : x0 - 1.4, 2.9, z + 0.6, sd < 0 ? x1 + 1.4 : x0, 3.05, z + w - 0.9), awns[bi % 3]);
      bi++; z += w;
    }
    // his window: bigger, warm, a frame and a sill
    b.add(new THREE.PlaneGeometry(1.5, 1.9).rotateY(-Math.PI / 2).translate(HISWIN[0] - 0.04, HISWIN[1], HISWIN[2]), winWarm);
    b.add(B(HISWIN[0] - 0.3, HISWIN[1] - 1.05, HISWIN[2] - 0.9, HISWIN[0] - 0.02, HISWIN[1] - 0.92, HISWIN[2] + 0.9), M.trim);
    this.glows.push({ pos: [HISWIN[0] - 0.5, HISWIN[1], HISWIN[2]], s: 5.5, col: "rgba(255,190,110,0.75)", set: "street" });
    for (let z = -140; z < 112; z += 12) for (const sd of [-1, 1]) {
      if (z % 24 === 0) addVeg(b, "round", sx + sd * 7.6, 0.15, z + 3, 4.2 + 1.2 * hh(z, sd), z * 13 + sd);
      b.add(cyl(0.07, 0.06, 4.4, 8).translate(sx + sd * 5.5, 0.15, z - 3), M.metal);
      b.add(B(sx + sd * 5.5 - 0.2, 4.5, z - 3.2, sx + sd * 5.5 + 0.2, 4.7, z - 2.8), M.metal);
      this.glows.push({ pos: [sx + sd * 5.5, 4.4, z - 3], s: 2.8, col: "rgba(255,210,150,0.6)", set: "street" });
    }
    const car = (bt: Batch, x: number, z: number, yaw: number, mat: THREE.Material) => {
      const m = new THREE.Matrix4().makeRotationY(yaw).premultiply(at(x, 0, z));
      bt.add(B(-0.9, 0.3, -2.1, 0.9, 1.0, 2.1).applyMatrix4(m), mat);
      bt.add(B(-0.8, 1.0, -1.0, 0.8, 1.55, 1.1).applyMatrix4(m), mat); bt.add(B(-0.82, 1.05, -0.95, 0.82, 1.48, 1.05).applyMatrix4(m), M.winDark);
      for (const [dx, dz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) bt.add(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14).rotateZ(Math.PI / 2).translate(dx, 0.34, dz).applyMatrix4(m), M.tire);
    };
    car(b, sx - 4.2, -16, 0, M.carBlue); car(b, sx - 4.2, 22, 0, M.carGrey); car(b, sx + 4.2, -30, Math.PI, M.carM); car(b, sx - 4.2, -60, 0, M.carM); car(b, sx + 4.2, -90, Math.PI, M.carGrey);
    b.build(R);

    // ================= studio (x 320) =================
    const bs = new Batch(), lx = LX;
    bs.add(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(lx, 0, 0), M.planks);
    bs.add(B(lx - 2, 0, -1.9, lx + 2, 0.03, 1.1), M.rug);
    bs.add(new THREE.PlaneGeometry(9, 9).rotateX(Math.PI / 2).translate(lx, 2.8, 0), M.ceil);
    bs.add(new THREE.PlaneGeometry(9, 2.8).translate(lx, 1.4, -3.5), M.baseBrick);
    for (const sd of [-1, 1]) bs.add(new THREE.PlaneGeometry(9, 2.8).rotateY(-sd * Math.PI / 2).translate(lx + sd * 4.5, 1.4, 0), M.baseBrick);
    bs.add(new THREE.PlaneGeometry(9, 2.8).rotateY(Math.PI).translate(lx, 1.4, 4.5), M.baseBrick);
    // keyboard on an X stand (left), mic stand (right), a desk with two small speakers, posters (blank colours)
    for (const sd of [-1, 1]) bs.add(B(lx - 1.0 + sd * 0.25 - 0.03, 0, -1.0, lx - 1.0 + sd * 0.25 + 0.03, 0.8, -0.95), M.metal);
    bs.add(B(lx - 1.55, 0.8, -1.2, lx - 0.45, 0.88, -0.85), M.black); bs.add(B(lx - 1.5, 0.88, -1.0, lx - 0.5, 0.9, -0.86), M.keys);
    bs.add(cyl(0.015, 0.015, 1.45).translate(lx + 0.75, 0, -0.75), M.metal); bs.add(cyl(0.2, 0.2, 0.03).translate(lx + 0.75, 0, -0.75), M.metal);
    bs.add(B(lx + 0.7, 1.45, -0.8, lx + 0.8, 1.6, -0.7), M.black);
    bs.add(B(lx - 1.2, 0.72, -3.4, lx + 1.6, 0.8, -2.7), M.wood); for (const x of [-1.1, 1.5]) bs.add(B(lx + x - 0.05, 0, -3.35, lx + x + 0.05, 0.72, -2.75), M.wood);
    for (const x of [-0.9, 1.2]) bs.add(B(lx + x - 0.15, 0.8, -3.3, lx + x + 0.15, 1.2, -3.0), M.black);
    bs.add(B(lx - 0.3, 0.8, -3.2, lx + 0.4, 1.25, -3.15), M.metal);
    for (const [x, m] of [[-2.6, M.posterA], [2.9, M.posterC]] as [number, THREE.Material][]) bs.add(B(lx + x - 0.4, 1.2, -3.49, lx + x + 0.4, 2.2, -3.47), m);
    bs.add(cyl(0.01, 0.01, 0.6).translate(lx, 2.2, -0.4), M.black);
    bs.build(R);
    this.glows.push({ pos: [lx, 2.15, -0.4], s: 3.2, col: "rgba(255,190,110,0.9)", set: "studio" });
    this.glows.push({ pos: [lx + 0.05, 1.02, -3.14], s: 0.9, col: "rgba(140,180,255,0.7)", set: "studio" });

    // ================= bedroom (x 620): window opening in the -z wall =================
    const of = new Batch(), ox = OX, wx0 = ox - 1.5, wx1 = ox + 0.7, wy0 = 0.95, wy1 = 2.35;
    of.add(new THREE.PlaneGeometry(8, 10).rotateX(-Math.PI / 2).translate(ox, 0, 0), M.planks);
    of.add(new THREE.PlaneGeometry(8, 10).rotateX(Math.PI / 2).translate(ox, 3, 0), M.ceil);
    of.add(B(ox - 4, 0, -4.2, wx0, 3, -4), M.roomWall); of.add(B(wx1, 0, -4.2, ox + 4, 3, -4), M.roomWall);
    of.add(B(wx0, 0, -4.2, wx1, wy0, -4), M.roomWall); of.add(B(wx0, wy1, -4.2, wx1, 3, -4), M.roomWall);
    of.add(B(wx0 - 0.06, wy0 - 0.08, -4.3, wx1 + 0.06, wy0, -3.85), M.trim); // sill
    of.add(B((wx0 + wx1) / 2 - 0.03, wy0, -4.12, (wx0 + wx1) / 2 + 0.03, wy1, -4.08), M.trim); // mullion
    of.add(B(wx0, (wy0 + wy1) / 2 - 0.03, -4.12, wx1, (wy0 + wy1) / 2 + 0.03, -4.08), M.trim);
    for (const sd of [-1, 1]) of.add(new THREE.PlaneGeometry(10, 3).rotateY(-sd * Math.PI / 2).translate(ox + sd * 4, 1.5, 0), M.roomWall);
    of.add(new THREE.PlaneGeometry(8, 3).rotateY(Math.PI).translate(ox, 1.5, 5), M.roomWall);
    // bed against the +x wall, desk and lamp on the left, a rug, posters
    of.add(B(ox + 0.8, 0, -3.0, ox + 2.8, 0.32, -0.2), M.darkWood); of.add(B(ox + 0.85, 0.32, -2.95, ox + 2.75, 0.5, -0.25), M.sheet);
    of.add(B(ox + 0.82, 0.5, -1.9, ox + 2.78, 0.56, -0.22), M.blanket); of.add(B(ox + 1.2, 0.5, -2.85, ox + 2.4, 0.66, -2.35), M.pillow);
    of.add(B(ox + 0.78, 0, -3.08, ox + 2.82, 0.9, -3.0), M.darkWood);
    of.add(B(ox - 3.6, 0.72, -2.6, ox - 2.2, 0.8, -1.2), M.wood); for (const z of [-2.5, -1.3]) of.add(B(ox - 3.55, 0, z - 0.05, ox - 2.25, 0.72, z + 0.05), M.wood);
    of.add(cyl(0.02, 0.02, 0.45).translate(ox - 2.6, 0.8, -2.2), M.metal); of.add(new THREE.ConeGeometry(0.16, 0.18, 16, 1, true).translate(ox - 2.6, 1.3, -2.2), M.posterA);
    of.add(B(ox - 1.4, 0, -2.0, ox + 0.8, 0.03, -0.4), M.rug);
    for (const [x, m] of [[-3.0, M.posterB], [2.0, M.posterC]] as [number, THREE.Material][]) of.add(B(ox + x - 0.35, 1.3, -3.98, ox + x + 0.35, 2.2, -3.95), m);
    of.build(R);
    this.glows.push({ pos: [ox - 2.6, 1.15, -2.2], s: 1.4, col: "rgba(255,200,130,0.8)", set: "room" });
    // what the window sees: a few blocks with lit windows
    const ob = new Batch();
    for (let k = 0; k < 9; k++) {
      const cx = ox - 40 + k * 10 + 3 * hh(k, 41), cz = -30 - 14 * hh(k, 42), top = 4 + 14 * hh(k, 43), w = 7;
      ob.add(B(cx - w / 2, -20, cz - 4, cx + w / 2, top, cz + 4), [M.cityA, M.cityB, M.cityD][k % 3]);
      for (let y = top - 2; y > -6; y -= 3) for (let x = -w / 2 + 1.1; x <= w / 2 - 1.1; x += 2.1) {
        const sd = k * 131 + Math.round(y * 7 + x * 3);
        ob.add(new THREE.PlaneGeometry(1.0, 1.4).translate(cx + x, y, cz + 4.06), hh(sd, 44) < 0.4 ? winNight : M.winDark);
      }
    }
    ob.build(R, false);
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
    const cov = s.crowd === "moon" ? cloudOver(t) : 0;
    // sun: camera-relative (frozen at the shot's first frame) outdoors, a fixed key indoors, the moon at night
    const c0 = camAt(id, s.a);
    this.fwd.set(c0.look[0] - c0.pos[0], 0, c0.look[2] - c0.pos[2]).normalize();
    this.rgt.set(-this.fwd.z, 0, this.fwd.x);
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const dir = set === "room" ? V(0.25, 0.6, -1).normalize() : s.inside ? V(0.4, 0.8, 0.45).normalize() : s.sunDir ? V(...s.sunDir).normalize() : night ? V(0.55, 0.78, -0.3).normalize()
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
    const tw: C3 = s.tint ?? [1, 1, 1];
    // golden outdoors: warmer, lighter shade than the template's blue-violet (the street is a canyon, mostly in shade)
    const lit: C3 = night ? NIGHT.lit : L.lit, shd: C3 = night ? NIGHT.shade : s.light === "golden" && !s.inside ? [0.44, 0.33, 0.42] : L.shade;
    const dim = 1 - 0.4 * cov;
    TONE.uLitCol.value.set(dim * lit[0] * tw[0] + fl * 1.4, dim * lit[1] * tw[1] + fl * 1.3, dim * lit[2] * tw[2] + fl * 1.2);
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
    if (set === "roof") { this.fog.near = night ? 50 : 90; this.fog.far = night ? 420 : 600; }
    scene.fog = this.fog; scene.background = null;
    // sun disc (golden, low ahead), the moon per shot, and the cloud that crosses it
    this.disc.visible = !s.inside && !night && s.light === "golden";
    this.disc.position.copy(cam.position).addScaledVector(dir, 900);
    this.disc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(3.2)));
    (this.disc.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(2.2);
    const mo = night ? moonOf(s.crowd) : null;
    this.moon.visible = !!mo; this.cloud.visible = false;
    if (mo) {
      const md = V(...mo.dir).normalize(), sz = 2 * 900 * Math.tan(THREE.MathUtils.degToRad(mo.deg)) * (512 / 300);
      this.moon.position.copy(cam.position).addScaledVector(md, 900); this.moon.scale.setScalar(sz);
      (this.moon.material as THREE.SpriteMaterial).color.setScalar(1.15 * (1 - 0.7 * cov)); // under the bloom threshold-ish: a 1.6 moon shimmered as the camera moved
      if (s.crowd === "moon") {
        const rgt = V(0, 0, 0).crossVectors(md, V(0, 1, 0)).normalize();
        const k = (t - 4.77) / 3.9;
        this.cloud.visible = true;
        this.cloud.position.copy(cam.position).addScaledVector(md, 850).addScaledVector(rgt, 260 * (1.0 - 1.15 * k)).addScaledVector(V(0, 1, 0), -14);
        this.cloud.lookAt(cam.position); this.cloud.scale.set(320, 150, 1);
      }
    }
    for (const m of this.clouds) { m.visible = !night; m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).color.setRGB(1, 0.85, 0.8); }
    this.nightG.visible = night; this.dayG.visible = !night;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: dir });
    for (const g of this.glows) {
      if (g.set !== set) continue;
      if (g.night && !night) continue;
      if (set === "roof" && !night && g.pos[1] > 2) continue; // the stair hut bulb only at night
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

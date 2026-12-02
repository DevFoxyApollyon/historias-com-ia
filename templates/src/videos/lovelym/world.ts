// Lovely world: a narrow night street (along z) between two brick buildings. Lia's room opens on the facade at
// x = -4 (third floor, window at z = 0), Téo's on the facade at x = +4. Real 3D rooms behind both windows (Lia's walls
// can close in), instanced windows on every facade (they light up one by one at the end), street lamps, rain cards
// in front of the lens, night sky with a moon. Characters are the template's flat cards (cast.ts).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, rep, brick, planksHD, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, FxPlace, stage } from "./cast";
import { Pen } from "./toon";
import { FPS, SHOTS, camAt, ShotDef, V3, squeezeAt, warmAt, rainAt, T_CITY, darkAt, doorAt, doorLightAt, flashAt } from "./story";

export const loadKit = async (): Promise<Kit> => ({});

const discTex = () => ctex("moonDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(170,170,190,0.35)";
  for (const [x, y, r] of [[48, 50, 9], [74, 70, 12], [60, 84, 6], [82, 44, 5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
});
const asphalt = () => ctex("asphaltNight", 1024, 1024, (g, r) => {
  g.fillStyle = "#2e2c3c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.12)"; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
  for (let i = 0; i < 9; i++) { // puddles
    const x = r() * 1024, y = r() * 1024, rx = 60 + r() * 120, ry = 30 + r() * 60;
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      g.fillStyle = "#3c4378"; g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, 0, 0, 7); g.fill();
      g.fillStyle = "rgba(170,180,255,0.25)"; g.beginPath(); g.ellipse(x + ox - rx * 0.2, y + oy - ry * 0.2, rx * 0.4, ry * 0.25, 0, 0, 7); g.fill();
    }
  }
});
const sidewalk = () => ctex("sidewalkNight", 512, 512, (g, r) => {
  g.fillStyle = "#57556a"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#3a3848"; g.lineWidth = 6;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); }
  for (let i = 0; i < 600; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
});
const plaster = () => ctex("plasterBlue", 512, 512, (g, r) => {
  g.fillStyle = "#8e98bc"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const x = r() * 512, y = r() * 512, rad = 20 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(60,60,90,0.12)"); gr.addColorStop(1, "rgba(60,60,90,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
  }
});
const art = (key: string, draw: (g: CanvasRenderingContext2D) => void) => ctex(key, 256, 320, (g) => {
  g.fillStyle = "#f3ead8"; g.fillRect(0, 0, 256, 320); draw(g);
  g.strokeStyle = "#1c1420"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306);
});
const artA = () => art("artMountains", (g) => {
  g.fillStyle = "#4f7cc0"; g.beginPath(); g.moveTo(30, 270); g.lineTo(110, 110); g.lineTo(190, 270); g.fill();
  g.fillStyle = "#d97a4a"; g.beginPath(); g.moveTo(100, 270); g.lineTo(170, 150); g.lineTo(230, 270); g.fill();
});
const artB = () => art("artBars", (g) => { ["#e2b33c", "#3f8f7a", "#b5455b"].forEach((c, i) => { g.fillStyle = c; g.fillRect(40, 50 + i * 80, 176, 50); }); });
const artC = () => art("artSun", (g) => { g.fillStyle = "#e0603e"; g.beginPath(); g.arc(128, 120, 60, 0, 7); g.fill(); g.fillStyle = "#2f8f8a"; g.fillRect(40, 200, 176, 70); });

const rainDraw = (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const r = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; })();
  g.strokeStyle = "rgba(200,212,255,0.55)"; g.lineCap = "round";
  for (let i = 0; i < 140; i++) {
    const x = r() * 512, y = r() * 1024, l = 30 + r() * 50;
    g.lineWidth = 1.5 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + l); g.stroke();
  }
};
const glowDraw = (col: string) => (p: Pen) => {
  const g = p.g; g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, col); gr.addColorStop(0.25, col.replace(/[\d.]+\)$/, "0.35)")); gr.addColorStop(1, col.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
/** box between two corners given in |x| for building side sx (-1 Lia, +1 Téo) */
const sideBox = (sx: number, ax0: number, y0: number, z0: number, ax1: number, y1: number, z1: number, tile = 0) => {
  const xa = sx * ax0, xb = sx * ax1;
  return boxGeo(V(Math.min(xa, xb), y0, z0), V(Math.max(xa, xb), y1, z1), tile);
};
const cyl = (r0: number, r1: number, h: number, n = 16) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0);

type Win = { x: number; y: number; z: number; ry: number; on: number };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#262a5e", 14, 140);
  private moon: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private wins: Win[] = [];
  private winMesh: THREE.InstancedMesh;
  private room: { back: THREE.Group; left: THREE.Group; right: THREE.Mesh; ceil: THREE.Mesh; door: THREE.Group; doorLight: THREE.MeshBasicMaterial };
  private lampShadeM!: THREE.MeshBasicMaterial;
  private inner: THREE.MeshLambertMaterial[] = [];
  private lampGlows: { pos: V3; s: number; col: string; inside: boolean }[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private col = new THREE.Color();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + lights ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){ vec3 d = normalize(vP); float el = asin(clamp(d.y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          vec2 g = floor(vec2(atan(d.z, d.x), el) * 260.0);
          float s = step(0.9975, h(g)) * smoothstep(0.08, 0.35, el);
          gl_FragColor = vec4(c + vec3(s) * 0.9, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.9, 1.85, 1.65), fog: false, depthWrite: false }));
    this.moon.frustumCulled = false; this.moon.layers.set(NOINK); R.add(this.moon);
    this.hemi = new THREE.HemisphereLight("#3a4290", "#1d1830", 0.5);
    this.sun = new THREE.DirectionalLight("#9fb2ff", 1.6);
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k + 10, LOOK.day.cloud));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2, d = 600 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], color: new THREE.Color(0.55, 0.55, 0.7), transparent: true, depthWrite: false, fog: false }));
      const w = 180 + (i % 4) * 40;
      m.position.set(Math.cos(a) * d, 150 + (i % 4) * 50, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    const M = {
      asphalt: lam("asphaltN", () => ({ map: rep(asphalt(), 6, 30) })),
      walk: lam("walkN", () => ({ map: rep(sidewalk(), 1, 60) })),
      brickL: lam("brickL", () => ({ map: rep(brick(), 8, 6), color: "#c9a8a0" })),
      brickT: lam("plasterT", () => ({ map: rep(plaster(), 6, 6) })),
      trim: lam("trimN", () => ({ color: "#d8cfc0" })),
      roof: lam("roofN", () => ({ color: "#4a4658" })),
      frame: lam("frameN", () => ({ color: "#3b2a2e" })),
      pole: lam("poleN", () => ({ color: "#2b2d3a" })),
      far: lam("farN", () => ({ color: "#4e4a6e" })),
      far2: lam("farN2", () => ({ color: "#5c5878" })),
    };
    // interior materials carry an emissive term: from the street the rooms glow warm through the windows
    const inner = (key: string, p: THREE.MeshLambertMaterialParameters) => {
      const m = twoTone(new THREE.MeshLambertMaterial({ ...p, emissive: "#000000" }));
      (m as unknown as { _base: THREE.Color })._base = new THREE.Color(p.color ?? "#ffffff");
      m.name = key; this.inner.push(m); return m;
    };
    const IM = {
      wallL: inner("wallL", { color: "#5a5fb8" }), wallT: inner("wallT", { color: "#4f8796" }),
      floor: inner("floorIn", { map: rep(planksHD(), 2, 2), color: "#b08060" }),
      ceil: inner("ceil", { color: "#d8d0e8" }),
      bedFrame: inner("bedFrame", { color: "#6b4040" }), sheet: inner("sheet", { color: "#ece4f2" }), blanket: inner("blanket", { color: "#8a5288" }),
      wood: inner("woodIn", { color: "#7a5236" }), door: inner("doorIn", { color: "#9a6a48" }), rug: inner("rug", { color: "#c96f5a" }), desk: inner("desk", { color: "#7a5a3e" }), dark: inner("darkIn", { color: "#22252e" }),
      artA: inner("artA", { map: artA() }), artB: inner("artB", { map: artB() }), artC: inner("artC", { map: artC() }),
    };
    const glowBasic = (c: [number, number, number]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });

    // ---- street ----
    const b = new Batch();
    const g0 = new THREE.PlaneGeometry(8, 260).rotateX(-Math.PI / 2).translate(0, 0, 40);
    b.add(g0, M.asphalt);
    for (const sx of [-1, 1]) b.add(sideBox(sx, 2.7, 0, -90, 4, 0.15, 170, 0), M.walk);
    // curbs
    for (const sx of [-1, 1]) b.add(sideBox(sx, 2.62, 0, -90, 2.72, 0.17, 170), M.trim);

    // ---- the two buildings ----
    for (const sx of [-1, 1]) {
      const W = sx < 0 ? M.brickL : M.brickT;
      b.add(sideBox(sx, 4, 0, -90, 18, 6, 170, 4), W);
      b.add(sideBox(sx, 4, 9, -90, 18, 18, 170, 4), W);
      b.add(sideBox(sx, 4, 6, -90, 18, 9, -2.5, 4), W);
      b.add(sideBox(sx, 4, 6, 2.5, 18, 9, 170, 4), W);
      b.add(sideBox(sx, 9, 6, -2.5, 18, 9, 2.5), W);
      // facade around the room window
      b.add(sideBox(sx, 3.98, 6, -2.5, 4.25, 9, -0.9), W);
      b.add(sideBox(sx, 3.98, 6, 0.9, 4.25, 9, 2.5), W);
      b.add(sideBox(sx, 3.98, 6, -0.9, 4.25, 6.9, 0.9), W);
      b.add(sideBox(sx, 3.98, 8.7, -0.9, 4.25, 9, 0.9), W);
      // window frame + cross bars + sill
      b.add(sideBox(sx, 3.96, 6.84, -0.98, 4.1, 6.92, 0.98), M.trim);
      b.add(sideBox(sx, 4.05, 6.9, -0.04, 4.15, 8.7, 0.04), M.frame);
      b.add(sideBox(sx, 4.05, 7.86, -0.9, 4.15, 7.94, 0.9), M.frame);
      for (const z of [-0.93, 0.93]) b.add(sideBox(sx, 4.0, 6.9, z - 0.04, 4.22, 8.7, z + 0.04), M.frame);
      b.add(sideBox(sx, 4.0, 8.66, -0.94, 4.22, 8.74, 0.94), M.frame);
      // floor cornices + roof parapet
      for (let k = 1; k < 6; k++) b.add(sideBox(sx, 3.88, 3 * k - 0.12, -90, 4.0, 3 * k, 170), M.trim);
      b.add(sideBox(sx, 3.85, 18, -90, 4.3, 18.6, 170), M.trim);
      b.add(sideBox(sx, 4, 18, -90, 18, 18.05, 170), M.roof);
      for (let z = -40; z < 80; z += 13) { // chimneys and water tanks on the roofs
        b.add(sideBox(sx, 8 + (z % 3), 18, z, 9 + (z % 3), 20.2, z + 1), M.brickL);
        if (Math.abs(z) % 26 === 1) b.add(cyl(1.1, 1.1, 1.8, 12), M.roof, at(sx * 12, 18.6, z + 6));
      }
    }
    // the far end of the street and a skyline behind it
    b.add(boxGeo(V(-20, 0, 92), V(20, 26, 104), 4), M.far);
    for (let i = 0; i < 14; i++) {
      const x = -70 + i * 11 + hh(i) * 3, h = 22 + hh(i, 2) * 26, z = 115 + hh(i, 3) * 30;
      b.add(boxGeo(V(x, 0, z), V(x + 9, h, z + 10)), i % 2 ? M.far : M.far2);
    }
    // street lamps
    const lampHeads: V3[] = [];
    for (const [sx, z] of [[-1, -21], [1, -9], [-1, 6], [1, 19], [-1, 33], [1, 47], [-1, 62], [1, 77]] as const) {
      const x = sx * 3.15;
      b.add(cyl(0.09, 0.07, 4.4, 10), M.pole, at(x, 0.15, z));
      b.add(boxGeo(V(Math.min(x, x - sx * 0.9), 4.45, z - 0.05), V(Math.max(x, x - sx * 0.9), 4.55, z + 0.05)), M.pole);
      lampHeads.push([x - sx * 0.85, 4.38, z]);
    }
    b.build(R);
    const headMat = glowBasic([3.2, 2.4, 1.3]);
    for (const p of lampHeads) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 10), headMat);
      m.position.set(...p); m.layers.set(NOINK); R.add(m);
      this.lampGlows.push({ pos: [p[0], p[1] - 0.05, p[2]], s: 2.6, col: "rgba(255,200,120,0.9)", inside: false });
    }

    // ---- facade windows (instanced, lit one by one at the end) ----
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) for (let z = -86; z < 90; z += 3.3) {
      if (k === 2 && Math.abs(z) < 2.6) continue; // the two rooms
      const on = hh(k * 97 + z * 3.1, sx + 5) < 0.6 ? T_CITY + 0.2 + hh(k * 13 + z, sx + 9) * 3.6 : 999;
      this.wins.push({ x: sx * 3.96, y: 3 * k + 0.95, z, ry: sx < 0 ? Math.PI / 2 : -Math.PI / 2, on });
    }
    for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) { // far end facade, facing the camera
      const on = hh(i * 7 + k, 21) < 0.55 ? T_CITY + 0.4 + hh(i + k * 9, 22) * 3.4 : 999;
      this.wins.push({ x: -16 + i * 4, y: 1.5 + k * 3.4, z: 91.94, ry: Math.PI, on });
    }
    const pane = new THREE.PlaneGeometry(1.2, 1.6).translate(0, 0.8, 0);
    this.winMesh = new THREE.InstancedMesh(pane, new THREE.MeshBasicMaterial({ color: "#ffffff" }), this.wins.length);
    const q = new THREE.Quaternion(), one = V(1, 1, 1);
    this.wins.forEach((w, i) => {
      q.setFromAxisAngle(V(0, 1, 0), w.ry);
      this.winMesh.setMatrixAt(i, new THREE.Matrix4().compose(V(w.x, w.y, w.z), q, one));
      this.winMesh.setColorAt(i, new THREE.Color("#14162a"));
    });
    this.winMesh.frustumCulled = false;
    R.add(this.winMesh);
    // sills under every facade window
    const sb = new Batch();
    for (const w of this.wins) if (w.ry !== Math.PI) {
      const s = w.x < 0 ? -1 : 1;
      sb.add(sideBox(s, 3.8, w.y - 0.1, w.z - 0.72, 4.0, w.y, w.z + 0.72), M.trim);
    }
    sb.build(R);

    // ---- the two rooms ----
    const room = (sx: number, wall: THREE.MeshLambertMaterial) => {
      const ib = new Batch();
      ib.add(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2).translate(sx * 6.5, 6.005, 0), IM.floor);
      ib.add(new THREE.PlaneGeometry(2.2, 1.6).rotateX(-Math.PI / 2).translate(sx * 6.9, 6.012, 0.2), IM.rug);
      ib.build(R, false);
      return wall;
    };
    room(-1, IM.wallL); room(1, IM.wallT);
    // Lia's movable walls: back wall (+ its pictures), side walls, ceiling
    const back = new THREE.Group();
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.2), IM.wallL); bw.rotation.y = Math.PI / 2; back.add(bw);
    const pic = (mat: THREE.Material, z: number, y: number, w: number, h: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, w), mat); m.position.set(0.04, y, z); back.add(m);
    };
    pic(IM.artA, -0.4, 0.55, 0.62, 0.78); pic(IM.artB, 0.55, 0.45, 0.48, 0.6);
    back.position.set(-8.95, 7.5, 0); R.add(back);
    // left wall with the door (hinged at x = -7.65, opens into the room) and the light behind it
    const left = new THREE.Group(); left.position.set(0, 0, -2.45); R.add(left);
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.2), IM.wallL); lw.position.set(-6.5, 7.5, 0); left.add(lw);
    const doorLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) });
    const dl = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.08), doorLight); dl.position.set(-7.18, 7.04, 0.012); dl.layers.set(NOINK); left.add(dl);
    const df = new Batch();
    df.add(boxGeo(V(-7.72, 6, 0), V(-7.64, 8.16, 0.07)), IM.wood); df.add(boxGeo(V(-6.72, 6, 0), V(-6.64, 8.16, 0.07)), IM.wood);
    df.add(boxGeo(V(-7.72, 8.08, 0), V(-6.64, 8.16, 0.07)), IM.wood);
    df.build(left, false);
    const door = new THREE.Group(); door.position.set(-7.64, 6, 0.03); left.add(door);
    const db = new Batch();
    db.add(boxGeo(V(0, 0, 0), V(0.92, 2.08, 0.05)), IM.door);
    db.add(new THREE.SphereGeometry(0.035, 10, 8), IM.dark, at(0.8, 1.0, 0.09));
    db.build(door, false);
    const right = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.2), IM.wallL); right.rotation.y = Math.PI; right.position.set(-6.5, 7.5, 2.45); R.add(right);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), IM.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.set(-6.5, 8.95, 0); R.add(ceil);
    for (const m of [bw, left, right, ceil]) { m.receiveShadow = true; }
    this.room = { back, left, right, ceil, door, doorLight };
    // Téo's walls (static)
    const tb = new Batch();
    tb.add(new THREE.PlaneGeometry(5.2, 3.2).rotateY(-Math.PI / 2).translate(8.95, 7.5, 0), IM.wallT);
    tb.add(new THREE.PlaneGeometry(5.2, 3.2).translate(6.5, 7.5, -2.45), IM.wallT);
    tb.add(new THREE.PlaneGeometry(5.2, 3.2).rotateY(Math.PI).translate(6.5, 7.5, 2.45), IM.wallT);
    tb.add(new THREE.PlaneGeometry(5.2, 5.2).rotateX(Math.PI / 2).translate(6.5, 8.95, 0), IM.ceil);
    tb.add(new THREE.BoxGeometry(0.05, 0.9, 0.7).translate(8.9, 7.7, -0.9), IM.artC);
    // Téo: desk + monitor, bed
    tb.add(boxGeo(V(8.25, 6.7, 0.6), V(8.95, 6.78, 2.3)), IM.desk);
    for (const [x, z] of [[8.3, 0.65], [8.88, 0.65], [8.3, 2.25], [8.88, 2.25]]) tb.add(boxGeo(V(x - 0.03, 6, z - 0.03), V(x + 0.03, 6.7, z + 0.03)), IM.desk);
    tb.add(boxGeo(V(8.72, 6.78, 1.05), V(8.84, 7.4, 1.85)), IM.dark);
    tb.add(boxGeo(V(7.6, 6, -2.4), V(9.0, 6.35, -0.5)), IM.bedFrame);
    tb.add(boxGeo(V(7.62, 6.35, -2.38), V(8.98, 6.5, -0.52)), IM.sheet);
    tb.add(boxGeo(V(7.6, 6.5, -1.6), V(9.0, 6.56, -0.5)), IM.blanket);
    // Lia: bed against the back wall, nightstand + lamp
    tb.add(boxGeo(V(-9.0, 6, -1.55), V(-7.55, 6.35, 0.6)), IM.bedFrame);
    tb.add(boxGeo(V(-8.98, 6.35, -1.53), V(-7.57, 6.5, 0.58)), IM.sheet);
    tb.add(boxGeo(V(-9.0, 6.5, -0.6), V(-7.55, 6.57, 0.6)), IM.blanket);
    tb.add(boxGeo(V(-8.85, 6.5, -1.45), V(-8.25, 6.66, -1.0)), IM.sheet);
    tb.add(boxGeo(V(-9.0, 6, -1.65), V(-7.55, 7.05, -1.55)), IM.bedFrame);
    tb.add(boxGeo(V(-9.0, 6, 0.85), V(-8.5, 6.55, 1.35)), IM.wood);
    tb.add(cyl(0.07, 0.05, 0.3, 10).translate(-8.75, 6.55, 1.1), IM.dark);
    tb.build(R, false);
    const shadeM = glowBasic([2.6, 1.9, 1.0]); this.lampShadeM = shadeM;
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 0.2, 18, 1, true), shadeM);
    lampShade.position.set(-8.75, 6.95, 1.1); lampShade.layers.set(NOINK); R.add(lampShade);
    this.lampGlows.push({ pos: [-8.7, 6.95, 1.1], s: 1.6, col: "rgba(255,205,130,0.9)", inside: true });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.56), glowBasic([0.9, 1.4, 2.4]));
    screen.rotation.y = -Math.PI / 2; screen.position.set(8.715, 7.09, 1.45); R.add(screen);
    this.lampGlows.push({ pos: [8.6, 7.09, 1.45], s: 1.7, col: "rgba(140,190,255,0.8)", inside: true });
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
    // key light: moon for the street (casts the buildings' shadows), lamp for the rooms (no shadows)
    const dir = s.inside ? (c.pos[0] < 0 ? V(0.45, 0.75, 0.55) : V(-0.5, 0.7, -0.4)).normalize() : V(0.55, 0.78, -0.3).normalize();
    this.sun.castShadow = !s.inside;
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = s.inside ? 12 : 60;
    this.sun.position.copy(focus).addScaledVector(dir, 200); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 500; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    const dark = s.inside ? darkAt(f) : 0, fl = flashAt(f);
    const dk = 1 - 0.68 * dark;
    TONE.uLitCol.value.set(L.lit[0] * dk + fl * 1.2, L.lit[1] * dk + fl * 1.25, L.lit[2] * (1 - 0.35 * dark) + fl * 1.4); TONE.uShadeCol.value.set(L.shade[0] * (1 - 0.5 * dark) + fl * 0.6, L.shade[1] * (1 - 0.5 * dark) + fl * 0.6, L.shade[2] + fl * 0.8); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    // the cast only ever stands in the lamp-lit rooms: from the street they keep a warm tint
    const tint: [number, number, number] = s.inside ? L.charTint : [0.98, 0.86, 0.74];
    CHAR.uCharTint.value.set(...tint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => { untone(h, su["c" + i].value); (su["c" + i].value as THREE.Color).lerp(this.col.setRGB(0.75, 0.8, 1.0), fl * 0.8); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const moonDir = V(0.12, 0.3, 1).normalize();
    this.moon.visible = !s.inside;
    this.moon.position.copy(cam.position).addScaledVector(moonDir, 900);
    this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.4)));
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);

    // rooms: glow from the street, the squeeze in shot 4
    const warm = warmAt(f);
    for (const m of this.inner) {
      const base = (m as unknown as { _base: THREE.Color })._base;
      const k = s.inside ? 0.06 : 0.5 + 0.45 * warm;
      m.emissive.copy(base).multiply(this.col.setRGB(1.0, 0.78, 0.55)).multiplyScalar(k);
    }
    const q = squeezeAt(f);
    this.room.back.position.x = -8.95 + 1.05 * q;
    this.room.left.position.z = -2.45 + 0.85 * q;
    this.room.door.rotation.y = -doorAt(f) * 1.45;
    const dlk = doorLightAt(f);
    this.room.doorLight.color.setRGB(3.2 * dlk + 0.02, 2.6 * dlk + 0.02, 1.7 * dlk + 0.03);
    this.lampShadeM.color.setRGB(2.6 * dk, 1.9 * dk, 1.0 * dk);
    this.room.right.position.z = 2.45 - 0.85 * q;
    this.room.ceil.position.y = 8.95 - 0.6 * q;
    // facade windows light up one by one at the end
    for (let i = 0; i < this.wins.length; i++) {
      const w = this.wins[i], u = THREE.MathUtils.clamp((t - w.on) / 0.25, 0, 1);
      this.col.set("#14162a").lerp(this.col.clone().setRGB(2.1, 1.45, 0.7), u);
      this.winMesh.setColorAt(i, this.col);
    }
    this.winMesh.instanceColor!.needsUpdate = true;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: dir });
    // lamp glows
    for (const g of this.lampGlows) {
      if (s.inside !== g.inside && !(!s.inside && g.inside)) continue;
      st.fx.push({ key: `glow|${g.col}`, cw: 256, ch: 256, draw: glowDraw(g.col), x: g.pos[0], y: g.pos[1], z: g.pos[2], w: g.s, h: g.s, soft: true, op: 1 - 0.6 * dark } as FxPlace);
    }
    // light spilling through the open door onto the floor
    if (dlk > 0.01 && s.inside) {
      const gz = this.room.left.position.z + 0.9;
      st.fx.push({ key: "glow|door", cw: 256, ch: 256, draw: glowDraw("rgba(255,220,160,0.95)"), x: -7.2, y: 6.02, z: gz, w: 1.6, h: 2.4, flat: true, soft: true, op: dlk } as FxPlace);
      st.fx.push({ key: "glow|doorair", cw: 256, ch: 256, draw: glowDraw("rgba(255,220,160,0.6)"), x: -7.2, y: 7.0, z: this.room.left.position.z + 0.25, w: 2.4, h: 2.8, soft: true, op: dlk } as FxPlace);
    }
    // rain: camera-facing sheets at a few depths, falling; indoors only beyond the window
    const rain = rainAt(f);
    const fwd = V(0, 0, -1).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion);
    const depths = !rain ? [] : s.inside ? (id === 5 ? [3.7, 5.2, 8] : [3.9, 5.6, 8.6]) : [3.2, 5.5, 9, 14];
    const th = Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    depths.forEach((d, li) => {
      const h = 2 * d * th * 1.25, w = h * 0.5625 * 1.35;
      const o = h * (0.5 - (((t * (7 + li * 1.5)) / h + li * 0.37) % 1));
      for (const k of [-1, 0, 1]) {
        const p = cam.position.clone().addScaledVector(fwd, d).addScaledVector(up, o + k * h).addScaledVector(right, (li % 2) * w * 0.17);
        const fp: FxPlace & { op?: number } = { key: "rain", cw: 512, ch: 1024, draw: rainDraw, x: p.x, y: p.y, z: p.z, w, h, soft: true, op: rain * (s.inside ? 0.8 : 0.55) };
        st.fx.push(fp);
      }
    });

    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = false;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.soft.opacity = (p as FxPlace & { op?: number }).op ?? 1;
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      e2.mesh.renderOrder = p.key === "rain" ? 3 : 0;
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

// Teste de estilo "PS1 / weirdcore" (usuário, 25/12/2026): 10 s, sem áudio.
// Como o look sai:
//  - a cena 3D é desenhada em 270x480 e ampliada 4x sem suavizar (image-rendering: pixelated);
//  - texturas minúsculas (16-32 px) com NearestFilter, sem mipmap;
//  - shader "gruda" os vértices numa grade de tela (tremido de PS1 quando a câmera anda);
//  - pós: cor reduzida a 5 bits com pontilhado Bayer + quadros de glitch P&B com riscos (uniform glitch).
// Personagem: o garoto fixo da música (moletom preto, fone azul) refeito em blocos, rosto pintado como textura.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { Effect, EffectComposer, EffectPass, RenderPass } from "postprocessing";

export const PS1_FRAMES = 300;
const W = 270, H = 480, ESCALA = 4;

// ---------- texturas pixeladas ----------
const rnd = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep = 1) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (rep !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
  return t;
};
const ruido = (base: [number, number, number], amp: number, w = 32, h = 32, seed = 1) => tex(w, h, (g) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = (rnd(x * 31 + y * 17 + seed) - 0.5) * amp;
    g.fillStyle = `rgb(${base[0] + n},${base[1] + n},${base[2] + n})`; g.fillRect(x, y, 1, 1);
  }
});
const px = (g: CanvasRenderingContext2D, cor: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = cor; g.fillRect(x, y, w, h); };

/** rosto 16x16: olhos cansados (pálpebra meio fechada), bochecha, boca pequena */
const rosto = (piscando: boolean) => tex(16, 16, (g) => {
  px(g, "#e9c6a8", 0, 0, 16, 16);
  px(g, "#2a1d17", 0, 0, 16, 4); px(g, "#2a1d17", 0, 4, 2, 2); px(g, "#2a1d17", 14, 4, 2, 3); px(g, "#2a1d17", 5, 4, 3, 1);
  px(g, "#5a3b2c", 3, 6, 3, 1); px(g, "#5a3b2c", 10, 6, 3, 1); // sobrancelhas
  if (piscando) { px(g, "#3a2620", 3, 8, 3, 1); px(g, "#3a2620", 10, 8, 3, 1); }
  else {
    px(g, "#3a2620", 3, 7, 3, 1); px(g, "#3a2620", 10, 7, 3, 1); // pálpebra
    px(g, "#1d2433", 3, 8, 3, 2); px(g, "#1d2433", 10, 8, 3, 2);
    px(g, "#4b6fa8", 4, 9, 1, 1); px(g, "#4b6fa8", 11, 9, 1, 1);
    px(g, "#ffffff", 3, 8, 1, 1); px(g, "#ffffff", 10, 8, 1, 1);
  }
  px(g, "#e7a59a", 2, 11, 2, 1); px(g, "#e7a59a", 12, 11, 2, 1); // bochecha
  px(g, "#9c5a52", 7, 12, 2, 1); // boca
});

// ---------- material com tremido de vértice ----------
const snap = (m: THREE.Material) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vec2 grade = vec2(${W / 2}.0, ${H / 2}.0);
      gl_Position.xy = floor(gl_Position.xy / gl_Position.w * grade + 0.5) / grade * gl_Position.w;`);
  };
  return m;
};
const mat = (o: THREE.MeshLambertMaterialParameters) => snap(new THREE.MeshLambertMaterial({ flatShading: true, ...o }));
const caixa = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b;
};

// ---------- mundo ----------
type Mundo = { root: THREE.Group; cabeca: THREE.Group; tronco: THREE.Mesh; copa: THREE.Mesh[]; frente: THREE.MeshLambertMaterial; olhos: THREE.Texture; pisca: THREE.Texture };

const montar = (): Mundo => {
  const root = new THREE.Group();
  const asfalto = mat({ map: ruido([78, 76, 74], 26, 32, 32, 3) }); (asfalto.map as THREE.Texture).wrapS = (asfalto.map as THREE.Texture).wrapT = THREE.RepeatWrapping; (asfalto.map as THREE.Texture).repeat.set(3, 40);
  const grama = mat({ map: ruido([96, 104, 70], 34, 32, 32, 5) }); (grama.map as THREE.Texture).wrapS = (grama.map as THREE.Texture).wrapT = THREE.RepeatWrapping; (grama.map as THREE.Texture).repeat.set(20, 60);
  const calcada = mat({ map: ruido([150, 146, 138], 20, 16, 16, 7) });
  for (const sx of [-1, 1]) { // grama só fora da rua e da calçada (evita a rua "sumir" sob a grama com o tremido de vértice)
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(36, 140), grama); chao.rotation.x = -Math.PI / 2; chao.position.set(sx * 22.4, 0, -30); root.add(chao);
  }
  const rua = new THREE.Mesh(new THREE.PlaneGeometry(6, 140), asfalto); rua.rotation.x = -Math.PI / 2; rua.position.set(0, 0.01, -30); root.add(rua);
  for (const s of [-1, 1]) root.add(caixa(1.4, 0.12, 140, calcada, s * 3.7, 0.06, -30));
  const faixa = mat({ color: "#c9b46a" });
  for (let z = 20; z > -95; z -= 4) { const f = caixa(0.12, 0.02, 1.8, faixa, 0, 0.02, z); root.add(f); }

  // casas: parede com tábuas, telhado de duas águas, janelas escuras
  const tabua = (c: [number, number, number], seed: number) => tex(16, 16, (g) => {
    for (let y = 0; y < 16; y++) { const n = (rnd(y + seed) - 0.5) * 18 - (y % 4 === 3 ? 22 : 0); px(g, `rgb(${c[0] + n},${c[1] + n},${c[2] + n})`, 0, y, 16, 1); }
  });
  const telhado = mat({ map: ruido([92, 52, 44], 30, 16, 16, 11) });
  const janela = mat({ color: "#22262b" });
  const cores: [number, number, number][] = [[196, 190, 172], [170, 178, 168], [205, 196, 160], [160, 150, 140]];
  let i = 0;
  for (const s of [-1, 1]) for (let z = 18; z > -90; z -= 13, i++) {
    const casa = new THREE.Group();
    const parede = mat({ map: tabua(cores[i % 4], i * 9) });
    casa.add(caixa(7, 3.2, 6, parede, 0, 1.6, 0));
    const forma = new THREE.Shape([new THREE.Vector2(-3.8, 0), new THREE.Vector2(3.8, 0), new THREE.Vector2(0, 1.9)]);
    const geo = new THREE.ExtrudeGeometry(forma, { depth: 6.6, bevelEnabled: false }); geo.translate(0, 0, -3.3);
    const t = new THREE.Mesh(geo, telhado); t.position.y = 3.2; casa.add(t);
    for (const jz of [-1.6, 1.6]) casa.add(caixa(0.1, 1.1, 1.1, janela, -s * 3.52, 1.9, jz));
    casa.position.set(s * 11, 0, z); root.add(casa);
    // cerca
    const madeira = mat({ color: "#d8d2c2" });
    for (let k = -2.8; k <= 2.8; k += 0.7) root.add(caixa(0.1, 0.9, 0.1, madeira, s * 6.4, 0.45, z + k));
    root.add(caixa(0.06, 0.08, 6, madeira, s * 6.4, 0.7, z));
  }

  // árvores low-poly (outono + verde escuro), poste com fios
  const copa: THREE.Mesh[] = [];
  const tronco = mat({ color: "#4a3a2e" });
  const folha = [mat({ map: ruido([176, 92, 48], 50, 16, 16, 21) }), mat({ map: ruido([58, 74, 48], 30, 16, 16, 23) })];
  for (let k = 0; k < 12; k++) {
    const s = k % 2 ? 1 : -1, z = 14 - k * 9 + rnd(k) * 3, x = s * (6.9 + rnd(k + 4) * 1.2);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.6, 5), tronco); tr.position.set(x, 1.3, z); root.add(tr);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 + rnd(k + 9) * 0.6, 0), folha[k % 3 === 0 ? 1 : 0]);
    c.position.set(x, 3.4, z); c.rotation.set(rnd(k) * 3, rnd(k + 1) * 3, 0); root.add(c); copa.push(c);
  }
  const poste = mat({ color: "#5b4a3a" });
  const fio = new THREE.LineBasicMaterial({ color: "#1b1b1b" });
  const topos: THREE.Vector3[] = [];
  for (let z = 16; z > -90; z -= 14) {
    root.add(caixa(0.22, 7.5, 0.22, poste, 3.9, 3.75, z));
    root.add(caixa(1.8, 0.14, 0.14, poste, 3.9, 7.1, z));
    topos.push(new THREE.Vector3(3.9, 7.1, z));
  }
  for (const dx of [-0.8, 0, 0.8]) for (let k = 0; k < topos.length - 1; k++) {
    const a = topos[k], b = topos[k + 1], pts: THREE.Vector3[] = [];
    for (let u = 0; u <= 8; u++) { const t = u / 8; pts.push(new THREE.Vector3(a.x + dx, a.y - Math.sin(t * Math.PI) * 0.6, a.z + (b.z - a.z) * t)); }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fio));
  }

  // garoto em blocos
  const pele = mat({ color: "#e9c6a8" }), moletom = mat({ map: ruido([30, 30, 34], 14, 16, 16, 31) });
  const jeans = mat({ map: ruido([52, 64, 92], 18, 16, 16, 33) }), tenis = mat({ color: "#e6e2da" });
  const cabelo = mat({ map: ruido([42, 29, 23], 22, 16, 16, 35) }), azul = mat({ color: "#2f6fd6" });
  const g = new THREE.Group();
  for (const s of [-1, 1]) { g.add(caixa(0.2, 0.78, 0.22, jeans, s * 0.12, 0.42, 0)); g.add(caixa(0.22, 0.1, 0.32, tenis, s * 0.12, 0.05, 0.04)); }
  const torso = caixa(0.56, 0.64, 0.32, moletom, 0, 1.12, 0); g.add(torso);
  g.add(caixa(0.5, 0.36, 0.14, moletom, 0, 1.36, -0.2)); // capuz caído nas costas
  for (const s of [-1, 1]) { g.add(caixa(0.16, 0.6, 0.18, moletom, s * 0.37, 1.1, 0)); g.add(caixa(0.13, 0.12, 0.14, pele, s * 0.37, 0.76, 0)); }
  const fone = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 4, 8), azul); fone.rotation.x = Math.PI / 2; fone.position.y = 1.48; g.add(fone);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 6), azul); c.rotation.z = Math.PI / 2; c.position.set(s * 0.2, 1.46, 0.04); g.add(c); }
  const cabeca = new THREE.Group(); cabeca.position.y = 1.72;
  const olhos = rosto(false), pisca = rosto(true);
  const frente = snap(new THREE.MeshLambertMaterial({ map: olhos })) as THREE.MeshLambertMaterial;
  cabeca.add(caixa(0.44, 0.44, 0.42, [pele, pele, cabelo, pele, frente, cabelo]));
  cabeca.add(caixa(0.5, 0.16, 0.48, cabelo, 0, 0.22, -0.01));
  cabeca.add(caixa(0.5, 0.36, 0.14, cabelo, 0, 0.06, -0.19));
  for (const s of [-1, 1]) cabeca.add(caixa(0.06, 0.3, 0.4, cabelo, s * 0.24, 0.06, -0.02));
  cabeca.add(caixa(0.3, 0.08, 0.06, cabelo, -0.06, 0.15, 0.22)); // franja
  g.add(cabeca);
  root.add(g);

  root.add(new THREE.HemisphereLight("#d9cbb2", "#3d3a33", 1.5));
  const sol = new THREE.DirectionalLight("#ffcf9a", 1.6); sol.position.set(-8, 6, 10); root.add(sol);
  return { root, cabeca, tronco: torso, copa, frente, olhos, pisca };
};

// ---------- pós: 5 bits + Bayer + glitch P&B ----------
const FRAG = /* glsl */ `
uniform float glitch; uniform float seed; uniform float flash; uniform float fade;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed * 7.13) * 43758.5453); }
float bayer(vec2 p) {
  int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0)), i = x + y * 4;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i]) + 0.5) / 16.0;
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = pow(max(inputColor.rgb, 0.0), vec3(1.0 / 2.2));
  c = floor(c * 31.0 + bayer(floor(uv * resolution))) / 31.0;
  if (glitch > 0.0) {
    float g = dot(c, vec3(0.299, 0.587, 0.114));
    g = clamp((g - 0.45) * 1.9 + 0.45, 0.0, 1.0) * (0.85 + 0.3 * h(vec2(floor(uv.y * 160.0), 9.0)));
    vec3 bw = vec3(g);
    for (int i = 0; i < 22; i++) {
      float fi = float(i);
      vec2 p0 = vec2(h(vec2(fi, 1.0)), h(vec2(fi, 2.0)));
      float a = (h(vec2(fi, 3.0)) - 0.5) * 0.7;
      vec2 d = vec2(cos(a), sin(a));
      vec2 q = uv - p0; q.x *= aspect;
      float dist = abs(q.x * d.y - q.y * d.x), len = abs(dot(q, d));
      float w = 0.0012 + 0.0035 * h(vec2(fi, 4.0));
      if (dist < w && len < 0.12 + 0.4 * h(vec2(fi, 6.0))) bw = vec3(0.95);
    }
    c = mix(c, bw, glitch);
  }
  vec2 v = uv - 0.5; c *= 1.0 - dot(v, v) * 0.55;
  c = mix(c, vec3(1.0), flash) * (1.0 - fade);
  outputColor = vec4(pow(c, vec3(2.2)), inputColor.a);
}`;
class Ps1Fx extends Effect {
  constructor() {
    super("Ps1Fx", FRAG, { uniforms: new Map([["glitch", new THREE.Uniform(0)], ["seed", new THREE.Uniform(0)], ["flash", new THREE.Uniform(0)], ["fade", new THREE.Uniform(0)]]) });
  }
  set(k: string, v: number) { this.uniforms.get(k)!.value = v; }
}

// ---------- roteiro de câmera ----------
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const G0 = 195, G1 = 228; // glitch de 6,5 s a 7,6 s

const Cena: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const m = useMemo(montar, []);
  const fx = useMemo(() => new Ps1Fx(), []);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera)); c.addPass(new EffectPass(camera, fx));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useFrame((_, dt) => composer.render(dt), 1);

  scene.background = new THREE.Color("#b3a794");
  scene.fog = new THREE.Fog("#b3a794", 16, 95);
  const cam = camera as THREE.PerspectiveCamera;
  const balanco = (k: number) => Math.sin(f * 0.05 + k) * 0.03 + Math.sin(f * 0.13 + k * 2) * 0.012;
  const alvo = new THREE.Vector3();
  if (f < 120) { // plano aberto, câmera chegando pela rua
    const t = ease(f / 120);
    cam.position.set(balanco(1), 1.6 + balanco(2), lerp(14, 6.5, t)); alvo.set(0, 1.25, 0);
  } else if (f < G0) { // rosto, ele vira para a câmera
    const t = ease((f - 120) / (G0 - 120));
    cam.position.set(lerp(0.85, 0.45, t) + balanco(3) * 0.4, 1.64, lerp(2.6, 2.0, t)); alvo.set(0, 1.7, 0);
  } else if (f < G1) { // glitch: close extremo tremendo
    const j = (rnd(f) - 0.5) * 0.06;
    cam.position.set(0.04 + j, 1.72 + (rnd(f + 3) - 0.5) * 0.04, 0.95); alvo.set(0, 1.72, 0);
  } else { // de costas, sozinho na rua
    const t = ease((f - G1) / (PS1_FRAMES - G1));
    cam.position.set(lerp(-3.4, -3.0, t), lerp(2.7, 2.5, t), lerp(-9.5, -8.4, t)); alvo.set(0.4, 1.2, 4);
  }
  cam.fov = f >= G0 && f < G1 ? 52 : 42; cam.near = 0.1; cam.far = 120; cam.updateProjectionMatrix();
  cam.lookAt(alvo);

  // atuação: respira, cabeça vira para a câmera, pisca, copa balança
  m.tronco.scale.y = 1 + Math.sin(f * 0.09) * 0.015;
  const vira = f < 120 ? -0.35 : lerp(-0.35, 0.05, ease(clamp01((f - 135) / 30)));
  m.cabeca.rotation.set(Math.sin(f * 0.07) * 0.03 + (f > 150 ? 0.06 : 0), vira, f > 160 ? -0.08 : 0);
  m.frente.map = (f >= 172 && f < 176) || (f >= 262 && f < 266) ? m.pisca : m.olhos;
  m.copa.forEach((c, k) => { c.rotation.z = Math.sin(f * 0.04 + k) * 0.05; });

  // glitch piscando (liga/desliga em blocos de 2-3 quadros) + flashes brancos curtos; pequeno glitch no corte de 4 s
  const dentro = f >= G0 && f < G1, bloco = Math.floor((f - G0) / 3);
  const glitch = dentro ? (bloco % 3 === 2 ? 0 : 1) : (f >= 118 && f < 121 ? 1 : 0);
  fx.set("glitch", glitch); fx.set("seed", f);
  fx.set("flash", dentro && (f - G0) % 7 === 0 ? 0.85 : 0);
  fx.set("fade", clamp01((f - (PS1_FRAMES - 15)) / 14));
  return <primitive object={m.root} dispose={null} />;
};

export const Ps1Teste: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ width: W, height: H, transform: `scale(${ESCALA})`, transformOrigin: "0 0", imageRendering: "pixelated" }}>
      <ThreeCanvas width={W} height={H} dpr={1} gl={{ antialias: false, alpha: false }} camera={{ fov: 42, near: 0.1, far: 120 }}>
        <Cena />
      </ThreeCanvas>
    </div>
  </AbsoluteFill>
);

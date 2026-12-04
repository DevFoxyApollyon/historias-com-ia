// Cidade VIVA: o que se mexe no cenário além do casal. Rua sem carro passando e sem gente andando parece maquete.
// Cada cenário pode devolver `movem` (lista de Movel) no Montado; montaMoveis(...) cria tudo uma vez e atualiza(t, cam)
// põe cada coisa no lugar do quadro. Regras:
// - carros e luzes andam lisos (câmera real); pedestres andam "em dois" (8 desenhos por passo, ver animacao.ts);
// - pedestre de costas quando vai para longe da câmera, de frente quando vem; mais escuros/dessaturados que o casal
//   (o casal é o foco) e nunca com a roupa do casal (moletom preto + fone azul / cabelo preto longo);
// - semáforo troca de verdade (verde 4 s, amarelo 1 s, vermelho 4 s); neon e janelas piscam de vez em quando;
// - molhado: reflexo dos pedestres e risco de luz dos faróis no chão.
import * as THREE from "three";
import type { V3 } from "./kitcenarios";
import { Pen, bodyFront, Outfit } from "./toon";
import { SU, NOINK, sombraContato } from "./integra";
import { fasePasso } from "./animacao";

export type Movel =
  | { tipo: "carro"; de: V3; para: V3; vel: number; fase?: number; cor?: string; farol?: boolean }
  | { tipo: "pessoa"; de: V3; para: V3; vel: number; fase?: number; roupa?: number; guardaChuva?: string; vulto?: boolean }
  | { tipo: "semaforo"; pos: V3; rot?: number; fase?: number }
  | { tipo: "estrelaCadente"; de: V3; para: V3; periodo: number; fase?: number }
  | { tipo: "pisca"; pos: V3; s: number; cor: string; periodo?: number; fase?: number }
  | { tipo: "nuvem"; pos: V3; s: number; vel: number; tex: THREE.Texture }
  /** chuva: riscos caindo numa caixa [min, max]; flocos: neve/pétalas/vagalumes (cor) caindo e derivando */
  | { tipo: "chuva"; min: V3; max: V3; n?: number; cor?: string }
  | { tipo: "flocos"; min: V3; max: V3; n?: number; cor: string; tam?: number; vel?: number; sobe?: boolean };

const frac = (x: number) => x - Math.floor(x);
const sorte = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

let glowT: THREE.Texture | null = null;
const glowTex = () => {
  if (glowT) return glowT;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(0.25, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (glowT = new THREE.CanvasTexture(c));
};
const glow = (cor: string, s: number, op = 1) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: cor, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sp.scale.set(s, s, 1); sp.layers.set(NOINK); return sp;
};
let riscoT: THREE.Texture | null = null;
const riscoTex = () => {
  if (riscoT) return riscoT;
  const c = document.createElement("canvas"); c.width = 32; c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 32, 256);
  const gx = g.createLinearGradient(0, 0, 32, 0); gx.addColorStop(0, "#000"); gx.addColorStop(0.5, "rgba(0,0,0,0)"); gx.addColorStop(1, "#000");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, 32, 256);
  return (riscoT = new THREE.CanvasTexture(c));
};

// ---------------- carro fofo (proporção de desenho: baixinho e arredondado) ----------------
const matCarro = new Map<string, THREE.Material>();
const lam = (k: string, cor: string) => { let m = matCarro.get(k); if (!m) { m = new THREE.MeshLambertMaterial({ color: cor }); matCarro.set(k, m); } return m; };
const carroMesh = (cor: string, farol: boolean, molhado: boolean) => {
  const g = new THREE.Group(), corpo = lam("c" + cor, cor), vidro = lam("vidro", "#2a3a52"), pneu = lam("pneu", "#18161c"), cromo = lam("cromo", "#c8ccd4");
  const b = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); g.add(me); return me; };
  // o carro anda para +z local
  b(1.6, 0.55, 3.3, 0, 0.5, 0, corpo);
  b(1.4, 0.5, 1.7, 0, 1.0, -0.2, corpo);
  b(1.42, 0.38, 1.5, 0, 1.0, -0.2, vidro);
  b(1.64, 0.12, 0.2, 0, 0.32, 1.62, cromo); b(1.64, 0.12, 0.2, 0, 0.32, -1.62, cromo);
  for (const [x, z] of [[-0.72, 1.05], [0.72, 1.05], [-0.72, -1.05], [0.72, -1.05]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 14).rotateZ(Math.PI / 2), pneu); w.position.set(x, 0.3, z); g.add(w);
  }
  const luzes: THREE.Object3D[] = [];
  for (const sd of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: farol ? new THREE.Color(2.2, 2.0, 1.6) : "#e8e4d8" })); f.position.set(sd * 0.55, 0.6, 1.66); g.add(f);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.04), new THREE.MeshBasicMaterial({ color: farol ? new THREE.Color(2.0, 0.25, 0.2) : "#a8323a" })); r.position.set(sd * 0.55, 0.62, -1.66); g.add(r);
    if (farol) {
      const gf = glow("#fff0c8", 1.4); gf.position.set(sd * 0.55, 0.6, 1.8); g.add(gf); luzes.push(gf);
      const gr = glow("#ff3a30", 0.8, 0.8); gr.position.set(sd * 0.55, 0.62, -1.8); g.add(gr);
      if (molhado) { // risco de luz no asfalto molhado
        for (const [z, c] of [[2.6, "#fff0c8"], [-2.4, "#ff4a3a"]] as const) {
          const rs = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: riscoTex(), color: c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
          rs.position.set(sd * 0.55, 0.02, z); rs.layers.set(NOINK); g.add(rs);
        }
      }
    }
  }
  if (farol) { // poça de luz do farol no chão à frente
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: "#fff0c8", transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    p.position.set(0, 0.02, 3.6); p.layers.set(NOINK); g.add(p);
  }
  const sombra = sombraContato(1.6, 0.9); sombra.scale.set(1, 1, 2.6); g.add(sombra);
  return g;
};

// ---------------- pedestres ----------------
const JAQ = ["#6a5a7a", "#7a6a50", "#4a6a7a", "#8a4a4a", "#5a6a4a", "#9a8a6a", "#4a4a5a", "#7a5a6a", "#3a5a5a", "#a8784a"];
const CAB = ["#3a2a20", "#6a4a2a", "#8a6a4a", "#2a2a30", "#a87a4a", "#5a3a2a"];
const CHAP = ["tufos", "hair", "bob", "rabo", "beanie", "cap", "tufos", "espetado"];
/** roupa de figurante n (determinística): cores calmas, penteados variados, alguns de saia/capa/cachecol */
export const figurante = (n: number): Outfit => {
  const r = (k: number) => sorte(n * 13.1 + k);
  const hat = CHAP[Math.floor(r(1) * CHAP.length)];
  return {
    jacket: JAQ[Math.floor(r(2) * JAQ.length)], pants: ["#3a3a48", "#4a4a40", "#2a2a34", "#5a4a3a"][Math.floor(r(3) * 4)], boots: ["#2a2420", "#e8e4dc", "#4a3020"][Math.floor(r(4) * 3)],
    hat, hair: CAB[Math.floor(r(5) * CAB.length)], cap: ["#c8a060", "#8a3a3a", "#3a5a8a"][Math.floor(r(6) * 3)], fofo: true, seed: 100 + n,
    cachecol: r(7) < 0.25 ? "#c8a060" : undefined, saia: r(8) < 0.2 ? "#4a3a4a" : undefined, mochila: r(9) < 0.25 ? "#3a3a3a" : undefined,
    hoodie: r(10) < 0.2, glasses: r(11) < 0.15 ? "#241726" : undefined, build: r(12) < 0.12 ? "stout" : undefined,
  };
};
const texPessoa = new Map<string, THREE.Texture>();
const pessoaTex = (n: number, costas: boolean, quadro: number, guardaChuva?: string) => {
  const k = `${n}|${costas}|${quadro}|${guardaChuva ?? ""}`;
  let t = texPessoa.get(k);
  if (!t) {
    const c = document.createElement("canvas"); c.width = 300; c.height = 500; const g = c.getContext("2d")!; g.scale(0.5, 0.5);
    bodyFront(new Pen(g), figurante(n), { mode: "anda", phase: quadro / 8, back: costas, expr: costas ? "neutral" : (["neutral", "smile_closed", "linha", "tedio"] as const)[n % 4], guardaChuva, textura: 0.18, boil: quadro % 3 });
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texPessoa.set(k, t);
  }
  return t;
};

// ---------------- estrela cadente ----------------
let estrelaT: THREE.Texture | null = null;
const estrelaTex = () => {
  if (estrelaT) return estrelaT;
  const c = document.createElement("canvas"); c.width = 512; c.height = 32; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.85, "rgba(220,235,255,0.8)"); gr.addColorStop(1, "#ffffff");
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 16); g.lineTo(500, 10); g.arc(500, 16, 6, -Math.PI / 2, Math.PI / 2); g.lineTo(0, 16); g.fill();
  return (estrelaT = new THREE.CanvasTexture(c));
};

export type Moveis = { grupo: THREE.Group; atualiza: (t: number, cam: THREE.Camera) => void };
/** monta tudo que se mexe. luz/forca = tinta do cenário nos pedestres (LUZ_CENARIO); molhado = reflexos */
export const montaMoveis = (lista: Movel[], luz = "#ffffff", forca = 0.2, molhado = false): Moveis => {
  const grupo = new THREE.Group(), upd: ((t: number, cam: THREE.Camera) => void)[] = [];
  const tinta = new THREE.Color("#ffffff").lerp(new THREE.Color(luz), forca).multiplyScalar(0.86); // figurante um pouco mais escuro que o casal
  const v3 = (a: V3) => new THREE.Vector3(...a);
  lista.forEach((mv, i) => {
    if (mv.tipo === "carro") {
      const c = carroMesh(mv.cor ?? ["#c42a34", "#2a6ab8", "#e8e4d8", "#3a3a44", "#e0a030", "#4a8a5a"][i % 6], mv.farol ?? false, molhado);
      const a = v3(mv.de), b = v3(mv.para), L = a.distanceTo(b), d = b.clone().sub(a).normalize();
      c.rotation.y = Math.atan2(d.x, d.z); grupo.add(c);
      upd.push((t) => { c.position.copy(a).addScaledVector(d, frac((t * mv.vel) / L + (mv.fase ?? 0)) * L); });
    } else if (mv.tipo === "pessoa") {
      const n = mv.roupa ?? i, a = v3(mv.de), b = v3(mv.para), L = a.distanceTo(b), d = b.clone().sub(a).normalize();
      const mat = new THREE.MeshBasicMaterial({ map: pessoaTex(n, false, 0, mv.guardaChuva), transparent: true, alphaTest: 0.5, color: mv.vulto ? new THREE.Color("#3a2a34") : tinta, fog: true });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(600 * SU, 1000 * SU).translate(0, (975 - 500) * SU, 0), mat); card.layers.set(NOINK);
      const p = new THREE.Group(); p.add(card, sombraContato(0.28, 0.8));
      let ref: THREE.Mesh | null = null;
      if (molhado) { ref = new THREE.Mesh(card.geometry, new THREE.MeshBasicMaterial({ map: mat.map, transparent: true, opacity: 0.28, color: tinta, depthWrite: false, depthTest: false })); ref.scale.y = -1; ref.layers.set(NOINK); card.add(ref); }
      grupo.add(p);
      const v = new THREE.Vector3();
      upd.push((t, cam) => {
        p.position.copy(a).addScaledVector(d, frac((t * mv.vel) / L + (mv.fase ?? 0)) * L);
        cam.getWorldDirection(v); const costas = d.dot(v) > 0.3;
        const q = Math.round(fasePasso(t, mv.vel * 1.1, 8, n) * 8) % 8;
        mat.map = pessoaTex(n, costas, q, mv.guardaChuva); if (ref) (ref.material as THREE.MeshBasicMaterial).map = mat.map;
        card.rotation.y = Math.atan2(cam.position.x - p.position.x, cam.position.z - p.position.z);
      });
    } else if (mv.tipo === "semaforo") {
      const g = new THREE.Group(), poste = lam("semposte", "#3a3e44");
      const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.2, 8), poste); pm.position.y = 1.6; g.add(pm);
      const cx = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 0.3), lam("semcaixa", "#2a2c30")); cx.position.set(0, 3.0, 0); g.add(cx);
      const cores = [new THREE.Color("#ff3a2a"), new THREE.Color("#ffc030"), new THREE.Color("#3aff8a")];
      const lamp = cores.map((c, k) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(0.25) })); m.position.set(0, 3.28 - k * 0.28, 0.16); g.add(m); const gl = glow("#" + c.getHexString(), 0.55, 0); gl.position.set(0, 3.28 - k * 0.28, 0.25); g.add(gl); return { m, gl, c }; });
      g.position.set(...mv.pos); g.rotation.y = mv.rot ?? 0; grupo.add(g);
      upd.push((t) => {
        const k = frac(t / 9 + (mv.fase ?? 0)) * 9, ativo = k < 4 ? 2 : k < 5 ? 1 : 0;
        lamp.forEach((l, j) => { (l.m.material as THREE.MeshBasicMaterial).color.copy(l.c).multiplyScalar(j === ativo ? 2.2 : 0.22); l.gl.material.opacity = j === ativo ? 0.9 : 0; });
      });
    } else if (mv.tipo === "estrelaCadente") {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.06), new THREE.MeshBasicMaterial({ map: estrelaTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.layers.set(NOINK); grupo.add(m);
      const a = v3(mv.de), b = v3(mv.para), L = a.distanceTo(b);
      upd.push((t, cam) => {
        const k = frac(t / mv.periodo + (mv.fase ?? 0)) * mv.periodo, u = k / 0.7; // 0.7 s riscando o céu
        m.visible = u < 1;
        if (!m.visible) return;
        const cab = a.clone().lerp(b, u), cauda = Math.min(u, 0.35) * L;
        m.scale.set(cauda, Math.max(0.6, L * 0.05), 1);
        m.position.copy(cab).addScaledVector(b.clone().sub(a).normalize(), -cauda / 2);
        m.quaternion.copy(cam.quaternion);
        // gira no plano da tela para alinhar com a direção do risco
        const pa = a.clone().project(cam), pb = b.clone().project(cam);
        m.rotateZ(Math.atan2((pb.y - pa.y) * 16, (pb.x - pa.x) * 9));
        (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.min(1, u) * Math.PI);
      });
    } else if (mv.tipo === "pisca") {
      const gl = glow(mv.cor, mv.s); gl.position.set(...mv.pos); grupo.add(gl);
      upd.push((t) => { // neon falhando: quase sempre aceso, às vezes treme e apaga
        const k = frac(t / (mv.periodo ?? 5) + (mv.fase ?? 0)), falha = k > 0.9 ? (Math.sin(t * 60) > 0 ? 0.15 : 1) : 1;
        gl.material.opacity = (0.8 + 0.2 * Math.sin(t * 3 + i)) * falha;
      });
    } else if (mv.tipo === "chuva") {
      const n = mv.n ?? 600, pos = new Float32Array(n * 6), [x0, y0, z0] = mv.min, [x1, y1, z1] = mv.max, H = y1 - y0;
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const ln = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: mv.cor ?? "#a8c8f0", transparent: true, opacity: 0.55, fog: false }));
      ln.layers.set(NOINK); ln.frustumCulled = false; grupo.add(ln);
      upd.push((t) => {
        for (let k = 0; k < n; k++) {
          const x = x0 + sorte(k * 3.1) * (x1 - x0), z = z0 + sorte(k * 7.3) * (z1 - z0), y = y1 - frac(sorte(k * 5.7) + t * (9 / H)) * H;
          pos.set([x, y, z, x - 0.03, y - 0.35, z], k * 6);
        }
        geo.attributes.position.needsUpdate = true;
      });
    } else if (mv.tipo === "flocos") {
      const n = mv.n ?? 200, pos = new Float32Array(n * 3), [x0, y0, z0] = mv.min, [x1, y1, z1] = mv.max, H = y1 - y0, vel = mv.vel ?? 0.8;
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const pt = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex(), color: mv.cor, size: mv.tam ?? 0.12, transparent: true, depthWrite: false, alphaTest: 0.05, fog: false }));
      pt.layers.set(NOINK); pt.frustumCulled = false; grupo.add(pt);
      upd.push((t) => {
        for (let k = 0; k < n; k++) {
          const f = frac(sorte(k * 5.7) + (t * vel) / H), y = mv.sobe ? y0 + f * H : y1 - f * H;
          pos.set([x0 + sorte(k * 3.1) * (x1 - x0) + 0.4 * Math.sin(t * 0.9 + k), y, z0 + sorte(k * 7.3) * (z1 - z0) + 0.2 * Math.cos(t * 0.7 + k)], k * 3);
        }
        geo.attributes.position.needsUpdate = true;
      });
    } else if (mv.tipo === "nuvem") {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(mv.s, mv.s), new THREE.MeshBasicMaterial({ map: mv.tex, alphaTest: 0.3, side: THREE.DoubleSide, fog: false }));
      m.layers.set(NOINK); grupo.add(m);
      upd.push((t) => m.position.set(mv.pos[0] + t * mv.vel, mv.pos[1], mv.pos[2]));
    }
  });
  return { grupo, atualiza: (t, cam) => { for (const f of upd) f(t, cam); } };
};

/** atalhos para montar trânsito numa rua reta ao longo de z (mão dupla) e calçadas com gente */
export const transito = (o: V3, x: number[], z0: number, z1: number, n = 4, farol = true, seed = 1): Movel[] =>
  Array.from({ length: n }, (_, i) => {
    const xi = x[i % x.length], ida = xi > 0;
    return { tipo: "carro" as const, de: [o[0] + xi, o[1], o[2] + (ida ? z0 : z1)] as V3, para: [o[0] + xi, o[1], o[2] + (ida ? z1 : z0)] as V3, vel: 5 + sorte(seed + i) * 3, fase: sorte(seed * 7 + i), farol };
  });
export const calcada = (o: V3, x: number, z0: number, z1: number, n = 5, seed = 1, guardaChuva?: string): Movel[] =>
  Array.from({ length: n }, (_, i) => {
    const vem = sorte(seed + i * 3) > 0.5, dx = (sorte(seed + i * 5) - 0.5) * 0.8;
    return { tipo: "pessoa" as const, de: [o[0] + x + dx, o[1], o[2] + (vem ? z0 : z1)] as V3, para: [o[0] + x + dx, o[1], o[2] + (vem ? z1 : z0)] as V3, vel: 0.9 + sorte(seed + i) * 0.5, fase: sorte(seed * 11 + i), roupa: seed * 10 + i, guardaChuva: guardaChuva && sorte(seed + i * 9) > 0.3 ? ["#2a4a8a", "#c42a34", "#f2f2f2", "#3a3a3a"][i % 4] : undefined };
  });

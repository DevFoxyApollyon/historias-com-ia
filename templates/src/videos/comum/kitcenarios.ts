// Cenários prontos e cheios de detalhe (referência: quarto com janela da cidade e pôster, carro vermelho de noite,
// piscina com varal de luzinhas, rua neon com neve, teatro com cortina e holofote, cozinha clara).
// Cada função monta um lugar inteiro num Batch (build.ts) a partir de uma origem [x, y, z]:
//   chão em y, frente do cenário virada para +z (a câmera fica em +z olhando para -z).
// Devolve: glows (mesmo formato de world.ts: { pos, s, col }), lugares úteis para os bonecos e planos de câmera sugeridos.
// Uso no world.ts:
//   const r = quarto(b, (k, p) => lam(k, () => p), [OX, 0, 0], { janela: "chuva", hora: "23:41" });
//   for (const g of r.glows) this.glows.push({ ...g, set: "room" });
// Regras do kit: toda cena tem (1) luz prática visível (abajur, poste, neon, holofote), (2) uma janela ou fundo com
// profundidade (cidade, céu, plateia), (3) 3+ objetos de cena que contam algo da história, (4) um elemento em primeiro
// plano quando a câmera permitir (planta, batente, capô). Sem logo nem marca real: placas e pôsteres são formas.
import * as THREE from "three";
import type { Movel } from "./movimento";

export type V3 = [number, number, number];
export type Add = { add(geo: THREE.BufferGeometry, mat: THREE.Material): void };
/** material do mundo (no world.ts: (k, p) => lam(k, () => p)); o kit nunca cria Lambert próprio, para manter o toon */
export type Mat = (key: string, p: { color?: string; map?: THREE.Texture; side?: THREE.Side }) => THREE.Material;
export type Glow = { pos: V3; s: number; col: string };
/** movem (opcional): o que se mexe (carros, gente, semáforo, estrela cadente...) -> montaMoveis() do movimento.ts */
export type Montado = { glows: Glow[]; lugares: Record<string, V3>; cameras: Record<string, { pos: V3; look: V3; fov: number }>; movem?: Movel[]; molhado?: boolean };

// ---------------- peças ----------------
const box = (o: V3, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(o[0] + (x0 + x1) / 2, o[1] + (y0 + y1) / 2, o[2] + (z0 + z1) / 2);
const cyl = (o: V3, x: number, y: number, z: number, r0: number, r1: number, h: number, n = 16) =>
  new THREE.CylinderGeometry(r1, r0, h, n).translate(o[0] + x, o[1] + y + h / 2, o[2] + z);
/** plano vertical virado para +z (rotY gira) */
const placa = (o: V3, x: number, y: number, z: number, w: number, h: number, rotY = 0) =>
  new THREE.PlaneGeometry(w, h).rotateY(rotY).translate(o[0] + x, o[1] + y, o[2] + z);
const chao = (o: V3, x: number, z: number, w: number, d: number, y = 0) =>
  new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(o[0] + x, o[1] + y, o[2] + z);
const add = (o: V3, v: V3): V3 => [o[0] + v[0], o[1] + v[1], o[2] + v[2]];

/** material que brilha (janela acesa, neon, tela): MeshBasic com cor > 1 para o bloom pegar */
const brilhos = new Map<string, THREE.Material>();
export const brilho = (key: string, c: [number, number, number] | THREE.Texture, k = 1.6) => {
  let m = brilhos.get(key);
  if (!m) {
    m = c instanceof THREE.Texture ? new THREE.MeshBasicMaterial({ map: c, color: new THREE.Color(k, k, k), side: THREE.DoubleSide, fog: false })
      : new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });
    brilhos.set(key, m);
  }
  return m;
};

// ---------------- texturas pintadas ----------------
const texs = new Map<string, THREE.CanvasTexture>();
const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
export const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, rx = 1, ry = 1) => {
  let t = texs.get(key);
  if (!t) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d")!, rng(key.length * 977 + key.charCodeAt(0)));
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
    texs.set(key, t);
  }
  return t;
};
const INK = "#241726";
/** o que se vê pela janela: cidade de noite com janelas acesas; "chuva" e "neve" pintam gotas/flocos no vidro */
export const janelaTex = (tipo: "cidade" | "chuva" | "neve" | "dia" = "cidade") => tex("jan|" + tipo, 512, 512, (g, r) => {
  const dia = tipo === "dia", gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, dia ? "#8ac4f0" : "#0e1430"); gr.addColorStop(1, dia ? "#e0f0ff" : "#3a3a72"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  if (!dia) for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(r() * 512, r() * 200, 2, 2); }
  for (let i = 0; i < 14; i++) {
    const x = i * 40 - 20 + r() * 20, w = 40 + r() * 40, top = 180 + r() * 220;
    g.fillStyle = dia ? ["#8a9ab8", "#a8b0c4", "#7a88a8"][i % 3] : ["#1a1f44", "#22284e", "#181a3a"][i % 3]; g.fillRect(x, top, w, 512 - top);
    for (let y = top + 10; y < 500; y += 18) for (let k = x + 6; k < x + w - 8; k += 12)
      if (r() < (dia ? 0.0 : 0.38)) { g.fillStyle = r() < 0.15 ? "#9ab8ff" : "#ffd48a"; g.fillRect(k, y, 6, 9); }
  }
  if (tipo === "chuva") for (let i = 0; i < 90; i++) {
    const x = r() * 512, y = r() * 512, l = 8 + r() * 26; g.strokeStyle = "rgba(200,220,255,0.55)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + l); g.stroke(); g.fillStyle = "rgba(220,235,255,0.7)"; g.beginPath(); g.arc(x - 2, y + l, 3, 0, 7); g.fill();
  }
  if (tipo === "neve") for (let i = 0; i < 120; i++) { g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.arc(r() * 512, r() * 512, 1.5 + r() * 3, 0, 7); g.fill(); }
});
/** pôster sem texto: sol, faixa e "linhas" de letreiro como formas */
export const posterTex = (cor: string, fundo = "#1a1030") => tex("pos|" + cor + fundo, 256, 360, (g) => {
  g.fillStyle = fundo; g.fillRect(0, 0, 256, 360);
  g.fillStyle = cor; g.beginPath(); g.arc(128, 140, 70, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(40, 250, 176, 22); g.fillRect(70, 284, 116, 10);
  g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, 246, 350);
});
/** letreiro neon vertical com "glifos" abstratos (sem palavra real) */
export const neonTex = (cor: string, seed = 1) => tex(`neon|${cor}|${seed}`, 128, 512, (g, r) => {
  g.fillStyle = "#120a1e"; g.fillRect(0, 0, 128, 512);
  g.strokeStyle = cor; g.lineWidth = 9; g.lineCap = "round"; g.shadowColor = cor; g.shadowBlur = 18;
  g.strokeRect(10, 10, 108, 492);
  for (let k = 0; k < 4; k++) {
    const y = 40 + k * 118;
    for (let s = 0; s < 3; s++) { g.beginPath(); const a = r(), b = r(); g.moveTo(30 + a * 60, y + s * 30); g.lineTo(30 + b * 60, y + s * 30 + (r() < 0.5 ? 0 : 28)); g.stroke(); }
  }
});
const azulejo = (key: string, a: string, b: string, n = 8) => tex("az|" + key, 256, 256, (g) => {
  g.fillStyle = b; g.fillRect(0, 0, 256, 256); const s = 256 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = a; g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4); }
}, 6, 6);
const xadrez = (key: string, a: string, b: string) => tex("xz|" + key, 256, 256, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); }
}, 4, 4);
const tabuas = (key: string, base: string) => tex("tb|" + key, 256, 256, (g, r) => {
  for (let i = 0; i < 8; i++) { const k = 0.88 + 0.2 * r(); g.fillStyle = base; g.globalAlpha = 1; g.fillRect(0, i * 32, 256, 32); g.fillStyle = `rgba(0,0,0,${0.12 * k})`; g.fillRect(0, i * 32 + 30, 256, 2); g.fillRect(r() * 256, i * 32, 2, 32); }
}, 3, 3);
const cortina = (cor: string) => tex("ct|" + cor, 256, 256, (g) => {
  for (let x = 0; x < 256; x++) { const k = 0.65 + 0.35 * Math.abs(Math.sin((x / 256) * Math.PI * 6)); g.fillStyle = cor; g.globalAlpha = 1; g.fillRect(x, 0, 1, 256); g.fillStyle = `rgba(0,0,0,${1 - k})`; g.fillRect(x, 0, 1, 256); }
}, 3, 1);
const agua = () => tex("agua", 256, 256, (g, r) => {
  g.fillStyle = "#2fc4e8"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3;
  for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 8, x + 22, y + 2); g.stroke(); }
}, 3, 3);
/** janela de casa acesa por dentro: cortina meio aberta, luz quente */
export const janelaQuente = () => tex("janq", 128, 160, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, "#ffd48a"); gr.addColorStop(1, "#ff9a4a"); g.fillStyle = gr; g.fillRect(0, 0, 128, 160);
  g.fillStyle = "#c86a3a"; g.fillRect(0, 0, 30, 160); g.fillRect(98, 0, 30, 160);
  g.fillStyle = "#e8dcc8"; g.fillRect(60, 0, 8, 160); g.fillRect(0, 76, 128, 8);
});
/** relógio digital com a hora da história */
export const relogioTex = (hora: string) => tex("rel|" + hora, 256, 128, (g) => {
  g.fillStyle = "#120808"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#ff3a2a"; g.shadowColor = "#ff3a2a"; g.shadowBlur = 12;
  g.font = "bold 78px 'Consolas', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(hora, 128, 68);
});

/** varal de luzinhas entre dois pontos, com barriga (catenária simples): só glows */
export const varal = (a: V3, b: V3, n = 9, barriga = 0.35, col = "rgba(255,214,150,0.9)"): Glow[] =>
  Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return { pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - barriga * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as V3, s: 0.45, col }; });
/** vaso com planta de folhas grandes (lâminas cruzadas) */
export const planta = (b: Add, m: Mat, o: V3, x: number, z: number, h = 1.0) => {
  b.add(cyl(o, x, 0, z, 0.18, 0.24, 0.38), m("cn|vaso", { color: "#b8623a" }));
  const folha = m("cn|folha", { color: "#3e8a4a", side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, g = new THREE.PlaneGeometry(0.22, h * 0.7);
    g.translate(0, h * 0.35, 0); g.rotateX(-0.35); g.rotateY(a); g.translate(o[0] + x, o[1] + 0.36, o[2] + z); b.add(g, folha);
  }
};

// ---------------- cenários ----------------
export type QuartoOpts = { janela?: "cidade" | "chuva" | "neve" | "dia"; hora?: string; parede?: string; cama?: string; poster?: string };
/** quarto 4.4 x 4 m: janela grande da cidade na parede do fundo, cama, mesa com abajur e relógio, pôster, planta, luzinhas */
export const quarto = (b: Add, m: Mat, o: V3, op: QuartoOpts = {}): Montado => {
  const parede = m("cn|qparede" + (op.parede ?? ""), { color: op.parede ?? "#5a4a8a" }), madeira = m("cn|qmad", { color: "#6a4630" });
  b.add(chao(o, 0, 0, 4.4, 4.4), m("cn|qchao", { map: tabuas("q", "#8a5a3a") }));
  // parede do fundo com vão de janela (x -0.9..0.9, y 0.9..2.3)
  b.add(box(o, -2.2, 0, -2.2, -0.9, 2.8, -2.05), parede); b.add(box(o, 0.9, 0, -2.2, 2.2, 2.8, -2.05), parede);
  b.add(box(o, -0.9, 0, -2.2, 0.9, 0.9, -2.05), parede); b.add(box(o, -0.9, 2.3, -2.2, 0.9, 2.8, -2.05), parede);
  b.add(placa(o, 0, 1.6, -2.18, 1.8, 1.4), brilho("cn|jan" + (op.janela ?? "cidade"), janelaTex(op.janela), 1.25));
  const moldura = m("cn|qmold", { color: "#e8dcc8" });
  b.add(box(o, -0.95, 0.84, -2.05, 0.95, 0.9, -1.9), moldura); b.add(box(o, -0.03, 0.9, -2.08, 0.03, 2.3, -2.04), moldura);
  b.add(box(o, -0.95, 2.3, -2.08, 0.95, 2.36, -2.03), moldura);
  b.add(box(o, -2.2, 0, -2.2, -2.05, 2.8, 2.2), parede); // parede esquerda
  // cama na parede esquerda
  b.add(box(o, -2.05, 0, -1.9, -0.65, 0.3, 0.2), madeira); b.add(box(o, -2.0, 0.3, -1.85, -0.7, 0.46, 0.15), m("cn|qlencol", { color: "#ece6f2" }));
  b.add(box(o, -2.02, 0.46, -0.9, -0.68, 0.52, 0.17), m("cn|qcob" + (op.cama ?? ""), { color: op.cama ?? "#3a6aa8" }));
  b.add(box(o, -1.85, 0.46, -1.8, -0.9, 0.6, -1.4), m("cn|qtrav", { color: "#f6f0e6" }));
  // mesa sob a janela, abajur, relógio digital, caneca
  b.add(box(o, 0.6, 0.72, -2.0, 1.9, 0.78, -1.45), madeira);
  for (const x of [0.66, 1.84]) b.add(box(o, x - 0.03, 0, -1.98, x + 0.03, 0.72, -1.48), madeira);
  b.add(cyl(o, 1.65, 0.78, -1.8, 0.02, 0.02, 0.38), m("cn|metal", { color: "#3a3a40" }));
  b.add(new THREE.ConeGeometry(0.15, 0.16, 16, 1, true).translate(o[0] + 1.65, o[1] + 1.22, o[2] - 1.8), m("cn|qcupula", { color: "#e8b04a", side: THREE.DoubleSide }));
  b.add(box(o, 0.75, 0.78, -1.75, 1.05, 0.9, -1.68), m("cn|preto", { color: "#141418" }));
  b.add(placa(o, 0.9, 0.84, -1.66, 0.28, 0.1), brilho("cn|rel" + (op.hora ?? "23:41"), relogioTex(op.hora ?? "23:41"), 1.3));
  b.add(cyl(o, 1.3, 0.78, -1.6, 0.05, 0.05, 0.1), m("cn|caneca", { color: "#f0ece4" }));
  // pôster na parede esquerda, tapete, planta no canto
  b.add(placa(o, -2.04, 1.7, -0.5, 0.6, 0.85, Math.PI / 2), m("cn|qpos" + (op.poster ?? ""), { map: posterTex(op.poster ?? "#e0364a") }));
  b.add(box(o, -0.5, 0, -1.2, 1.0, 0.02, 0.4), m("cn|qtapete", { color: "#8a4a6a" }));
  planta(b, m, o, 1.85, 0.9, 1.1);
  const glows: Glow[] = [{ pos: add(o, [1.65, 1.12, -1.8]), s: 1.6, col: "rgba(255,200,130,0.85)" }, { pos: add(o, [0.9, 0.84, -1.65]), s: 0.35, col: "rgba(255,70,50,0.8)" },
    ...varal(add(o, [-2.0, 2.55, -2.0]), add(o, [2.0, 2.55, -2.0]), 11, 0.25)];
  return {
    glows,
    lugares: { cama: add(o, [-1.3, 0.46, -0.6]), janela: add(o, [0.0, 0, -1.3]), centro: add(o, [0.2, 0, 0.2]), mesa: add(o, [1.2, 0, -1.1]) },
    cameras: { aberto: { pos: add(o, [1.4, 1.6, 3.6]), look: add(o, [-0.3, 1.0, -1.2]), fov: 52 }, janela: { pos: add(o, [0.6, 1.4, 1.6]), look: add(o, [0, 1.3, -1.6]), fov: 40 } },
  };
};

/** carro visto de frente pelo para-brisa (ele dirigindo); cidade em bokeh atrás. cor = lataria */
export const carro = (b: Add, m: Mat, o: V3, cor = "#c42a34"): Montado => {
  const lat = m("cn|lat" + cor, { color: cor }), escuro = m("cn|preto", { color: "#141418" }), banco = m("cn|banco", { color: "#2a2a34" });
  b.add(box(o, -0.95, 0.3, -1.4, 0.95, 0.95, 2.2), lat); // carroceria baixa
  b.add(box(o, -0.95, 0.95, 0.55, 0.95, 1.05, 2.2), lat); // capô
  for (const x of [-0.92, 0.92]) b.add(box(o, x - 0.04, 1.0, 0.45, x + 0.04, 1.6, 0.6), lat); // colunas do para-brisa
  b.add(box(o, -0.95, 1.56, -1.3, 0.95, 1.66, 0.6), lat); // teto
  for (const x of [-0.92, 0.92]) b.add(box(o, x - 0.04, 1.0, -1.3, x + 0.04, 1.6, -1.2), lat);
  b.add(box(o, -0.9, 0.9, 0.3, 0.9, 1.08, 0.5), escuro); // painel
  b.add(new THREE.TorusGeometry(0.19, 0.03, 8, 24).rotateX(-0.5).translate(o[0] - 0.4, o[1] + 1.02, o[2] + 0.2), escuro); // volante
  for (const x of [-0.4, 0.4]) b.add(box(o, x - 0.26, 0.45, -0.75, x + 0.26, 1.35, -0.55), banco);
  for (const [x, z] of [[-0.95, 1.4], [0.95, 1.4], [-0.95, -0.8], [0.95, -0.8]]) b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18).rotateZ(Math.PI / 2).translate(o[0] + x, o[1] + 0.33, o[2] + z), escuro);
  for (const x of [-0.65, 0.65]) b.add(placa(o, x, 0.8, 2.21, 0.3, 0.14), brilho("cn|farol", [2.4, 2.3, 2.0]));
  b.add(box(o, -0.5, 0.42, 2.2, 0.5, 0.62, 2.24), m("cn|grade", { color: "#2a2a30" }));
  b.add(chao(o, 0, 0, 14, 30), m("cn|asfalto", { color: "#2a2a34" }));
  for (let z = -14; z < 14; z += 3) b.add(chao(o, 1.8, z, 0.12, 1.4, 0.01), m("cn|faixa", { color: "#e2d8b0" }));
  const glows: Glow[] = [{ pos: add(o, [-0.65, 0.8, 2.3]), s: 0.8, col: "rgba(255,250,230,0.8)" }, { pos: add(o, [0.65, 0.8, 2.3]), s: 0.8, col: "rgba(255,250,230,0.8)" },
    { pos: add(o, [0.2, 1.06, 0.42]), s: 0.25, col: "rgba(140,190,255,0.6)" }];
  for (let i = 0; i < 18; i++) glows.push({ pos: add(o, [-6 + (i * 7.3) % 12, 1 + (i * 3.7) % 4, -8 - (i % 5) * 3]), s: 1.0 + (i % 3) * 0.6, col: ["rgba(255,190,110,0.7)", "rgba(255,90,90,0.6)", "rgba(140,180,255,0.6)"][i % 3] });
  return {
    glows,
    lugares: { motorista: add(o, [-0.4, 0.45, -0.45]), passageiro: add(o, [0.4, 0.45, -0.45]) },
    cameras: { frente: { pos: add(o, [-0.25, 1.75, 4.6]), look: add(o, [-0.35, 1.15, -0.3]), fov: 32 }, aberto: { pos: add(o, [3.5, 1.6, 6]), look: add(o, [0, 0.9, 0]), fov: 42 } },
  };
};

/** quintal com piscina acesa: deque, piscina 5 x 3.5 m, espreguiçadeiras, cerca de madeira, casa com janelas quentes, varal de luzinhas */
export const piscina = (b: Add, m: Mat, o: V3): Montado => {
  const deque = m("cn|deque", { map: azulejo("deque", "#c8c4bc", "#a8a49c", 6) }), borda = m("cn|borda", { color: "#eeeae2" });
  b.add(box(o, -6, -0.1, -5, 6, 0, -2.8), deque); b.add(box(o, -6, -0.1, 0.7, 6, 0, 5), deque);
  b.add(box(o, -6, -0.1, -2.8, -2.5, 0, 0.7), deque); b.add(box(o, 2.5, -0.1, -2.8, 6, 0, 0.7), deque);
  const azul = m("cn|pisc", { map: azulejo("pisc", "#3ab8dc", "#2a9ac0", 10) });
  b.add(box(o, -2.5, -1.5, -2.8, 2.5, -1.4, 0.7), azul);
  b.add(box(o, -2.5, -1.4, -2.8, -2.4, 0, 0.7), azul); b.add(box(o, 2.4, -1.4, -2.8, 2.5, 0, 0.7), azul);
  b.add(box(o, -2.5, -1.4, -2.8, 2.5, 0, -2.7), azul); b.add(box(o, -2.5, -1.4, 0.6, 2.5, 0, 0.7), azul);
  b.add(chao(o, 0, -1.05, 4.8, 3.3, -0.12), brilho("cn|agua", agua(), 1.15));
  for (const [x0, z0, x1, z1] of [[-2.65, -2.95, 2.65, -2.8], [-2.65, 0.7, 2.65, 0.85], [-2.65, -2.95, -2.5, 0.85], [2.5, -2.95, 2.65, 0.85]]) b.add(box(o, x0, 0, z0, x1, 0.06, z1), borda);
  // casa ao fundo com janelas quentes, cerca à esquerda
  b.add(box(o, -6, 0, -6.2, 6, 4.2, -5), m("cn|casa", { color: "#c8b898" }));
  const janQ = brilho("cn|janqc", janelaQuente(), 1.0);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) { b.add(placa(o, x, 1.6, -4.99, 1.0, 1.4), janQ); b.add(box(o, x - 0.6, 0.82, -5.0, x + 0.6, 0.9, -4.9), borda); }
  const cerca = m("cn|cerca", { map: tabuas("cerca", "#6a4630") });
  b.add(box(o, -6.1, 0, -5, -6, 1.8, 5), cerca);
  // espreguiçadeiras
  for (const x of [3.4, 4.6]) {
    b.add(box(o, x - 0.32, 0.25, -1.6, x + 0.32, 0.32, 0.3), borda);
    b.add(new THREE.BoxGeometry(0.64, 0.07, 0.7).rotateX(0.7).translate(o[0] + x, o[1] + 0.55, o[2] - 1.75), borda);
  }
  planta(b, m, o, -4.6, -4.3, 1.4); planta(b, m, o, 4.9, -4.3, 1.2); planta(b, m, o, -5.3, 2.5, 1.0);
  for (const [x, z] of [[-5.6, -4.6], [5.6, -4.6], [-5.6, 4.4], [5.6, 4.4]]) b.add(cyl(o, x, 0, z, 0.04, 0.04, 2.8), m("cn|metal", { color: "#3a3a40" }));
  const glows: Glow[] = [
    ...varal(add(o, [-5.6, 2.8, -4.6]), add(o, [5.6, 2.8, -4.6]), 14), ...varal(add(o, [-5.6, 2.8, -4.6]), add(o, [-5.6, 2.8, 4.4]), 12),
    ...varal(add(o, [5.6, 2.8, -4.6]), add(o, [5.6, 2.8, 4.4]), 12),
    { pos: add(o, [0, -0.6, -1.05]), s: 3.2, col: "rgba(120,240,255,0.35)" },
  ];
  return {
    glows,
    lugares: { naAgua: add(o, [0.6, -1.1, -1.0]), borda: add(o, [-1.2, 0, 1.3]), espreguicadeira: add(o, [3.4, 0.32, -0.6]), fundo: add(o, [0, -1.4, -1.0]) },
    cameras: { aberto: { pos: add(o, [-3.5, 2.6, 6.5]), look: add(o, [0.5, 0, -1.5]), fov: 46 }, rasante: { pos: add(o, [0.4, 0.25, 2.6]), look: add(o, [0.4, 0.4, -1.5]), fov: 40 } },
  };
};

/** rua estreita com letreiros neon verticais, vitrines acesas, lanternas de papel; neve = montinhos na calçada */
export const ruaNeon = (b: Add, m: Mat, o: V3, neve = false): Montado => {
  b.add(chao(o, 0, -10, 7, 40), m(neve ? "cn|asfneve" : "cn|asfalto", { color: neve ? "#b8b4d8" : "#2a2a34" }));
  for (const sd of [-1, 1]) b.add(box(o, sd * 3.5 - 0.9, 0, -30, sd * 3.5 + 0.9, 0.15, 10), m("cn|calcada", { color: neve ? "#d8d4ec" : "#5a586a" }));
  const cores = ["#ff4a8a", "#4ad8ff", "#ffcf4a", "#9a6aff", "#4aff9a"], fachada = ["#2a2440", "#3a2a4a", "#22304a"];
  let i = 0;
  for (const sd of [-1, 1]) for (let z = 8; z > -30; z -= 4.2, i++) {
    const x0 = sd < 0 ? -9 : 4.4, x1 = sd < 0 ? -4.4 : 9, h = 7 + (i * 2.3) % 6;
    b.add(box(o, x0, 0, z - 4.1, x1, h, z), m("cn|fach" + (i % 3), { color: fachada[i % 3] }));
    const face = sd < 0 ? -4.37 : 4.37, ry = sd < 0 ? Math.PI / 2 : -Math.PI / 2;
    b.add(placa(o, face, 1.3, z - 2.05, 3.2, 2.0, ry), brilho("cn|vit" + (i % 4), [[1.3, 0.95, 0.55], [0.7, 0.95, 1.3], [1.2, 0.7, 0.95], [0.95, 1.2, 0.8]][i % 4] as [number, number, number]));
    b.add(box(o, sd < 0 ? -4.4 : 3.4, 2.4, z - 4.0, sd < 0 ? -3.4 : 4.4, 2.5, z - 0.1), m("cn|toldo" + (i % 3), { color: ["#a8323a", "#2f6a4a", "#2e4a7a"][i % 3] }));
    const c = cores[i % 5];
    b.add(placa(o, sd * 4.0, 4.6, z - 1.0, 0.6, 2.4, 0), brilho("cn|neon" + i % 5, neonTex(c, i % 5), 1.8));
    for (let y = 3.6; y < h - 0.8; y += 1.6) for (let k = 0.7; k < 3.6; k += 1.1) if ((i * 7 + y * 3 + k * 5) % 3 < 1.3) b.add(placa(o, face, y, z - k, 0.6, 0.8, ry), brilho("cn|janq", [2.4, 1.6, 0.8]));
    if (neve) b.add(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.5, 1).translate(o[0] + sd * 2.75, o[1] + 0.15, o[2] + z - 2), m("cn|neve", { color: "#f4f2ff" }));
  }
  const glows: Glow[] = [];
  for (let z = 6; z > -28; z -= 3.5) for (const sd of [-1, 1]) glows.push({ pos: add(o, [sd * 3.2, 3.0, z]), s: 0.7, col: "rgba(255,80,70,0.85)" }); // lanternas
  i = 0;
  for (const sd of [-1, 1]) for (let z = 8; z > -30; z -= 4.2, i++) glows.push({ pos: add(o, [sd * 3.7, 4.6, z - 1.0]), s: 2.6, col: hexA(cores[i % 5], 0.45) });
  return {
    glows,
    lugares: { meio: add(o, [0, 0, 0]), calcada: add(o, [-2.8, 0.15, -2]), fundo: add(o, [0, 0, -10]) },
    cameras: { corredor: { pos: add(o, [0.3, 1.5, 6]), look: add(o, [0, 1.6, -8]), fov: 44 }, baixo: { pos: add(o, [0.6, 0.4, 2.6]), look: add(o, [0, 2.2, -2]), fov: 50 } },
  };
};
/** acaso determinístico em [0, 1) */
const sorte = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
const hexA = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

/** teatro: palco com cortina vermelha, arco dourado, luzes de ribalta, plateia em degraus e holofote.
 *  Plateia cheia = figurantes do cast.ts sentados a partir de lugares.plateia. */
export const teatro = (b: Add, m: Mat, o: V3): Montado => {
  const vermelho = m("cn|cortina", { map: cortina("#b0182a") }), ouro = m("cn|ouro", { color: "#d8a83a" }), madeira = m("cn|palco", { map: tabuas("palco", "#7a4a2a") });
  b.add(box(o, -5, 0, -6, 5, 0.9, -2.5), madeira);
  b.add(placa(o, 0, 3.4, -5.9, 10, 5.0), vermelho);
  for (const sd of [-1, 1]) b.add(placa(o, sd * 4.2, 3.4, -2.6, 1.8, 5.0), vermelho);
  b.add(placa(o, 0, 5.6, -2.55, 10, 1.2), vermelho);
  b.add(box(o, -5.3, 0, -2.5, -5, 6.2, -2.3), ouro); b.add(box(o, 5, 0, -2.5, 5.3, 6.2, -2.3), ouro); b.add(box(o, -5.3, 6.2, -2.5, 5.3, 6.5, -2.3), ouro);
  b.add(chao(o, 0, 4, 12, 13), m("cn|carpete", { color: "#4a1018" }));
  const poltrona = m("cn|poltrona", { color: "#9a1a2a" });
  for (let row = 0; row < 7; row++) {
    const z = -0.6 + row * 1.15, y = row * 0.18;
    b.add(box(o, -5.5, 0, z - 0.6, 5.5, y, z + 0.55), m("cn|degrau", { color: "#3a0c14" }));
    for (let k = -8; k <= 8; k++) { if (k === 0) continue; const x = k * 0.62; b.add(box(o, x - 0.26, y, z - 0.25, x + 0.26, y + 0.45, z + 0.2), poltrona); b.add(box(o, x - 0.26, y + 0.45, z + 0.12, x + 0.26, y + 1.0, z + 0.25), poltrona); }
  }
  // feixe do holofote (cone translúcido, sem tinta)
  const feixe = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.3, 1.0), transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  b.add(new THREE.ConeGeometry(1.2, 7, 24, 1, true).translate(o[0], o[1] + 0.9 + 3.5, o[2] - 4.2), feixe);
  const glows: Glow[] = [{ pos: add(o, [0, 7.9, -4.2]), s: 1.6, col: "rgba(255,250,220,0.95)" }, { pos: add(o, [0, 1.0, -4.2]), s: 2.6, col: "rgba(255,240,200,0.5)" }];
  for (let x = -4.6; x <= 4.6; x += 0.7) glows.push({ pos: add(o, [x, 0.95, -2.55]), s: 0.35, col: "rgba(255,220,140,0.9)" });
  return {
    glows,
    lugares: { palco: add(o, [0, 0.9, -4.2]), cadeira14: add(o, [1.86, 0.36, 1.7]), plateia: add(o, [0, 0, 1.7]) },
    cameras: { plateia: { pos: add(o, [0.2, 2.2, 7.5]), look: add(o, [0, 2.0, -4]), fov: 46 }, vazia: { pos: add(o, [0, 3.2, -2.8]), look: add(o, [0, 0.5, 4]), fov: 50 } },
  };
};

/** cozinha clara: piso xadrez, azulejo, bancada com pia, armários, geladeira, janela de dia, luminária pendente */
export const cozinha = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, 0, 5, 5), m("cn|cozpiso", { map: xadrez("coz", "#e8e0d0", "#b8c8c0") }));
  b.add(placa(o, 0, 1.4, -2.2, 5, 2.8), m("cn|cozaz", { map: azulejo("coz", "#f4f0e8", "#d8d0c4", 12) }));
  b.add(placa(o, -2.4, 1.4, 0, 4.4, 2.8, Math.PI / 2), m("cn|cozparede", { color: "#cfe0d8" }));
  const arm = m("cn|armario", { color: "#3a7a6a" }), tampo = m("cn|tampo", { color: "#efe8dc" });
  b.add(box(o, -2.4, 0, -2.2, 1.2, 0.86, -1.6), arm); b.add(box(o, -2.45, 0.86, -2.2, 1.25, 0.92, -1.55), tampo);
  b.add(box(o, -2.4, 1.6, -2.2, 0.0, 2.3, -1.85), arm);
  b.add(box(o, -0.9, 0.86, -2.0, -0.3, 0.9, -1.7), m("cn|pia", { color: "#a8b0b8" }));
  b.add(box(o, 1.4, 0, -2.2, 2.2, 1.95, -1.5), m("cn|geladeira", { color: "#f4f4f0" }));
  b.add(box(o, 1.45, 1.2, -1.5, 1.5, 1.6, -1.47), m("cn|preto", { color: "#141418" }));
  b.add(placa(o, 0.6, 1.75, -2.19, 1.0, 0.8), brilho("cn|jandia", janelaTex("dia"), 0.85));
  b.add(cyl(o, -0.2, 0.92, -1.85, 0.16, 0.2, 0.14), m("cn|tigela", { color: "#f4f0e8" }));
  b.add(cyl(o, 0.3, 2.2, 0, 0.01, 0.01, 0.6), m("cn|preto", { color: "#141418" }));
  b.add(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI).translate(o[0] + 0.3, o[1] + 2.2, o[2]), m("cn|cupula2", { color: "#e8b04a", side: THREE.DoubleSide }));
  planta(b, m, o, -2.0, -1.85 + 0.0, 0.5);
  return {
    glows: [{ pos: add(o, [0.3, 2.05, 0]), s: 2.2, col: "rgba(255,220,160,0.8)" }, { pos: add(o, [0.6, 1.75, -2.0]), s: 1.4, col: "rgba(255,255,240,0.3)" }],
    lugares: { bancada: add(o, [-0.6, 0, -1.0]), mesa: add(o, [0.5, 0, 0.6]), geladeira: add(o, [1.2, 0, -0.9]) },
    cameras: { aberto: { pos: add(o, [1.2, 1.6, 4.2]), look: add(o, [-0.3, 1.1, -1.5]), fov: 48 }, tigela: { pos: add(o, [-0.2, 1.35, -0.9]), look: add(o, [-0.2, 0.95, -1.85]), fov: 34 } },
  };
};

/** plataforma de metrô/trem: piso com faixa amarela, trem parado com portas, colunas, placa genérica, luz fria */
export const estacao = (b: Add, m: Mat, o: V3): Montado => {
  b.add(box(o, -6, -0.1, -1.6, 6, 0, 4), m("cn|plat", { map: azulejo("plat", "#c8c4bc", "#b0aca4", 6) }));
  b.add(box(o, -6, 0, -1.6, 6, 0.01, -1.2), m("cn|faixaam", { color: "#f0c430" }));
  b.add(box(o, -6, -1.2, -4.6, 6, -0.1, -1.6), m("cn|vala", { color: "#2a2a30" }));
  const lata = m("cn|trem", { color: "#d8dce4" }), faixa = m("cn|tremfx", { color: "#c42a34" }), vidro = m("cn|tremvd", { color: "#2a3448" });
  b.add(box(o, -6, -0.6, -4.2, 6, 2.6, -1.75), lata);
  b.add(box(o, -6, 0.35, -1.76, 6, 0.5, -1.74), faixa);
  for (const x of [-4, 0, 4]) { b.add(box(o, x - 0.65, -0.1, -1.77, x + 0.65, 2.1, -1.73), m("cn|porta", { color: "#b8bcc4" })); b.add(placa(o, x, 1.5, -1.72, 0.9, 0.8), vidro); }
  for (const x of [-2, 2]) b.add(placa(o, x, 1.6, -1.73, 1.6, 0.9), brilho("cn|tremjan", [1.4, 1.5, 1.6]));
  b.add(box(o, -6, 0, 3.6, 6, 3.6, 4), m("cn|estparede", { map: azulejo("estp", "#e8e4dc", "#c8c4bc", 10) }));
  for (const x of [-4.5, 0, 4.5]) b.add(box(o, x - 0.2, 0, 1.6, x + 0.2, 3.6, 2.0), m("cn|coluna", { color: "#4a6a8a" }));
  b.add(box(o, -6, 3.6, -1.6, 6, 3.7, 4), m("cn|estteto", { color: "#5a5a64" }));
  b.add(placa(o, 2.2, 2.7, 1.59, 1.6, 0.45), m("cn|placa", { map: posterTex("#ffffff", "#1e3a66") }));
  b.add(box(o, -3, 0, 2.6, -1.4, 0.45, 3.0), m("cn|banco2", { color: "#6a4630" }));
  const glows: Glow[] = [];
  for (let x = -5; x <= 5; x += 2.5) glows.push({ pos: add(o, [x, 3.55, 0.8]), s: 1.4, col: "rgba(220,235,255,0.7)" });
  return { glows, lugares: { beira: add(o, [0.6, 0, -0.6]), banco: add(o, [-2.2, 0.45, 2.8]), porta: add(o, [0, 0, -1.4]) },
    cameras: { aberto: { pos: add(o, [4.2, 1.6, 3.2]), look: add(o, [-0.5, 1.2, -1.5]), fov: 48 }, porta: { pos: add(o, [0.4, 1.4, 1.6]), look: add(o, [0, 1.2, -1.8]), fov: 38 } } };
};

/** avião por dentro: corredor, fileiras de poltronas, janelinhas com céu, bagageiro */
export const aviao = (b: Add, m: Mat, o: V3, ceu: "noite" | "dia" | "por" = "noite"): Montado => {
  b.add(chao(o, 0, -4, 3.6, 14), m("cn|avcarpete", { color: "#4a4a5a" }));
  const parede = m("cn|avparede", { color: "#e8e4dc" });
  for (const sd of [-1, 1]) b.add(box(o, sd * 1.8 - 0.05, 0, -11, sd * 1.8 + 0.05, 2.2, 3), parede);
  b.add(box(o, -1.8, 2.2, -11, 1.8, 2.3, 3), parede);
  for (const sd of [-1, 1]) b.add(box(o, sd * 1.75 - (sd > 0 ? 0.55 : 0), 1.75, -11, sd * 1.75 + (sd < 0 ? 0.55 : 0), 2.15, 3), m("cn|bagag", { color: "#d0ccc4" }));
  const ceuC: [number, number, number] = ceu === "dia" ? [0.9, 1.3, 1.8] : ceu === "por" ? [1.9, 1.1, 0.7] : [0.35, 0.4, 0.8];
  const pol = m("cn|avpol", { color: "#2a3a6a" }), enc = m("cn|avenc", { color: "#f0ece4" });
  for (let z = 1.5; z > -10; z -= 0.95) for (const sd of [-1, 1]) {
    for (const k of [0.45, 1.05]) { const x = sd * k; b.add(box(o, x - 0.26, 0.4, z - 0.25, x + 0.26, 0.5, z + 0.25), pol); b.add(box(o, x - 0.26, 0.5, z - 0.32, x + 0.26, 1.25, z - 0.2), pol); b.add(box(o, x - 0.2, 1.1, z - 0.33, x + 0.2, 1.25, z - 0.31), enc); }
    b.add(placa(o, sd * 1.74, 1.3, z, 0.26, 0.36, sd > 0 ? -Math.PI / 2 : Math.PI / 2), brilho("cn|avjan" + ceu, ceuC));
  }
  const glows: Glow[] = [];
  for (let z = 1; z > -10; z -= 1.9) glows.push({ pos: add(o, [0, 2.15, z]), s: 0.6, col: "rgba(255,240,210,0.3)" });
  return { glows, lugares: { janela: add(o, [1.05, 0.5, -1.35]), corredor: add(o, [0, 0, 0.5]), ao_lado: add(o, [0.45, 0.5, -1.35]) },
    cameras: { corredor: { pos: add(o, [0, 1.55, 2.6]), look: add(o, [0, 1.1, -6]), fov: 46 }, janela: { pos: add(o, [-0.2, 1.25, -0.4]), look: add(o, [1.2, 1.15, -1.5]), fov: 40 } } };
};

/** praia de noite: areia, mar com reflexo da lua, píer de madeira, fogueira, coqueiros (folhas em lâmina) */
export const praia = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, 2, 40, 16), m("cn|areia", { color: "#c8b48a" }));
  b.add(chao(o, 0, -16, 80, 24, -0.05), brilho("cn|mar", agua(), 0.45));
  b.add(chao(o, 0, -12, 0.7, 12, 0.01), brilho("cn|reflexo", [0.75, 0.75, 0.6]));
  const mad = m("cn|pier", { map: tabuas("pier", "#7a5a3a") });
  b.add(box(o, 4, 0.4, -14, 5.4, 0.5, -2), mad);
  for (let z = -13; z <= -3; z += 2) for (const x of [4.1, 5.3]) b.add(cyl(o, x, -0.6, z, 0.08, 0.08, 1.0), m("cn|madesc", { color: "#4a3020" }));
  for (let k = 0; k < 6; k++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6).rotateZ(Math.PI / 2).rotateY(k).translate(o[0] - 1.5, o[1] + 0.08, o[2] + 1.5), m("cn|lenha", { color: "#5a3a22" }));
  for (const [x, z, h] of [[-6, -1, 4.5], [-7.5, 1.5, 3.8], [7, 2, 4.2]] as V3[]) {
    b.add(new THREE.CylinderGeometry(0.12, 0.18, h, 8).translate(0, h / 2, 0).rotateZ(0.12).translate(o[0] + x, o[1], o[2] + z), m("cn|tronco", { color: "#6a4a30" }));
    for (let i = 0; i < 7; i++) { const g = new THREE.PlaneGeometry(0.4, 2.0).translate(0, 1.0, 0).rotateX(-1.1).rotateY((i / 7) * Math.PI * 2); g.translate(o[0] + x + 0.5, o[1] + h, o[2] + z); b.add(g, m("cn|coqueiro", { color: "#2e6a3a", side: THREE.DoubleSide })); }
  }
  return { glows: [{ pos: add(o, [-1.5, 0.45, 1.5]), s: 2.2, col: "rgba(255,150,60,0.9)" }, { pos: add(o, [-1.5, 0.3, 1.5]), s: 4.5, col: "rgba(255,120,40,0.35)" }],
    lugares: { fogueira: add(o, [-0.6, 0, 1.6]), pier: add(o, [4.7, 0.5, -8]), areia: add(o, [0.5, 0, 0]) },
    cameras: { aberto: { pos: add(o, [1.5, 1.4, 7]), look: add(o, [0, 1.0, -4]), fov: 46 }, fogueira: { pos: add(o, [0.4, 0.9, 3.6]), look: add(o, [-1.0, 0.8, 1.2]), fov: 38 } } };
};

/** terraço/telhado: piso de concreto, mureta, caixa d'água, varal de luzinhas, cidade embaixo com janelas acesas */
export const terraco = (b: Add, m: Mat, o: V3): Montado => {
  const conc = m("cn|conc", { color: "#7a7872" });
  b.add(box(o, -5, -0.1, -4, 5, 0, 4), m("cn|terpiso", { map: azulejo("ter", "#8a8680", "#7a7670", 4) }));
  for (const [x0, z0, x1, z1] of [[-5, -4, 5, -3.8], [-5, -4, -4.8, 4], [4.8, -4, 5, 4]]) b.add(box(o, x0, 0, z0, x1, 0.9, z1), conc);
  b.add(cyl(o, 3.4, 0, 2.4, 0.9, 0.9, 1.8), m("cn|caixa", { color: "#3a6a8a" }));
  b.add(box(o, -4.2, 0, 2, -2.6, 2.4, 3.6), conc); b.add(box(o, -3.8, 0, 1.98, -3.0, 2.0, 2.0), m("cn|portater", { color: "#3a2a20" }));
  planta(b, m, o, -4.3, -3.2, 1.0); planta(b, m, o, 4.2, -3.2, 0.8);
  const predio = [m("cn|pr1", { color: "#22284e" }), m("cn|pr2", { color: "#1a1f44" }), m("cn|pr3", { color: "#2a2a4a" })];
  const jan = brilho("cn|janq", [2.4, 1.6, 0.8]);
  for (let k = 0; k < 40; k++) {
    const cx = -30 + k * 1.6 + ((k * 7) % 3) * 0.4, cz = -10 - ((k * 13) % 16), top = -3 + ((k * 5) % 7), w = 2.2 + (k % 3) * 0.6;
    b.add(box(o, cx - w / 2, -30, cz - 1.5, cx + w / 2, top, cz + 1.5), predio[k % 3]);
    for (let y = top - 0.6; y > -20; y -= 0.9) for (let x = -w / 2 + 0.4; x <= w / 2 - 0.4; x += 0.7) if (sorte(k * 131 + y * 17 + x * 29) < 0.4) b.add(placa(o, cx + x, y, cz + 1.52, 0.3, 0.45), jan);
  }
  return { glows: varal(add(o, [-4.8, 2.4, -3.9]), add(o, [4.8, 2.4, -3.9]), 13, 0.4),
    lugares: { mureta: add(o, [-0.5, 0, -3.3]), sentado: add(o, [0.3, 0.9, -3.9]), porta: add(o, [-3.4, 0, 1.4]) },
    cameras: { costas: { pos: add(o, [0.8, 2.0, 2.8]), look: add(o, [0, -0.6, -12]), fov: 52 }, frente: { pos: add(o, [0, 1.3, -6.5]), look: add(o, [0, 1.2, -3.3]), fov: 40 } } };
};

/** ponto de ônibus na chuva: abrigo com vidro e banco, poste, poças, ônibus chegando (opcional no cast) */
export const pontoOnibus = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, -3, 20, 12), m("cn|asfalto", { color: "#2a2a34" }));
  b.add(box(o, -10, 0, 0, 10, 0.15, 4), m("cn|calcada", { color: "#5a586a" }));
  for (const [x, z, r] of [[-2, -1.5, 0.9], [3, -3, 1.3], [1, 1.5, 0.5]] as V3[]) b.add(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2).scale(1.6, 1, 1).translate(o[0] + x, o[1] + (z > 0 ? 0.16 : 0.01), o[2] + z), brilho("cn|poca", [0.3, 0.34, 0.55]));
  const metal = m("cn|metal", { color: "#3a3a40" });
  for (const x of [-1.6, 1.6]) b.add(box(o, x - 0.05, 0.15, 2.6, x + 0.05, 2.6, 2.7), metal);
  b.add(box(o, -1.8, 2.6, 1.4, 1.8, 2.7, 3.0), m("cn|teto", { color: "#c42a34" }));
  b.add(placa(o, 0, 1.4, 2.75, 3.2, 2.2, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.75, 0.9), transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  b.add(box(o, -1.3, 0.55, 2.2, 1.3, 0.62, 2.6), m("cn|banco2", { color: "#6a4630" }));
  b.add(placa(o, -1.2, 1.5, 2.68, 0.7, 1.0), brilho("cn|pontopos", posterTex("#ffcf4a", "#2a3a6a"), 1.2));
  b.add(cyl(o, 3.2, 0.15, 0.6, 0.06, 0.05, 4.4), metal); b.add(box(o, 2.6, 4.5, 0.4, 3.3, 4.6, 0.8), metal);
  return { glows: [{ pos: add(o, [2.8, 4.4, 0.6]), s: 3.0, col: "rgba(255,210,150,0.7)" }, { pos: add(o, [-1.2, 1.5, 2.6]), s: 1.2, col: "rgba(255,220,140,0.5)" }],
    lugares: { banco: add(o, [-0.4, 0.62, 2.4]), meioFio: add(o, [0.8, 0.15, 0.4]), rua: add(o, [0, 0, -2]) },
    cameras: { rua: { pos: add(o, [0.6, 1.3, -5.5]), look: add(o, [0, 1.2, 2]), fov: 42 }, baixo: { pos: add(o, [1.4, 0.3, -1.6]), look: add(o, [-0.2, 1.4, 2.2]), fov: 48 } } };
};

/** festa em casa: sala com balões, faixa de bandeirinhas, mesa com bolo, globo de luz, sofá */
export const festa = (b: Add, m: Mat, o: V3, cores = ["#ff4a8a", "#4ad8ff", "#ffcf4a", "#9a6aff"]): Montado => {
  b.add(chao(o, 0, 0, 6, 6), m("cn|festpiso", { map: tabuas("fest", "#9a6a4a") }));
  b.add(placa(o, 0, 1.5, -3, 6, 3), m("cn|festparede", { color: "#3a2a5a" }));
  b.add(placa(o, -3, 1.5, 0, 6, 3, Math.PI / 2), m("cn|festparede", { color: "#3a2a5a" }));
  b.add(box(o, -0.9, 0.72, -2.6, 0.9, 0.78, -1.8), m("cn|toalha", { color: "#f4ece4" })); for (const x of [-0.8, 0.8]) b.add(box(o, x - 0.03, 0, -2.5, x + 0.03, 0.72, -1.9), m("cn|madeira2", { color: "#6a4630" }));
  b.add(cyl(o, 0, 0.78, -2.2, 0.22, 0.22, 0.2), m("cn|bolo", { color: "#f4b8c8" })); b.add(cyl(o, 0, 0.98, -2.2, 0.15, 0.15, 0.12), m("cn|bolo2", { color: "#fff4e8" }));
  b.add(box(o, -2.9, 0, -0.5, -2.0, 0.45, 1.5), m("cn|sofa", { color: "#2a6a7a" })); b.add(box(o, -2.95, 0.45, -0.5, -2.75, 0.95, 1.5), m("cn|sofa", { color: "#2a6a7a" }));
  for (let i = 0; i < 14; i++) {
    const x = -2.6 + ((i * 1.37) % 5.2), z = -2.7 + ((i * 0.73) % 1.4), y = 1.9 + ((i * 0.41) % 0.8), c = cores[i % cores.length];
    b.add(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.2, 1).translate(o[0] + x, o[1] + y, o[2] + z), m("cn|balao" + c, { color: c }));
    b.add(cyl(o, x, y - 0.75, z, 0.004, 0.004, 0.55), m("cn|preto", { color: "#141418" }));
  }
  for (let i = 0; i < 12; i++) { const t = i / 11, x = -2.8 + 5.6 * t, y = 2.7 - 0.35 * 4 * t * (1 - t); b.add(new THREE.ConeGeometry(0.12, 0.25, 3).rotateX(Math.PI).translate(o[0] + x, o[1] + y - 0.12, o[2] - 2.95), m("cn|band" + (i % 4), { color: cores[i % cores.length] })); }
  b.add(new THREE.SphereGeometry(0.2, 12, 8).translate(o[0], o[1] + 2.6, o[2] - 0.6), brilho("cn|globo", [1.8, 1.8, 2.0]));
  const glows: Glow[] = [{ pos: add(o, [0, 2.6, -0.6]), s: 1.0, col: "rgba(255,255,255,0.9)" }, { pos: add(o, [0, 1.05, -2.2]), s: 0.5, col: "rgba(255,200,120,0.9)" }];
  for (let i = 0; i < 10; i++) glows.push({ pos: add(o, [-2.6 + ((i * 1.9) % 5.2), 0.6 + ((i * 0.7) % 2), -2.9]), s: 0.7, col: hexA(cores[i % cores.length], 0.6) }); // pontos de luz do globo
  return { glows, lugares: { bolo: add(o, [0.4, 0, -1.4]), sofa: add(o, [-2.4, 0.45, 0.6]), pista: add(o, [0.6, 0, 0.6]) },
    cameras: { aberto: { pos: add(o, [1.6, 1.6, 4.2]), look: add(o, [-0.5, 1.2, -1.5]), fov: 50 }, bolo: { pos: add(o, [0.3, 1.3, 0.2]), look: add(o, [0, 0.95, -2.2]), fov: 36 } } };
};


// ---------------- fundos pintados (estilo próprio: 2D pintado dentro do 3D) ----------------
/** céu pintado à mão: degradê + sol/lua com halo + nuvens de pincelada. Use num plano grande atrás de tudo (MeshBasic). */
export const ceuTex = (topo: string, base: string, sol = "#fff2c8", nuvem = "rgba(255,240,220,0.55)", seed = 1, estrelas = 0) => tex(`ceu|${topo}|${base}|${sol}|${seed}|${estrelas}`, 1024, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, topo); gr.addColorStop(1, base); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < estrelas; i++) { // estrelas: pontinhos e algumas em cruz
    const x = r() * 1024, y = r() * 700, s = r();
    g.fillStyle = `rgba(255,250,230,${0.4 + 0.6 * s})`;
    if (s > 0.93) { g.fillRect(x - 7, y - 1, 14, 2); g.fillRect(x - 1, y - 7, 2, 14); } else { g.beginPath(); g.arc(x, y, 1 + s * 1.8, 0, 7); g.fill(); }
  }
  const sx = 300 + 400 * r(), sy = 520 + 200 * r();
  const h = g.createRadialGradient(sx, sy, 0, sx, sy, 420); h.addColorStop(0, sol); h.addColorStop(0.12, sol); h.addColorStop(0.13, hexA(sol, 0.55)); h.addColorStop(1, hexA(sol, 0)); g.fillStyle = h; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = nuvem;
  for (let k = 0; k < 7; k++) { // nuvem = fileira de pinceladas ovais
    const cx = r() * 1024, cy = 150 + r() * 600, n = 6 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(cx + (i - n / 2) * 34 + r() * 20, cy + r() * 18 - Math.sin((i / n) * Math.PI) * 30, 50 + r() * 40, 18 + r() * 14, 0, 0, 7); g.fill(); }
  }
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); } // grão de papel
});
/** copa de árvore pintada: muitas folhas pequenas formando um tufo, alpha recortado. cores = [luz, meio, sombra] */
export const copaTex = (cores: [string, string, string], seed = 1, folhaBordo = true) => tex(`copa|${cores.join()}|${seed}|${folhaBordo}`, 512, 512, (g, r) => {
  for (const [k, c] of [[1, cores[2]], [0.82, cores[1]], [0.55, cores[0]]] as [number, string][]) {
    for (let i = 0; i < 900 * k; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 220 * k, x = 256 + Math.cos(a) * d * 1.05 - (1 - k) * 40, y = 260 + Math.sin(a) * d * 0.85 - (1 - k) * 60;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = c;
      if (folhaBordo) { g.beginPath(); for (let j = 0; j < 10; j++) { const an = (j / 10) * 6.28, rr = j % 2 ? 6 : 13; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); }
      else { g.beginPath(); g.ellipse(0, 0, 12, 6, 0, 0, 7); g.fill(); }
      g.restore();
    }
  }
  g.globalCompositeOperation = "source-atop"; g.strokeStyle = "rgba(36,23,38,0.35)"; g.lineWidth = 2;
  for (let i = 0; i < 60; i++) { const x = 60 + r() * 392, y = 80 + r() * 352; g.beginPath(); g.arc(x, y, 16 + r() * 20, 0.2, 2.2); g.stroke(); } // dobras de tinta
});
const folhagens = new Map<string, THREE.Material>();
/** material de folhagem/recorte pintado: Lambert com alphaTest (borda dura, sem ordenar transparência) */
export const folhagem = (key: string, t: THREE.Texture) => {
  let m = folhagens.get(key);
  if (!m) { m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); folhagens.set(key, m); }
  return m;
};
/** chão pintado: base + pinceladas curtas (grama/terra) + folhas caídas opcionais */
export const chaoTex = (base: string, risco: string, folhas: string[] = [], seed = 1) => tex(`chao|${base}|${risco}|${folhas.join()}|${seed}`, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = risco; g.lineWidth = 3; g.lineCap = "round";
  for (let i = 0; i < 1400; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 8, y - 6 - r() * 10); g.stroke(); }
  for (let i = 0; i < folhas.length * 70; i++) { const x = r() * 512, y = r() * 512; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = folhas[i % folhas.length]; g.beginPath(); for (let j = 0; j < 10; j++) { const an = (j / 10) * 6.28, rr = j % 2 ? 5 : 11; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); g.restore(); }
}, 6, 6);
/** árvore: tronco + galhos (cilindros) e copa de 3 cartões cruzados pintados (2D no 3D, nunca some de lado) */
export const arvore = (b: Add, m: Mat, o: V3, x: number, z: number, h = 4, cores: [string, string, string] = ["#ffc040", "#f08a2a", "#c0502a"], seed = 1, tronco = "#5a3a2a") => {
  const mt = m("cn|tronco" + tronco, { color: tronco });
  b.add(cyl(o, x, 0, z, 0.16 * h / 4, 0.1 * h / 4, h * 0.62, 10), mt);
  for (let i = 0; i < 3; i++) { // galhos
    const a = sorte(seed * 7 + i) * Math.PI * 2, g = new THREE.CylinderGeometry(0.03, 0.06, h * 0.3, 6).translate(0, h * 0.15, 0).rotateZ(0.7).rotateY(a).translate(o[0] + x, o[1] + h * (0.42 + 0.08 * i), o[2] + z);
    b.add(g, mt);
  }
  const t = copaTex(cores, seed), mat = folhagem("copa" + cores.join() + seed, t), S = h * 0.75;
  for (let i = 0; i < 3; i++) {
    const g = new THREE.PlaneGeometry(S, S).rotateY((i * Math.PI) / 3 + sorte(seed + i) * 0.3).translate(o[0] + x + (sorte(seed + 3 * i) - 0.5) * 0.3, o[1] + h * 0.78 + i * 0.06, o[2] + z);
    b.add(g, mat);
  }
};
/** banco de praça */
const banco = (b: Add, m: Mat, o: V3, x: number, z: number, ry = 0) => {
  const mad = m("cn|bancomad", { color: "#a8643a" }), fer = m("cn|bancofer", { color: "#2a2a30" });
  const G = (geo: THREE.BufferGeometry) => geo.rotateY(ry).translate(o[0] + x, o[1], o[2] + z);
  for (const yy of [0.45, 0.5]) b.add(G(new THREE.BoxGeometry(1.6, 0.04, 0.16).translate(0, yy, yy === 0.45 ? 0.1 : -0.1)), mad);
  for (const yy of [0.7, 0.85]) b.add(G(new THREE.BoxGeometry(1.6, 0.1, 0.03).translate(0, yy, -0.22)), mad);
  for (const sx of [-0.7, 0.7]) { b.add(G(new THREE.BoxGeometry(0.05, 0.45, 0.4).translate(sx, 0.225, 0)), fer); b.add(G(new THREE.BoxGeometry(0.05, 0.5, 0.05).translate(sx, 0.7, -0.22)), fer); }
};
/** poste de luz antigo (devolve o ponto da lâmpada para o brilho) */
const poste = (b: Add, m: Mat, o: V3, x: number, z: number): V3 => {
  const fer = m("cn|postefer", { color: "#24242a" });
  b.add(cyl(o, x, 0, z, 0.07, 0.05, 3.2, 8), fer);
  b.add(box(o, x - 0.16, 3.2, z - 0.16, x + 0.16, 3.55, z + 0.16), brilho("cn|lampq", [2.4, 1.9, 1.2]));
  b.add(new THREE.ConeGeometry(0.26, 0.18, 4).rotateY(Math.PI / 4).translate(o[0] + x, o[1] + 3.64, o[2] + z), fer);
  return add(o, [x, 3.38, z]);
};

/** parque de outono: caminho de terra, árvores laranja/amarelas, banco, poste, folhas no chão; céu dourado pintado */
export const parqueOutono = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, -8, 40, 40), m("cn|gramaout", { map: chaoTex("#8a8a3a", "#6a6a2a", ["#e08a2a", "#f0b040", "#c0502a"], 2) }));
  b.add(chao(o, 0, -8, 2.4, 40, 0.01), m("cn|caminho", { map: chaoTex("#c8a070", "#a88050", ["#f0b040", "#e0702a"], 3) }));
  b.add(placa(o, 0, 9, -26, 70, 30), brilho("cn|ceuout", ceuTex("#f0a040", "#ffe2a0", "#fff6d8", "rgba(255,236,200,0.5)", 4), 1.0));
  const cores: [string, string, string][] = [["#ffd050", "#f09a2a", "#c0582a"], ["#ffb040", "#e0702a", "#a8402a"], ["#f8e070", "#e8b030", "#b07a2a"]];
  let k = 0;
  for (const sd of [-1, 1]) for (let z = 4; z > -24; z -= 3.2, k++) arvore(b, m, o, sd * (2.6 + sorte(k) * 2.4), z - sorte(k + 9) * 1.5, 4 + sorte(k + 3) * 1.8, cores[k % 3], k + 1);
  for (let i = 0; i < 6; i++) arvore(b, m, o, -12 + i * 5 + sorte(i) * 2, -20 - sorte(i + 4) * 3, 6, cores[i % 3], 40 + i); // fundo
  banco(b, m, o, -1.9, -1.5, Math.PI / 2);
  const lamp = poste(b, m, o, 1.6, -3.5);
  return {
    glows: [{ pos: lamp, s: 1.3, col: "rgba(255,210,140,0.75)" }],
    lugares: { caminho: add(o, [0, 0, 0]), banco: add(o, [-1.85, 0.48, -1.5]), fundo: add(o, [0.2, 0, -6]) },
    cameras: { caminho: { pos: add(o, [0.4, 1.4, 4.2]), look: add(o, [0, 1.6, -4]), fov: 48 }, banco: { pos: add(o, [0.6, 1.1, 0.6]), look: add(o, [-1.8, 0.9, -1.6]), fov: 46 } },
  };
};

/** campo de flores à noite: flores grandes pintadas (cartões), morros, céu azul com nuvens claras e lua */
export const campoFlores = (b: Add, m: Mat, o: V3, cor = "#4a7ad8"): Montado => {
  b.add(chao(o, 0, -10, 50, 50), m("cn|gramanoite", { map: chaoTex("#1c2a5a", "#2a3a7a", [], 5) }));
  b.add(placa(o, 0, 10, -30, 80, 34), brilho("cn|ceunoite", ceuTex("#0c1a4a", "#3a5ab0", "#eaf2ff", "rgba(160,190,255,0.45)", 7), 1.0));
  const flor = tex("flor|" + cor, 256, 256, (g) => {
    g.strokeStyle = "#1a3060"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 256); g.quadraticCurveTo(120, 180, 128, 120); g.stroke();
    g.fillStyle = "#1e3a70"; g.beginPath(); g.ellipse(100, 200, 30, 10, -0.6, 0, 7); g.fill();
    for (let i = 0; i < 6; i++) { g.save(); g.translate(128, 90); g.rotate((i / 6) * 6.28); g.fillStyle = cor; g.beginPath(); g.ellipse(0, -36, 22, 36, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(20,30,70,0.6)"; g.lineWidth = 3; g.stroke(); g.restore(); }
    g.fillStyle = "#f4e8a0"; g.beginPath(); g.arc(128, 90, 18, 0, 7); g.fill();
  });
  const fm = folhagem("flor" + cor, flor);
  for (let i = 0; i < 160; i++) {
    const x = (sorte(i) - 0.5) * 18, z = 3 - sorte(i + 99) * 20, s = 0.5 + sorte(i + 7) * 0.7;
    if (Math.abs(x) < 0.8 && z > -3) continue; // deixa o lugar do personagem livre
    b.add(new THREE.PlaneGeometry(s, s).translate(0, s / 2, 0).rotateY((sorte(i + 3) - 0.5) * 0.8).translate(o[0] + x, o[1], o[2] + z), fm);
  }
  const morro = m("cn|morro", { color: "#16224a" });
  for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.6, 0.5, 1).translate(o[0] - 20 + i * 10, o[1], o[2] - 22 - (i % 2) * 3), morro);
  return {
    glows: [{ pos: add(o, [3, 9, -28]), s: 4, col: "rgba(220,235,255,0.5)" }],
    lugares: { meio: add(o, [0, 0, 0]), fundo: add(o, [1, 0, -5]) },
    cameras: { costas: { pos: add(o, [1.0, 1.5, 5.2]), look: add(o, [-0.2, 1.4, -6]), fov: 46 }, baixo: { pos: add(o, [0.5, 0.35, 2.2]), look: add(o, [0, 1.5, -3]), fov: 50 } },
  };
};

/** bosque ao pôr do sol: troncos altos escuros, contra-luz laranja forte entre eles, chão de folhas */
export const bosquePorDoSol = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, -10, 50, 50), m("cn|chaobosque", { map: chaoTex("#4a2a1e", "#3a2018", ["#a8502a", "#e07a30"], 6) }));
  b.add(placa(o, 0, 12, -32, 90, 40), brilho("cn|ceubosque", ceuTex("#ff8a30", "#ffd080", "#fff4d0", "rgba(255,180,120,0.4)", 9), 1.15));
  const tr = m("cn|troncoesc", { color: "#2a1a1a" });
  for (let i = 0; i < 46; i++) {
    const x = (sorte(i) - 0.5) * 30, z = 2 - sorte(i + 50) * 26;
    if (Math.abs(x) < 1.2 && z > -4) continue;
    b.add(cyl(o, x, 0, z, 0.18 + sorte(i + 5) * 0.16, 0.14, 16, 8), tr);
  }
  const copa = folhagem("copabosque", copaTex(["#ff9a40", "#c0502a", "#3a1a1a"], 12, false));
  for (let i = 0; i < 18; i++) b.add(new THREE.PlaneGeometry(9, 6).translate(o[0] + (sorte(i + 200) - 0.5) * 30, o[1] + 11 + sorte(i + 3) * 4, o[2] - 4 - sorte(i + 9) * 18), copa);
  return {
    glows: [{ pos: add(o, [0, 4, -24]), s: 9, col: "rgba(255,150,70,0.5)" }],
    lugares: { meio: add(o, [0, 0, 0]), fundo: add(o, [0.5, 0, -5]) },
    cameras: { frente: { pos: add(o, [0.3, 1.4, 5.4]), look: add(o, [0, 1.8, -4]), fov: 46 }, aberto: { pos: add(o, [1.5, 1.8, 6]), look: add(o, [0, 2.5, -8]), fov: 50 } },
  };
};

/** feixe de luz (sol pela janela, holofote, poste na neblina): plano aditivo sem contorno (userData.noink) */
export const raioDeLuz = (b: Add, o: V3, de: V3, para: V3, largura: number, cor = "#fff0c8", forca = 0.35) => {
  const t = tex("raio|" + cor, 64, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, hexA(cor, 0.9)); gr.addColorStop(1, hexA(cor, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.5, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, 64, 256); });
  const mt = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: forca, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  mt.userData.noink = true;
  const a = new THREE.Vector3(...add(o, de)), c = new THREE.Vector3(...add(o, para)), L = a.distanceTo(c);
  for (const giro of [0, Math.PI / 2]) {
    const g = new THREE.PlaneGeometry(largura, L).translate(0, -L / 2, 0).rotateY(giro);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), c.clone().sub(a).normalize());
    g.applyQuaternion(q).translate(a.x, a.y, a.z); b.add(g, mt);
  }
};

/** quarto de manhã: o mesmo quarto, parede creme, janela de dia e feixe de sol cruzando até o chão (poeira no ar) */
export const quartoManha = (b: Add, m: Mat, o: V3): Montado => {
  const r = quarto(b, m, o, { janela: "dia", parede: "#e8d6bc", cama: "#e0a0a8", hora: "07:12", poster: "#3a8ac8" });
  raioDeLuz(b, o, [0.3, 2.3, -2.1], [-0.2, 0, 0.6], 1.3, "#fff2c8", 0.3);
  return { ...r, glows: [{ pos: add(o, [0, 1.6, -2.0]), s: 3.2, col: "rgba(255,244,210,0.55)" }, ...r.glows.slice(0, 1)] };
};

/** café num dia de chuva: janelão com chuva, mesinhas redondas com xícaras, luminárias pendentes, balcão e lousa */
export const cafeChuva = (b: Add, m: Mat, o: V3): Montado => {
  b.add(chao(o, 0, 0, 8, 8), m("cn|cafechao", { map: tabuas("cafe", "#7a4a2e") }));
  const parede = m("cn|cafeparede", { color: "#3a5a4a" }), mad = m("cn|cafemad", { color: "#5a3a26" }), metal = m("cn|metal", { color: "#3a3a40" });
  b.add(box(o, -4, 0, -3.2, -1.6, 3.2, -3.0), parede); b.add(box(o, 1.6, 0, -3.2, 4, 3.2, -3.0), parede);
  b.add(box(o, -1.6, 0, -3.2, 1.6, 0.8, -3.0), parede); b.add(box(o, -1.6, 2.8, -3.2, 1.6, 3.2, -3.0), parede);
  b.add(placa(o, 0, 1.8, -3.15, 3.2, 2.0), brilho("cn|cafejan", janelaTex("chuva"), 1.1));
  for (const x of [-0.8, 0, 0.8]) b.add(box(o, x - 0.03, 0.8, -3.05, x + 0.03, 2.8, -2.98), mad); // caixilhos
  b.add(box(o, -1.7, 0.78, -3.0, 1.7, 0.86, -2.75), mad); // parapeito com xícara
  b.add(box(o, -4, 0, -3.0, -3.8, 3.2, 4), parede);
  for (const [x, z] of [[-0.9, -1.8], [1.1, -1.6], [-2.4, 0.2]] as [number, number][]) { // mesinhas
    b.add(cyl(o, x, 0.72, z, 0.42, 0.42, 0.04, 20), mad); b.add(cyl(o, x, 0, z, 0.04, 0.04, 0.72, 8), metal);
    b.add(cyl(o, x + 0.12, 0.76, z, 0.05, 0.06, 0.08, 12), m("cn|caneca", { color: "#f0ece4" }));
  }
  b.add(box(o, 2.2, 0, 0.5, 3.8, 1.05, 2.6), mad); b.add(box(o, 2.15, 1.05, 0.45, 3.85, 1.12, 2.65), m("cn|balcaotampo", { color: "#d8c8b0" }));
  b.add(placa(o, -3.78, 1.9, 1.2, 1.4, 0.9, Math.PI / 2), m("cn|lousa", { map: tex("lousa", 256, 160, (g, r) => { g.fillStyle = "#1e2a24"; g.fillRect(0, 0, 256, 160); g.strokeStyle = "#8a6a4a"; g.lineWidth = 10; g.strokeRect(0, 0, 256, 160);
    g.strokeStyle = "rgba(240,240,230,0.8)"; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(30, 40 + i * 28); for (let x = 30; x < 160; x += 12) g.lineTo(x, 40 + i * 28 + (r() - 0.5) * 6); g.stroke(); g.beginPath(); g.arc(210, 40 + i * 28, 6, 0, 7); g.stroke(); } }) }));
  const glows: Glow[] = [];
  for (const [x, z] of [[-0.9, -1.8], [1.1, -1.6], [-2.4, 0.2], [3, 1.5]] as [number, number][]) {
    b.add(cyl(o, x, 2.3, z, 0.01, 0.01, 0.9, 4), metal);
    b.add(new THREE.ConeGeometry(0.22, 0.22, 16, 1, true).translate(o[0] + x, o[1] + 2.25, o[2] + z), m("cn|pendente", { color: "#2a4a3a", side: THREE.DoubleSide }));
    glows.push({ pos: add(o, [x, 2.12, z]), s: 1.3, col: "rgba(255,200,130,0.85)" });
  }
  planta(b, m, o, 1.7, -2.6, 1.3);
  return { glows, lugares: { mesa: add(o, [-0.9, 0, -1.2]), mesa2: add(o, [1.1, 0, -1.0]), balcao: add(o, [1.6, 0, 1.4]) },
    cameras: { janela: { pos: add(o, [0.4, 1.35, 1.8]), look: add(o, [0, 1.3, -2.8]), fov: 46 }, balcao: { pos: add(o, [-1.5, 1.5, 3.2]), look: add(o, [1.5, 1.1, 0.5]), fov: 44 } } };
};

/** telhado à noite: telhas inclinadas, chaminé, antena, céu de estrelas com lua e a cidade lá embaixo */
export const telhadoEstrelas = (b: Add, m: Mat, o: V3): Montado => {
  const telha = m("cn|telha", { map: tex("telha", 256, 256, (g) => { g.fillStyle = "#6a3a3a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#4a2428"; g.lineWidth = 6; for (let y = 0; y < 256; y += 32) { g.beginPath(); for (let x = 0; x <= 256; x += 32) g.arc(x + ((y / 32) % 2) * 16, y, 16, 0, Math.PI); g.stroke(); } }, 4, 4) });
  b.add(new THREE.BoxGeometry(8, 0.12, 5).rotateX(0.32).translate(o[0], o[1] + 0.6, o[2] - 0.4), telha);
  b.add(box(o, 1.8, 0.4, -1.8, 2.5, 2.4, -1.2), m("cn|chamine", { color: "#8a4a3a" }));
  const metal = m("cn|metal", { color: "#3a3a40" });
  b.add(cyl(o, -2.2, 0.8, -1.6, 0.03, 0.03, 1.8, 6), metal); b.add(box(o, -2.7, 2.2, -1.62, -1.7, 2.24, -1.58), metal);
  b.add(placa(o, 0, 12, -34, 90, 40), brilho("cn|ceuestrelas", ceuTex("#060a24", "#2a2a6a", "#f4f0ff", "rgba(120,120,200,0.25)", 11, 700), 1.0));
  for (let i = 0; i < 90; i++) { // cidade embaixo: prédios baixos com janelas
    const x = (sorte(i) - 0.5) * 60, z = -8 - sorte(i + 7) * 24, h = 2 + sorte(i + 3) * 8, w = 1 + sorte(i + 5) * 2;
    b.add(box(o, x - w / 2, -14, z - w / 2, x + w / 2, -14 + h, z + w / 2), m("cn|predio" + (i % 3), { color: ["#1a1a34", "#22223e", "#16162a"][i % 3] }));
    if (sorte(i + 11) > 0.4) b.add(placa(o, x, -14 + h * 0.6, z + w / 2 + 0.03, w * 0.5, h * 0.35), brilho("cn|janq2", [1.6, 1.2, 0.6]));
  }
  return { glows: [{ pos: add(o, [-6, 10, -30]), s: 6, col: "rgba(230,235,255,0.5)" }],
    lugares: { telhado: add(o, [-0.4, 0.75, 0.2]), telhado2: add(o, [0.3, 0.75, 0.3]) },
    cameras: { costas: { pos: add(o, [0.4, 2.6, 5.6]), look: add(o, [-0.4, 1.4, -6]), fov: 50 }, lado: { pos: add(o, [3, 1.6, 1]), look: add(o, [-0.2, 1.2, 0]), fov: 44 } } };
};

/** plataforma de trem na neve à noite: plataforma com faixa amarela, trilhos com neve, cobertura com pilares, banco, poste */
export const plataformaNeve = (b: Add, m: Mat, o: V3): Montado => {
  b.add(box(o, -8, -0.1, -1.5, 8, 0.8, 3), m("cn|platneve", { map: chaoTex("#e8ecf8", "#c8cce8", [], 8) }));
  b.add(box(o, -8, 0.8, -1.5, 8, 0.812, -1.2), m("cn|faixaam", { color: "#f0c430" }));
  b.add(chao(o, 0, -6, 60, 12, -0.1), m("cn|neveChao", { color: "#d8dcf0" }));
  const ferro = m("cn|trilho", { color: "#4a4a52" });
  for (const z of [-3.2, -4.6]) b.add(box(o, -30, -0.08, z - 0.04, 30, 0.02, z + 0.04), ferro);
  b.add(placa(o, 0, 10, -32, 90, 34), brilho("cn|ceuneve", ceuTex("#1a1a4a", "#6a6ab0", "#ffe8c8", "rgba(200,200,240,0.4)", 13, 120), 1.0));
  for (let i = 0; i < 30; i++) arvore(b, m, o, -24 + i * 1.7 + sorte(i) * 1.2, -10 - sorte(i + 3) * 8, 4 + sorte(i + 5) * 3, ["#f4f6ff", "#3a5a6a", "#1a3040"], 60 + i, "#2a2028");
  const azul = m("cn|pilar", { color: "#3a4a6a" });
  for (const x of [-5, 0, 5]) b.add(box(o, x - 0.12, 0.8, 1.6, x + 0.12, 3.6, 1.84), azul);
  b.add(box(o, -7, 3.6, -0.6, 7, 3.75, 3), azul); b.add(box(o, -7, 3.75, -0.6, 7, 3.9, 3), m("cn|neveteto", { color: "#f4f6ff" }));
  banco(b, m, o, -2.5, 2.2, 0);
  const lamp = poste(b, m, o, 3.4, 0.2);
  raioDeLuz(b, o, [3.4, 3.4, 0.2], [3.0, 0.8, 0.6], 1.6, "#ffe0a8", 0.22);
  return { glows: [{ pos: lamp, s: 1.6, col: "rgba(255,220,160,0.8)" }, { pos: add(o, [-4, 8, -28]), s: 5, col: "rgba(255,230,200,0.4)" }],
    lugares: { beira: add(o, [0.4, 0.81, 0]), banco: add(o, [-2.5, 1.26, 2.1]), meio: add(o, [-0.6, 0.81, 0.8]) },
    cameras: { trilhos: { pos: add(o, [1.2, 1.7, -5.2]), look: add(o, [-0.4, 1.6, 1.5]), fov: 46 }, plataforma: { pos: add(o, [5.5, 2.0, 1.4]), look: add(o, [-1, 1.4, 0.2]), fov: 46 } } };
};

// ---------------- cenários das referências (dez/2026) ----------------
const recortes = new Map<string, THREE.Material>();
/** recorte pintado sem luz (céu, nuvem, silhueta): MeshBasic com alphaTest, sem contorno de tinta */
export const recorte = (key: string, t: THREE.Texture, k = 1) => {
  let m = recortes.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.3, color: new THREE.Color(k, k, k), side: THREE.DoubleSide, fog: false }); m.userData.noink = true; recortes.set(key, m); }
  return m;
};
/** nuvem cúmulo grande pintada: lóbulos brancos no alto, lilás/cinza na base, borda macia */
export const nuvemTex = (topo = "#ffffff", base = "#c8cce8", seed = 1) => tex(`nuvem|${topo}|${base}|${seed}`, 512, 512, (g, r) => {
  const L: [number, number, number][] = [];
  for (let i = 0; i < 26; i++) { const t = i / 25, x = 70 + t * 372 + (r() - 0.5) * 30, top = 420 - Math.sin(t * Math.PI) * (250 + r() * 70); L.push([x, top + 40 + r() * 40, 45 + r() * 45]); }
  for (let i = 0; i < 12; i++) L.push([90 + r() * 330, 400 + r() * 30, 40 + r() * 30]);
  // base primeiro (silhueta inteira), depois a parte iluminada de cada lóbulo puxada para cima: sem emenda de círculo
  g.fillStyle = base; for (const [x, y, rr] of L) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
  g.fillStyle = topo; for (const [x, y, rr] of L) { g.beginPath(); g.arc(x - rr * 0.12, y - rr * 0.22, rr * 0.86, 0, 7); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.6)"; for (const [x, y, rr] of L.slice(0, 26)) { g.beginPath(); g.arc(x - rr * 0.25, y - rr * 0.45, rr * 0.45, 0, 7); g.fill(); }
  g.globalCompositeOperation = "source-atop"; const sb = g.createLinearGradient(0, 200, 0, 470); sb.addColorStop(0, "rgba(0,0,0,0)"); sb.addColorStop(1, hexA(base, 0.85)); g.fillStyle = sb; g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.fillRect(0, 462, 512, 50);
});
const ceuDia = () => ceuTex("#2a7ad8", "#a8d8f4", "#ffffff", "rgba(255,255,255,0.6)", 21);
const nuvemGrande = (b: Add, o: V3, x: number, y: number, z: number, s: number, seed = 1) => b.add(placa(o, x, y, z, s, s), recorte("nuvem" + seed, nuvemTex("#ffffff", "#b8c4e8", seed)));
const agua2 = (cor: string, risco: string) => tex(`agua2|${cor}|${risco}`, 256, 256, (g, r) => { g.fillStyle = cor; g.fillRect(0, 0, 256, 256); g.strokeStyle = risco; g.lineWidth = 3; g.lineCap = "round"; for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 + r() * 20, y); g.stroke(); } }, 4, 8);

/** ponte de pedra em arco sobre um riacho, morros verdes, nuvem cúmulo (verão, calmo) */
export const ponteRiacho = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 12, -40, 100, 44), brilho("cn|ceudia", ceuDia(), 1.0));
  nuvemGrande(b, o, -4, 9, -36, 22, 2);
  b.add(chao(o, 0, -10, 60, 60), m("cn|grama", { map: chaoTex("#5aa040", "#3e8a30", ["#f4f0a0", "#f8f8f8"], 21) }));
  b.add(chao(o, 0, -8, 4, 40, 0.02), m("cn|riacho", { map: agua2("#3ab8c8", "rgba(220,250,255,0.7)") }));
  const pedra = m("cn|pedra", { map: tex("pedra", 256, 256, (g, r) => { g.fillStyle = "#6a6a62"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#3a3a36"; g.lineWidth = 4; for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 * 24; x < 256; x += 48) { g.fillStyle = `rgb(${110 + r() * 30},${108 + r() * 30},${96 + r() * 30})`; g.fillRect(x + 2, y + 2, 44, 28); g.strokeRect(x + 2, y + 2, 44, 28); } }, 3, 1) });
  // arco: anel de caixas em semicírculo + tabuleiro reto
  for (let i = 0; i < 14; i++) { const a = Math.PI * (i / 13), x = Math.cos(a) * 2.6, y = Math.sin(a) * 2.0; b.add(new THREE.BoxGeometry(0.9, 0.7, 2.2).rotateZ(a - Math.PI / 2).translate(o[0] + x, o[1] + y + 0.2, o[2] - 6), pedra); }
  b.add(box(o, -6, 2.3, -7.1, 6, 2.6, -4.9), pedra); for (const sd of [-1, 1]) b.add(box(o, sd * 6.3 - 1, 0, -7.1, sd * 6.3 + 1, 2.6, -4.9), pedra);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 9 + sorte(i) * 3; b.add(new THREE.SphereGeometry(8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.3, 0.45, 1).translate(o[0] + x, o[1], o[2] - 26 - sorte(i + 1) * 6), m("cn|morroverde", { color: "#4a9a48" })); }
  for (let i = 0; i < 10; i++) arvore(b, m, o, (sorte(i + 30) - 0.5) * 30, -12 - sorte(i + 40) * 12, 5 + sorte(i) * 2, ["#8ad060", "#4a9a40", "#2a6a30"], 80 + i);
  for (let i = 0; i < 20; i++) b.add(new THREE.SphereGeometry(0.2 + sorte(i) * 0.25, 8, 6).scale(1.4, 0.6, 1).translate(o[0] + (sorte(i + 5) > 0.5 ? 1 : -1) * (2 + sorte(i + 6) * 0.6), o[1] + 0.05, o[2] + 2 - sorte(i + 7) * 14), m("cn|seixo", { color: "#8a7a6a" }));
  return { glows: [], lugares: { ponte: add(o, [0.3, 2.6, -6]), margem: add(o, [3.2, 0, -1]), margem2: add(o, [-3.2, 0, -2]) },
    cameras: { riacho: { pos: add(o, [0.4, 1.0, 5]), look: add(o, [0, 2.6, -8]), fov: 50 }, margem: { pos: add(o, [5.5, 1.5, 2]), look: add(o, [2.6, 1.2, -2]), fov: 44 } } };
};

/** trem à noite por dentro: bancos azuis compridos, barras, janelas com cidade e lua; luz fria do teto */
export const tremNoite = (b: Add, m: Mat, o: V3): Montado => {
  const parede = m("cn|tremint", { color: "#2a3a5a" }), banco2 = m("cn|tremassento", { color: "#2a4a8a" }), metal = m("cn|barra", { color: "#9aa4b4" });
  b.add(chao(o, 0, -6, 3, 20), m("cn|tremchao", { color: "#3a4256" }));
  b.add(box(o, -1.5, 2.3, -16, 1.5, 2.4, 4), parede);
  for (const sd of [-1, 1]) {
    b.add(box(o, sd * 1.5, 0, -16, sd * 1.6, 0.9, 4), parede); b.add(box(o, sd * 1.5, 1.9, -16, sd * 1.6, 2.3, 4), parede);
    b.add(placa(o, sd * 1.56, 1.4, -6, 20, 1.0, -sd * Math.PI / 2), brilho("cn|tremcidade", janelaTex("cidade"), 1.0));
    b.add(box(o, sd * 1.5 - (sd > 0 ? 0.5 : 0), 0, -16, sd * 1.5 + (sd < 0 ? 0.5 : 0), 0.45, 4), banco2);
    b.add(box(o, sd * 1.5 - (sd > 0 ? 0.12 : 0), 0.45, -16, sd * 1.5 + (sd < 0 ? 0.12 : 0), 0.9, 4), banco2);
    b.add(cyl(o, sd * 0.9, 1.95, -6, 0.02, 0.02, 0.02), metal);
    b.add(new THREE.CylinderGeometry(0.025, 0.025, 20, 6).rotateX(Math.PI / 2).translate(o[0] + sd * 0.8, o[1] + 2.05, o[2] - 6), metal);
  }
  for (let z = 2; z > -16; z -= 3.2) b.add(cyl(o, 0.8, 0, z, 0.025, 0.025, 2.3, 6), metal);
  const glows: Glow[] = [];
  for (let z = 2; z > -16; z -= 2.5) { b.add(box(o, -0.3, 2.28, z - 0.6, 0.3, 2.3, z + 0.6), brilho("cn|tremluz", [1.6, 1.8, 2.0])); glows.push({ pos: add(o, [0, 2.2, z]), s: 1.0, col: "rgba(200,230,255,0.45)" }); }
  return { glows, lugares: { banco: add(o, [-0.95, 0.45, -1.6]), banco2: add(o, [-0.95, 0.45, -2.3]), corredor: add(o, [0.2, 0, -3]) },
    cameras: { corredor: { pos: add(o, [0.4, 1.5, 3.2]), look: add(o, [-0.2, 1.1, -8]), fov: 50 }, janela: { pos: add(o, [0.9, 1.1, -0.2]), look: add(o, [-1.5, 1.1, -1.6]), fov: 46 } } };
};

/** poste e banco junto a um muro de tijolos à noite: cone de luz quente no muro (solidão, espera) */
export const posteBanco = (b: Add, m: Mat, o: V3): Montado => {
  b.add(box(o, -8, 0, -2.2, 8, 5, -2), m("cn|tijolo", { map: tex("tijolo", 256, 256, (g, r) => { g.fillStyle = "#2a3a2a"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = ((y / 16) % 2) * 16; x < 256; x += 32) { g.fillStyle = `rgb(${50 + r() * 16},${66 + r() * 16},${50 + r() * 14})`; g.fillRect(x + 1, y + 1, 30, 14); } }, 6, 4) }));
  b.add(chao(o, 0, 0, 20, 8), m("cn|calcada2", { map: azulejo("calc2", "#3a3e3a", "#33362f", 10) }));
  b.add(box(o, -8, 0, 1.2, 8, 0.12, 1.5), m("cn|meiofio", { color: "#4a4e48" }));
  banco(b, m, o, 0.6, -1.5, 0);
  const lamp = poste(b, m, o, -1.3, -1.6);
  raioDeLuz(b, o, [-1.3, 3.3, -1.6], [-0.4, 0, -1.2], 3.2, "#ffd890", 0.28);
  return { glows: [{ pos: lamp, s: 1.6, col: "rgba(255,215,140,0.9)" }, { pos: add(o, [-0.6, 2.0, -1.95]), s: 4.5, col: "rgba(255,200,120,0.22)" }],
    lugares: { banco: add(o, [0.4, 0.48, -1.45]), banco2: add(o, [1.0, 0.48, -1.45]), poste: add(o, [-0.6, 0, -0.6]) },
    cameras: { frente: { pos: add(o, [0.2, 1.5, 4.5]), look: add(o, [0, 1.6, -2]), fov: 50 }, perto: { pos: add(o, [1.6, 1.1, 1.2]), look: add(o, [0.4, 1.0, -1.5]), fov: 44 } } };
};

/** árvore grande com balanço de corda, gramado e mar ao fundo com nuvem (lembrança, infância, verão) */
export const balancoMar = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 12, -40, 100, 44), brilho("cn|ceudia", ceuDia(), 1.0));
  nuvemGrande(b, o, 5, 8, -36, 20, 3);
  b.add(chao(o, 0, -18, 80, 30, 0.0), m("cn|mar", { map: agua2("#2a9ab8", "rgba(230,250,255,0.6)") }));
  b.add(new THREE.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.18, 1).translate(o[0], o[1] - 0.2, o[2] - 1), m("cn|gramamar", { map: chaoTex("#6ab040", "#4a8a30", ["#ffe0f0", "#ffffff", "#ffe880"], 22) }));
  const tronco = m("cn|troncogr", { color: "#6a4a3a" });
  b.add(cyl(o, 2.6, 0, -2, 0.55, 0.35, 4.6, 12), tronco);
  b.add(new THREE.CylinderGeometry(0.16, 0.3, 4.2, 8).rotateZ(1.25).translate(o[0] + 0.7, o[1] + 4.0, o[2] - 2), tronco);
  const copa = folhagem("copagrande", copaTex(["#9ad860", "#5aa040", "#2a6a30"], 31, false));
  for (const [x, y, z, s2] of [[1.5, 5.4, -2, 6.5], [-0.8, 5.0, -2.3, 5], [3.4, 6.0, -2.4, 5.5], [0.8, 6.4, -1.5, 5]] as [number, number, number, number][]) {
    for (const giro of [0, Math.PI / 2]) b.add(new THREE.PlaneGeometry(s2, s2 * 0.8).rotateY(giro + 0.3).translate(o[0] + x, o[1] + y, o[2] + z), copa);
  }
  const corda = m("cn|corda", { color: "#c8a878" });
  for (const x of [-0.5, 0.3]) b.add(cyl(o, x, 1.0, -2, 0.015, 0.015, 3.0, 4), corda);
  b.add(box(o, -0.65, 0.95, -2.15, 0.45, 1.02, -1.85), m("cn|assentobal", { color: "#8a5a3a" }));
  return { glows: [], lugares: { balanco: add(o, [-0.1, 1.02, -2.0]), gramado: add(o, [-1.2, 0, 0.6]), tronco: add(o, [1.6, 0, -1.4]) },
    cameras: { frente: { pos: add(o, [-0.6, 1.5, 4.5]), look: add(o, [0.4, 2.2, -3]), fov: 52 }, mar: { pos: add(o, [2.5, 1.3, 2]), look: add(o, [-1, 1.4, -10]), fov: 46 } } };
};

/** escada subindo um barranco gramado, postes com fios e um cúmulo gigante no céu (verão, decisão, caminho) */
export const escadaNuvem = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 14, -40, 100, 50), brilho("cn|ceudia", ceuDia(), 1.0));
  nuvemGrande(b, o, -2, 14, -34, 30, 4);
  const concreto = m("cn|degrau", { color: "#9a968a" }), metal = m("cn|metal2", { color: "#c8ccd4" });
  for (let i = 0; i < 16; i++) b.add(box(o, -0.9, 0, -i * 0.38 - 0.38, 0.9, (i + 1) * 0.2, -i * 0.38), concreto);
  for (const sd of [-1, 1]) b.add(new THREE.BoxGeometry(14, 0.1, 6.2).rotateX(0.48).translate(o[0] + sd * 7.9, o[1] + 1.4, o[2] - 3), m("cn|barranco", { map: chaoTex("#5a9a3a", "#3a7a28", ["#e8f0a0"], 23) }));
  b.add(chao(o, 0, -12, 40, 10, 3.2), m("cn|topo", { map: chaoTex("#5a9a3a", "#3a7a28", [], 24) }));
  for (const x of [-1.0, 1.0]) { b.add(cyl(o, x, 0, -0.2, 0.025, 0.025, 1.0, 6), metal); b.add(new THREE.CylinderGeometry(0.025, 0.025, 6.8, 6).rotateX(-1.08).translate(o[0] + x, o[1] + 2.4, o[2] - 3.1), metal); }
  const poste2 = m("cn|postecinza", { color: "#8a8a84" });
  for (const [x, z] of [[2.6, -7], [-3.4, -9]] as [number, number][]) { b.add(cyl(o, x, 3.2, z, 0.1, 0.08, 7, 8), poste2); b.add(box(o, x - 0.8, 9.4, z - 0.05, x + 0.8, 9.5, z + 0.05), poste2); }
  for (const dy of [9.4, 9.0]) b.add(new THREE.CylinderGeometry(0.01, 0.01, 7, 4).rotateZ(Math.PI / 2 - 0.1).rotateY(0.35).translate(o[0] - 0.4, o[1] + dy - 0.6, o[2] - 8), m("cn|fio", { color: "#2a2a30" }));
  return { glows: [], lugares: { base: add(o, [0.2, 0, 0.8]), meio: add(o, [0, 1.6, -2.8]), topo: add(o, [0.1, 3.2, -7]) },
    cameras: { baixo: { pos: add(o, [0.3, 0.6, 4.5]), look: add(o, [0, 4.5, -8]), fov: 54 }, topo: { pos: add(o, [0.5, 4.6, -10.5]), look: add(o, [0, 2.4, -3]), fov: 46 } } };
};

/** píer de madeira num lago com névoa, árvores secas e banco (luto, saudade, silêncio) */
export const pierNevoa = (b: Add, m: Mat, o: V3): Montado => {
  b.add(placa(o, 0, 10, -36, 90, 40), brilho("cn|ceunevoa", ceuTex("#8a9098", "#c8ccd0", "#e8eaec", "rgba(240,240,240,0.5)", 25), 1.0));
  b.add(chao(o, 0, -14, 80, 40, -0.4), m("cn|lago", { map: agua2("#5a6470", "rgba(200,210,220,0.35)") }));
  const tabua = m("cn|pier", { map: tabuas("pier", "#5a4a3e") });
  b.add(box(o, -1.4, -0.05, -8, 1.4, 0.05, 3), tabua);
  for (let z = 3; z > -8; z -= 2) for (const sd of [-1, 1]) b.add(cyl(o, sd * 1.35, -0.6, z, 0.09, 0.09, 0.75, 8), m("cn|estaca", { color: "#3a3028" }));
  banco(b, m, o, -0.6, -6.2, Math.PI);
  const seca = m("cn|arvoreseca", { color: "#3a3a40" });
  for (let i = 0; i < 16; i++) {
    const x = (sorte(i + 70) - 0.5) * 50, z = -14 - sorte(i + 71) * 14, h = 6 + sorte(i + 72) * 4;
    if (Math.abs(x) < 4) continue;
    b.add(cyl(o, x, -0.4, z, 0.2, 0.08, h, 6), seca);
    for (let k = 0; k < 4; k++) b.add(new THREE.CylinderGeometry(0.02, 0.06, h * 0.35, 4).translate(0, h * 0.17, 0).rotateZ((k % 2 ? 1 : -1) * (0.5 + sorte(i * 4 + k) * 0.4)).translate(o[0] + x, o[1] + h * (0.4 + k * 0.12), o[2] + z), seca);
  }
  for (let i = 0; i < 4; i++) b.add(placa(o, (i - 1.5) * 18, 1.2 + i * 0.5, -10 - i * 5, 30, 4), recorte("nevoa" + i, tex("nevoa", 256, 64, (g) => { const gr = g.createRadialGradient(128, 32, 4, 128, 32, 128); gr.addColorStop(0, "rgba(220,224,228,0.85)"); gr.addColorStop(1, "rgba(220,224,228,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); })));
  return { glows: [], lugares: { ponta: add(o, [0.2, 0.05, -5.2]), banco: add(o, [-0.6, 0.5, -6.1]), meio: add(o, [0.1, 0.05, -1]) },
    cameras: { pier: { pos: add(o, [0.3, 1.5, 4]), look: add(o, [0, 1.0, -8]), fov: 48 }, lado: { pos: add(o, [3.5, 1.2, -3]), look: add(o, [-0.2, 0.9, -6]), fov: 44 } } };
};

/** luz do boneco por cenário: tinta (cor do ambiente no personagem), força da tinta, céu/chão da hemisférica e
 *  intensidade. Use materialBoneco(tex, LUZ_CENARIO[nome].cor, .forca) e HemisphereLight(ceu, chao, intensidade). */
export const LUZ_CENARIO: Record<string, { cor: string; forca: number; ceu: string; chao: string; intensidade: number; rim?: string }> = {
  quarto: { cor: "#9a8aff", forca: 0.25, ceu: "#b8b0ff", chao: "#40304a", intensidade: 0.9, rim: "#ffc890" },
  carro: { cor: "#ff8a70", forca: 0.25, ceu: "#c8b0d0", chao: "#201828", intensidade: 0.8, rim: "#ff7060" },
  piscina: { cor: "#80e0ff", forca: 0.3, ceu: "#a0e0ff", chao: "#203048", intensidade: 0.9, rim: "#7ae0ff" },
  ruaNeon: { cor: "#ff70d0", forca: 0.3, ceu: "#d080ff", chao: "#201030", intensidade: 0.9, rim: "#4ad8ff" },
  teatro: { cor: "#ffb080", forca: 0.25, ceu: "#ffc0a0", chao: "#300a10", intensidade: 0.8, rim: "#fff0c0" },
  cozinha: { cor: "#fff0d8", forca: 0.1, ceu: "#fff4e0", chao: "#a89a84", intensidade: 1.6 },
  estacao: { cor: "#d8e8ff", forca: 0.15, ceu: "#e0ecff", chao: "#3a3a40", intensidade: 1.1 },
  aviao: { cor: "#ffd8a0", forca: 0.2, ceu: "#e8e0ff", chao: "#3a3a4a", intensidade: 1.2 },
  praia: { cor: "#ffb070", forca: 0.3, ceu: "#7090ff", chao: "#3a2a20", intensidade: 0.9, rim: "#ffa050" },
  terraco: { cor: "#a0a8ff", forca: 0.25, ceu: "#a8b0ff", chao: "#1a1a30", intensidade: 0.9, rim: "#ffd080" },
  pontoOnibus: { cor: "#90b0d8", forca: 0.25, ceu: "#a0b8d8", chao: "#1a1e28", intensidade: 0.9, rim: "#ffd090" },
  festa: { cor: "#ff90d0", forca: 0.25, ceu: "#ffb0e0", chao: "#2a1a3a", intensidade: 1.0, rim: "#4ad8ff" },
  parqueOutono: { cor: "#ffc870", forca: 0.3, ceu: "#ffd890", chao: "#6a4a20", intensidade: 1.3, rim: "#fff0b0" },
  campoFlores: { cor: "#7090ff", forca: 0.4, ceu: "#a0c0ff", chao: "#101838", intensidade: 1.0, rim: "#c8dcff" },
  bosquePorDoSol: { cor: "#ff9a50", forca: 0.4, ceu: "#ffb070", chao: "#2a1410", intensidade: 1.2, rim: "#ffd080" },
  quartoManha: { cor: "#fff0d0", forca: 0.15, ceu: "#fff4e0", chao: "#a08a70", intensidade: 1.5, rim: "#fff8e0" },
  cafeChuva: { cor: "#ffc890", forca: 0.25, ceu: "#d8c8b0", chao: "#2a2018", intensidade: 1.0, rim: "#ffd8a0" },
  telhadoEstrelas: { cor: "#7a80d8", forca: 0.4, ceu: "#8a90e0", chao: "#141430", intensidade: 0.8, rim: "#e8ecff" },
  plataformaNeve: { cor: "#b0b8f0", forca: 0.3, ceu: "#c8d0ff", chao: "#3a3a6a", intensidade: 1.0, rim: "#ffe0a8" },
  ponteRiacho: { cor: "#ffffff", forca: 0.05, ceu: "#c8e8ff", chao: "#4a8a40", intensidade: 1.7, rim: "#fffbe8" },
  tremNoite: { cor: "#90b0ff", forca: 0.35, ceu: "#c0d8ff", chao: "#1a2238", intensidade: 0.9, rim: "#e0f0ff" },
  posteBanco: { cor: "#ffd890", forca: 0.4, ceu: "#c8c090", chao: "#101410", intensidade: 0.7, rim: "#ffd890" },
  balancoMar: { cor: "#ffffff", forca: 0.05, ceu: "#c8e8ff", chao: "#4a8a40", intensidade: 1.7, rim: "#fffbe8" },
  escadaNuvem: { cor: "#fff8e8", forca: 0.08, ceu: "#c8e8ff", chao: "#4a7a40", intensidade: 1.7, rim: "#ffffff" },
  pierNevoa: { cor: "#a8b0b8", forca: 0.4, ceu: "#c8ccd0", chao: "#3a3e44", intensidade: 1.1 },
};

export const CENARIOS = { quarto, carro, piscina, ruaNeon, teatro, cozinha, estacao, aviao, praia, terraco, pontoOnibus, festa, parqueOutono, campoFlores, bosquePorDoSol,
  quartoManha, cafeChuva, telhadoEstrelas, plataformaNeve, ponteRiacho, tremNoite, posteBanco, balancoMar, escadaNuvem, pierNevoa };

// peças para os cenários de kitcidade.ts (mesmo estilo, mesmas regras)
export { box, cyl, placa, chao, add, sorte, hexA, banco, poste, tabuas, azulejo, xadrez as xadrezTex, nuvemGrande, ceuDia, agua2 };

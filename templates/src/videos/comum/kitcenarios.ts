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

export type V3 = [number, number, number];
export type Add = { add(geo: THREE.BufferGeometry, mat: THREE.Material): void };
/** material do mundo (no world.ts: (k, p) => lam(k, () => p)); o kit nunca cria Lambert próprio, para manter o toon */
export type Mat = (key: string, p: { color?: string; map?: THREE.Texture; side?: THREE.Side }) => THREE.Material;
export type Glow = { pos: V3; s: number; col: string };
export type Montado = { glows: Glow[]; lugares: Record<string, V3>; cameras: Record<string, { pos: V3; look: V3; fov: number }> };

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
    m = c instanceof THREE.Texture ? new THREE.MeshBasicMaterial({ map: c, color: new THREE.Color(k, k, k), side: THREE.DoubleSide })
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
export const ceuTex = (topo: string, base: string, sol = "#fff2c8", nuvem = "rgba(255,240,220,0.55)", seed = 1) => tex(`ceu|${topo}|${base}|${sol}|${seed}`, 1024, 1024, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, topo); gr.addColorStop(1, base); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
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

export const CENARIOS = { quarto, carro, piscina, ruaNeon, teatro, cozinha, estacao, aviao, praia, terraco, pontoOnibus, festa, parqueOutono, campoFlores, bosquePorDoSol };

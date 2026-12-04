// Uma cor por cena + clima/partículas em toda cena (referência: carro vermelho, piscina ciano, neon roxo, teatro
// vermelho; neve, bolhas, luzinhas, chuva na janela).
// PALETAS: escolha uma por momento da história; duas cenas seguidas nunca com a mesma (confira com conferePaletas).
// particulas(): devolve cards de efeito no formato FxPlace do cast.ts ({ key, cw, ch, draw, x, y, z, w, h, soft?, rot?, op? }).
//   No stage(): for (const f of particulas("neve", t, AREA)) out.fx.push(f as FxPlace);
type G = CanvasRenderingContext2D;
type P = { g: G };

export type Paleta = {
  /** céu / fundo: topo e base */
  ceu: [string, string];
  /** luz principal (janela, poste, holofote) */
  luz: string;
  /** sombra azulada/roxa */
  sombra: string;
  /** cor de destaque da cena (objeto principal, barra da capa, banner) */
  destaque: string;
  /** luz do World: "day" | "golden" (grade.ts) */
  grade: "day" | "golden";
  uso: string;
};
export const PALETAS: Record<string, Paleta> = {
  noite_azul: { ceu: ["#0e1430", "#2a3a6a"], luz: "#ffd9a0", sombra: "#1a1f44", destaque: "#ffcf5a", grade: "day", uso: "quarto, rua de noite, solidão" },
  neon_roxo: { ceu: ["#1a0f3a", "#4a2a7a"], luz: "#ff6ad5", sombra: "#22134a", destaque: "#6af0ff", grade: "day", uso: "cidade grande, Tóquio, festa" },
  piscina_ciano: { ceu: ["#0c1a3a", "#1a3a6a"], luz: "#7ff0ff", sombra: "#0a3a5a", destaque: "#2fd0f0", grade: "day", uso: "água, mergulho, calma" },
  teatro_vermelho: { ceu: ["#2a0a10", "#6a121e"], luz: "#fff0c8", sombra: "#3a0812", destaque: "#e0263a", grade: "golden", uso: "palco, estreia, clímax" },
  carro_noite: { ceu: ["#0a0a1a", "#2a1a3a"], luz: "#ffb070", sombra: "#1a0a1a", destaque: "#d6283a", grade: "golden", uso: "estrada, pressa, decisão" },
  amanhecer_rosa: { ceu: ["#f0a8b8", "#7a8ad0"], luz: "#ffe0c0", sombra: "#6a5a9a", destaque: "#ff8a6a", grade: "golden", uso: "manhã seguinte, recomeço" },
  tarde_dourada: { ceu: ["#ffb85a", "#f0d8a0"], luz: "#fff0c0", sombra: "#8a5a3a", destaque: "#ff7a3a", grade: "golden", uso: "lembrança, saudade boa" },
  cozinha_creme: { ceu: ["#f4ead8", "#e8dcc4"], luz: "#ffffff", sombra: "#a89a84", destaque: "#3aa65a", grade: "day", uso: "casa, rotina, humor" },
  neve_lilas: { ceu: ["#2a2450", "#8a7ab8"], luz: "#fff4e0", sombra: "#4a4278", destaque: "#e83a4a", grade: "day", uso: "inverno, frio, espera" },
};
/** avisa quando duas cenas seguidas usam a mesma paleta */
export const conferePaletas = (cenas: string[]) => {
  const ruins: number[] = [];
  for (let i = 1; i < cenas.length; i++) if (cenas[i] === cenas[i - 1]) ruins.push(i);
  return ruins;
};

// ---------------- partículas ----------------
/** folha de bordo pintada (5 pontas), degradê de duas cores, contorno de tinta e nervura */
export const folha = (g: G, cx: number, cy: number, r: number, a: string, b: string) => {
  g.save(); g.translate(cx, cy); g.beginPath();
  for (let i = 0; i <= 20; i++) { const ang = -Math.PI / 2 + (i / 20) * Math.PI * 2, k = i % 4 === 0 ? 1 : i % 2 === 0 ? 0.62 : 0.78; const rr = r * k * (i % 4 === 0 && (i === 8 || i === 12) ? 0.8 : 1); g.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr * 0.92); }
  g.closePath(); const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, a); gr.addColorStop(1, b);
  g.fillStyle = gr; g.fill(); g.strokeStyle = "#5a2a1a"; g.lineWidth = r * 0.08; g.stroke();
  g.strokeStyle = "rgba(90,42,26,0.6)"; g.lineWidth = r * 0.05; g.beginPath(); g.moveTo(0, r * 0.9); g.lineTo(0, -r * 0.7); g.moveTo(0, 0); g.lineTo(-r * 0.6, -r * 0.3); g.moveTo(0, 0); g.lineTo(r * 0.6, -r * 0.3); g.stroke();
  g.restore();
};
export type Tipo = "neve" | "chuva" | "bolhas" | "luzinhas" | "poeira" | "petalas" | "notas" | "folhas" | "vagalumes";
export type Area = { x: [number, number]; y: [number, number]; z: [number, number] };
type Card = { key: string; cw: number; ch: number; draw: (p: P) => void; x: number; y: number; z: number; w: number; h: number; soft?: boolean; rot?: number; op?: number };

const hh = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const fr = (v: number) => v - Math.floor(v);
const reset = (g: G) => g.setTransform(1, 0, 0, 1, 0, 0);
const DRAW: Record<Tipo, { cw: number; ch: number; soft: boolean; draw: (p: P) => void }> = {
  neve: { cw: 64, ch: 64, soft: false, draw: ({ g }) => { reset(g); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); } },
  chuva: { cw: 32, ch: 128, soft: true, draw: ({ g }) => { reset(g); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(200,220,255,0)"); gr.addColorStop(1, "rgba(200,220,255,0.8)"); g.fillStyle = gr; g.fillRect(13, 0, 6, 128); } },
  bolhas: { cw: 64, ch: 64, soft: true, draw: ({ g }) => { reset(g); g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke(); g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.arc(24, 22, 6, 0, 7); g.fill(); } },
  luzinhas: { cw: 128, ch: 128, soft: true, draw: ({ g }) => { reset(g); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,236,190,1)"); gr.addColorStop(0.25, "rgba(255,220,160,0.8)"); gr.addColorStop(1, "rgba(255,200,140,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } },
  poeira: { cw: 64, ch: 64, soft: true, draw: ({ g }) => { reset(g); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,250,230,0.9)"); gr.addColorStop(1, "rgba(255,250,230,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } },
  petalas: { cw: 64, ch: 64, soft: false, draw: ({ g }) => { reset(g); g.fillStyle = "#f4a0b8"; g.strokeStyle = "#241726"; g.lineWidth = 4; g.beginPath(); g.ellipse(32, 32, 24, 13, 0.4, 0, 7); g.fill(); g.stroke(); } },
  folhas: { cw: 96, ch: 96, soft: false, draw: ({ g }) => { reset(g); folha(g, 48, 48, 40, "#f0a030", "#e0602a"); } },
  vagalumes: { cw: 64, ch: 64, soft: true, draw: ({ g }) => { reset(g); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,200,1)"); gr.addColorStop(0.2, "rgba(230,255,140,0.9)"); gr.addColorStop(1, "rgba(200,255,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } },
  notas: { cw: 96, ch: 96, soft: false, draw: ({ g }) => { reset(g); g.fillStyle = "#fff1d6"; g.strokeStyle = "#241726"; g.lineWidth = 5; g.beginPath(); g.ellipse(34, 70, 16, 12, -0.4, 0, 7); g.fill(); g.stroke(); g.fillRect(46, 16, 7, 54); g.strokeRect(46, 16, 7, 54); } },
};
/** tamanho (m) e velocidade (m/s) por tipo */
const MOV: Record<Tipo, { s: number; vy: number; drift: number }> = {
  neve: { s: 0.05, vy: -0.45, drift: 0.15 }, chuva: { s: 0.12, vy: -6, drift: 0 }, bolhas: { s: 0.07, vy: 0.5, drift: 0.06 },
  luzinhas: { s: 0.35, vy: 0, drift: 0 }, poeira: { s: 0.06, vy: 0.04, drift: 0.05 }, petalas: { s: 0.08, vy: -0.35, drift: 0.3 },
  notas: { s: 0.2, vy: 0.35, drift: 0.1 }, folhas: { s: 0.12, vy: -0.4, drift: 0.45 }, vagalumes: { s: 0.08, vy: 0.05, drift: 0.25 },
};
/** n partículas do tipo dentro da área, no tempo t (s). Determinístico por índice: o mesmo quadro sempre sai igual. */
export const particulas = (tipo: Tipo, t: number, a: Area, n = 60, seed = 1): Card[] => {
  const D = DRAW[tipo], M = MOV[tipo], H = a.y[1] - a.y[0], out: Card[] = [];
  for (let i = 0; i < n; i++) {
    const r1 = hh(i, seed), r2 = hh(i, seed + 1), r3 = hh(i, seed + 2), sc = 0.6 + 0.8 * hh(i, seed + 3);
    const x = a.x[0] + (a.x[1] - a.x[0]) * r1 + M.drift * Math.sin(t * (0.8 + r3) + i);
    const z = a.z[0] + (a.z[1] - a.z[0]) * r2;
    const y = M.vy === 0 ? a.y[0] + H * r3 : a.y[0] + H * fr(r3 + (t * M.vy * sc) / H);
    let op: number | undefined;
    if (tipo === "luzinhas") op = Math.round((0.55 + 0.45 * Math.sin(t * (1.5 + 2 * r1) + i * 2.1)) * 8) / 8; // pisca
    if (tipo === "notas") op = Math.round(Math.min(1, 4 * fr(r3 + (t * M.vy * sc) / H), 4 * (1 - fr(r3 + (t * M.vy * sc) / H))) * 8) / 8;
    out.push({ key: `fx|${tipo}`, cw: D.cw, ch: D.ch, draw: D.draw, x, y, z, w: M.s * sc, h: M.s * sc * (D.ch / D.cw), soft: D.soft,
      rot: tipo === "petalas" || tipo === "folhas" ? t * (1.2 + r2) + i : undefined, op: tipo === "vagalumes" ? Math.round((0.3 + 0.7 * Math.abs(Math.sin(t * (0.9 + r1) + i))) * 8) / 8 : op });
  }
  return out;
};

// ---------------- luz e clima que mudam com a emoção ----------------
const hexMix = (a: string, b: string, k: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k).toString(16).padStart(2, "0");
  return `#${c(16)}${c(8)}${c(0)}`;
};
const suave = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
/**
 * Paleta no tempo t: muda de uma para a outra em `dur` s quando a história vira.
 * Ex.: quarto azul e sozinho, às 14.2 s ele decide ir e a luz esquenta:
 *   paletaNoTempo(t, [{ t: 0, p: "noite_azul" }, { t: 14.2, p: "tarde_dourada" }])
 * Use ceu/luz/sombra no world.ts (céu, cor da luz principal, hemisfério) e destaque em banner/etiqueta.
 */
export const paletaNoTempo = (t: number, chaves: { t: number; p: keyof typeof PALETAS }[], dur = 1.2): Paleta => {
  let i = 0; while (i + 1 < chaves.length && t >= chaves[i + 1].t) i++;
  const a = PALETAS[chaves[Math.max(0, i - 1)].p], b = PALETAS[chaves[i].p], k = i === 0 ? 1 : suave((t - chaves[i].t) / dur);
  return { ceu: [hexMix(a.ceu[0], b.ceu[0], k), hexMix(a.ceu[1], b.ceu[1], k)], luz: hexMix(a.luz, b.luz, k), sombra: hexMix(a.sombra, b.sombra, k),
    destaque: hexMix(a.destaque, b.destaque, k), grade: k < 0.5 ? a.grade : b.grade, uso: b.uso };
};
/**
 * Clima que acompanha o sentimento: quantidade de partículas no tempo (interpola entre chaves) e velocidade.
 * Ex.: chuva forte enquanto estão longe, para quando se encontram (21 s):
 *   const c = climaNoTempo(t, [{ t: 0, n: 120 }, { t: 21, n: 0 }]);  particulas("chuva", c.tempo, AREA, c.n)
 * `lento` < 1 desacelera tudo (neve em câmera lenta no clímax): passe c.tempo no lugar de t.
 */
export const climaNoTempo = (t: number, chaves: { t: number; n: number; lento?: number }[], dur = 1.5) => {
  let i = 0; while (i + 1 < chaves.length && t >= chaves[i + 1].t) i++;
  const a = chaves[Math.max(0, i - 1)], b = chaves[i], k = i === 0 ? 1 : suave((t - b.t) / dur);
  const n = Math.round(a.n + (b.n - a.n) * k);
  // tempo "elástico": integra a velocidade das chaves já passadas para a partícula não pular quando desacelera
  let tempo = 0, last = 0, vel = chaves[0].lento ?? 1;
  for (const c of chaves.slice(1)) { if (t < c.t) break; tempo += (c.t - last) * vel; last = c.t; vel = c.lento ?? 1; }
  tempo += (t - last) * vel;
  return { n, tempo };
};

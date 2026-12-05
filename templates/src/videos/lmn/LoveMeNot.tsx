// "Love Me Not" (Ravyn Lenae, 2024): Lia arranca pétalas (bem-me-quer, mal-me-quer), jura que não precisa do Theo e
// solta a mão dele; ele vai embora e a falta chega; no fone, a música; fatos (batida guardada ~10 anos pelo DJ Dahi,
// refrão na voz do Anderson .Paak, mashup com "Losing You" no TikTok, top 5 na Billboard); ela quer ir e quer ficar;
// clímax: mãos dadas sob a cerejeira (narração para, música sobe); fim em eco: sobra uma pétala e ela não arranca.
// Feito com o kit vivo (comum/CenaViva): uma cena do kit por trecho, troca de lugar por pincelada/folha, closes de
// objeto (margarida, celular) desenhados em canvas no traço do canal. Narração: public/love-me-not/narracao.mp3
// (66,6 s), cortada em SPLIT e retomada PAUSE s depois (clímax). Legendas: public/love-me-not/texto.json (fora do git).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, FrontOpts, Expr, vida } from "../comum/toon";
import * as THREE from "three";
import { LUZ_TODOS, TODOS_CENARIOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3, Mat, Montado } from "../comum/kitcenarios";
import { fasePasso, chaves, ventoAtrasado } from "../comum/animacao";
import { celular, chat, tocando } from "../comum/telas";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 57.95, PAUSE = 4.0, FIM_NARRACAO = 66.6;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const LMN_FRAMES = Math.round((FIM_NARRACAO + PAUSE + 1.8) * FPS);
const TOTAL_S = LMN_FRAMES / FPS;

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const em = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, p[1], p[2] + dz];
/** no chão na frente de um lugar (o lugar "banco" vem na altura do assento) */
const pe = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, 0, p[2] + dz];
/** câmera mirando a cabeça de quem está em `p` (sola): dist = distância, lado = deslocamento x, h = altura do olho */
const mira = (p: V3, dist: number, lado = 0, h = 0.95, alvoH = 0.85, fov = 40): CamK => ({ pos: [p[0] + lado, p[1] + h, p[2] + dist], look: [p[0], p[1] + alvoH, p[2]], fov });
/** empurra a câmera k (0..1 do tempo da cena) em direção ao alvo */
const empurra = (c: CamK, u: number, k = 0.12): CamK => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k * u, c.pos[1] + (c.look[1] - c.pos[1]) * k * u, c.pos[2] + (c.look[2] - c.pos[2]) * k * u] });
/** expressões que trocam com as legendas: [[t, expr], ...] (t em s da cena) */
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };

type Close = "flor6" | "flor1" | "celular" | "tiktok";
type Cena = {
  a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number, d: number, l: Record<string, V3>) => CamK;
  close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir";
};

// ---------------- elenco por cena ----------------
const L = (nome: NomeCenario) => nome;
const T = (n: number) => nt(n); // tempos da narração -> vídeo

const CENAS: Cena[] = [
  { // 1. close: a margarida, uma pétala caindo (mal-me-quer)
    a: 0, nome: L("campoPorDoSol"), close: "flor6", elenco: [], cam: (t) => ({ pos: [0.3, 1.2, 6 - t * 0.1], look: [0, 2.2, -20], fov: 50 }),
  },
  { // 2. campo no pôr do sol: ela de braços cruzados jura que não precisa dele; ele vem chegando
    a: T(3.78), nome: L("bosquePorDoSol"), canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "emburrado"], [1.4, "annoyed"], [3.1, "feliz"], [4.7, "smile_closed"]]), maos: t < 3.1 ? "cruzados" : "peito", vento: 0.25, headTilt: chaves(t, [[0, 0], [3.1, -6]]) }), onde: (_, l) => em(l.meio, -0.35, 1.4) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: t < 2.6 ? "anda" : "stand", phase: fasePasso(t, 1.6, 8, 0), expr: ex(t, [[0, "smile_closed"], [3.1, "olhosGrandes"], [4.7, "smile"]]), maos: t > 2.6 ? "bolso" : undefined, vento: ventoAtrasado((tt) => Math.min(tt, 2.6) * 0.7, t, 0.1) }),
        onde: (t, l) => em(l.meio, 2.2 - Math.min(t, 2.6) * 0.62, 1.3) },
    ],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0.12, 1.35), 4.0, 0.1, 1.45, 0.7, 44), t / d, 0.12),
  },
  { // 3. ele tenta segurar a mão dela; ela solta e olha para o lado
    a: T(9.98), nome: L("bosquePorDoSol"),
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), reach: t < 2.0 ? 1 : undefined, expr: ex(t, [[0, "smile_closed"], [2.0, "sad"]]), headTilt: chaves(t, [[0, 0], [2.0, 5]]) }), onde: (_, l) => em(l.meio, -0.25, 1.3) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), reach: t > 0.6 && t < 1.9 ? -1 : undefined, maos: t >= 1.9 ? "cruzados" : undefined, expr: ex(t, [[0, "envergonhado"], [1.9, "olhaLado"]]), look: t >= 1.9 ? 1 : -0.4 }), onde: (_, l) => em(l.meio, 0.32, 1.35) },
    ],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0.05, 1.3), 2.9, -0.2, 1.35, 0.65, 42), t / d, 0.1),
  },
  { // 4. noite: ele acena e vai embora; ela fica sob o poste
    a: T(12.98), nome: L("posteBanco"), trans: "pincel", cor: "#1a1a2a", canto: "topoEsq",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: t > 0.9 ? "anda" : "stand", back: t > 0.9, phase: fasePasso(t, 1.5, 8, 0), maos: t <= 0.9 ? "acenar" : undefined, expr: "smile_closed", jeito: "largado" }),
        onde: (t, l) => em(l.poste, 2.0 + Math.max(0, t - 0.9) * 0.22, 0.6 - Math.max(0, t - 0.9) * 0.35) }, // vai se afastando aos poucos pela calçada à direita do banco (x ≥ banco + 0,4 m); nunca chega no muro
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "linha"], [1.6, "olhaBaixo"], [2.4, "sad"]]), maos: t > 2.4 ? "peito" : undefined, encolher: chaves(t, [[0, 0], [2.4, 0.35]]) }), onde: (_, l) => em(l.poste, 0.9, 1.6) },
    ],
    cam: (t, d, l) => empurra({ pos: [l.poste[0] + 1.2, 1.15, l.poste[2] + 4.8], look: [l.poste[0] + 1.5, 0.8, l.poste[2] - 0.2], fov: 48 }, t / d, -0.15), // câmera recua devagar enquanto ele vai embora
  },
  { // 5. quarto, chuva na janela: visto pela porta (quadro dentro do quadro); o celular sem mensagem em close
    a: T(17.92), nome: L("quarto"), trans: "folha", close: "celular", canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), give: 1, gift: "phone", expr: ex(t, [[0, "pensativo"], [2.9, "sad"]]) }), onde: (_, l) => em(l.janela, 0.1, 0.9) },
    ],
    cam: (t, d, l) => empurra({ pos: [l.janela[0] + 0.5, 1.3, l.janela[2] + 3.4], look: [l.janela[0] + 0.1, 0.8, l.janela[2] + 0.9], fov: 44 }, t / d, 0.15),
  },
  { // 6. ela põe o fone: a música entra (banner); o jogo da flor
    a: T(22.40), nome: L("quarto"), canto: "topoEsq",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), maos: t < 3.7 ? "orelha" : "rosto", expr: ex(t, [[0, "olhaBaixo"], [1.2, "pensativo"], [3.7, "smile_closed"], [5.4, "envergonhado"]]), sinal: t > 1.2 ? (t > 5.4 ? "coracao" : "nota") : undefined, sinalT: Math.min(1, (t - 1.2) * 4) }), onde: (_, l) => em(l.centro, 0, 0.5) },
    ],
    cam: (t, d, l) => empurra(mira(em(l.centro, 0, 0.5), 2.4, 0.35, 0.95, 0.75, 40), t / d, 0.12),
  },
  { // 7. o computador do produtor: a batida guardada quase dez anos; o refrão na voz de outro artista
    a: T(30.14), nome: L("quartoGamer"), trans: "pincel", cor: "#2a2030", canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "olhosGrandes"], [1.3, "surprised"], [4.7, "estrelas"], [6.5, "feliz"]]), maos: t > 6.5 ? "orelha" : "boca", sinal: t > 6.5 ? "nota" : t > 1.3 ? "exclamacao" : undefined, sinalT: Math.min(1, (t - (t > 6.5 ? 6.5 : 1.3)) * 4) }), onde: (_, l) => em(l.meio, -0.9, -0.2) },
    ],
    cam: (t, d, l) => empurra({ pos: [l.meio[0] + 0.6, 1.25, l.meio[2] + 2.2], look: [l.meio[0] - 1.4, 0.95, l.meio[2] - 1.2], fov: 46 }, t / d, 0.18),
  },
  { // 8. TikTok: o celular tocando, depois a cidade inteira ouvindo (top 5)
    a: T(39.36), nome: L("cruzamento"), trans: "pincel", cor: "#f2e6cf", close: "tiktok", canto: "topoEsq",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), mode: "anda", phase: fasePasso(t, 1.6, 8, 0.4), expr: t > 4.8 ? "estrelas" : "feliz", maos: t > 4.8 ? "pazDupla" : undefined, vento: 0.25 }), onde: (t, l) => em(l.esquina, 0, -6.0 + t * 0.7) },
    ],
    cam: (t, d, l) => ({ pos: [l.esquina[0] + 0.4, 1.35, l.esquina[2] - 6.0 + t * 0.7 + 3.0], look: [l.esquina[0] - 0.2, 1.1, l.esquina[2] - 6.0 + t * 0.7 - 2], fov: 46 }),
  },
  { // 9. sorrindo por fora, em dúvida por dentro
    a: T(46.94), nome: L("ruaNoite"), trans: "folha", canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "smile"], [1.06, "smile_closed"], [2.76, "piscadinha"], [3.86, "feliz"], [5.14, "pensativo"]]), maos: t > 5.14 ? "peito" : "bolso", sinal: t > 5.14 ? "nuvem" : undefined, sinalT: Math.min(1, (t - 5.14) * 4) }), onde: (_, l) => l.meio },
    ],
    cam: (t, d, l) => empurra(mira(l.meio, 2.6, -0.3, 0.95, 0.75, 40), t / d, 0.15),
  },
  { // 10-11. cerejeira: ele volta; ela dá um passo, para, dá outro; clímax (sem narração): mãos dadas, pétalas
    a: T(53.42), nome: L("cerejeira"), trans: "pincel", cor: "#f4c8dc", canto: "topoEsq",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: t < 1.4 ? "anda" : "stand", phase: fasePasso(t, 1.4, 8, 0), reach: t > 4.6 ? 1 : undefined, expr: ex(t, [[0, "smile_closed"], [2.5, "shy"], [4.6, "apaixonado"]]), maos: t > 1.4 && t <= 4.6 ? "nuca" : undefined }),
        onde: (t, l) => pe(l.banco, -0.2, 0.9 - 0.9 * Math.max(0, 1.4 - t)) },
      { o: GAROTA, f: (t) => { const passo = t < 0.8 || (t > 1.8 && t < 2.6) || (t > 3.4 && t < 4.4);
        return { ...vivo(5, t), mode: passo ? "anda" : "stand", phase: fasePasso(t, 1.4, 8, 0.5), reach: t > 4.6 ? -1 : undefined,
          expr: ex(t, [[0, "envergonhado"], [1.4, "pensativo"], [2.5, "shy"], [4.6, "apaixonado"], [6.5, "blush"]]),
          sinal: t > 4.6 ? "coracao" : t > 2.5 ? "pergunta" : t > 0.8 ? "coracao" : undefined, sinalT: 1 }; },
        onde: (t, l) => { const dx = 1.6 - 0.4 * Math.min(t, 0.8) / 0.8 - 0.4 * Math.min(Math.max(t - 1.8, 0), 0.8) / 0.8 - 0.45 * Math.min(Math.max(t - 3.4, 0), 1.0); return pe(l.banco, dx, 0.9); } },
    ],
    cam: (t, d, l) => {
      const aberto: CamK = { pos: [l.banco[0] + 0.6, 1.4, l.banco[2] + 5.6], look: [l.banco[0] + 0.6, 1.0, l.banco[2] + 0.9], fov: 46 };
      const perto: CamK = mira(pe(l.banco, 0.08, 0.9), 2.9, 0.1, 0.95, 0.7, 40);
      const u = Math.max(0, Math.min(1, (t - 4.6) / (d - 4.6)));
      const k = u * u * (3 - 2 * u);
      return { pos: [aberto.pos[0] + (perto.pos[0] - aberto.pos[0]) * k, aberto.pos[1] + (perto.pos[1] - aberto.pos[1]) * k, aberto.pos[2] + (perto.pos[2] - aberto.pos[2]) * k], look: [aberto.look[0] + (perto.look[0] - aberto.look[0]) * k, aberto.look[1] + (perto.look[1] - aberto.look[1]) * k, aberto.look[2] + (perto.look[2] - aberto.look[2]) * k], fov: 46 - 6 * k };
    },
  },
  { // 12. eco: a margarida com uma pétala só
    a: T(58.24), nome: L("cerejeira"), close: "flor1", trans: "folha", elenco: [], cam: (t, d, l) => ({ pos: [l.banco[0] + 0.5, 1.4, l.banco[2] + 4.0], look: [l.banco[0] + 0.5, 1.6, l.banco[2]], fov: 46 }),
  },
  { // 13. ela guarda a flor no bolso do moletom dele: continuar perto
    a: T(60.82), nome: L("cerejeira"), canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhosGrandes"], [1.6, "shy"], [4.2, "feliz"]]), hug: t > 4.2 ? 1 : undefined }), onde: (_, l) => pe(l.banco, -0.15, 0.9) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), give: t < 1.6 ? -1 : undefined, gift: "flower", expr: ex(t, [[0, "smile_closed"], [1.6, "piscadinha"], [4.2, "apaixonado"]]), maos: t >= 1.6 ? "peito" : undefined }), onde: (_, l) => pe(l.banco, 0.42, 0.95) },
    ],
    cam: (t, d, l) => empurra(mira(pe(l.banco, 0.13, 0.9), 2.9, -0.15, 0.95, 0.7, 40), t / d, 0.12),
  },
];
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
/** momento em que a música entra na história (banner) */
const T_MUSICA = nt(23.62);

// ---------------- closes desenhados (traço do canal) ----------------
const INK = "#241726";
const sorte = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
/** margarida em close: `n` pétalas no talo, uma caindo (u 0..1), mão segurando, fundo de luz desfocada */
const desenhaFlor = (g: CanvasRenderingContext2D, n: number, caindo: number, t: number, noite: boolean) => {
  const W = 1080, H = 1920;
  const gr = g.createLinearGradient(0, 0, 0, H);
  if (noite) { gr.addColorStop(0, "#2a2850"); gr.addColorStop(0.55, "#a86a9a"); gr.addColorStop(1, "#f4c8dc"); }
  else { gr.addColorStop(0, "#3a3a7a"); gr.addColorStop(0.45, "#e86a4a"); gr.addColorStop(1, "#ffd890"); }
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { // bokeh
    const x = sorte(i) * W, y = sorte(i + 50) * H, r = 30 + sorte(i + 90) * 90;
    g.fillStyle = noite ? `rgba(255,200,230,${0.08 + sorte(i + 7) * 0.12})` : `rgba(255,236,180,${0.08 + sorte(i + 7) * 0.14})`;
    g.beginPath(); g.arc(x + Math.sin(t * 0.6 + i) * 8, y, r, 0, 7); g.fill();
  }
  const cx = 540, cy = 720 + Math.sin(t * 1.3) * 6, R = 280;
  g.lineJoin = "round"; g.lineCap = "round";
  // talo e folha
  g.strokeStyle = INK; g.lineWidth = 34; g.beginPath(); g.moveTo(cx, cy + 60); g.quadraticCurveTo(cx + 30, cy + 500, cx - 10, H + 20); g.stroke();
  g.strokeStyle = "#4e9a48"; g.lineWidth = 22; g.stroke();
  g.fillStyle = "#5aac52"; g.strokeStyle = INK; g.lineWidth = 8;
  g.beginPath(); g.moveTo(cx + 16, cy + 560); g.quadraticCurveTo(cx + 190, cy + 470, cx + 250, cy + 540); g.quadraticCurveTo(cx + 150, cy + 620, cx + 16, cy + 560); g.fill(); g.stroke();
  // pétalas (12 posições; só as `n` primeiras existem)
  const petala = (ang: number, x: number, y: number, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(ang + rot);
    g.fillStyle = "#fffaf2"; g.strokeStyle = INK; g.lineWidth = 9;
    g.beginPath(); g.ellipse(R * 0.55, 0, R * 0.5, R * 0.15, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = "rgba(200,180,200,0.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(R * 0.2, 0); g.lineTo(R * 0.85, 0); g.stroke();
    g.restore();
  };
  const ORDEM = [0, 4, 2, 6, 1, 5, 3, 7], POS = 8;
  for (let i = 0; i < n; i++) petala((ORDEM[i] / POS) * Math.PI * 2 - Math.PI / 2 + Math.sin(t * 1.1 + i) * 0.02, cx, cy);
  // miolo
  g.fillStyle = "#f6c23a"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, 7); g.fill(); g.stroke();
  for (let i = 0; i < 40; i++) { const a = sorte(i + 3) * 7, r = sorte(i + 11) * R * 0.24; g.fillStyle = "#d8942a"; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5, 0, 7); g.fill(); }
  // pétala caindo (rodando)
  if (caindo > 0 && caindo < 1) {
    const u = caindo, x = cx + 120 + u * 180 + Math.sin(u * 9) * 60, y = cy + u * 900;
    g.globalAlpha = 1 - Math.max(0, u - 0.8) * 5; petala(1.2 + u * 5, x, y, -R * 0.0); g.globalAlpha = 1;
  }
  // mão (chibi, redonda) segurando o talo
  const hy = cy + 560;
  g.fillStyle = "#f6d6bc"; g.strokeStyle = INK; g.lineWidth = 12;
  g.beginPath(); g.ellipse(cx + 10, hy, 120, 95, 0, 0, 7); g.fill(); g.stroke();
  g.lineWidth = 8; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - 70 + i * 50, hy - 50); g.lineTo(cx - 60 + i * 50, hy + 10); g.stroke(); }
  g.fillStyle = "#d65a7a"; g.beginPath(); g.moveTo(cx - 120, hy + 60); g.quadraticCurveTo(cx + 10, hy + 110, cx + 140, hy + 60); g.lineTo(cx + 190, H + 20); g.lineTo(cx - 170, H + 20); g.closePath(); g.fill(); g.stroke(); // manga do casaco dela
  g.fillStyle = "#fbeff2"; g.beginPath(); g.moveTo(cx - 122, hy + 58); g.quadraticCurveTo(cx + 10, hy + 108, cx + 142, hy + 58); g.lineTo(cx + 150, hy + 95); g.quadraticCurveTo(cx + 10, hy + 145, cx - 130, hy + 95); g.closePath(); g.fill(); g.stroke(); // punho
};

const CloseFlor: React.FC<{ t: number; n: number; cai: [number, number] | null; noite: boolean }> = ({ t, n, cai, noite }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const u = cai ? (t - cai[0]) / (cai[1] - cai[0]) : -1;
  useLayoutEffect(() => { const c = ref.current; if (c) desenhaFlor(c.getContext("2d")!, u >= 1 || !cai ? n : n + (u < 0 ? 1 : 0), u, t, noite); });
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

/** celular em close: chat sem mensagens nova (19.38 s) ou o player (TikTok) */
const CloseCelular: React.FC<{ t: number; tipo: "chat" | "tiktok" }> = ({ t, tipo }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 360, 720);
    if (tipo === "chat") celular(g, chat({ nome: "Theo", status: "visto por último às 22:58", hora: "01:12", cor: "#2f7de1", msgs: [{ de: "eu", txt: "chegou bem?", hora: "22:41" }] }));
    else celular(g, tocando({ titulo: "Love Me Not", artista: "Ravyn Lenae", progresso: 0.2 + t * 0.05, cor: "#e0507a" }));
  });
  const pop = Math.min(1, t * 4), s = 0.85 + 0.15 * pop;
  return (
    <AbsoluteFill style={{ background: "rgba(10,8,20,0.45)", backdropFilter: "blur(14px)" }}>
      <div style={{ position: "absolute", left: 540 - 270, top: 380, width: 540, height: 1080, transform: `scale(${s}) rotate(${(1 - pop) * -6 - 2}deg)`, opacity: pop }}>
        <canvas ref={ref} width={360} height={720} style={{ width: "100%", height: "100%" }} />
      </div>
      {tipo === "tiktok" && [0, 1, 2, 3, 4, 5].map((i) => { const k = ((t * 0.6 + i / 6) % 1); return (
        <div key={i} style={{ position: "absolute", left: 760 + Math.sin(i * 2 + t * 2) * 50, top: 1300 - k * 900, fontSize: 70, opacity: 1 - k, color: i % 2 ? "#ff6a8a" : "#ffd23f", WebkitTextStroke: "4px #241726", fontWeight: 900 }}>{i % 2 ? "♥" : "♪"}</div>
      ); })}
    </AbsoluteFill>
  );
};

// ---------------- composição ----------------
export const LoveMeNot: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("love-me-not");
  const sem = (getInputProps() as { semTexto?: boolean }).semTexto;
  const i = Math.max(0, CENAS.findIndex((_, k) => sec >= CENAS[k].a && sec < fimDe(k)));
  const c = CENAS[i], t = sec - c.a, d = fimDe(i) - c.a, Lz = LUZ_TODOS[c.nome];
  // transição pintada de 16 quadros centrada em cada troca de lugar
  const TR = 16 / FPS;
  let trans: React.ReactNode = null;
  for (let k = 1; k < CENAS.length; k++) {
    const nx = CENAS[k]; if (!nx.trans) continue;
    const u = (sec - (nx.a - TR / 2)) / TR;
    if (u > 0 && u < 1) trans = nx.trans === "folha" ? <FolhaPassa u={u} seed={k} /> : <Pincelada u={u} cor={nx.cor} seed={k + 1} />;
  }
  // closes: flor (cena 1 e 12), celular (cena 5: entre "olhava o celular" e "também não mandava"), TikTok (cena 8, até "TikTok")
  let close: React.ReactNode = null;
  if (c.close === "flor6") close = <CloseFlor t={t} n={6} cai={[0.15, 2.3]} noite={false} />;
  if (c.close === "flor1") close = <CloseFlor t={t} n={1} cai={null} noite />;
  if (c.close === "celular" && sec >= nt(18.3) && sec < nt(21.9)) close = <CloseCelular t={sec - nt(18.3)} tipo="chat" />;
  if (c.close === "tiktok" && sec < nt(44.1)) close = <CloseCelular t={t} tipo="tiktok" />;
  const comMoldura = c.close === "celular"; // cena 5: vista pela porta
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
        <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} moldura={comMoldura} cam={(tt) => c.cam(tt, d, LUGARES_CACHE[c.nome] ?? {})} />
      </ThreeCanvas>
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={0.45} seed={i} />
      {close}
      {trans}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "RAVYN LENAE / LOVE ME NOT", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Love Me Not" subtitulo="Ravyn Lenae" detalhe="Bird's Eye (2024)" imagem="love-me-not/banner.png" cor="#e0507a" duracao={120} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

/** lugares de cada cenário (montagem do kit lida uma vez só para os lugares) */
const LUGARES_CACHE: Partial<Record<NomeCenario, Record<string, V3>>> = {};
for (const nome of new Set(CENAS.map((x) => x.nome))) {
  // montagem "seca" só para ler os lugares (geometria descartada; materiais sem textura pesada)
  const m: Mat = (_k, p) => new THREE.MeshBasicMaterial(p as THREE.MeshBasicMaterialParameters);
  try {
    const r = (TODOS_CENARIOS[nome] as unknown as (b: { add: () => void }, m: Mat, o: V3) => Montado)({ add: () => {} }, m, [0, 0, 0]);
    LUGARES_CACHE[nome] = r.lugares;
  } catch { LUGARES_CACHE[nome] = {}; }
}

/** só o áudio (renderizado à parte e juntado): narração cortada em SPLIT, segunda metade PAUSE s depois; nesse buraco a
 *  música sobe sozinha (clímax). Música ~-16 dB sob a voz, sobe no fim. */
export const LoveMeNotAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = LMN_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO - 0.6);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.5), F(p0 + 0.3), F(p1 - 0.5), F(p1 + 0.3), F(last), F(last + 0.6), end - 12, end],
    [0, 0.16, 0.16, 0.6, 0.6, 0.16, 0.16, 0.45, 0.45, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("love-me-not/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("love-me-not/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("love-me-not/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

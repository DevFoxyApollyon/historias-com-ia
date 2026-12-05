// "Let Down" (Radiohead, OK Computer, 1997): Theo vive em trânsito (ônibus, ponto, rua molhada) e nada encosta nele;
// a Lia disse que vinha e não veio, de novo; ele fica vazio. No fone, a música; fatos (Yorke: "na bolha, vendo tudo
// passar"; gravada às 3 da manhã no salão de baile de uma mansão; a guitarra do Jonny em outro compasso; Yorke quase
// tirou do disco, O'Brien não deixou; 28 anos depois entrou na Hot 100). Uma joaninha presa no vidro do ônibus;
// clímax (narração para, música sobe): a porta abre e ela voa; ele desce um ponto antes e vai andando.
// Feito com o kit vivo (comum/CenaViva), como lmn/LoveMeNot. Narração: public/let-down/narracao.mp3 (63,9 s), cortada
// em SPLIT e retomada PAUSE s depois. Legendas: public/let-down/texto.json (fora do git).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida } from "../comum/toon";
import * as THREE from "three";
import { LUZ_TODOS, TODOS_CENARIOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3, Mat, Montado } from "../comum/kitcenarios";
import { fasePasso, chaves } from "../comum/animacao";
import { celular, chat, tocando } from "../comum/telas";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 55.98, PAUSE = 4.0, FIM_NARRACAO = 63.87;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const LD_FRAMES = Math.round((FIM_NARRACAO + PAUSE + 1.8) * FPS);
const TOTAL_S = LD_FRAMES / FPS;

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const em = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, 0, p[2] + dz];
/** câmera mirando a cabeça de quem está em `p` (sola) */
const mira = (p: V3, dist: number, lado = 0, h = 0.95, alvoH = 0.85, fov = 40): CamK => ({ pos: [p[0] + lado, p[1] + h, p[2] + dist], look: [p[0], p[1] + alvoH, p[2]], fov });
const empurra = (c: CamK, u: number, k = 0.12): CamK => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k * u, c.pos[1] + (c.look[1] - c.pos[1]) * k * u, c.pos[2] + (c.look[2] - c.pos[2]) * k * u] });
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };

type Close = "janela" | "chat" | "vinil" | "tocando" | "joaninha";
type Cena = {
  a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number, d: number, l: Record<string, V3>) => CamK;
  close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir"; voa?: boolean;
};
const T = (n: number) => nt(n);

const CENAS: Cena[] = [
  { // 1. em trânsito: ele em pé no ônibus, visto de fora pela janela; luzes passando
    a: 0, nome: "ruaChuva", close: "janela", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhaLado"], [3.0, "tedio"]]), look: 1, maos: "bolso" }), onde: (_, l) => em(l.meio, 0, 1.0) }],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0, 1.0), 3.3, 0.2, 0.95, 0.8, 40), t / d, 0.1),
  },
  { // 2. a rua molhada passa, e nada encosta nele
    a: T(4.78), nome: "ruaChuva", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: "tedio", maos: "bolso", encolher: 0.2 }), onde: (_, l) => em(l.meio, 0, 1.0) }],
    cam: (t, d, l) => ({ pos: [l.meio[0] - 1.6 + t * 0.35, 1.3, l.meio[2] + 4.6], look: [l.meio[0], 0.9, l.meio[2] + 1.0], fov: 46 }),
  },
  { // 3. no ponto: a Lia disse que vinha; o celular: não vem, de novo
    a: T(8.08), nome: "abrigoOnibus", trans: "pincel", cor: "#2a2018", close: "chat", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), give: t < 3.2 ? 1 : undefined, gift: "phone", expr: ex(t, [[0, "pensativo"], [1.7, "olhaBaixo"]]), headTilt: chaves(t, [[0, 0], [2.0, 6]]) }), onde: (_, l) => em(l.chao, 0, 0.2) }],
    cam: (t, d, l) => empurra(mira(em(l.chao, 0, 0.2), 2.6, 0.3, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 4. nem bravo: vazio; a chuva e a cidade passando por ele
    a: T(11.72), nome: "ruaChuva", trans: "pincel", cor: "#1c2030", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "tedio"], [2.0, "olhaBaixo"]]), maos: "bolso", encolher: chaves(t, [[0, 0.1], [2.8, 0.35]]) }), onde: (_, l) => em(l.meio, 0.2, 0.6) }],
    cam: (t, d, l) => empurra({ pos: [l.meio[0] + 0.4, 1.6, l.meio[2] + 5.4], look: [l.meio[0] + 0.2, 0.9, l.meio[2] + 0.6], fov: 46 }, t / d, 0.15),
  },
  { // 5. o fone: a música entra (banner); a bolha
    a: T(16.22), nome: "corredorAzul", trans: "folha", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), maos: t < 4.0 ? "orelha" : "bolso", expr: ex(t, [[0, "olhaBaixo"], [1.4, "pensativo"], [3.3, "olhaLado"]]), sinal: t > 1.4 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.4) * 4) }), onde: (_, l) => em(l.meio, 0, 0.4) }],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0, 0.4), 3.1, -0.3, 0.95, 0.78, 40), t / d, 0.12),
  },
  { // 6. três da manhã, o salão vazio: ele anda pelo corredor até a luz
    a: T(24.16), nome: "corredorAzul", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", back: true, phase: fasePasso(t, 1.3, 8, 0), expr: "pensativo" }), onde: (t, l) => em(l.meio, 0, -0.4 - t * 0.55) }],
    cam: (t, d, l) => ({ pos: [l.meio[0] + 0.3, 1.25, l.meio[2] + 2.6 - t * 0.45], look: [l.meio[0], 1.2, l.meio[2] - 6], fov: 48 }),
  },
  { // 7. fora do tempo: os dois em passos que não batem; se cruzam e se perdem
    a: T(28.64), nome: "ruaNoite", trans: "pincel", cor: "#202838", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", phase: fasePasso(t, 1.6, 8, 0), expr: ex(t, [[0, "olhaLado"], [3.4, "olhosGrandes"], [5.0, "olhaBaixo"]]), look: t > 3.0 && t < 5.0 ? 1 : 0 }), onde: (t, l) => em(l.meio, -0.35, -3.5 + t * 0.6) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), mode: "anda", back: true, phase: fasePasso(t, 1.25, 8, 0.3), expr: "pensativo" }), onde: (t, l) => em(l.meio, 0.45, 0.3 - t * 0.55) },
    ],
    cam: (t, d, l) => ({ pos: [l.meio[0] + 0.1, 1.5, l.meio[2] + 4.2], look: [l.meio[0], 0.9, l.meio[2] - 2], fov: 46 }),
  },
  { // 8. quase não entrou no disco: o vinil girando; ele olhando
    a: T(36.66), nome: "quartoGamer", trans: "pincel", cor: "#2a2030", close: "vinil", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhosGrandes"], [2.6, "surprised"]]), maos: "boca", sinal: "exclamacao", sinalT: 1 }), onde: (_, l) => em(l.meio, -0.3, 0) }],
    cam: (t, d, l) => empurra(mira(em(l.meio, -0.3, 0), 3.1, 0.3, 0.95, 0.78, 40), t / d, 0.12),
  },
  { // 9. 28 anos depois: o celular tocando; ele na beira do trilho
    a: T(40.86), nome: "trilhoNevoa", trans: "folha", close: "tocando", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "smile_closed"], [5.0, "pensativo"]]), maos: "orelha", sinal: "nota", sinalT: 1 }), onde: (_, l) => em(l.beira, 0, 0.2) }],
    cam: (t, d, l) => empurra(mira(em(l.beira, 0, 0.2), 3.3, -0.4, 0.95, 0.78, 42), t / d, 0.12),
  },
  { // 10. a joaninha presa no vidro; ele olha; "no fim, ela sobe"
    a: T(46.92), nome: "ruaChuva", trans: "pincel", cor: "#1c2030", close: "joaninha", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "sad"], [5.6, "olhaBaixo"], [7.6, "olhosGrandes"]]), maos: "bolso", headTilt: chaves(t, [[5.6, 0], [8.4, -8]]) }), onde: (_, l) => em(l.meio, 0, 1.0) }],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0, 1.0), 3.0, 0.15, 0.95, 0.85, 40), t / d, 0.15),
  },
  { // 11. clímax (sem narração): a porta abre, luz rosa, a joaninha voa
    a: SPLIT, nome: "portaNuvens", trans: "pincel", cor: "#ffd8e8", canto: "topoDir", voa: true,
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhosGrandes"], [2.2, "smile_closed"]]), headTilt: chaves(t, [[0, 0], [1.2, -10]]), sinal: t > 2.2 ? "coracao" : undefined, sinalT: Math.min(1, (t - 2.2) * 4) }), onde: (_, l) => em(l.caminho, 0, 1.4) }],
    cam: (t, d, l) => {
      const u = Math.min(1, t / d), k = u * u * (3 - 2 * u);
      return { pos: [l.caminho[0] + 0.2, 0.95 + 0.2 * k, l.caminho[2] + 4.6 - 0.6 * k], look: [l.caminho[0], 0.85 + 0.35 * k, l.caminho[2] + 1.4], fov: 44 };
    },
  },
  { // 12. ele desceu um ponto antes e foi andando; a joaninha voando na frente
    a: T(56.02), nome: "portaNuvens", canto: "topoEsq", voa: true,
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", back: true, phase: fasePasso(t, 1.3, 8, 0), expr: "smile_closed" }), onde: (t, l) => em(l.caminho, 0, 1.4 - t * 0.28) }],
    cam: (t, d, l) => ({ pos: [l.caminho[0] + 0.4, 1.4, l.caminho[2] + 4.6 - t * 0.2], look: [l.caminho[0], 1.4, l.caminho[2] - 3], fov: 48 }),
  },
];
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
/** momento em que a música entra na história (banner) */
const T_MUSICA = nt(17.62);

// ---------------- closes desenhados (traço do canal) ----------------
const INK = "#241726";
const sorte = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

/** joaninha chibi (vista de cima); asas 0 = fechada, 1 = aberta voando */
const joaninha = (g: CanvasRenderingContext2D, x: number, y: number, s: number, asas: number, t: number, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK;
  if (asas > 0) { // asas finas transparentes batendo
    const bat = Math.sin(t * 60) * 0.5 + 0.5;
    g.fillStyle = "rgba(230,240,255,0.65)"; g.lineWidth = 3;
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * (34 + 10 * bat) * asas, 8, 30 * asas, 46, sd * (0.5 + bat * 0.5), 0, 7); g.fill(); g.stroke(); }
  }
  g.lineWidth = 6; g.fillStyle = INK; g.beginPath(); g.arc(0, -40, 18, 0, 7); g.fill(); // cabeça
  g.fillStyle = "#fff"; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * 8, -46, 5, 0, 7); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 4; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 6, -56); g.quadraticCurveTo(sd * 16, -74, sd * 22, -70); g.stroke(); }
  for (const sd of [-1, 1]) { // élitros: abrem para os lados quando voa
    g.save(); g.rotate(sd * asas * 0.6);
    g.fillStyle = "#e23a3a"; g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, -28); g.quadraticCurveTo(sd * 46, -26, sd * 40, 18); g.quadraticCurveTo(sd * 24, 44, 0, 40); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; for (const [px, py, r] of [[18, -8, 8], [26, 16, 6], [12, 22, 5]]) { g.beginPath(); g.arc(sd * px, py, r, 0, 7); g.fill(); }
    g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.ellipse(sd * 18, -16, 8, 4, sd * -0.6, 0, 7); g.fill();
    g.restore();
  }
  g.restore();
};

/** vidro do ônibus com chuva e luzes desfocadas; joaninha batendo no vidro (u 0..1 = cena) */
const desenhaVidro = (g: CanvasRenderingContext2D, t: number) => {
  const W = 1080, H = 1920;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#141a30"); gr.addColorStop(0.6, "#2a2f4a"); gr.addColorStop(1, "#4a3a48");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) { // luzes da rua passando (bokeh)
    const x = ((sorte(i) * W * 1.6 - t * 260 * (0.6 + sorte(i + 3))) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.3, y = 300 + sorte(i + 50) * 1300, r = 40 + sorte(i + 90) * 100;
    const cor = ["255,190,110", "255,120,110", "140,200,255", "255,230,170"][i % 4];
    g.fillStyle = `rgba(${cor},${0.1 + sorte(i + 7) * 0.18})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 70; i++) { // gotas no vidro
    const x = sorte(i + 200) * W, y0 = sorte(i + 300) * H, desce = sorte(i + 400) > 0.75 ? (t * 140 * sorte(i)) % H : 0, y = (y0 + desce) % H, r = 5 + sorte(i + 500) * 12;
    g.fillStyle = "rgba(200,220,255,0.22)"; g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.45)"; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.35, r * 0.25, 0, 7); g.fill();
  }
  // joaninha: sobe um pouco, bate no vidro e escorrega
  const ciclo = (t * 0.8) % 1, sobe = ciclo < 0.7 ? ciclo / 0.7 : 1 - (ciclo - 0.7) / 0.3;
  const bate = ciclo > 0.66 && ciclo < 0.74 ? Math.sin((ciclo - 0.66) / 0.08 * Math.PI) : 0;
  joaninha(g, 560 + Math.sin(t * 2.1) * 30, 1050 - sobe * 160, 2.4 + bate * 0.15, ciclo > 0.55 && ciclo < 0.75 ? 0.6 : 0, t, Math.sin(t * 3) * 0.15);
  // moldura da janela (borracha + metal)
  g.strokeStyle = "#0e1018"; g.lineWidth = 120; g.strokeRect(0, 0, W, H);
  g.strokeStyle = "#5a6278"; g.lineWidth = 16; g.strokeRect(66, 66, W - 132, H - 132);
};

/** vinil genérico girando (sem capa real) */
const desenhaVinil = (g: CanvasRenderingContext2D, t: number) => {
  const W = 1080, H = 1920, cx = 540, cy = 900, R = 430;
  const gr = g.createRadialGradient(cx, cy, 100, cx, cy, 1100); gr.addColorStop(0, "#3a2c48"); gr.addColorStop(1, "#140e1c");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.translate(cx, cy); g.rotate(t * 3.5);
  g.fillStyle = "#18161c"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.07)"; g.lineWidth = 3; for (let r = R - 30; r > 150; r -= 14) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  g.strokeStyle = "rgba(200,220,255,0.18)"; g.lineWidth = 26; g.beginPath(); g.arc(0, 0, R * 0.7, -0.6, -0.1); g.stroke();
  g.fillStyle = "#e8e2d4"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 140, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#3a7ac8"; g.beginPath(); g.arc(0, 0, 140, -0.4, 1.2); g.lineTo(0, 0); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
  g.restore();
  // agulha
  g.strokeStyle = INK; g.lineWidth = 30; g.lineCap = "round"; g.beginPath(); g.moveTo(980, 300); g.lineTo(880, 820); g.lineTo(760, 940); g.stroke();
  g.strokeStyle = "#c8ccd4"; g.lineWidth = 16; g.stroke();
};

const CloseCanvas: React.FC<{ t: number; draw: (g: CanvasRenderingContext2D, t: number) => void }> = ({ t, draw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (c) draw(c.getContext("2d")!, t); });
  const pop = Math.min(1, t * 5);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: pop }} />;
};

/** celular em close: o chat da Lia ou o player */
const CloseCelular: React.FC<{ t: number; tipo: "chat" | "tocando" }> = ({ t, tipo }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 360, 720);
    if (tipo === "chat") celular(g, chat({ nome: "Lia", status: "online", hora: "20:41", cor: "#2f7de1", msgs: [{ de: "outro", txt: "chego às 8, me espera no ponto!", hora: "18:02" }, { de: "eu", txt: "tô aqui", hora: "20:05" }, { de: "outro", txt: "foi mal, não vou conseguir :(", hora: "20:41" }] }, t < 0.9 ? 2 : 3));
    else celular(g, tocando({ titulo: "Let Down", artista: "Radiohead", progresso: 0.3 + t * 0.04, cor: "#3a7ac8" }));
  });
  const pop = Math.min(1, t * 4), s = 0.85 + 0.15 * pop;
  return (
    <AbsoluteFill style={{ background: "rgba(10,8,20,0.45)", backdropFilter: "blur(14px)" }}>
      <div style={{ position: "absolute", left: 540 - 270, top: 380, width: 540, height: 1080, transform: `scale(${s}) rotate(${(1 - pop) * -6 - 2}deg)`, opacity: pop }}>
        <canvas ref={ref} width={360} height={720} style={{ width: "100%", height: "100%" }} />
      </div>
      {tipo === "tocando" && [0, 1, 2, 3, 4, 5].map((i) => { const k = ((t * 0.6 + i / 6) % 1); return (
        <div key={i} style={{ position: "absolute", left: 760 + Math.sin(i * 2 + t * 2) * 50, top: 1300 - k * 900, fontSize: 70, opacity: 1 - k, color: i % 2 ? "#ff6a8a" : "#ffd23f", WebkitTextStroke: "4px #241726", fontWeight: 900 }}>{i % 2 ? "♥" : "♪"}</div>
      ); })}
    </AbsoluteFill>
  );
};

/** janela do ônibus vista de fora (quadro dentro do quadro): moldura, reflexos de luz passando, gotas */
const JanelaOnibus: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 110, top: 360, width: 860, height: 1120, borderRadius: 70, boxShadow: "0 0 0 1400px #1a2030", border: "22px solid #3a4258", overflow: "hidden" }}>
      {[0, 1, 2, 3].map((i) => { const x = ((t * 420 + i * 380) % 1600) - 400; return (
        <div key={i} style={{ position: "absolute", left: x, top: -100, width: 120, height: 1400, transform: "rotate(18deg)", background: "linear-gradient(90deg, transparent, rgba(255,220,170,0.22), transparent)" }} />
      ); })}
    </div>
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} style={{ position: "absolute", left: 120 + i * 150, top: 1540, width: 110, height: 40, borderRadius: 12, background: i % 2 ? "#2a3248" : "#232a3e" }} />
    ))}
  </AbsoluteFill>
);

/** a joaninha voando sobre a cena 3D (clímax e fim): sobe do ombro dele em direção à luz */
const JoaninhaVoa: React.FC<{ sec: number }> = ({ sec }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const t0 = SPLIT + 1.0, u = Math.max(0, sec - t0);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.clearRect(0, 0, 1080, 1920);
    if (sec < SPLIT + 0.4) return;
    const x = 600 + Math.sin(u * 1.7) * 140 + u * 18, y = 1050 - Math.min(u, 3) * 190 - Math.max(0, u - 3) * 25 + Math.sin(u * 3.1) * 30;
    const s = Math.max(0.55, 1.3 - u * 0.12);
    joaninha(g, x, y, s, u > 0 ? Math.min(1, u * 3) : 0, sec, Math.sin(u * 2) * 0.3);
  });
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

// ---------------- composição ----------------
export const LetDown: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("let-down");
  const sem = (getInputProps() as { semTexto?: boolean }).semTexto;
  const i = Math.max(0, CENAS.findIndex((_, k) => sec >= CENAS[k].a && sec < fimDe(k)));
  const c = CENAS[i], t = sec - c.a, d = fimDe(i) - c.a, Lz = LUZ_TODOS[c.nome];
  const TR = 16 / FPS;
  let trans: React.ReactNode = null;
  for (let k = 1; k < CENAS.length; k++) {
    const nx = CENAS[k]; if (!nx.trans) continue;
    const u = (sec - (nx.a - TR / 2)) / TR;
    if (u > 0 && u < 1) trans = nx.trans === "folha" ? <FolhaPassa u={u} seed={k} /> : <Pincelada u={u} cor={nx.cor} seed={k + 1} />;
  }
  let close: React.ReactNode = null;
  if (c.close === "janela") close = <JanelaOnibus t={t} />;
  if (c.close === "chat" && sec >= nt(9.3) && sec < nt(11.5)) close = <CloseCelular t={sec - nt(9.3)} tipo="chat" />;
  if (c.close === "vinil" && t < 2.4) close = <CloseCanvas t={t} draw={desenhaVinil} />;
  if (c.close === "tocando" && sec < nt(46.2)) close = <CloseCelular t={t} tipo="tocando" />;
  if (c.close === "joaninha" && sec < nt(52.4)) close = <CloseCanvas t={t} draw={desenhaVidro} />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
        <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt, d, LUGARES_CACHE[c.nome] ?? {})} />
      </ThreeCanvas>
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={0.45} seed={i} />
      {c.voa && <JoaninhaVoa sec={sec} />}
      {close}
      {trans}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "RADIOHEAD / LET DOWN", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Let Down" subtitulo="Radiohead" detalhe="OK Computer (1997)" imagem="let-down/banner.png" cor="#3a7ac8" duracao={120} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

/** lugares de cada cenário (montagem do kit lida uma vez só para os lugares) */
const LUGARES_CACHE: Partial<Record<NomeCenario, Record<string, V3>>> = {};
for (const nome of new Set(CENAS.map((x) => x.nome))) {
  const m: Mat = (_k, p) => new THREE.MeshBasicMaterial(p as THREE.MeshBasicMaterialParameters);
  try {
    const r = (TODOS_CENARIOS[nome] as unknown as (b: { add: () => void }, m: Mat, o: V3) => Montado)({ add: () => {} }, m, [0, 0, 0]);
    LUGARES_CACHE[nome] = r.lugares;
  } catch { LUGARES_CACHE[nome] = {}; }
}

/** só o áudio: narração cortada em SPLIT, segunda metade PAUSE s depois (a música sobe sozinha no buraco) */
export const LetDownAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = LD_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO - 0.6);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.5), F(p0 + 0.3), F(p1 - 0.5), F(p1 + 0.3), F(last), F(last + 0.6), end - 12, end],
    [0, 0.16, 0.16, 0.6, 0.6, 0.16, 0.16, 0.45, 0.45, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("let-down/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("let-down/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("let-down/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

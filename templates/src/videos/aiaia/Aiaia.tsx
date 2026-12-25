// "AiAiA" (Ado, 2026; letra do Kikuo): a Lia quer tanto ser amada que perde o freio; o Theo só responde com joinha.
// Aos 8, ele errou nove tiros e acertou o último para dar a ela um coração de vidro, sem falar nada. Aos 17, ela manda
// mensagem de manhã, de tarde e de madrugada; no parque pergunta "você gosta de mim ou não?"; ele trava; ela quebra o
// coração no chão. Refrão sozinho (o "ai-ai-a") = ela sai entre as barracas e as luzes girando; ele fica lá atrás.
// Fato: a Ado estreou a música num take só no The First Take (março de 2026). Fim: na noite dos fogos, ele sobe no
// terraço com a mão fechada: o coração colado caco por caco. Ela chora no ombro dele (o gancho, agora entendido).
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/aiaia/palavras.json).
// Música: musicStart = 36,7 s no Root (o "ai-ai-a" depois do primeiro refrão cai no buraco do refrão sozinho).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";

const COR = "#e86a9a";
const SPLIT = 52.3, PAUSA = 7.5, FIM_NARR = 90.12;

// ---------------- elenco ----------------
const THEO = GAROTO, LIA = GAROTA;
const THEO_K: Outfit = { ...GAROTO, build: "kid" }, LIA_K: Outfit = { ...GAROTA, build: "kid" };
const FONE_LIA = { fone: "orelha" as const, foneCor: "#f2f2f6" }; // fone dela branco (o azul é só do Theo)

// ---------------- câmeras (closes a 2,75 m; criança a ≥ 2,9 m; duas pessoas a ~4,4 m com fov 54) ----------------
const close = (p: V3, lado = 0, dist = 2.75): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const closeK = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 0.9, p[2] + 2.9], look: [p[0], p[1] + 0.8, p[2]], fov: 42 });
const dois = (p: V3, dist = 3.4, lado = 0, fov = 42, y = 1.25): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + dist], look: [p[0], p[1] + 0.9, p[2]], fov });
const baixo = (p: V3, dist = 2.8): Plano => ({ pos: [p[0] + 0.2, p[1] + 0.45, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 44 });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- lugares ----------------
// terraco: mureta z -4..-3,8; porta x -4,2..-2,6 / z 2..3,6; caixa d'água em (3,4; 2,4)
const T_THEO: V3 = [-0.95, 0, -3.1], T_LIA: V3 = [-0.05, 0, -3.1], T_MEIO: V3 = [-0.5, 0, -3.1];
const T_ENTRA: V3 = [-2.2, 0, -2.4]; // ele vem da porta andando para a direita
const T_CHEGA: V3 = [-0.5, 0, -2.4], T_LIA2: V3 = [0.45, 0, -3.0];
// parqueDiversoes: barraca azul em (3,1; -7,0); espelho torto em x -2,6..-1,2 / z -5,3
const P_TIRO: V3 = [2.3, 0, -5.3], P_LIA_K: V3 = [1.3, 0, -5.0], P_MEIO_K: V3 = [1.8, 0, -5.15];
const P_LIA: V3 = [-0.3, 0, -1.4], P_THEO: V3 = [0.7, 0, -1.4], P_MEIO: V3 = [0.2, 0, -1.4];
const P_CATA: V3 = [0.2, 0, -1.6];
// quartoRosa / quartoNoite: cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45
const Q_LIA: V3 = [0.2, 0, 0.2], Q_JAN: V3 = [0.0, 0, -0.9];
// salaAula: corredor entre as carteiras
const A_LIA: V3 = [-0.6, 0, -0.9], A_THEO: V3 = [0.6, 0, -0.9], A_MEIO: V3 = [0, 0, -0.9];

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const entra = (t: number, d = 0.12) => Math.min(1, Math.max(0, t / d));
const FOGO_CORES = ["#ff5a8a", "#ffd04a", "#5ad8ff", "#b47aff", "#7aff9a"];

/** fogos de artifício no céu (o kit não tem): estouros de traços coloridos que abrem e somem; `forte` = mais estouros.
 *  `alto` = até onde vão (y da tela); some em degradê antes disso, para nunca passar por cima de um rosto */
const Fogos: React.FC<{ sec: number; forte?: boolean; alto?: number }> = ({ sec, forte, alto = 640 }) => {
  const el = useCanvas((g) => {
    g.save(); g.beginPath(); g.rect(0, 0, 1080, alto); g.clip();
    g.globalCompositeOperation = "lighter";
    const per = forte ? 0.55 : 0.9;
    const k0 = Math.floor(sec / per);
    for (let k = k0 - 3; k <= k0; k++) {
      if (k < 0) continue;
      const age = sec - k * per; if (age < 0 || age > 1.6) continue;
      const R = Math.min(240, alto * 0.32), x = 140 + ((k * 397) % 800), y = 60 + R * 0.6 + ((k * 211) % Math.max(60, alto - R * 1.9)), cor = FOGO_CORES[k % FOGO_CORES.length];
      const r = R * (1 - Math.pow(1 - Math.min(1, age / 0.7), 3)), a = Math.max(0, 1 - age / 1.6);
      if (age < 0.12) { g.fillStyle = `rgba(255,255,255,${0.5 * (1 - age / 0.12)})`; g.beginPath(); g.arc(x, y, 60, 0, 7); g.fill(); }
      g.strokeStyle = cor; g.lineCap = "round"; g.globalAlpha = a;
      for (let i = 0; i < 22; i++) {
        const an = (i / 22) * Math.PI * 2 + k, cai = age * age * 60;
        g.lineWidth = 9; g.beginPath();
        g.moveTo(x + Math.cos(an) * r * 0.6, y + Math.sin(an) * r * 0.6 + cai);
        g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r + cai); g.stroke();
        g.fillStyle = "#fff8e0"; g.beginPath(); g.arc(x + Math.cos(an) * r, y + Math.sin(an) * r + cai, 5, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = "destination-out";
    const fade = g.createLinearGradient(0, alto - 160, 0, alto); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = fade; g.fillRect(0, alto - 160, 1080, 160); g.restore();
  }, [sec]);
  return <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>{el}</AbsoluteFill>;
};

/** o contorno do coração (centro cx,cy; tamanho s) */
const caminhoCoracao = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number) => {
  g.beginPath();
  g.moveTo(cx, cy + 0.95 * s);
  g.bezierCurveTo(cx - 1.25 * s, cy + 0.1 * s, cx - 1.05 * s, cy - 0.95 * s, cx - 0.5 * s, cy - 0.95 * s);
  g.bezierCurveTo(cx - 0.2 * s, cy - 0.95 * s, cx, cy - 0.7 * s, cx, cy - 0.5 * s);
  g.bezierCurveTo(cx, cy - 0.7 * s, cx + 0.2 * s, cy - 0.95 * s, cx + 0.5 * s, cy - 0.95 * s);
  g.bezierCurveTo(cx + 1.05 * s, cy - 0.95 * s, cx + 1.25 * s, cy + 0.1 * s, cx, cy + 0.95 * s);
  g.closePath();
};
const RACHAS: [number, number][][] = [
  [[0, -0.5], [-0.08, -0.15], [0.12, 0.1], [-0.05, 0.4], [0.04, 0.9]],
  [[-0.08, -0.15], [-0.45, -0.1], [-0.8, -0.3]],
  [[0.12, 0.1], [0.5, 0.0], [0.75, 0.25], [0.95, 0.1]],
  [[-0.05, 0.4], [-0.4, 0.45], [-0.6, 0.25]],
  [[0.5, 0.0], [0.55, -0.45], [0.7, -0.8]],
];

/** o coração de vidro em close. inteiro = o prêmio dos 8 anos; colado = cheio de rachaduras com a cola brilhando nas cores dos fogos */
const Coracao: React.FC<{ t: number; ate: number; modo: "inteiro" | "colado"; abre?: number; kid?: boolean }> = ({ t, ate, modo, abre = 0, kid }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const fundo = g.createRadialGradient(540, 900, 80, 540, 900, 1250);
    if (modo === "inteiro") { fundo.addColorStop(0, "#7a4a7a"); fundo.addColorStop(1, "#221030"); } else { fundo.addColorStop(0, "#2a3260"); fundo.addColorStop(1, "#0a0c1e"); }
    g.fillStyle = fundo; g.fillRect(0, 0, 1080, 1920);
    // luzinhas de fundo (bokeh do parque / dos fogos)
    for (let i = 0; i < 18; i++) {
      g.fillStyle = FOGO_CORES[i % 5] + (modo === "inteiro" ? "55" : "66");
      g.beginPath(); g.arc((i * 233) % 1080, 200 + ((i * 377) % 700) + Math.sin(t * 2 + i) * 10, 30 + (i % 4) * 16, 0, 7); g.fill();
    }
    // a mão (manga do moletom preto) que abre
    const u = Math.min(1, Math.max(0, (t - abre) / 0.18));
    const s = (kid ? 190 : 230) * (0.85 + 0.15 * u), cx = 540, cy = 1000 + (1 - u) * 60;
    g.lineJoin = "round"; g.lineCap = "round";
    g.fillStyle = "#16141a"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.roundRect(240, 1330, 600, 520, 120); g.fill(); g.stroke();
    // palma em concha (meia-lua) com quatro dedos; fechada antes de abrir
    g.fillStyle = "#f2c8a8";
    g.beginPath(); g.moveTo(250, 1200); g.quadraticCurveTo(540, 1520, 830, 1200); g.quadraticCurveTo(540, 1290 + 40 * u, 250, 1200); g.closePath(); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { // dedos: em pé quando abertos, deitados por cima quando fechados
      const fx = 330 + i * 140, sobe = u * 150;
      g.beginPath(); g.roundRect(fx - 45, 1170 - sobe + (i === 0 || i === 3 ? 40 : 0), 90, 110 + sobe * 0.6, 45); g.fill(); g.stroke();
    }
    if (u < 1) { g.globalAlpha = 1 - u; g.beginPath(); g.ellipse(540, 1150, 300, 120, 0, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; }
    if (u <= 0) return;
    g.globalAlpha = u;
    // vidro: rosa translúcido com reflexo
    const vid = g.createLinearGradient(cx - s, cy - s, cx + s, cy + s); vid.addColorStop(0, "rgba(255,190,220,.95)"); vid.addColorStop(0.5, "rgba(255,120,170,.85)"); vid.addColorStop(1, "rgba(190,60,120,.9)");
    caminhoCoracao(g, cx, cy, s); g.fillStyle = vid; g.fill(); g.strokeStyle = INK; g.lineWidth = 14 + k; g.stroke();
    g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.ellipse(cx - 0.55 * s, cy - 0.55 * s, 0.18 * s, 0.09 * s, -0.7, 0, 7); g.fill();
    g.beginPath(); g.ellipse(cx + 0.45 * s, cy - 0.65 * s, 0.07 * s, 0.04 * s, -0.7, 0, 7); g.fill();
    if (modo === "inteiro") {
      for (let i = 0; i < 5; i++) { const a = t * 3 + i * 1.3, px = cx + Math.cos(a) * s * 1.25, py = cy + Math.sin(a) * s * 1.05; g.fillStyle = "#fff8c0"; g.beginPath(); g.moveTo(px, py - 22); g.lineTo(px + 7, py); g.lineTo(px, py + 22); g.lineTo(px - 7, py); g.fill(); }
    } else {
      const cor = FOGO_CORES[Math.floor(t * 1.4) % 5];
      for (const linha of RACHAS) {
        for (const [w, c] of [[22, cor + "77"], [9, "#ffe27a"], [3, "#fffbe8"]] as [number, string][]) {
          g.strokeStyle = c; g.lineWidth = w; g.beginPath();
          linha.forEach(([x, y], i) => (i ? g.lineTo(cx + x * s, cy + y * s) : g.moveTo(cx + x * s, cy + y * s))); g.stroke();
        }
      }
      g.fillStyle = "rgba(20,10,30,.6)"; // um cantinho que faltou
      g.beginPath(); g.moveTo(cx + 0.75 * s, cy + 0.25 * s); g.lineTo(cx + 0.95 * s, cy + 0.1 * s); g.lineTo(cx + 0.88 * s, cy + 0.32 * s); g.fill();
    }
    g.globalAlpha = 1;
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o coração estourando no chão: cacos voando do ponto de impacto */
const Cacos: React.FC<{ t: number }> = ({ t }) => {
  const el = useCanvas((g) => {
    if (t > 1.1) return;
    const a = Math.max(0, 1 - t / 1.1);
    if (t < 0.08) { g.fillStyle = `rgba(255,240,250,${0.8 * (1 - t / 0.08)})`; g.fillRect(0, 0, 1080, 1920); }
    g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 8;
    for (let i = 0; i < 26; i++) {
      const an = -Math.PI * (0.08 + 0.84 * ((i * 37) % 26) / 26), v = 900 + (i % 5) * 260;
      const x = 540 + Math.cos(an) * v * t, y = 1500 + Math.sin(an) * v * t + 1400 * t * t, sz = 26 + (i % 4) * 16;
      g.save(); g.translate(x, y); g.rotate(t * (6 + i));
      g.fillStyle = i % 3 ? "rgba(255,150,200,.9)" : "rgba(255,230,240,.95)";
      g.beginPath(); g.moveTo(0, -sz); g.lineTo(sz * 0.7, sz * 0.5); g.lineTo(-sz * 0.6, sz * 0.7); g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
  }, [t]);
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{el}</AbsoluteFill>;
};

/** o celular dela em close: os balões azuis dela empilhando (msgs) ou só o joinha dele (joinha) */
const Celular: React.FC<{ t: number; ate: number; modo: "msgs" | "joinha" }> = ({ t, ate, modo }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#3a1a3a"); f.addColorStop(1, "#120a18"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 16 + k;
    g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(170, 260, 740, 1420, 90); g.fill(); g.stroke();
    g.fillStyle = "#f4eef8"; g.beginPath(); g.roundRect(205, 300, 670, 1340, 60); g.fill();
    g.fillStyle = "#e0d6ea"; g.fillRect(205, 300, 670, 140); g.fillStyle = "#2a2a3a"; g.font = "800 52px sans-serif"; g.textAlign = "left"; g.fillText("Theo", 330, 390);
    g.fillStyle = "#1c1c24"; g.beginPath(); g.arc(270, 372, 42, 0, 7); g.fill(); // foto dele
    g.fillStyle = "#3a8ae8"; g.beginPath(); g.arc(300, 400, 14, 0, 7); g.fill(); // fone azul na foto
    const dela = modo === "msgs"
      ? ["bom dia ☀️", "viu meu story?", "tá aí?", "boa tarde", "oi?", "03:12 tá acordado?", "😢"]
      : ["fiz uma franja", "gostou?", "oi?"];
    const ritmo = modo === "msgs" ? 0.42 : 0.35;
    let y = 520;
    dela.forEach((m, i) => {
      const ti = i * ritmo; if (t < ti) return;
      const p = entra(t - ti, 0.1), w = 60 + m.length * 30;
      g.save(); g.translate(840 - w, y); g.scale(1, p);
      g.fillStyle = "#3a7ae8"; g.beginPath(); g.roundRect(0, 0, w, 100, 40); g.fill();
      g.fillStyle = "#fff"; g.font = "700 46px sans-serif"; g.fillText(m, 30, 66); g.restore();
      y += 125;
    });
    if (modo === "joinha") {
      const tj = dela.length * 0.35 + 0.4;
      if (t > tj) {
        const p = entra(t - tj, 0.12);
        g.save(); g.translate(240, y + 20); g.scale(p, p);
        g.fillStyle = "#d8d2e0"; g.beginPath(); g.roundRect(0, 0, 190, 150, 50); g.fill();
        g.font = "96px sans-serif"; g.fillText("👍", 45, 112); g.restore();
      }
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** quadro dentro do quadro: a janela do quarto dela, vista de fora */
const Janela: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, borderStyle: "solid", borderColor: "#4a3a5a", borderLeftWidth: 120, borderRightWidth: 120, borderTopWidth: 300, borderBottomWidth: 560, boxShadow: `inset 0 0 0 14px ${INK}` }} />
    <div style={{ position: "absolute", left: 120, right: 120, top: 300, bottom: 560, background: "linear-gradient(135deg, rgba(255,255,255,.16), rgba(255,255,255,0) 40%)" }} />
    <div style={{ position: "absolute", left: 60, right: 60, top: 1360, height: 60, background: "#5a4a6a", border: `12px solid ${INK}` }} />
  </AbsoluteFill>
);

/** o refrão: as luzes do parque girando e borrando (tontura) */
const LuzesGiram: React.FC<{ t: number }> = ({ t }) => {
  const el = useCanvas((g) => {
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const an = t * (0.9 + (i % 3) * 0.3) + i * 0.9, r = 300 + (i % 5) * 110;
      const x = 540 + Math.cos(an) * r, y = 820 + Math.sin(an) * r * 0.7;
      const gr = g.createRadialGradient(x, y, 0, x, y, 90); gr.addColorStop(0, FOGO_CORES[i % 5] + "aa"); gr.addColorStop(1, FOGO_CORES[i % 5] + "00");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 90, 0, 7); g.fill();
    }
  }, [t]);
  return <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.55, mixBlendMode: "screen" }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "aiaia",
  credito: "ADO / AIAIA",
  narracao: { fim: FIM_NARR, split: SPLIT, pausa: PAUSA },
  fimExtra: 4.5,
  volume: { voz: 0.16, refrao: 0.95, fim: 0.95 },
  banner: { t: 49.4, titulo: "AiAiA", subtitulo: "Ado", detalhe: "single (2026)", imagem: "aiaia/banner.png", cor: COR },
  abertura: { titulo: "AIAIA", artista: "Ado", cor: COR, ate: 2.4 },
  pergunta: { texto: "ELE DEVIA TER FALADO ANTES?", dur: 3.6, cor: COR },
  efeitos: {
    impactos: [11.8, 46.6, 69.3, 83.2],
    fundos: [{ de: 43.2, ate: 44.6, simbolo: "reticencias", cor: "#8a7aa8" }, { de: 46.7, ate: 47.7, simbolo: "!", cor: "#e86a9a" }, { de: 83.3, ate: 85.0, simbolo: "brilho", cor: "#ffd04a" }],
    tremores: [11.8, 46.6, 69.3],
  },
  cenas: [
    { // 1. noite dos fogos: ela chora no ombro dele na mureta; fogos no céu (o gancho)
      a: 0, nome: "terraco", etiqueta: "FOGOS.", cor: "#141838",
      elenco: [
        { quem: THEO, seed: 3, pos: T_THEO, facing: 1, expr: [[0, "olhaLado"], [3.0, "smile_closed"]], mais: () => ({ reach: 1 }) },
        { quem: LIA, seed: 5, pos: T_LIA, facing: -1, expr: [[0, "marejado"], [1.8, "chorando"]], maos: [[0, null], [1.8, "rosto"]],
          mais: (t) => ({ blink: false, encolher: t > 1.8 ? 0.2 * soluco(t, 1) : 0.1 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(T_MEIO, 3.6, 0.2, 44, 1.2), empurra: 0.05 }, { t0: 3.9, cam: close(T_LIA, 0.1), empurra: 0.07 }])(t),
      por_cima: (sec) => <Fogos sec={sec} alto={520} /> },
    { // 2. aos 8: na barraca de tiro ao alvo, ele mira; ela olha do lado
      a: 6.6, nome: "parqueDiversoes", etiqueta: "AOS 8.", trans: "pincel", cor: "#3a2050",
      elenco: [
        { quem: THEO_K, seed: 3, pos: P_TIRO, facing: 1, expr: [[0, "determined"], [1.8, "sweat"]], maos: "segurar", mais: () => ({ headTilt: -6 }) },
        { quem: LIA_K, seed: 5, pos: P_LIA_K, facing: 1, expr: [[0, "olhosGrandes"], [1.8, "feliz"]], maos: "peito" },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(P_MEIO_K, 3.8, -0.3, 44, 1.1), empurra: 0.05 }, { t0: 2.0, cam: closeK(P_TIRO, -0.1), empurra: 0.06 }])(t) },
    { // 3. errou nove, acertou o último (impacto); o prêmio: o coração de vidro (close desenhado)
      a: 10.2, nome: "parqueDiversoes", etiqueta: "DEZ TIROS.",
      elenco: [
        { quem: THEO_K, seed: 3, pos: P_TIRO, facing: 1, expr: [[0, "pained"], [1.6, "estrelas"]], maos: "segurar",
          escala: (t) => amassaEstica(t, [{ t: 1.6, tipo: "estica", forca: 0.12 }]), mais: (t) => ({ pulo: t > 1.6 && t < 1.9 ? 0.3 : 0 }) },
        { quem: LIA_K, seed: 5, pos: P_LIA_K, facing: 1, expr: [[0, "olhosGrandes"], [1.6, "apaixonado"]], maos: [[0, "boca"], [1.6, "peito"]] },
      ],
      cam: (t) => cortes([{ t0: 0, cam: closeK(P_TIRO, -0.1), empurra: 0.07 }, { t0: 1.6, cam: closeK(P_TIRO, 0.1), empurra: 0.1, treme: 0.08 }])(t),
      por_cima: (_s, t) => (t > 2.8 ? <Coracao t={t - 2.8} ate={2.4} modo="inteiro" kid /> : null) },
    { // 4. ele dá o coração sem falar nada e vira de lado; ela aperta contra o peito
      a: 15.3, nome: "parqueDiversoes", etiqueta: "SEM FALAR.",
      elenco: [
        { quem: THEO_K, seed: 3, pos: P_TIRO, facing: 1, expr: "envergonhado", maos: "nuca", look: 0.6 },
        { quem: LIA_K, seed: 5, pos: P_LIA_K, facing: 1, expr: [[0, "surprised"], [0.6, "apaixonado"]], maos: "peito", sinal: [[0.6, "coracao"]],
          escala: (t) => amassaEstica(t, [{ t: 0.6, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(P_MEIO_K, 3.6, 0.2, 44, 1.1), empurra: 0.05 }, { t0: 1.1, cam: closeK(P_LIA_K, 0.1), empurra: 0.06 }])(t) },
    { // 5. aos 17: o quarto dela de noite, o celular na mão
      a: 17.6, nome: "quartoRosa", etiqueta: "AOS 17.", trans: "pincel", cor: "#2a1a3a",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "pensativo"], [2.0, "nervous"]], mais: () => ({ prop: "phone" as const }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q_LIA, 3.4, 0.3, 44, 1.3), empurra: 0.05 }, { t0: 2.0, cam: close(Q_LIA, 0.1), empurra: 0.06 }])(t) },
    { // 6. mensagem de manhã, de tarde, de madrugada (close desenhado do celular); o rosto dela
      a: 21.7, nome: "quartoRosa", etiqueta: "ONLINE.",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "determined"], [3.0, "sweat"]], mais: () => ({ prop: "phone" as const }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, -0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => <Celular t={t} ate={3.0} modo="msgs" /> },
    { // 7. na escola: cabelo novo, risada alta; ele passa de fone, olhando pra baixo
      a: 26.0, nome: "salaAula", etiqueta: "OLHA PRA MIM.", trans: "pincel",
      elenco: [
        { quem: LIA, seed: 5, pos: A_LIA, facing: 1, expr: [[0, "grin"], [1.0, "laugh"], [3.6, "worried"]], maos: [[0, "boca"], [3.6, null]],
          escala: (t) => amassaEstica(t, [{ t: 1.0, tipo: "estica", forca: 0.06 }]) },
        { quem: THEO, seed: 3, pos: A_THEO, facing: -1, expr: "olhaBaixo", ouvindo: 90, look: 0.5 },
      ],
      cam: (t) => cortes([{ t0: 0, cam: { pos: [A_MEIO[0], 1.6, A_MEIO[2] + 4.4], look: [A_MEIO[0], 1.0, A_MEIO[2]], fov: 54 }, empurra: 0.04 }, { t0: 3.0, cam: close(A_LIA, 0.1), empurra: 0.06 }])(t) },
    { // 8. ele respondia com um joinha (close desenhado); às vezes, nem isso
      a: 30.8, nome: "quartoRosa", etiqueta: "👍", trans: "pincel", cor: "#2a1a3a",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "sad"], [2.6, "olhaBaixo"]], mais: () => ({ prop: "phone" as const }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, 0.1), empurra: 0.07 }])(t),
      por_cima: (_s, t) => <Celular t={t} ate={2.4} modo="joinha" /> },
    { // 9. dói raso: ela na janela, mão no peito (vista de fora, quadro dentro do quadro)
      a: 34.2, nome: "quartoRosa", etiqueta: "DÓI RASO.",
      elenco: [{ quem: LIA, seed: 5, pos: Q_JAN, expr: [[0, "pained"], [2.4, "marejado"]], maos: "peito", mais: () => ({ blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_JAN, 0.1, 2.9), empurra: 0.05 }])(t),
      por_cima: () => <Janela /> },
    { // 10. no parque, à noite: "você gosta de mim ou não?"
      a: 38.8, nome: "parqueDiversoes", etiqueta: "SIM OU NÃO?", trans: "pincel", cor: "#1a1030",
      elenco: [
        { quem: LIA, seed: 5, pos: P_LIA, facing: 1, expr: [[0, "determined"], [1.7, "worried"]], maos: "peito",
          mais: (t) => ({ fala: t > 1.7 ? 0.55 * Math.abs(Math.sin(t * 12)) : 0 }) },
        { quem: THEO, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "neutral"], [2.0, "surprised"]] },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(P_MEIO, 3.8, 0, 44, 1.25), empurra: 0.05 }, { t0: 1.7, cam: close(P_LIA, 0.1), empurra: 0.07 }])(t) },
    { // 11. silêncio: ele abre a boca e não sai nada (fundo "reticências")
      a: 42.5, nome: "parqueDiversoes", etiqueta: "SILÊNCIO.",
      elenco: [
        { quem: THEO, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "nervous"], [1.3, "sweat"]], maos: [[0, null], [1.3, "nuca"]],
          mais: (t) => ({ fala: t > 0.3 && t < 0.9 ? 0.5 : 0, encolher: 0.15 }) },
        { quem: LIA, seed: 5, pos: P_LIA, facing: 1, expr: "marejado", maos: "peito" },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(P_THEO, -0.1), empurra: 0.08 }])(t) },
    { // 12. ela joga o coração no chão (impacto, cacos); "fim de jogo"
      a: 45.1, nome: "parqueDiversoes", etiqueta: "FIM DE JOGO.",
      elenco: [
        { quem: LIA, seed: 5, pos: P_LIA, facing: 1, expr: [[0, "annoyed"], [1.5, "chorando"]], maos: [[0, "peito"], [1.5, "rosto"]],
          escala: (t) => amassaEstica(t, [{ t: 1.4, tipo: "amassa", forca: 0.12 }]), mais: (t) => ({ blink: false, encolher: t > 1.5 ? 0.22 * soluco(t, 1) : 0 }) },
        { quem: THEO, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "sweat"], [1.5, "assustado"]], mais: (t) => ({ pulo: t > 1.5 && t < 1.8 ? 0.2 : 0 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: baixo(P_MEIO, 3.0), empurra: 0.06 }, { t0: 1.5, cam: baixo(P_MEIO, 2.9), treme: 0.12 }, { t0: 2.4, cam: close(P_LIA, 0.1), empurra: 0.08 }])(t),
      por_cima: (_s, t) => (t > 1.5 ? <Cacos t={t - 1.5} /> : null) },
    { // 13. no fone dela, tocava AiAiA (banner desce)
      a: 49.4, nome: "parqueDiversoes", etiqueta: "AIAIA.",
      elenco: [{ quem: LIA, seed: 5, pos: P_LIA, facing: 1, expr: [[0, "chorando"], [1.2, "marejado"]], maos: [[0, "rosto"], [0.6, "orelha"]], ouvindo: 90, sinal: [[1.2, "nota"]],
        mais: () => ({ ...FONE_LIA, blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(P_LIA, 0.1), empurra: 0.07 }])(t) },
    { // 14. refrão sozinho: ela vem entre as barracas, luzes girando; ele parado lá atrás, olhando o chão
      a: "refrao", nome: "parqueDiversoes", cor: "#1a1030",
      elenco: [
        { quem: LIA, seed: 5, pos: [-0.4, 0, -5.6], expr: [[0, "chorando"], [3.8, "dazed"], [6.0, "berreiro"]], ouvindo: 90, anda: { vel: 0.5, dir: "vem" },
          mais: () => ({ ...FONE_LIA, blink: false, jeito: "largado" as const }) },
        { quem: THEO, seed: 3, pos: [1.2, 0, -6.6], facing: -1, expr: "olhaBaixo", maos: "bolso" },
      ],
      cam: { segue: 0, dist: 3.4, lado: 0.3, h: 1.3, alvoH: 0.9, fov: 46 },
      por_cima: (_s, t) => <LuzesGiram t={t} /> },
    { // 15. fato: um take só, sem cortes. Ela no quarto escuro, olhando a mesa vazia
      a: 52.4, nome: "quartoNoite", etiqueta: "UM TAKE SÓ.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, look: 0.5, expr: [[0, "olhaBaixo"], [3.6, "pensativo"], [5.6, "sad"], [7.6, "olhaLado"], [10.0, "marejado"]], maos: [[0, "peito"], [7.6, null]] }],
      cam: (t) => cortes([
        { t0: 0, cam: dois(Q_LIA, 3.4, 0.4, 44, 1.3), empurra: 0.04 },
        { t0: 3.6, cam: close(Q_LIA, -0.15), empurra: 0.05 },
        { t0: 7.6, cam: dois(Q_LIA, 3.2, -0.4, 42, 1.2), empurra: 0.04 },
        { t0: 10.0, cam: close(Q_LIA, 0.1), empurra: 0.07 },
      ])(t) },
    { // 16. uma semana depois, noite dos fogos: ele chega no terraço com a mão fechada; ela se vira
      a: 64.4, nome: "terraco", etiqueta: "UMA SEMANA.", trans: "pincel", cor: "#141838",
      elenco: [
        { quem: THEO, seed: 3, pos: T_ENTRA, expr: [[0, "nervous"], [3.0, "determined"]], maos: "segurar", anda: { vel: 0.35, dir: "direita" } },
        { quem: LIA, seed: 5, pos: T_LIA2, facing: -1, expr: [[0, "olhaBaixo"], [2.4, "surprised"]], escala: (t) => amassaEstica(t, [{ t: 2.4, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: { pos: [-0.9, 1.6, 1.9], look: [-0.9, 1.0, -2.8], fov: 54 }, empurra: 0.04 }])(t),
      por_cima: (sec) => <Fogos sec={sec} alto={460} /> },
    { // 17. a mão abre: o coração colado caco por caco (close desenhado, impacto); o rosto dela
      a: 69.2, nome: "terraco", etiqueta: "COLADO.", cor: "#141838",
      elenco: [
        { quem: THEO, seed: 3, pos: T_CHEGA, facing: 1, expr: "envergonhado", maos: "segurar" },
        { quem: LIA, seed: 5, pos: T_LIA2, facing: -1, expr: [[0, "olhosGrandes"], [3.7, "chorando"]], maos: [[0, null], [3.7, "peito"]], mais: () => ({ blink: false }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(T_LIA2, 0.1), empurra: 0.08 }])(t),
      por_cima: (sec, t) => (t < 3.6 ? <Coracao t={t} ate={3.6} modo="colado" abre={0.1} /> : <Fogos sec={sec} alto={460} />) },
    { // 18. inserto: naquela noite, ele voltou e catou cada caco do chão do parque
      a: 74.4, nome: "parqueDiversoes", trans: "pincel", cor: "#1a1030",
      elenco: [{ quem: THEO, seed: 3, pos: P_CATA, expr: [[0, "determined"], [2.0, "pained"]], maos: "segurar", look: -0.3, mais: () => ({ mode: "ajoelha" as const }) }],
      cam: (t) => cortes([{ t0: 0, cam: baixo(P_CATA, 3.0), empurra: 0.04 }, { t0: 2.0, cam: dois(P_CATA, 3.0, 0.3, 42, 1.0), empurra: 0.05 }])(t) },
    { // 18b. "não sabia falar. sabia colar.": de volta ao terraço, ele envergonhado
      a: 78.4, nome: "terraco", trans: "pincel", cor: "#141838",
      elenco: [
        { quem: THEO, seed: 3, pos: T_CHEGA, facing: 1, expr: [[0, "envergonhado"], [1.3, "smile_closed"]], maos: [[0, "nuca"], [1.3, null]] },
        { quem: LIA, seed: 5, pos: T_LIA2, facing: -1, expr: "chorando", maos: "peito", mais: () => ({ blink: false }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(T_CHEGA, -0.1), empurra: 0.07 }])(t),
      por_cima: (sec) => <Fogos sec={sec} alto={460} /> },
    { // 19. o gancho de novo: ela chora no ombro dele; triste, feliz e viva (fundo "brilho", impacto)
      a: 81.0, nome: "terraco", trans: "pincel", cor: "#141838",
      elenco: [
        { quem: THEO, seed: 3, pos: T_THEO, facing: 1, expr: [[0, "marejado"], [2.2, "smile_closed"]], mais: () => ({ reach: 1 }) },
        { quem: LIA, seed: 5, pos: T_LIA, facing: -1, expr: [[0, "chorando"], [2.9, "feliz"]], maos: [[0, "rosto"], [2.9, "peito"]],
          escala: (t) => amassaEstica(t, [{ t: 2.2, tipo: "estica", forca: 0.08 }]), mais: (t) => ({ blink: false, encolher: t < 2.9 ? 0.2 * soluco(t, 1) : 0 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(T_LIA, 0.1), empurra: 0.06 }, { t0: 2.2, cam: dois(T_MEIO, 3.6, -0.2, 44, 1.2), empurra: 0.05 }])(t),
      por_cima: (sec) => <Fogos sec={sec} forte alto={480} /> },
    { // 20. o coração colado refletindo os fogos; depois os dois na mureta, fogos enchendo o céu (a música fecha)
      a: 86.6, nome: "terraco", cor: "#141838",
      elenco: [
        { quem: THEO, seed: 3, pos: T_THEO, facing: 1, expr: "smile_closed", mais: () => ({ reach: 1 }) },
        { quem: LIA, seed: 5, pos: T_LIA, facing: -1, expr: [[0, "feliz"], [4.0, "smile_closed"]], maos: "peito" },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(T_MEIO, 4.4, 0, 54, 1.4), empurra: 0.03 }])(t),
      por_cima: (sec, t) => (t < 2.6 ? <Coracao t={t + 4} ate={2.6 + 4} modo="colado" /> : <Fogos sec={sec} forte alto={620} />) },
  ],
});
export const Aiaia = H.Video, AiaiaAudio = H.Audio, AIAIA_FRAMES = H.FRAMES;

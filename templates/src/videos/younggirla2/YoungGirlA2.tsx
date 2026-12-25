// "Young Girl A" (siinamota, 2013), versão 2 no molde novo: MESMA história e MESMOS áudios do vídeo antigo (videos/yga/).
// Na chamada pularam o nome da Mei e ninguém percebeu; na escola ela era só mais uma, a "Garota A" dos jornais do Japão.
// No fone dela toca Young Girl A (banner); o siinamota começou aos 14, sozinho, depois de sair da banda por bullying.
// A música fala de quem se sente sobrando: ela grita por dentro numa voz doce. Refrão sozinho (o último refrão) = ela
// sozinha sob o poste na chuva, e o Ren chegando. Ele não deu conselho: só perguntou o nome dela. 2023, a mais ouvida do
// Vocaloid; o siinamota partiu em 2015 (descanse em paz). No dia seguinte chamaram o nome dela: presente (eco da chamada).
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/young-girl-a-2/palavras.json).
// Áudio: o mesmo do vídeo antigo (split 38,95 s, pausa 4 s); na entrega, a trilha do young-girl-a_com_musica.mp4 substitui a renderizada.
// musicStart = 131,5 s no Root (igual ao antigo; só para a prévia).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";

const COR = "#4aa8d8";
const SPLIT = 38.95, PAUSA = 4; // igual ao vídeo antigo: o áudio final é a trilha mixada do young-girl-a_com_musica.mp4
const FONE_MEI = "#f4f2f8"; // a Mei ouve com um fone branco (o azul é só do garoto)

// ---------------- elenco ----------------
const REN = GAROTO, MEI = GAROTA;
const COLEGA = EXTRAS.amiga, COLEGA2 = EXTRAS.amigo, COLEGA3 = EXTRAS.colegial;
const PROF: Outfit = { jacket: "#6a5a8a", pants: "#3a3a4a", boots: "#2a2020", hat: "tufos", hair: "#5a4a3a", glasses: "#2a2a2a", fofo: true, seed: 23, gola: "#f4f0e8", golaForma: "camisa", punho: true };

// ---------------- câmeras (close ≤ 2,6 m; dois bonecos ≥ 3,9 m e fov ≥ 48) ----------------
const close = (p: V3, lado = 0, dist = 2.6): Plano => ({ pos: [p[0] + lado, p[1] + 1.2, p[2] + Math.min(dist, 2.6)], look: [p[0], p[1] + 1.15, p[2]], fov: 40 }); // cabeça inteira no quadro
const dois = (p: V3, dist = 4.0, lado = 0, fov = 48, y = 1.3): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + Math.max(dist, 3.9)], look: [p[0], p[1] + 0.9, p[2]], fov: Math.max(fov, 48) });
const baixo = (p: V3, dist = 2.6): Plano => ({ pos: [p[0] + 0.2, p[1] + 0.45, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 44 });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;
const SALA: Plano = { pos: [0.5, 1.6, 2.9], look: [0.3, 1.0, -2.6], fov: 52 }; // a sala do fundo, olhando a lousa
const meio = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

// ---------------- lugares ----------------
// salaAula: corredor [0; 0; -1,4]; lousa [0,6; 0; -6]
const A_MEI: V3 = [0.45, 0, -1.4], A_COL: V3 = [-0.55, 0, -1.4], A_REN: V3 = [-0.5, 0, -1.4], A_PROF: V3 = [0.6, 0, -5.4];
// corredorAzul: meio [0; 0; -1]
const C_MEI: V3 = [0.5, 0, -2.4], C_COL: V3 = [-0.7, 0, -1.6], C_COL2: V3 = [-0.75, 0, -3.4];
// ruaChuva: meio [0; 0; 0]
const R_MEI: V3 = [0.3, 0, -1.6];
// quartoNoite: centro [0,2; 0; 0,2]
const Q_MEI: V3 = [0.2, 0, 0.1];
// quartoEscuro: centro [0; 0; -1,6]
const E_MEI: V3 = [0, 0, -1.6];
// posteBanco: banco [0,4; 0,48; -1,45], poste [-0,6; 0; -0,6] (em pé na frente do banco, nunca sentados)
const P_MEI: V3 = [0.05, 0, -0.75], P_REN: V3 = [1.0, 0, -0.75], P_REN_LONGE: V3 = [2.7, 0, -0.75];
// parqueOutono: caminho [0; 0; 0]
const O_MEI: V3 = [-0.45, 0, -1.2], O_REN: V3 = [0.45, 0, -1.2];
// campoFlores: meio [0; 0; 0]
const F_MEI: V3 = [-0.45, 0, 0], F_REN: V3 = [0.45, 0, 0];

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const MAO = "'Segoe Print', 'Ink Free', 'Comic Sans MS', cursive";
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const entra = (t: number, t0 = 0) => Math.min(1, Math.max(0, (t - t0) / 0.15));
const u = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** a lista de chamada: "pula" = o visto vermelho desce linha por linha e PULA a Mei; "para" = o visto para no nome dela, com círculo */
const NOMES = ["AOKI", "ITO", "KATO", "MEI", "MORI", "SATO", "UENO"];
const Lista: React.FC<{ t: number; modo: "pula" | "para"; ate: number }> = ({ t, modo, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920);
    if (modo === "para") { f.addColorStop(0, "#f4d8a8"); f.addColorStop(1, "#c89a6a"); } else { f.addColorStop(0, "#5a6a8a"); f.addColorStop(1, "#2a2a44"); }
    g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.lineCap = "round";
    g.save(); g.translate(540, 1000); g.rotate(-0.04);
    g.fillStyle = "#fbf8ee"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.rect(-380, -560, 760, 1120); g.fill(); g.stroke();
    g.fillStyle = "#2a2a3a"; g.font = `800 58px ${MAO}`; g.textAlign = "left"; g.fillText("CHAMADA", -320, -460);
    g.strokeStyle = "rgba(80,90,160,.35)"; g.lineWidth = 4;
    const passo = modo === "pula" ? 0.3 : 0.32;
    NOMES.forEach((n, i) => {
      const y = -340 + i * 130;
      g.strokeStyle = "rgba(80,90,160,.35)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-330, y + 30); g.lineTo(330, y + 30); g.stroke();
      const ela = n === "MEI";
      g.fillStyle = ela && modo === "pula" ? "rgba(42,42,58,.55)" : "#2a2a3a"; g.font = `700 60px ${MAO}`; g.fillText(`${i + 1}. ${n}`, -300, y);
      // o visto: pula a linha dela; no "para", só a linha dela, com círculo
      const tv = 0.15 + i * passo;
      if (modo === "pula" && !ela && t > tv) { g.strokeStyle = "#d8323a"; g.lineWidth = 12; g.beginPath(); g.moveTo(190, y - 20); g.lineTo(220, y + 10); g.lineTo(280, y - 50); g.stroke(); g.strokeStyle = "rgba(80,90,160,.35)"; g.lineWidth = 4; }
      if (modo === "para" && ela) {
        const c = u(t, 0.5, 1.1);
        if (c > 0) { g.strokeStyle = "#d8323a"; g.lineWidth = 12; g.beginPath(); g.ellipse(-180, y - 18, 190, 70, -0.05, -0.5, -0.5 + c * Math.PI * 2.05); g.stroke(); }
        if (t > 1.2) { g.strokeStyle = "#d8323a"; g.lineWidth = 14; g.beginPath(); g.moveTo(190, y - 20); g.lineTo(220, y + 10); g.lineTo(280, y - 50); g.stroke(); }
      }
    });
    // a caneta descendo
    const iCan = modo === "pula" ? Math.min(NOMES.length - 1, (t - 0.15) / passo) : Math.min(3, (t - 0.0) / 0.25);
    const yc = -340 + Math.max(0, iCan) * 130;
    g.save(); g.translate(300, yc - 60); g.rotate(0.6); g.fillStyle = "#d8323a"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(-22, -260, 44, 240, 14); g.fill(); g.stroke();
    g.fillStyle = "#f4e4c8"; g.beginPath(); g.moveTo(-22, -20); g.lineTo(22, -20); g.lineTo(0, 30); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.restore();
  }, [t, modo]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o jornal: "GAROTA A, 15" e uma tarja preta no lugar do rosto e do nome */
const Jornal: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#2a2e44"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(180,200,255,.25)"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = (i * 137 + t * 600) % 1200 - 60, y = (i * 241 + t * 1400) % 2000 - 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 20, y + 70); g.stroke(); } // chuva
    g.save(); g.translate(540, 980); g.rotate(0.05 + Math.sin(t * 1.5) * 0.01);
    g.fillStyle = "#ece6d6"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.rect(-400, -580, 800, 1160); g.fill(); g.stroke();
    g.fillStyle = "#1c1c22"; g.font = "900 96px Georgia, serif"; g.textAlign = "center"; g.fillText("GAROTA A, 15", 0, -420);
    g.fillRect(-340, -380, 680, 10);
    g.fillStyle = "#c8c2b2"; g.fillRect(-340, -330, 380, 420); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(-340, -330, 380, 420);
    g.fillStyle = "#8a8478"; g.beginPath(); g.arc(-150, -180, 90, 0, 7); g.fill(); g.beginPath(); g.ellipse(-150, 40, 140, 110, 0, Math.PI, 0); g.fill(); // silhueta
    const tarja = u(t, 0.5, 0.7);
    g.fillStyle = "#0a0a0e"; g.fillRect(-310, -210, 320 * tarja, 70); // tarja nos olhos
    g.fillStyle = "rgba(40,40,48,.6)"; for (let i = 0; i < 9; i++) { g.fillRect(80, -320 + i * 48, 260 - (i % 3) * 30, 20); g.fillRect(-340, 140 + i * 46, 680 - (i % 4) * 60, 20); }
    if (t > 0.9) { g.fillStyle = "#0a0a0e"; g.fillRect(-340, 186, 300 * u(t, 0.9, 1.1), 28); } // o nome riscado no texto
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o celular tocando: Young Girl A, siinamota, com a onda do som e "Kagamine Rin · 2013" */
const Tocando: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#101428"; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(90,170,230,.22)"; g.beginPath(); g.ellipse(540, 960, 620, 820, 0, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
    g.fillStyle = "#f4f2fa"; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
    g.fillStyle = COR; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(330, 480, 420, 420, 30); g.fill(); g.stroke();
    g.fillStyle = "#ffe46a"; g.beginPath(); g.arc(540, 690, 120, 0, 7); g.fill(); g.stroke(); // capa desenhada (nossa, sem arte oficial)
    g.fillStyle = INK; g.font = `800 140px ${MAO}`; g.textAlign = "center"; g.fillText("A", 540, 740);
    g.fillStyle = "#2a2a3a"; g.font = `800 52px ${MAO}`; g.fillText("Young Girl A", 540, 990);
    g.fillStyle = "#6a6a80"; g.font = `700 40px ${MAO}`; g.fillText("siinamota", 540, 1050);
    g.fillStyle = COR; for (let i = 0; i < 18; i++) { const h = 20 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 90; g.fillRect(310 + i * 26, 1180 - h / 2, 16, h); } // onda
    g.fillStyle = "#8a8aa0"; g.font = `700 38px ${MAO}`; g.fillText("Kagamine Rin · 2013", 540, 1330);
    g.fillStyle = "#ffe46a"; g.font = `800 70px ${MAO}`; for (let i = 0; i < 3; i++) { const y = 380 - ((t * 160 + i * 140) % 420); g.globalAlpha = Math.max(0, 1 - ((t * 160 + i * 140) % 420) / 420); g.fillText("♪", 860 - i * 60, y + 100); } g.globalAlpha = 1;
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o teclado sozinho na mesa, à luz do abajur: as teclas afundando, notas subindo (ele, aos 14, fazendo música sozinho) */
const Teclado: React.FC<{ t: number; ate: number; tributo?: boolean }> = ({ t, ate, tributo }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 760, 60, 540, 900, 1100); f.addColorStop(0, tributo ? "#4a3a6a" : "#f0b870"); f.addColorStop(1, "#141224"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    if (tributo) { // varal de luzinhas
      g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(-20, 420); g.quadraticCurveTo(540, 640, 1100, 420); g.stroke();
      for (let i = 0; i < 12; i++) { const x = 40 + i * 90, y = 420 + 220 * 4 * (x / 1080) * (1 - x / 1080) * 0.8; const a = 0.6 + 0.4 * Math.sin(t * 3 + i); g.fillStyle = `rgba(255,214,120,${a})`; g.beginPath(); g.arc(x, y + 30, 18, 0, 7); g.fill(); g.fillStyle = `rgba(255,214,120,${a * 0.25})`; g.beginPath(); g.arc(x, y + 30, 46, 0, 7); g.fill(); }
    }
    g.fillStyle = "#5a3a2a"; g.fillRect(0, 1260, 1080, 660); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 1260); g.lineTo(1080, 1260); g.stroke(); // mesa
    g.lineJoin = "round"; g.lineWidth = 14 + k; g.fillStyle = "#2a2a34"; g.beginPath(); g.roundRect(90, 1010, 900, 300, 30); g.fill(); g.stroke();
    for (let i = 0; i < 14; i++) { const x = 130 + i * 59, baixa = !tributo && Math.floor(t * 4 + i * 2.3) % 7 === 0; g.fillStyle = baixa ? "#c8d8f0" : "#f8f6f0"; g.strokeStyle = INK; g.lineWidth = 6; g.fillRect(x, 1110 + (baixa ? 8 : 0), 55, 180); g.strokeRect(x, 1110 + (baixa ? 8 : 0), 55, 180); }
    for (let i = 0; i < 13; i++) { if (i % 7 === 2 || i % 7 === 6) continue; g.fillStyle = "#141418"; g.fillRect(170 + i * 59, 1110, 34, 110); }
    if (tributo) { // um fone em cima do teclado
      g.strokeStyle = INK; g.lineWidth = 16; g.beginPath(); g.arc(540, 1010, 120, Math.PI, 0); g.stroke(); g.fillStyle = "#f4f2f8"; g.lineWidth = 10;
      for (const x of [420, 660]) { g.beginPath(); g.ellipse(x, 1010, 46, 60, 0, 0, 7); g.fill(); g.stroke(); }
    } else {
      g.fillStyle = "#fff4d8"; g.font = `800 90px ${MAO}`; g.textAlign = "center";
      for (let i = 0; i < 4; i++) { const p = (t * 0.6 + i * 0.25) % 1; g.globalAlpha = 1 - p; g.fillText(i % 2 ? "♫" : "♪", 280 + i * 170, 960 - p * 520); } g.globalAlpha = 1;
    }
  }, [t, tributo]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** 2023: a música vira a mais ouvida do Vocaloid; janelinhas de gente acendendo uma a uma (milhões se sentiram vistos) */
const Milhoes: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#1a2040"; g.fillRect(0, 0, 1080, 1920);
    const acesas = Math.floor(u(t, 0.2, 3.0) * 60);
    for (let i = 0; i < 60; i++) { // janelas de prédio com uma cabecinha ouvindo
      const x = 90 + (i % 6) * 155, y = 420 + Math.floor(i / 6) * 120, on = ((i * 37) % 60) < acesas;
      g.fillStyle = on ? "#ffd98a" : "#2a3058"; g.strokeStyle = INK; g.lineWidth = 6; g.fillRect(x, y, 120, 92); g.strokeRect(x, y, 120, 92);
      if (on) { g.fillStyle = "#3a2a3a"; g.beginPath(); g.arc(x + 60, y + 62, 22, 0, 7); g.fill(); g.strokeStyle = COR; g.lineWidth = 5; g.beginPath(); g.arc(x + 60, y + 60, 28, Math.PI, 0); g.stroke(); }
    }
    g.save(); g.translate(540, 1640); g.scale(1 + 0.05 * Math.sin(t * 6), 1 + 0.05 * Math.sin(t * 6));
    g.fillStyle = "#ffe46a"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.roundRect(-330, -110, 660, 220, 60); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = `900 76px ${MAO}`; g.textAlign = "center"; g.fillText("Nº 1 · 2023", 0, 0); g.font = `800 50px ${MAO}`; g.fillText("VOCALOID", 0, 70);
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** chuva por cima da cena 3D (forca 0..1) */
const Chuva: React.FC<{ sec: number; forca?: number }> = ({ sec, forca = 1 }) => {
  const el = useCanvas((g) => {
    g.strokeStyle = "rgba(200,215,255,.55)"; g.lineWidth = 3; g.lineCap = "round";
    const n = Math.round(70 * forca);
    for (let i = 0; i < n; i++) { const x = (i * 163 + sec * 380) % 1180 - 50, y = (i * 271 + sec * 1700) % 2050 - 60; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 18, y + 80); g.stroke(); }
  }, [Math.floor(sec * 30), forca]);
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{el}</AbsoluteFill>;
};

/** quadro dentro do quadro: a janela do quarto vista de fora, com chuva no vidro */
const Janela: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, borderStyle: "solid", borderColor: "#2a3050", borderLeftWidth: 120, borderRightWidth: 120, borderTopWidth: 320, borderBottomWidth: 560, boxShadow: `inset 0 0 0 14px ${INK}` }} />
    <div style={{ position: "absolute", left: 120, right: 120, top: 320, bottom: 560, background: "linear-gradient(135deg, rgba(160,190,255,.18), rgba(255,255,255,0) 45%)" }} />
    <div style={{ position: "absolute", left: 532, width: 16, top: 320, bottom: 560, background: INK }} />
    <div style={{ position: "absolute", left: 60, right: 60, top: 1360, height: 60, background: "#3a4060", border: `12px solid ${INK}` }} />
  </AbsoluteFill>
);

/** manhã na sala de aula: sol entrando pela janela */
const Sol: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen",
    background: "linear-gradient(115deg, rgba(255,210,140,.5) 0%, rgba(255,190,120,.2) 35%, rgba(0,0,0,0) 65%), radial-gradient(ellipse 900px 700px at 15% 12%, rgba(255,236,180,.45), rgba(0,0,0,0) 70%)" }} />
);

const fone = (de = 0) => (t: number) => (t >= de ? { fone: "orelha" as const, foneCor: FONE_MEI } : {});

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "young-girl-a-2",
  credito: "SIINAMOTA / YOUNG GIRL A",
  narracao: { fim: 61.81, split: SPLIT, pausa: PAUSA },
  fimExtra: 1.8, // 61,81 + 4 + 1,8 = 67,61 s, a duração do vídeo antigo
  volume: { voz: 0.16, refrao: 0.95, fim: 0.9 },
  banner: { t: 14.3, titulo: "Young Girl A", subtitulo: "siinamota", detalhe: "Single (2013)", imagem: "young-girl-a-2/banner.png", cor: COR },
  abertura: { titulo: "YOUNG GIRL A", artista: "siinamota", cor: COR, ate: 2.4 },
  pergunta: { texto: "ALGUÉM JÁ REPAROU EM VOCÊ QUANDO NINGUÉM MAIS REPARAVA?", dur: 2.2, cor: COR },
  efeitos: {
    impactos: [0.05, 9.26, 32.2, 43.64, 59.0],
    fundos: [{ de: 3.72, ate: 4.9, simbolo: "nuvem", cor: "#5a6a9a" }, { de: 30.74, ate: 31.7, simbolo: "raio", cor: "#8a6ac8" }, { de: 43.7, ate: 44.5, simbolo: "?", cor: "#e8b040" }],
    tremores: [32.2],
  },
  cenas: [
    { // 1. a lista de chamada: o visto vermelho pula o nome dela (sob o cartão de abertura); ninguém percebe; nem ela reclama
      a: 0, nome: "salaAula", etiqueta: "SEM NOME.", cor: "#2a2a44",
      elenco: [
        { quem: MEI, seed: 5, pos: A_MEI, facing: -1, expr: [[0, "neutral"], [2.4, "olhaLado"], [3.72, "linha"], [4.4, "olhaBaixo"]], maos: [[0, "bolso"], [3.72, "nuca"]], mais: (t) => ({ encolher: t > 3.72 ? 0.2 : 0 }) },
        { quem: COLEGA, seed: 11, pos: A_COL, facing: -1, expr: [[0, "laugh"], [1.4, "grin"], [3.0, "olhaLado"]], maos: "boca", look: -0.5 },
        { quem: PROF, seed: 23, pos: A_PROF, expr: [[0, "neutral"], [2.0, "stern"]], maos: "segurar" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: SALA, empurra: 0.04 },
        { t0: 2.4, cam: dois(meio(A_MEI, A_COL), 4.0, 0.2, 48), empurra: 0.05 },
        { t0: 3.72, cam: close(A_MEI, 0.15), empurra: 0.07 },
      ])(t),
      por_cima: (_s, t) => (t < 2.4 ? <Lista t={t} modo="pula" ate={2.4} /> : null) },
    { // 2. no corredor, só mais uma: ela anda e os colegas nem olham; "sem nome"
      a: 5.24, nome: "corredorAzul", etiqueta: "SÓ MAIS UMA.", trans: "pincel", cor: "#101830",
      elenco: [
        { quem: MEI, seed: 5, pos: C_MEI, expr: [[0, "olhaBaixo"], [1.4, "linha"], [2.56, "sad"]], maos: "bolso", anda: { vel: 0.45, dir: "vem", r: 0.5 }, mais: (t) => ({ encolher: t > 2.56 ? 0.2 : 0.1 }) },
        { quem: COLEGA2, seed: 8, pos: C_COL, facing: -1, expr: [[0, "laugh"], [1.5, "grin"]], maos: "acenar", look: -0.6 },
        { quem: COLEGA3, seed: 70, pos: C_COL2, facing: 1, expr: [[0, "smile"], [1.6, "laugh"]], maos: "segurar", look: 0.4 },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois([0, 0, -2.2], 5.0, 0.3, 50, 1.5), empurra: 0.04 },
        { t0: 2.56, cam: close([C_MEI[0], 0, C_MEI[2] + 1.45], 0.1), empurra: 0.06 },
      ])(t) },
    { // 3. a "Garota A" dos jornais do Japão: o jornal com a tarja (impacto em "Garota A"); ela na rua de chuva
      a: 8.82, nome: "ruaChuva", etiqueta: "GAROTA A.", trans: "pincel", cor: "#1a1e30",
      elenco: [{ quem: MEI, seed: 5, pos: R_MEI, expr: [[0, "olhaBaixo"], [3.2, "sad"]], maos: "bolso", anda: { vel: 0.4, dir: "vem", r: 0.6 }, mais: () => ({ molhado: true }) }],
      cam: (t) => cortes([
        { t0: 0, cam: dois([R_MEI[0], 0, R_MEI[2] + 0.5], 4.4, 0.4, 48, 1.5), empurra: 0.03 },
        { t0: 3.2, cam: close([R_MEI[0], 0, R_MEI[2] + 1.5], 0.1), empurra: 0.06 },
      ])(t),
      por_cima: (sec, t) => (t > 0.3 && t < 3.2 ? <Jornal t={t - 0.3} ate={3.2 - 0.3} /> : <Chuva sec={sec} />) },
    { // 4. no quarto, ela põe o fone: toca Young Girl A (banner); o celular tocando, "Kagamine Rin, 2013"
      a: 13.3, nome: "quartoNoite", etiqueta: "NO FONE DELA.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: MEI, seed: 5, pos: Q_MEI, expr: [[0, "olhaBaixo"], [1.0, "smile_closed"], [2.9, "linha"]], maos: [[0, "segurar"], [0.5, "orelha"], [2.9, null]], ouvindo: 84, sinal: [[1.0, "nota"]], mais: fone(0.5),
        escala: (t) => amassaEstica(t, [{ t: 1.0, tipo: "estica", forca: 0.08 }]) }],
      cam: (t) => cortes([
        { t0: 0, cam: close(Q_MEI, 0.1), empurra: 0.06 },
        { t0: 3.54, cam: close(Q_MEI, -0.1), empurra: 0.05 },
      ])(t),
      por_cima: (_s, t) => (t > 3.54 && t < 6.1 ? <Tocando t={t - 3.54} ate={6.1 - 3.54} /> : null) },
    { // 5. ele começou aos 14, sozinho (o teclado na mesa), depois de sair da banda por bullying. "Era a Mei inteira."
      a: 19.42, nome: "quartoNoite", etiqueta: "AOS 14.",
      elenco: [{ quem: MEI, seed: 5, pos: Q_MEI, expr: [[0, "linha"], [2.98, "sad"], [4.84, "olhaBaixo"], [6.12, "marejado"]], maos: [[0, "orelha"], [4.84, "peito"]], ouvindo: 84, mais: (t) => ({ ...fone()(t), blink: t < 6.12, encolher: t > 4.84 ? 0.2 : 0 }) }],
      cam: (t) => cortes([
        { t0: 0, cam: close(Q_MEI, 0.1), empurra: 0.05 },
        { t0: 2.98, cam: close(Q_MEI, 0.15), empurra: 0.06 },
        { t0: 6.12, cam: close(Q_MEI, -0.12, 2.45), empurra: 0.08 },
      ])(t),
      por_cima: (_s, t) => (t < 2.98 ? <Teclado t={t} ate={2.98} /> : null) },
    { // 6. quem se sente sobrando: vista de fora pela janela com chuva; "vai passar" (raio); ela grita por dentro (impacto, tremor);
      //    a ironia: uma voz doce de robô dizendo o que a gente cala
      a: 26.82, nome: "quartoEscuro", etiqueta: "SOBRANDO.", trans: "pincel", cor: "#101428",
      elenco: [{ quem: MEI, seed: 5, pos: E_MEI, expr: [[0, "sad"], [2.72, "annoyed"], [5.2, "chorando"], [7.88, "linha"], [9.28, "olhaLado"], [10.48, "marejado"]],
        maos: [[0, "orelha"], [2.72, "nuca"], [5.2, "rosto"], [7.88, null], [10.48, "boca"]],
        mais: (t) => ({ ...fone()(t), blink: t < 5.2 || t > 7.88, encolher: t > 5.2 && t < 7.88 ? 0.25 * soluco(t, 1) : 0 }),
        escala: (t) => amassaEstica(t, [{ t: 5.38, tipo: "estica", forca: 0.12 }]) }],
      cam: (t) => cortes([
        { t0: 0, cam: dois(E_MEI, 4.0, 0.3, 48, 1.4), empurra: 0.04 },
        { t0: 2.72, cam: close(E_MEI, 0.15), empurra: 0.06 },
        { t0: 5.38, cam: close(E_MEI, 0.15, 2.45), empurra: 0.1, treme: 0.1 },
        { t0: 7.88, cam: close(E_MEI, -0.15), empurra: 0.05 },
        { t0: 10.48, cam: close(E_MEI, 0.1, 2.45), empurra: 0.08 },
      ])(t),
      por_cima: (sec, t) => (t < 2.72 ? <><Chuva sec={sec} forca={0.8} /><Janela /></> : null) },
    { // 7. REFRÃO SOZINHO (4 s, como no antigo): ela sozinha sob o poste, na chuva, de olho fechado; o Ren chega andando pela calçada
      a: "refrao", nome: "posteBanco", trans: "pincel", cor: "#141a30",
      elenco: [
        { quem: MEI, seed: 5, pos: P_MEI, expr: [[0, "marejado"], [1.2, "smile_closed"], [2.6, "sad"], [3.4, "olhaLado"]], maos: [[0, "orelha"], [2.6, "bolso"]], ouvindo: 84,
          mais: (t) => ({ ...fone()(t), molhado: true, look: t > 3.4 ? 0.7 : 0, encolher: 0.15 }) },
        { quem: REN, seed: 3, pos: P_REN_LONGE, expr: [[0, "neutral"], [3.0, "pensativo"]], maos: "bolso", anda: { vel: 0.5, dir: "esquerda", r: 0.4, de: 0.4 }, mais: () => ({ molhado: true }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(P_MEI, 4.4, 0.6, 50, 1.6), empurra: 0.05 },
        { t0: 1.2, cam: close(P_MEI, 0.1), empurra: 0.08 },
        { t0: 2.2, cam: baixo(P_MEI, 2.6), empurra: 0.05 },
        { t0: 2.9, cam: dois(meio(P_MEI, P_REN), 4.6, 0.3, 50, 1.4), empurra: 0.03 },
      ])(t),
      por_cima: (sec) => <Chuva sec={sec} /> },
    { // 8. o Ren reparou: para do lado dela (em pé, ~0,95 m); não dá conselho; só pergunta o nome dela (impacto, "?")
      a: 39.2, nome: "posteBanco", etiqueta: "O REN REPAROU.",
      elenco: [
        { quem: MEI, seed: 5, pos: P_MEI, facing: 1, expr: [[0, "olhaLado"], [1.16, "linha"], [4.44, "olhosGrandes"], [5.0, "surprised"]], maos: "bolso",
          mais: (t) => ({ molhado: true, look: 0.6, encolher: t < 4.44 ? 0.15 : 0 }), escala: (t) => amassaEstica(t, [{ t: 4.44, tipo: "estica", forca: 0.12 }]) },
        { quem: REN, seed: 3, pos: P_REN, facing: -1, expr: [[0, "pensativo"], [1.16, "neutral"], [2.58, "smile_closed"], [3.66, "smile"]], maos: [[0, "bolso"], [2.58, null]],
          mais: (t) => ({ molhado: true, look: -0.6, fala: t > 3.66 && t < 4.6 ? 0.5 * Math.abs(Math.sin(t * 12)) : 0 }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(P_MEI, P_REN), 4.2, 0, 48, 1.35), empurra: 0.05 },
        { t0: 2.58, cam: close(P_REN, -0.12), empurra: 0.07 },
        { t0: 4.44, cam: close(P_MEI, 0.12), empurra: 0.1, treme: 0.08 },
      ])(t),
      por_cima: (sec, t) => <Chuva sec={sec} forca={Math.max(0.15, 1 - t / 5.4)} /> },
    { // 9. 2023: a mais ouvida do Vocaloid (janelas de gente acendendo); os dois de dia no parque, dividindo a música
      a: 44.62, nome: "parqueOutono", etiqueta: "2023.", trans: "pincel", cor: "#f0c890",
      elenco: [
        { quem: MEI, seed: 5, pos: O_MEI, facing: 1, expr: [[0, "smile_closed"], [3.9, "feliz"]], maos: "orelha", ouvindo: 84, mais: fone() },
        { quem: REN, seed: 3, pos: O_REN, facing: -1, expr: [[0, "smile"], [3.9, "smile_closed"]], maos: "orelha", ouvindo: 84 },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(O_MEI, O_REN), 4.4, 0.2, 50, 1.45), empurra: 0.04 },
        { t0: 3.9, cam: close(O_MEI, 0.12), empurra: 0.07 },
      ])(t),
      por_cima: (_s, t) => (t > 0.3 && t < 3.9 ? <Milhoes t={t - 0.3} ate={3.9 - 0.3} /> : null) },
    { // 10. o siinamota partiu em 2015, com 20 anos: os dois quietos no campo de flores, de noite; o teclado com o fone sob as luzinhas
      a: 50.56, nome: "campoFlores", etiqueta: "DESCANSE EM PAZ.", trans: "pincel", cor: "#141a34",
      elenco: [
        { quem: MEI, seed: 5, pos: F_MEI, expr: [[0, "linha"], [2.24, "sad"]], maos: "peito", mais: () => ({ look: 0.2 }) },
        { quem: REN, seed: 3, pos: F_REN, expr: [[0, "linha"], [2.24, "olhaBaixo"]], maos: "bolso" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(F_MEI, F_REN), 5.0, 0.4, 52, 1.6), empurra: 0.03 },
        { t0: 2.24, cam: close(F_MEI, 0.12), empurra: 0.06 },
      ])(t),
      por_cima: (_s, t) => (t > 3.9 ? <Teclado t={t - 3.9} ate={9} tributo /> : null) },
    { // 11. no dia seguinte, chamaram o nome dela (o visto para no nome, com círculo): "presente" (impacto); você tem nome; fala com alguém
      a: 56.28, nome: "salaAula", etiqueta: "PRESENTE.", trans: "pincel", cor: "#f0d8a0",
      elenco: [
        { quem: MEI, seed: 5, pos: A_MEI, facing: -1, expr: [[0, "olhaBaixo"], [1.18, "pensativo"], [2.72, "olhosGrandes"], [2.95, "feliz"], [3.58, "smile"], [4.66, "smile_closed"]], maos: [[0, "bolso"], [2.72, "acenar"], [4.66, null]],
          escala: (t) => amassaEstica(t, [{ t: 2.72, tipo: "estica", forca: 0.14 }]) },
        { quem: REN, seed: 3, pos: A_REN, facing: 1, expr: [[0, "neutral"], [1.2, "olhaLado"], [2.72, "smile"], [4.66, "feliz"]], maos: "bolso", look: 0.5 },
        { quem: PROF, seed: 23, pos: A_PROF, expr: [[0, "neutral"], [1.2, "smile_closed"], [2.72, "smile"]], maos: "segurar" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: SALA, empurra: 0.04 },
        { t0: 2.72, cam: close(A_MEI, 0.12), empurra: 0.09, treme: 0.06 },
        { t0: 3.58, cam: close(A_MEI, -0.1), empurra: 0.06 },
        { t0: 4.66, cam: dois(meio(A_MEI, A_REN), 4.2, 0.2, 48, 1.35), empurra: 0.03 },
      ])(t),
      por_cima: (_s, t) => (t > 0.2 && t < 2.72 ? <Lista t={t - 0.2} modo="para" ate={2.72 - 0.2} /> : <Sol />) },
  ],
});
export const YoungGirlA2 = H.Video, YoungGirlA2Audio = H.Audio, YOUNGGIRLA2_FRAMES = H.FRAMES;

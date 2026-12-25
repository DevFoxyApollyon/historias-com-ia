// "Tek It" (Cafuné, 2019), versão 2 no molde: MESMA história e MESMOS áudios do vídeo de 03/12/2026 (videos/tekit/).
// Às 3 da manhã ela olha a lua; quando a lua some atrás da nuvem, o humor dela some junto, pensando nele. Lembrança do
// telhado: ela olhando ele, ele olhando o celular; era sempre ela que ligava, esperava, segurava a mão. A cabeça já
// entendeu, o coração ainda não. No fone, Tek It (banner); fato: a dupla de Nova York, o nome "cafuné" (o carinho que ela
// nunca recebeu), 2019 feita em casa, o TikTok em 2022, 4x platina. "Take it" = aceitar: ela pega as coisas e vai embora,
// mas na rua ainda olha a janela dele uma vez. Ir embora é uma decisão; esquecer leva mais tempo. E você?
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/tek-it-2/palavras.json).
// Áudio: o mesmo do vídeo antigo (narracao.mp3 + musica.mp3 de audio/musica/tek-it/): narração corrida, sem buraco
// (sem refrão sozinho); a música sobe no fim. musicStart = 0 no Root (igual ao antigo).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano } from "../comum/animacao";

const COR = "#8a7ae0";
const FIM_NARR = 76.6;

// ---------------- elenco ----------------
const THEO = GAROTO, LIA = GAROTA;
const LIA_MOCHILA: Outfit = { ...GAROTA, mochila: "#c8607a" };
const FONE_LIA = "#f2f2f2"; // fone branco da Lia (o azul é só do Theo)

// ---------------- câmeras (close ≤ 2,6 m; dois bonecos ≥ 3,9 m e fov ≥ 48) ----------------
const close = (p: V3, lado = 0, dist = 2.55): Plano => ({ pos: [p[0] + lado, p[1] + 1.2, p[2] + Math.min(dist, 2.6)], look: [p[0], p[1] + 1.15, p[2]], fov: 44 }); // cabeça inteira no quadro
const dois = (p: V3, dist = 4.0, lado = 0, fov = 48, y = 1.3): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + Math.max(dist, 3.9)], look: [p[0], p[1] + 0.9, p[2]], fov: Math.max(fov, 48) });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;
const meio = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
/** distância andada (igual ao molde: rampa de 0,5 s) */
const andou = (t: number, vel: number, r = 0.5) => (t <= 0 ? 0 : t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));

// ---------------- lugares ----------------
const Q_JAN: V3 = [0, 0, -1.3], Q_LIA: V3 = [0.2, 0, 0.2];                 // quartoNoite: janela, centro
const TE_LIA: V3 = [-0.4, 0.75, 0.2];                                      // telhadoEstrelas: telhado
const M_LIA: V3 = [-1.0, 0, -2.85], M_THEO: V3 = [0.0, 0, -2.85];          // terraco: na frente da mureta (1,0 m)
const R_LIA: V3 = [0.2, 0, -2.6];                                          // ruaNoite: meio, mais ao fundo (anda "vem")
const V_LIA = 0.5;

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
const Camada: React.FC<{ t: number; ate: number; children: React.ReactNode }> = ({ t, ate, children }) => <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{children}</AbsoluteFill>;

/** céu noturno de fundo dos closes */
const ceu = (g: CanvasRenderingContext2D, a = "#0c1030", b = "#2a2058") => {
  const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 263) % 1080, (i * 157) % 1300, 2 + (i % 3), 0, 7); g.fill(); }
};
/** lua cheia desenhada (com crateras) */
const lua = (g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number) => {
  g.fillStyle = "rgba(240,236,200,.18)"; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill();
  g.fillStyle = "#f6f0d0"; g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "rgba(190,180,140,.5)"; for (const [dx, dy, rr] of [[-0.3, -0.2, 0.18], [0.25, 0.1, 0.12], [-0.05, 0.35, 0.1]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, rr * r, 0, 7); g.fill(); }
};
/** nuvem de pincel */
const nuvem = (g: CanvasRenderingContext2D, x: number, y: number, s: number, k: number) => {
  g.fillStyle = "#3a3a6a"; g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath();
  g.arc(x - 160 * s, y, 110 * s, Math.PI * 0.5, Math.PI * 1.5); g.arc(x - 40 * s, y - 90 * s, 130 * s, Math.PI, Math.PI * 1.9);
  g.arc(x + 130 * s, y - 40 * s, 120 * s, Math.PI * 1.3, Math.PI * 0.5); g.closePath(); g.fill(); g.stroke();
};
/** corpo do celular */
const celular = (g: CanvasRenderingContext2D, k: number, tela = "#f4f2fa") => {
  g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
  g.fillStyle = tela; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
};

/** o relógio do criado-mudo: 03:00 piscando, a lua na janela atrás */
const Relogio: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    ceu(g, "#080a20", "#1a1640");
    lua(g, 760, 520, 120, k);
    g.strokeStyle = INK; g.lineWidth = 22; g.beginPath(); g.rect(120, 200, 840, 860); g.moveTo(540, 200); g.lineTo(540, 1060); g.moveTo(120, 630); g.lineTo(960, 630); g.stroke(); // janela
    g.fillStyle = "#2a1e30"; g.fillRect(0, 1060, 1080, 860);
    g.fillStyle = "#3a2a3a"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.roundRect(240, 1220, 600, 360, 50); g.fill(); g.stroke();
    g.fillStyle = "#120a10"; g.beginPath(); g.roundRect(290, 1270, 500, 260, 30); g.fill();
    g.fillStyle = "#ff3a3a"; g.font = `800 190px ${MAO}`; g.textAlign = "center";
    g.fillText(Math.floor(t * 2) % 2 ? "03 00" : "03:00", 540, 1470);
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** a lua some atrás da nuvem (a nuvem entra pela esquerda) */
const LuaNuvem: React.FC<{ t: number; ate: number; cobre: number }> = ({ t, ate, cobre }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), c = u(t, cobre - 1.0, cobre);
    ceu(g, c > 0.9 ? "#05061a" : "#0c1030", "#20184a");
    lua(g, 540, 820, 250, k);
    nuvem(g, -260 + 820 * (c * c * (3 - 2 * c)), 860, 2.2, k);
    if (c >= 1) { g.fillStyle = "rgba(10,10,40,.35)"; g.fillRect(0, 0, 1080, 1920); }
  }, [t, cobre]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** o celular dela: "ligando… Theo", os pontinhos e "sem resposta" */
const Ligando: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#f8c898"; g.fillRect(0, 0, 1080, 1920);
    celular(g, k, "#2a2a44");
    g.fillStyle = "#9ab4e8"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(540, 640, 120, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#2a2a30"; g.beginPath(); g.arc(540, 615, 70, Math.PI, 0); g.fill(); g.fillStyle = "#f2c6a6"; g.beginPath(); g.arc(540, 650, 55, 0, 7); g.fill();
    g.strokeStyle = "#3a7ae0"; g.lineWidth = 14; g.beginPath(); g.arc(540, 690, 70, 0.3, Math.PI - 0.3); g.stroke(); // fone azul
    g.fillStyle = "#fff"; g.font = `800 70px ${MAO}`; g.textAlign = "center"; g.fillText("Theo", 540, 860);
    const sem = t > 1.25;
    g.fillStyle = sem ? "#ff8a8a" : "#b8c0e8"; g.font = `700 48px ${MAO}`;
    g.fillText(sem ? "sem resposta" : "ligando" + ".".repeat(1 + (Math.floor(t * 4) % 3)), 540, 950);
    g.fillStyle = "#e0263a"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(540, 1330, 85, 0, 7); g.fill(); g.stroke();
    g.save(); g.translate(540, 1330); g.rotate(-0.6); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-45, -16, 90, 32, 14); g.fill(); g.fillRect(-48, -10, 22, 36); g.fillRect(26, -10, 22, 36); g.restore(); // fone do telefone
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** o quartinho em Nova York: teclado, microfone, duas silhuetas sem rosto, a janela com prédios */
const Quartinho: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#3a2e4a"; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#141a3a"; g.beginPath(); g.rect(300, 200, 480, 520); g.fill(); g.stroke(); // janela
    g.fillStyle = "#2a2a4a"; for (let i = 0; i < 4; i++) g.fillRect(320 + i * 115, 380 - (i % 2) * 70, 100, 340);
    g.fillStyle = "#ffd890"; for (let i = 0; i < 8; i++) g.fillRect(340 + (i % 4) * 115, 430 + Math.floor(i / 4) * 110 - ((i % 4) % 2) * 70, 30, 40);
    g.fillStyle = "#fff"; g.font = `800 56px ${MAO}`; g.textAlign = "center"; g.fillText("NOVA YORK", 540, 800);
    // abajur
    g.fillStyle = "#ffcf7a"; g.beginPath(); g.moveTo(860, 900); g.lineTo(980, 900); g.lineTo(950, 820); g.lineTo(890, 820); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,210,130,.18)"; g.beginPath(); g.arc(920, 940, 300, 0, 7); g.fill();
    // silhuetas (sem rosto)
    const sil = (x: number, cab: string) => { g.fillStyle = "#1a1424"; g.beginPath(); g.arc(x, 1060, 95, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 140, 1150, 280, 520, 120); g.fill();
      g.fillStyle = cab; g.beginPath(); g.arc(x, 1035, 100, Math.PI, 0); g.fill(); };
    sil(330, "#2a1a14"); sil(760, "#6a3a24");
    // teclado na frente do da esquerda, microfone na frente da direita
    g.fillStyle = "#f4f0e8"; g.beginPath(); g.rect(100, 1400, 470, 110); g.fill(); g.stroke();
    g.fillStyle = INK; for (let i = 0; i < 9; i++) g.fillRect(130 + i * 48 + (Math.floor(t * 6 + i) % 4 === 0 ? 2 : 0), 1400, 22, 60);
    g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(760, 1900); g.lineTo(760, 1300); g.stroke();
    g.fillStyle = "#7a7a8a"; g.beginPath(); g.ellipse(760, 1250, 50, 75, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = `800 70px ${MAO}`; for (let i = 0; i < 3; i++) g.fillText("♪", 560 + i * 90, 1250 - ((t * 60 + i * 40) % 120));
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** cafuné: uma mão fazendo carinho num cabelo preto (indo e voltando); a palavra escrita à mão */
const Cafune: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#f4c8b8"; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(540, 1000, 700, 0, 7); g.fill();
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 16 + k;
    g.fillStyle = "#1a1418"; g.beginPath(); g.ellipse(540, 1250, 380, 330, 0, Math.PI, 0); g.lineTo(920, 1700); g.lineTo(160, 1700); g.closePath(); g.fill(); g.stroke(); // cabeça de cabelo preto (de cima)
    g.strokeStyle = "#3a2a3a"; g.lineWidth = 8; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(300 + i * 90, 980); g.quadraticCurveTo(320 + i * 90, 1250, 260 + i * 100, 1650); g.stroke(); }
    const x = 540 + Math.sin(t * 3) * 120, y = 990 + Math.cos(t * 3) * 20;
    g.fillStyle = "#f2c6a6"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.beginPath(); g.ellipse(x, y, 190, 120, -0.1, 0, 7); g.fill(); g.stroke(); // palma
    for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(x - 170 + i * 85, y + 40, 60, 170 - (i === 0 || i === 3 ? 30 : 0), 30); g.fill(); g.stroke(); } // dedos entre os fios
    g.beginPath(); g.roundRect(x + 40, y - 330, 120, 260, 60); g.fill(); g.stroke(); // pulso
    g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 12; g.font = `800 150px ${MAO}`; g.textAlign = "center";
    g.strokeText("cafuné", 540, 520); g.fillText("cafuné", 540, 520);
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** 2019: o calendário e o quarto com notebook e abajur; "shh" (feita em casa, sem barulho) */
const Casa2019: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#2a2440"; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.save(); g.translate(0, 160);
    g.fillStyle = "#fbf6e8"; g.beginPath(); g.rect(260, 220, 560, 520); g.fill(); g.stroke(); // calendário
    g.fillStyle = "#e05a5a"; g.fillRect(267, 227, 546, 140);
    g.fillStyle = "#fff"; g.font = `800 90px ${MAO}`; g.textAlign = "center"; g.fillText("2019", 540, 330);
    g.fillStyle = "#c8c0b0"; for (let i = 0; i < 20; i++) g.fillRect(300 + (i % 5) * 100, 410 + Math.floor(i / 5) * 75, 70, 50);
    g.restore();
    g.fillStyle = "#4a3a2a"; g.fillRect(0, 1350, 1080, 570); g.strokeRect(-10, 1350, 1100, 40); // mesa
    g.fillStyle = "#c8ccd8"; g.beginPath(); g.moveTo(330, 1360); g.lineTo(750, 1360); g.lineTo(700, 1060); g.lineTo(380, 1060); g.closePath(); g.fill(); g.stroke(); // notebook
    g.fillStyle = "#7ab0ff"; g.beginPath(); g.moveTo(400, 1080); g.lineTo(680, 1080); g.lineTo(720, 1330); g.lineTo(360, 1330); g.closePath(); g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1;
    g.fillStyle = "#ffcf7a"; g.beginPath(); g.moveTo(830, 1100); g.lineTo(980, 1100); g.lineTo(940, 1000); g.lineTo(870, 1000); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,210,130,.16)"; g.beginPath(); g.arc(905, 1150, 320, 0, 7); g.fill();
    if (t > 1.6) { g.save(); g.translate(240, 960); g.rotate(-0.12); g.fillStyle = "#fff"; g.font = `800 ${120 + 6 * k}px ${MAO}`; g.fillText("shh…", 0, 0); g.restore(); }
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** o feed rolando: luas, noites, corações partidos; o contador sobe para milhões */
const Feed: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#1a1030"; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(170,120,255,.25)"; g.beginPath(); g.ellipse(540, 960, 640, 860, 0, 0, 7); g.fill();
    celular(g, k, "#0e0e1e");
    g.save(); g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.clip();
    const rola = Math.floor(t * 3) * 380; // rola de vídeo em vídeo
    for (let i = 0; i < 12; i++) {
      const y = 400 + i * 380 - (rola % (380 * 9)), tipo = i % 3;
      const f = g.createLinearGradient(0, y, 0, y + 380); f.addColorStop(0, ["#1a1a5a", "#3a1a4a", "#0a2040"][tipo]); f.addColorStop(1, ["#6a4aa0", "#a04a7a", "#2a5a8a"][tipo]);
      g.fillStyle = f; g.fillRect(262, y, 556, 376);
      if (tipo === 0) lua(g, 540, y + 170, 90, k);
      else if (tipo === 1) { g.fillStyle = "#ff6a8a"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(540, y + 290); g.bezierCurveTo(380, y + 190, 440, y + 60, 540, y + 140); g.bezierCurveTo(640, y + 60, 700, y + 190, 540, y + 290); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(540, y + 140); g.lineTo(510, y + 190); g.lineTo(560, y + 220); g.lineTo(530, y + 280); g.stroke(); }
      else { g.fillStyle = "#ffe0a0"; for (let j = 0; j < 8; j++) g.fillRect(300 + (j % 4) * 125, y + 120 + Math.floor(j / 4) * 110, 50, 60); }
    }
    g.restore();
    const n = Math.floor(1000 * Math.pow(1000, u(t, 0.3, 3.5)));
    g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 10; g.font = `800 92px ${MAO}`; g.textAlign = "center";
    const txt = n >= 1e6 ? `${Math.floor(n / 1e6)} milhões ♥` : `${n.toLocaleString("pt-BR")} ♥`;
    g.strokeText(txt, 540, 1760); g.fillText(txt, 540, 1760);
    g.font = `800 64px ${MAO}`; g.strokeText("2022", 540, 1640); g.fillText("2022", 540, 1640);
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** quatro discos de platina subindo como luas */
const Platina: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    ceu(g);
    g.fillStyle = "#141430"; for (let i = 0; i < 9; i++) g.fillRect(i * 125, 1500 - ((i * 97) % 260), 115, 500);
    for (let i = 0; i < 4; i++) {
      const p = u(t, 0.15 + i * 0.3, 0.75 + i * 0.3), e = 1 - (1 - p) ** 3;
      if (p <= 0) continue;
      const x = 200 + i * 230, y = 1650 - e * (900 + (i % 2) * 220), r = 105;
      g.fillStyle = "rgba(220,230,255,.2)"; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill();
      const f = g.createRadialGradient(x - 30, y - 30, 10, x, y, r); f.addColorStop(0, "#ffffff"); f.addColorStop(1, "#a8b0c8");
      g.fillStyle = f; g.strokeStyle = INK; g.lineWidth = 10 + k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = "rgba(90,100,130,.5)"; g.lineWidth = 3; for (const rr of [0.8, 0.62, 0.45]) { g.beginPath(); g.arc(x, y, r * rr, 0, 7); g.stroke(); }
      g.fillStyle = "#e05a7a"; g.beginPath(); g.arc(x, y, r * 0.25, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
    }
    if (t > 1.5) { g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 12; g.font = `800 140px ${MAO}`; g.textAlign = "center"; g.strokeText("4x", 540, 380); g.fillText("4x", 540, 380); }
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** a janela dele, acesa no segundo andar, com a cortina; a luz pisca uma vez */
const JanelaDele: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    ceu(g, "#0a0c26", "#1a1a3a");
    g.fillStyle = "#3a3040"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.rect(80, 300, 920, 1700); g.fill(); g.stroke(); // parede do prédio
    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 4; for (let y = 340; y < 1920; y += 60) { g.beginPath(); g.moveTo(80, y); g.lineTo(1000, y); g.stroke(); }
    const acesa = t > 0.08;
    g.fillStyle = acesa ? "rgba(255,220,140,.25)" : "rgba(0,0,0,0)"; g.beginPath(); g.arc(540, 900, 520, 0, 7); g.fill();
    g.fillStyle = acesa ? "#ffd88a" : "#1a1a30"; g.strokeStyle = INK; g.lineWidth = 18 + k; g.beginPath(); g.rect(280, 600, 520, 620); g.fill(); g.stroke();
    g.fillStyle = "#c86a7a"; g.beginPath(); g.moveTo(290, 610); g.quadraticCurveTo(380, 900, 330, 1210); g.lineTo(290, 1210); g.closePath(); g.fill(); g.stroke(); // cortina
    g.beginPath(); g.moveTo(790, 610); g.quadraticCurveTo(700, 900, 750, 1210); g.lineTo(790, 1210); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.moveTo(540, 600); g.lineTo(540, 1220); g.stroke();
    g.fillStyle = "#5a4a50"; g.beginPath(); g.rect(250, 1220, 580, 50); g.fill(); g.stroke(); // parapeito
  }, [t]);
  return <Camada t={t} ate={ate}>{el}</Camada>;
};

/** véu quente da lembrança (pôr do sol no telhado) */
const Lembranca: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", background: "radial-gradient(ellipse 1100px 1500px at 50% 40%, rgba(255,170,90,.22) 0%, rgba(255,140,80,.12) 55%, rgba(255,190,140,.5) 100%)" }} />
);
/** brilho frio da tela do celular no rosto */
const LuzTela: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: Math.min(1, t / 0.2) * (0.85 + 0.15 * Math.sin(t * 7)),
    background: "radial-gradient(ellipse 700px 900px at 50% 62%, rgba(170,150,255,.42), rgba(110,90,255,.1) 50%, rgba(0,0,0,0) 75%)" }} />
);
/** luar: brilho prateado de cima */
const Luar: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", background: "radial-gradient(ellipse 900px 700px at 35% 0%, rgba(220,225,255,.28), rgba(0,0,0,0) 70%)" }} />
);

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "tek-it-2",
  credito: "CAFUNÉ / TEK IT",
  narracao: { fim: FIM_NARR },
  fimExtra: 3.6,
  banner: { t: 27.78, titulo: "Tek It", subtitulo: "Cafuné", detalhe: "Running (2021)", imagem: "tek-it-2/banner.png", cor: COR },
  abertura: { titulo: "TEK IT", artista: "Cafuné", cor: COR, ate: 2.4 },
  pergunta: { texto: "VOCÊ AINDA PENSA EM ALGUÉM ASSIM?", dur: 2.6, cor: COR },
  efeitos: {
    impactos: [6.88, 21.84, 46.9, 53.74, 67.3],
    fundos: [{ de: 6.88, ate: 7.9, simbolo: "nuvem", cor: "#5a6a9a" }, { de: 14.16, ate: 15.3, simbolo: "coracao", cor: "#f08aaa" }, { de: 38.94, ate: 40.3, simbolo: "nuvem", cor: "#6a6aa8" }],
    tremores: [6.88, 21.84],
  },
  cenas: [
    { // 1. 3 da manhã: o relógio 03:00 (sob o cartão de abertura); ela em pé na janela, olhando a lua
      a: 0, nome: "quartoNoite", etiqueta: "3 DA MANHÃ.", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_JAN, expr: [[0, "linha"], [2.92, "pensativo"]], look: 0.4, mais: () => ({ blink: 0.5 }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_JAN, 0.15), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 2.9 ? <Relogio t={t} ate={2.9} /> : <Luar />) },
    { // 2. a lua some atrás da nuvem (impacto); o humor dela some junto (fundo "nuvem")
      a: 4.74, nome: "telhadoEstrelas", etiqueta: "A LUA.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: TE_LIA, expr: [[0, "smile_closed"], [2.14, "sad"]], mais: (t) => ({ encolher: t > 2.14 ? 0.15 : 0 }),
        escala: (t) => amassaEstica(t, [{ t: 2.14, tipo: "amassa", forca: 0.07 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(TE_LIA, 0.1), empurra: 0.05 }, { t0: 2.14, cam: close(TE_LIA, -0.15, 2.45), empurra: 0.1, treme: 0.08 }])(t),
      por_cima: (_s, t) => (t < 2.14 ? <LuaNuvem t={t} ate={2.14} cobre={1.95} /> : null) },
    { // 3. toda noite termina igual: pensando nele (mão no peito, olha pra baixo)
      a: 8.58, nome: "telhadoEstrelas", etiqueta: "PENSANDO NELE.",
      elenco: [{ quem: LIA, seed: 5, pos: TE_LIA, expr: [[0, "pensativo"], [2.76, "olhaBaixo"]], maos: [[0, null], [2.76, "peito"]], sinal: [[2.76, "coracao"]] }],
      cam: (t) => cortes([{ t0: 0, cam: dois(TE_LIA, 4.4, 0.6, 50, 1.4), empurra: 0.04 }, { t0: 2.76, cam: close(TE_LIA, 0.15), empurra: 0.07 }])(t),
      por_cima: () => <Luar /> },
    { // 4. a lembrança do telhado (quente): ela olha ele (fundo "coração"); ele olha o celular
      a: 12.66, nome: "terraco", etiqueta: "O TELHADO.", trans: "pincel", cor: "#f8b878",
      elenco: [
        { quem: LIA, seed: 5, pos: M_LIA, facing: 1, expr: [[0, "smile"], [1.5, "apaixonado"], [3.02, "smile_closed"]] },
        { quem: THEO, seed: 3, pos: M_THEO, facing: 1, expr: [[0, "tedio"], [1.5, "olhaBaixo"], [3.02, "linha"]], maos: "segurar", look: 0.5 },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(M_LIA, M_THEO), 4.4, 0.2, 50, 1.4), empurra: 0.04 },
        { t0: 1.5, cam: close(M_LIA, 0.15), empurra: 0.07 },
        { t0: 3.02, cam: close(M_THEO, -0.15), empurra: 0.06 },
      ])(t),
      por_cima: () => <Lembranca /> },
    { // 5. era sempre ela: liga (sem resposta), espera, estende a mão; ele não olha
      a: 17.86, nome: "terraco", etiqueta: "SÓ ELA.",
      elenco: [
        { quem: LIA, seed: 5, pos: M_LIA, facing: 1, expr: [[0, "worried"], [2.72, "sad"]], mais: (t) => ({ reach: t > 2.72 ? 1 : undefined }) },
        { quem: THEO, seed: 3, pos: M_THEO, facing: 1, expr: "linha", maos: "segurar", look: 0.5 },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(M_LIA, 0.1) },
        { t0: 1.78, cam: close(M_LIA, -0.15, 2.45), empurra: 0.06 },
        { t0: 2.72, cam: dois(meio(M_LIA, M_THEO), 4.0, -0.2, 48, 1.3), empurra: 0.05 },
      ])(t),
      por_cima: (_s, t) => (t < 1.78 ? <Ligando t={t} ate={1.78} /> : <Lembranca />) },
    { // 6. de volta ao presente (impacto): a cabeça já entendeu; o coração ainda não (olhos marejam)
      a: 21.84, nome: "telhadoEstrelas", etiqueta: "ELA JÁ SABE.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: TE_LIA, expr: [[0, "olhosGrandes"], [1.64, "pensativo"], [3.5, "marejado"]], maos: [[0, null], [3.5, "peito"]],
        mais: (t) => ({ blink: t < 3.5 }), escala: (t) => amassaEstica(t, [{ t: 0, tipo: "estica", forca: 0.08 }, { t: 3.5, tipo: "amassa", forca: 0.06 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(TE_LIA, 0.15), empurra: 0.1, treme: 0.06 }, { t0: 1.64, cam: close(TE_LIA, -0.15, 2.5), empurra: 0.05 }, { t0: 3.5, cam: close(TE_LIA, 0.1, 2.35), empurra: 0.08 }])(t),
      por_cima: () => <Luar /> },
    { // 7. no quarto ela põe o fone: Tek It, da Cafuné (banner desce)
      a: 27.78, nome: "quartoNoite", etiqueta: "TEK IT.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "linha"], [1.0, "smile_closed"]], maos: [[0, "segurar"], [0.6, "orelha"]], sinal: [[1.0, "nota"]],
        ouvindo: 78, mais: (t) => ({ foneCor: FONE_LIA, fone: t > 0.6 ? "orelha" : "pescoco" }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, -0.1), empurra: 0.06 }])(t) },
    { // 8. fato: a dupla de Nova York (quartinho desenhado, silhuetas sem rosto); ela ouvindo
      a: 30.18, nome: "quartoNoite", etiqueta: "NOVA YORK.",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "pensativo"], [2.0, "linha"], [4.2, "smile_closed"]], maos: "orelha", ouvindo: 78, mais: () => ({ foneCor: FONE_LIA, fone: "orelha" }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q_LIA, 4.0, 0.5, 48, 1.4), empurra: 0.04 }])(t),
      por_cima: (_s, t) => (t > 0.1 && t < 4.2 ? <Quartinho t={t - 0.1} ate={4.2 - 0.1} /> : null) },
    { // 9. "cafuné": a mão fazendo carinho num cabelo preto; o carinho que ela nunca recebeu (fundo "nuvem")
      a: 35.46, nome: "quartoNoite", etiqueta: "CAFUNÉ.", trans: "pincel", cor: "#f4c8b8",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "smile_closed"], [1.6, "shy"], [3.48, "sad"], [4.6, "marejado"]], maos: "orelha", ouvindo: 78, mais: () => ({ foneCor: FONE_LIA, fone: "orelha", blink: false }),
        escala: (t) => amassaEstica(t, [{ t: 3.48, tipo: "amassa", forca: 0.06 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, 0.1) }, { t0: 3.48, cam: close(Q_LIA, 0.15, 2.45), empurra: 0.08 }])(t),
      por_cima: (_s, t) => (t < 3.48 ? <Cafune t={t} ate={3.48} /> : null) },
    { // 10. 2019: feita em casa, sem barulho nenhum
      a: 41.6, nome: "quartoNoite", etiqueta: "2019.", trans: "pincel", cor: "#2a2440",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "pensativo"], [1.6, "linha"], [3.0, "smile_closed"]], maos: "orelha", ouvindo: 78, mais: () => ({ foneCor: FONE_LIA, fone: "orelha" }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, -0.15) }, { t0: 3.0, cam: close(Q_LIA, 0.1, 2.5), empurra: 0.05 }])(t),
      por_cima: (_s, t) => (t < 3.0 ? <Casa2019 t={t} ate={3.0} /> : null) },
    { // 11. três anos depois o TikTok descobriu (impacto): o feed de luas e corações partidos, milhões
      a: 45.7, nome: "quartoNoite", etiqueta: "O TIKTOK.", trans: "pincel", cor: "#1a1030",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "linha"], [1.2, "olhosGrandes"], [3.5, "surprised"], [6.3, "sad"]], maos: "segurar", mais: () => ({ foneCor: FONE_LIA, fone: "pescoco" }),
        escala: (t) => amassaEstica(t, [{ t: 1.2, tipo: "estica", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, 0.1), empurra: 0.05 }, { t0: 6.3, cam: close(Q_LIA, -0.15, 2.45), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t > 1.2 && t < 6.3 ? <Feed t={t - 1.2} ate={6.3 - 1.2} /> : <LuzTela t={t} />) },
    { // 12. 4x platina: os discos sobem como luas (impacto); ela no telhado olhando pra cima
      a: 53.18, nome: "telhadoEstrelas", etiqueta: "4X PLATINA.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: TE_LIA, expr: [[0, "surprised"], [2.6, "smile"]], mais: (t) => ({ headTilt: t > 2.6 ? -6 : 0 }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(TE_LIA, 4.6, 0.6, 52, 1.3), empurra: 0.04 }])(t),
      por_cima: (_s, t) => (t < 2.5 ? <Platina t={t} ate={2.5} /> : <Luar />) },
    { // 13. "take it" = aceitar; e é o que ela faz (respira e decide)
      a: 56.42, nome: "quartoNoite", etiqueta: "ACEITAR.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "pensativo"], [2.82, "determined"]], maos: [[0, null], [2.82, "peito"]],
        escala: (t) => amassaEstica(t, [{ t: 2.82, tipo: "estica", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, -0.1), empurra: 0.05 }, { t0: 2.82, cam: close(Q_LIA, 0.15, 2.4), empurra: 0.09 }])(t) },
    { // 14. pega as coisas e vai embora (mochila, andando na rua, a câmera recua na frente dela); melhor sozinha
      a: 61.38, nome: "ruaNoite", etiqueta: "VAI EMBORA.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA_MOCHILA, seed: 5, pos: R_LIA, expr: [[0, "determined"], [1.8, "relief"]], anda: { vel: V_LIA, dir: "vem" } }],
      cam: (t) => { const z = R_LIA[2] + andou(t, V_LIA); const p: V3 = [R_LIA[0], 0, z];
        return cortes([{ t0: 0, cam: dois(p, 4.4, 0.4, 50, 1.4) }, { t0: 1.8, cam: close(p, 0.1) }])(t); } },
    { // 15. na rua ela para e olha a janela dele (a janela acende: impacto), só mais uma vez
      a: 65.24, nome: "ruaNoite", etiqueta: "A JANELA DELE.",
      elenco: [{ quem: LIA_MOCHILA, seed: 5, pos: [R_LIA[0], 0, R_LIA[2] + andou(3.86, V_LIA)], expr: [[0, "linha"], [0.88, "olhaLado"], [3.32, "marejado"]], look: -0.6, mais: () => ({ blink: false, headTilt: -5 }) }],
      cam: (t) => { const p: V3 = [R_LIA[0], 0, R_LIA[2] + andou(3.86, V_LIA)];
        return cortes([{ t0: 0, cam: dois(p, 4.2, -0.6, 50, 1.4), empurra: 0.04 }, { t0: 3.32, cam: close(p, -0.15, 2.4), empurra: 0.08 }])(t); },
      por_cima: (_s, t) => (t > 2.0 && t < 3.32 ? <JanelaDele t={t - 2.0} ate={3.32 - 2.0} /> : null) },
    { // 16. ir embora é uma decisão (ela segue andando); esquecer leva mais tempo (close)
      a: 69.94, nome: "ruaNoite", etiqueta: "ESQUECER DEMORA.",
      elenco: [{ quem: LIA_MOCHILA, seed: 5, pos: [R_LIA[0], 0, R_LIA[2] + andou(3.86, V_LIA)], expr: [[0, "linha"], [2.32, "smile_closed"]], anda: { vel: 0.45, dir: "vem" } }],
      cam: (t) => { const p: V3 = [R_LIA[0], 0, R_LIA[2] + andou(3.86, V_LIA) + andou(t, 0.45)];
        return cortes([{ t0: 0, cam: dois(p, 4.4, 0.5, 50, 1.4) }, { t0: 2.32, cam: close(p, 0.15) }])(t); } },
    { // 17. e você? ela no telhado, a lua grande atrás; a música sobe; pergunta SIM/NÃO na tela
      a: 74.32, nome: "telhadoEstrelas", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: TE_LIA, expr: [[0, "smile_closed"], [1.4, "pensativo"]], maos: "orelha", ouvindo: 78, mais: () => ({ foneCor: FONE_LIA, fone: "orelha" }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(TE_LIA, 0.1), empurra: 0.05 }, { t0: 2.3, cam: dois(TE_LIA, 5.2, 0.8, 54, 1.6), empurra: -0.04 }])(t),
      por_cima: () => <Luar /> },
  ],
});
export const TekIt2 = H.Video, TekIt2Audio = H.Audio, TEKIT2_FRAMES = H.FRAMES;

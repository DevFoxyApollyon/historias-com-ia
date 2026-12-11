// "Chemistry" (Gigi Perez, 2025): dentro do sofá da casa da Lia tinha um bilhete que ninguém podia ler.
// Aos 16, ela e o Theo dividiam a bancada na aula de química ("reação assim é rara"); primeiro beijo na escada da escola.
// Na casa dela "tem coisa que não se fala": viram estranhos no corredor, mensagens apagadas. A mãe vê os dois no portão:
// "tem coisa que a gente não comenta". Trato: ninguém nunca ia saber; ela enfia um bilhete no rasgo do sofá.
// Refrão sozinho (o "crying doesn't suit you well... secret life") = a vida secreta em cortes. Fato: a Gigi escreveu em 2021
// e guardou quase 4 anos. Fim: aos 22, o sofá vai pro lixo; no rasgo, o bilhete e um segundo papel na letra da mãe:
// "eu sempre soube. ele podia ter vindo jantar". A Lia manda a foto dos dois bilhetes ao Theo. A música fecha.
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/chemistry/palavras.json).
// Música: musicStart = 116,4 s no Root (o "crying doesn't suit you well" do 2º refrão cai no buraco do refrão).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";

const COR = "#d86a8a";
const SPLIT = 50.4, PAUSA = 8;
const FIM_NARR = 92.42, T_FIM = FIM_NARR + PAUSA + 0.2; // tempo do vídeo em que a narração acaba

// ---------------- elenco ----------------
const THEO = GAROTO, LIA = GAROTA, MAE = EXTRAS.mae;
const THEO_M: Outfit = { ...GAROTO, mochila: "#3a4a6a" };
const PROF: Outfit = { jacket: "#3a7a6a", pants: "#4a4a5a", boots: "#3a2a20", hat: "bob", hair: "#d8b060", glasses: "#2a2a2a", fofo: true, seed: 21, gola: "#f4f0e8", golaForma: "camisa", punho: true };

// ---------------- câmeras (regra 33: close a ≥ 2,3 m, fov 38, olhando y ≈ 1,0) ----------------
const close = (p: V3, lado = 0, dist = 2.75): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const dois = (p: V3, dist = 3.4, lado = 0, fov = 42, y = 1.25): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + Math.max(dist, 3.9)], look: [p[0], p[1] + 0.9, p[2]], fov: Math.max(fov, 48) }); // dois bonecos: ≥ 3,9 m, fov ≥ 48 (senão cortam nas bordas)
const baixo = (p: V3, dist = 2.8): Plano => ({ pos: [p[0] + 0.2, p[1] + 0.45, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 44 });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;
const meio = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

// ---------------- lugares ----------------
// salaCasa: sofá x -3,4..-0,9 / z -4,6..-3,5; centro [0,6; 0; -1,6]
const S_LIA: V3 = [0.6, 0, -1.6], S_MAE_FUNDO: V3 = [-0.7, 0, -2.9];
const S_SOFA_LIA: V3 = [-0.6, 0, -2.9];
const S22_MAE: V3 = [-2.7, 0, -1.7], S22_LIA: V3 = [-0.3, 0, -2.5];
const S_ABR_LIA: V3 = [0.15, 0, -1.6], S_ABR_MAE: V3 = [1.05, 0, -1.6];
// salaAula: corredor [0; 0; -1,4]; lousa [0,6; 0; -6]
const A_THEO: V3 = [-0.45, 0, -1.4], A_LIA: V3 = [0.45, 0, -1.4], A_PROF: V3 = [0.6, 0, -5.4];
// escadaNuvem: meio [0; 1,6; -2,8]
const E_THEO: V3 = [-0.45, 1.6, -2.8], E_LIA: V3 = [0.45, 1.6, -2.8];
// corredorAzul: meio [0; 0; -1]
const C_THEO: V3 = [-0.6, 0, -1.6], C_LIA: V3 = [0.6, 0, -1.0];
const C_A: V3 = [-0.45, 0, -1.2], C_B: V3 = [0.45, 0, -1.2];
// ruaNoite: meio [0,2; 0; 0,5]
const R_THEO: V3 = [-0.25, 0, 0.5], R_LIA: V3 = [0.65, 0, 0.5], R_MAE: V3 = [-1.5, 0, -1.3];
// estacao: beira [0,6; 0; -0,6]
const EST: V3 = [0.6, 0, -0.6];
// quartoNoite: centro [0,2; 0; 0,2]
const Q_THEO: V3 = [0.2, 0, 0.2];

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const MAO = "'Segoe Print', 'Ink Free', 'Comic Sans MS', cursive";
const MAO_MAE = "'Segoe Script', 'Lucida Handwriting', 'Brush Script MT', cursive";
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const entra = (t: number, t0 = 0) => Math.min(1, Math.max(0, (t - t0) / 0.15));
const u = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** almofada do sofá com o rasgo: "ponta" = papel aparecendo; "entra" = a mão empurra o papel; "sai" = a mão puxa dois papéis */
const Rasgo: React.FC<{ t: number; modo: "ponta" | "entra" | "sai"; ate: number; dia?: boolean }> = ({ t, modo, ate, dia }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920);
    if (dia) { f.addColorStop(0, "#8a5a6a"); f.addColorStop(1, "#5a3a4a"); } else { f.addColorStop(0, "#3a2a4a"); f.addColorStop(1, "#1a1426"); }
    g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = dia ? "#b87a8a" : "#5a4070"; g.beginPath(); g.roundRect(70, 520, 940, 900, 120); g.fill(); g.stroke(); // almofada
    g.strokeStyle = "rgba(20,10,30,.35)"; g.lineWidth = 6; g.setLineDash([22, 18]); g.beginPath(); g.roundRect(120, 570, 840, 800, 90); g.stroke(); g.setLineDash([]); // costura
    // o rasgo
    g.fillStyle = "#120a18"; g.strokeStyle = INK; g.lineWidth = 12;
    g.beginPath(); g.moveTo(300, 990); g.quadraticCurveTo(540, 930 + k * 3, 780, 985); g.quadraticCurveTo(540, 1040, 300, 990); g.fill(); g.stroke();
    g.strokeStyle = "#f4ecd8"; g.lineWidth = 4; for (let i = 0; i < 9; i++) { const x = 330 + i * 52; g.beginPath(); g.moveTo(x, 975 + (i % 2) * 6); g.lineTo(x + 10, 950); g.stroke(); } // fiapos
    const papel = (dy: number, cor = "#fbf6e8", rot = -0.08) => {
      g.save(); g.translate(560, 975 - dy); g.rotate(rot); g.fillStyle = cor; g.strokeStyle = INK; g.lineWidth = 10;
      g.beginPath(); g.rect(-90, -150, 180, 150); g.fill(); g.stroke();
      g.strokeStyle = "rgba(60,60,120,.4)"; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-60, -120 + i * 34); g.lineTo(60, -120 + i * 34); g.stroke(); }
      g.restore();
    };
    const mao = (x: number, y: number) => { g.fillStyle = "#f2c6a6"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.ellipse(x, y, 110, 80, -0.3, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#e9e3ef"; g.beginPath(); g.roundRect(x + 40, y + 20, 520, 170, 60); g.fill(); g.stroke(); }; // manga
    if (modo === "ponta") papel(40 + Math.sin(t * 2) * 4);
    if (modo === "entra") { const e = u(t, 0.2, 1.0); papel(140 - 140 * e); mao(620, 840 + 140 * e); }
    if (modo === "sai") { const s = u(t, 0.3, 1.2); papel(140 * s, "#f4e2b8", 0.06); papel(150 * s - 10, "#fbf6e8"); mao(620, 990 - 150 * s); }
  }, [t, modo, dia]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o frasco da aula: dois líquidos se misturam e a cor estala de azul para rosa (bolhas, brilho) */
const Frasco: React.FC<{ t: number; vira: number; ate: number }> = ({ t, vira, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), m = u(t, vira, vira + 0.12);
    g.fillStyle = m ? "#ffe6f0" : "#e8f0dc"; g.fillRect(0, 0, 1080, 1920);
    if (m) { g.fillStyle = "rgba(255,120,170,.25)"; for (let i = 0; i < 18; i++) { g.save(); g.translate(540, 980); g.rotate(i * 0.35); g.fillRect(0, -10, 900, 20); g.restore(); } }
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    // frasco cônico
    g.save(); g.beginPath(); g.moveTo(470, 560); g.lineTo(470, 820); g.lineTo(250, 1340); g.quadraticCurveTo(540, 1400, 830, 1340); g.lineTo(610, 820); g.lineTo(610, 560); g.closePath();
    g.fillStyle = "rgba(255,255,255,.55)"; g.fill(); g.clip();
    const nivel = 1080 - 120 * u(t, 0.2, vira);
    const cor = m ? `rgb(${Math.round(70 + 180 * m)},${Math.round(150 - 60 * m)},${Math.round(230 - 60 * m)})` : "#4a9ae6";
    g.fillStyle = cor; g.fillRect(0, nivel, 1080, 600);
    g.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(330 + ((i * 97) % 420), 1320 - ((t * 260 + i * 80) % (1320 - nivel)), 10 + (i % 3) * 6, 0, 7); g.fill(); }
    g.restore();
    g.beginPath(); g.moveTo(470, 560); g.lineTo(470, 820); g.lineTo(250, 1340); g.quadraticCurveTo(540, 1400, 830, 1340); g.lineTo(610, 820); g.lineTo(610, 560); g.stroke();
    // o tubo despejando o segundo líquido
    if (t < vira) { g.save(); g.translate(720, 380); g.rotate(-0.9 + 0.3 * u(t, 0, 0.4)); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.roundRect(-40, -260, 80, 300, 30); g.fill(); g.stroke(); g.fillStyle = "#f06a9a"; g.fillRect(-28, -60, 56, 90); g.restore();
      g.strokeStyle = "#f06a9a"; g.lineWidth = 16; g.beginPath(); g.moveTo(600, 430); g.quadraticCurveTo(560, 500, 545, nivel); g.stroke(); }
    if (m) { g.fillStyle = "#fff"; g.font = `800 120px ${MAO}`; g.textAlign = "center"; g.fillText("RARA.", 540, 1600); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o celular: a conversa dos dois apagando balão por balão */
const Apagando: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#141a2e"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
    g.fillStyle = "#f4f2fa"; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
    g.fillStyle = "#2a2a3a"; g.font = `800 46px ${MAO}`; g.textAlign = "left"; g.fillText("Theo", 300, 470);
    const balao = [["d", "amanhã na escada?"], ["e", "sim ♥"], ["d", "apaga tudo, tá?"], ["e", "já apaguei"]];
    balao.forEach(([lado, txt], i) => {
      const sai = u(t, 0.35 + i * 0.28, 0.5 + i * 0.28); if (sai >= 1) return;
      const y = 560 + i * 190, x = lado === "d" ? 300 : 430;
      g.globalAlpha = 1 - sai; g.save(); g.translate(x + 180, y + 50); g.scale(1 - sai * 0.6, 1 - sai * 0.6); g.translate(-(x + 180), -(y + 50));
      g.fillStyle = lado === "d" ? "#dcdcec" : "#d86a8a"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(x, y, 360, 110, 40); g.fill(); g.stroke();
      g.fillStyle = lado === "d" ? "#2a2a3a" : "#fff"; g.font = `700 40px ${MAO}`; g.fillText(txt, x + 26, y + 68); g.restore(); g.globalAlpha = 1;
    });
    if (t > 1.5) { g.fillStyle = "#8a8aa0"; g.font = `700 44px ${MAO}`; g.textAlign = "center"; g.fillText("conversa apagada", 540, 1000); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** um bilhete aberto, a frase aparecendo na letra de quem escreveu */
const Bilhete: React.FC<{ t: number; ate: number; linhas: string[]; assina: string; fonte: string; tinta: string; papel: string; escreve: number; descola?: number }> =
  ({ t, ate, linhas, assina, fonte, tinta, papel, escreve, descola }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 900, 80, 540, 900, 1200); f.addColorStop(0, "#c89a7a"); f.addColorStop(1, "#4a2a2a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round";
    const d = descola === undefined ? 1 : u(t, descola - 0.1, descola + 0.05);
    if (descola !== undefined) { // o primeiro bilhete por cima, e o segundo papel desgrudando por trás dele
      g.save(); g.translate(540 - 260 * d, 960 + 40 * d); g.rotate(-0.12 - 0.15 * d); g.fillStyle = "#fbf6e8"; g.strokeStyle = INK; g.lineWidth = 12; g.fillRect(-300, -380, 600, 760); g.strokeRect(-300, -380, 600, 760);
      g.fillStyle = "#2a3a7a"; g.font = `800 60px ${MAO}`; g.textAlign = "center"; g.fillText("QUÍMICA", 0, -180); g.fillText("É RARA.", 0, -90); g.restore();
    }
    if (d > 0) {
      g.save(); g.translate(540 + 120 * d, 980); g.rotate(0.06); g.fillStyle = papel; g.strokeStyle = INK; g.lineWidth = 12 + k;
      g.beginPath(); g.rect(-330, -420, 660, 840); g.fill(); g.stroke();
      const tot = linhas.join("").length; let resto = Math.round(u(t, escreve, escreve + 1.8) * tot);
      g.fillStyle = tinta; g.font = `800 70px ${fonte}`; g.textAlign = "center";
      linhas.forEach((l, i) => { const n = Math.max(0, Math.min(l.length, resto)); resto -= l.length; if (n) g.fillText(l.slice(0, n), 0, -280 + i * 120); });
      if (t > escreve + 1.9) { g.font = `800 64px ${fonte}`; g.fillText(assina, 120, 340); }
      g.restore();
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o celular dele acendendo: mensagem da Lia com a foto dos dois bilhetes */
const Mensagem: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#0e1226"; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(120,160,255,.25)"; g.beginPath(); g.ellipse(540, 960, 600, 800, 0, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
    g.fillStyle = "#f4f2fa"; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
    g.fillStyle = "#2a2a3a"; g.font = `800 46px ${MAO}`; g.textAlign = "left"; g.fillText("Lia", 300, 470);
    g.fillStyle = "#8a8aa0"; g.font = `700 34px ${MAO}`; g.fillText("4 anos sem mensagens", 300, 530);
    const s = Math.min(1, 0.6 + 0.4 * u(t, 0.1, 0.35));
    g.save(); g.translate(540, 900); g.scale(s, s);
    g.fillStyle = "#d86a8a"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-240, -260, 480, 520, 40); g.fill(); g.stroke();
    g.fillStyle = "#c89a7a"; g.fillRect(-210, -230, 420, 460);
    g.save(); g.rotate(-0.15); g.fillStyle = "#fbf6e8"; g.fillRect(-180, -170, 190, 250); g.strokeRect(-180, -170, 190, 250); g.restore();
    g.save(); g.rotate(0.12); g.fillStyle = "#f4e2b8"; g.fillRect(10, -150, 190, 250); g.strokeRect(10, -150, 190, 250); g.restore();
    g.fillStyle = "#2a3a7a"; g.font = `700 26px ${MAO}`; g.textAlign = "center"; g.fillText("QUÍMICA É RARA", -80, -60);
    g.fillStyle = "#6a2a2a"; g.font = `700 26px ${MAO_MAE}`; g.fillText("EU SEMPRE SOUBE", 110, -30);
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** quadro dentro do quadro: a janela da sala, vista de fora, de dia */
const Janela: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, borderStyle: "solid", borderColor: "#e8d8c8", borderLeftWidth: 110, borderRightWidth: 110, borderTopWidth: 300, borderBottomWidth: 560, boxShadow: `inset 0 0 0 14px ${INK}` }} />
    <div style={{ position: "absolute", left: 110, right: 110, top: 300, bottom: 560, background: "linear-gradient(135deg, rgba(255,240,220,.22), rgba(255,255,255,0) 45%)" }} />
    <div style={{ position: "absolute", left: 532, width: 16, top: 300, bottom: 560, background: INK }} />
    <div style={{ position: "absolute", left: 50, right: 50, top: 1360, height: 60, background: "#f4ece4", border: `12px solid ${INK}` }} />
  </AbsoluteFill>
);

/** luz quente que acende na porta da casa (a mãe aparecendo) */
const LuzPorta: React.FC<{ t: number }> = ({ t }) => {
  const a = Math.min(1, Math.max(0, t / 0.08)), pisca = t < 0.25 && Math.floor(t * 30) % 2 ? 0.4 : 1;
  return <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: a * pisca,
    background: "radial-gradient(ellipse 800px 1200px at 15% 30%, rgba(255,214,120,.7), rgba(255,190,90,.22) 45%, rgba(0,0,0,0) 75%)" }} />;
};

/** sol de tarde entrando pela janela da sala (aos 22) */
const Sol: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen",
    background: "linear-gradient(115deg, rgba(255,200,120,.55) 0%, rgba(255,180,110,.25) 35%, rgba(0,0,0,0) 65%), radial-gradient(ellipse 900px 700px at 20% 15%, rgba(255,230,170,.45), rgba(0,0,0,0) 70%)" }} />
);

/** o fim: o sofá velho na calçada, com o rasgo vazio */
const Final: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#e89a7a"); f.addColorStop(0.5, "#f4c8a0"); f.addColorStop(1, "#7a6a8a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "#8a7a8a"; g.fillRect(0, 1250, 1080, 670); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 1250); g.lineTo(1080, 1250); g.stroke(); // calçada
    g.lineJoin = "round"; g.lineWidth = 14 + k; g.fillStyle = "#b87a8a";
    g.beginPath(); g.roundRect(120, 820, 840, 300, 50); g.fill(); g.stroke(); // encosto
    g.beginPath(); g.roundRect(80, 1040, 920, 210, 50); g.fill(); g.stroke(); // assento
    g.beginPath(); g.roundRect(60, 900, 150, 330, 50); g.fill(); g.stroke(); g.beginPath(); g.roundRect(870, 900, 150, 330, 50); g.fill(); g.stroke(); // braços
    g.fillStyle = "#3a2030"; g.beginPath(); g.moveTo(420, 1120); g.quadraticCurveTo(540, 1095, 660, 1118); g.quadraticCurveTo(540, 1140, 420, 1120); g.fill(); g.stroke(); // o rasgo, vazio
    g.fillStyle = "#4a3a3a"; for (const x of [140, 900]) { g.fillRect(x, 1250, 40, 50); }
    g.fillStyle = "rgba(255,240,220,.6)"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 157 + t * 20) % 1080, (i * 263 - t * 30 + 2000) % 1250, 4 + (i % 3) * 2, 0, 7); g.fill(); } // poeira no sol
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "chemistry",
  credito: "GIGI PEREZ / CHEMISTRY",
  narracao: { fim: FIM_NARR, split: SPLIT, pausa: PAUSA },
  fimExtra: 4.5,
  volume: { voz: 0.16, refrao: 0.95, fim: 0.95 },
  banner: { t: 47.5, titulo: "Chemistry", subtitulo: "Gigi Perez", detalhe: "At the Beach, in Every Life (2025)", imagem: "chemistry/banner.png", cor: COR },
  abertura: { titulo: "CHEMISTRY", artista: "Gigi Perez", cor: COR, ate: 2.4 },
  pergunta: { texto: "", dur: 3.6, compartilhar: { musica: "Chemistry", artista: "Gigi Perez" }, cor: COR },
  efeitos: {
    impactos: [0.05, 11.7, 31.44, 46.08, 74.12],
    fundos: [{ de: 12.76, ate: 13.66, simbolo: "coracao", cor: "#f08aaa" }, { de: 31.5, ate: 32.4, simbolo: "!", cor: "#e8b040" }, { de: 60.2, ate: 61.3, simbolo: "nuvem", cor: "#5a6a9a" }],
    tremores: [31.44, 74.12],
  },
  cenas: [
    { // 1. o sofá no escuro: close desenhado do rasgo com a ponta do papel (sob o cartão de abertura); depois a sala vazia
      a: 0, nome: "salaCasa", etiqueta: "O SOFÁ.", cor: "#1a1428",
      elenco: [],
      cam: (t) => cortes([{ t0: 0, cam: { pos: [-1.9, 1.3, -0.4], look: [-2.0, 0.6, -3.9], fov: 40 }, empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 2.9 ? <Rasgo t={t} modo="ponta" ate={2.9} /> : null) },
    { // 2. aos 16: lado a lado na bancada; ela olha o caderno, ele olha ela de lado
      a: 4.56, nome: "salaAula", etiqueta: "AOS 16.", trans: "pincel", cor: "#f0c890",
      elenco: [
        { quem: THEO, seed: 3, pos: A_THEO, facing: 1, expr: [[0, "neutral"], [1.66, "olhaLado"], [3.0, "apaixonado"]], maos: "bolso", look: 0.6 },
        { quem: LIA, seed: 5, pos: A_LIA, facing: -1, expr: [[0, "olhaBaixo"], [1.66, "linha"], [3.0, "pensativo"]], maos: "segurar" },
        { quem: PROF, seed: 9, pos: A_PROF, expr: [[0, "neutral"], [2.0, "smile"]] },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(A_THEO, A_LIA), 3.6, 0.2, 44), empurra: 0.05 },
        { t0: 1.66, cam: close(A_THEO, -0.15), empurra: 0.07 },
        { t0: 3.0, cam: close(A_LIA, 0.15), empurra: 0.06 },
      ])(t) },
    { // 3. "reação assim é rara": o frasco estala de cor (impacto); os dois se olham (fundo coração)
      a: 9.04, nome: "salaAula", etiqueta: "RARA.",
      elenco: [
        { quem: THEO, seed: 3, pos: A_THEO, facing: 1, expr: [[0, "surprised"], [3.72, "apaixonado"]], maos: [[0, "bolso"], [3.72, null]],
          escala: (t) => amassaEstica(t, [{ t: 3.72, tipo: "estica", forca: 0.1 }]) },
        { quem: LIA, seed: 5, pos: A_LIA, facing: -1, expr: [[0, "olhosGrandes"], [3.72, "blush"]], maos: [[0, "segurar"], [3.72, "peito"]],
          escala: (t) => amassaEstica(t, [{ t: 3.72, tipo: "estica", forca: 0.1 }]) },
        { quem: PROF, seed: 9, pos: A_PROF, expr: [[0, "smile"], [2.6, "grin"]], maos: "acenar", mais: (t) => ({ fala: t > 1.9 && t < 3.7 ? 0.6 * Math.abs(Math.sin(t * 13)) : 0 }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(A_THEO, A_LIA), 4.2, 0.3, 46, 1.4), empurra: 0.04 },
        { t0: 3.72, cam: close(A_LIA, 0.15, 2.6), empurra: 0.08 },
        { t0: 4.2, cam: close(A_THEO, -0.15), empurra: 0.08 },
      ])(t),
      por_cima: (_s, t) => (t > 0.9 && t < 3.72 ? <Frasco t={t - 0.9} vira={2.66 - 0.9} ate={3.72 - 0.9} /> : null) },
    { // 4. o primeiro beijo na escada atrás da escola (de longe, depois os dois de perto, envergonhados)
      a: 13.68, nome: "escadaNuvem", etiqueta: "A ESCADA.", trans: "pincel", cor: "#f0d8a0",
      elenco: [
        { quem: THEO, seed: 3, pos: E_THEO, facing: 1, expr: [[0, "shy"], [1.2, "smile_closed"], [2.0, "blush"]], mais: () => ({ headTilt: 6, reach: 1 }) },
        { quem: LIA, seed: 5, pos: E_LIA, facing: -1, expr: [[0, "blush"], [1.2, "smile_closed"], [2.0, "shy"]], maos: [[0, null], [2.0, "rosto"]], mais: () => ({ headTilt: -6, reach: -1 }),
          escala: (t) => amassaEstica(t, [{ t: 0.42, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: baixo(meio(E_THEO, E_LIA), 4.6), empurra: 0.05 },
        { t0: 1.16, cam: dois(meio(E_THEO, E_LIA), 3.0, 0, 40, 1.2), empurra: 0.07 },
      ])(t) },
    { // 5. pela primeira vez, ela teve medo e não ligou
      a: 16.64, nome: "escadaNuvem", etiqueta: "SEM MEDO.",
      elenco: [
        { quem: LIA, seed: 5, pos: E_LIA, expr: [[0, "smile_closed"], [1.72, "nervous"], [2.46, "feliz"]], maos: "peito",
          escala: (t) => amassaEstica(t, [{ t: 2.46, tipo: "estica", forca: 0.1 }]) },
        { quem: THEO, seed: 3, pos: E_THEO, facing: 1, expr: "smile", mais: () => ({ reach: 1 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(E_LIA, 0.1), empurra: 0.07 }, { t0: 2.46, cam: close(E_LIA, -0.1), empurra: 0.06 }])(t) },
    { // 6. "na casa dela, tem coisa que não se fala": a mãe passa atrás, séria; a Lia abaixa os olhos
      a: 20.08, nome: "salaCasa", etiqueta: "NÃO SE FALA.", trans: "pincel", cor: "#1a2040",
      elenco: [
        { quem: LIA, seed: 5, pos: S_LIA, expr: [[0, "olhaLado"], [0.94, "olhaBaixo"]], maos: "bolso", mais: (t) => ({ encolher: t > 0.94 ? 0.2 : 0 }) },
        { quem: MAE, seed: 7, pos: S_MAE_FUNDO, facing: 1, expr: "stern", look: 0.5 },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: { pos: [1.1, 1.45, 1.4], look: [-0.2, 1.0, -2.4], fov: 44 }, empurra: 0.05 },
        { t0: 1.34, cam: close(S_LIA, 0.1), empurra: 0.07 },
      ])(t) },
    { // 7. viraram dois estranhos no corredor: um não olha o outro; depois ela olha pra trás
      a: 23.04, nome: "corredorAzul", etiqueta: "ESTRANHOS.", trans: "pincel", cor: "#101830",
      elenco: [
        { quem: THEO, seed: 3, pos: C_THEO, expr: "linha", maos: "bolso" },
        { quem: LIA, seed: 5, pos: C_LIA, expr: [[0, "linha"], [1.5, "olhaLado"]], maos: "bolso", mais: (t) => ({ look: t > 1.5 ? -0.7 : 0 }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(C_THEO, C_LIA), 4.6, 0, 46, 1.4), empurra: 0.04 },
        { t0: 1.5, cam: close(C_LIA, 0.15), empurra: 0.07 },
      ])(t) },
    { // 8. mensagens apagadas (close desenhado); as mãos se soltam quando alguém passa
      a: 25.62, nome: "corredorAzul", etiqueta: "APAGADO.",
      elenco: [
        { quem: THEO, seed: 3, pos: C_A, facing: 1, expr: [[0, "smile"], [1.72, "nervous"]], mais: (t) => ({ reach: t < 1.72 ? 1 : undefined, look: t > 1.72 ? -0.6 : 0 }) },
        { quem: LIA, seed: 5, pos: C_B, facing: -1, expr: [[0, "smile_closed"], [1.72, "sweat"]], maos: [[0, null], [1.72, "bolso"]], mais: (t) => ({ reach: t < 1.72 ? -1 : undefined, encolher: t > 1.72 ? 0.25 : 0 }),
          escala: (t) => amassaEstica(t, [{ t: 1.72, tipo: "estica", forca: 0.1 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(meio(C_A, C_B), 3.0, 0, 40, 1.2), empurra: 0.06 }, { t0: 1.72, cam: dois(meio(C_A, C_B), 3.2, 0.3, 42, 1.25), empurra: 0.06, treme: 0.06 }])(t),
      por_cima: (_s, t) => (t < 1.6 ? <Apagando t={t} ate={1.6} /> : null) },
    { // 9. no portão, de mãos dadas, na chuva fina; a luz da porta acende: a mãe (impacto, fundo "!")
      a: 28.84, nome: "ruaNoite", etiqueta: "O PORTÃO.", trans: "pincel", cor: "#101830",
      elenco: [
        { quem: THEO, seed: 3, pos: R_THEO, facing: 1, expr: [[0, "smile"], [2.6, "assustado"]], mais: (t) => ({ reach: 1, molhado: true, encolher: t > 2.6 ? 0.3 : 0 }),
          escala: (t) => amassaEstica(t, [{ t: 2.6, tipo: "estica", forca: 0.12 }]) },
        { quem: LIA, seed: 5, pos: R_LIA, facing: -1, expr: [[0, "smile_closed"], [2.6, "assustado"]], mais: (t) => ({ reach: -1, molhado: true, encolher: t > 2.6 ? 0.3 : 0 }),
          escala: (t) => amassaEstica(t, [{ t: 2.6, tipo: "estica", forca: 0.12 }]) },
        { quem: MAE, seed: 7, pos: R_MAE, facing: 1, expr: "stern" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(R_THEO, R_LIA), 3.6, -0.2, 42), empurra: 0.05 },
        { t0: 2.6, cam: close(R_MAE, 0.1), empurra: 0.1, treme: 0.12 },
      ])(t),
      por_cima: (_s, t) => (t > 2.6 ? <LuzPorta t={t - 2.6} /> : null) },
    { // 10. "tem coisa que a gente não comenta": a mãe fala baixo; o Theo solta a mão
      a: 32.36, nome: "ruaNoite", etiqueta: "NÃO COMENTA.",
      elenco: [
        { quem: MAE, seed: 7, pos: R_MAE, facing: 1, expr: [[0, "stern"], [2.9, "linha"]], mais: (t) => ({ fala: (t > 0.1 && t < 1.0) || (t > 1.74 && t < 2.9) ? 0.5 * Math.abs(Math.sin(t * 12)) : 0 }) },
        { quem: THEO, seed: 3, pos: R_THEO, facing: 1, expr: [[0, "assustado"], [2.9, "olhaBaixo"]], maos: [[0, null], [2.9, "bolso"]], mais: (t) => ({ reach: t < 2.9 ? 1 : undefined, molhado: true }) },
        { quem: LIA, seed: 5, pos: R_LIA, facing: -1, expr: [[0, "assustado"], [2.9, "marejado"]], mais: (t) => ({ reach: t < 2.9 ? -1 : undefined, molhado: true, blink: false }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(R_MAE, 0.1), empurra: 0.07 },
        { t0: 2.9, cam: dois(meio(R_THEO, R_LIA), 3.2, 0.2, 42), empurra: 0.06 },
      ])(t),
      por_cima: () => <LuzPorta t={2} /> },
    { // 11. ela chora; ele limpa o rosto dela: "choro não combina com você"
      a: 36.26, nome: "ruaNoite", etiqueta: "NÃO COMBINA.",
      elenco: [
        { quem: LIA, seed: 5, pos: R_LIA, facing: -1, expr: [[0, "chorando"], [1.2, "marejado"], [3.3, "smile_closed"]], maos: [[0, "rosto"], [1.2, null]],
          mais: (t) => ({ molhado: true, blink: false, encolher: t < 2.6 ? 0.2 * soluco(t, 1) : 0, reach: t > 1.2 ? -1 : undefined }) },
        { quem: THEO, seed: 3, pos: R_THEO, facing: 1, expr: [[0, "worried"], [2.24, "smile"]], mais: (t) => ({ molhado: true, reach: t > 1.2 ? 1 : undefined, fala: t > 2.24 && t < 3.3 ? 0.5 * Math.abs(Math.sin(t * 12)) : 0 }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(R_LIA, 0.1, 2.6), empurra: 0.07 },
        { t0: 1.2, cam: dois(meio(R_THEO, R_LIA), 3.0, 0, 40, 1.2), empurra: 0.05 },
        { t0: 2.24, cam: close(R_THEO, -0.1), empurra: 0.07 },
        { t0: 3.3, cam: close(R_LIA, 0.1), empurra: 0.06 },
      ])(t) },
    { // 12. o trato: ninguém nunca ia saber (sérios, de mãos dadas)
      a: 40.24, nome: "ruaNoite", etiqueta: "O TRATO.",
      elenco: [
        { quem: THEO, seed: 3, pos: R_THEO, facing: 1, expr: "determined", mais: () => ({ reach: 1, molhado: true }) },
        { quem: LIA, seed: 5, pos: R_LIA, facing: -1, expr: [[0, "determined"], [1.4, "linha"]], mais: () => ({ reach: -1, molhado: true }),
          escala: (t) => amassaEstica(t, [{ t: 0.6, tipo: "estica", forca: 0.07 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(meio(R_THEO, R_LIA), 2.9, 0, 38, 1.15), empurra: 0.07 }, { t0: 1.4, cam: close(R_LIA, 0.1), empurra: 0.07 }])(t) },
    { // 13. naquela noite: ela enfia o bilhete no rasgo do sofá, olhando a porta (impacto no "rasgo")
      a: 43.4, nome: "salaCasa", etiqueta: "O RASGO.", trans: "pincel", cor: "#1a1428",
      elenco: [{ quem: LIA, seed: 5, pos: S_SOFA_LIA, expr: [[0, "determined"], [1.6, "sweat"]], maos: [[0, "segurar"], [3.9, "boca"]], look: -0.6, mais: () => ({ encolher: 0.15 }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(S_SOFA_LIA, 3.3, 0.5, 44, 1.3), empurra: 0.04 }, { t0: 1.6, cam: close(S_SOFA_LIA, 0.2), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t > 2.68 && t < 3.9 ? <Rasgo t={t - 2.68} modo="entra" ate={3.9 - 2.68} /> : null) },
    { // 14. no fone dele, tocava Chemistry (banner desce)
      a: 47.4, nome: "ruaNoite", etiqueta: "CHEMISTRY.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: [0.2, 0, -0.4], expr: [[0, "olhaBaixo"], [1.18, "linha"]], maos: [[0, "bolso"], [0.4, "orelha"]], ouvindo: 76, sinal: [[1.18, "nota"]], mais: () => ({ molhado: true }) }],
      cam: (t) => cortes([{ t0: 0, cam: close([0.2, 0, -0.4], 0.1), empurra: 0.07 }])(t) },
    { // 15. refrão sozinho: a vida secreta em cortes. Rindo escondidos; estranhos; ela olha pra trás; ele sorri sozinho
      a: "refrao", nome: "corredorAzul", trans: "pincel", cor: "#101830",
      elenco: [
        { quem: THEO, seed: 3, pos: C_A, facing: 1, expr: [[0, "laugh"], [2.0, "linha"], [6.0, "smile_closed"]], maos: [[0, null], [2.0, "bolso"]],
          mais: (t) => ({ reach: t < 2.0 ? 1 : undefined, look: t > 2 && t < 6 ? 0.5 : 0 }), escala: (t) => amassaEstica(t, [{ t: 0.3, tipo: "estica", forca: 0.08 }, { t: 6.0, tipo: "estica", forca: 0.08 }]) },
        { quem: LIA, seed: 5, pos: C_B, facing: -1, expr: [[0, "laugh"], [2.0, "linha"], [4.0, "marejado"], [5.0, "apaixonado"]], maos: [[0, "boca"], [2.0, "bolso"]],
          mais: (t) => ({ reach: t < 2.0 ? -1 : undefined }), escala: (t) => amassaEstica(t, [{ t: 5.0, tipo: "estica", forca: 0.1 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(C_A, C_B), 2.9, 0, 38, 1.15), empurra: 0.07 },
        { t0: 2.0, cam: dois(meio(C_A, C_B), 5.2, 0.4, 50, 1.5), empurra: 0.04 },
        { t0: 4.0, cam: close(C_B, 0.15), empurra: 0.08 },
        { t0: 6.0, cam: close(C_A, -0.15), empurra: 0.08 },
      ])(t) },
    { // 16. fato: a Gigi escreveu em 2021 e guardou quase 4 anos. O Theo na plataforma, mochila, fone
      a: 50.62, nome: "estacao", etiqueta: "GUARDADA.", trans: "pincel", cor: "#202838",
      elenco: [{ quem: THEO_M, seed: 3, pos: EST, expr: [[0, "pensativo"], [2.0, "olhaLado"], [3.8, "olhaBaixo"], [5.9, "linha"]], maos: "orelha", ouvindo: 76 }],
      cam: (t) => cortes([{ t0: 0, cam: dois(EST, 3.6, 0.4, 44, 1.35), empurra: 0.04 }, { t0: 3.2, cam: close(EST, 0.15), empurra: 0.05 }, { t0: 5.9, cam: close(EST, -0.15), empurra: 0.07 }])(t) },
    { // 17. o trato durou até os 18: ele foi embora (fundo "nuvem"), e ninguém nunca soube
      a: 57.38, nome: "estacao", etiqueta: "AOS 18.",
      elenco: [{ quem: THEO_M, seed: 3, pos: EST, expr: [[0, "linha"], [2.52, "sad"], [4.34, "marejado"]], maos: "bolso", mais: () => ({ blink: false }),
        escala: (t) => amassaEstica(t, [{ t: 2.82, tipo: "amassa", forca: 0.08 }]) }],
      cam: (t) => cortes([
        { t0: 0, cam: { pos: [1.6, 1.7, 5.0], look: [0.2, 1.1, -1.0], fov: 50 }, empurra: 0.04 },
        { t0: 2.52, cam: close(EST, 0.1), empurra: 0.07 },
        { t0: 4.34, cam: dois(EST, 4.2, 0.6, 50, 1.4), empurra: -0.05 },
      ])(t) },
    { // 18. aos 22: a sala de dia, sol entrando; a mãe e a Lia nas pontas do sofá velho
      a: 63.26, nome: "salaCasa", etiqueta: "AOS 22.", trans: "pincel", cor: "#f0c8a0",
      elenco: [
        { quem: MAE, seed: 7, pos: S22_MAE, facing: 1, expr: [[0, "neutral"], [1.8, "smile"]], maos: "segurar" },
        { quem: LIA, seed: 5, pos: S22_LIA, facing: -1, expr: [[0, "pensativo"], [2.16, "olhaBaixo"]], maos: "segurar" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: { pos: [-1.5, 1.5, 3.4], look: [-1.5, 0.9, -2.2], fov: 58 }, empurra: 0.04 },
        { t0: 2.16, cam: close(S22_LIA, 0.2), empurra: 0.07 },
      ])(t),
      por_cima: () => <Sol /> },
    { // 19. ela enfia a mão no rasgo: o bilhete ainda estava lá (closes desenhados)
      a: 66.88, nome: "salaCasa", etiqueta: "NÃO DEIXA.",
      elenco: [{ quem: LIA, seed: 5, pos: S22_LIA, expr: [[0, "pensativo"], [2.02, "olhosGrandes"], [3.84, "sad"], [5.7, "marejado"]], maos: "segurar", mais: () => ({ blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(S22_LIA, 0.15), empurra: 0.07 }, { t0: 5.7, cam: close(S22_LIA, -0.15), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t > 0.8 && t < 3.6 ? <Rasgo t={t - 0.8} modo="sai" ate={3.6 - 0.8} dia />
        : t >= 3.6 && t < 5.7 ? <Bilhete t={t - 3.6} ate={5.7 - 3.6} linhas={["QUÍMICA", "É RARA.", "NÃO DEIXA", "ELE IR."]} assina="LIA, 16" fonte={MAO} tinta="#2a3a7a" papel="#fbf6e8" escreve={0.1} />
        : <Sol />) },
    { // 20. grudado nele, um segundo papel na letra da mãe (impacto): "eu sempre soube. ele podia ter vindo jantar."
      a: 73.16, nome: "salaCasa", etiqueta: "A LETRA DELA.",
      elenco: [
        { quem: LIA, seed: 5, pos: S22_LIA, facing: -1, expr: [[0, "olhosGrandes"], [1.0, "marejado"], [2.0, "shock"], [4.2, "marejado"], [6.0, "chorando"]], maos: [[0, "segurar"], [6.0, "boca"]],
          mais: (t) => ({ blink: false, encolher: t > 6.0 ? 0.2 * soluco(t, 1) : 0 }), escala: (t) => amassaEstica(t, [{ t: 2.0, tipo: "estica", forca: 0.12 }]) },
        { quem: MAE, seed: 7, pos: S22_MAE, facing: 1, expr: [[0, "olhaLado"], [1.0, "neutral"], [2.0, "smile_closed"], [4.6, "marejado"]], maos: "peito" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(S22_LIA, 0.15), empurra: 0.05 },
        { t0: 2.0, cam: close(S22_LIA, 0.15), empurra: 0.1, treme: 0.1 },
        { t0: 2.7, cam: close(S22_MAE, -0.1), empurra: 0.06 },
        { t0: 6.0, cam: close(S22_LIA, -0.1, 2.6), empurra: 0.08 },
      ])(t),
      por_cima: (_s, t) => (t < 2.0 ? <Bilhete t={t} ate={2.0} linhas={["EU SEMPRE", "SOUBE.", "ELE PODIA", "TER VINDO", "JANTAR."]} assina="— MÃE" fonte={MAO_MAE} tinta="#6a2a2a" papel="#f4e2b8" escreve={9} descola={0.96} />
        : t >= 3.2 && t < 6.0 ? <Bilhete t={t - 3.2 + 2} ate={6.0 - 3.2 + 2} linhas={["EU SEMPRE", "SOUBE.", "ELE PODIA", "TER VINDO", "JANTAR."]} assina="— MÃE" fonte={MAO_MAE} tinta="#6a2a2a" papel="#f4e2b8" escreve={2.0} descola={0} />
        : <Sol />) },
    { // 21. em outra cidade, o celular dele acende: a primeira mensagem em 4 anos, a foto dos dois bilhetes
      a: 79.74, nome: "quartoNoite", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: Q_THEO, expr: [[0, "olhaBaixo"], [1.0, "olhosGrandes"], [3.0, "surprised"], [5.3, "marejado"]], maos: [[0, "bolso"], [1.0, "segurar"], [5.3, "boca"]], mais: () => ({ blink: false }),
        escala: (t) => amassaEstica(t, [{ t: 1.0, tipo: "estica", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_THEO, 0.1), empurra: 0.06 }, { t0: 5.3, cam: close(Q_THEO, -0.1), empurra: 0.08 }])(t),
      por_cima: (_s, t) => (t > 3.7 && t < 5.3 ? <Mensagem t={t - 3.7} ate={5.3 - 3.7} /> : null) },
    { // 22. vista de fora pela janela: a Lia abraça a mãe. "química é rara. não esconde tanto tempo." No fim, o sofá na calçada
      a: 85.16, nome: "salaCasa", trans: "pincel", cor: "#f0c8a0",
      elenco: [
        { quem: LIA, seed: 5, pos: S_ABR_LIA, facing: 1, expr: [[0, "chorando"], [2.7, "relief"], [3.8, "smile_closed"], [4.86, "feliz"]], mais: (t) => ({ hug: 1, blink: false, encolher: t < 2.7 ? 0.15 * soluco(t, 1) : 0 }) },
        { quem: MAE, seed: 7, pos: S_ABR_MAE, facing: -1, expr: [[0, "marejado"], [2.7, "smile_closed"], [3.8, "smile"], [4.86, "relief"]], mais: () => ({ hug: -1 }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(S_ABR_LIA, S_ABR_MAE), 3.6, 0, 42, 1.3), empurra: 0.04 },
        { t0: 4.86, cam: dois(meio(S_ABR_LIA, S_ABR_MAE), 5.0, -0.4, 50, 1.5), empurra: -0.04 },
      ])(t),
      por_cima: (sec, t) => (sec > T_FIM - 0.3 ? <Final t={sec - T_FIM} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} />
        : <><Sol />{t < 4.86 ? <Janela /> : null}</>) },
  ],
});
export const Chemistry = H.Video, ChemistryAudio = H.Audio, CHEMISTRY_FRAMES = H.FRAMES;

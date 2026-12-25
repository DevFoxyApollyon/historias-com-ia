// "Friends" (Chase Atlantic, EP Nostalgia, 2015), versão 2 no molde: MESMA história e MESMOS áudios do vídeo de 05/12/2026
// (videos/friends/Friends.tsx). Na frente de todo mundo, a Lia e o Theo são "só amigos"; às 2 da manhã é pra ele que ela
// liga, é o moletom dele que ela pega quando esfria; no outro dia ela devolve dobrado, amigos de novo. No fone, Friends
// (banner); fatos: trio de Cairns, dois eliminados do X Factor na 2ª semana, Nostalgia (2015) quase sem público, edits no
// Tumblr, os irmãos Madden, platina em 4 países. Ele quer perguntar o que eles são e não pergunta. Refrão sozinho: ela,
// com o moletom dele, encosta no ombro dele. Fim: os dois indo embora, perto demais pra serem só amigos.
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/friends-2/palavras.json).
// Áudio: o mesmo do vídeo antigo (split 59,6 s, pausa 4 s, fim 69,8 + 1,8 = 75,6 s); musicStart 47,56 s no Root (achado
// por correlação). Na entrega, a trilha final é a do friends_com_musica.mp4 (audio/musica/friends-2/audio_antigo_com_musica.aac).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano } from "../comum/animacao";
import { celular, tocando } from "../comum/telas";

const COR = "#8a5ac8";
const SPLIT = 59.6, PAUSA = 4.0; // iguais ao vídeo antigo: o áudio é o mesmo

// ---------------- elenco ----------------
const THEO = GAROTO, LIA = GAROTA, AMIGO = EXTRAS.moletomVerde, AMIGA = EXTRAS.casacoVermelho;
/** a Lia com o moletom preto dele por cima (o objeto que volta) */
const LIA_M: Outfit = { ...GAROTA, jacket: "#24242c", hoodie: true, aberta: "#d65a7a", buttons: undefined, punho: true, estampa: "#2f7de1", estampaForma: "onda", rim: "#8fb4ff" };

// ---------------- câmeras (close ≤ 2,6 m; dois bonecos ≥ 3,9 m e fov ≥ 48) ----------------
const close = (p: V3, lado = 0, dist = 2.6): Plano => ({ pos: [p[0] + lado, p[1] + 1.2, p[2] + Math.min(dist, 2.6)], look: [p[0], p[1] + 1.15, p[2]], fov: 40 });
const dois = (p: V3, dist = 4.0, lado = 0, fov = 48, y = 1.3): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + Math.max(dist, 3.9)], look: [p[0], p[1] + 0.9, p[2]], fov: Math.max(fov, 48) });
const um = (p: V3, dist = 3.2, lado = 0, fov = 44): Plano => ({ pos: [p[0] + lado, p[1] + 1.3, p[2] + dist], look: [p[0], p[1] + 0.95, p[2]], fov });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;
const meio = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

// ---------------- lugares ----------------
// bosquePorDoSol: meio [0; 0; 0]
const B_AMIGO: V3 = [-1.2, 0, 0.65], B_THEO: V3 = [-0.45, 0, 0.9], B_LIA: V3 = [0.45, 0, 0.9], B_AMIGA: V3 = [1.35, 0, 0.2];
// quartoNoite / quarto / quartoGamer: centro/meio [0,2; 0; 0,2]
const Q: V3 = [0.2, 0, 0.2];
// posteBanco: poste [-0,6; 0; -0,6], banco [0,4; 0,48; -1,45]
const P_THEO: V3 = [0.05, 0, 0.3], P_LIA: V3 = [0.9, 0, 0.3];
// ruaNoite: meio [0,2; 0; 0,5]
const R: V3 = [0.2, 0, 0.5], R_THEO: V3 = [-0.25, 0, 0.6], R_LIA: V3 = [0.62, 0, 0.6];
// lojaConveniencia: corredor [-0,2; 0; -2,4]
const L: V3 = [-0.2, 0, -1.8];

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1424";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[], w = 1080, h = 1920) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); draw(g); }, deps);
  return <canvas ref={ref} width={w} height={h} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const MAO = "'Segoe Print', 'Ink Free', 'Comic Sans MS', cursive";
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const entra = (t: number, t0 = 0) => Math.min(1, Math.max(0, (t - t0) / 0.15));
const u = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** a onda azul da estampa do moletom dele */
const onda = (g: CanvasRenderingContext2D, x: number, y: number, w: number) => {
  g.strokeStyle = "#2f7de1"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath();
  for (let i = 0; i <= 24; i++) { const px = x + (i / 24) * w, py = y + Math.sin((i / 24) * Math.PI * 3) * 16; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.stroke();
};

/** o celular dele vibrando no escuro: "Lia" chamando às 02:07 */
const Ligacao: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), vib = Math.sin(t * 70) * 9 * (Math.sin(t * 7) > -0.2 ? 1 : 0);
    g.fillStyle = "#0c0e1e"; g.fillRect(0, 0, 1080, 1920);
    const gl = g.createRadialGradient(540, 960, 50, 540, 960, 760); gl.addColorStop(0, "rgba(140,150,255,.35)"); gl.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gl; g.fillRect(0, 0, 1080, 1920);
    g.save(); g.translate(vib, 0); g.rotate(-0.04);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(250, 330, 580, 1240, 80); g.fill(); g.stroke();
    const tela = g.createLinearGradient(0, 400, 0, 1500); tela.addColorStop(0, "#3a2a5a"); tela.addColorStop(1, "#1a1430"); g.fillStyle = tela; g.beginPath(); g.roundRect(282, 400, 516, 1100, 40); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `800 150px Inter, 'Segoe UI', Arial`; g.fillText("02:07", 540, 600);
    g.fillStyle = "#d65a7a"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(540, 820, 110, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = `800 110px ${MAO}`; g.fillText("L", 540, 860);
    g.fillStyle = "#fff"; g.font = `800 84px ${MAO}`; g.fillText("Lia", 540, 1030);
    g.fillStyle = "#c8c0e0"; g.font = `700 44px ${MAO}`; g.fillText("chamando" + ".".repeat(1 + (Math.floor(t * 3) % 3)), 540, 1100);
    const pulsa = 1 + 0.08 * Math.sin(t * 9);
    g.fillStyle = "#ff4a5a"; g.beginPath(); g.arc(400, 1360, 70, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#4adf7a"; g.beginPath(); g.arc(680, 1360, 70 * pulsa, 0, 7); g.fill(); g.stroke();
    g.restore();
    g.strokeStyle = "#fff"; g.lineWidth = 10; g.lineCap = "round"; // marcas de vibração
    if (vib !== 0) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = 540 + s * (340 + i * 40); g.beginPath(); g.moveTo(x, 760 + i * 60); g.lineTo(x + s * 30, 800 + i * 60); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o moletom preto dele caindo nos ombros dela (vista de trás, no frio) */
const Ombros: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), c = u(t, 0.15, 0.7), assenta = c >= 1 ? Math.sin((t - 0.7) * 12) * 8 * Math.max(0, 1 - (t - 0.7) * 3) : 0;
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#1a2244"); f.addColorStop(1, "#0c1020"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,210,140,.25)"; g.beginPath(); g.ellipse(200, 200, 500, 400, 0, 0, 7); g.fill(); // luz do poste
    g.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 20; i++) { g.beginPath(); g.arc((i * 211) % 1080, (i * 337 + t * 60) % 1920, 3, 0, 7); g.fill(); } // ar frio
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#d65a7a"; g.beginPath(); g.moveTo(140, 1920); g.quadraticCurveTo(160, 1200, 540, 1150); g.quadraticCurveTo(920, 1200, 940, 1920); g.fill(); g.stroke(); // ombros dela
    g.fillStyle = "#f6d6bc"; g.beginPath(); g.roundRect(470, 1020, 140, 160, 40); g.fill(); g.stroke(); // pescoço
    g.fillStyle = "#15111a"; g.beginPath(); g.ellipse(540, 820, 300, 330, 0, 0, 7); g.fill(); g.stroke(); // cabelo preto
    g.beginPath(); g.moveTo(260, 860); g.quadraticCurveTo(250, 1240, 330, 1330); g.lineTo(750, 1330); g.quadraticCurveTo(830, 1240, 820, 860); g.fill(); g.stroke();
    g.strokeStyle = "rgba(170,180,255,.55)"; g.lineWidth = 14; for (const s of [-1, 1]) { g.beginPath(); g.arc(540 + s * 90, 760, 170, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.2); g.stroke(); } // brilho do cabelo
    const y = -700 + 1820 * c + assenta; // o moletom desce
    g.fillStyle = "#24242c"; g.beginPath(); g.moveTo(90, y + 400); g.quadraticCurveTo(120, y - 40, 540, y - 60); g.quadraticCurveTo(960, y - 40, 990, y + 400); g.lineTo(990, y + 900); g.lineTo(90, y + 900); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#30303a"; g.beginPath(); g.ellipse(540, y - 10, 260, 90, 0, 0, 7); g.fill(); g.stroke(); // capuz
    onda(g, 360, y + 330, 360);
    g.strokeStyle = "#f2f2f2"; g.lineWidth = 8; g.beginPath(); g.moveTo(470, y + 40); g.lineTo(460, y + 220); g.moveTo(610, y + 40); g.lineTo(620, y + 220); g.stroke(); // cordões
    const mao = (x: number, s: number) => { g.fillStyle = "#24242c"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(x - 80, y + 160, 160, 260, 60); g.fill(); g.stroke(); g.fillStyle = "#f2c6a6"; g.beginPath(); g.ellipse(x + s * 10, y + 150, 70, 60, 0, 0, 7); g.fill(); g.stroke(); };
    if (t < 1.0) { mao(140, 1); mao(940, -1); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** de dia, na frente de todo mundo: as mãos dela estendendo o moletom dobrado */
const Dobrado: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), vem = u(t, 0, 0.4), y = 1300 - 220 * vem;
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#f8c47a"); f.addColorStop(0.6, "#e88a5a"); f.addColorStop(1, "#6a3a3a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,240,200,.35)"; for (let i = 0; i < 16; i++) { g.save(); g.translate(540, 0); g.rotate(-0.9 + i * 0.12); g.fillRect(-8, 0, 16, 2200); g.restore(); } // sol entre as árvores
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#d65a7a"; g.beginPath(); g.roundRect(60, y + 160, 280, 600, 90); g.fill(); g.stroke(); g.beginPath(); g.roundRect(740, y + 160, 280, 600, 90); g.fill(); g.stroke(); // mangas dela
    g.fillStyle = "#fbeff2"; g.beginPath(); g.roundRect(150, y + 120, 140, 80, 30); g.fill(); g.stroke(); g.beginPath(); g.roundRect(790, y + 120, 140, 80, 30); g.fill(); g.stroke(); // punhos
    for (let i = 2; i >= 0; i--) { // o moletom dobrado em três camadas
      g.fillStyle = i ? "#2c2c36" : "#24242c"; g.beginPath(); g.roundRect(230 + i * 8, y - 220 + i * 46, 620 - i * 16, 260, 50); g.fill(); g.stroke();
    }
    onda(g, 390, y - 100, 300);
    g.fillStyle = "#f2c6a6"; g.strokeStyle = INK; g.lineWidth = 12; for (const x of [250, 830]) { g.beginPath(); g.ellipse(x, y + 60, 95, 80, 0, 0, 7); g.fill(); g.stroke(); } // mãos
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** vitrine da loja de conveniência vista de fora (quadro dentro do quadro): moldura, reflexo de neon, letreiro 24H */
const Vitrine: React.FC<{ t: number; vis: number }> = ({ t, vis }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: vis }}>
    <div style={{ position: "absolute", left: 90, top: 330, width: 900, height: 1180, borderRadius: 18, boxShadow: "0 0 0 1400px #16121e", border: "20px solid #2c2838", overflow: "hidden" }}>
      {[0, 1, 2].map((i) => { const x = ((t * 160 + i * 520) % 1500) - 400; return (
        <div key={i} style={{ position: "absolute", left: x, top: -100, width: 160, height: 1500, transform: "rotate(16deg)", background: "linear-gradient(90deg, transparent, rgba(200,160,255,0.16), transparent)" }} />
      ); })}
    </div>
    <div style={{ position: "absolute", left: 360, top: 1545, width: 360, height: 110, borderRadius: 20, border: "8px solid #ff5a9a", display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "sans-serif", fontWeight: 900, fontSize: 70, color: "#ffd0e4", textShadow: "0 0 18px #ff5a9a", opacity: 0.75 + 0.25 * (Math.sin(t * 9) > -0.6 ? 1 : 0) }}>24H</div>
  </AbsoluteFill>
);

/** a TV da loja: um palco de show de talentos, três vultos e o "X" vermelho estalando (eliminados na 2ª semana) */
const TvEliminados: React.FC<{ t: number; ate: number; x: number }> = ({ t, ate, x }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), m = u(t, x, x + 0.1), est = m ? 1 + 0.25 * Math.max(0, 1 - (t - x) * 5) : 0;
    g.fillStyle = "#16121e"; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 18 + k; g.fillStyle = "#3a3440"; g.beginPath(); g.roundRect(90, 520, 900, 760, 60); g.fill(); g.stroke(); // TV
    g.save(); g.beginPath(); g.roundRect(140, 570, 800, 600, 30); g.clip();
    const p = g.createLinearGradient(0, 570, 0, 1170); p.addColorStop(0, "#2a1a4a"); p.addColorStop(1, "#5a2a6a"); g.fillStyle = p; g.fillRect(140, 570, 800, 600);
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(255,230,160,${0.12 + 0.06 * Math.sin(t * 4 + i)})`; g.beginPath(); g.moveTo(200 + i * 170, 570); g.lineTo(140 + i * 170, 1170); g.lineTo(280 + i * 170, 1170); g.fill(); } // luzes do palco
    g.fillStyle = "#1a1220"; for (const cx of [380, 540, 700]) { g.beginPath(); g.arc(cx, 900, 55, 0, 7); g.fill(); g.beginPath(); g.roundRect(cx - 75, 950, 150, 260, 50); g.fill(); } // três vultos (sem rosto)
    g.fillStyle = "rgba(255,255,255,.06)"; for (let y = 570; y < 1170; y += 8) g.fillRect(140, y + (Math.floor(t * 30) % 8), 800, 2); // linhas de TV
    g.restore();
    if (m) { g.save(); g.translate(540, 870); g.scale(est, est); g.rotate(-0.08); g.strokeStyle = "#ff2a3a"; g.lineWidth = 64; g.lineCap = "round";
      g.beginPath(); g.moveTo(-230, -230); g.lineTo(230, 230); g.moveTo(230, -230); g.lineTo(-230, 230); g.stroke(); g.restore();
      g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 14; g.font = `900 96px Inter, 'Segoe UI', Arial`; g.textAlign = "center"; g.strokeText("2ª SEMANA", 540, 1440); g.fillText("2ª SEMANA", 540, 1440); }
    g.fillStyle = "#3a3440"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.moveTo(400, 1280); g.lineTo(340, 1360); g.moveTo(680, 1280); g.lineTo(740, 1360); g.stroke(); // pés da TV
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o celular com Friends tocando: os plays subindo (devagar em 2015, depois rápido com os edits) e corações */
const Player: React.FC<{ t: number; ate: number; rapido?: boolean }> = ({ t, ate, rapido }) => {
  const tela = useCanvas((g) => { celular(g, tocando({ titulo: "Friends", artista: "Chase Atlantic", progresso: 0.15 + t * 0.05, cor: COR })); }, [t], 360, 720);
  const pop = Math.min(1, t * 4), s = 0.85 + 0.15 * pop;
  const plays = rapido ? Math.round(1200 + Math.pow(t, 3) * 180000) : Math.round(37 + t * 9);
  return (
    <AbsoluteFill style={{ background: "#120e22", opacity: entra(t) * some(t, ate) }}>
      <div style={{ position: "absolute", left: 270, top: 300, width: 540, height: 1080, transform: `scale(${s}) rotate(${(1 - pop) * -6 - 2}deg)` }}>{tela}</div>
      <div style={{ position: "absolute", top: 1450, width: "100%", textAlign: "center", fontFamily: "Inter, 'Segoe UI', sans-serif", fontWeight: 900, fontSize: 64, color: "#fff", WebkitTextStroke: "10px #1c1424", paintOrder: "stroke fill" }}>▶ {plays.toLocaleString("pt-BR")}</div>
      {rapido && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const k = (t * 0.9 + i / 8) % 1; return (
        <div key={i} style={{ position: "absolute", left: 120 + ((i * 137) % 840), top: 1400 - k * 1100, fontSize: 80, opacity: 1 - k, color: i % 2 ? "#ff6a8a" : "#ffd23f", WebkitTextStroke: "5px #1c1424", fontWeight: 900 }}>{i % 2 ? "♥" : "♪"}</div>
      ); })}
    </AbsoluteFill>
  );
};

/** discos de platina (desenho próprio, sem logo) girando em volta dele */
const Discos: React.FC<{ t: number }> = ({ t }) => useCanvas((g) => {
  const n = 4;
  for (let i = 0; i < n; i++) {
    const vis = Math.min(1, Math.max(0, (t - i * 0.45) * 4)); if (vis <= 0) continue;
    const a = t * 0.6 + (i / n) * Math.PI * 2, x = 540 + Math.cos(a) * 400, y = 1150 + Math.sin(a) * 170, r = 105 * vis;
    g.globalAlpha = Math.sin(a) > 0 ? 1 : 0.8;
    g.save(); g.translate(x, y); g.rotate(t * 2.5 + i);
    const gr = g.createRadialGradient(-30, -30, 10, 0, 0, r); gr.addColorStop(0, "#f4f6fa"); gr.addColorStop(0.6, "#c8ccd8"); gr.addColorStop(1, "#8a90a4");
    g.fillStyle = gr; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3; for (let k = r - 18; k > r * 0.4; k -= 14) { g.beginPath(); g.arc(0, 0, k, 0, 7); g.stroke(); }
    g.fillStyle = COR; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}, [t]);

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "friends-2",
  credito: "CHASE ATLANTIC / FRIENDS",
  narracao: { fim: 69.8, split: SPLIT, pausa: PAUSA },
  fimExtra: 1.8, // 69,8 + 4 + 1,8 = 75,6 s, a duração do vídeo antigo
  volume: { voz: 0.16, refrao: 0.6, fim: 0.45 },
  banner: { t: 19.1, titulo: "Friends", subtitulo: "Chase Atlantic", detalhe: "Nostalgia (2015)", imagem: "friends-2/banner.png", cor: COR },
  abertura: { titulo: "FRIENDS", artista: "Chase Atlantic", cor: COR, ate: 2.4 },
  pergunta: { texto: "ISSO AINDA É SÓ AMIZADE?", dur: 1.8, cor: COR },
  efeitos: {
    impactos: [0.05, 8.5, 27.1, 43.9, 54.9],
    fundos: [{ de: 4.1, ate: 5.2, simbolo: "?", cor: "#e8b040" }, { de: 15.9, ate: 16.9, simbolo: "nuvem", cor: "#5a6a9a" }, { de: 55.0, ate: 56.0, simbolo: "?", cor: "#8a6ac8" }],
    tremores: [8.5, 27.1],
  },
  cenas: [
    { // 1. de dia, com o grupo: "só amigos"; a amiga pergunta, o amigo cochicha; os dois riem rápido demais
      a: 0, nome: "bosquePorDoSol", etiqueta: "SÓ AMIGOS.", canto: "topoDir",
      elenco: [
        { quem: AMIGO, seed: 9, pos: B_AMIGO, facing: 1, expr: [[0, "feliz"], [3.98, "piscadinha"], [6.18, "grin"]], maos: [[0, "bolso"], [3.98, "boca"]], look: 0.5 },
        { quem: AMIGA, seed: 11, pos: B_AMIGA, facing: -1, expr: [[0, "feliz"], [1.74, "estrelas"], [3.98, "grin"], [6.18, "laugh"]], maos: [[0, null], [1.74, "acenar"], [3.98, null]], sinal: [[1.74, "pergunta"], [5.5, null]], look: -0.5 },
        { quem: THEO, seed: 3, pos: B_THEO, expr: [[0, "feliz"], [3.98, "envergonhado"], [6.18, "laugh"], [7.3, "nervous"]], maos: [[0, "bolso"], [3.98, "nuca"], [7.3, "bolso"]],
          escala: (t) => amassaEstica(t, [{ t: 6.18, tipo: "estica", forca: 0.08 }]) },
        { quem: LIA, seed: 5, pos: B_LIA, expr: [[0, "feliz"], [3.98, "envergonhado"], [6.18, "laugh"], [6.9, "olhaLado"]], maos: [[0, null], [3.98, "boca"], [6.9, null]],
          escala: (t) => amassaEstica(t, [{ t: 6.18, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois([0, 0, 0.6], 6.0, 0, 52, 1.4), empurra: 0.04 },
        { t0: 3.98, cam: dois(meio(B_THEO, B_LIA), 4.0, 0.2, 48), empurra: 0.06 },
        { t0: 6.18, cam: close(B_LIA, 0.15), empurra: 0.07 },
        { t0: 6.9, cam: close(B_THEO, -0.15), empurra: 0.07 },
      ])(t) },
    { // 2. duas da manhã: o celular vibrando, "Lia" 02:07 (impacto); ele acorda
      a: 8.46, nome: "quartoNoite", etiqueta: "2 DA MANHÃ.", trans: "pincel", cor: "#14122a", canto: "topoEsq",
      elenco: [{ quem: THEO, seed: 3, pos: Q, expr: [[0, "sleepy"], [1.3, "olhosGrandes"], [2.2, "shy"]], maos: [[0, "bolso"], [1.3, "segurar"]],
        escala: (t) => amassaEstica(t, [{ t: 1.3, tipo: "estica", forca: 0.12 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q, 0.2), empurra: 0.06 }, { t0: 1.3, cam: close(Q, 0.2), empurra: 0.1, treme: 0.08 }, { t0: 2.2, cam: close(Q, -0.2), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t < 1.3 ? <Ligacao t={t} ate={1.3} /> : null) },
    { // 3. no poste, ela com frio e triste; o moletom dele cai nos ombros dela (close desenhado)
      a: 11.56, nome: "posteBanco", etiqueta: "O MOLETOM.", trans: "pincel", cor: "#14182a", canto: "topoDir",
      elenco: [
        { quem: THEO, seed: 3, pos: P_THEO, facing: 1, expr: [[0, "worried"], [0.8, "shy"]], look: 0.6 },
        { quem: LIA, seed: 5, pos: P_LIA, facing: -1, expr: [[0, "sad"], [0.6, "marejado"]], maos: "peito", mais: () => ({ encolher: 0.4 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois(meio(P_THEO, P_LIA), 4.0, 0.2, 48), empurra: 0.05 }])(t),
      por_cima: (_s, t) => (t > 0.7 && t < 2.04 ? <Ombros t={t - 0.7} ate={2.04 - 0.7} /> : null) },
    { // 3b. ela agora com o moletom dele: sorri envergonhada
      a: 13.6, nome: "posteBanco", etiqueta: "O MOLETOM.", canto: "topoDir",
      elenco: [
        { quem: THEO, seed: 3, pos: P_THEO, facing: 1, expr: "smile_closed", look: 0.6 },
        { quem: LIA_M, seed: 5, pos: P_LIA, facing: -1, expr: [[0, "shy"], [0.5, "blush"]], maos: "peito", mais: () => ({ encolher: 0.12 }),
          escala: (t) => amassaEstica(t, [{ t: 0.1, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(P_LIA, 0.15), empurra: 0.08 }])(t) },
    { // 4. no outro dia, amigos de novo: o moletom dobrado nas mãos dela; ele pega sem graça (fundo "nuvem")
      a: 14.64, nome: "bosquePorDoSol", etiqueta: "DE NOVO.", trans: "pincel", cor: "#ffcf8a", canto: "topoEsq",
      elenco: [
        { quem: AMIGO, seed: 9, pos: B_AMIGO, facing: 1, expr: "grin", maos: "bolso", look: 0.5 },
        { quem: AMIGA, seed: 11, pos: B_AMIGA, facing: -1, expr: "feliz", look: -0.5 },
        { quem: THEO, seed: 3, pos: B_THEO, facing: 1, expr: [[0, "linha"], [1.3, "olhaBaixo"]], maos: "segurar", mais: (t) => ({ encolher: t > 1.3 ? 0.2 : 0 }) },
        { quem: LIA, seed: 5, pos: B_LIA, facing: -1, expr: [[0, "smile_closed"], [2.4, "olhaLado"]], maos: [[0, "peito"], [2.4, "bolso"]] },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(B_THEO, B_LIA), 4.2, 0, 48), empurra: 0.04 },
        { t0: 1.2, cam: close(B_THEO, -0.15), empurra: 0.07 },
        { t0: 2.4, cam: close(B_LIA, 0.15), empurra: 0.07 },
      ])(t),
      por_cima: (_s, t) => (t < 1.2 ? <Dobrado t={t} ate={1.2} /> : null) },
    { // 5. ele sozinho na rua: põe o fone, Friends entra (banner)
      a: 17.78, nome: "ruaNoite", etiqueta: "FRIENDS.", trans: "pincel", cor: "#1a1a2a", canto: "topoDir",
      elenco: [{ quem: THEO, seed: 3, pos: R, expr: [[0, "olhaBaixo"], [1.28, "pensativo"], [2.6, "smile_closed"]], maos: [[0, "bolso"], [0.5, "orelha"]], ouvindo: 80, sinal: [[1.28, "nota"]] }],
      cam: (t) => cortes([{ t0: 0, cam: close(R, 0.2), empurra: 0.07 }, { t0: 2.0, cam: close(R, -0.25), empurra: 0.06 }])(t) },
    { // 6. Cairns: ele visto pela vitrine da loja de madrugada; a TV mostra o "X" da 2ª semana (impacto)
      a: 21.36, nome: "lojaConveniencia", etiqueta: "CAIRNS.", trans: "folha", canto: "topoEsq",
      elenco: [{ quem: THEO, seed: 3, pos: L, expr: [[0, "olhaLado"], [2.12, "pensativo"], [3.88, "linha"], [7.7, "olhosGrandes"], [8.9, "pensativo"]], maos: [[0, "bolso"], [7.7, null], [8.9, "bolso"]], ouvindo: 80,
        escala: (t) => amassaEstica(t, [{ t: 7.7, tipo: "estica", forca: 0.1 }]) }],
      cam: (t) => cortes([
        { t0: 0, cam: um(L, 3.4, 0.2, 40), empurra: 0.06 },
        { t0: 2.12, cam: um(L, 3.2, -0.3, 40), empurra: 0.06 },
        { t0: 7.7, cam: close(L, 0.15), empurra: 0.08 },
      ])(t),
      por_cima: (_s, t) => (t < 5.48 ? <Vitrine t={t} vis={1} /> : t < 7.7 ? <TvEliminados t={t - 5.48} ate={7.7 - 5.48} x={0.26} /> : null) },
    { // 7. Nostalgia (2015): os plays subindo devagar; ele no quarto; depois os edits (plays disparam) e os irmãos Madden
      a: 31.26, nome: "quarto", etiqueta: "NOSTALGIA.", trans: "folha", canto: "topoDir",
      elenco: [{ quem: THEO, seed: 3, pos: Q, expr: [[0, "pensativo"], [2.0, "linha"], [4.24, "olhaBaixo"], [8.98, "olhosGrandes"], [10.66, "feliz"]], maos: [[0, "segurar"], [10.66, "pazDupla"]], sinal: [[10.66, "nota"]],
        escala: (t) => amassaEstica(t, [{ t: 8.98, tipo: "estica", forca: 0.1 }, { t: 10.66, tipo: "estica", forca: 0.08 }]) }],
      cam: (t) => cortes([
        { t0: 0, cam: close(Q, 0.15), empurra: 0.05 },
        { t0: 4.24, cam: close(Q, 0.2), empurra: 0.07 },
        { t0: 8.98, cam: close(Q, -0.2), empurra: 0.08 },
        { t0: 10.66, cam: um(Q, 3.4, 0.3, 46), empurra: 0.04 },
      ])(t),
      por_cima: (_s, t) => (t < 4.24 ? <Player t={t} ate={4.24} /> : t > 6.28 && t < 8.98 ? <Player t={t - 6.28} ate={8.98 - 6.28} rapido /> : null) },
    { // 8. platina em quatro países: os discos girando em volta dele (impacto)
      a: 43.84, nome: "quartoGamer", etiqueta: "PLATINA.", trans: "pincel", cor: "#e8c45a", canto: "topoEsq",
      elenco: [{ quem: THEO, seed: 3, pos: Q, expr: [[0, "estrelas"], [1.94, "feliz"], [4.0, "pensativo"]], maos: [[0, "pazDupla"], [4.0, "bolso"]],
        escala: (t) => amassaEstica(t, [{ t: 0.1, tipo: "estica", forca: 0.12 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: um(Q, 3.4, 0.2, 46), empurra: 0.05 }, { t0: 4.0, cam: close(Q, -0.15), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t > 0.1 && t < 4.0 ? <Discos t={t - 0.1} /> : null) },
    { // 9. sem nome: os dois lado a lado no poste; ele vira, abre a boca... e fecha (impacto, fundo "?")
      a: 50.06, nome: "posteBanco", etiqueta: "SEM NOME.", trans: "pincel", cor: "#14182a", canto: "topoDir",
      elenco: [
        { quem: THEO, seed: 3, pos: P_THEO, expr: [[0, "pensativo"], [2.02, "olhaLado"], [4.8, "surprised"], [5.6, "envergonhado"], [7.4, "olhaBaixo"]], sinal: [[4.8, "pergunta"], [7.4, null]],
          mais: (t) => ({ look: t > 4.8 && t < 7.4 ? 0.8 : 0, fala: t > 5.0 && t < 5.5 ? 0.6 : 0 }), escala: (t) => amassaEstica(t, [{ t: 4.8, tipo: "estica", forca: 0.1 }, { t: 7.4, tipo: "amassa", forca: 0.08 }]) },
        { quem: LIA_M, seed: 5, pos: P_LIA, expr: [[0, "pensativo"], [2.02, "olhaBaixo"], [5.6, "linha"], [7.4, "sad"]], maos: "bolso" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(P_THEO, P_LIA), 4.2, 0, 48), empurra: 0.05 },
        { t0: 4.8, cam: close(P_THEO, -0.15), empurra: 0.1, treme: 0.06 },
        { t0: 7.4, cam: close(P_LIA, 0.15), empurra: 0.07 },
        { t0: 8.4, cam: close(P_THEO, -0.1), empurra: 0.07 },
      ])(t) },
    { // 10. refrão sozinho: ela, com o moletom dele, encosta no ombro dele; ele desiste da pergunta e sorri de canto
      a: "refrao", nome: "posteBanco", canto: "topoEsq",
      elenco: [
        { quem: THEO, seed: 3, pos: P_THEO, facing: 1, expr: [[0, "olhosGrandes"], [1.2, "smile_closed"]], mais: (t) => ({ hug: t > 1.2 ? 1 : undefined }) },
        { quem: LIA_M, seed: 5, pos: P_LIA, facing: -1, expr: [[0, "linha"], [0.6, "shy"], [2.2, "smile_closed"]], sinal: [[2.2, "coracao"]],
          mais: (t) => ({ headTilt: t > 0.6 ? -12 : 0, hug: t > 0.6 ? -1 : undefined }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(P_THEO, P_LIA), 5.0, 0, 50, 1.45), empurra: 0.02 },
        { t0: 2.2, cam: close(P_LIA, 0.1), empurra: 0.05 },
      ])(t) },
    { // 11. perto demais: os dois indo embora pela calçada, ela com o moletom dele; a câmera recua; cartão SIM/NÃO
      a: 59.84, nome: "ruaNoite", etiqueta: "PERTO DEMAIS.", trans: "pincel", cor: "#1a1a2a", canto: "topoDir",
      moveis: (m) => (m.tipo === "carro" ? null : m), // sem carro passando na frente deles
      elenco: [
        { quem: THEO, seed: 3, pos: R_THEO, expr: "smile_closed", anda: { vel: 0.45, dir: "vai", r: 0.6 } },
        { quem: LIA_M, seed: 5, pos: R_LIA, expr: "smile_closed", anda: { vel: 0.45, dir: "vai", r: 0.6 } },
      ],
      cam: (t) => ({ pos: [0.2, 1.5, 4.6 - t * 0.2], look: [0.2, 1.0, -0.4 - t * 0.4], fov: 50 }) },
  ],
});
export const Friends2 = H.Video, Friends2Audio = H.Audio, FRIENDS2_FRAMES = H.FRAMES;

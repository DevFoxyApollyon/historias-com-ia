// "Everything On Fire" (Maia Toakley, 2026), versão 2 no molde: MESMA história e MESMOS áudios do vídeo de 03/12/2026
// (videos/eof/Fire.tsx). A Lia bloqueou o número do Theo e abriu o perfil dele mesmo assim. Diz a todo mundo que não sente
// falta; pede ao amigo em comum "não me conta nada dele", mas continua procurando. No fone, Everything On Fire (banner);
// fato: a Maia escreveu num quarto em cima de um bar em Londres, com violão emprestado. Na cabeça dela, o futuro continua:
// filhos, bagunça, cada um gritando na sua vez, o ombro dele quando os pais forem embora, os dois aguentando tudo pegando fogo.
// Refrão sozinho = o campo pegando fogo. Depois: doce e amargo; ela imagina falar a verdade e ele segurando ela; faz as
// contas ("ainda dá tempo"); a música se espalhou; o perfil dele continua aberto e, em outra cidade, ele abre o dela: por quê?
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/everything-on-fire-2/palavras.json).
// Áudio: o MESMO do vídeo antigo (pedido do usuário, 17/12/2026): corte em 43,0 s, 3,5 s de refrão sozinho, música
// a partir de 60 s (musicStart no Root). Na entrega, o áudio final é out/musica/everything-on-fire/audio_com.aac.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";

const COR = "#e0263a";
const SPLIT = 43.0, PAUSA = 3.5; // iguais ao vídeo antigo: o áudio é o mesmo (out/musica/everything-on-fire/audio_com.aac)
const FIM_NARR = 66.61;

// ---------------- elenco ----------------
const THEO = GAROTO, LIA = GAROTA, CAIO = EXTRAS.amigo;
const AMIGA1 = EXTRAS.amiga, AMIGA2 = EXTRAS.casacoVermelho;
const NINA: Outfit = { ...EXTRAS.crianca, hat: "rabo", hair: "#2a2024", jacket: "#f06a9a", seed: 24 };
const DAVI: Outfit = { ...EXTRAS.crianca, seed: 23 };
const FONE_LIA = "#f2f2f2"; // fone branco da Lia (o azul é só do Theo)

// ---------------- câmeras (close ≤ 2,6 m; dois bonecos ≥ 3,9 m e fov ≥ 48) ----------------
const close = (p: V3, lado = 0, dist = 2.55): Plano => ({ pos: [p[0] + lado, p[1] + 1.2, p[2] + Math.min(dist, 2.6)], look: [p[0], p[1] + 1.15, p[2]], fov: 44 }); // cabeça inteira no quadro
const dois = (p: V3, dist = 4.0, lado = 0, fov = 48, y = 1.3): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + Math.max(dist, 3.9)], look: [p[0], p[1] + 0.9, p[2]], fov: Math.max(fov, 48) });
const baixo = (p: V3, dist = 2.6): Plano => ({ pos: [p[0] + 0.2, p[1] + 0.45, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 44 });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;
const meio = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const fala = (t: number, a: number, b: number) => (t > a && t < b ? 0.55 * Math.abs(Math.sin(t * 12)) : 0);

// ---------------- lugares ----------------
const Q_LIA: V3 = [0.2, 0, 0.2];                                            // quartoNoite: centro
const F_LIA: V3 = [0.6, 0, 0.6], F_A1: V3 = [-0.45, 0, 0.35], F_A2: V3 = [1.65, 0, 0.3]; // festa: pista
const C_LIA: V3 = [-1.65, 0, -0.35], C_CAIO: V3 = [-0.25, 0, -0.35];        // cafeChuva: ao lado da mesa
const T_LIA: V3 = [0.2, 0, -2.6];                                           // tremNoite: corredor, em pé
const K_LIA: V3 = [-0.95, 0, -0.25], K_THEO: V3 = [0.25, 0, -0.25];         // cozinha
const K_NINA: V3 = [-2.4, 0, 0.1], K_DAVI: V3 = [1.9, 0, 0.1];
const P_THEO: V3 = [-0.3, 0.05, -1.0], P_LIA: V3 = [0.55, 0.05, -1.0];      // pierNevoa: meio
const G_THEO: V3 = [-0.25, 0, 0], G_LIA: V3 = [0.65, 0, 0];                 // campoPorDoSol: campo
const R_LIA: V3 = [0.55, 0, 0.2], R_THEO: V3 = [-0.35, 0, 0.2];             // cerejeira: frente do muro
const TR_LIA: V3 = [-0.5, 0, -2.7];                                         // terraco: na mureta
const A_THEO: V3 = [0.2, 0, 0.2];                                           // quartoAbajur: centro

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

/** corpo do celular (moldura + tela clara); devolve nada, desenha no g */
const celular = (g: CanvasRenderingContext2D, k: number, tela = "#f4f2fa") => {
  g.lineJoin = "round"; g.lineCap = "round";
  g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
  g.fillStyle = tela; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
};
/** rostinho redondo do avatar (cabelo + fone, se tiver) */
const avatar = (g: CanvasRenderingContext2D, x: number, y: number, r: number, cabelo: string, fone?: string) => {
  g.fillStyle = "#9ab4e8"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.arc(x, y, r - 4, 0, 7); g.clip();
  g.fillStyle = "#1e1e24"; g.beginPath(); g.ellipse(x, y + r * 0.95, r * 0.75, r * 0.45, 0, 0, 7); g.fill(); // ombro / moletom
  g.fillStyle = "#f2c6a6"; g.beginPath(); g.arc(x, y - r * 0.05, r * 0.45, 0, 7); g.fill();
  g.fillStyle = cabelo; g.beginPath(); g.arc(x, y - r * 0.2, r * 0.47, Math.PI, 0); g.fill();
  if (fone) { g.strokeStyle = fone; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y + r * 0.35, r * 0.42, 0.2, Math.PI - 0.2); g.stroke(); }
  g.restore();
};

/** o contato do Theo: o dedo aperta "Bloquear" e a tela estala para "Bloqueado" */
const Bloqueio: React.FC<{ t: number; aperta: number; ate: number }> = ({ t, aperta, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), b = t >= aperta;
    g.fillStyle = b ? "#3a0e18" : "#121628"; g.fillRect(0, 0, 1080, 1920);
    if (b) { g.fillStyle = "rgba(224,38,58,.28)"; for (let i = 0; i < 16; i++) { g.save(); g.translate(540, 1100); g.rotate(i * 0.4); g.fillRect(0, -10, 900, 20); g.restore(); } }
    celular(g, k);
    avatar(g, 540, 600, 110, "#2a2a30", "#3a7ae0");
    g.fillStyle = "#2a2a3a"; g.font = `800 64px ${MAO}`; g.textAlign = "center"; g.fillText("Theo", 540, 790);
    const s = b ? 1 : 1 - 0.06 * u(t, aperta - 0.25, aperta);
    g.save(); g.translate(540, 1110); g.scale(s, s);
    g.fillStyle = b ? "#7a7a8a" : COR; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-220, -70, 440, 140, 60); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = `800 54px ${MAO}`; g.fillText(b ? "Bloqueado" : "Bloquear", 0, 18); g.restore();
    if (!b) { const y = 1300 - 160 * u(t, 0.1, aperta); g.fillStyle = "#f2c6a6"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.ellipse(600, y, 70, 110, -0.2, 0, 7); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o perfil aberto: avatar, nome e a grade de fotos rolando (de quem: Theo ou Lia) */
const Perfil: React.FC<{ t: number; ate: number; quem?: "theo" | "lia" }> = ({ t, ate, quem = "theo" }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), theo = quem === "theo";
    g.fillStyle = "#0e1226"; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(120,160,255,.22)"; g.beginPath(); g.ellipse(540, 960, 620, 820, 0, 0, 7); g.fill();
    celular(g, k);
    g.save(); g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.clip();
    const rola = Math.floor(t * 6) * 26; // rola "em degraus", como o polegar
    avatar(g, 380, 520 - Math.min(rola, 200), 80, theo ? "#2a2a30" : "#1a1418", theo ? "#3a7ae0" : undefined);
    g.fillStyle = "#2a2a3a"; g.font = `800 52px ${MAO}`; g.textAlign = "left"; g.fillText(theo ? "theo" : "lia", 490, 510 - Math.min(rola, 200));
    g.fillStyle = "#8a8aa0"; g.font = `700 34px ${MAO}`; g.fillText(theo ? "visto por último: agora" : "1 nova foto", 490, 560 - Math.min(rola, 200));
    const cores = ["#e89a7a", "#6a8ac8", "#f0c860", "#8ac0a0", "#c87aa8", "#5a6a9a"];
    for (let i = 0; i < 15; i++) {
      const x = 272 + (i % 3) * 182, y = 660 + Math.floor(i / 3) * 182 - rola;
      g.fillStyle = cores[(i + (theo ? 0 : 2)) % 6]; g.fillRect(x, y, 172, 172);
      g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(x + 120, y + 50, 22, 0, 7); g.fill(); // sol da foto
      g.fillStyle = "rgba(20,20,40,.35)"; g.beginPath(); g.moveTo(x, y + 172); g.lineTo(x + 70, y + 90); g.lineTo(x + 172, y + 172); g.fill(); // morro
    }
    g.restore();
  }, [t, quem]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o quarto em cima do bar em Londres: cama, violão emprestado, janela com a placa do pub acesa e gente na rua */
const Londres: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#3a2a3a"; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "#5a3e4a"; g.fillRect(0, 0, 1080, 1300); // parede
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    // janela com a rua de noite
    g.fillStyle = "#1a2040"; g.beginPath(); g.rect(240, 240, 600, 620); g.fill(); g.stroke();
    g.fillStyle = "#2a2440"; for (let i = 0; i < 4; i++) g.fillRect(260 + i * 150, 420 - (i % 2) * 60, 130, 440); // prédios
    g.fillStyle = "#ffd890"; for (let i = 0; i < 12; i++) g.fillRect(285 + (i % 4) * 150, 470 + Math.floor(i / 4) * 110 - ((i % 4) % 2) * 60, 40, 50); // janelas acesas
    const pisca = Math.floor(t * 3) % 4 === 0 ? 0.5 : 1;
    g.save(); g.globalAlpha = pisca; g.fillStyle = "#e05a3a"; g.beginPath(); g.roundRect(590, 700, 220, 110, 16); g.fill(); g.stroke();
    g.fillStyle = "#ffe8b0"; g.font = `800 64px ${MAO}`; g.textAlign = "center"; g.fillText("PUB", 700, 778); g.restore();
    g.strokeStyle = INK; g.lineWidth = 16; g.beginPath(); g.moveTo(540, 240); g.lineTo(540, 860); g.moveTo(240, 550); g.lineTo(840, 550); g.stroke(); // cruz da janela
    // a cama e o violão em cima dela
    g.lineWidth = 14 + k; g.fillStyle = "#e8dcc8"; g.beginPath(); g.roundRect(80, 1180, 920, 260, 40); g.fill(); g.stroke();
    g.fillStyle = "#c86a5a"; g.beginPath(); g.roundRect(80, 1260, 920, 180, 40); g.fill(); g.stroke();
    g.save(); g.translate(560, 1180); g.rotate(-0.35);
    g.fillStyle = "#d89a50"; g.beginPath(); g.ellipse(0, 0, 150, 120, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(-190, 0, 120, 95, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#2a1a14"; g.beginPath(); g.arc(-90, 0, 42, 0, 7); g.fill();
    g.fillStyle = "#6a3a20"; g.beginPath(); g.rect(-760, -22, 470, 44); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-860, -36, 110, 72, 12); g.fill(); g.stroke();
    g.restore();
    // etiqueta "emprestado" pendurada no braço do violão
    if (t > 1.2) { g.save(); g.translate(330, 1010 + Math.sin(t * 3) * 6); g.rotate(0.15); g.fillStyle = "#fbf6e8"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-110, 0, 220, 90, 14); g.fill(); g.stroke();
      g.fillStyle = "#2a3a7a"; g.font = `700 36px ${MAO}`; g.textAlign = "center"; g.fillText("emprestado", 0, 58); g.restore(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** as notas do celular: a conta dela, linha por linha, e o "ainda dá tempo" sublinhado */
const Contas: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#141a2e"; g.fillRect(0, 0, 1080, 1920);
    celular(g, k, "#fbf3c8");
    g.fillStyle = "#8a7a4a"; g.font = `800 44px ${MAO}`; g.textAlign = "left"; g.fillText("notas", 300, 470);
    const L = ["eu: 24", "ele: 25", "+1 ano: volta", "+2: casa", "+4: filhos", "ainda dá tempo"];
    L.forEach((l, i) => {
      if (t < 0.25 + i * 0.4) return;
      g.fillStyle = i === 5 ? COR : "#2a2a3a"; g.font = `800 ${i === 5 ? 62 : 54}px ${MAO}`; g.fillText(l, 300, 600 + i * 130);
    });
    if (t > 0.25 + 5 * 0.4 + 0.3) { g.strokeStyle = COR; g.lineWidth = 8; g.beginPath(); g.moveTo(300, 1270); g.quadraticCurveTo(520, 1250 + k * 4, 760, 1272); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a cidade à noite: janela por janela, celulares acendendo com a mesma música */
const Cidade: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#0e1230"); f.addColorStop(1, "#2a1a3a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = INK; g.lineWidth = 12 + k; g.lineJoin = "round";
    const P = [[60, 520, 300], [400, 380, 280], [720, 600, 300]];
    let n = 0;
    for (const [x, y, w] of P) {
      g.fillStyle = "#2a2a4a"; g.beginPath(); g.rect(x, y, w, 1920 - y); g.fill(); g.stroke();
      for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) {
        const wx = x + 40 + c * (w / 2), wy = y + 60 + r * 170, acende = t > 0.2 + ((n * 7) % 23) * 0.12; n++;
        g.fillStyle = acende ? "#ffe0a0" : "#1a1a30"; g.fillRect(wx, wy, w / 2 - 70, 110);
        if (acende) { g.fillStyle = "#7ab0ff"; g.fillRect(wx + (w / 2 - 70) / 2 - 12, wy + 30, 24, 44); // o celular aceso na janela
          g.fillStyle = "#fff"; g.font = `800 40px ${MAO}`; g.textAlign = "center"; g.fillText("♪", wx + (w / 2 - 70) / 2 + 30, wy + 28 - ((t * 40 + n * 9) % 20)); }
      }
    }
    g.fillStyle = "#fff"; g.font = `800 70px ${MAO}`; g.textAlign = "center"; g.fillText("ago · 2026", 540, 1760);
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o campo pegando fogo: chamas pintadas no primeiro plano, brasas subindo e o céu esquentando (só na cabeça dela) */
const Fogo: React.FC<{ t: number; forca?: number }> = ({ t, forca = 1 }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), a = Math.min(1, t / 0.4) * forca;
    g.globalAlpha = a;
    const c = g.createLinearGradient(0, 0, 0, 1920); c.addColorStop(0, "rgba(255,90,30,.28)"); c.addColorStop(0.6, "rgba(255,140,40,.12)"); c.addColorStop(1, "rgba(255,60,20,.4)");
    g.fillStyle = c; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 10;
    for (let i = 0; i < 9; i++) { // labaredas, cada uma troca de desenho a cada 3 quadros (ferve)
      const x = i * 135 - 20, h = 260 + ((i * 53 + k * 41) % 120), w = 170;
      g.fillStyle = i % 2 ? "#ff7a2a" : "#ff4a1e"; g.beginPath(); g.moveTo(x - w / 2, 1920); g.quadraticCurveTo(x - w / 2 - 20, 1920 - h * 0.5, x + (k - 1) * 18, 1920 - h); g.quadraticCurveTo(x + w / 2 + 20, 1920 - h * 0.5, x + w / 2, 1920); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#ffd35a"; g.beginPath(); g.moveTo(x - w / 4, 1920); g.quadraticCurveTo(x - w / 4, 1920 - h * 0.35, x + (1 - k) * 10, 1920 - h * 0.55); g.quadraticCurveTo(x + w / 4, 1920 - h * 0.35, x + w / 4, 1920); g.closePath(); g.fill();
    }
    g.fillStyle = "#ffcf6a"; for (let i = 0; i < 40; i++) { const y = (1900 - ((t * 220 + i * 137) % 1700)); const x = (i * 211 + Math.sin(t * 2 + i) * 40) % 1080; g.beginPath(); g.arc(x, y, 5 + (i % 3) * 3, 0, 7); g.fill(); } // brasas
    g.globalAlpha = 1;
  }, [t, forca]);
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{el}</AbsoluteFill>;
};

/** brilho frio da tela do celular no rosto (quarto escuro) */
const LuzTela: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: Math.min(1, t / 0.2) * (0.85 + 0.15 * Math.sin(t * 7)),
    background: "radial-gradient(ellipse 700px 900px at 50% 62%, rgba(140,180,255,.45), rgba(90,130,255,.12) 50%, rgba(0,0,0,0) 75%)" }} />
);

/** véu cor-de-rosa do sonho (o futuro imaginado) */
const Sonho: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", background: "radial-gradient(ellipse 1100px 1500px at 50% 45%, rgba(0,0,0,0) 55%, rgba(255,200,230,.55) 100%)" }} />
);

/** quadro dentro do quadro: a janela do café, vista de fora, com chuva escorrendo */
const JanelaChuva: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, borderStyle: "solid", borderColor: "#2a2a3a", borderLeftWidth: 90, borderRightWidth: 90, borderTopWidth: 260, borderBottomWidth: 520, boxShadow: `inset 0 0 0 14px ${INK}` }} />
    {Array.from({ length: 14 }, (_, i) => (
      <div key={i} style={{ position: "absolute", left: 120 + ((i * 67) % 840), top: 270 + ((t * 260 + i * 97) % 1100), width: 8, height: 46, borderRadius: 4, background: "rgba(200,220,255,.55)" }} />
    ))}
  </AbsoluteFill>
);

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "everything-on-fire-2",
  credito: "MAIA TOAKLEY / EVERYTHING ON FIRE",
  narracao: { fim: FIM_NARR, split: SPLIT, pausa: PAUSA },
  fimExtra: 1.6, // total 71,7 s = duração do áudio antigo
  volume: { voz: 0.16, refrao: 0.95, fim: 0.95 },
  banner: { t: 15.6, titulo: "Everything On Fire", subtitulo: "Maia Toakley", detalhe: "Single (2026)", imagem: "everything-on-fire-2/banner.png", cor: COR },
  abertura: { titulo: "EVERYTHING ON FIRE", artista: "Maia Toakley", cor: COR, ate: 2.4 },
  pergunta: { texto: "VOCÊ DESBLOQUEARIA?", dur: 2.2, cor: COR },
  efeitos: {
    impactos: [0.95, 11.14, 33.24, 41.17, 62.66],
    fundos: [{ de: 6.45, ate: 7.4, simbolo: "nuvem", cor: "#5a6a9a" }, { de: 48.85, ate: 50.1, simbolo: "coracao", cor: "#f08aaa" }, { de: 64.75, ate: 65.7, simbolo: "?", cor: "#7a8ad8" }],
    tremores: [33.24, 41.17],
  },
  cenas: [
    { // 1. o contato do Theo: o dedo aperta "bloquear" (impacto, sob o cartão de abertura); depois o perfil dele aberto mesmo assim
      a: 0, nome: "quartoNoite", etiqueta: "BLOQUEADO.", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "linha"], [3.0, "olhosGrandes"], [3.6, "sad"]], maos: "segurar", mais: () => ({ blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, 0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 1.9 ? <Bloqueio t={t} aperta={0.95} ate={1.9} /> : t < 3.0 ? <Perfil t={t - 1.9} ate={3.0 - 1.9} /> : <LuzTela t={t - 3.0} />) },
    { // 2. a festa: as amigas perguntam se ela sente falta; ela sorri e balança a cabeça; o sorriso some (fundo "nuvem")
      a: 4.2, nome: "festa", etiqueta: "SENTE FALTA?", trans: "pincel", cor: "#2a1840",
      elenco: [
        { quem: AMIGA1, seed: 11, pos: F_A1, facing: 1, expr: [[0, "grin"], [2.25, "smile"]], maos: [[0, "acenar"], [1.2, null]], mais: (t) => ({ fala: fala(t, 0.1, 1.9) }) },
        { quem: AMIGA2, seed: 67, pos: F_A2, facing: -1, expr: [[0, "laugh"], [2.25, "worried"]], mais: (t) => ({ fala: fala(t, 0.8, 1.9) }) },
        { quem: LIA, seed: 5, pos: F_LIA, expr: [[0, "smile"], [2.25, "smile_closed"], [2.7, "olhaBaixo"]], maos: [[0, null], [2.7, "bolso"]],
          mais: (t) => ({ headTilt: t > 2.25 && t < 2.7 ? 8 * Math.sin(t * 22) : 0, fala: fala(t, 2.25, 2.9) }), escala: (t) => amassaEstica(t, [{ t: 2.7, tipo: "amassa", forca: 0.07 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(F_LIA, 4.6, -0.3, 52, 1.4), empurra: 0.05 },
        { t0: 2.25, cam: close(F_LIA, 0.1), empurra: 0.08 },
      ])(t) },
    { // 3. o café na chuva com o amigo em comum: "não me conta nada dele" (mão levantada, impacto)
      a: 7.57, nome: "cafeChuva", etiqueta: "NÃO ME CONTA.", trans: "pincel", cor: "#1a2438",
      elenco: [
        { quem: CAIO, seed: 8, pos: C_CAIO, facing: -1, expr: [[0, "smile"], [3.57, "worried"]], maos: [[0, "acenar"], [1.0, "bolso"]] },
        { quem: LIA, seed: 5, pos: C_LIA, facing: 1, expr: [[0, "pensativo"], [2.0, "linha"], [3.57, "determined"]], maos: [[0, "bolso"], [3.57, "acenar"]],
          mais: (t) => ({ fala: fala(t, 3.57, 5.0) }), escala: (t) => amassaEstica(t, [{ t: 3.57, tipo: "estica", forca: 0.1 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(C_LIA, C_CAIO), 4.2, 0.3, 50, 1.4), empurra: 0.04 },
        { t0: 2.0, cam: { pos: [C_CAIO[0] + 0.5, 1.4, C_CAIO[2] + 2.3], look: [C_LIA[0], 1.0, C_LIA[2]], fov: 42 }, empurra: 0.05 }, // por cima do ombro do Caio
        { t0: 3.57, cam: close(C_LIA, 0.15), empurra: 0.1, treme: 0.08 },
      ])(t) },
    { // 4. mas ela continua procurando: em pé no trem, o polegar rolando; põe o fone (banner desce)
      a: 12.97, nome: "tremNoite", etiqueta: "PROCURANDO.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: T_LIA, expr: [[0, "tedio"], [1.85, "linha"], [3.4, "pensativo"]], maos: [[0, "segurar"], [1.85, "orelha"]], sinal: [[3.4, "nota"]],
        ouvindo: 84, mais: (t) => ({ foneCor: FONE_LIA, fone: t > 1.85 ? "orelha" : "pescoco" }) }],
      cam: (t) => cortes([
        { t0: 0, cam: { pos: [1.2, 1.5, 0.6], look: [0.2, 1.0, -2.6], fov: 46 }, empurra: 0.05 },
        { t0: 1.85, cam: close(T_LIA, -0.15), empurra: 0.07 },
      ])(t),
      por_cima: (_s, t) => (t < 1.85 ? <LuzTela t={t} /> : null) },
    { // 5. fato: uma cantora de Sydney que escreveu num quarto em cima de um bar em Londres, com violão emprestado
      a: 18.54, nome: "tremNoite", etiqueta: "LONDRES.",
      elenco: [{ quem: LIA, seed: 5, pos: T_LIA, expr: [[0, "pensativo"], [2.1, "olhaLado"], [4.6, "smile_closed"]], maos: "orelha", ouvindo: 84, mais: () => ({ foneCor: FONE_LIA, fone: "orelha" }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(T_LIA, 4.0, 0.5, 48, 1.4), empurra: 0.04 }])(t),
      por_cima: (_s, t) => (t > 2.1 && t < 7.0 ? <Londres t={t - 2.1} ate={7.0 - 2.1} /> : null) },
    { // 6. "era a Lia inteira": close, os olhos marejam
      a: 25.72, nome: "tremNoite", etiqueta: "ERA ELA.",
      elenco: [{ quem: LIA, seed: 5, pos: T_LIA, expr: [[0, "linha"], [0.7, "marejado"]], maos: "orelha", ouvindo: 84, mais: () => ({ foneCor: FONE_LIA, fone: "orelha", blink: false }),
        escala: (t) => amassaEstica(t, [{ t: 0.7, tipo: "amassa", forca: 0.06 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(T_LIA, 0.15, 2.5), empurra: 0.08 }])(t) },
    { // 7. na cabeça dela, o futuro: a cozinha com a Nina e o Davi correndo; cada um gritando na sua vez (impacto)
      a: 27.17, nome: "cozinha", etiqueta: "NA CABEÇA DELA.", trans: "pincel", cor: "#f8c8d8",
      elenco: [
        { quem: THEO, seed: 3, pos: K_THEO, facing: -1, expr: [[0, "smile"], [2.78, "laugh"], [4.75, "olhaLado"], [6.07, "nervous"], [7.0, "laugh"]], maos: [[0, "bolso"], [6.07, null]],
          mais: (t) => ({ fala: fala(t, 6.07, 6.9) }), escala: (t) => amassaEstica(t, [{ t: 6.07, tipo: "estica", forca: 0.12 }]) },
        { quem: LIA, seed: 5, pos: K_LIA, facing: 1, expr: [[0, "smile_closed"], [2.78, "feliz"], [6.07, "laugh"], [7.0, "nervous"]], maos: [[0, null], [7.0, "boca"]],
          mais: (t) => ({ fala: fala(t, 7.0, 7.9) }), escala: (t) => amassaEstica(t, [{ t: 7.0, tipo: "estica", forca: 0.12 }]) },
        { quem: NINA, seed: 24, pos: K_NINA, expr: [[0, "laugh"], [4.75, "grin"], [6.07, "surprised"]], mais: (t) => ({ pulo: t > 2.78 ? Math.abs(Math.sin(t * 6)) * 0.5 : 0 }) },
        { quem: DAVI, seed: 23, pos: K_DAVI, expr: [[0, "grin"], [4.75, "laugh"], [7.0, "surprised"]], mais: (t) => ({ pulo: t > 2.78 ? Math.abs(Math.sin(t * 6 + 1.5)) * 0.5 : 0 }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(K_LIA, K_THEO), 4.8, 0, 50, 1.4), empurra: 0.05 },
        { t0: 2.78, cam: dois([0, 0, 0.2], 6.4, 0.3, 66, 1.7), empurra: 0.04 }, // aberto: crianças a ≥ 2,5 m
        { t0: 6.07, cam: close(K_THEO, -0.1), empurra: 0.1, treme: 0.08 },
        { t0: 7.0, cam: close(K_LIA, 0.1), empurra: 0.1 },
      ])(t),
      por_cima: () => <Sonho /> },
    { // 8. quando os pais forem embora, é no ombro dele que ela quer chorar (píer na névoa, abraço pelo ombro)
      a: 35.14, nome: "pierNevoa", etiqueta: "NO OMBRO DELE.", trans: "pincel", cor: "#2a3448",
      elenco: [
        { quem: THEO, seed: 3, pos: P_THEO, facing: 1, expr: [[0, "sad"], [1.41, "worried"]], mais: (t) => ({ reach: t > 1.41 ? 1 : undefined }) },
        { quem: LIA, seed: 5, pos: P_LIA, facing: -1, expr: [[0, "marejado"], [1.41, "chorando"]], maos: [[0, "rosto"], [1.41, null]],
          mais: (t) => ({ blink: false, encolher: t > 1.41 ? 0.2 * soluco(t, 1) : 0.1, reach: t > 1.41 ? -1 : undefined }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(P_THEO, P_LIA), 4.2, -0.3, 50, 1.35), empurra: 0.04 },
        { t0: 1.41, cam: close(P_LIA, 0.15), empurra: 0.07 },
      ])(t),
      por_cima: () => <Sonho /> },
    { // 9. na cabeça dela, os dois aguentam tudo: de mãos dadas no campo; "até tudo pegando fogo" (impacto, o fogo sobe)
      a: 38.58, nome: "campoPorDoSol", etiqueta: "TUDO PEGANDO FOGO.", trans: "pincel", cor: "#f09a50",
      elenco: [
        { quem: THEO, seed: 3, pos: G_THEO, facing: 1, expr: [[0, "smile_closed"], [2.59, "determined"]], mais: () => ({ reach: 1 }) },
        { quem: LIA, seed: 5, pos: G_LIA, facing: -1, expr: [[0, "smile_closed"], [2.59, "smile"]], mais: () => ({ reach: -1 }),
          escala: (t) => amassaEstica(t, [{ t: 2.59, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(G_THEO, G_LIA), 4.4, 0.3, 50, 1.7), empurra: 0.04 },
        { t0: 2.59, cam: dois(meio(G_THEO, G_LIA), 4.8, 0.4, 52, 1.4), empurra: 0.06, treme: 0.1 },
      ])(t),
      por_cima: (_s, t) => (t > 2.59 ? <Fogo t={t - 2.59} /> : null) },
    { // 10. refrão sozinho: o campo inteiro em chamas e os dois calmos. Mãos dadas; abraço; a mão dela; ela sozinha no campo
      a: "refrao", nome: "campoPorDoSol", trans: "pincel", cor: "#f07a40",
      elenco: [
        { quem: THEO, seed: 3, pos: G_THEO, facing: 1, expr: [[0, "smile_closed"], [1.0, "feliz"], [2.0, "smile"]],
          mais: (t) => ({ reach: t < 1.0 ? 1 : undefined, hug: t >= 1.0 && t < 2.0 ? 1 : undefined, vento: 0.5 * Math.sin(t * 2) }), escala: (t) => amassaEstica(t, [{ t: 1.0, tipo: "estica", forca: 0.08 }]) },
        { quem: LIA, seed: 5, pos: G_LIA, facing: -1, expr: [[0, "laugh"], [1.0, "smile_closed"], [2.0, "apaixonado"], [2.8, "olhaBaixo"]],
          mais: (t) => ({ reach: t < 1.0 ? -1 : undefined, hug: t >= 1.0 && t < 2.0 ? -1 : undefined, vento: 0.5 * Math.sin(t * 2 + 1) }), escala: (t) => amassaEstica(t, [{ t: 2.8, tipo: "amassa", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois(meio(G_THEO, G_LIA), 5.6, 0.5, 56, 1.6), empurra: 0.05 },
        { t0: 1.0, cam: dois(meio(G_THEO, G_LIA), 3.9, -0.2, 48, 1.25), empurra: 0.07 },
        { t0: 2.0, cam: close(G_LIA, 0.15), empurra: 0.08 },
        { t0: 2.8, cam: close(G_LIA, -0.1, 2.5), empurra: 0.06 },
      ])(t),
      por_cima: (_s, t) => <Fogo t={t + 1} forca={t < 2.8 ? 1 : Math.max(0.35, 1 - (t - 2.8) * 0.9)} /> },
    { // 11. "cortar contato é doce e amargo": ela volta do sonho, em pé no trem
      a: 43.12, nome: "tremNoite", etiqueta: "DOCE E AMARGO.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: T_LIA, expr: [[0, "olhosGrandes"], [0.6, "marejado"], [1.8, "smile_closed"]], maos: "orelha", ouvindo: 84, mais: () => ({ foneCor: FONE_LIA, fone: "orelha", blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(T_LIA, 0.15), empurra: 0.07 }, { t0: 1.8, cam: close(T_LIA, -0.15), empurra: 0.06 }])(t) },
    { // 12. ela imagina parar de fingir e falar a verdade; ele segura ela (abraço, fundo "coração")
      a: 45.83, nome: "cerejeira", etiqueta: "FALAR A VERDADE.", trans: "pincel", cor: "#1a2048",
      elenco: [
        { quem: LIA, seed: 5, pos: R_LIA, facing: -1, expr: [[0, "nervous"], [1.81, "determined"], [3.02, "chorando"], [4.0, "relief"]],
          mais: (t) => ({ fala: fala(t, 0.2, 2.6), hug: t > 3.02 ? -1 : undefined, blink: t < 3.02, encolher: t > 3.02 && t < 4.0 ? 0.15 * soluco(t, 1) : 0 }) },
        { quem: THEO, seed: 3, pos: R_THEO, facing: 1, expr: [[0, "olhaBaixo"], [1.81, "surprised"], [3.02, "smile_closed"]],
          mais: (t) => ({ hug: t > 3.02 ? 1 : undefined }), escala: (t) => amassaEstica(t, [{ t: 3.02, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(R_LIA, 0.15), empurra: 0.07 },
        { t0: 1.81, cam: close(R_THEO, -0.15), empurra: 0.08 },
        { t0: 3.02, cam: dois(meio(R_LIA, R_THEO), 3.9, 0, 48, 1.25), empurra: 0.06 },
      ])(t),
      por_cima: () => <Sonho /> },
    { // 13. ela faz as contas (as notas do celular): "ainda dá tempo", ela repete
      a: 50.49, nome: "quartoNoite", etiqueta: "AINDA DÁ TEMPO.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "pensativo"], [2.38, "determined"], [3.1, "linha"]], maos: [[0, "segurar"], [2.38, "peito"]], mais: (t) => ({ fala: fala(t, 2.38, 3.4) }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, 0.1), empurra: 0.06 }, { t0: 2.38, cam: close(Q_LIA, -0.15, 2.45), empurra: 0.08 }])(t),
      por_cima: (_s, t) => (t > 0.15 && t < 2.38 ? <Contas t={t - 0.15} ate={2.38 - 0.15} /> : <LuzTela t={t} />) },
    { // 14. a música saiu em agosto de 2026 e se espalhou: a cidade acende janela por janela; a Lia no terraço
      a: 54.02, nome: "terraco", etiqueta: "SE ESPALHOU.", trans: "pincel", cor: "#141838",
      elenco: [{ quem: LIA, seed: 5, pos: TR_LIA, facing: 0, expr: [[0, "pensativo"], [3.0, "olhaLado"]], maos: "orelha", ouvindo: 84, mais: () => ({ foneCor: FONE_LIA, fone: "orelha" }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(TR_LIA, 4.2, 0.6, 50, 1.5), empurra: 0.04 }])(t),
      por_cima: (_s, t) => (t > 0.1 && t < 3.0 ? <Cidade t={t - 0.1} ate={3.0 - 0.1} /> : null) },
    { // 15. porque quase todo mundo tem um futuro assim, que só existe na cabeça
      a: 58.32, nome: "terraco", etiqueta: "SÓ NA CABEÇA.",
      elenco: [{ quem: LIA, seed: 5, pos: TR_LIA, expr: [[0, "smile_closed"], [2.62, "marejado"]], maos: [[0, "orelha"], [2.62, "peito"]], ouvindo: 84, mais: () => ({ foneCor: FONE_LIA, fone: "orelha", blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(TR_LIA, 0.15), empurra: 0.06 }, { t0: 2.62, cam: close(TR_LIA, -0.15, 2.45), empurra: 0.07 }])(t) },
    { // 16. eco do começo: o perfil dele continua aberto (impacto); a luz da tela no rosto dela
      a: 62.66, nome: "quartoNoite", etiqueta: "AINDA ABERTO.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "linha"], [1.3, "sad"]], maos: "segurar", mais: () => ({ blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, 0.1), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t < 1.3 ? <Perfil t={t + 1} ate={1.3 + 1} /> : <LuzTela t={t - 1.3} />) },
    { // 17. em outra cidade, o Theo também abre o perfil dela (fundo "?"): por quê? A música fecha; pergunta SIM/NÃO
      a: 64.75, nome: "quartoAbajur", trans: "pincel", cor: "#1a1828",
      elenco: [{ quem: THEO, seed: 3, pos: A_THEO, expr: [[0, "olhaBaixo"], [1.0, "olhosGrandes"], [2.2, "sad"], [5.0, "marejado"]], maos: "segurar", mais: () => ({ blink: false }),
        escala: (t) => amassaEstica(t, [{ t: 1.0, tipo: "estica", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(A_THEO, -0.1), empurra: 0.06 }, { t0: 2.2, cam: close(A_THEO, 0.15, 2.45), empurra: 0.07 }, { t0: 5.0, cam: dois(A_THEO, 4.0, -0.5, 50, 1.5), empurra: -0.04 }])(t),
      por_cima: (_s, t) => (t > 1.0 && t < 2.2 ? <Perfil t={t - 1.0} ate={2.2 - 1.0} quem="lia" /> : <LuzTela t={t} />) },
  ],
});
export const EverythingOnFire2 = H.Video, EverythingOnFire2Audio = H.Audio, EVERYTHINGONFIRE2_FRAMES = H.FRAMES;

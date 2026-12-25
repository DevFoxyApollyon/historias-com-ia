// "Beanie" (Chezile, 2023): na mochila do Theo, um gorro pela metade com as agulhas presas.
// Aos 15, no ponto de ônibus na chuva, a Lia põe o gorro cinza dela na cabeça dele: "você vive com frio". Ele nunca tira.
// Aos 19 o tom dela muda ("tá, beijo"), o celular dela desliga toda noite às dez; ele aprende a tricotar um gorro pra ela.
// Refrão sozinho (o 2º "so cold, for you") = o esfriamento em cortes no ponto. Fato: o Chezile fez a música sem casa,
// de motel em motel. Fim: no ponto, ele de braços abertos; ela olha através dele, "não quero mais tentar", sobe no ônibus.
// Na mochila: 112 carreiras, uma por noite de celular desligado. Eco: "quem esfriou foi ela". A música fecha.
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/beanie/palavras.json).
// Música: musicStart = 8,75 s no Root (o 2º "so cold, for you" cai no buraco do refrão).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";

const COR = "#8a9ab8";
const SPLIT = 39.55, PAUSA = 8;
const FIM_NARR = 77.86, T_FIM = FIM_NARR + PAUSA + 0.2; // tempo do vídeo em que a narração acaba

// ---------------- elenco ----------------
const THEO = GAROTO, LIA = GAROTA;
const CINZA = "#8c8c96";
const THEO_G: Outfit = { ...GAROTO, hat: "beanie", cap: CINZA }; // com o gorro cinza da Lia
const THEO_GM: Outfit = { ...THEO_G, mochila: "#3a4a6a" };
const LIA_19: Outfit = { ...GAROTA, jacket: "#5a6a8a", tenis: "#5a6a8a", cachecol: "#c8c0d0" }; // aos 19, roupa fria

// ---------------- câmeras ----------------
// de frente (câmera em +z): close a ≥ 2,3 m (reação ≤ 2,6 m), dois bonecos a ≥ 3,9 m e fov ≥ 48
const close = (p: V3, lado = 0, dist = 2.55): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const dois = (p: V3, dist = 3.9, lado = 0, fov = 48, y = 1.25): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + Math.max(dist, 3.9)], look: [p[0], p[1] + 0.9, p[2]], fov: Math.max(fov, 48) });
// no ponto de ônibus a câmera fica na rua (−z), olhando o abrigo
const closeP = (p: V3, lado = 0, dist = 2.55): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] - dist], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const doisP = (p: V3, dist = 3.9, lado = 0, fov = 48, y = 1.25): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] - Math.max(dist, 3.9)], look: [p[0], p[1] + 0.9, p[2]], fov: Math.max(fov, 48) });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;
const meio = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

// ---------------- lugares ----------------
// pontoOnibus: banco x −1,3..1,3 / z 2,2..2,6 (assento 0,62); vidro em z 2,75; postes em x ±1,6; rua para −z
const P_THEO: V3 = [-0.45, 0, 1.6], P_LIA: V3 = [0.45, 0, 1.6], P_SO: V3 = [0, 0, 1.6];
// parqueOutono: caminho [0; 0; 0]
const PQ_THEO: V3 = [-0.45, 0, -2.2], PQ_LIA: V3 = [0.45, 0, -2.2];
// quartoNoite / quartoAbajur / quartoRosa: centro [0,2; 0; 0,2]
const Q: V3 = [0.2, 0, 0.2];
// posteBanco: banco em z −1,45; cone de luz do poste em [−0,4; 0; −1,2]
const PB: V3 = [-0.4, 0, -0.8];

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

/** o gorro de tricô pela metade, nas duas agulhas: `n` carreiras (0..1 da altura), cor do fio */
const desenhaGorro = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, n: number, k: number, fio = "#c86a7a") => {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineJoin = "round"; g.lineCap = "round";
  const h = 40 + 360 * n; // altura tricotada
  g.fillStyle = fio; g.strokeStyle = INK; g.lineWidth = 12 + k;
  g.beginPath(); g.moveTo(-260, 0); g.lineTo(260, 0); g.lineTo(250, h); g.quadraticCurveTo(0, h + 30, -250, h); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 5; // pontos em V, carreira por carreira
  for (let y = 24; y < h - 8; y += 30) for (let x = -230; x <= 230; x += 34) { g.beginPath(); g.moveTo(x - 12, y - 10); g.lineTo(x, y + 6); g.lineTo(x + 12, y - 10); g.stroke(); }
  g.strokeStyle = "rgba(20,10,30,.25)"; g.lineWidth = 8; g.beginPath(); g.moveTo(-250, 60); g.lineTo(250, 60); g.stroke(); // barra canelada
  // as duas agulhas atravessando a última carreira
  g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = "#d8dce4";
  for (const r of [-0.16, 0.16]) { g.save(); g.rotate(r); g.beginPath(); g.roundRect(-380, -14, 760, 22, 10); g.fill(); g.stroke(); g.beginPath(); g.arc(r < 0 ? -390 : 390, -3, 22, 0, 7); g.fillStyle = "#4a6aa8"; g.fill(); g.stroke(); g.fillStyle = "#d8dce4"; g.restore(); }
  // o novelo e o fio solto
  g.strokeStyle = fio; g.lineWidth = 7; g.beginPath(); g.moveTo(240, h - 10); g.bezierCurveTo(360, h + 80, 300, h + 220, 380, h + 300); g.stroke();
  g.fillStyle = fio; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(400, h + 330, 80, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = "rgba(20,10,30,.3)"; g.lineWidth = 5; for (const a of [0.3, 1.1, 1.9]) { g.beginPath(); g.arc(400, h + 330, 60, a, a + 1.8); g.stroke(); }
  g.restore();
};

/** dentro da mochila: o gorro pela metade com as agulhas; `conta` = as carreiras contadas até 112 */
const Mochila: React.FC<{ t: number; ate: number; conta?: number; vis?: number }> = ({ t, ate, conta, vis }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 900, 100, 540, 900, 1100); f.addColorStop(0, "#3a4a6a"); f.addColorStop(1, "#141a2a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#2a3654"; g.beginPath(); g.moveTo(80, 1700); g.lineTo(140, 560); g.quadraticCurveTo(540, 470, 940, 560); g.lineTo(1000, 1700); g.closePath(); g.fill(); g.stroke(); // boca da mochila
    g.fillStyle = "#1a2236"; g.beginPath(); g.ellipse(540, 640, 380, 90, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = "#c8c8d0"; g.lineWidth = 10; g.setLineDash([26, 14]); g.beginPath(); g.moveTo(150, 600); g.quadraticCurveTo(540, 510, 930, 600); g.stroke(); g.setLineDash([]); // zíper
    desenhaGorro(g, 540, 760, 1.0, 0.55, k);
    if (conta !== undefined) {
      const n = Math.round(112 * u(t, conta, conta + 1.6));
      g.strokeStyle = "#ffe14a"; g.lineWidth = 6; const linhas = Math.min(10, Math.ceil(n / 11.2));
      for (let i = 0; i < linhas; i++) { g.beginPath(); g.moveTo(330, 800 + i * 30); g.lineTo(750, 800 + i * 30); g.stroke(); }
      if (n > 0) { const pop = n >= 112 ? 1 + 0.2 * (1 - u(t, conta + 1.6, conta + 1.9)) : 1;
        g.save(); g.translate(540, 1460); g.scale(pop, pop); g.fillStyle = "#ffe14a"; g.strokeStyle = INK; g.lineWidth = 18; g.font = `900 260px ${MAO}`; g.textAlign = "center";
        g.strokeText(String(n), 0, 0); g.fillText(String(n), 0, 0); g.restore(); }
    }
  }, [t, conta]);
  return <AbsoluteFill style={{ opacity: (vis ?? entra(t)) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o celular: a conversa esfriando ("eu te amo" → "tá, beijo") */
const Conversa: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    g.fillStyle = "#141a2e"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
    g.fillStyle = "#f4f2fa"; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
    g.fillStyle = "#2a2a3a"; g.font = `800 46px ${MAO}`; g.textAlign = "left"; g.fillText("Lia", 300, 470);
    const baloes: [string, string, number][] = [["d", "eu te amo ♥♥", 0.1], ["e", "eu te amo mais", 0.3], ["d", "te amo muito", 0.7], ["e", "tá, beijo", 1.2]];
    baloes.forEach(([lado, txt, t0], i) => {
      if (t < t0) return; const s = Math.min(1, 0.6 + 0.4 * u(t, t0, t0 + 0.12));
      const y = 560 + i * 200, x = lado === "d" ? 300 : 430, w = i === 3 ? 260 : 360;
      g.save(); g.translate(x + w / 2, y + 50); g.scale(s, s); g.translate(-(x + w / 2), -(y + 50));
      g.fillStyle = lado === "d" ? "#2f7de1" : i === 3 ? "#c8c8d0" : "#d86a8a"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(i === 3 ? x + 100 : x, y, w, 110, 40); g.fill(); g.stroke();
      g.fillStyle = i === 3 ? "#4a4a5a" : "#fff"; g.font = `700 40px ${MAO}`; g.fillText(txt, (i === 3 ? x + 100 : x) + 26, y + 68); g.restore();
    });
    if (t > 1.6) { g.fillStyle = "#8a8aa0"; g.font = `700 36px ${MAO}`; g.textAlign = "right"; g.fillText("visto às 22:01", 790, 1390); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o celular dela: a tela apaga às 22:00 (desligar) */
const Desliga: React.FC<{ t: number; ate: number; apaga: number }> = ({ t, ate, apaga }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), a = u(t, apaga, apaga + 0.12);
    g.fillStyle = "#2a2030"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
    if (a < 1) {
      g.globalAlpha = 1 - a; const f = g.createLinearGradient(0, 400, 0, 1520); f.addColorStop(0, "#5a6ab8"); f.addColorStop(1, "#c88ab0"); g.fillStyle = f; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
      g.fillStyle = "#fff"; g.font = `800 150px ${MAO}`; g.textAlign = "center"; g.fillText("22:00", 540, 760);
      g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.roundRect(300, 1000, 480, 140, 40); g.fill();
      g.fillStyle = "#2a2a3a"; g.font = `700 40px ${MAO}`; g.fillText("desligar?", 540, 1085); g.globalAlpha = 1;
    }
    if (a > 0) { g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.ellipse(540, 960, 200 * (1 - a) + 4, 4, 0, 0, 7); g.fill(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** a chamada dele: "chamando Lia..." e cai na caixa postal */
const Chamada: React.FC<{ t: number; ate: number; cai: number }> = ({ t, ate, cai }) => {
  const el = useCanvas((g) => {
    const k = ferve(t), c = t > cai;
    g.fillStyle = "#0e1226"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = INK; g.lineWidth = 16 + k; g.fillStyle = "#1c1c22"; g.beginPath(); g.roundRect(230, 330, 620, 1260, 80); g.fill(); g.stroke();
    g.fillStyle = c ? "#2a2a34" : "#1a3a5a"; g.beginPath(); g.roundRect(262, 400, 556, 1120, 40); g.fill();
    g.fillStyle = "#d65a7a"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(540, 660, 110, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.font = `800 90px ${MAO}`; g.textAlign = "center"; g.fillText("L", 540, 692);
    g.font = `800 58px ${MAO}`; g.fillText("Lia", 540, 870);
    g.fillStyle = c ? "#e86a6a" : "#a8c8f0"; g.font = `700 44px ${MAO}`; g.fillText(c ? "caixa postal" : "chamando" + ".".repeat(1 + (Math.floor(t * 3) % 3)), 540, 950);
    g.fillStyle = "#e84a4a"; g.beginPath(); g.arc(540, 1330, 70, 0, 7); g.fill(); g.stroke();
    if (c) { g.fillStyle = "#8a8aa0"; g.font = `700 34px ${MAO}`; g.fillText("chamada 112", 540, 1480); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o tricô na luz do abajur: o gorro crescendo carreira por carreira */
const Trico: React.FC<{ t: number; ate: number; de: number; ate2: number }> = ({ t, ate, de, ate2 }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(700, 500, 60, 540, 900, 1200); f.addColorStop(0, "#ffd890"); f.addColorStop(0.5, "#a8704a"); f.addColorStop(1, "#2a1a1a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    const n = de + (ate2 - de) * u(t, 0, Math.max(0.1, ate - 0.2));
    desenhaGorro(g, 540, 760, 1.05, n, k);
    // as mãos dele segurando as agulhas
    g.fillStyle = "#f2c6a6"; g.strokeStyle = INK; g.lineWidth = 12;
    for (const [x, r] of [[170, 0.3], [910, -0.3]] as [number, number][]) { g.save(); g.translate(x, 770 + Math.sin(t * 9 + x) * 8); g.rotate(r); g.beginPath(); g.ellipse(0, 0, 100, 74, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#24242c"; g.beginPath(); g.roundRect(x < 540 ? -420 : 60, -70, 360, 150, 50); g.fill(); g.stroke(); g.fillStyle = "#f2c6a6"; g.restore(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: entra(t) * some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o fim: o gorro pela metade deixado no banco do ponto, as agulhas presas */
const Final: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#1a2240"); f.addColorStop(0.6, "#3a4a6a"); f.addColorStop(1, "#141826"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(160,190,230,.18)"; g.fillRect(0, 0, 1080, 1100); // vidro do abrigo
    g.strokeStyle = INK; g.lineWidth = 14 + k; g.lineJoin = "round";
    g.fillStyle = "#6a4630"; g.beginPath(); g.rect(-20, 1180, 1120, 120); g.fill(); g.stroke(); // o banco
    g.fillStyle = "#4a3020"; g.beginPath(); g.rect(-20, 1300, 1120, 60); g.fill(); g.stroke();
    desenhaGorro(g, 520, 1020, 0.62, 0.55, k);
    g.fillStyle = "rgba(220,230,255,.55)"; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc((i * 157 + t * 12) % 1080, (i * 263 + t * 40) % 1920, 3 + (i % 3) * 2, 0, 7); g.fill(); } // frio no ar
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};

/** vapor da respiração no frio (sopro que sai e some) */
const Vapor: React.FC<{ t: number; x: number; y: number }> = ({ t, x, y }) => {
  const c = (t % 2.2) / 2.2, a = c < 0.6 ? Math.sin((c / 0.6) * Math.PI) * 0.5 : 0;
  return <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: x + 60 * c, top: y - 40 * c, width: 120 + 120 * c, height: 70 + 60 * c, borderRadius: "50%", background: "rgba(230,240,255,.9)", opacity: a, filter: "blur(10px)" }} />
  </AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "beanie",
  credito: "CHEZILE / BEANIE",
  narracao: { fim: FIM_NARR, split: SPLIT, pausa: PAUSA },
  fimExtra: 4.5,
  volume: { voz: 0.16, refrao: 0.95, fim: 0.95 },
  banner: { t: 37.1, titulo: "Beanie", subtitulo: "Chezile", detalhe: "47 (2023)", imagem: "beanie/banner.png", cor: COR },
  abertura: { titulo: "BEANIE", artista: "Chezile", cor: COR, ate: 2.4 },
  pergunta: { texto: "", dur: 3.6, compartilhar: { musica: "Beanie", artista: "Chezile" }, cor: COR },
  efeitos: {
    impactos: [10.54, 25.46, 55.4, 61.66],
    fundos: [{ de: 12.14, ate: 13.3, simbolo: "coracao", cor: "#f08aaa" }, { de: 29.3, ate: 30.0, simbolo: "nuvem", cor: "#5a6a9a" }, { de: 52.6, ate: 53.4, simbolo: "!", cor: "#e8b040" }],
    tremores: [55.4, 61.66],
  },
  cenas: [
    { // 1. o gorro pela metade dentro da mochila (sob o cartão de abertura); depois o banco do ponto vazio na chuva
      a: 0, nome: "pontoOnibus", etiqueta: "PELA METADE.", cor: "#141a2a",
      elenco: [],
      cam: (t) => cortes([{ t0: 0, cam: { pos: [0.2, 1.3, -1.6], look: [-0.2, 0.8, 2.4], fov: 44 }, empurra: 0.08 }])(t),
      por_cima: (_s, t) => (t < 3.3 ? <Mochila t={t} ate={3.3} vis={1} /> : null) },
    { // 2. aos 15: ele sozinho no ponto, molhado, encolhido de frio
      a: 4.92, nome: "pontoOnibus", etiqueta: "AOS 15.", trans: "pincel", cor: "#141a2a",
      elenco: [{ quem: THEO, seed: 3, pos: P_THEO, expr: [[0, "worried"], [1.94, "sweat"]], maos: "bolso", mais: (t) => ({ molhado: true, encolher: 0.35 + 0.05 * Math.sin(t * 20) }) }],
      cam: (t) => cortes([{ t0: 0, cam: doisP(P_THEO, 4.2, 0.3, 48, 1.35), empurra: 0.05 }, { t0: 1.94, cam: closeP(P_THEO, 0.1), empurra: 0.06 }])(t) },
    { // 3a. a Lia chega do lado dele e tira o gorro dela
      a: 8.7, nome: "pontoOnibus", etiqueta: "VIVE COM FRIO.",
      elenco: [
        { quem: THEO, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "sweat"], [0.6, "surprised"]], maos: "bolso", mais: () => ({ molhado: true, encolher: 0.3 }) },
        { quem: LIA, seed: 5, pos: P_LIA, facing: 1, expr: [[0, "smile"], [0.9, "smile_closed"]], mais: () => ({ molhado: true, reach: -1 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: doisP(meio(P_THEO, P_LIA), 3.9, 0.2, 48), empurra: 0.05 }])(t) },
    { // 3b. o gorro na cabeça dele (impacto): ele fica vermelho; "você vive com frio" (fundo coração)
      a: 10.54, nome: "pontoOnibus", etiqueta: "VIVE COM FRIO.",
      elenco: [
        { quem: THEO_G, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "olhosGrandes"], [0.4, "blush"], [2.6, "apaixonado"]], maos: [[0, null], [0.4, "rosto"]], mais: () => ({ molhado: true }),
          escala: (t) => amassaEstica(t, [{ t: 0.05, tipo: "estica", forca: 0.12 }]) },
        { quem: LIA, seed: 5, pos: P_LIA, facing: 1, expr: [[0, "grin"], [1.6, "smile"], [2.5, "smile_closed"]], mais: (t) => ({ molhado: true, fala: t > 1.6 && t < 2.6 ? 0.55 * Math.abs(Math.sin(t * 12)) : 0 }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: closeP(P_THEO, -0.1), empurra: 0.1, treme: 0.08 },
        { t0: 1.6, cam: closeP(P_LIA, 0.1), empurra: 0.06 },
        { t0: 2.6, cam: closeP(P_THEO, -0.1, 2.5), empurra: 0.07 },
      ])(t) },
    { // 4. nem no verão: os dois andando no parque dourado, ele de gorro no calor, ela rindo
      a: 13.94, nome: "parqueOutono", etiqueta: "NEM NO VERÃO.", trans: "pincel", cor: "#f0c890",
      elenco: [
        { quem: THEO_G, seed: 3, pos: PQ_THEO, facing: 1, expr: [[0, "grin"], [1.62, "sweat"]], maos: "bolso", anda: { vel: 0.5, dir: "vem" } },
        { quem: LIA, seed: 5, pos: PQ_LIA, facing: -1, expr: [[0, "laugh"], [1.62, "piscadinha"]], maos: [[0, "boca"], [1.62, null]], anda: { vel: 0.5, dir: "vem" } },
      ],
      cam: (t) => { const z = PQ_THEO[2] + (t < 0.5 ? (0.5 * t * t) / 1 : 0.5 * (t - 0.25)); return camCortes(t, [{ t0: 0, cam: { pos: [0.2, 1.3, z + 4.2], look: [0, 0.9, z], fov: 48 } }]) as CamK; } },
    { // 5. aos 19: o celular no ouvido; o sorriso some no tom dela
      a: 16.82, nome: "quartoNoite", etiqueta: "AOS 19.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO_G, seed: 3, pos: Q, expr: [[0, "smile"], [1.04, "linha"], [2.14, "pensativo"]], maos: "orelha", mais: () => ({ fone: "pescoco", prop: "phone" }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q, 3.9, 0.3, 48, 1.3), empurra: 0.04 }, { t0: 2.14, cam: close(Q, 0.15), empurra: 0.07 }])(t) },
    { // 6. "tá, beijo": a conversa no celular; close dele, olhos baixos
      a: 20.06, nome: "quartoNoite", etiqueta: "TÁ, BEIJO.",
      elenco: [{ quem: THEO_G, seed: 3, pos: Q, expr: [[0, "olhaBaixo"], [2.3, "linha"]], maos: "segurar", mais: () => ({ prop: "phone" }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q, -0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 2.5 ? <Conversa t={t} ate={2.5} /> : null) },
    { // 7. toda noite às dez: a Lia no quarto dela desliga o celular sem olhar (impacto na tela apagando)
      a: 23.0, nome: "quartoRosa", etiqueta: "ÀS DEZ.", trans: "pincel", cor: "#2a1a30",
      elenco: [{ quem: LIA_19, seed: 5, pos: Q, expr: [[0, "linha"], [1.0, "olhaBaixo"], [2.6, "tedio"]], maos: "segurar", mais: () => ({ prop: "phone" }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q, 3.9, -0.3, 48, 1.3), empurra: 0.04 }, { t0: 2.6, cam: close(Q, -0.1), empurra: -0.04 }])(t),
      por_cima: (_s, t) => (t > 1.14 && t < 2.6 ? <Desliga t={t - 1.14} ate={2.6 - 1.14} apaga={2.46 - 1.14} /> : null) },
    { // 8. ele liga mesmo assim: cai direto na caixa (fundo nuvem)
      a: 26.42, nome: "quartoNoite", etiqueta: "CAIXA POSTAL.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO_G, seed: 3, pos: Q, expr: [[0, "worried"], [2.88, "sad"]], maos: "orelha", mais: () => ({ fone: "pescoco", prop: "phone" }),
        escala: (t) => amassaEstica(t, [{ t: 2.88, tipo: "amassa", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q, 0.15), empurra: 0.06 }, { t0: 2.88, cam: close(Q, -0.1, 2.45), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t > 1.2 && t < 2.88 ? <Chamada t={t - 1.2} ate={2.88 - 1.2} cai={2.04 - 1.2} /> : null) },
    { // 9. de madrugada, na luz do abajur, aprendendo a tricotar por vídeo: erra, sua, insiste
      a: 30.08, nome: "quartoAbajur", etiqueta: "DE MADRUGADA.", trans: "pincel", cor: "#3a2418",
      elenco: [{ quem: THEO_G, seed: 3, pos: Q, expr: [[0, "determined"], [0.92, "sweat"], [2.48, "emburrado"]], maos: "segurar", sinal: [[2.48, "reticencias"]],
        escala: (t) => amassaEstica(t, [{ t: 2.48, tipo: "amassa", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q, 3.9, 0.4, 48, 1.3), empurra: 0.05 }, { t0: 0.92, cam: close(Q, 0.15), empurra: 0.07 }, { t0: 2.48, cam: close(Q, -0.15, 2.45), empurra: 0.06 }])(t) },
    { // 10. queria devolver o gorro: o gorro dela crescendo nas agulhas; ele sorri cansado
      a: 33.58, nome: "quartoAbajur", etiqueta: "PRA ELA.",
      elenco: [{ quem: THEO_G, seed: 3, pos: Q, expr: [[0, "smile_closed"], [2.76, "sleepy"]], maos: "segurar" }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q, 0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 1.94 ? <Trico t={t} ate={1.94} de={0.08} ate2={0.3} /> : null) },
    { // 11. no fone, Beanie (banner desce); ele segue tricotando ouvindo
      a: 37.1, nome: "quartoAbajur", etiqueta: "BEANIE.",
      elenco: [{ quem: THEO_G, seed: 3, pos: Q, expr: [[0, "pensativo"], [1.0, "smile_closed"]], maos: "orelha", ouvindo: 76, sinal: [[1.0, "nota"]] }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q, -0.1), empurra: 0.07 }])(t) },
    { // 12. refrão sozinho: o esfriamento no ponto, em cortes. Ela no celular, de lado; ele olhando; o tricô à noite; ele sozinho
      a: "refrao", nome: "pontoOnibus", trans: "pincel", cor: "#141a2a",
      elenco: [
        { quem: THEO_G, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "smile"], [2.0, "linha"], [6.0, "olhaBaixo"]], maos: [[0, null], [2.0, "bolso"]], look: 0.5, mais: (t) => ({ encolher: t > 6 ? 0.25 : 0 }),
          escala: (t) => amassaEstica(t, [{ t: 6.0, tipo: "amassa", forca: 0.08 }]) },
        { quem: LIA_19, seed: 5, pos: P_LIA, facing: 1, expr: [[0, "olhaBaixo"], [2.0, "tedio"], [4.2, "olhaLado"]], maos: "segurar", look: -0.7, mais: () => ({ prop: "phone" }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: doisP(meio(P_THEO, P_LIA), 3.9, 0, 48), empurra: 0.05 },
        { t0: 2.0, cam: closeP(P_LIA, 0.1), empurra: 0.07 },
        { t0: 4.2, cam: closeP(P_THEO, -0.1), empurra: 0.07 },
        { t0: 6.0, cam: doisP(meio(P_THEO, P_LIA), 5.2, 0.4, 52, 1.5), empurra: -0.04 },
      ])(t),
      por_cima: (_s, t) => (t > 3.2 && t < 4.2 ? <Trico t={t - 3.2} ate={1.0} de={0.3} ate2={0.45} /> : null) },
    { // 13. fato: o Chezile fez a música sem casa. O Theo sozinho no cone de luz do poste, respirando vapor
      a: 39.68, nome: "posteBanco", etiqueta: "SEM CASA.", trans: "pincel", cor: "#202818",
      elenco: [{ quem: THEO_G, seed: 3, pos: PB, expr: [[0, "pensativo"], [1.3, "linha"], [2.58, "olhaLado"]], maos: "bolso", look: -0.4, mais: (t) => ({ encolher: 0.3 + 0.04 * Math.sin(t * 18) }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(PB, 4.6, 0.6, 50, 1.5), empurra: 0.05 }, { t0: 2.58, cam: dois(PB, 3.9, -0.3, 48, 1.3), empurra: 0.04 }])(t),
      por_cima: (_s, t) => <Vapor t={t} x={560} y={780} /> },
    { // 14. ele sabia o que é frio; o Theo estava aprendendo (close, olhando a rua vazia)
      a: 44.1, nome: "posteBanco", etiqueta: "O FRIO.",
      elenco: [{ quem: THEO_G, seed: 3, pos: PB, expr: [[0, "sad"], [1.84, "olhaBaixo"]], maos: "bolso", look: -0.5, mais: () => ({ encolher: 0.3 }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(PB, 0.15), empurra: 0.06 }, { t0: 1.84, cam: close(PB, -0.15, 2.45), empurra: 0.07 }])(t),
      por_cima: (_s, t) => <Vapor t={t + 1} x={600} y={720} /> },
    { // 15. no inverno, no ponto de sempre: ele de braços abertos; ela chegando pela calçada
      a: 47.82, nome: "pontoOnibus", etiqueta: "BRAÇOS ABERTOS.", trans: "pincel", cor: "#141a2a",
      elenco: [
        { quem: THEO_GM, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "olhaLado"], [1.5, "smile"], [2.8, "feliz"]], maos: [[0, "bolso"], [2.8, "acenar"]],
          escala: (t) => amassaEstica(t, [{ t: 2.8, tipo: "estica", forca: 0.1 }]) },
        { quem: LIA_19, seed: 5, pos: [2.4, 0, 1.6], facing: 1, expr: "linha", maos: "bolso", anda: { vel: 0.45, dir: "esquerda" }, mais: () => ({ facing: 1 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: doisP([0.7, 0, 1.6], 5.2, 0, 54, 1.4), empurra: 0.04 }, { t0: 2.8, cam: closeP(P_THEO, -0.1), empurra: 0.07 }])(t) },
    { // 16. ela olhou através dele: close dela olhando além; close dele, os braços descendo (fundo "!")
      a: 52.04, nome: "pontoOnibus", etiqueta: "ATRAVÉS DELE.",
      elenco: [
        { quem: THEO_GM, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "smile"], [1.38, "olhosGrandes"], [2.2, "worried"]], maos: [[0, "acenar"], [2.2, "bolso"]] },
        { quem: LIA_19, seed: 5, pos: [0.6, 0, 1.6], facing: 1, expr: [[0, "linha"], [0.6, "olhaLado"]], maos: "bolso", look: 0.9 },
      ],
      cam: (t) => cortes([{ t0: 0, cam: closeP([0.6, 0, 1.6], 0.1), empurra: 0.07 }, { t0: 1.38, cam: closeP(P_THEO, -0.1, 2.5), empurra: 0.07 }])(t) },
    { // 17. "eu não quero mais tentar, Theo" (impacto); ele trava
      a: 54.78, nome: "pontoOnibus", etiqueta: "NÃO QUERO MAIS.",
      elenco: [
        { quem: LIA_19, seed: 5, pos: [0.6, 0, 1.6], facing: 1, expr: [[0, "olhaBaixo"], [1.0, "linha"]], maos: "bolso", mais: (t) => ({ fala: t < 1.9 ? 0.45 * Math.abs(Math.sin(t * 11)) : 0 }) },
        { quem: THEO_GM, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "worried"], [0.62, "shock"], [1.9, "marejado"]], maos: [[0, "bolso"], [1.9, "boca"]], mais: () => ({ blink: false }),
          escala: (t) => amassaEstica(t, [{ t: 0.62, tipo: "estica", forca: 0.12 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: closeP([0.6, 0, 1.6], 0.1, 2.45), empurra: 0.07 }, { t0: 0.62, cam: closeP(P_THEO, -0.1, 2.45), empurra: 0.1, treme: 0.1 }])(t) },
    { // 18. ela vai embora pela calçada (a câmera recua); ele fica no ponto
      a: 57.2, nome: "pontoOnibus", etiqueta: "ELE FICOU.",
      elenco: [
        { quem: LIA_19, seed: 5, pos: [0.6, 0, 1.6], facing: -1, expr: [[0, "marejado"], [1.2, "linha"]], maos: "bolso", anda: { vel: 0.6, dir: "direita", de: 0.1 }, mais: () => ({ facing: -1 }) },
        { quem: THEO_GM, seed: 3, pos: P_THEO, facing: -1, expr: [[0, "marejado"], [1.4, "olhaBaixo"]], maos: "bolso", look: 0.8, mais: () => ({ blink: false, encolher: 0.2 }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: doisP([0.3, 0, 1.6], 5.2, 0, 54, 1.45), empurra: -0.08 }])(t) },
    { // 19. abriu a mochila: as carreiras contadas até 112 (impacto); close dele
      a: 59.46, nome: "pontoOnibus", etiqueta: "112.",
      elenco: [{ quem: THEO_GM, seed: 3, pos: P_SO, expr: [[0, "olhaBaixo"], [2.2, "olhosGrandes"], [3.4, "marejado"]], maos: "segurar", mais: () => ({ blink: false }),
        escala: (t) => amassaEstica(t, [{ t: 2.2, tipo: "estica", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: closeP(P_SO, 0.1), empurra: 0.07 }, { t0: 2.82, cam: closeP(P_SO, -0.1, 2.45), empurra: 0.08 }])(t),
      por_cima: (_s, t) => (t > 0.3 && t < 2.82 ? <Mochila t={t - 0.3} ate={2.52} conta={0.3} /> : null) },
    { // 20. uma por noite de celular desligado: o choro em 3 tempos, o gorro nas mãos
      a: 63.44, nome: "pontoOnibus", etiqueta: "UMA POR NOITE.",
      elenco: [{ quem: THEO_GM, seed: 3, pos: P_SO, expr: [[0, "marejado"], [1.2, "chorando"], [2.4, "berreiro"]], maos: [[0, "segurar"], [2.4, "rosto"]],
        mais: (t) => ({ blink: false, encolher: t > 1.2 ? 0.2 * soluco(t, 1) : 0 }) }],
      cam: (t) => cortes([{ t0: 0, cam: closeP(P_SO, 0.15), empurra: 0.06 }, { t0: 2.4, cam: doisP(P_SO, 3.9, -0.4, 48, 1.3), empurra: 0.04 }])(t) },
    { // 21. eco: "você vive com frio" / "quem esfriou foi ela"; ele deixa o gorro pela metade no banco e arruma o cinza
      a: 66.7, nome: "pontoOnibus",
      elenco: [{ quem: THEO_GM, seed: 3, pos: P_SO, expr: [[0, "chorando"], [1.7, "marejado"], [5.42, "sad"], [6.28, "relief"]], maos: [[0, "segurar"], [3.4, null], [5.42, "nuca"], [6.28, "bolso"]],
        mais: (t) => ({ blink: false, encolher: t < 1.7 ? 0.15 * soluco(t, 1) : 0.1 }) }],
      cam: (t) => cortes([{ t0: 0, cam: doisP(P_SO, 3.9, 0.3, 48, 1.3), empurra: 0.05 }, { t0: 3.4, cam: closeP(P_SO, -0.1), empurra: 0.06 }, { t0: 6.28, cam: closeP(P_SO, 0.15, 2.45), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t > 1.7 && t < 3.4 ? <Final t={t} vis={entra(t, 1.7) * some(t, 3.4)} /> : null) },
    { // 22. ele vai embora a pé pela calçada, a câmera recuando; o vapor da respiração. Depois o gorro no banco vazio
      a: 73.9, nome: "pontoOnibus",
      elenco: [{ quem: THEO_GM, seed: 3, pos: P_SO, facing: 1, expr: [[0, "relief"], [2.06, "smile_closed"]], maos: "bolso", anda: { vel: 0.55, dir: "esquerda", de: 0.4 }, mais: () => ({ facing: 1 }) }],
      cam: (t) => cortes([{ t0: 0, cam: doisP(P_SO, 4.4, -0.3, 50, 1.4), empurra: -0.1 }])(t),
      por_cima: (sec, t) => (sec > T_FIM - 0.3 ? <Final t={sec - T_FIM} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} /> : <Vapor t={t} x={460} y={800} />) },
  ],
});
export const Beanie = H.Video, BeanieAudio = H.Audio, BEANIE_FRAMES = H.FRAMES;

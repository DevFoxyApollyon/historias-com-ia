// "My Ordinary Life" (The Living Tombstone, 2017): três da manhã, disco de platina na parede, e o Theo (19) sem sentir nada.
// Aos 16, fazia batida no quarto com um fone azul rachado; só o Davi ouvia e dizia "tá ruim. Faz de novo." Aos 19, uma música
// explodiu: palco, festa, todo mundo dizendo que tudo é genial; ele mente que está ótimo; cercado de gente, intocável; não
// responde o Davi. Refrão sozinho = o terraço, olhos fechados, a cidade lá embaixo. Fato: a banda começou com um garoto sozinho
// em Tel Aviv que só depois chamou um amigo. Fim: no estojo do fone velho, o papel amarelo do Davi; ele manda uma música nova
// às 3h10 e a resposta chega: "tá ruim. Faz de novo." A música fecha.
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/my-ordinary-life/palavras.json).
// Música: musicStart = 33,52 s no Root (o primeiro refrão, 73,94 s, cai no buraco do refrão).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";

const COR = "#e8c040";
const SPLIT = 40.42, PAUSA = 8;
const FIM_NARR = 70.76, T_FIM = FIM_NARR + PAUSA + 0.2; // tempo do vídeo em que a narração acaba

// ---------------- elenco ----------------
const THEO = GAROTO, DAVI = EXTRAS.amigo, FA1 = EXTRAS.amiga, FA2 = EXTRAS.rival;

// ---------------- câmeras (close a 2,75 m: a etiqueta não encosta no cabelo) ----------------
const close = (p: V3, lado = 0, dist = 2.75): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const dois = (p: V3, dist = 3.4, lado = 0, fov = 42, y = 1.25): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + dist], look: [p[0], p[1] + 0.9, p[2]], fov });
const baixo = (p: V3, dist = 2.9): Plano => ({ pos: [p[0] + 0.2, p[1] + 0.45, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 44 });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- lugares ----------------
const E: V3 = [0, 0, -1.6]; // quartoEscuro: centro
const Q: V3 = [0.9, 0, -0.4], Q_D: V3 = [-0.05, 0, -0.4]; // quarto: na frente da mesa; o Davi a 0,95 m
const P: V3 = [0.1, 0, -1.1]; // palcoRock: mic
const B: V3 = [0.3, 0, -2.6], B_F1: V3 = [-0.75, 0, -3.3], B_F2: V3 = [1.4, 0, -3.2]; // balada: pista + dois fãs
const T: V3 = [-0.5, 0, -2.7]; // terraço: na frente da mureta, de frente pra câmera
const M: V3 = [0.2, 0, 0.2]; // quartoManha: centro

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
const u01 = (x: number) => Math.min(1, Math.max(0, x));

/** a mão segurando o celular, tela grande; `bolhas` aparecem uma a uma; `apaga` = tela desligando */
const Celular: React.FC<{ t: number; ate: number; topo: string; bolhas: { de: number; txt: string; minha?: boolean; arquivo?: boolean }[]; hora: string; apaga?: number; acende?: number }> =
  ({ t, ate, topo, bolhas, hora, apaga, acende }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 900, 100, 540, 900, 1200); f.addColorStop(0, "#3a2a5a"); f.addColorStop(1, "#0c0a18"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.save(); g.translate(540, 980); g.rotate(-0.04);
    g.fillStyle = "#1a1a22"; g.beginPath(); g.roundRect(-300, 380, 600, 420, 90); g.fill(); g.stroke(); // mão/manga do moletom
    g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(-290, -620, 580, 1180, 60); g.fill(); g.stroke(); // celular
    const luz = acende !== undefined ? u01((t - acende) / 0.08) : 1, off = apaga !== undefined ? u01((t - apaga) / 0.1) : 0;
    g.globalAlpha = luz * (1 - off);
    g.fillStyle = "#f2eee8"; g.beginPath(); g.roundRect(-250, -570, 500, 1070, 34); g.fill();
    g.fillStyle = "#2f3a6a"; g.fillRect(-250, -570, 500, 130); g.fillStyle = "#fff"; g.font = `800 52px ${MAO}`; g.textAlign = "left"; g.fillText(topo, -210, -485);
    g.textAlign = "right"; g.font = `700 40px ${MAO}`; g.fillText(hora, 220, -485);
    bolhas.forEach((b, i) => {
      if (t < b.de) return;
      const s = Math.min(1, (t - b.de) / 0.12), y = -380 + i * 210;
      g.save(); g.translate(b.minha ? 120 : -110, y + 60); g.scale(s, s);
      g.fillStyle = b.minha ? "#9fd88a" : "#ffffff"; g.strokeStyle = INK; g.lineWidth = 8;
      g.beginPath(); g.roundRect(-190, -60, 380, 120, 30); g.fill(); g.stroke();
      g.fillStyle = INK; g.textAlign = "center"; g.font = `800 ${b.arquivo ? 40 : 44}px ${MAO}`;
      g.fillText(b.arquivo ? "▶ musica_nova.mp3" : b.txt, 0, 14);
      g.restore();
    });
    g.globalAlpha = 1; g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** quadro dentro do quadro: o celular de um fã filmando (bordas finas, nada em cima do rosto) */
const Filmando: React.FC<{ t: number; ate: number }> = ({ t, ate }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: some(t, ate) }}>
    <div style={{ position: "absolute", left: 40, right: 40, top: 150, bottom: 260, borderRadius: 60, border: `34px solid #16161c`, boxShadow: `0 0 0 12px ${INK}, inset 0 0 0 10px ${INK}` }} />
    <div style={{ position: "absolute", left: 120, top: 230, display: "flex", alignItems: "center", gap: 14, color: "#fff", font: `800 46px ${MAO}` }}>
      <div style={{ width: 34, height: 34, borderRadius: 17, background: Math.floor(t * 2) % 2 ? "#ff3a3a" : "#a01a1a", border: `6px solid ${INK}` }} /> REC
    </div>
    {Array.from({ length: 7 }, (_, i) => (
      <div key={i} style={{ position: "absolute", right: 110 + (i % 2) * 40, bottom: 300 + ((i * 140 + t * 260) % 700), font: `800 64px ${MAO}`, color: "#ff5a8a", opacity: 0.9 }}>♥</div>
    ))}
  </AbsoluteFill>
);

/** o estojo do fone velho abrindo, em estalo; dentro, o papel amarelo com a letra do Davi */
const Estojo: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 900, 80, 540, 900, 1200); f.addColorStop(0, "#2a3a6a"); f.addColorStop(1, "#0a0c18"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    const abre = u01((t - 0.55) / 0.12);
    g.save(); g.translate(540, 1100);
    g.fillStyle = "#2a2a34"; g.beginPath(); g.ellipse(0, 120, 400, 260, 0, 0, 7); g.fill(); g.stroke(); // fundo do estojo
    g.fillStyle = "#3a3a48"; g.beginPath(); g.ellipse(0, 110, 340, 210, 0, 0, 7); g.fill(); // forro
    g.strokeStyle = "#2f7de1"; g.lineWidth = 34; g.beginPath(); g.arc(-40, 160, 170, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); // fone azul
    g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(-60, -10); g.lineTo(-20, 30); g.lineTo(-50, 55); g.stroke(); // a rachadura
    if (abre > 0) { // o papel amarelo sobe
      const sobe = u01((t - 0.9) / 0.18), y = 100 - sobe * 520, r = -0.08 + sobe * 0.06, w = 200 + 420 * sobe, h = 200 + 420 * sobe;
      g.save(); g.translate(30, y); g.rotate(r);
      g.fillStyle = "#ffd94a"; g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke();
      if (sobe >= 1) {
        const linhas = ["TÁ RUIM.", "FAZ DE", "NOVO."], tot = linhas.join("").length;
        let resto = Math.round(u01((t - 1.25) / 1.1) * tot);
        g.fillStyle = "#2a2a6a"; g.font = `800 92px ${MAO}`; g.textAlign = "center";
        linhas.forEach((l, i) => { const n = Math.max(0, Math.min(l.length, resto)); resto -= l.length; if (n) g.fillText(l.slice(0, n), 0, -110 + i * 120); });
        if (t > 2.5) { g.fillStyle = "#c83a3a"; g.font = `800 84px ${MAO}`; g.fillText("— D.", 120, 250); }
      }
      g.restore();
    }
    // a tampa
    g.save(); g.translate(0, -120 + 40 * (1 - abre)); g.scale(1, 1 - abre * 0.75);
    g.fillStyle = "#34343e"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.ellipse(0, -abre * 120, 400, 240, 0, 0, 7); g.fill(); g.stroke();
    g.restore();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o fim: o papel amarelo colado de volta no monitor, com o sol da manhã */
const Final: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 1080, 1920); f.addColorStop(0, "#ffe2b0"); f.addColorStop(1, "#e8a890"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,255,230,.35)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(520, 0); g.lineTo(1080, 1300); g.lineTo(700, 1920); g.closePath(); g.fill(); // feixe de sol
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 16 + k;
    g.fillStyle = "#2a2a34"; g.beginPath(); g.roundRect(90, 180, 900, 520, 30); g.fill(); g.stroke(); // monitor
    g.fillStyle = "#1a2a4a"; g.fillRect(140, 230, 800, 420);
    for (let i = 0; i < 24; i++) { const h = 40 + 160 * Math.abs(Math.sin(i * 1.7 + t * 6)); g.fillStyle = "#4ad0ff"; g.fillRect(170 + i * 32, 440 - h * 0.35, 18, h * 0.7); } // a onda da música nova
    g.fillStyle = "#4a4a54"; g.fillRect(480, 700, 120, 0); 
    g.save(); g.translate(800, 280); g.rotate(0.08);
    g.fillStyle = "#ffd94a"; g.lineWidth = 12; g.beginPath(); g.rect(-130, -130, 260, 260); g.fill(); g.stroke();
    g.fillStyle = "#2a2a6a"; g.font = `800 46px ${MAO}`; g.textAlign = "center"; g.fillText("TÁ RUIM.", 0, -40); g.fillText("FAZ DE", 0, 15); g.fillText("NOVO.", 0, 70);
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "my-ordinary-life",
  credito: "THE LIVING TOMBSTONE / MY ORDINARY LIFE",
  narracao: { fim: FIM_NARR, split: SPLIT, pausa: PAUSA },
  fimExtra: 4.5,
  volume: { voz: 0.16, refrao: 0.95, fim: 0.95 },
  banner: { t: 36.76, titulo: "My Ordinary Life", subtitulo: "The Living Tombstone", detalhe: "2017", imagem: "my-ordinary-life/banner.png", cor: COR },
  abertura: { titulo: "MY ORDINARY LIFE", artista: "The Living Tombstone", cor: COR, ate: 2.4 },
  pergunta: { texto: "VOCÊ TEM UM DAVI NA SUA VIDA?", dur: 3.6, cor: COR },
  efeitos: {
    impactos: [0.05, 21.22, 53.64, 63.0],
    fundos: [{ de: 29.9, ate: 31.4, simbolo: "reticencias", cor: "#5a3a8a" }, { de: 64.9, ate: 66.0, simbolo: "!", cor: "#e8b040" }],
    tremores: [21.22, 53.64, 63.0],
  },
  cenas: [
    { // 1. 3 da manhã: no quarto escuro, ele olha o disco na parede, mão no bolso, sem sentir nada
      a: 0, nome: "quartoEscuro", etiqueta: "03:00.",
      elenco: [{ quem: THEO, seed: 3, pos: E, expr: [[0, "olhaLado"], [3.2, "linha"]], maos: "bolso", mais: () => ({ headTilt: -6 }),
        escala: (t) => amassaEstica(t, [{ t: 3.2, tipo: "amassa", forca: 0.06 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: baixo(E, 3.2), empurra: 0.05 }, { t0: 3.2, cam: close(E, 0.1), empurra: 0.07 }])(t) },
    { // 2. aos 16: na frente da mesa do quarto, fone na orelha, cabeça na batida
      a: 6.74, nome: "quarto", etiqueta: "AOS 16.", trans: "folha",
      elenco: [{ quem: THEO, seed: 3, pos: Q, facing: -1, expr: [[0, "determined"], [2.4, "grin"]], maos: "orelha", ouvindo: 92,
        escala: (t) => amassaEstica(t, [{ t: 2.4, tipo: "estica", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q, 3.4, -0.3, 42), empurra: 0.05 }, { t0: 2.4, cam: close(Q, -0.1), empurra: 0.07 }])(t) },
    { // 3. só o Davi ouvia: tira o fone, careta, "tá ruim. Faz de novo."; o Theo bufa e acaba rindo
      a: 10.88, nome: "quarto", etiqueta: "TÁ RUIM.",
      elenco: [
        { quem: THEO, seed: 3, pos: Q, facing: -1, expr: [[0, "olhosGrandes"], [2.7, "annoyed"], [3.8, "grin"]], maos: [[0, null], [2.7, "nuca"]],
          escala: (t) => amassaEstica(t, [{ t: 2.7, tipo: "amassa", forca: 0.1 }]) },
        { quem: DAVI, seed: 9, pos: Q_D, facing: 1, expr: [[0, "pensativo"], [2.7, "emburrado"], [3.8, "smile"]], maos: [[0, "orelha"], [2.7, "acenar"]],
          mais: (t) => ({ fala: t > 2.7 && t < 3.8 ? 0.6 * Math.abs(Math.sin(t * 13)) : 0 }),
          escala: (t) => amassaEstica(t, [{ t: 2.7, tipo: "estica", forca: 0.1 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois([0.42, 0, -0.4], 3.4, 0, 42), empurra: 0.05 },
        { t0: 2.7, cam: close(Q_D, 0.1), empurra: 0.08, treme: 0.06 },
        { t0: 3.8, cam: close(Q, -0.1), empurra: 0.06 },
      ])(t) },
    { // 4. todo mundo mandava largar: sozinho de madrugada, ele recomeça
      a: 15.46, nome: "quartoNoite", etiqueta: "VAI TRABALHAR.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: [0.2, 0, 0.2], expr: [[0, "pensativo"], [2.1, "determined"]], maos: [[0, "bolso"], [2.1, "orelha"]], ouvindo: 92,
        escala: (t) => amassaEstica(t, [{ t: 2.1, tipo: "estica", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.2, 0, 0.2], 3.4, 0.3, 42), empurra: 0.04 }, { t0: 2.1, cam: close([0.2, 0, 0.2], 0.1), empurra: 0.07 }])(t) },
    { // 5. aos 19: a música explodiu; palco, holofotes; ele no microfone, do susto às estrelas (impacto)
      a: 19.58, nome: "palcoRock", etiqueta: "AOS 19.", trans: "pincel", cor: "#2a1030",
      elenco: [{ quem: THEO, seed: 3, pos: P, expr: [[0, "surprised"], [1.64, "estrelas"]], maos: [[0, null], [1.64, "acenar"]],
        mais: (t) => ({ pulo: t > 1.64 && t < 1.95 ? 0.3 : 0 }),
        escala: (t) => amassaEstica(t, [{ t: 1.64, tipo: "estica", forca: 0.14 }, { t: 1.95, tipo: "pousa", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: baixo(P, 3.4), empurra: 0.05 }, { t0: 1.64, cam: close(P, 0.1), empurra: 0.1, treme: 0.12 }])(t) },
    { // 6. "genial": na festa, os fãs aplaudem; ele sorri sem graça e olha pro lado
      a: 22.26, nome: "balada", etiqueta: "GÊNIO.", trans: "pincel", cor: "#1a0a2a",
      elenco: [
        { quem: THEO, seed: 3, pos: B, expr: [[0, "grin"], [2.56, "olhaLado"]], maos: [[0, "nuca"], [2.56, "bolso"]] },
        { quem: FA1, seed: 11, pos: B_F1, facing: 1, expr: "feliz", maos: "acenar" },
        { quem: FA2, seed: 13, pos: B_F2, facing: -1, expr: "laugh", maos: "acenar" },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.3, 0, -2.9], 4.4, 0, 46, 1.35), empurra: 0.05 }, { t0: 2.56, cam: close(B, 0.1), empurra: 0.07 }])(t) },
    { // 7. "tô ótimo": pela tela de um fã filmando ele faz pose; abaixa o celular e o sorriso some
      a: 25.96, nome: "balada", etiqueta: "TUDO ÓTIMO.",
      elenco: [{ quem: THEO, seed: 3, pos: B, expr: [[0, "smile"], [1.7, "linha"]], maos: [[0, "paz"], [1.7, null]],
        escala: (t) => amassaEstica(t, [{ t: 1.7, tipo: "amassa", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(B, 3.4, 0, 42, 1.3), empurra: 0.04 }, { t0: 1.7, cam: close(B, -0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 1.7 ? <Filmando t={t} ate={1.7} /> : null) },
    { // 8. intocável: no meio da pista, todo mundo passa; fundo "reticências"
      a: 28.82, nome: "balada", etiqueta: "INTOCÁVEL.",
      elenco: [
        { quem: THEO, seed: 3, pos: B, expr: [[0, "tedio"], [2.1, "sad"]], maos: "bolso", mais: () => ({ encolher: 0.15 }) },
        { quem: FA1, seed: 11, pos: [-1.2, 0, -3.6], facing: 1, expr: "laugh", anda: { vel: 0.5, dir: "direita" } },
      ],
      cam: (t) => cortes([{ t0: 0, cam: { pos: [0.3, 2.2, 2.6], look: [0.3, 0.9, -2.6], fov: 48 }, empurra: 0.05 }, { t0: 2.1, cam: close(B, 0.1), empurra: 0.06 }])(t) },
    { // 9. a mensagem do Davi no celular (close desenhado); a tela apaga; "ele nunca respondeu"
      a: 32.66, nome: "balada", etiqueta: "NÃO LIDA.",
      elenco: [{ quem: THEO, seed: 3, pos: B, expr: [[0, "olhaBaixo"], [2.58, "linha"]], maos: "segurar" }],
      cam: (t) => cortes([{ t0: 0, cam: close(B, 0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 2.9 ? <Celular t={t} ate={2.9} topo="Davi" hora="01:12" bolhas={[{ de: 0.5, txt: "e aí, mano" }, { de: 1.4, txt: "tá tudo bem?" }]} apaga={2.58} /> : null) },
    { // 10. na festa tocava My Ordinary Life: ele põe o fone azul pra não ouvir ninguém (banner desce)
      a: 36.76, nome: "balada", etiqueta: "MY ORDINARY LIFE.",
      elenco: [{ quem: THEO, seed: 3, pos: B, expr: [[0, "linha"], [1.0, "sleepy"]], maos: [[0, null], [0.5, "orelha"]], ouvindo: 92, sinal: [[1.0, "nota"]] }],
      cam: (t) => cortes([{ t0: 0, cam: close(B, -0.1), empurra: 0.07 }])(t) },
    { // 11. refrão sozinho: o terraço, de olhos fechados, a cidade lá embaixo; o vento; ele abre os olhos
      a: "refrao", nome: "terraco", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: T, expr: [[0, "sleepy"], [5.4, "sad"]], maos: "bolso", mais: () => ({ vento: 0.6 }),
        escala: (t) => amassaEstica(t, [{ t: 5.4, tipo: "estica", forca: 0.06 }]) }],
      cam: (t) => cortes([
        { t0: 0, cam: dois(T, 4.2, 0.6, 48, 1.6), empurra: 0.05 },
        { t0: 2.7, cam: close(T, 0.1), empurra: 0.08 },
        { t0: 5.4, cam: { pos: [1.6, 2.2, 2.4], look: [-0.5, 1.2, -3.5], fov: 50 }, empurra: 0.04 },
      ])(t) },
    { // 12. fato: um garoto de Tel Aviv começou sozinho e só depois chamou um amigo; ele olha a conversa parada do Davi
      a: 40.42, nome: "terraco", etiqueta: "DOIS AMIGOS.", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: T, expr: [[0, "pensativo"], [2.8, "olhaLado"], [5.6, "olhaBaixo"], [8.5, "sad"]], maos: [[0, "bolso"], [5.6, "segurar"]], mais: () => ({ vento: 0.4 }) }],
      cam: (t) => cortes([
        { t0: 0, cam: dois(T, 3.6, -0.4, 44), empurra: 0.04 },
        { t0: 5.6, cam: close(T, 0.1), empurra: 0.06 },
        { t0: 8.5, cam: close(T, -0.15), empurra: 0.08 },
      ])(t) },
    { // 13. em casa, 3 da manhã: o estojo do fone velho abre (close desenhado, impacto); o papel amarelo
      a: 51.46, nome: "quartoEscuro", etiqueta: "O ESTOJO.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: E, expr: [[0, "olhosGrandes"], [2.0, "worried"], [4.3, "cry"]], maos: "peito", mais: () => ({ blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(E, 0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 4.6 ? <Estojo t={t - 1.6} ate={3.0} /> : null) },
    { // 14. a única pessoa que nunca mentiu: o papel no peito, choro de anime
      a: 56.3, nome: "quartoEscuro", etiqueta: "O ÚNICO.",
      elenco: [{ quem: THEO, seed: 3, pos: E, expr: [[0, "cry"], [1.4, "choro"]], maos: "peito", mais: (t) => ({ blink: false, encolher: 0.22 * soluco(t, 0.9) }),
        escala: (t) => amassaEstica(t, [{ t: 1.4, tipo: "amassa", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(E, -0.1), empurra: 0.06 }, { t0: 1.4, cam: close(E, 0.12), empurra: 0.09, treme: 0.06 }])(t) },
    { // 15. 3h10: ele manda uma música nova pro Davi (close desenhado), nervoso
      a: 59.8, nome: "quartoEscuro", etiqueta: "03:10.",
      elenco: [{ quem: THEO, seed: 3, pos: E, expr: [[0, "worried"], [2.6, "nervous"]], maos: [[0, "segurar"], [2.6, "boca"]] }],
      cam: (t) => cortes([{ t0: 0, cam: close(E, 0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 2.6 ? <Celular t={t} ate={2.6} topo="Davi" hora="03:10" bolhas={[{ de: 0, txt: "e aí, mano" }, { de: 0, txt: "tá tudo bem?" }, { de: 1.2, txt: "", minha: true, arquivo: true }]} /> : null) },
    { // 16. a tela acende (impacto): "tá ruim. Faz de novo."; ele ri chorando
      a: 62.98, nome: "quartoEscuro",
      elenco: [{ quem: THEO, seed: 3, pos: E, expr: [[0, "surprised"], [2.9, "laugh"]], maos: [[0, "segurar"], [2.9, "rosto"]], mais: (t) => ({ encolher: t > 2.9 ? 0.15 * soluco(t, 0.7) : 0 }),
        escala: (t) => amassaEstica(t, [{ t: 2.9, tipo: "estica", forca: 0.12 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(E, 0.1), empurra: 0.06 }, { t0: 2.9, cam: close(E, -0.12), empurra: 0.1, treme: 0.08 }])(t),
      por_cima: (_s, t) => (t < 2.9 ? <Celular t={t} ate={2.9} topo="Davi" hora="03:10" acende={0.02}
        bolhas={[{ de: 0, txt: "tá tudo bem?" }, { de: 0, txt: "", minha: true, arquivo: true }, { de: 1.75, txt: "tá ruim. faz de novo." }]} /> : null) },
    { // 17. amanhece: ele cola o papel no monitor de novo e põe o fone; no fim, o papel no sol (close desenhado)
      a: 66.6, nome: "quartoManha", trans: "pincel", cor: "#f0c8b0",
      elenco: [{ quem: THEO, seed: 3, pos: M, expr: [[0, "smile_closed"], [2.2, "feliz"], [4.4, "smile_closed"]], maos: [[0, "segurar"], [2.2, "orelha"]], ouvindo: 92 }],
      cam: (t) => cortes([{ t0: 0, cam: close(M, 0.1), empurra: 0.05 }, { t0: 2.2, cam: dois(M, 3.4, 0.3, 42), empurra: 0.04 }])(t),
      por_cima: (sec) => (sec > T_FIM - 0.3 ? <Final t={sec - T_FIM} vis={u01((sec - (T_FIM - 0.3)) / 0.3)} /> : null) },
  ],
});
export const MyOrdinaryLife = H.Video, MyOrdinaryLifeAudio = H.Audio, MYORDINARYLIFE_FRAMES = H.FRAMES;

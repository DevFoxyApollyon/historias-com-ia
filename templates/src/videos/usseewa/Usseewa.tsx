// "Usseewa" (Ado, 2020): aos 7, o pai tira o microfone vermelho de brinquedo do Theo: "bom menino não grita". Desde então,
// nota dez, sim senhora; a cada resposta engolida, a sombra dele cresce. Aos 23: escritório, sorriso pro chefe, festa da firma
// enchendo o copo do chefe ("é a regra"); a sombra já é maior que a sala. Refrão sozinho = a sombra grita muda na cara do
// chefe enquanto o Theo sorri. Fato: a Ado começou num armário forrado de espuma, sem mostrar o rosto; lançou aos 17; canta a
// raiva das pessoas no lugar delas. Fim: no fundo do armário, o microfone vermelho que ele nunca jogou fora; no dia seguinte
// ele diz "não" ao chefe e a sombra volta ao tamanho dele. A música fecha.
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/usseewa/palavras.json).
// Música: musicStart = 14,5 s no Root (o "hã? cala a boca" do primeiro refrão, ~53 s, cai no buraco do refrão).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { GAROTO, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, estalo, Plano, soluco } from "../comum/animacao";

const COR = "#e04a4a";
const SPLIT = 38.2, PAUSA = 8;
const FIM_NARR = 70.0, T_FIM = FIM_NARR + PAUSA + 0.2; // tempo do vídeo em que a narração acaba

// ---------------- elenco ----------------
const THEO = GAROTO, KID: Outfit = { ...GAROTO, build: "kid" };
const SOMBRA = EXTRAS.sombra, SOMBRA_K: Outfit = { ...EXTRAS.sombra, build: "kid" };
const PAI = EXTRAS.pai, CHEFE = EXTRAS.chefe, COLEGA = EXTRAS.amiga;

// ---------------- câmeras (close a 2,75 m; criança a ≥ 2,9 m; duas pessoas a ~4,4 m com fov 54) ----------------
const close = (p: V3, lado = 0, s = 1): Plano => ({ pos: [p[0] + lado, p[1] + 1.05 * s, p[2] + 2.75 * Math.max(1, s * 0.95)], look: [p[0], p[1] + 1.0 * s, p[2]], fov: 38 });
const closeK = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, 0.9, p[2] + 2.9], look: [p[0], 0.8, p[2]], fov: 42 });
const dois = (p: V3, dist = 4.4, lado = 0, fov = 54, y = 1.35, alvo = 0.95): Plano => ({ pos: [p[0] + lado, y, p[2] + dist], look: [p[0], alvo, p[2]], fov });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;
/** a sombra cresce (ou encolhe) em estalos: segura, recua, estala; nunca deslizando */
const cresce = (t: number, base: number, passos: [number, number][]) => passos.reduce((s, [t0, d]) => s + d * estalo(t, t0), base);
const esc = (f: (t: number) => number) => (t: number): [number, number] => { const s = f(t); return [s, s]; };
const fala = (t: number, de: number, ate: number, k = 0.6) => (t > de && t < ate ? k * Math.abs(Math.sin(t * 13)) : 0);

// ---------------- lugares ----------------
const K_S: V3 = [0.6, 0, -1.6], PAI_S: V3 = [-0.45, 0, -1.5]; // salaCasa
const K_A: V3 = [0, 0, -1.4], SK_A: V3 = [0.6, 0, -2.0]; // salaAula: corredor; a sombra atrás, de lado
const O: V3 = [0, 0, -1.4], CH_O: V3 = [1.0, 0, -0.9]; // escritorio: mesa; o chefe a ~1,1 m
const F: V3 = [0.4, 0, -0.9], CH_F: V3 = [-0.6, 0, -0.5], COL_F: V3 = [1.5, 0, -0.4], S_F: V3 = [1.35, 0, -1.7]; // festa
const THEO_Q: V3 = [0.2, 0, -1.7], SOMBRA_Q: V3 = [0.85, 0, -2.6]; // quartoSom
const ABERTO_Q: Plano = { pos: [0.6, 1.5, 2.7], look: [0.45, 1.15, -2.1], fov: 54 };
const THEO_M: V3 = [0.35, 0, -0.7], SOMBRA_M: V3 = [-0.2, 0, -1.55]; // quartoManha

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220", VERM = "#e8343a";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const u01 = (x: number) => Math.min(1, Math.max(0, x));

/** o microfone vermelho de brinquedo (desenhado em (0,0), cabeça para cima) */
const micro = (g: CanvasRenderingContext2D, k: number, s = 1) => {
  g.save(); g.scale(s, s); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
  g.fillStyle = VERM; g.beginPath(); g.roundRect(-55, 0, 110, 380, 40); g.fill(); g.stroke(); // cabo
  g.fillStyle = "#ffd94a"; g.beginPath(); g.roundRect(-30, 90, 60, 60, 16); g.fill(); g.stroke(); // o botão amarelo
  g.fillStyle = "#c8c8d4"; g.beginPath(); g.arc(0, -60, 120, 0, 7); g.fill(); g.stroke(); // a cabeça de grade
  g.strokeStyle = "#8a8a98"; g.lineWidth = 6;
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 40, -165); g.lineTo(i * 40, 45); g.stroke(); g.beginPath(); g.moveTo(-110, -60 + i * 40); g.lineTo(110, -60 + i * 40); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.arc(0, -60, 120, 0, 7); g.stroke();
  g.fillStyle = "#ffffff"; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(-50, -110, 24, 36, -0.5, 0, 7); g.fill(); g.globalAlpha = 1;
  g.restore();
};

/** cena 1: a mão pequena segurando o microfone; a mão grande do pai desce e arranca (estalo em `puxa`) */
const Arranca: React.FC<{ t: number; ate: number; puxa: number }> = ({ t, ate, puxa }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 960, 100, 540, 960, 1200); f.addColorStop(0, "#ffd9a0"); f.addColorStop(1, "#b0703a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    const p = u01((t - puxa) / 0.12); // 0 = parado, 1 = arrancado
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    // o microfone (sobe com a mão grande)
    g.save(); g.translate(540, 900 - p * 900); g.rotate(-0.08 + p * 0.3); micro(g, k); g.restore();
    // a mão pequena (fica, aberta, vazia depois)
    g.fillStyle = "#f4c8a0"; g.beginPath(); g.roundRect(400, 1240 + p * 40, 280, 200, 90); g.fill(); g.stroke();
    g.fillStyle = "#1a1a22"; g.beginPath(); g.roundRect(380, 1420 + p * 40, 320, 520, 60); g.fill(); g.stroke(); // manga do moletom
    // a mão grande do pai (desce até o microfone e leva)
    const desce = u01((t - (puxa - 0.5)) / 0.4), y = -600 + desce * 980 - p * 900;
    g.fillStyle = "#e8b890"; g.beginPath(); g.roundRect(360, y, 360, 260, 110); g.fill(); g.stroke();
    g.fillStyle = "#3a4a6a"; g.beginPath(); g.roundRect(380, y - 700, 320, 720, 60); g.fill(); g.stroke(); // manga da camisa
    if (p > 0 && p < 1) { g.strokeStyle = INK; g.lineWidth = 10; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(300 + i * 120, 1150); g.lineTo(300 + i * 120, 1000); g.stroke(); } } // risco de velocidade
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** quadro dentro do quadro: a borda do monitor apagado (só as bordas; nada em cima do rosto) */
const Monitor: React.FC<{ t: number; ate: number }> = ({ t, ate }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: some(t, ate) * u01(t / 0.15) }}>
    <div style={{ position: "absolute", left: 30, right: 30, top: 140, bottom: 300, borderRadius: 30, border: `44px solid #1e1e26`, boxShadow: `0 0 0 12px ${INK}, inset 0 0 0 10px ${INK}, inset 0 0 220px rgba(10,20,40,.55)` }} />
    <div style={{ position: "absolute", left: 470, right: 470, bottom: 200, height: 100, background: "#1e1e26", border: `10px solid ${INK}` }} />
  </AbsoluteFill>
);

/** cena 12: a fresta da porta do armário (vão largo no meio) e depois a caixa de sapato abrindo com o microfone */
const Caixa: React.FC<{ t: number; ate: number; abre: number }> = ({ t, ate, abre }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 1000, 80, 540, 1000, 1200); f.addColorStop(0, "#2a3a6a"); f.addColorStop(1, "#0a0c18"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    const a = u01((t - abre) / 0.12);
    g.save(); g.translate(540, 1250);
    // o microfone sobe da caixa
    if (a > 0) { g.save(); g.translate(0, 40 - a * 520); g.rotate(0.06); micro(g, k, 0.9 + a * 0.25); g.restore(); }
    g.fillStyle = "#c89a6a"; g.beginPath(); g.rect(-380, -60, 760, 360); g.fill(); g.stroke(); // a caixa
    g.fillStyle = "#a87a4a"; g.beginPath(); g.rect(-380, -60, 760, 70); g.fill(); g.stroke();
    // a tampa (vira para trás em estalo)
    g.save(); g.translate(a * 700, -60 - a * 900); g.rotate(a * 0.9);
    g.fillStyle = "#d8aa7a"; g.beginPath(); g.rect(-410, -90, 820, 110); g.fill(); g.stroke();
    g.restore();
    g.restore();
    if (a >= 1) { g.strokeStyle = "#ffd94a"; g.lineWidth = 12; for (let i = 0; i < 8; i++) { const r = i * Math.PI / 4 + 0.2; g.beginPath(); g.moveTo(540 + Math.cos(r) * 330, 720 + Math.sin(r) * 330); g.lineTo(540 + Math.cos(r) * 420, 720 + Math.sin(r) * 420); g.stroke(); } } // brilho
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};
/** a fresta do armário: duas portas escuras dos lados, vão largo no meio (o rosto fica livre) */
const Fresta: React.FC<{ t: number; ate: number }> = ({ t, ate }) => (
  <AbsoluteFill style={{ pointerEvents: "none", opacity: some(t, ate) }}>
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 250, background: "#14141c", borderRight: `14px solid ${INK}` }} />
    <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 250, background: "#14141c", borderLeft: `14px solid ${INK}` }} />
    {[400, 700, 1000, 1300].map((y) => <div key={y} style={{ position: "absolute", left: 30, width: 180, top: y, height: 14, background: "#2a2a36" }} />)}
  </AbsoluteFill>
);

/** o fim: o microfone vermelho em cima da mesa, no sol da manhã */
const Final: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 1080, 1920); f.addColorStop(0, "#ffe2b0"); f.addColorStop(1, "#e8a890"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,255,230,.35)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(520, 0); g.lineTo(1080, 1300); g.lineTo(700, 1920); g.closePath(); g.fill(); // feixe de sol
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 16 + k;
    g.fillStyle = "#a87a4a"; g.beginPath(); g.rect(-20, 1250, 1120, 700); g.fill(); g.stroke(); // a mesa
    g.save(); g.translate(560, 1180); g.rotate(1.35); micro(g, k, 0.95); g.restore(); // o microfone deitado
    g.fillStyle = "rgba(60,30,20,.25)"; g.beginPath(); g.ellipse(560, 1290, 330, 40, 0, 0, 7); g.fill(); // sombra pequena
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "usseewa",
  credito: "ADO / USSEEWA",
  narracao: { fim: FIM_NARR, split: SPLIT, pausa: PAUSA },
  fimExtra: 4.5,
  volume: { voz: 0.16, refrao: 0.95, fim: 0.95 },
  banner: { t: 35.4, titulo: "Usseewa", subtitulo: "Ado", detalhe: "2020", imagem: "usseewa/banner.png", cor: COR },
  abertura: { titulo: "USSEEWA", artista: "Ado", cor: COR, ate: 2.4 },
  pergunta: { texto: "VOCÊ TAMBÉM FOI O \"BOM MENINO\"?", dur: 3.6, cor: COR },
  efeitos: {
    impactos: [2.5, 38.15, 52.3, 62.0],
    fundos: [{ de: 26.6, ate: 28.0, simbolo: "reticencias", cor: "#5a3a8a" }, { de: 52.4, ate: 53.5, simbolo: "!", cor: "#e8b040" }],
    tremores: [2.5, 38.15, 62.0],
  },
  cenas: [
    { // 1. aos 7: cantando com o microfone de brinquedo; a mão do pai arranca (close desenhado, impacto); "bom menino não grita"
      a: 0, nome: "salaCasa", etiqueta: "BOM MENINO.", canto: "topoDir",
      elenco: [
        { quem: KID, seed: 3, pos: K_S, facing: -1, expr: [[0, "laugh"], [1.4, "feliz"], [3.6, "assustado"], [4.9, "olhaBaixo"]], maos: [[0, "boca"], [2.5, null]],
          mais: (t) => ({ pulo: t < 2.2 ? 0.06 * Math.abs(Math.sin(t * 7)) : 0 }),
          escala: (t) => amassaEstica(t, [{ t: 3.6, tipo: "amassa", forca: 0.1 }]) },
        { quem: PAI, seed: 11, pos: PAI_S, facing: 1, expr: [[0, "neutral"], [1.5, "pensativo"], [3.6, "stern"]], maos: [[0, null], [3.6, "acenar"]],
          mais: (t) => ({ fala: fala(t, 4.4, 5.6) }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois([0.08, 0, -1.55], 4.2, 0, 50, 1.2, 0.8), empurra: 0.05 },
        { t0: 3.6, cam: closeK(K_S, 0.1), empurra: 0.06, treme: 0.06 },
        { t0: 4.4, cam: close(PAI_S, -0.1), empurra: 0.07 },
      ])(t),
      por_cima: (_s, t) => (t > 2.0 && t < 3.6 ? <Arranca t={t - 2.0} ate={1.6} puxa={0.5} /> : null) },
    { // 2. o bom menino: corredor da sala de aula, braço levantado; a sombra do tamanho dele
      a: 6.2, nome: "salaAula", etiqueta: "NOTA DEZ.", trans: "pincel", cor: "#f0d8a0",
      elenco: [
        { quem: SOMBRA_K, seed: 9, pos: SK_A, facing: -1, expr: [[0, "linha"], [1.4, "olhaLado"], [3.6, "linha"]], maos: "bolso" },
        { quem: KID, seed: 3, pos: K_A, expr: [[0, "smile"], [1.3, "feliz"], [2.6, "grin"], [4.7, "smile_closed"]], maos: [[0, null], [2.6, "acenar"], [4.7, null]],
          escala: (t) => amassaEstica(t, [{ t: 2.6, tipo: "estica", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.3, 0, -1.7], 4.0, 0, 48, 1.15, 0.75), empurra: 0.05 }, { t0: 2.6, cam: closeK(K_A, -0.1), empurra: 0.07 }])(t) },
    { // 3. a resposta engolida: ele fecha a boca; na parede, a sombra cresce um palmo (estalo)
      a: 12.0, nome: "salaAula", etiqueta: "ENGOLE.", cor: "#f0d8a0",
      elenco: [
        { quem: SOMBRA_K, seed: 9, pos: SK_A, facing: -1, expr: [[0, "linha"], [2.6, "stern"]], maos: "bolso", escala: esc((t) => cresce(t, 1, [[2.6, 0.3]])) },
        { quem: KID, seed: 3, pos: K_A, expr: [[0, "pensativo"], [1.1, "linha"]], maos: [[0, null], [1.1, "boca"]],
          escala: (t) => amassaEstica(t, [{ t: 1.1, tipo: "amassa", forca: 0.08 }]) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: closeK(K_A, 0.1), empurra: 0.06 }, { t0: 2.0, cam: dois([0.3, 0, -1.7], 4.2, 0, 54, 1.3, 0.85), empurra: 0.05, treme: 0.05 }])(t) },
    { // 4. aos 23: o primeiro no escritório, liga o monitor numa baia vazia
      a: 15.9, nome: "escritorio", etiqueta: "AOS 23.", trans: "pincel", cor: "#202838",
      elenco: [{ quem: THEO, seed: 3, pos: O, expr: [[0, "neutral"], [1.6, "tedio"]], maos: "bolso" }],
      cam: (t) => cortes([{ t0: 0, cam: dois(O, 4.4, 0.4, 54), empurra: 0.06 }, { t0: 1.6, cam: close(O, 0.1), empurra: 0.06 }])(t) },
    { // 5. sorri pro chefe; pelo reflexo do monitor apagado (só a borda), o sorriso some
      a: 19.3, nome: "escritorio", etiqueta: "TUDO ÓTIMO.", cor: "#202838",
      elenco: [
        { quem: THEO, seed: 3, pos: O, facing: 1, expr: [[0, "neutral"], [1.7, "grin"], [4.0, "linha"]], maos: [[0, null], [1.7, "paz"], [4.0, null]],
          escala: (t) => amassaEstica(t, [{ t: 4.0, tipo: "amassa", forca: 0.08 }]) },
        { quem: CHEFE, seed: 7, pos: CH_O, facing: -1, expr: [[0, "smile"], [1.6, "laugh"], [3.0, "smile"]], maos: [[0, "acenar"], [2.2, "bolso"]], mais: (t) => ({ fala: fala(t, 0.3, 1.5) }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.5, 0, -1.15], 4.4, 0, 54), empurra: 0.05 }, { t0: 2.8, cam: close(O, 0.1), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t > 2.8 && t < 4.6 ? <Monitor t={t - 2.8} ate={1.8} /> : null) },
    { // 6. festa da firma: ele serve todo mundo; todos riem sem olhar pra ele (fundo "reticências")
      a: 24.0, nome: "festa", etiqueta: "A FESTA.", trans: "pincel", cor: "#2a1030",
      elenco: [
        { quem: THEO, seed: 3, pos: F, facing: -1, expr: [[0, "smile"], [2.6, "smile_closed"]], maos: "segurar" },
        { quem: CHEFE, seed: 7, pos: CH_F, facing: 1, expr: [[0, "laugh"], [1.8, "smile"], [3.2, "laugh"]], maos: [[0, "acenar"], [2.0, "bolso"]], mais: (t) => ({ fala: fala(t, 0, 2.0) }) },
        { quem: COLEGA, seed: 13, pos: COL_F, facing: -1, expr: [[0, "laugh"], [2.0, "feliz"]], maos: "acenar", look: -0.6 },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.45, 0, -0.6], 4.6, 0, 54, 1.4), empurra: 0.05 }, { t0: 2.6, cam: close(F, -0.1), empurra: 0.07 }])(t) },
    { // 7. "é a regra": o chefe aponta o copo vazio; ele enche de novo, a mão tremendo
      a: 28.2, nome: "festa", etiqueta: "É A REGRA.", cor: "#2a1030",
      elenco: [
        { quem: THEO, seed: 3, pos: F, facing: -1, expr: [[0, "nervous"], [2.4, "sweat"]], maos: "segurar", mais: (t) => ({ encolher: t > 2.4 ? 0.12 : 0 }) },
        { quem: CHEFE, seed: 7, pos: CH_F, facing: 1, expr: [[0, "stern"], [1.9, "annoyed"]], maos: [[0, "acenar"], [3.4, "bolso"]], mais: (t) => ({ fala: fala(t, 0.1, 1.9) + fala(t, 2.4, 3.2) }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(CH_F, 0.15), empurra: 0.06 }, { t0: 2.4, cam: close(F, -0.1), empurra: 0.08, treme: 0.05 }])(t) },
    { // 8. a sombra já é maior que a sala: cresce atrás dele em três estalos; a luz fica vermelha
      a: 31.9, nome: "festa", etiqueta: "A SOMBRA.", cor: "#3a0a14",
      elenco: [
        { quem: SOMBRA, seed: 9, pos: S_F, facing: -1, expr: [[0, "linha"], [1.1, "stern"], [2.1, "annoyed"]], maos: "bolso", escala: esc((t) => cresce(t, 1.05, [[0.6, 0.2], [1.4, 0.2], [2.1, 0.3]])) },
        { quem: THEO, seed: 3, pos: F, expr: [[0, "smile_closed"], [1.5, "nervous"], [2.7, "olhosGrandes"]], maos: "segurar", mais: () => ({ blink: false }) },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.85, 0, -1.3], 4.8, 0, 54, 1.7, 1.25), empurra: 0.04 }, { t0: 3.0, cam: close(F, 0.1), empurra: 0.07, treme: 0.08 }])(t) },
    { // 9. no fone, tocava Usseewa: ele põe o fone azul pra não ouvir ninguém (banner desce)
      a: 35.3, nome: "festa", etiqueta: "USSEEWA.", cor: "#3a0a14",
      elenco: [{ quem: THEO, seed: 3, pos: F, expr: [[0, "linha"], [1.2, "sleepy"]], maos: [[0, null], [0.4, "orelha"]], ouvindo: 92, sinal: [[1.2, "nota"]] }],
      cam: (t) => cortes([{ t0: 0, cam: close(F, -0.1), empurra: 0.07 }])(t) },
    { // 10. refrão sozinho: a sombra gigante grita muda na cara do chefe, que ri sem ver; o Theo segue sorrindo com o copo
      a: "refrao", nome: "festa", cor: "#3a0a14",
      elenco: [
        { quem: SOMBRA, seed: 9, pos: S_F, facing: -1, expr: [[0, "zombie"], [3.2, "annoyed"], [5.6, "laugh"]], maos: "acenar",
          mais: (t) => ({ fala: t > 0.3 && t < 5.6 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 9)) : 0 }), inclina: () => -0.12,
          escala: (t) => { const s = 1.7 * (1 + 0.04 * estalo(t, 0.3) + 0.04 * estalo(t, 3.2)); return [s, s]; } },
        { quem: THEO, seed: 3, pos: F, expr: [[0, "smile_closed"], [7.0, "pained"]], maos: "segurar" },
        { quem: CHEFE, seed: 7, pos: CH_F, facing: 1, expr: "laugh", maos: "bolso", mais: (t) => ({ fala: fala(t, 2.0, 4.0, 0.5) }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: dois([0.35, 0, -1.1], 5.0, 0, 54, 1.7, 1.2), empurra: 0.04 },
        { t0: 0.3, cam: close(S_F, -0.35, 1.7), empurra: 0.1, treme: 0.14 },
        { t0: 2.0, cam: close(CH_F, 0.1), empurra: 0.06 },
        { t0: 3.2, cam: close(S_F, -0.15, 1.7), empurra: 0.1, treme: 0.14 },
        { t0: 4.4, cam: close(F, -0.1), empurra: 0.07 },
        { t0: 6.0, cam: dois([0.35, 0, -1.1], 5.0, 0.3, 54, 1.7, 1.2), empurra: -0.05 },
      ])(t) },
    { // 11. fato: a Ado no armário forrado de espuma; em casa, a sombra entra com ele e "canta" no lugar dele
      a: SPLIT, nome: "quartoSom", etiqueta: "NO ARMÁRIO.", trans: "pincel", cor: "#101830",
      elenco: [
        { quem: SOMBRA, seed: 9, pos: SOMBRA_Q, facing: -1, expr: [[0, "neutral"], [2.0, "linha"], [5.0, "olhaBaixo"], [8.1, "smile_closed"]], maos: "bolso", escala: () => [1.35, 1.35], sinal: [[8.1, "nota"]] },
        { quem: THEO, seed: 3, pos: THEO_Q, expr: [[0, "pensativo"], [2.0, "olhaBaixo"], [4.0, "olhaLado"], [5.8, "sad"], [8.6, "pensativo"]], maos: [[0, "bolso"], [5.8, "peito"]] },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: ABERTO_Q, empurra: 0.04 },
        { t0: 5.8, cam: close(THEO_Q, 0.1), empurra: 0.06 },
        { t0: 8.1, cam: close(SOMBRA_Q, 0.1, 1.35), empurra: 0.06 },
      ])(t) },
    { // 12. pela fresta do armário; a caixa de sapato abre: o microfone vermelho (close desenhado, impacto, fundo "!")
      a: 49.5, nome: "quartoSom", etiqueta: "A CAIXA.", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: THEO_Q, expr: [[0, "pensativo"], [1.0, "surprised"]], maos: "segurar", mais: () => ({ blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(THEO_Q, 0.1), empurra: 0.07 }])(t),
      por_cima: (_s, t) => (t < 1.5 ? <Fresta t={t} ate={1.5} /> : t < 4.1 ? <Caixa t={t - 1.5} ate={2.6} abre={1.3} /> : null) },
    { // 13. aos 7, ele foi buscar escondido: aperta o botão, o microfone chia; ri chorando
      a: 53.6, nome: "quartoSom", etiqueta: "AOS 7.", cor: "#101830",
      elenco: [{ quem: THEO, seed: 3, pos: THEO_Q, expr: [[0, "olhosGrandes"], [0.9, "cry"], [2.8, "laugh"]], maos: [[0, "segurar"], [0.9, "boca"], [2.8, "peito"]],
        sinal: [[0.9, "nota"]], mais: (t) => ({ blink: false, encolher: t > 0.9 ? 0.18 * soluco(t, 0.8) : 0 }),
        escala: (t) => amassaEstica(t, [{ t: 0.9, tipo: "estica", forca: 0.08 }, { t: 2.8, tipo: "amassa", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(THEO_Q, -0.1), empurra: 0.06 }, { t0: 2.8, cam: close(THEO_Q, 0.12), empurra: 0.09, treme: 0.05 }])(t) },
    { // 14. no dia seguinte: "é a regra"; e o Theo diz "não" (impacto); o chefe em choque
      a: 57.3, nome: "escritorio", etiqueta: "NÃO.", trans: "pincel", cor: "#202838",
      elenco: [
        { quem: THEO, seed: 3, pos: O, facing: 1, expr: [[0, "linha"], [1.5, "olhaBaixo"], [3.4, "determined"]], maos: [[0, null], [4.7, "bolso"]], mais: (t) => ({ fala: fala(t, 4.7, 5.1, 0.8) }),
          escala: (t) => amassaEstica(t, [{ t: 4.7, tipo: "estica", forca: 0.12 }]) },
        { quem: CHEFE, seed: 7, pos: CH_O, facing: -1, expr: [[0, "stern"], [2.0, "annoyed"], [4.9, "shock"]], maos: [[0, "acenar"], [4.9, null]], mais: (t) => ({ fala: fala(t, 1.5, 3.0) }),
          escala: (t) => amassaEstica(t, [{ t: 4.9, tipo: "amassa", forca: 0.12 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(CH_O, 0.1), empurra: 0.06 },
        { t0: 3.4, cam: close(O, -0.1), empurra: 0.08 },
        { t0: 4.7, cam: close(O, 0.1), empurra: 0.12, treme: 0.12 },
        { t0: 4.9, cam: close(CH_O, -0.1), empurra: 0.06 },
      ])(t) },
    { // 15. de manhã: a sombra volta pro tamanho dele em estalos, lado a lado
      a: 62.6, nome: "quartoManha", trans: "pincel", cor: "#f0c8b0",
      elenco: [
        { quem: SOMBRA, seed: 9, pos: SOMBRA_M, facing: 1, expr: [[0, "linha"], [2.4, "smile"]], maos: "bolso", escala: esc((t) => cresce(t, 1.35, [[1.5, -0.2], [2.3, -0.15]])) },
        { quem: THEO, seed: 3, pos: THEO_M, facing: -1, expr: [[0, "pensativo"], [2.4, "smile"]], maos: "bolso" },
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.08, 0, -1.1], 4.4, 0, 54, 1.4, 1.0), empurra: 0.05 }])(t) },
    { // 16. "bom menino não grita. Mas ninguém precisa ser bom menino pra sempre": fone na orelha; no fim, o microfone no sol
      a: 65.6, nome: "quartoManha", cor: "#f0c8b0",
      elenco: [
        { quem: SOMBRA, seed: 9, pos: SOMBRA_M, facing: 1, expr: [[0, "smile"], [2.5, "smile_closed"]], maos: "bolso" },
        { quem: THEO, seed: 3, pos: THEO_M, expr: [[0, "smile"], [2.0, "smile_closed"]], maos: [[0, null], [2.0, "orelha"]], ouvindo: 92 },
      ],
      cam: (t) => cortes([{ t0: 0, cam: close(THEO_M, 0.1), empurra: 0.06 }, { t0: 2.0, cam: dois([0.08, 0, -1.1], 4.4, 0.3, 54, 1.4, 1.0), empurra: 0.04 }])(t),
      por_cima: (sec) => (sec > T_FIM - 0.3 ? <Final t={sec - T_FIM} vis={u01((sec - (T_FIM - 0.3)) / 0.3)} /> : null) },
  ],
});
export const Usseewa = H.Video, UsseewaAudio = H.Audio, USSEEWA_FRAMES = H.FRAMES;

// "Exit Music (For a Film)" (Radiohead, 1997): quatro da manhã, o Theo bate na janela da Lia com duas passagens de trem.
// Aos 13, os dois viram Romeu e Julieta na TV; ela chorou ("por que eles não fugiram?") e deu a ele um bilhete dobrado.
// Aos 17, o pai dela proibiu o namoro. Ela faz a mochila em silêncio; na sala, um degrau range e a luz do pai acende;
// "respira, eu não consigo sozinho". Refrão sozinho (o clímax: bateria e baixo distorcido) = o pai desce, ela solta a mão.
// Fato: o Thom Yorke viu Romeu e Julieta aos 13 com a mesma pergunta. Fim: às 5 na plataforma, só ele; o trem vai embora;
// o bilhete: "se um dia for a gente, me acorda". Ela ficou do outro lado da janela. A música fecha.
// Molde: comum/Historia.tsx. Tempos `a`/efeitos = tempo da NARRAÇÃO (audio/musica/exit-music/palavras.json).
// Música: musicStart = 137,7 s no Root (o "que as regras te sufoquem" do clímax cai no buraco do refrão).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria, AtorSimples } from "../comum/Historia";
import { GAROTO, GAROTA, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { CamK } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";

const COR = "#8fb4e8";
const SPLIT = 46.9, PAUSA = 7.5;

// ---------------- elenco ----------------
const THEO = GAROTO, LIA = GAROTA, PAI = EXTRAS.pai;
const THEO_K: Outfit = { ...GAROTO, build: "kid" }, LIA_K: Outfit = { ...GAROTA, build: "kid" };
const LIA_M: Outfit = { ...GAROTA, mochila: "#7a5ad8" }, THEO_M: Outfit = { ...GAROTO, mochila: "#3a4a6a" };

// ---------------- câmeras (regra 33: close a ≥ 2,3 m, fov 38, olhando y ≈ 1,0; criança a ≥ 2,8 m) ----------------
const close = (p: V3, lado = 0, dist = 2.75): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const closeK = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 0.9, p[2] + 2.9], look: [p[0], p[1] + 0.8, p[2]], fov: 42 });
const dois = (p: V3, dist = 3.4, lado = 0, fov = 42, y = 1.25): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + dist], look: [p[0], p[1] + 0.9, p[2]], fov });
const baixo = (p: V3, dist = 2.8): Plano => ({ pos: [p[0] + 0.2, p[1] + 0.45, p[2] + dist], look: [p[0], p[1] + 1.0, p[2]], fov: 44 });
type Corte = { t0: number; cam: Plano; empurra?: number; treme?: number };
const cortes = (pl: Corte[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- lugares (conferidos com as caixas do kit) ----------------
// salaCasa: sofá x -3,4..-0,9 / z -4,6..-3,5; mesinha x -2,4..-1,2 / z -3..-2,4; TV na parede da direita (x 3,9)
const S_THEO_K: V3 = [0.15, 0, -1.4], S_LIA_K: V3 = [1.05, 0, -1.4];
const S_PAI: V3 = [-0.6, 0, -0.6], S_THEO: V3 = [1.3, 0, -0.6];
const S_A: V3 = [0.15, 0, -1.2], S_B: V3 = [1.05, 0, -1.2]; // os dois de mãos dadas (0,9 m: regra 35)
const R_PAI: V3 = [-1.4, 0, 0.4], R_LIA: V3 = [0.6, 0, -1.6], R_THEO: V3 = [2.0, 0, 0.6];
// quartoNoite / quartoManha: cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45
const Q_LIA: V3 = [0.2, 0, 0.2], Q_JAN: V3 = [0.0, 0, -0.9];
// ruaNoite: meio = [0,2; 0; 0,5]
const RUA: V3 = [0.2, 0, 0.5];
// plataformaNeve: piso a 0,81 m
const PLAT: V3 = [-0.6, 0.81, 0.8];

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

/** a gaveta fechando com o celular dela dentro, e a chave girando */
const Gaveta: React.FC<{ t: number }> = ({ t }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#1a2440"); f.addColorStop(1, "#0c1020"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#6a4a3a"; g.fillRect(80, 620, 920, 760); g.strokeRect(80, 620, 920, 760); // móvel
    const fecha = Math.min(1, Math.max(0, (t - 0.25) / 0.35)), dz = (1 - fecha) * 330;
    g.fillStyle = "#2a1a14"; g.fillRect(150, 760, 780, 260 + dz); // vão
    g.save(); g.beginPath(); g.rect(150, 760, 780, 260 + dz); g.clip();
    g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(390, 820 + dz * 0.6, 300, 160, 26); g.fill(); g.stroke(); // celular deitado
    g.fillStyle = "#2f7de1"; g.beginPath(); g.roundRect(410, 838 + dz * 0.6, 260, 124, 16); g.fill();
    g.restore();
    g.fillStyle = "#8a6048"; g.beginPath(); g.rect(120, 1000 + dz, 840, 300); g.fill(); g.stroke(); // frente da gaveta
    g.fillStyle = "#d8b040"; g.beginPath(); g.arc(540, 1150 + dz, 46, 0, 7); g.fill(); g.stroke(); // fechadura
    const gira = Math.min(1, Math.max(0, (t - 0.8) / 0.12)) * Math.PI / 2;
    g.save(); g.translate(540, 1150 + dz); g.rotate(gira); g.fillStyle = INK; g.fillRect(-8, -30, 16, 60); g.restore();
    if (t > 0.92) { g.fillStyle = "#fff4c8"; g.font = `800 90px ${MAO}`; g.textAlign = "center"; g.fillText("CLIC.", 540, 1500); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, 1.8) }}>{el}</AbsoluteFill>;
};

/** quadro dentro do quadro: a janela do quarto (com chuva no vidro); `manha` = vidro embaçado do amanhecer */
const Janela: React.FC<{ t: number; manha?: boolean }> = ({ t, manha }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, borderStyle: "solid", borderColor: manha ? "#e8d8c8" : "#3a4a6a", borderLeftWidth: 120, borderRightWidth: 120, borderTopWidth: 300, borderBottomWidth: 560, boxShadow: `inset 0 0 0 14px ${INK}` }} />
    <div style={{ position: "absolute", left: 120, right: 120, top: 300, bottom: 560, background: manha
      ? "linear-gradient(180deg, rgba(255,230,220,.28), rgba(255,255,255,.12))"
      : "linear-gradient(135deg, rgba(255,255,255,.16), rgba(255,255,255,0) 40%)" }} />
    {!manha && Array.from({ length: 16 }, (_, i) => {
      const x = 140 + ((i * 197) % 800), y = 300 + (((i * 331) + t * (160 + (i % 4) * 40)) % 1060);
      return <div key={i} style={{ position: "absolute", left: x, top: y, width: 6, height: 26 + (i % 3) * 10, borderRadius: 4, background: "rgba(200,220,255,.55)" }} />;
    })}
    <div style={{ position: "absolute", left: 60, right: 60, top: 1360, height: 60, background: manha ? "#f4ece4" : "#4a5a7a", border: `12px solid ${INK}` }} />
  </AbsoluteFill>
);

/** a luz do quarto do pai acendendo no alto da escada (amarela, dura) */
const LuzPai: React.FC<{ t: number }> = ({ t }) => {
  const u = Math.min(1, Math.max(0, t / 0.08)), pisca = t < 0.25 && Math.floor(t * 30) % 2 ? 0.4 : 1;
  return <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: u * pisca,
    background: "radial-gradient(ellipse 900px 1100px at 15% 0%, rgba(255,214,110,.75), rgba(255,190,80,.25) 45%, rgba(0,0,0,0) 75%)" }} />;
};

/** o trem passando: janelas acesas riscando a tela, com a neve rodopiando */
const Trem: React.FC<{ t: number }> = ({ t }) => {
  const el = useCanvas((g) => {
    if (t > 2.4) return;
    const x0 = 1300 - t * 2600, a = Math.min(1, t / 0.15) * Math.min(1, (2.4 - t) / 0.3);
    g.globalAlpha = a;
    g.fillStyle = "#2a3040"; g.strokeStyle = INK; g.lineWidth = 14;
    g.fillRect(x0 - 2600, 520, 5200, 700); g.strokeRect(x0 - 2600, 520, 5200, 700);
    for (let i = 0; i < 26; i++) { const x = x0 - 2600 + i * 200; g.fillStyle = "#ffe4a0"; g.fillRect(x + 30, 620, 130, 220); g.strokeRect(x + 30, 620, 130, 220); }
    g.fillStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < 40; i++) g.fillRect((i * 173 + t * 900) % 1080, 380 + ((i * 97) % 1000), 80 + (i % 3) * 40, 4); // risco de velocidade
    g.globalAlpha = 1;
  }, [t]);
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{el}</AbsoluteFill>;
};

/** o bilhete dos 13 anos desdobrando, em estalo; a frase em letra de criança aparecendo */
const Bilhete: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createRadialGradient(540, 900, 80, 540, 900, 1200); f.addColorStop(0, "#5a5a7a"); f.addColorStop(1, "#141826"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc((i * 157) % 1080, (i * 263 + t * 60) % 1920, 5 + (i % 3) * 3, 0, 7); g.fill(); } // neve
    const abre = Math.min(1, Math.max(0, (t - 1.08) / 0.14)), w = 220 + 500 * abre, h = 300 + 640 * abre;
    g.save(); g.translate(540, 980); g.rotate(-0.05);
    g.fillStyle = "#1a1a22"; g.beginPath(); g.roundRect(-330, 260, 660, 360, 80); g.fill(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); // mãos/manga do moletom
    g.fillStyle = "#fbf6e8"; g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fill(); g.stroke();
    if (abre > 0) { g.strokeStyle = "rgba(120,110,90,.45)"; g.lineWidth = 5; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.moveTo(0, -h / 2); g.lineTo(0, h / 2); g.stroke(); }
    if (abre >= 1) {
      const linhas = ["SE UM DIA", "FOR A GENTE,", "ME ACORDA."], tot = linhas.join("").length;
      let resto = Math.round(Math.min(1, Math.max(0, (t - 1.35) / 1.6)) * tot);
      g.fillStyle = "#2a3a7a"; g.font = `800 76px ${MAO}`; g.textAlign = "center";
      linhas.forEach((l, i) => { const n = Math.max(0, Math.min(l.length, resto)); resto -= l.length; if (n) g.fillText(l.slice(0, n), 0, -230 + i * 150); });
      if (t > 3.1) { g.fillStyle = "#c83a5a"; g.font = `800 92px ${MAO}`; g.fillText("LIA, 13", 40, 330); }
    }
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** o fim: o vidro embaçado da janela dela com a marca da mão, o trem pequeno lá longe */
const Final: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#f0b8a8"); f.addColorStop(0.55, "#f6d8c0"); f.addColorStop(1, "#8a7a9a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "#4a4060"; g.fillRect(0, 1080, 1080, 90); // trilho/morro
    const x = 1150 - t * 160; g.fillStyle = "#2a2a3a"; g.fillRect(x, 1030, 520, 60); for (let i = 0; i < 6; i++) { g.fillStyle = "#ffe4a0"; g.fillRect(x + 20 + i * 84, 1042, 50, 24); }
    g.fillStyle = "rgba(255,255,255,.42)"; g.fillRect(0, 0, 1080, 1920); // embaçado
    g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,.5)"; // a marca da mão limpa o vidro
    g.beginPath(); g.ellipse(560, 900, 120, 140, 0, 0, 7); g.fill();
    for (const [dx, dy, r] of [[-110, -150, 0.3], [-45, -200, 0.12], [25, -210, 0], [90, -185, -0.12], [160, -70, -0.6]] as [number, number, number][]) { g.beginPath(); g.ellipse(560 + dx, 900 + dy, 34, 84, r, 0, 7); g.fill(); }
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 16; g.strokeRect(40, 260, 1000, 1240); g.fillStyle = INK; g.fillRect(532, 260, 16, 1240);
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const FIM_NARR = 79.88, T_FIM = FIM_NARR + PAUSA + 0.2; // tempo do vídeo em que a narração acaba
const kid = (a: AtorSimples): AtorSimples => a;

const H = fazHistoria({
  pasta: "exit-music",
  credito: "RADIOHEAD / EXIT MUSIC",
  narracao: { fim: FIM_NARR, split: SPLIT, pausa: PAUSA },
  fimExtra: 4.5,
  volume: { voz: 0.16, refrao: 0.95, fim: 0.95 },
  banner: { t: 44.9, titulo: "Exit Music (For a Film)", subtitulo: "Radiohead", detalhe: "OK Computer (1997)", imagem: "exit-music/banner.png", cor: COR },
  abertura: { titulo: "EXIT MUSIC", artista: "Radiohead", cor: COR, ate: 2.4 },
  pergunta: { texto: "", dur: 3.6, compartilhar: { musica: "Exit Music", artista: "Radiohead" }, cor: COR },
  efeitos: {
    impactos: [0.05, 12.9, 35.12, 37.08, 46.86, 66.52],
    fundos: [{ de: 37.3, ate: 38.4, simbolo: "!", cor: "#e8b040" }, { de: 64.3, ate: 65.4, simbolo: "nuvem", cor: "#5a6a9a" }],
    tremores: [35.12, 37.08, 46.86],
  },
  cenas: [
    { // 1. 4 da manhã: na rua molhada, ele olha pra janela dela, mão no bolso (as passagens)
      a: 0, nome: "ruaNoite", etiqueta: "04:00.",
      elenco: [{ quem: THEO, seed: 3, pos: RUA, expr: [[0, "linha"], [1.72, "determined"]], maos: "bolso", mais: () => ({ headTilt: -8, molhado: true }),
        escala: (t) => amassaEstica(t, [{ t: 1.72, tipo: "estica", forca: 0.08 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: baixo(RUA, 3.0), empurra: 0.05 }, { t0: 1.72, cam: close(RUA, 0.1), empurra: 0.07 }])(t) },
    { // 2. aos 13: os dois em pé diante da TV (na parede da direita), vendo o filme
      a: 5.48, nome: "salaCasa", etiqueta: "AOS 13.", trans: "folha",
      elenco: [
        kid({ quem: THEO_K, seed: 3, pos: S_THEO_K, facing: 1, expr: [[0, "pensativo"], [1.6, "olhaLado"]], maos: "bolso" }),
        kid({ quem: LIA_K, seed: 5, pos: S_LIA_K, facing: 1, expr: [[0, "sad"], [2.0, "marejado"]], maos: "peito" }),
      ],
      cam: (t) => cortes([{ t0: 0, cam: dois([0.6, 0, -1.4], 3.8, -0.3, 44, 1.15), empurra: 0.05 }, { t0: 2.0, cam: closeK(S_LIA_K, 0.1), empurra: 0.06 }])(t) },
    { // 3. ela chora e pergunta; ele sem resposta; ela dá a ele um papel dobrado (impacto)
      a: 9.68, nome: "salaCasa", etiqueta: "POR QUE?",
      elenco: [
        kid({ quem: THEO_K, seed: 3, pos: S_THEO_K, facing: 1, expr: [[0, "olhosGrandes"], [3.4, "envergonhado"]], maos: [[0, "bolso"], [3.2, "segurar"]] }),
        kid({ quem: LIA_K, seed: 5, pos: S_LIA_K, facing: -1, expr: [[0, "chorando"], [3.0, "smile_closed"]], maos: [[0, "rosto"], [3.0, null]],
          mais: (t) => ({ blink: false, encolher: t < 3 ? 0.18 * soluco(t, 1) : 0, ...(t > 3.0 && t < 4.4 ? { give: -1 as const, gift: "ticket" as const } : {}) }),
          escala: (t) => amassaEstica(t, [{ t: 3.0, tipo: "estica", forca: 0.08 }]) }),
      ],
      cam: (t) => cortes([
        { t0: 0, cam: closeK(S_LIA_K, 0.05), empurra: 0.06 },
        { t0: 1.8, cam: closeK(S_THEO_K, -0.05), empurra: 0.07, treme: 0.06 },
        { t0: 3.0, cam: dois([0.6, 0, -1.4], 3.6, 0.1, 44, 1.1), empurra: 0.05 },
      ])(t) },
    { // 4. aos 17: o pai, dedo em riste, proíbe; o Theo segura o choro
      a: 14.5, nome: "salaCasa", etiqueta: "PROIBIDO.", trans: "pincel", cor: "#1a2040",
      elenco: [
        { quem: PAI, seed: 7, pos: S_PAI, facing: 1, expr: [[0, "stern"], [1.3, "annoyed"]], maos: "acenar", escala: (t) => amassaEstica(t, [{ t: 1.3, tipo: "estica", forca: 0.1 }]) },
        { quem: THEO, seed: 3, pos: S_THEO, facing: -1, expr: [[0, "linha"], [2.2, "marejado"]], maos: "bolso" },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: { pos: [0.35, 1.6, 4.4], look: [0.35, 1.0, -0.6], fov: 54 }, empurra: 0.05 },
        { t0: 1.3, cam: close(S_PAI, 0.1), empurra: 0.08, treme: 0.08 },
        { t0: 2.2, cam: close(S_THEO, -0.1), empurra: 0.06 },
      ])(t) },
    { // 5. regras, castigo: a gaveta trancando com o celular dela (close desenhado); ela no quarto, olhando pra baixo
      a: 18.98, nome: "quartoNoite", etiqueta: "REGRAS.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "olhaBaixo"], [2.8, "marejado"]], maos: "peito" }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q_LIA, 3.2, 0.2, 42), empurra: 0.05 }, { t0: 2.8, cam: close(Q_LIA, 0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => (t < 1.8 ? <Gaveta t={t} /> : null) },
    { // 6. 4 da manhã: ela acorda com o rosto ainda molhado, limpa o rosto
      a: 22.92, nome: "quartoNoite", etiqueta: "ACORDA.",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "sleepy"], [0.9, "marejado"]], maos: [[0, null], [0.9, "rosto"]], mais: () => ({ blink: false }),
        escala: (t) => amassaEstica(t, [{ t: 0.9, tipo: "estica", forca: 0.07 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, 0.15), empurra: 0.06 }])(t) },
    { // 7. pela janela dela (quadro dentro do quadro): ele, na chuva, mostra as duas passagens
      a: 25.76, nome: "ruaNoite", etiqueta: "HOJE.", trans: "folha",
      elenco: [{ quem: THEO, seed: 3, pos: RUA, expr: [[0, "determined"], [1.3, "smile_closed"]], mais: (t) => ({ molhado: true, give: 1, gift: "ticket", fala: t < 1.3 ? 0.6 * Math.abs(Math.sin(t * 13)) : 0 }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(RUA, 3.2, 0, 40, 1.4), empurra: 0.05 }])(t),
      por_cima: (_s, t) => <Janela t={t} /> },
    { // 8. "o trem sai às cinco": ela, mão no peito, do susto ao sorriso
      a: 27.92, nome: "quartoNoite", trans: "folha",
      elenco: [{ quem: LIA, seed: 5, pos: Q_LIA, expr: [[0, "surprised"], [0.5, "feliz"]], maos: "peito", escala: (t) => amassaEstica(t, [{ t: 0.5, tipo: "estica", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_LIA, -0.1), empurra: 0.08 }])(t) },
    { // 9. ela se veste no escuro e fecha a mochila em silêncio, olhando a porta
      a: 28.82, nome: "quartoNoite", etiqueta: "EM SILÊNCIO.",
      elenco: [{ quem: LIA_M, seed: 5, pos: Q_LIA, look: -0.6, expr: [[0, "determined"], [3.2, "sweat"]], maos: [[0, "segurar"], [3.2, "boca"]], mais: () => ({ encolher: 0.15 }) }],
      cam: (t) => cortes([{ t0: 0, cam: dois(Q_LIA, 3.4, 0.4, 44, 1.3), empurra: 0.04 }, { t0: 3.2, cam: close(Q_LIA, 0.1), empurra: 0.07 }])(t) },
    { // 10. na sala, de mãos dadas na ponta dos pés; o degrau range (impacto); a luz do pai acende (fundo "!")
      a: 33.9, nome: "salaCasa", etiqueta: "O DEGRAU.", trans: "pincel", cor: "#101830",
      elenco: [
        { quem: THEO_M, seed: 3, pos: S_A, facing: 1, expr: [[0, "determined"], [1.22, "assustado"]], mais: (t) => ({ reach: 1, encolher: t < 1.22 ? 0.2 : 0.35, pulo: t > 1.22 && t < 1.5 ? 0.25 : 0 }),
          escala: (t) => amassaEstica(t, [{ t: 1.22, tipo: "estica", forca: 0.12 }, { t: 3.18, tipo: "amassa", forca: 0.1 }]) },
        { quem: LIA_M, seed: 5, pos: S_B, facing: -1, expr: [[0, "sweat"], [1.22, "assustado"], [3.18, "olhosGrandes"]], mais: (t) => ({ reach: -1, encolher: t < 1.22 ? 0.2 : 0.35 }),
          escala: (t) => amassaEstica(t, [{ t: 1.22, tipo: "estica", forca: 0.12 }]) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: baixo([0.6, 0, -1.2], 3.4), empurra: 0.05 },
        { t0: 1.22, cam: dois([0.6, 0, -1.2], 3.0, 0, 42, 1.2), empurra: 0.08, treme: 0.1 },
        { t0: 3.18, cam: close(S_B, 0.1), empurra: 0.1, treme: 0.1 },
      ])(t),
      por_cima: (_s, t) => (t > 3.18 ? <LuzPai t={t - 3.18} /> : null) },
    { // 11. ela trava; ele segura a mão dela: "respira, eu não consigo sozinho" (contato do casal)
      a: 38.02, nome: "salaCasa", etiqueta: "RESPIRA.",
      elenco: [
        { quem: THEO_M, seed: 3, pos: S_A, facing: 1, expr: [[0, "worried"], [2.88, "determined"], [3.9, "marejado"]], maos: [[0, null], [2.88, "peito"]],
          mais: (t) => ({ reach: 1, fala: t > 2.88 ? 0.55 * Math.abs(Math.sin(t * 12)) : 0 }) },
        { quem: LIA_M, seed: 5, pos: S_B, facing: -1, expr: [[0, "marejado"], [3.9, "chorando"]], mais: (t) => ({ reach: -1, blink: false, encolher: 0.3 + 0.08 * soluco(t, 0.6) }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(S_B, 0.1), empurra: 0.06, treme: 0.05 },
        { t0: 1.16, cam: dois([0.6, 0, -1.2], 3.0, -0.2, 42, 1.2), empurra: 0.05 },
        { t0: 2.88, cam: close(S_A, -0.1), empurra: 0.08 },
      ])(t),
      por_cima: () => <LuzPai t={2} /> },
    { // 12. no fone dele, tocava Exit Music (banner desce)
      a: 43.7, nome: "salaCasa", etiqueta: "EXIT MUSIC.",
      elenco: [{ quem: THEO_M, seed: 3, pos: S_A, expr: [[0, "marejado"], [1.26, "linha"]], maos: [[0, "peito"], [0.8, "orelha"]], ouvindo: 76, sinal: [[1.26, "nota"]] }],
      cam: (t) => cortes([{ t0: 0, cam: close(S_A, 0.1), empurra: 0.07 }])(t),
      por_cima: () => <LuzPai t={2} /> },
    { // 13. refrão sozinho (o clímax): o pai desce (impacto); ela solta a mão; ele recua até a porta; ela fica, chorando
      a: "refrao", nome: "salaCasa",
      elenco: [
        { quem: PAI, seed: 7, pos: R_PAI, facing: 1, expr: [[0, "annoyed"], [3.0, "stern"]], maos: [[0, "acenar"], [3.0, null]], escala: (t) => amassaEstica(t, [{ t: 0.1, tipo: "pousa", forca: 0.12 }]) },
        { quem: LIA_M, seed: 5, pos: R_LIA, facing: -1, expr: [[0, "assustado"], [1.6, "marejado"], [4.6, "berreiro"]], maos: [[0, "boca"], [4.6, "rosto"]],
          mais: (t) => ({ blink: false, encolher: t > 4.6 ? 0.25 * soluco(t, 1) : 0.2 }) },
        { quem: THEO_M, seed: 3, pos: R_THEO, facing: -1, expr: [[0, "olhosGrandes"], [3.0, "marejado"], [6.0, "chorando"]], maos: [[0, "acenar"], [3.0, "peito"]], mais: () => ({ blink: false }) },
      ],
      cam: (t) => cortes([
        { t0: 0, cam: close(R_PAI, 0.1), empurra: 0.1, treme: 0.15 },
        { t0: 1.6, cam: close(R_LIA, -0.1), empurra: 0.08 },
        { t0: 3.0, cam: { pos: [0.4, 1.5, 4.2], look: [0.3, 1.0, -0.4], fov: 54 }, empurra: 0.04 },
        { t0: 4.6, cam: close(R_LIA, 0.1), empurra: 0.1, treme: 0.08 },
        { t0: 6.0, cam: close(R_THEO, -0.1), empurra: 0.08 },
      ])(t),
      por_cima: () => <LuzPai t={2} /> },
    { // 14. fato: o Thom Yorke também viu aos 13, com a mesma pergunta. O Theo andando sozinho de madrugada
      a: 47.02, nome: "ruaNoite", etiqueta: "AOS 13 TAMBÉM.", trans: "pincel", cor: "#101830",
      elenco: [{ quem: THEO_M, seed: 3, pos: [0.2, 0, -3.2], expr: [[0, "pensativo"], [2.6, "olhaLado"], [5.1, "olhaBaixo"], [6.9, "linha"]], maos: "bolso", anda: { vel: 0.4, dir: "vem" }, mais: () => ({ molhado: true, jeito: "largado" as const }) }],
      cam: { segue: 0, dist: 3.4, lado: 0.25, h: 1.3, alvoH: 0.9, fov: 42 } },
    { // 15. às 5, na plataforma com neve: ele e o lugar vazio do lado
      a: 58.38, nome: "plataformaNeve", etiqueta: "05:00.", trans: "pincel", cor: "#2a2440",
      elenco: [{ quem: THEO_M, seed: 3, pos: PLAT, expr: [[0, "olhaLado"], [2.3, "olhaBaixo"]], maos: "bolso", mais: (t) => ({ neve: true, encolher: 0.2 + 0.03 * Math.sin(t * 9) }) }],
      cam: (t) => cortes([{ t0: 0, cam: { pos: [-0.2, 2.4, 6.4], look: [-1.3, 1.5, 0.8], fov: 50 }, empurra: 0.04 }, { t0: 2.3, cam: dois(PLAT, 3.2, 0.3, 42), empurra: 0.05 }])(t) },
    { // 16. o trem chegou e foi embora (close desenhado do trem passando); ele não entra; fundo "nuvem"
      a: 62.98, nome: "plataformaNeve", etiqueta: "O TREM.",
      elenco: [{ quem: THEO_M, seed: 3, pos: PLAT, expr: [[0, "olhosGrandes"], [1.3, "marejado"]], maos: "bolso", mais: () => ({ neve: true, vento: 0.7, blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(PLAT, 0.1), empurra: 0.06 }])(t),
      por_cima: (_s, t) => <Trem t={t} /> },
    { // 17. o bilhete dos 13 anos (close desenhado, impacto); o rosto dele
      a: 65.44, nome: "plataformaNeve", etiqueta: "O BILHETE.",
      elenco: [{ quem: THEO_M, seed: 3, pos: PLAT, expr: [[0, "olhosGrandes"], [2.5, "marejado"], [5.9, "chorando"]], maos: [[0, "peito"], [5.9, "rosto"]], mais: (t) => ({ neve: true, blink: false, encolher: t > 5.9 ? 0.22 * soluco(t, 1) : 0 }),
        escala: (t) => amassaEstica(t, [{ t: 5.6, tipo: "amassa", forca: 0.1 }]) }],
      cam: (t) => cortes([{ t0: 0, cam: close(PLAT, 0.1), empurra: 0.05 }, { t0: 5.6, cam: close(PLAT, -0.1), empurra: 0.1, treme: 0.1 }])(t),
      por_cima: (_s, t) => (t < 5.6 ? <Bilhete t={t} ate={5.6} /> : null) },
    { // 18. ao amanhecer, ela atrás da janela, com a passagem dela na mão (de fora, pela janela)
      a: 71.82, nome: "quartoManha", trans: "pincel", cor: "#f0c8b0",
      elenco: [{ quem: LIA_M, seed: 5, pos: Q_JAN, expr: [[0, "marejado"], [1.3, "chorando"]], maos: [[0, "segurar"], [2.6, "rosto"]], mais: (t) => ({ blink: false, encolher: 0.2 * soluco(t, 0.8) }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_JAN, 0.1, 2.9), empurra: 0.05 }])(t),
      por_cima: () => <Janela t={0} manha /> },
    { // 19. "sem veneno nem punhal": ela, mão no peito, olhando o trem lá longe; no fim, o vidro embaçado com a marca da mão
      a: 75.02, nome: "quartoManha",
      elenco: [{ quem: LIA_M, seed: 5, pos: Q_JAN, expr: [[0, "chorando"], [2.6, "marejado"]], maos: "peito", look: 0.4, mais: () => ({ blink: false }) }],
      cam: (t) => cortes([{ t0: 0, cam: close(Q_JAN, -0.1, 2.9), empurra: 0.07 }])(t),
      por_cima: (sec) => (sec > T_FIM - 0.3 ? <Final t={sec - T_FIM} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} /> : null) },
  ],
});
export const ExitMusic = H.Video, ExitMusicAudio = H.Audio, EXITMUSIC_FRAMES = H.FRAMES;

// "ResidentEvil0v2": Resident Evil 0 refeito no molde (mesma história e mesmo áudio do vídeo de dezembro, videos/re0/).
// 23/07/1998: o helicóptero da Bravo cai; Rebecca, a novata, acha o caminhão do prisioneiro Billy Coen; o trem da Umbrella
// cheio de sanguessugas; ela confia no condenado; a guerra dele; o centro de treinamento; o doutor Marcus, morto pela
// própria Umbrella, volta nas sanguessugas; a rainha; o prédio explode; no relatório, Billy está morto; ela segue para a mansão.
// Roteiro: roteiros/games/resident-evil-0-2.md (fora do git). Tempos em segundos da NARRAÇÃO (palavras.json).
// Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs ResidentEvil0v2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// Rebecca: cabelo castanho curto, colete verde sobre camisa verde clara, calça verde escura, cinto de médica
const REBECCA: Outfit = vestirDeJogo("aventureira", { jacket: "#8aaa72", colete: "#3f6a4a", pants: "#2f4a3a", boots: "#2a2420", hat: "bob",
  hair: "#7a4a2a", cap: undefined, coldre: "#2a2420", cinturao: "#4a3a2a", luvas: undefined, mochila: undefined, skin: "#f6d3b0", seed: 87 });
// Billy: regata branca (braços de fora = manga cor de pele), calça verde-oliva, cabelo escuro curto, algema (cinturão escuro)
const BILLY: Outfit = vestirDeJogo("soldado", { jacket: "#eeeae0", manga: "#e2b088", colete: undefined, pants: "#5a6248", boots: "#2a2420", hat: "tufos",
  hair: "#2a1e18", coldre: "#2a2420", luvas: undefined, cinturao: "#3a3024", skin: "#e2b088", seed: 85 });
// Enrico (Bravo): colete azul-acinzentado, cabelo castanho
const ENRICO: Outfit = vestirDeJogo("policial", { jacket: "#4a5a6a", colete: "#2a3440", hair: "#5a3a22", seed: 89 });
// Marcus velho: jaleco claro, cabelo branco, vilão
const MARCUS: Outfit = vestirDeJogo("sobrevivente", { jacket: "#e8e4d8", aberta: "#6a6a70", pants: "#5a5a60", boots: "#3a3030", hat: "hair", hair: "#dcdcdc",
  barba: undefined, mochila: undefined, skin: "#e9d2bc", seed: 91, vilao: true });
// Marcus das sanguessugas: jovem, cabelo preto comprido, roupa preta brilhante, olho vermelho
const LEECH: Outfit = vestirDeJogo("encapuzado", { jacket: "#1a1a24", pants: "#141418", hat: "long", cap: undefined, hair: "#0e0e12", capa: "#14141c",
  skin: "#d8d0c8", olhos: "#ff2a1e", seed: 93, vilao: true, rim: "#c04040" });
// a rainha das sanguessugas: a mesma forma, maior e mais escura
const RAINHA: Outfit = { ...LEECH, jacket: "#2a1620", capa: "#1e0e16", skin: "#b0a098", seed: 94 };
// passageiros: zumbis de terno, pele verde-acinzentada, olho vermelho
const ZUMBI: Outfit = vestirDeJogo("sobrevivente", { jacket: "#3a3a48", aberta: "#d8d4c8", pants: "#2a2a34", hat: "hair", hair: "#3a3028",
  barba: undefined, mochila: undefined, skin: "#9aa890", olhos: "#ff2a1e", seed: 95 });
const ZUMBI2: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#6a4a5a", manga: "#6a4a5a", estampa: undefined, mochila: undefined, cap: undefined,
  hair: "#4a3a2a", skin: "#a0ac94", olhos: "#ff2a1e", seed: 96 });

const PIST = () => ({ prop: "pistol" as const });
const GRANDE = () => [1.7, 1.7] as [number, number];

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
const fundoMesa = (g: CanvasRenderingContext2D, a: string, b: string) => {
  const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
};
/** folha de papel inclinada com linhas de texto riscadas e um carimbo vermelho que bate em `tc` */
const Papel: React.FC<{ t: number; ate: number; carimbo: string; tc: number; foto?: boolean; manha?: boolean }> = ({ t, ate, carimbo, tc, foto, manha }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    if (manha) fundoMesa(g, "#f2c890", "#b8784a"); else fundoMesa(g, "#1a2a24", "#0a120e");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.save(); g.translate(540, 980); g.rotate(-0.06 + 0.01 * Math.sin(t * 2));
    g.fillStyle = "#f2ecd8"; g.beginPath(); g.rect(-360, -500, 720, 980); g.fill(); g.stroke();
    if (foto) { // a foto do prisioneiro (silhueta de cabelo curto e regata)
      g.fillStyle = "#c8c0a8"; g.beginPath(); g.rect(-290, -430, 260, 320); g.fill(); g.stroke();
      g.fillStyle = "#2a1e18"; g.beginPath(); g.arc(-160, -320, 78, Math.PI, 0); g.fill();
      g.fillStyle = "#e2b088"; g.beginPath(); g.arc(-160, -300, 70, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "#eeeae0"; g.beginPath(); g.roundRect(-250, -220, 180, 110, 30); g.fill(); g.stroke();
    }
    g.lineWidth = 10; g.strokeStyle = "#6a6458";
    for (let i = 0; i < 9; i++) { const y = -60 + i * 56, x0 = foto && i < 0 ? 0 : -290; g.beginPath(); g.moveTo(x0, y); g.lineTo(290 - ((i * 73) % 160), y); g.stroke(); }
    if (foto) for (let i = 0; i < 4; i++) { const y = -400 + i * 70; g.beginPath(); g.moveTo(10, y); g.lineTo(290 - ((i * 59) % 120), y); g.stroke(); }
    if (t > tc) { // carimbo: bate grande e assenta
      const u = Math.min(1, (t - tc) / 0.18), s = 1.6 - 0.6 * u;
      g.save(); g.translate(0, 300); g.rotate(-0.22); g.scale(s, s); g.globalAlpha = 0.35 + 0.65 * u;
      g.strokeStyle = "#c02a2a"; g.lineWidth = 16; g.beginPath(); g.roundRect(-300, -80, 600, 160, 20); g.stroke();
      g.fillStyle = "#c02a2a"; g.font = "900 110px Arial Black, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(carimbo, 0, 6);
      g.restore();
    }
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};
/** a parede do vagão coberta de sanguessugas que se mexem (marrom-escuro, brilho úmido) */
const Sanguessugas: React.FC<{ t: number; ate: number }> = ({ t, ate }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    fundoMesa(g, "#5a3a2a", "#2a1810");
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK;
    g.lineWidth = 10; g.fillStyle = "#6a4a32"; // tábuas da parede
    for (let i = 0; i < 8; i++) { g.beginPath(); g.rect(-20, i * 250, 1120, 250); g.fill(); g.stroke(); }
    for (let i = 0; i < 26; i++) {
      const x = 80 + ((i * 397) % 940), y = 120 + ((i * 263) % 1680), r = (i * 0.7 + t * (0.8 + (i % 3) * 0.3)) % 6.28;
      const w = 1 + 0.12 * Math.sin(t * 6 + i);
      g.save(); g.translate(x, y + 18 * Math.sin(t * 1.5 + i)); g.rotate(r);
      g.fillStyle = i % 4 ? "#2a1a1e" : "#4a2228"; g.lineWidth = 10 + k;
      g.beginPath(); g.ellipse(0, 0, 70 * w, 26 / w, 0, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = "rgba(255,220,200,.35)"; g.lineWidth = 6; g.beginPath(); g.ellipse(-10, -8, 36, 6, 0, 3.4, 5.8); g.stroke(); g.strokeStyle = INK;
      g.restore();
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "resident-evil-0-2",
  credito: "CAPCOM / RESIDENT EVIL 0",
  narracao: { fim: 104.74 },
  fimExtra: 1.8,
  banner: { t: 91.8, titulo: "Resident Evil 0", subtitulo: "Capcom", detalhe: "GameCube · 2002", tipo: "games", imagem: "resident-evil-0-2/jogo.jpg", capitulo: 0, progresso: 0.1 },
  efeitos: {
    impactos: [8.48, 42.78, 66.84, 79.26],
    fundos: [{ de: 48.6, ate: 50.4, simbolo: "nuvem", cor: "#7a3a3a" }, { de: 71.7, ate: 73.3, simbolo: "!", cor: "#c03a3a" }],
    tremores: [8.48, 66.84, 79.26],
  },
  cenas: [
    { // 1. 23 de julho de 1998: a Rebecca na floresta escura olha para o céu (o barulho do motor)
      a: 0, nome: "florestaMorta", etiqueta: "1998.",
      elenco: [{ quem: REBECCA, seed: 87, lugar: "trilha", facing: 0, expr: [[0, "linha"], [1.6, "olhaLado"], [3.2, "pensativo"]], maos: [[0, null], [3.2, "peito"]] }],
      cam: { mira: "trilha", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 } },
    { // 2. o helicóptero falha e cai: clarão; Rebecca e Enrico se jogam para trás
      a: 5.16, nome: "florestaMorta", etiqueta: "BRAVO.",
      elenco: [
        { quem: REBECCA, seed: 87, lugar: "trilha", dx: -0.7, facing: 1, expr: [[0, "worried"], [3.3, "assustado"]], maos: [[0, null], [3.3, "rosto"]] },
        { quem: ENRICO, seed: 89, lugar: "trilha", dx: 0.7, facing: -1, expr: [[0, "olhaLado"], [3.3, "shock"]], mais: (t) => ({ encolher: t > 3.3 ? 0.4 : 0 }) },
      ],
      cam: { mira: "trilha", dist: 4.4, h: 1.5, alvoH: 1.0, fov: 50, empurra: 0.06 } },
    { // 3. a Rebecca, 18 anos, a novata, a médica (close; o sorriso de quem está no primeiro dia)
      a: 9.2, nome: "florestaTochas", etiqueta: "REBECCA.", trans: "pincel",
      elenco: [{ quem: REBECCA, seed: 87, lugar: "trilha", facing: 0, expr: [[0, "determined"], [1.6, "smile"], [2.8, "nervous"], [3.6, "determined"]], maos: [[0, null], [2.8, "peito"]] }],
      cam: { mira: "trilha", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 4. na estrada: o caminhão tombado, os soldados mortos (fora da tela); ela recua
      a: 14.1, nome: "florestaTochas", etiqueta: "O CAMINHÃO.",
      elenco: [{ quem: REBECCA, seed: 87, lugar: "clareira", facing: -1, expr: [[0, "olhaLado"], [1.2, "olhosGrandes"], [3.2, "worried"]], maos: [[0, null], [3.2, "boca"]], mais: PIST }],
      cam: { mira: "clareira", dist: 3.4, h: 1.3, alvoH: 1.0, fov: 42, empurra: 0.04 } },
    { // 5. a ficha do prisioneiro (carimbo CONDENADO) e o Billy no meio das árvores
      a: 19.14, nome: "florestaMorta", etiqueta: "BILLY COEN.", trans: "folha",
      elenco: [{ quem: BILLY, seed: 85, lugar: "trilha", facing: 0, expr: [[0, "stern"], [3.6, "olhaLado"], [4.8, "stern"]] }],
      cam: { mira: "trilha", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 },
      por_cima: (_s, t) => (t < 3.7 ? <Papel t={t} ate={3.7} carimbo="CONDENADO" tc={3.2} foto /> : null) },
    { // 6. um trem parado no meio do nada: a Rebecca chega na plataforma
      a: 25.56, nome: "estacao", etiqueta: "O TREM.", trans: "pincel",
      elenco: [{ quem: REBECCA, seed: 87, lugar: "porta", facing: 1, expr: [[0, "olhaLado"], [1.6, "olhosGrandes"], [4.0, "worried"]], mais: PIST }],
      cam: { mira: "porta", dist: 3.4, h: 1.4, alvoH: 1.0, fov: 46, empurra: 0.04 } },
    { // 7. lá dentro: os passageiros já não são gente; a parede cheia de sanguessugas (close desenhado)
      a: 31.58, nome: "tremNoite", etiqueta: "PASSAGEIROS.", trans: "folha",
      elenco: [
        { quem: REBECCA, seed: 87, lugar: "corredor", dz: 1.6, facing: 1, expr: [[0, "worried"], [1.0, "assustado"]], mais: PIST },
        { quem: ZUMBI, seed: 95, lugar: "corredor", dx: -0.35, dz: -0.5, facing: 0, expr: [[0, "zombie"], [1.8, "dazed"], [3.6, "zombie"]], mais: (t) => ({ tilt: 0.08 * Math.sin(t * 1.3) }) },
        { quem: ZUMBI2, seed: 96, lugar: "corredor", dx: 0.0, dz: -1.5, facing: -1, expr: [[0, "zombie"], [2.4, "dazed"], [4.2, "zombie"]], mais: (t) => ({ tilt: -0.08 * Math.sin(t * 1.1) }) },
      ],
      cam: { mira: "corredor", dz: 0.4, dist: 4.6, h: 1.5, alvoH: 1.0, fov: 50, empurra: 0.04 },
      por_cima: (_s, t) => (t > 2.7 && t < 5.45 ? <Sanguessugas t={t - 2.7} ate={2.75} /> : null) },
    { // 8. ali ela encontra o Billy: arma apontada; ele põe as mãos na nuca e sorri; ela precisa confiar
      a: 37.04, nome: "tremNoite", etiqueta: "CONFIAR?",
      elenco: [
        { quem: REBECCA, seed: 87, lugar: "corredor", dx: -0.75, dz: 0.8, facing: 1, expr: [[0, "stern"], [2.4, "nervous"], [3.6, "pensativo"]], mais: PIST, sinal: [[0, null], [3.6, "pergunta"]] },
        { quem: BILLY, seed: 85, lugar: "corredor", dx: 0.45, dz: 0.6, facing: -1, expr: [[0, "surprised"], [1.2, "smile"], [3.6, "piscadinha"]], maos: [[0, null], [1.0, "nuca"]] },
      ],
      cam: { mira: "corredor", dz: 0.7, dist: 4.0, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.05 } },
    { // 9. ele salva a vida dela (tiro = clarão), uma vez e depois outra
      a: 42.78, nome: "tremNoite", etiqueta: "DE NOVO.",
      elenco: [
        { quem: REBECCA, seed: 87, lugar: "corredor", dx: -0.75, dz: 0.8, facing: 1, expr: [[0, "shock"], [1.0, "relief"], [2.2, "olhosGrandes"], [2.9, "relief_open"]] },
        { quem: BILLY, seed: 85, lugar: "corredor", dx: 0.45, dz: 0.6, facing: -1, expr: [[0, "determined"], [1.4, "smile"], [2.2, "determined"], [3.0, "piscadinha"]], mais: PIST },
      ],
      cam: { mira: "corredor", dz: 0.7, dist: 3.9, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.07 } },
    { // 10. a guerra (lua vermelha): a tropa dele matou inocentes; ele tentou impedir e a culpa caiu nele
      a: 46.32, nome: "florestaMorta", etiqueta: "A GUERRA.", trans: "pincel",
      elenco: [{ quem: BILLY, seed: 85, lugar: "clareira", facing: 0, expr: [[0, "pensativo"], [1.6, "sad"], [3.3, "pained"], [4.4, "determined"], [6.3, "olhaBaixo"]], maos: [[0, null], [4.4, "peito"], [6.3, null]] }],
      cam: { mira: "clareira", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 11. o trem para na frente do prédio antigo da Umbrella: os dois vão até o portão (de costas, a câmera recua)
      a: 53.68, nome: "castelo", etiqueta: "O CENTRO.", trans: "folha",
      elenco: [
        { quem: REBECCA, seed: 87, lugar: "frente", dx: -0.55, expr: "worried", anda: { vel: 0.45, dir: "vai" } },
        { quem: BILLY, seed: 85, lugar: "frente", dx: 0.55, dz: 0.3, expr: "stern", anda: { vel: 0.45, dir: "vai" }, mais: PIST },
      ],
      cam: { segue: 0, dx: 0.55, dist: 4.8, h: 1.8, alvoH: 1.0, fov: 52 } },
    { // 12. o dono das sanguessugas: o doutor Marcus, à luz de vela
      a: 59.26, nome: "casaAbandonada", etiqueta: "MARCUS.", trans: "pincel",
      elenco: [{ quem: MARCUS, seed: 91, lugar: "vela", facing: 0, expr: [[0, "stern"], [2.4, "grin"], [3.6, "laugh"]], maos: [[0, null], [2.4, "peito"]] }],
      cam: { mira: "vela", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 13. dez anos antes: a própria Umbrella manda matar ele (clarão); as sanguessugas guardam a memória e a raiva
      a: 64.42, nome: "laboratorio", etiqueta: "DEZ ANOS ANTES.", trans: "folha",
      elenco: [{ quem: MARCUS, seed: 91, lugar: "centro", facing: 1, expr: [[0, "pensativo"], [1.2, "olhaLado"], [2.42, "shock"], [3.38, "dazed"], [4.7, "annoyed"]],
        mais: (t) => ({ encolher: t > 2.42 && t < 3.4 ? 0.5 : 0 }) }],
      cam: { mira: "centro", dist: 3.4, h: 1.3, alvoH: 1.0, fov: 42, empurra: 0.05 } },
    { // 14. agora ele quer vingança: o Marcus das sanguessugas em close
      a: 71.1, nome: "laboratorio", etiqueta: "VINGANÇA.",
      elenco: [{ quem: LEECH, seed: 93, lugar: "tanque", facing: 0, expr: [[0, "stern"], [0.7, "grin"], [2.8, "laugh"]], maos: [[0, null], [2.8, "acenar"]] }],
      cam: { mira: "tanque", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.08 } },
    { // 15. juntos, a Rebecca e o Billy contra a rainha das sanguessugas (de lado, armas apontadas)
      a: 75.28, nome: "laboratorio", etiqueta: "JUNTOS.",
      elenco: [
        { quem: RAINHA, seed: 94, lugar: "tanque", dz: 0.6, facing: 0, expr: [[0, "laugh"], [2.6, "shock"]], escala: GRANDE },
        { quem: REBECCA, seed: 87, lugar: "centro", dx: -0.8, dz: 0.6, facing: 1, expr: [[0, "determined"], [1.6, "stern"]], mais: PIST },
        { quem: BILLY, seed: 85, lugar: "centro", dx: 0.8, dz: 0.6, facing: -1, expr: [[0, "stern"], [1.6, "determined"]], mais: PIST },
      ],
      cam: { mira: "centro", dz: 0.2, dist: 4.8, h: 1.6, alvoH: 1.2, fov: 52, empurra: 0.04 } },
    { // 16. o prédio explode atrás deles: os dois correm para a câmera
      a: 78.88, nome: "castelo", etiqueta: "BUM.", trans: "pincel",
      elenco: [
        { quem: REBECCA, seed: 87, lugar: "patio", dx: -0.55, expr: [[0, "worried"], [0.4, "assustado"]], anda: { vel: 1.4, dir: "vem" } },
        { quem: BILLY, seed: 85, lugar: "patio", dx: 0.55, dz: -0.3, expr: [[0, "stern"], [0.4, "shock"]], anda: { vel: 1.4, dir: "vem" } },
      ],
      cam: { mira: "patio", dz: 1.5, dist: 5.6, h: 1.5, alvoH: 1.0, fov: 50 } },
    { // 17. ao amanhecer ela decide: no relatório, Billy Coen está morto (carimbo MORTO); ele não acredita
      a: 80.82, nome: "campoPorDoSol", etiqueta: "O RELATÓRIO.", trans: "folha",
      elenco: [
        { quem: REBECCA, seed: 87, lugar: "campo", dx: -0.65, facing: 1, expr: [[0, "pensativo"], [1.4, "determined"], [4.6, "smile_closed"]], maos: [[0, null], [4.6, "peito"]] },
        { quem: BILLY, seed: 85, lugar: "campo", dx: 0.65, facing: -1, expr: [[0, "sad"], [1.4, "olhaLado"], [4.6, "surprised"], [5.6, "smile_closed"]] },
      ],
      cam: { mira: "campo", dist: 3.9, h: 1.4, alvoH: 1.0, fov: 48, empurra: 0.04 },
      por_cima: (_s, t) => (t > 3.34 && t < 4.6 ? <Papel t={t - 3.34} ate={1.26} carimbo="MORTO" tc={0.85} manha /> : null) },
    { // 18. ela deixa ele ir: o Billy vai embora para o sol (de costas, a câmera recua junto)
      a: 87.02, nome: "bosquePorDoSol", etiqueta: "ADEUS.", trans: "folha",
      elenco: [{ quem: BILLY, seed: 85, lugar: "meio", dz: 1.0, expr: "smile_closed", anda: { vel: 0.5, dir: "vai" }, mais: () => ({ jeito: "largado" as const }) }],
      cam: { segue: 0, dist: 4.0, h: 1.8, alvoH: 1.0, fov: 46 } },
    { // 18b. e caminha sozinha em direção à mansão (de costas, a câmera recua)
      a: 88.36, nome: "florestaTochas", etiqueta: "A MANSÃO.", trans: "pincel",
      elenco: [{ quem: REBECCA, seed: 87, lugar: "trilha", dz: 1.0, expr: "determined", anda: { vel: 0.5, dir: "vai" } }],
      cam: { segue: 0, dist: 4.0, h: 1.8, alvoH: 1.0, fov: 46 } },
    { // 19. 2002: o banner entra embaixo; câmera baixa (o rosto fica no alto do quadro)
      a: 91.72, nome: "florestaTochas", etiqueta: "2002.", trans: "folha",
      elenco: [{ quem: REBECCA, seed: 87, lugar: "clareira", facing: 1, expr: [[0, "determined"], [2.4, "smile"], [4.0, "piscadinha"], [5.2, "stern"]], mais: PIST }],
      cam: { mira: "clareira", dist: 3.6, h: 1.1, alvoH: 0.4, fov: 46, empurra: 0.03 } },
    { // 20. no fim, o monstro tinha crachá: o Marcus de jaleco
      a: 98.46, nome: "laboratorio", etiqueta: "O MONSTRO.", trans: "pincel",
      elenco: [{ quem: MARCUS, seed: 91, lugar: "bancada", facing: 0, expr: [[0, "stern"], [0.8, "grin"]], maos: [[0, null], [0.8, "peito"]] }],
      cam: { mira: "bancada", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 21. e o condenado pode ter sido inocente: o Billy no sol
      a: 100.3, nome: "campoPorDoSol", etiqueta: "INOCENTE?", trans: "folha",
      elenco: [{ quem: BILLY, seed: 85, lugar: "campo", facing: 0, expr: [[0, "pensativo"], [1.4, "smile_closed"]] }],
      cam: { mira: "campo", dist: 2.5, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 22. e você, confiaria no Billy? a Rebecca olha para a câmera
      a: 103.08, nome: "florestaTochas", etiqueta: "COMENTA.", trans: "pincel",
      elenco: [{ quem: REBECCA, seed: 87, lugar: "trilha", facing: 0, expr: [[0, "pensativo"], [1.6, "smile"]], sinal: [[0, null], [0.3, "pergunta"]], maos: [[0, null], [1.6, "acenar"]] }],
      cam: { mira: "trilha", dist: 2.6, h: 1.1, alvoH: 1.0, fov: 40, empurra: 0.04 } },
  ],
});
export const ResidentEvil0v2 = H.Video, ResidentEvil0v2Audio = H.Audio, RESIDENTEVIL0V2_FRAMES = H.FRAMES;

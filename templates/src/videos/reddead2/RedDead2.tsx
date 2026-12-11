// "RedDead2": Red Dead Redemption 2. Uma bolsa de dinheiro largada em Blackwater (1899); o Dutch promete "o último
// assalto"; Saint Denis dá errado (o Hosea morre, o John é preso); a ilha; o Micah no lugar do Arthur; a tuberculose; o
// Arthur tira o John, a Abigail e o Jack da gangue, descobre o traidor e segura os inimigos; o sol nascendo. Em 1907 o
// John pega o dinheiro de Blackwater e paga a fazenda da família. Roteiro: roteiros/games/red-dead-redemption-2.md (fora do git).
// Tempos em segundos da NARRAÇÃO (palavras.json). Molde: comum/Historia.tsx. Conferir: node scripts/conferir.mjs RedDead2
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { fazHistoria } from "../comum/Historia";
import { Outfit } from "../comum/toon";
import { vestirDeJogo } from "../comum/games";

// ---------------- elenco (roupas e cores do jogo, no traço do canal) ----------------
// Arthur: chapéu de vaqueiro marrom, barba curta, camisa clara, colete escuro, coldre
const ARTHUR: Outfit = vestirDeJogo("sobrevivente", { jacket: "#e4dccb", aberta: undefined, colete: "#3a3028", pants: "#4a4038", boots: "#3a2618",
  hat: "cowboy", cap: "#7a5a3a", hair: "#6a4a2a", barba: "#6a4a2a", mochila: undefined, coldre: "#5a3a22", cinturao: "#4a3020", skin: "#ecc8a4", seed: 51 });
// Dutch: cabelo preto penteado para trás, bigode, colete preto, camisa branca
const DUTCH: Outfit = vestirDeJogo("sobrevivente", { jacket: "#f0ece4", aberta: undefined, colete: "#1e1c22", pants: "#2a2830", boots: "#1a1614",
  hat: "hair", hair: "#141214", barba: undefined, moustache: "#141214", mochila: undefined, skin: "#e2bc98", seed: 53 });
// John: chapéu escuro, casaco, cicatrizes (riscos no rosto ficam no desenho do barba curta)
const JOHN: Outfit = vestirDeJogo("sobrevivente", { jacket: "#3a3a44", aberta: "#c8c0b0", pants: "#3a4050", boots: "#2a1e16", hat: "cowboy", cap: "#2a2624",
  hair: "#2a1e18", barba: "#2a1e18", mochila: undefined, skin: "#e4c09c", seed: 55 });
// Hosea: grisalho, colete
const HOSEA: Outfit = vestirDeJogo("sobrevivente", { jacket: "#d8d0c0", aberta: undefined, colete: "#5a4a3a", pants: "#4a4440", boots: "#2a2018",
  hat: "hair", hair: "#c8c8c8", barba: "#c8c8c8", mochila: undefined, skin: "#e4c4a4", seed: 57 });
// Micah: loiro comprido, chapéu branco, vilão
const MICAH: Outfit = vestirDeJogo("sobrevivente", { jacket: "#5a4a3a", aberta: "#d8d0c0", pants: "#3a3430", boots: "#2a2018", hat: "cowboy", cap: "#e8e2d4",
  hair: "#e0c890", barba: "#e0c890", mochila: undefined, skin: "#f0caa8", seed: 59, vilao: true } as Partial<Outfit>);
// Abigail: cabelo castanho preso, vestido; Jack: criança de boina
const ABIGAIL: Outfit = vestirDeJogo("sobreviventeGarota", { jacket: "#6a7a9a", manga: "#6a7a9a", pants: "#4a4a5a", saia: "#4a5a7a", boots: "#3a2a20", hat: "rabo",
  hair: "#6a4428", mochila: undefined, estampa: undefined, skin: "#f0caa8", seed: 61 });
const JACK: Outfit = { jacket: "#8a6a4a", pants: "#4a4a5a", boots: "#3a2a20", hat: "cap", cap: "#5a5a6a", hair: "#4a3020", skin: "#f2ccaa", fofo: true, build: "kid", seed: 63 };

const PIST = () => ({ prop: "pistol" as const });

// ---------------- closes desenhados (por_cima) ----------------
const INK = "#1c1220";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const some = (t: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));

/** a bolsa de couro cheia de dinheiro: no começo largada nas tábuas do cais (noite, neve); no fim aberta na mesa da fazenda (sol) */
const Bolsa: React.FC<{ t: number; ate: number; fim?: boolean }> = ({ t, ate, fim }) => {
  const el = useCanvas((g) => {
    const k = ferve(t);
    const f = g.createLinearGradient(0, 0, 0, 1920);
    if (fim) { f.addColorStop(0, "#f4d8a0"); f.addColorStop(1, "#c88a50"); } else { f.addColorStop(0, "#1a2240"); f.addColorStop(1, "#0a0e1c"); }
    g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12 + k;
    // tábuas (cais) ou mesa (fazenda)
    g.fillStyle = fim ? "#9a6a40" : "#4a3a34";
    for (let i = 0; i < 6; i++) { g.beginPath(); g.rect(-20, 1060 + i * 140, 1120, 140); g.fill(); g.stroke(); }
    // bolsa
    const abre = fim ? Math.min(1, Math.max(0, (t - 0.3) / 0.4)) : 0;
    g.fillStyle = "#6a4024"; g.beginPath(); g.roundRect(230, 820, 620, 440, 90); g.fill(); g.stroke();
    g.fillStyle = "#4a2a18"; g.beginPath(); g.ellipse(540, 830 - 40 * abre, 300, 70 + 40 * abre, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(330, 820); g.quadraticCurveTo(540, 560, 750, 820); g.lineWidth = 24; g.stroke(); g.lineWidth = 12 + k; // alça
    g.fillStyle = "#d8b040"; g.beginPath(); g.roundRect(500, 900, 80, 70, 12); g.fill(); g.stroke(); // fecho
    // notas saindo (verdes) quando abre; na neve, um maço caído do lado
    const notas = fim ? [[380, 760], [470, 730], [580, 740], [680, 770]] : [[860, 1180]];
    for (const [x, y] of notas) {
      if (fim && abre < 0.5) continue;
      g.save(); g.translate(x, y - (fim ? 40 * abre : 0)); g.rotate(fim ? (x - 540) / 900 : 0.3);
      g.fillStyle = "#8ab07a"; g.beginPath(); g.rect(-70, -38, 140, 76); g.fill(); g.stroke();
      g.fillStyle = "#5a7a4a"; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.restore();
    }
    if (!fim) { g.fillStyle = "rgba(240,244,255,0.85)"; for (let i = 0; i < 40; i++) { const x = (i * 263) % 1080, y = ((i * 397) + t * 120 * (1 + (i % 3))) % 1920; g.beginPath(); g.arc(x, y, 5 + (i % 3) * 2, 0, 7); g.fill(); } }
  }, [t]);
  return <AbsoluteFill style={{ opacity: some(t, ate) }}>{el}</AbsoluteFill>;
};

/** quadro dentro do quadro: a janela da casa nova da fazenda (moldura de madeira, vidro com reflexo) */
const Janela: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, borderStyle: "solid", borderColor: "#8a5a34", borderLeftWidth: 110, borderRightWidth: 110, borderTopWidth: 320, borderBottomWidth: 520, boxShadow: `inset 0 0 0 14px ${INK}` }} />
    <div style={{ position: "absolute", left: 110, right: 110, top: 320, bottom: 520, background: "linear-gradient(135deg, rgba(255,255,255,.18), rgba(255,255,255,0) 40%)" }} />
    <div style={{ position: "absolute", left: 535, width: 14, top: 320, bottom: 520, background: INK }} />
  </AbsoluteFill>
);

// ---------------- cenas ----------------
const H = fazHistoria({
  pasta: "red-dead-redemption-2",
  credito: "ROCKSTAR / RED DEAD REDEMPTION 2",
  narracao: { fim: 86.24 },
  fimExtra: 1.8,
  banner: { t: 62.0, titulo: "Red Dead Redemption 2", subtitulo: "Rockstar Games", detalhe: "PS4 · Xbox One · 2018", tipo: "games", imagem: "red-dead-redemption-2/jogo.jpg", capitulo: 2, progresso: 0.4 },
  efeitos: {
    impactos: [9.6, 29.2, 41.5, 51.9, 75.0],
    fundos: [{ de: 41.6, ate: 42.8, simbolo: "!", cor: "#c05050" }, { de: 81.5, ate: 83.4, simbolo: "gota", cor: "#5a7ab0" }],
    tremores: [9.6, 29.2, 51.9],
  },
  cenas: [
    { // 1. a bolsa largada no cais de Blackwater, na neve; depois o John (de 1907) olhando para o cais
      a: 0, nome: "pierNevoa", etiqueta: "A BOLSA.",
      elenco: [{ quem: JOHN, seed: 55, lugar: "meio", expr: [[0, "linha"], [2.0, "olhaLado"], [3.6, "pensativo"], [5.0, "determined"]], maos: "bolso", mais: () => ({ neve: true }) }],
      cam: { mira: "meio", dist: 2.75, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.05 },
      por_cima: (_s, t) => (t < 3.6 ? <Bolsa t={t} ate={3.6} /> : null) },
    { // 2. 1899: o assalto dá errado e a gangue foge na neve (indo embora, a câmera recua)
      a: 6.9, nome: "cabanaNeve", etiqueta: "1899.", trans: "pincel",
      elenco: [
        { quem: DUTCH, seed: 53, lugar: "trilha", dx: -0.7, expr: "stern", anda: { vel: 0.5, dir: "vai" }, mais: () => ({ neve: true }) },
        { quem: ARTHUR, seed: 51, lugar: "trilha", dx: 0, dz: 0.3, expr: "determined", anda: { vel: 0.5, dir: "vai" }, mais: () => ({ neve: true }) },
        { quem: JOHN, seed: 55, lugar: "trilha", dx: 0.7, expr: "worried", anda: { vel: 0.5, dir: "vai" }, mais: () => ({ neve: true }) },
      ],
      cam: { segue: 1, dist: 4.2, h: 1.6, alvoH: 1.0, fov: 46 } },
    { // 3. o Dutch na fogueira prometendo "o último assalto"
      a: 13.7, nome: "florestaTochas", etiqueta: "DUTCH.", trans: "folha",
      elenco: [
        { quem: DUTCH, seed: 53, lugar: "trilha", dx: -0.5, facing: 1, expr: [[0, "grin"], [1.6, "piscadinha"], [3.4, "laugh"]], maos: [[0, "acenar"], [3.0, "peito"]] },
        { quem: ARTHUR, seed: 51, lugar: "trilha", dx: 0.6, facing: -1, expr: [[0, "smile_closed"], [3.4, "olhaLado"]], maos: "bolso" },
      ],
      cam: { mira: "trilha", dist: 3.6, h: 1.4, alvoH: 1.0, fov: 42, empurra: 0.04 } },
    { // 4. o braço direito: Arthur em close; "mas cada assalto dá mais errado"
      a: 20.1, nome: "florestaTochas", etiqueta: "ARTHUR.",
      elenco: [
        { quem: ARTHUR, seed: 51, lugar: "trilha", dx: 0.6, facing: 0, expr: [[0, "determined"], [1.4, "smile"], [2.5, "worried"], [4.0, "sweat"]], mais: PIST },
      ],
      cam: { mira: "trilha", dx: 0.6, dist: 2.75, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 } },
    { // 5. Saint Denis: o banco, a chuva; o Hosea ainda junto
      a: 25.2, nome: "beco", etiqueta: "SAINT DENIS.", trans: "pincel",
      elenco: [
        { quem: ARTHUR, seed: 51, lugar: "meio", dx: -0.7, facing: 1, expr: [[0, "determined"], [2.0, "stern"]], mais: () => ({ ...PIST(), molhado: true }) },
        { quem: HOSEA, seed: 57, lugar: "meio", dx: 0.2, dz: -0.6, facing: -1, expr: [[0, "worried"], [2.5, "pained"]], mais: () => ({ molhado: true }) },
        { quem: JOHN, seed: 55, lugar: "meio", dx: 1.0, facing: -1, expr: [[0, "stern"], [2.5, "nervous"]], mais: () => ({ molhado: true }) },
      ],
      cam: { mira: "meio", dist: 4.4, h: 1.5, alvoH: 1.0, fov: 46, empurra: 0.05 } },
    { // 5b. o clarão: o Hosea morre (fora da tela) e o John é preso (mãos na nuca)
      a: 29.2, nome: "beco", etiqueta: "SAINT DENIS.",
      elenco: [
        { quem: ARTHUR, seed: 51, lugar: "meio", dx: -0.7, facing: 1, expr: [[0, "assustado"], [0.9, "marejado"]], mais: () => ({ molhado: true }) },
        { quem: JOHN, seed: 55, lugar: "meio", dx: 1.0, facing: -1, expr: [[0, "shock"], [0.9, "annoyed"]], maos: [[0, null], [0.9, "nuca"]], mais: () => ({ molhado: true }) },
      ],
      cam: { mira: "meio", dx: 0.15, dist: 4.4, h: 1.4, alvoH: 1.0, fov: 46, empurra: 0.08 } },
    { // 6. o barco afunda: os cinco param na praia da ilha
      a: 31.4, nome: "praia", etiqueta: "GUARMA.", trans: "folha",
      elenco: [
        { quem: DUTCH, seed: 53, lugar: "areia", dx: -1.0, facing: 1, expr: [[0, "dazed"], [1.6, "stern"]], mais: () => ({ molhado: true }) },
        { quem: ARTHUR, seed: 51, lugar: "areia", dx: 0, expr: [[0, "sweat"], [1.6, "olhaLado"]], mais: () => ({ molhado: true }) },
        { quem: MICAH, seed: 59, lugar: "areia", dx: 1.0, facing: -1, expr: [[0, "grin"], [1.6, "olhaLado"], [2.6, "piscadinha"]], mais: () => ({ molhado: true }) },
      ],
      cam: { mira: "areia", dist: 5.4, h: 1.7, alvoH: 1.0, fov: 50, empurra: 0.03 } },
    { // 7. de volta: o Dutch desconfia de todo mundo e põe o Micah no lugar do Arthur
      a: 34.8, nome: "florestaTochas", etiqueta: "MICAH.", trans: "pincel",
      elenco: [
        { quem: DUTCH, seed: 53, lugar: "trilha", dx: -0.4, facing: 1, expr: [[0, "annoyed"], [2.9, "stern"]], maos: [[0, "peito"], [2.9, "acenar"]] },
        { quem: MICAH, seed: 59, lugar: "trilha", dx: 0.5, facing: -1, expr: [[0, "piscadinha"], [2.9, "grin"]], maos: "bolso" },
        { quem: ARTHUR, seed: 51, lugar: "pedra", facing: 1, expr: [[0, "olhaLado"], [3.3, "emburrado"]] },
      ],
      cam: { mira: "trilha", dist: 4.0, h: 1.4, alvoH: 1.0, fov: 44, empurra: 0.05 } },
    { // 8. a tosse: tuberculose (lenço na boca; o fundo "!" no diagnóstico); "sabendo que vai morrer, ele muda"
      a: 39.5, nome: "trilhoNevoa", etiqueta: "TOSSE.", trans: "folha",
      elenco: [{ quem: ARTHUR, seed: 51, lugar: "beira", facing: 0,
        expr: [[0, "pained"], [2.0, "olhosGrandes"], [3.3, "marejado"], [4.7, "determined"]], maos: [[0, "boca"], [3.3, "peito"], [4.7, null]],
        mais: (t) => ({ encolher: t < 2 ? 0.25 * Math.abs(Math.sin(t * 9)) : 0, blink: t > 3.3 && t < 4.7 ? false : undefined }) }],
      cam: { mira: "beira", dist: 2.75, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.07 } },
    { // 9. "fujam": o Arthur pede pro John ir embora com a Abigail e o Jack
      a: 45.0, nome: "campoPorDoSol", etiqueta: "FUJAM.", trans: "pincel",
      elenco: [
        { quem: ARTHUR, seed: 51, lugar: "campo", dx: -0.75, facing: 1, expr: [[0, "worried"], [2.8, "smile_closed"]], maos: [[0, "acenar"], [2.8, "peito"]] },
        { quem: JOHN, seed: 55, lugar: "campo", dx: 0.0, facing: -1, expr: [[0, "surprised"], [2.8, "marejado"]] },
        { quem: ABIGAIL, seed: 61, lugar: "campo", dx: 0.7, facing: -1, expr: [[0, "worried"], [2.8, "relief"]], maos: "peito" },
        { quem: JACK, seed: 63, lugar: "campo", dx: 1.3, dz: 0.3, facing: -1, expr: [[0, "olhosGrandes"], [2.8, "feliz"]] },
      ],
      cam: { mira: "campo", dx: 0.25, dist: 6.2, h: 2.6, alvoH: 0.8, fov: 50, empurra: 0.03 } },
    { // 10. o traidor: o Micah entregava a gangue (close, sorriso de canto)
      a: 50.3, nome: "florestaMorta", etiqueta: "O TRAIDOR.", trans: "folha",
      elenco: [{ quem: MICAH, seed: 59, lugar: "trilha", facing: 0, expr: [[0, "stern"], [1.6, "grin"], [2.8, "laugh"]], mais: PIST }],
      cam: { mira: "trilha", dist: 2.75, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.08 } },
    { // 11. "vai, John": o Arthur fica de frente, pistola na mão; o John corre para longe atrás dele
      a: 54.0, nome: "florestaMorta", etiqueta: "VAI, JOHN.",
      elenco: [
        { quem: ARTHUR, seed: 51, lugar: "trilha", dz: 1.2, facing: 1, expr: [[0, "determined"], [1.6, "stern"], [2.9, "smile_closed"]], mais: PIST },
        { quem: JOHN, seed: 55, lugar: "trilha", dx: -0.9, dz: -0.5, expr: "worried", anda: { vel: 1.2, dir: "vai" } },
      ],
      cam: { mira: "trilha", dz: 1.2, dist: 3.6, h: 1.3, alvoH: 1.0, fov: 44, empurra: 0.05 } },
    { // 12. o sol: o Arthur anda devagar para o sol nascendo (de costas, indo embora; a câmera recua)
      a: 57.8, nome: "campoPorDoSol", etiqueta: "O SOL.", trans: "pincel",
      elenco: [{ quem: ARTHUR, seed: 51, lugar: "campo", expr: "smile_closed", anda: { vel: 0.4, dir: "vai" }, mais: () => ({ jeito: "largado" as const }) }],
      cam: { segue: 0, dist: 4.2, h: 2.4, alvoH: 1.0, fov: 46 } },
    { // 13. 2018: o banner entra embaixo; câmera baixa (o rosto fica no alto do quadro)
      a: 61.9, nome: "bosquePorDoSol", etiqueta: "2018.", trans: "folha",
      elenco: [{ quem: ARTHUR, seed: 51, lugar: "meio", facing: 1, expr: [[0, "smile"], [1.7, "determined"], [3.7, "piscadinha"], [5.0, "stern"]], mais: PIST }],
      cam: { mira: "meio", dist: 3.6, h: 1.1, alvoH: 0.4, fov: 46, empurra: 0.03 } },
    { // 14. 1907: a fazenda nova (a porta no campo = a casa que ele constrói); a família junta
      a: 68.7, nome: "portaNuvens", etiqueta: "1907.", trans: "pincel",
      elenco: [
        { quem: JOHN, seed: 55, lugar: "caminho", dx: -0.6, facing: 1, expr: [[0, "smile_closed"], [3.0, "determined"]], maos: [[0, null], [3.0, "nuca"]] },
        { quem: ABIGAIL, seed: 61, lugar: "caminho", dx: 0.4, facing: -1, expr: [[0, "feliz"], [3.0, "worried"]], maos: "peito" },
        { quem: JACK, seed: 63, lugar: "caminho", dx: 1.1, dz: 0.3, facing: -1, expr: [[0, "estrelas"], [3.0, "olhaLado"]] },
      ],
      cam: { mira: "caminho", dx: 0.3, dist: 5.4, h: 1.5, alvoH: 0.9, fov: 50, empurra: 0.03 } },
    { // 15. ele encontra o Micah e pega de volta o dinheiro de Blackwater; a bolsa aberta na mesa; o John pela janela
      a: 74.5, nome: "portaNuvens", etiqueta: "A BOLSA.",
      elenco: [{ quem: JOHN, seed: 55, lugar: "caminho", facing: 0, expr: [[0, "stern"], [1.3, "determined"], [3.5, "relief"], [5.2, "marejado"]], maos: [[0, null], [3.5, "peito"]] }],
      cam: { mira: "caminho", dist: 2.75, h: 1.05, alvoH: 1.0, fov: 38, empurra: 0.06 },
      por_cima: (_s, t) => (t > 1.9 && t < 3.5 ? <Bolsa t={t - 1.9} ate={1.6} fim /> : t >= 3.5 ? <Janela /> : null) },
    { // 16. "quem pagou por isso foi o Arthur" / "e você, salvaria o John?"
      a: 81.4, nome: "portaNuvens", etiqueta: "COMENTA.",
      elenco: [
        { quem: JOHN, seed: 55, lugar: "caminho", dx: -0.6, facing: 1, expr: [[0, "marejado"], [2.5, "pensativo"], [4.4, "smile_closed"]], maos: "peito", sinal: [[0, null], [2.6, "pergunta"]] },
        { quem: ABIGAIL, seed: 61, lugar: "caminho", dx: 0.4, facing: -1, expr: [[0, "sad"], [2.5, "smile_closed"], [4.4, "feliz"]] },
        { quem: JACK, seed: 63, lugar: "caminho", dx: 1.2, dz: 0.3, facing: -1, expr: [[0, "olhaBaixo"], [2.5, "feliz"], [4.4, "estrelas"]], maos: [[0, null], [2.5, "acenar"]] },
      ],
      cam: { mira: "caminho", dx: 0.3, dist: 5.2, h: 1.4, alvoH: 0.9, fov: 50, empurra: 0.03 } },
  ],
});
export const RedDead2 = H.Video, RedDead2Audio = H.Audio, REDDEAD2_FRAMES = H.FRAMES;

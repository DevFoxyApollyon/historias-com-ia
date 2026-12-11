// "No Surprises" (Radiohead, 1997/98): todo dia o despertador do Theo tocava às seis. Mesmo ônibus, mesma mesa, mesmo café
// frio; um trabalho que ia apagando ele devagar. "Tô bem", sempre. Aos 9 ele desenhou uma casa bonita com jardim e escreveu
// "quando eu crescer, sem despertador"; a mãe colou na geladeira. Aos 24 a geladeira dele estava vazia. Refrão sozinho ("no
// alarms and no surprises") no ônibus. Fato: o Thom Yorke chamou a música de canção de ninar quebrada; passa de um bilhão de
// plays. Fim: no domingo, na casa da mãe, o desenho ainda estava na geladeira, 15 anos depois. Ele compra um vaso, desliga o
// despertador do sábado e planta na janela o primeiro pedaço do jardim. A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/no-surprises/narracao.mp3 (80,2 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música toca
// sozinha CAUDA s. Música: musica.mp3 a partir de musicStart = 48,3 s (o "no alarms and no surprises" cai em SPLIT).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, Expr, vida, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, Plano, soluco, ouvindo } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 40.1, PAUSE = 6.2, FIM_NARRACAO = 80.2, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const NS_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = NS_FRAMES / FPS;
const T = (n: number) => nt(n);
const PASTA = "no-surprises", COR = "#7ac8a0";

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
// close de reação a 2,75 m, fov 38, olhando y 1,0 (cabeça inteira; regra 33)
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + 2.75], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
// criança: câmera a ≥ 2,8 m, y 0,9, olhando y 0,8, fov ≥ 40 (regra 33)
const closeKid = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, 0.9, p[2] + 2.9], look: [p[0], 0.8, p[2]], fov: 42 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42, y = 1.25): Plano => ({ pos: [p[0] + lado, y, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- elenco e lugares ----------------
const THEO = GAROTO;
const KID: Outfit = { ...GAROTO, build: "kid" };
const MAE = EXTRAS.mae;
const COLEGAS = [EXTRAS.chefe, EXTRAS.moletomVerde];
// quarto (kitcenarios.quarto): cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45
const THEO_Q: V3 = [0.15, 0, -0.4], THEO_M: V3 = [0.4, 0, -0.55];
// escritório (kitvida.escritorio): mesa do meio x -0,6..0,6 / z -2,6..-2,0; baias x ±0,66
const THEO_E: V3 = [0, 0, -1.4], COL_E: V3[] = [[-2.4, 0, -1.4], [2.4, 0, -1.4]];
// cozinha (kitcenarios.cozinha): bancada x -2,4..1,25 / z -2,2..-1,55; geladeira x 1,4..2,2 / z -2,2..-1,5
const KID_C: V3 = [0.2, 0, -0.6], MAE_C: V3 = [1.1, 0, -0.8], THEO_G: V3 = [0.9, 0, -0.6];
const MAE_H: V3 = [0.0, 0, -0.6], THEO_H: V3 = [0.9, 0, -0.5]; // abraço: quem abraça (a mãe) fica um pouco atrás
// trem/ônibus à noite (kitcenarios.tremNoite): bancos em x ≈ -0,95; corredor livre
const THEO_T: V3 = [0.2, 0, -1.8];
// ponto de ônibus (kitcenarios.pontoOnibus): meio-fio y 0,15
const THEO_P: V3 = [0.8, 0.15, 0.4];
const THEO_PQ: V3 = [0, 0, 0]; // parque, no caminho

// momentos (relativos à cena)
const DESENHO_0 = 1.6, DESENHO_FIM = 7.4, ESCREVE = 23.02 - 17.84;
const PULA = 0.8;
const VELHO_0 = 0.5, VELHO_FIM = 5.3;
const DESLIGA_0 = 0.8, DESLIGA = 70.8 - 69.54;
const VASO_0 = 1.9;

type Close = "despertador" | "rotina" | "desenho" | "velho" | "desliga" | "vaso";
type Cena = { a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK; close?: Close; janela?: "chuva" | "sol"; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir" };
const theo = (f: (t: number) => object) => (t: number) => ({ ...vivo(3, t), ...f(t) });
const mae = (f: (t: number) => object) => (t: number) => ({ ...vivo(17, t), ...f(t) });
const colegas = (): Ator[] => COLEGAS.map((o, k) => ({ o, f: (t: number) => ({ ...vivo(30 + k * 7, t), expr: (["tedio", "linha"] as Expr[])[k], maos: "bolso", facing: k ? -1 : 1 }), onde: () => COL_E[k] }));

const CENAS: Cena[] = [
  { // 1. 06:00: o despertador tocando (close desenhado) e ele acordando em pé, esfregando o olho
    a: 0, nome: "quartoSeis", close: "despertador", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "sleepy"], [3.0, "linha"]]), maos: "rosto" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.05 }])(t),
  },
  { // 2. mesmo ônibus, mesma mesa, mesmo café frio (três quadros desenhados, um por frase)
    a: 3.34, nome: "escritorio", close: "rotina", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "linha", maos: "bolso" })), onde: () => THEO_E }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_E, 0.1) }])(t),
  },
  { // 3. o trabalho que ia apagando ele devagar: parado na frente do monitor, a luz piscando
    a: 7.36, nome: "escritorio", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "linha"], [2.36, "tedio"]]), maos: "bolso" })), onde: () => THEO_E }, ...colegas()],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.3, 1.5, 2.4], look: [0, 1.0, -2.2], fov: 52 }, empurra: 0.04 }, { t0: 2.36, cam: closeDe(THEO_E, 0.12), empurra: 0.08 }])(t),
  },
  { // 4. a mãe no telefone: "você tá cansado". "Tô bem." Sempre "tô bem" (fundo "gota")
    a: 12.0, nome: "escritorio", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "linha"], [2.92, "smile"], [4.58, "marejado"]]), prop: "phone", blink: t > 4.58 ? false : undefined })), onde: () => THEO_E,
      escala: (t) => amassaEstica(t, [{ t: 2.92, tipo: "estica", forca: 0.06 }, { t: 4.58, tipo: "amassa", forca: 0.08 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_E, 0.12), empurra: 0.05 }, { t0: 2.92, cam: closeDe(THEO_E, -0.08), empurra: 0.07 }])(t),
  },
  { // 5. aos 9: ele mostra o desenho da casa com jardim (close desenhado; a frase escrita embaixo)
    a: 17.84, nome: "cozinhaPorDoSol", trans: "folha", close: "desenho", canto: "topoDir",
    elenco: [
      { o: KID, f: (t) => ({ ...vivo(3, t), facing: 1, expr: ex(t, [[0, "feliz"], [DESENHO_FIM - 0.2, "estrelas"]]), maos: "segurar" }), onde: () => KID_C,
        escala: (t) => amassaEstica(t, [{ t: DESENHO_FIM, tipo: "estica", forca: 0.1 }]) },
      { o: MAE, f: mae(() => ({ facing: -1, expr: "smile", maos: "peito" })), onde: () => MAE_C },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.65, 0, -0.7], 3.4, 0.1, 46, 1.15), empurra: 0.04 }, { t0: DESENHO_FIM - 0.3, cam: closeKid(KID_C, 0.1), empurra: 0.06 }])(t),
  },
  { // 6. a mãe cola o desenho na geladeira; ele pula
    a: 25.52, nome: "cozinhaPorDoSol", canto: "topoEsq",
    elenco: [
      { o: KID, f: (t) => ({ ...vivo(3, t), facing: 1, expr: "feliz", maos: t > PULA ? "acenar" : "peito", pulo: t > PULA && t < PULA + 0.5 ? Math.sin(((t - PULA) / 0.5) * Math.PI) * 0.25 : 0 }), onde: () => KID_C,
        escala: (t) => amassaEstica(t, [{ t: PULA - 0.1, tipo: "amassa", forca: 0.12 }, { t: PULA + 0.1, tipo: "estica", forca: 0.12 }, { t: PULA + 0.5, tipo: "pousa", forca: 0.1 }]) },
      { o: MAE, f: mae(() => ({ facing: -1, expr: "smile_closed", maos: "acenar" })), onde: () => MAE_C },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.65, 0, -0.7], 3.4, 0.1, 46, 1.15), empurra: 0.05 }])(t),
  },
  { // 7. aos 24, a geladeira dele vazia (seguir o objeto: a geladeira)
    a: 27.32, nome: "cozinhaNoite", trans: "pincel", cor: "#1a1e3a", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: 1, expr: ex(t, [[0, "linha"], [1.56, "olhaBaixo"]]), maos: "bolso" })), onde: () => THEO_G }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.6, 1.35, 2.6], look: [1.3, 1.0, -1.6], fov: 46 }, empurra: 0.04 }, { t0: 1.56, cam: closeDe(THEO_G, -0.1), empurra: 0.06 }])(t),
  },
  { // 8. uma vida quieta, sem alarmes, sem surpresas: de olhos fechados
    a: 30.84, nome: "cozinhaNoite", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "linha"], [1.96, "sleepy"]]), maos: "peito", blink: false })), onde: () => THEO_G }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_G, 0.1), empurra: 0.07 }])(t),
  },
  { // 9. no ônibus, visto de fora pela janela com chuva; põe o fone (banner desce)
    a: 35.22, nome: "tremNoite", trans: "pincel", cor: "#14182a", janela: "chuva", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ ...(t > 1.7 ? ouvindo(t - 1.7, 76, 3, 0.7) : {}), expr: ex(t, [[0, "linha"], [2.7, "sleepy"]]), maos: t > 1.7 ? "orelha" : "bolso", sinal: t > 2.7 ? "nota" : undefined, sinalT: Math.min(1, (t - 2.7) * 5) })), onde: () => THEO_T }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_T, 0.1), empurra: 0.05 }])(t),
  },
  { // 10. refrão sozinho: ele encosta a cabeça, olhos fechados; a cidade passando
    a: SPLIT, nome: "tremNoite", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ ...ouvindo(t, 76, 3, 0.6), expr: "sleepy", maos: "orelha", sinal: "nota", sinalT: 1 })), onde: () => THEO_T, inclina: () => 0.06 }],
    cam: (t) => cortes([
      { t0: 0, cam: { pos: [0.5, 1.5, 1.6], look: [0, 1.1, -5], fov: 52 }, empurra: 0.05, treme: 0.12 },
      { t0: 2.0, cam: closeDe(THEO_T, -0.12), empurra: 0.07 },
      { t0: 4.0, cam: { pos: [1.3, 1.2, 0.4], look: [0.0, 1.05, -2.0], fov: 44 }, empurra: 0.06 },
    ])(t),
  },
  { // 11. fato: a canção de ninar quebrada; um bilhão de plays. No ponto de ônibus na chuva: calmo por fora, cansado por dentro
    a: T(40.35), nome: "pontoOnibus", trans: "folha", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "pensativo"], [3.61, "linha"], [9.01, "olhaBaixo"]]), maos: t > 9.01 ? "peito" : "bolso" })), onde: () => THEO_P,
      escala: (t) => amassaEstica(t, [{ t: 9.01, tipo: "amassa", forca: 0.08 }]) }],
    cam: (t) => cortes([
      { t0: 0, cam: { pos: [0.9, 1.45, -3.2], look: [0.8, 1.1, 0.4], fov: 46 }, empurra: 0.04 },
      { t0: 3.61, cam: { pos: [1.0, 1.2, -2.35], look: [0.8, 1.15, 0.4], fov: 38 }, empurra: 0.05 },
      { t0: 6.25, cam: { pos: [0.3, 1.3, -2.8], look: [0.8, 1.1, 0.4], fov: 42 }, empurra: 0.04 },
      { t0: 9.01, cam: { pos: [0.85, 1.2, -2.35], look: [0.8, 1.15, 0.4], fov: 38 }, empurra: 0.08 },
    ])(t),
  },
  { // 12. domingo na casa da mãe: o abraço
    a: T(53.08), nome: "cozinhaPorDoSol", trans: "folha", canto: "topoEsq",
    elenco: [
      { o: MAE, f: mae(() => ({ facing: 1, expr: "feliz", hug: 1, headTilt: 8 })), onde: () => MAE_H, inclina: () => 0.04 },
      { o: THEO, f: theo(() => ({ facing: -1, expr: "relief", maos: "bolso" })), onde: () => THEO_H },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.45, 0, -0.55], 3.3, 0.1, 44), empurra: 0.05 }])(t),
  },
  { // 13. o desenho velho na geladeira, 15 anos depois (close desenhado, impacto); o rosto dele (fundo "!")
    a: T(55.18), nome: "cozinhaPorDoSol", close: "velho", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: 1, expr: ex(t, [[0, "olhosGrandes"], [6.6, "marejado"]]), maos: "peito", blink: false })), onde: () => THEO_G,
      escala: (t) => amassaEstica(t, [{ t: VELHO_FIM, tipo: "estica", forca: 0.12 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_G, 0.1), empurra: 0.06 }, { t0: VELHO_FIM, cam: closeDe(THEO_G, -0.05), empurra: 0.1, treme: 0.1 }])(t),
  },
  { // 14. "eu nunca tirei. Tava esperando você lembrar." Ele chora sorrindo
    a: T(62.72), nome: "cozinhaPorDoSol", canto: "topoEsq",
    elenco: [
      { o: MAE, f: mae((t) => ({ facing: 1, expr: "smile_closed", maos: "peito", fala: (t < 0.6 || (t > 1.96 && t < 3.0)) ? 0.6 * Math.abs(Math.sin(t * 12)) : 0 })), onde: () => MAE_H },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "marejado"], [3.0, "chorando"]]), maos: t > 3.4 ? "rosto" : "peito", blink: false, encolher: 0.2 * soluco(t, 1) })), onde: () => THEO_H },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(MAE_H, 0.1), empurra: 0.06 }, { t0: 3.0, cam: closeDe(THEO_H, -0.1), empurra: 0.07 }])(t),
  },
  { // 15. na volta, o vasinho e as sementes
    a: T(66.28), nome: "parqueOutono", trans: "pincel", cor: "#f0c890", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "smile"], [1.8, "feliz"]]), maos: "segurar", sinal: t > 1.8 ? "brilho" : undefined, sinalT: Math.min(1, (t - 1.8) * 5) })), onde: () => THEO_PQ }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe(THEO_PQ, 3.2, 0.2, 44, 1.3), empurra: 0.05 }, { t0: 1.8, cam: closeDe(THEO_PQ, 0.1), empurra: 0.06 }])(t),
  },
  { // 16. sexta à noite: ele desliga o despertador do sábado (close desenhado, impacto)
    a: T(69.54), nome: "quartoSeis", trans: "pincel", cor: "#1a1e3a", close: "desliga", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "determined", maos: "peito" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.06 }])(t),
  },
  { // 17. de manhã, na janela: o primeiro pedaço do jardim (close desenhado do vaso)
    a: T(72.58), nome: "quartoManha", trans: "pincel", cor: "#fff2c8", close: "vaso", canto: "topoDir",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "feliz", maos: "segurar" })), onde: () => THEO_M }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe(THEO_M, 3.0, 0.6, 46, 1.3), empurra: 0.05 }])(t),
  },
  { // 18. visto de fora pela janela, no sol
    a: T(76.54), nome: "quartoManha", janela: "sol", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "smile_closed", maos: "segurar", sinal: "brilho", sinalT: 1 })), onde: () => THEO_M }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_M, 0.45), empurra: 0.05 }])(t),
  },
];

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const EFEITOS = {
  impactos: [
    { s: 0.15, x: 540, y: 900, cor: "#ffffff" }, { s: SPLIT + 0.05, x: 540, y: 900, cor: COR },
    { s: T(55.18) + VELHO_0 + 0.1, x: 540, y: 950, cor: "#ffe8a0" }, { s: T(69.54) + DESLIGA, x: 540, y: 950, cor: COR },
  ],
  fundos: [{ de: T(16.58), ate: T(17.7), simbolo: "gota" as const, cor: "#5a7a9a" }, { de: T(55.18) + VELHO_FIM + 0.1, ate: T(55.18) + VELHO_FIM + 1.3, simbolo: "!" as const, cor: "#e8a84a" }],
  tremores: [{ de: 0.15, ate: 0.4, forca: 6 }, { de: SPLIT, ate: SPLIT + 0.3, forca: 8 },
    { de: T(55.18) + VELHO_0 + 0.1, ate: T(55.18) + VELHO_0 + 0.35, forca: 7 }, { de: T(69.54) + DESLIGA, ate: T(69.54) + DESLIGA + 0.25, forca: 8 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
const T_MUSICA = T(36.9), T_FIM = nt(FIM_NARRACAO) + 0.3;

// ---------------- closes desenhados ----------------
const INK = "#1c1220", PELE = "#f8dcc4";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const emDois = (t: number) => Math.floor(t * 12) / 12;
const KID_FONT = "'Segoe Print', 'Ink Free', 'Comic Sans MS', cursive";
/** despertador de dois sinos; `toca` = tremendo com as linhas do som; `ponteiro` "06:00"; `desligado` = botão apertado, "SÁB" */
const desenhaDespertador = (g: CanvasRenderingContext2D, t: number, cx: number, cy: number, s: number, toca: boolean, desligado: boolean) => {
  const q = emDois(t), k = ferve(t);
  const sh = toca ? [-14, 10, -6, 14, -10, 6][Math.floor(q * 24) % 6] : 0;
  g.save(); g.translate(cx + sh, cy); g.rotate(toca ? sh * 0.004 : 0); g.scale(s, s);
  g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
  for (const sd of [-1, 1]) { // sinos
    g.fillStyle = desligado ? "#9aa0a8" : "#e0c040"; g.beginPath(); g.arc(sd * 190, -250, 95, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(sd * 60, -170); g.lineTo(sd * 140, -230); g.stroke();
  }
  g.fillStyle = desligado ? "#c8ccd4" : "#e84a3a"; g.beginPath(); g.roundRect(-40, -330, 80, 50, 14); g.fill(); g.stroke(); // botão em cima
  g.fillStyle = desligado ? "#7a8ab0" : "#d84a4a"; g.beginPath(); g.arc(0, 0, 260, 0, 7); g.fill(); g.stroke(); // corpo
  g.fillStyle = "#fbf6ea"; g.beginPath(); g.arc(0, 0, 205, 0, 7); g.fill(); g.stroke(); // mostrador
  g.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.arc(Math.sin(a) * 170, -Math.cos(a) * 170, i % 3 ? 7 : 13, 0, 7); g.fill(); }
  g.lineCap = "round"; g.lineWidth = 18; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -140); g.stroke(); // 12
  g.lineWidth = 22; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 110); g.stroke(); // 6
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill();
  for (const sd of [-1, 1]) { g.lineWidth = 14; g.beginPath(); g.moveTo(sd * 150, 200); g.lineTo(sd * 200, 300); g.stroke(); } // pés
  if (desligado) { g.fillStyle = "#2a3a6a"; g.font = `800 64px ${KID_FONT}`; g.textAlign = "center"; g.fillText("SÁB", 0, -60); }
  g.restore();
  if (toca) { // linhas do barulho
    g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.lineCap = "round";
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const r = 330 * s + i * 50 + (q * 300) % 50; g.beginPath(); g.arc(cx, cy - 120 * s, r, sd > 0 ? -0.9 : Math.PI - 0.4, sd > 0 ? -0.4 : Math.PI + 0.1 - 0.0); g.stroke(); }
  }
};
const Despertador: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const f = g.createRadialGradient(540, 1000, 60, 540, 1000, 1100); f.addColorStop(0, "#3a3e6a"); f.addColorStop(1, "#0e1022"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "#4a3428"; g.fillRect(0, 1260, 1080, 660); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 1260); g.lineTo(1080, 1260); g.stroke(); // criado-mudo
    desenhaDespertador(g, t, 540, 960, 1.0, true, false);
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** mesmo ônibus, mesma mesa, mesmo café frio: três quadros que entram um por frase, em estalo */
const Rotina: React.FC<{ t: number }> = ({ t }) => {
  const el = useCanvas((g) => {
    g.fillStyle = "#2a2e3a"; g.fillRect(0, 0, 1080, 1920);
    const quadros: [number, (x: number, y: number) => void][] = [
      [0, (x, y) => { // janela do ônibus com chuva e a barra de segurar
        g.fillStyle = "#1a2440"; g.fillRect(x, y, 920, 380);
        for (let i = 0; i < 18; i++) { g.fillStyle = i % 3 ? "rgba(255,210,120,.5)" : "rgba(150,200,255,.5)"; g.beginPath(); g.arc(x + 40 + ((i * 97 + t * 120) % 860), y + 80 + (i * 53) % 220, 14 + (i % 3) * 8, 0, 7); g.fill(); }
        g.strokeStyle = "rgba(200,220,255,.5)"; g.lineWidth = 4; for (let i = 0; i < 14; i++) { const xx = x + 30 + i * 64; g.beginPath(); g.moveTo(xx, y + 20); g.lineTo(xx - 20, y + 360); g.stroke(); }
        g.fillStyle = "#c8ccd4"; g.fillRect(x, y + 40, 920, 26); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(x, y + 40, 920, 26);
      }],
      [1.34, (x, y) => { // a mesa: monitor e pilha de papel
        g.fillStyle = "#9aa0a8"; g.fillRect(x, y, 920, 380); g.fillStyle = "#d8d4cc"; g.fillRect(x, y + 260, 920, 120);
        g.fillStyle = "#1a1c22"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(x + 260, y + 40, 400, 230, 16); g.fill(); g.stroke();
        g.fillStyle = "#7ac8ff"; g.fillRect(x + 285, y + 62, 350, 186); g.strokeStyle = "#1a4a7a"; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 300, y + 200);
        for (let i = 0; i < 8; i++) g.lineTo(x + 300 + i * 45, y + 200 - (i % 2) * 40 - i * 6); g.stroke();
        g.fillStyle = "#f4f2ec"; for (let i = 0; i < 6; i++) { g.fillRect(x + 700, y + 250 - i * 18, 160, 16); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x + 700, y + 250 - i * 18, 160, 16); }
      }],
      [2.38, (x, y) => { // o café frio: copo sem fumaça
        g.fillStyle = "#c8c0b4"; g.fillRect(x, y, 920, 380);
        g.fillStyle = "#f0ece4"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 360, y + 80); g.lineTo(x + 560, y + 80); g.lineTo(x + 530, y + 340); g.lineTo(x + 390, y + 340); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = "#5a3a2a"; g.beginPath(); g.ellipse(x + 460, y + 92, 96, 16, 0, 0, 7); g.fill();
        g.fillStyle = "#3a8a6a"; g.fillRect(x + 380, y + 170, 165, 60);
      }],
    ];
    quadros.forEach(([t0, desenha], k) => {
      if (t < t0) return;
      const u = Math.min(1, (t - t0) / 0.12), x = 80 + (1 - u) * (k % 2 ? 300 : -300), y = 330 + k * 430;
      g.save(); g.globalAlpha = u; g.translate(x + 460, y + 190); g.rotate([-0.03, 0.025, -0.02][k]); g.translate(-x - 460, -y - 190);
      desenha(x, y); g.strokeStyle = INK; g.lineWidth = 14; g.strokeRect(x, y, 920, 380); g.restore();
    });
  }, [t]);
  return <AbsoluteFill>{el}</AbsoluteFill>;
};
/** o desenho de giz de cera: a casa bonita com jardim e, embaixo, "QUANDO EU CRESCER: SEM DESPERTADOR" (com o relógio riscado) */
const desenhaFolha = (g: CanvasRenderingContext2D, t: number, cx: number, cy: number, s: number, rot: number, velho: boolean, escrito: number) => {
  const k = ferve(t);
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(-410, -510, 840, 1060);
  g.fillStyle = velho ? "#efd9a0" : "#fdfbf4"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.rect(-430, -530, 860, 1060); g.fill(); g.stroke();
  if (velho) { g.fillStyle = "rgba(160,110,40,.18)"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-300 + i * 110, -420 + (i % 3) * 360, 60 + (i % 2) * 40, 0, 7); g.fill(); } }
  const giz = (cor: string, w = 14) => { g.strokeStyle = cor; g.lineWidth = w + k; g.lineCap = "round"; g.lineJoin = "round"; };
  giz("#f0c020", 12); g.beginPath(); g.arc(270, -380, 70, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * 0.8; g.beginPath(); g.moveTo(270 + Math.cos(a) * 95, -380 + Math.sin(a) * 95); g.lineTo(270 + Math.cos(a) * 135, -380 + Math.sin(a) * 135); g.stroke(); }
  giz("#d84a3a", 16); g.beginPath(); g.moveTo(-260, -120); g.lineTo(-40, -330); g.lineTo(180, -120); g.stroke(); // telhado
  giz("#3a6ab8", 14); g.beginPath(); g.rect(-220, -120, 360, 280); g.stroke(); // casa
  giz("#8a5a3a", 14); g.beginPath(); g.rect(-60, 20, 80, 140); g.stroke(); // porta
  giz("#3a8ac8", 10); g.beginPath(); g.rect(-180, -70, 80, 70); g.stroke(); g.beginPath(); g.rect(40, -70, 80, 70); g.stroke();
  giz("#3a9a4a", 12); g.beginPath(); g.moveTo(-400, 175); for (let x = -400; x < 410; x += 40) g.lineTo(x, 175 - ((x / 40) % 2 ? 26 : 0)); g.stroke(); // grama
  for (const [x, c] of [[-340, "#e84a8a"], [210, "#f0c020"], [310, "#e84a8a"], [-300, "#a84ad8"]] as [number, string][]) { giz("#3a9a4a", 8); g.beginPath(); g.moveTo(x, 175); g.lineTo(x, 110); g.stroke(); giz(c, 10); g.beginPath(); g.arc(x, 96, 18, 0, 7); g.stroke(); }
  // a frase, escrita aos poucos
  const frase = ["QUANDO EU CRESCER:", "SEM DESPERTADOR"]; let resto = Math.round(escrito * (frase[0].length + frase[1].length));
  g.fillStyle = "#2a2a6a"; g.font = `800 58px ${KID_FONT}`; g.textAlign = "center";
  frase.forEach((l, i) => { const n = Math.max(0, Math.min(l.length, resto)); resto -= l.length; if (n) g.fillText(l.slice(0, n), 0, 300 + i * 90); });
  if (escrito >= 1) { // o relógio riscado
    giz("#d84a3a", 10); g.beginPath(); g.arc(330, 430, 50, 0, 7); g.stroke(); g.beginPath(); g.moveTo(290, 470); g.lineTo(370, 390); g.stroke();
    g.fillStyle = "#3a6ab8"; g.font = `800 44px ${KID_FONT}`; g.fillText("THEO, 9", -280, 470);
  }
  g.restore();
};
const Desenho: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#f0b870"); f.addColorStop(1, "#c8804a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    desenhaFolha(g, t, 540, 960, 1.02, -0.03, false, Math.min(1, Math.max(0, (t - (ESCREVE - DESENHO_0)) / 1.6)));
    // as mãozinhas segurando a folha nos cantos de baixo
    for (const sd of [-1, 1]) { g.fillStyle = PELE; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.ellipse(540 + sd * 400, 1500, 70, 60, 0, 0, 7); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** 15 anos depois: o mesmo desenho, amarelado, na porta da geladeira, preso por um ímã */
const DesenhoVelho: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    g.fillStyle = "#f4f4f0"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 10; g.beginPath(); g.moveTo(980, 0); g.lineTo(980, 1920); g.stroke(); // borda da porta
    const luz = g.createLinearGradient(0, 0, 1080, 1920); luz.addColorStop(0, "rgba(255,200,130,.35)"); luz.addColorStop(1, "rgba(255,200,130,0)"); g.fillStyle = luz; g.fillRect(0, 0, 1080, 1920);
    const p = Math.min(1, t / 0.15);
    desenhaFolha(g, t, 540, 980, 0.86 + 0.06 * p, 0.04, true, 1);
    g.fillStyle = "#e84a4a"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(540, 520, 46, 0, 7); g.fill(); g.stroke(); // ímã
    g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.arc(526, 506, 14, 0, 7); g.fill();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** sexta à noite: o dedo apertando o botão do despertador; ele para e mostra "SÁB" */
const Desliga: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const aperta = t >= DESLIGA - DESLIGA_0;
  const el = useCanvas((g) => {
    const f = g.createRadialGradient(540, 1000, 60, 540, 1000, 1100); f.addColorStop(0, "#3a3e6a"); f.addColorStop(1, "#0e1022"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "#4a3428"; g.fillRect(0, 1360, 1080, 560); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 1360); g.lineTo(1080, 1360); g.stroke();
    desenhaDespertador(g, t, 540, 1060, 1.0, false, aperta);
    // o dedo descendo até o botão, em estalo
    const u = Math.min(1, Math.max(0, (t - (DESLIGA - DESLIGA_0) + 0.25) / 0.25)), y = 380 + u * 330;
    g.fillStyle = "#16161c"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(470, y - 560, 150, 420, 40); g.fill(); g.stroke(); // manga
    g.fillStyle = PELE; g.beginPath(); g.ellipse(545, y - 110, 85, 90, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(512, y - 60, 66, 120, 32); g.fill(); g.stroke(); // o dedo
  }, [t, aperta]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o vaso na janela com o sol; o brotinho nasce em estalos */
const desenhaVaso = (g: CanvasRenderingContext2D, t: number, cx: number, cy: number, s: number, broto: number) => {
  const k = ferve(t);
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
  if (broto > 0) {
    const h = 260 * broto; g.strokeStyle = "#3a9a4a"; g.lineWidth = 18; g.lineCap = "round"; g.beginPath(); g.moveTo(0, -150); g.quadraticCurveTo(20, -150 - h / 2, 0, -150 - h); g.stroke();
    g.fillStyle = "#5ac86a"; g.strokeStyle = INK; g.lineWidth = 10;
    for (const sd of [-1, 1]) { g.save(); g.translate(0, -150 - h); g.rotate(sd * 0.7); g.scale(broto, broto); g.beginPath(); g.ellipse(sd * 70, -10, 80, 40, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
    g.strokeStyle = INK; g.lineWidth = 14 + k;
  }
  g.fillStyle = "#c86a3a"; g.beginPath(); g.moveTo(-230, -150); g.lineTo(230, -150); g.lineTo(180, 230); g.lineTo(-180, 230); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.rect(-250, -190, 500, 60); g.fill(); g.stroke();
  g.fillStyle = "#4a2e20"; g.beginPath(); g.ellipse(0, -190, 230, 22, 0, 0, 7); g.fill();
  g.restore();
};
const Vaso: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#bfe4ff"); f.addColorStop(1, "#fff0cc"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,255,255,.6)"; for (const [x, y] of [[200, 400], [760, 300], [900, 620]]) { g.beginPath(); g.ellipse(x, y, 140, 50, 0, 0, 7); g.fill(); }
    g.fillStyle = "rgba(255,240,180,.45)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(500, 0); g.lineTo(1080, 1400); g.lineTo(700, 1400); g.closePath(); g.fill(); // o raio de sol
    g.fillStyle = "#e8dcc8"; g.strokeStyle = INK; g.lineWidth = 14; g.fillRect(0, 1340, 1080, 580); g.beginPath(); g.moveTo(0, 1340); g.lineTo(1080, 1340); g.stroke(); // parapeito
    g.fillStyle = "#e8dcc8"; g.fillRect(0, 0, 70, 1340); g.fillRect(1010, 0, 70, 1340); g.strokeRect(70, -10, 940, 1350);
    const passos = [0.3, 0.9, 1.5], broto = passos.filter((p) => t >= p).length / passos.length;
    desenhaVaso(g, t, 540, 1110, 1.0, broto);
    g.fillStyle = "rgba(255,250,220,.7)"; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc((i * 131) % 1080, 1320 - ((i * 173 + t * 40) % 1300), 3 + (i % 3), 0, 7); g.fill(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o fim: o despertador desligado ("SÁB") ao lado do vaso com o brotinho, no sol */
const Final: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#ffe8c0"); f.addColorStop(1, "#f0c890"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "#e8dcc8"; g.strokeStyle = INK; g.lineWidth = 14; g.fillRect(0, 1300, 1080, 620); g.beginPath(); g.moveTo(0, 1300); g.lineTo(1080, 1300); g.stroke();
    desenhaDespertador(g, t, 300, 1080, 0.62, false, true);
    desenhaVaso(g, t, 760, 1090, 0.72, 1);
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** quadro dentro do quadro: a janela vista de fora; "chuva" = ônibus à noite, "sol" = quarto de manhã */
const Janela: React.FC<{ t: number; tipo: "chuva" | "sol" }> = ({ t, tipo }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, border: `90px solid ${tipo === "chuva" ? "#3a3e4a" : "#e8dcc8"}`, borderTopWidth: 220, borderBottomWidth: 320, boxShadow: "inset 0 0 0 10px #1c1220" }} />
    {tipo === "chuva" ? (
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 40 }, (_, i) => { const x = 100 + ((i * 97) % 880), y = 220 + ((i * 211 + t * 220 * (1 + (i % 3))) % 1380); return <ellipse key={i} cx={x} cy={y} rx={5} ry={9} fill="rgba(220,235,255,.5)" />; })}
      </svg>
    ) : (
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, rgba(255,240,200,.3), rgba(255,240,200,0) 45%)" }} />
    )}
  </AbsoluteFill>
);

// ---------------- composição ----------------
export const NoSurprises: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto(PASTA);
  const sem = (getInputProps() as { semTexto?: boolean }).semTexto;
  const i = Math.max(0, CENAS.findIndex((_, k) => sec >= CENAS[k].a && sec < fimDe(k)));
  const c = CENAS[i], t = sec - c.a, Lz = LUZ_TODOS[c.nome];
  const TR = 16 / FPS;
  let trans: React.ReactNode = null;
  for (let k = 1; k < CENAS.length; k++) {
    const nx = CENAS[k]; if (!nx.trans) continue;
    const u = (sec - (nx.a - TR / 2)) / TR;
    if (u > 0 && u < 1) trans = nx.trans === "folha" ? <FolhaPassa u={u} seed={k} /> : <Pincelada u={u} cor={nx.cor} seed={k + 1} />;
  }
  const sai = (t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
  let close: React.ReactNode = null;
  if (c.close === "despertador" && t < 2.9) close = <Despertador t={t} vis={sai(2.9)} />;
  if (c.close === "rotina") close = <Rotina t={t} />;
  if (c.close === "desenho" && t >= DESENHO_0 && t < DESENHO_FIM) close = <Desenho t={t - DESENHO_0} vis={sai(DESENHO_FIM)} />;
  if (c.close === "velho" && t >= VELHO_0 && t < VELHO_FIM) close = <DesenhoVelho t={t - VELHO_0} vis={sai(VELHO_FIM)} />;
  if (c.close === "desliga" && t >= DESLIGA_0) close = <Desliga t={t - DESLIGA_0} vis={1} />;
  if (c.close === "vaso" && t >= VASO_0) close = <Vaso t={t - VASO_0} vis={1} />;
  if (c.janela) close = <Janela t={t} tipo={c.janela} />;
  if (sec >= T_FIM - 0.3) close = <Final t={sec} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      {EFEITOS.tremores.reduce<React.ReactNode>((filho, tr) => <Tremor de={Math.round(tr.de * FPS)} ate={Math.round(tr.ate * FPS)} forca={tr.forca}>{filho}</Tremor>,
        <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
          <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt)} />
        </ThreeCanvas>)}
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={c.nome === "quartoManha" || c.nome === "cozinhaPorDoSol" ? 0.3 : 0.45} seed={i} />
      {close}
      {EFEITOS.fundos.map((e, k) => <FundoEmocao key={"f" + k} de={Math.round(e.de * FPS)} ate={Math.round(e.ate * FPS)} simbolo={e.simbolo} cor={e.cor} buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />)}
      {EFEITOS.impactos.map((e, k) => <Impacto key={"i" + k} de={Math.round(e.s * FPS)} x={e.x} y={e.y} cor={e.cor} />)}
      {trans}
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="NO SURPRISES" artista="Radiohead" cor={COR} />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "RADIOHEAD / NO SURPRISES", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="No Surprises" subtitulo="Radiohead" detalhe="OK Computer (1997)" imagem={PASTA + "/banner.png"} cor={COR} duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={NS_FRAMES + 1} pergunta="" compartilhar={{ musica: "No Surprises", artista: "Radiohead" }} cor={COR} />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const NoSurprisesAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = NS_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.1), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 20, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile(PASTA + "/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile(PASTA + "/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile(PASTA + "/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

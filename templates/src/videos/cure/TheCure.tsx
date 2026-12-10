// "the cure" (Olivia Rodrigo, 2026): uma da manhã, a Lia puxa um fio solto da manga do suéter. Aos 14, ela se comparava
// com todas as meninas da sala e a linha de chegada sempre andava; aos 20, as noites são ela contra os pensamentos,
// sozinha como na lua. O Theo vira o "antídoto": fica na ligação até ela dormir; funciona feito remédio, mas passa.
// Ela conta as garotas do passado dele até chorar. Refrão sozinho (as "garotas perfeitas" voltam até no abraço).
// Fato: a Olivia disse que a música explica o disco inteiro: o amor de alguém não conserta você. Fim: o suéter quase
// desfeito; "me costura"; ele não costura, segura a linha e deixa a agulha com ela. O caderno com o nome das garotas;
// na última página, o nome dela. Uma da manhã de novo: ela costura, ele segura a linha. A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/the-cure/narracao.mp3 (78,2 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música toca
// sozinha CAUDA s. Música: musica.mp3 a partir de musicStart = 40,0 s (o "it'll never be the cure" cai no refrão).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, Outfit, vida } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { fasePasso, estalo, amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 46.0, PAUSE = 9.5, FIM_NARRACAO = 78.2, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const CURE_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = CURE_FRAMES / FPS;
const T = (n: number) => nt(n);

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
const PASSO = 0.35;
const passo = (t: number, vel: number, seed = 0) => fasePasso(t, vel / PASSO, 8, seed);
const anda = (t: number, vel: number, r = 0.5) => (t <= 0 ? 0 : t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));
const pop = (t: number, t0: number) => (t < t0 ? 0 : Math.min(1, estalo(t, t0, 0.1, 0.02) * 1.0));
// close de reação a ≥ 2,2 m, fov 38, olhando y 1,0 (cabeça inteira; regra 33)
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + 2.75], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42): Plano => ({ pos: [p[0] + lado, 1.25, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- elenco ----------------
/** a Lia aos 20: suéter de tricô lilás (o fio solto sai da manga) */
const LIA: Outfit = { ...GAROTA, jacket: "#a890d0", gola: "#e8dcf4", golaForma: "redonda", punho: true, buttons: undefined, estampa: "#c4b0e6", estampaForma: "listras", tenis: "#a890d0" };
/** a Lia aos 14: uniforme da escola, o mesmo cabelo preto */
const UNIFORME = { jacket: "#3a2e6a", aberta: "#f4efe6", gravata: "#b8323a", saia: "#5a3a44", xadrez: "#c8a060", gola: "#f4efe6", golaForma: "camisa" as const };
const LIA14: Outfit = { ...GAROTA, ...UNIFORME, buttons: undefined };
/** as "garotas perfeitas" da cabeça dela (cabelos bem diferentes do preto da Lia) */
const PERF1 = EXTRAS.colegial, PERF2: Outfit = { ...EXTRAS.colegial, hat: "rabo", hair: "#e0b060", seed: 71 }, PERF3: Outfit = { ...EXTRAS.colegial, hat: "bob", hair: "#c8502a", seed: 72 };
const PERF_Q1 = EXTRAS.casacoVermelho, PERF_Q2 = EXTRAS.amiga;

// quarto (kitcenarios.quarto em o = 0): cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45;
// planta em (1,85; 0,9); janela no fundo (z -2,2). Bonecos ≥ 0,4 m das caixas (regras 31/34).
const LIA_Q: V3 = [0.2, 0, -0.5], THEO_Q: V3 = [1.1, 0, -0.3];
const PQ1: V3 = [-0.25, 0, -1.35], PQ2: V3 = [0.95, 0, -0.95];
const THEO_ABRACO: V3 = [0.75, 0, -0.7];
// sala de aula (kitvida.salaAula): carteiras em x ±1,5/±3,4, z -3,4/-1,6/0,2 (borda interna |x| ≥ 1,08); corredor x = 0
const LIA14_P: V3 = [0.2, 0, -4.4];
const SALA: V3[] = [[-0.45, 0, 0.9], [0.5, 0, 1.15], [-0.25, 0, -1.9]];
// telhado (kitcenarios.telhadoEstrelas): lugares.telhado
const TELHADO: V3 = [-0.4, 0.75, 0.2];
// rua (kitcidade.ruaNoite): carro na faixa x ≈ 1,4; máquinas em x -2,9 / z -6
const LIA_R: V3 = [0.35, 0, 0.5];
const theoRua = (t: number): V3 => [-0.6, 0, -3.2 + Math.min(3.6, anda(t, 1.4))];

// momentos (relativos à cena)
const LINHA_PULA = 10.94 - 8.64; // "andava": a linha de giz escorrega pra longe
const BASTA = 33.32 - 31.0; // "Mas o efeito...": o sorriso cai, as garotas voltam
const CHORA = 40.08 - 35.5;
const NAO_COSTUROU = 57.8 - 55.66, SEGUROU = 59.06 - 55.66;
const ESCREVE = 67.32 - 62.02, DELA = 69.16 - 62.02;
const NEVER = 91.65 - 86.0; // "it'll never be the cure" dentro do refrão

type Close = "fio" | "fioDesfeito" | "costura" | "celular" | "chamando" | "maos" | "caderno" | "espelho" | "lua" | "porta" | "numeros" | "giz";
type Cena = {
  a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK;
  close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir"; rosa?: boolean;
};

const lia = (seeds: number, f: (t: number) => object) => (t: number) => ({ ...vivo(seeds, t), ...f(t) });
const garota = (o: Outfit, seed: number, p: V3, entra: number, facing: -1 | 1 = 1): Ator => ({
  o, f: (t) => ({ ...vivo(seed, t), facing, expr: "grin", sinal: "brilho", sinalT: Math.min(1, Math.max(0, (t - entra) * 5)) }),
  onde: () => p, escala: (t) => { const k = pop(t, entra); return [Math.max(0.001, k), Math.max(0.001, k)]; },
});

const CENAS: Cena[] = [
  { // 1. abertura: cartão sobre a manga (close desenhado); corte para o rosto dela puxando o fio, 01:00
    a: 0, nome: "quartoNoite", close: "fio", canto: "topoDir",
    elenco: [{ o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "linha"], [3.4, "olhaBaixo"]]), maos: "peito", headTilt: t > 3.4 ? 6 : 0 })), onde: () => LIA_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_Q, 0.15), empurra: 0.06 }])(t),
  },
  { // 2. aos 14: as colegas brilhando em primeiro plano, ela pequena lá no fundo; close dela se encolhendo
    a: T(4.40), nome: "salaAula", trans: "folha", canto: "topoEsq",
    elenco: [
      { o: LIA14, f: lia(5, (t) => ({ expr: ex(t, [[0, "olhaLado"], [1.94, "envergonhado"]]), maos: "peito", look: -1, encolher: t > 1.94 ? 0.5 * estalo(t, 1.94, 0.12, 0.05) : 0 })), onde: () => LIA14_P,
        escala: (t) => amassaEstica(t, [{ t: 1.94, tipo: "amassa", forca: 0.1 }]) },
      ...SALA.map((p, k): Ator => ({ o: [PERF1, PERF2, PERF3][k], f: (t) => ({ ...vivo(70 + k, t), facing: (k % 2 ? -1 : 1) as -1 | 1, expr: (["feliz", "grin", "piscadinha"] as Expr[])[k], maos: (["paz", "peito", "acenar"] as const)[k], sinal: "brilho", sinalT: 1 }), onde: () => p })),
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.1, 1.35, 3.8], look: [0.05, 1.0, -2.2], fov: 46 }, empurra: 0.04 }, { t0: 1.94, cam: closeDe(LIA14_P, -0.1), empurra: 0.07 }])(t),
  },
  { // 3. a linha de chegada: ela anda até a linha de giz; a linha escorrega pra longe (impacto); ela para, emburrada
    a: T(8.64), nome: "salaAula", close: "giz", canto: "topoDir",
    elenco: [{ o: LIA14, f: lia(5, (t) => ({ expr: ex(t, [[0, "determined"], [LINHA_PULA, "olhosGrandes"], [3.1, "emburrado"]]), mode: t < 2.4 && t > 0.3 ? "anda" : undefined, phase: passo(t - 0.3, 0.9), maos: t > 3.1 ? "peito" : undefined })),
      onde: () => [0, 0, 0], escala: (t) => amassaEstica(t, [{ t: 2.4, tipo: "pousa", forca: 0.1 }, { t: LINHA_PULA, tipo: "estica", forca: 0.12 }]),
      inclina: (t) => (t > LINHA_PULA && t < 3.1 ? 0.07 * estalo(t, LINHA_PULA, 0.1, 0.04) : 0) }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.1, 0.75, 0.6], look: [0, 0.45, -3.4], fov: 46 }, empurra: 0.05 }, { t0: 3.1, cam: closeDe([0, 0, liaZ(3.1)], -0.1), empurra: 0.07 }])(t),
  },
  { // 4. aos 20: ela no espelho (quadro dentro do quadro), as garotas perfeitas atrás dela
    a: T(12.74), nome: "quartoNoite", trans: "folha", close: "espelho", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "pensativo"], [2.1, "olhaBaixo"]]), maos: t > 2.1 ? "rosto" : "peito" })), onde: () => LIA_Q },
      garota(PERF_Q1, 67, PQ1, 0.6, 1), garota(PERF_Q2, 11, PQ2, 1.2, -1),
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.3, 0, -0.9], 3.0, 0.1, 44), empurra: 0.05 }])(t),
  },
  { // 5. sozinha como na lua: no telhado, a lua enorme atrás; close; de novo o aberto
    a: T(16.86), nome: "telhadoEstrelas", trans: "pincel", cor: "#0a0e2a", close: "lua", canto: "topoDir",
    elenco: [{ o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "olhaBaixo"], [1.4, "marejado"]]), maos: "peito", vento: 0.4 * Math.sin(t * 1.3), blink: t > 1.4 && t < 2.8 ? false : undefined })), onde: () => TELHADO }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.1, 1.3, 4.6], look: [-0.4, 2.0, 0.2], fov: 48 }, empurra: 0.04 }, { t0: 1.4, cam: closeDe(TELHADO, 0.1), empurra: 0.06 }, { t0: 2.76, cam: { pos: [0.1, 1.3, 4.6], look: [-0.4, 2.0, 0.2], fov: 48 }, empurra: 0.03 }])(t),
  },
  { // 6. o antídoto: o Theo chega pela rua com uma flor; a luz fica rosa; ela sorri pela primeira vez
    a: T(21.02), nome: "ruaNoite", trans: "pincel", cor: "#2a1a3a", canto: "topoEsq", rosa: true,
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: 1, expr: ex(t, [[0, "smile_closed"], [1.4, "feliz"]]), mode: anda(t, 1.4) < 3.6 ? "anda" : undefined, phase: passo(t, 1.4), give: t > 1.6 ? 1 : undefined, gift: "flower" }), onde: (t) => theoRua(t) },
      { o: LIA, f: lia(5, (t) => ({ facing: -1, expr: ex(t, [[0, "olhaLado"], [1.36, "surprised"], [2.08, "love"]]), maos: t < 2.08 ? "peito" : "rosto", sinal: t > 2.08 ? "coracao" : undefined, sinalT: Math.min(1, (t - 2.08) * 5) })), onde: () => LIA_R,
        escala: (t) => amassaEstica(t, [{ t: 2.08, tipo: "estica", forca: 0.12 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([-0.1, 0, 0.2], 4.0, 0.2, 46), empurra: 0.04 }, { t0: 2.08, cam: closeDe(LIA_R, 0.1), empurra: 0.07 }])(t),
  },
  { // 7. o remédio: o celular na ligação (close desenhado); depois ela quase dormindo, feliz, a luz rosa
    a: T(24.84), nome: "quartoRosa", trans: "pincel", cor: "#e8a0c0", close: "celular", canto: "topoDir",
    elenco: [{ o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "feliz"], [4.2, "sleepy"]]), prop: "phone", headTilt: t > 4.2 ? 8 : 0, sinal: t > 4.6 ? "zzz" : undefined, sinalT: Math.min(1, (t - 4.6) * 4) })), onde: () => LIA_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_Q, 0.1), empurra: 0.05 }, { t0: 4.24, cam: closeDe(LIA_Q, -0.1), empurra: 0.06 }])(t),
  },
  { // 8. o efeito passa: o sorriso cai num estalo; as garotas voltam atrás dela (a luz volta a ser fria)
    a: T(31.0), nome: "quartoNoite", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "feliz"], [BASTA, "linha"], [3.6, "olhaLado"]]), maos: "peito", look: t > 3.6 ? 1 : 0 })), onde: () => LIA_Q,
        escala: (t) => amassaEstica(t, [{ t: BASTA, tipo: "amassa", forca: 0.12 }]) },
      garota(PERF_Q1, 67, PQ1, BASTA + 0.4, 1), garota(PERF_Q2, 11, PQ2, BASTA + 0.8, -1),
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_Q, 0.1), empurra: 0.05 }, { t0: BASTA + 0.4, cam: doisDe([0.3, 0, -0.9], 3.0, 0.1, 44), empurra: 0.05, treme: 0.1 }])(t),
  },
  { // 9. o jogo: ela conta nos dedos (números saltando); os olhos enchem; choro de anime (fundo "nuvem")
    a: T(35.5), nome: "quartoNoite", close: "numeros", canto: "topoDir",
    elenco: [{ o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "pensativo"], [2.2, "marejado"], [CHORA, "chorando"]]), maos: t < CHORA ? (Math.floor(t * 1.6) % 2 ? "paz" : "acenar") : "rosto",
        blink: t > 2.2 ? false : undefined, headTilt: t > CHORA ? -5 : 0, encolher: t > CHORA ? 0.3 + 0.4 * soluco(t, 1) : 0 })), onde: () => LIA_Q,
      escala: (t) => { const s = t > CHORA ? soluco(t, 0.05) : 0; return [1 + s, 1 - s]; } }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_Q, 0.1), empurra: 0.05 }, { t0: CHORA, cam: closeDe(LIA_Q, -0.12), empurra: 0.08, treme: 0.12 }])(t),
  },
  { // 10. ela põe uma música no fone (banner desce)
    a: T(41.34), nome: "quartoNoite", canto: "topoEsq",
    elenco: [{ o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "chorando"], [2.0, "marejado"]]), maos: "orelha", blink: false, sinal: t > 2.74 ? "nota" : undefined, sinalT: Math.min(1, (t - 2.74) * 5) })), onde: () => LIA_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_Q, 0.15), empurra: 0.07 }])(t),
  },
  { // 11. refrão sozinho: o Theo abraça a Lia, mas as garotas perfeitas pulam de volta atrás deles; o fio continua saindo
    a: SPLIT, nome: "quartoNoite", canto: "topoDir",
    elenco: [
      { o: LIA, f: lia(5, (t) => ({ facing: 1, expr: ex(t, [[0, "marejado"], [3.0, "olhaLado"], [NEVER, "chorando"]]), maos: "peito", blink: t > NEVER ? false : undefined })), onde: () => LIA_Q,
        escala: (t) => amassaEstica(t, [{ t: NEVER, tipo: "amassa", forca: 0.1 }]) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "smile_closed"], [NEVER, "worried"]]), hug: -1 }), onde: () => THEO_ABRACO },
      garota(PERF_Q1, 67, PQ1, 3.0, 1), garota(PERF_Q2, 11, [1.45, 0, 0.45], 3.6, -1),
    ],
    cam: (t) => cortes([
      { t0: 0, cam: doisDe([0.45, 0, -0.6], 3.0, 0.1, 42), empurra: 0.04 },
      { t0: 1.6, cam: closeDe(LIA_Q, 0.1), empurra: 0.06 },
      { t0: 3.0, cam: doisDe([0.55, 0, -0.5], 4.0, -0.2, 48), empurra: 0.04, treme: 0.15 },
      { t0: NEVER, cam: closeDe(LIA_Q, -0.1), empurra: 0.09, treme: 0.2 },
      { t0: NEVER + 2.2, cam: doisDe([0.45, 0, -0.6], 3.4, 0.1, 44), empurra: 0.03 },
    ])(t),
  },
  { // 12. fato: o amor de alguém não conserta você — ela sozinha, o celular chamando "Theo" sem ela atender
    a: T(46.18), nome: "quartoNoite", trans: "pincel", cor: "#14143a", close: "chamando", canto: "topoEsq",
    elenco: [{ o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "pensativo"], [1.9, "olhaBaixo"]]), maos: "peito" })), onde: () => LIA_Q }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.2, 0, -0.5], 3.4, 0.2, 46), empurra: 0.04 }, { t0: 1.9, cam: closeDe(LIA_Q, 0.1), empurra: 0.06 }])(t),
  },
  { // 13. o suéter quase desfeito (close da manga); o Theo chega pela porta (quadro dentro do quadro), olhos arregalados
    a: T(52.2), nome: "quartoNoite", close: "fioDesfeito", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "neutral"], [1.64, "olhosGrandes"], [2.7, "worried"]]), maos: t > 1.64 ? "peito" : "bolso" }), onde: () => THEO_Q,
        escala: (t) => amassaEstica(t, [{ t: 1.64, tipo: "estica", forca: 0.14 }]), inclina: (t) => (t > 1.64 && t < 2.7 ? -0.06 * estalo(t, 1.64, 0.1, 0.04) : 0) },
      { o: LIA, f: lia(5, (t) => ({ expr: "olhaBaixo", maos: "peito" })), onde: () => LIA_Q },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.05 }, { t0: 1.64, cam: closeDe(THEO_Q, -0.1), empurra: 0.09, treme: 0.15 }])(t),
  },
  { // 14. "me costura": ela estende a agulha; ele não costura ("?"); segura a linha e deixa a agulha na mão dela
    a: T(55.66), nome: "quartoAbajur", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia(5, (t) => ({ facing: 1, expr: ex(t, [[0, "marejado"], [NAO_COSTUROU, "surprised"], [2.9, "olhaBaixo"]]), reach: t > 0.5 && t < NAO_COSTUROU ? 1 : undefined, maos: t >= NAO_COSTUROU ? "peito" : undefined, blink: t < NAO_COSTUROU ? false : undefined })), onde: () => LIA_Q,
        escala: (t) => amassaEstica(t, [{ t: 0.5, tipo: "estica", forca: 0.08 }, { t: NAO_COSTUROU, tipo: "amassa", forca: 0.1 }]) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "worried"], [NAO_COSTUROU, "smile_closed"]]), maos: "segurar" }), onde: () => THEO_Q },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_Q, 0.1), empurra: 0.06 }, { t0: NAO_COSTUROU, cam: closeDe(LIA_Q, -0.1), empurra: 0.08, treme: 0.1 }, { t0: 2.9, cam: doisDe([0.65, 0, -0.4], 3.2, 0, 44), empurra: 0.04 }])(t),
  },
  { // 15. o caderno da gaveta: o nome de cada garota do passado dele; a última página: "Lia" (impacto); close dela decidida
    a: T(62.02), nome: "quartoAbajur", close: "caderno", canto: "topoDir",
    elenco: [{ o: LIA, f: lia(5, (t) => ({ expr: ex(t, [[0, "marejado"], [DELA + 0.4, "determined"]]), maos: "peito" })), onde: () => LIA_Q,
      escala: (t) => amassaEstica(t, [{ t: DELA + 0.5, tipo: "estica", forca: 0.1 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_Q, 0.1), empurra: 0.06 }])(t),
  },
  { // 16. uma da manhã de novo: ela costura a manga (close); os dois de pé, ele segurando a linha (de mãos dadas)
    a: T(70.26), nome: "quartoAbajur", close: "costura", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia(5, (t) => ({ facing: 1, expr: ex(t, [[0, "smile_closed"], [5.6, "feliz"]]), reach: 1 })), onde: () => LIA_Q },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: "smile_closed", reach: -1 }), onde: () => THEO_Q },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.65, 0, -0.4], 3.4, 0.1, 44), empurra: 0.06 }])(t),
  },
];
/** a Lia de 14 andando até a linha (z no tempo) */
function liaZ(t: number) { return -4.6 + anda(Math.min(t, 2.4) - 0.3, 0.9); }
CENAS[2].elenco[0].onde = (t) => [0, 0, liaZ(t)];
/** a linha de giz (z no chão) */
const gizZ = (t: number) => (t < LINHA_PULA ? -2.9 : -2.9 + 1.9 * Math.min(1, estalo(t, LINHA_PULA, 0.12, 0.03)));

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const EFEITOS = {
  impactos: [
    { s: T(8.64) + LINHA_PULA, x: 540, y: 1250, cor: "#ffffff" }, { s: SPLIT + NEVER, x: 540, y: 900, cor: "#ff6a8a" },
    { s: T(52.2) + 1.64, x: 540, y: 850, cor: "#ffe0a0" }, { s: T(62.02) + DELA, x: 540, y: 1000, cor: "#ffd84a" },
  ],
  fundos: [{ de: T(40.08), ate: T(41.3), simbolo: "nuvem" as const, cor: "#6a7ab0" }, { de: T(57.8), ate: T(58.95), simbolo: "?" as const, cor: "#f0a05a" }],
  tremores: [{ de: T(8.64) + LINHA_PULA, ate: T(8.64) + LINHA_PULA + 0.25, forca: 9 }, { de: SPLIT + NEVER, ate: SPLIT + NEVER + 0.3, forca: 11 },
    { de: T(52.2) + 1.64, ate: T(52.2) + 1.9, forca: 9 }, { de: T(62.02) + DELA, ate: T(62.02) + DELA + 0.3, forca: 10 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
const T_MUSICA = T(42.4), T_FIM = nt(FIM_NARRACAO) + 0.3;

// ---------------- closes desenhados ----------------
const INK = "#1c1220", LILAS = "#a890d0", LILAS_ESC = "#8a72b8", PELE = "#f6d6bc";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const tremeLapis = (t: number) => Math.floor(t * 10) % 3; // traço "fervendo" a cada 3 quadros
/** fundo do quarto à noite com chuva (ou dourado do abajur) */
const fundoQuarto = (g: CanvasRenderingContext2D, t: number, quente: boolean) => {
  const f = g.createRadialGradient(540, 760, 80, 540, 900, 1200);
  f.addColorStop(0, quente ? "#7a5a3a" : "#3a3a7a"); f.addColorStop(1, quente ? "#1e140c" : "#0a0a20"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
  if (!quente) { g.strokeStyle = "rgba(170,190,255,.22)"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = (i * 97 + t * 60) % 1100, y = ((i * 211) + t * 900) % 2000 - 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 70); g.stroke(); } }
  else { for (let i = 0; i < 30; i++) { const x = (i * 131) % 1080, y = (1900 - ((i * 173 + t * 40) % 1900)); g.fillStyle = "rgba(255,220,150,.35)"; g.beginPath(); g.arc(x, y, 3 + (i % 3), 0, 7); g.fill(); } }
};
/** a manga de tricô com o fio: desfeito 0..1 = quanto já abriu; costura 0..1 = quanto já foi costurado de volta */
const Manga: React.FC<{ t: number; desfeito: number; costura: number; quente: boolean; puxa: boolean }> = ({ t, desfeito, costura, quente, puxa }) => {
  const k = tremeLapis(t);
  const el = useCanvas((g) => {
    fundoQuarto(g, t, quente);
    g.lineJoin = "round"; g.lineCap = "round";
    // o braço dela atravessando a tela, a manga lilás de tricô até o punho (o punho vai sumindo com o desfeito)
    const fim = 700 - 260 * desfeito; // x onde a manga termina
    g.fillStyle = LILAS; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.beginPath(); g.moveTo(-40, 760); g.lineTo(fim, 860); g.lineTo(fim + 20, 1220); g.lineTo(-40, 1330); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = LILAS_ESC; g.beginPath(); g.moveTo(fim - 60, 852); g.lineTo(fim, 860); g.lineTo(fim + 20, 1220); g.lineTo(fim - 40, 1228); g.closePath(); g.fill(); g.stroke(); // punho canelado
    // pontos do tricô (Vs)
    g.strokeStyle = LILAS_ESC; g.lineWidth = 5;
    for (let x = 10; x < fim - 30; x += 46) for (let y = 870; y < 1200; y += 44) { const yy = y + (x / 700) * 40; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 14, yy + 18); g.lineTo(x + 28, yy); g.stroke(); }
    // a parte desfeita: fios ondulados soltos saindo da beira
    if (desfeito > 0.05) {
      g.strokeStyle = LILAS; g.lineWidth = 7;
      for (let i = 0; i < 6 * desfeito + 1; i++) { const y0 = 920 + i * 42; g.beginPath(); g.moveTo(fim, y0); for (let s = 0; s < 6; s++) g.quadraticCurveTo(fim + 30 + s * 40, y0 + (s % 2 ? 30 : -30) + Math.sin(t * 3 + i) * 6, fim + 50 + s * 40, y0 + 10 * s); g.stroke(); }
    }
    // a costura de volta (pontos escuros atravessando a beira)
    if (costura > 0) { g.strokeStyle = "#3a2a5a"; g.lineWidth = 8; const n = Math.floor(8 * costura); for (let i = 0; i < n; i++) { const y = 920 + i * 34; g.beginPath(); g.moveTo(fim - 50, y); g.lineTo(fim + 10, y + 22); g.stroke(); } }
    // a mão dela saindo da manga
    g.fillStyle = PELE; g.strokeStyle = INK; g.lineWidth = 11 + k;
    g.beginPath(); g.ellipse(fim + 100, 1050, 120, 135, -0.2, 0, 7); g.fill(); g.stroke();
    for (let d = 0; d < 4; d++) { g.beginPath(); g.ellipse(fim + 200, 960 + d * 52, 46, 24, 0.1, 0, 7); g.fill(); g.stroke(); } // dedos
    // o fio: da beira da manga até os dedos da outra mão (puxando) ou até a agulha (costura)
    const px = puxa ? 860 + 40 * Math.sin(t * 2.2) : 840, py = 620 + (puxa ? 30 * Math.sin(t * 2.2) : 0);
    g.strokeStyle = LILAS; g.lineWidth = 8; g.beginPath(); g.moveTo(fim - 10, 930); g.bezierCurveTo(fim + 120, 760, px - 120, py + 160, px, py); g.stroke();
    // o outro braço (manga lilás vindo da direita) e a mão pinçando o fio com dois dedos (ou segurando a agulha)
    g.fillStyle = LILAS; g.strokeStyle = INK; g.lineWidth = 12 + k;
    g.beginPath(); g.moveTo(1140, py - 260); g.lineTo(px + 120, py - 110); g.lineTo(px + 150, py + 40); g.lineTo(1140, py - 60); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = PELE; g.lineWidth = 11;
    g.beginPath(); g.ellipse(px + 75, py - 40, 95, 80, 0.4, 0, 7); g.fill(); g.stroke(); // mão
    g.beginPath(); g.ellipse(px + 5, py - 20, 48, 26, 0.5, 0, 7); g.fill(); g.stroke(); // indicador
    g.beginPath(); g.ellipse(px + 15, py + 22, 44, 24, -0.3, 0, 7); g.fill(); g.stroke(); // polegar
    if (!puxa) { g.strokeStyle = "#d8dce8"; g.lineWidth = 9; g.beginPath(); g.moveTo(px - 20, py + 20); g.lineTo(px - 150, py + 160); g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
  }, [t, desfeito, costura, quente, puxa]);
  return <AbsoluteFill>{el}</AbsoluteFill>;
};
/** o celular na mão: ligação com o Theo (cronômetro correndo) ou o Theo chamando sem ela atender */
const Celular: React.FC<{ t: number; chamando: boolean; vis: number }> = ({ t, chamando, vis }) => {
  const k = tremeLapis(t);
  const el = useCanvas((g) => {
    fundoQuarto(g, t, false);
    if (!chamando) { g.fillStyle = "rgba(255,150,200,.18)"; g.fillRect(0, 0, 1080, 1920); }
    const tr = chamando ? Math.sin(t * 50) * 6 * (Math.floor(t * 1.5) % 2) : 0; // vibrando
    g.save(); g.translate(540 + tr, 960); g.rotate(-0.06);
    g.lineJoin = "round"; g.fillStyle = "#16161e"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.roundRect(-250, -470, 500, 940, 70); g.fill(); g.stroke();
    const tela = g.createLinearGradient(0, -430, 0, 430); tela.addColorStop(0, chamando ? "#1a2a4a" : "#5a2a5a"); tela.addColorStop(1, chamando ? "#0a1020" : "#2a1030");
    g.fillStyle = tela; g.beginPath(); g.roundRect(-222, -440, 444, 880, 50); g.fill();
    // avatar redondo com o fone azul (desenho nosso) + nome
    g.fillStyle = "#24242c"; g.beginPath(); g.arc(0, -210, 100, 0, 7); g.fill(); g.fillStyle = "#ffe4cc"; g.beginPath(); g.arc(0, -225, 58, 0, 7); g.fill();
    g.fillStyle = "#2a1e1a"; for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(i * 24, -272, 26, 0, 7); g.fill(); }
    g.strokeStyle = "#2f7de1"; g.lineWidth = 12; g.beginPath(); g.arc(0, -170, 50, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "700 64px 'Segoe UI', sans-serif"; g.fillText("Theo ♥", 0, -40);
    g.font = "500 44px 'Segoe UI', sans-serif"; g.fillStyle = "rgba(255,255,255,.8)";
    if (chamando) g.fillText("chamando...", 0, 30);
    else { const s = 2 * 3600 + 47 * 60 + 10 + Math.floor(t); g.fillText(`${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`, 0, 30); }
    // botões
    if (chamando) { for (const [x, c] of [[-120, "#e04a4a"], [120, "#3ac07a"]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x, 300, 62, 0, 7); g.fill(); } }
    else { g.fillStyle = "#e04a4a"; g.beginPath(); g.arc(0, 300, 62, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.arc(-140 + i * 140, 150, 44, 0, 7); g.fill(); } }
    g.restore();
    // a mão segurando (dedos por cima da borda)
    g.fillStyle = PELE; g.strokeStyle = INK; g.lineWidth = 11; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(295 + tr, 900 + i * 95, 52, 40, 0, 0, 7); g.fill(); g.stroke(); }
  }, [t, chamando]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** as mãos: a dele segura a linha, a agulha vai para a mão dela (dá = 0..1) */
const Maos: React.FC<{ t: number }> = ({ t }) => {
  const k = tremeLapis(t), da = Math.min(1, Math.max(0, (t - 0.5) / 1.2)), e = da * da * (3 - 2 * da);
  const el = useCanvas((g) => {
    fundoQuarto(g, t, true);
    g.lineJoin = "round"; g.lineCap = "round";
    // a mão dele (manga preta, de cima) segurando o fio esticado
    g.fillStyle = "#24242c"; g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath(); g.moveTo(1120, 300); g.lineTo(760, 520); g.lineTo(840, 660); g.lineTo(1120, 520); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = PELE; g.beginPath(); g.ellipse(700, 620, 100, 85, -0.6, 0, 7); g.fill(); g.stroke();
    // o fio lilás da dele até a manga dela (embaixo)
    g.strokeStyle = LILAS; g.lineWidth = 9; g.beginPath(); g.moveTo(650, 650); g.bezierCurveTo(520, 900, 420, 1000, 300, 1280); g.stroke();
    // a mão dela (manga lilás, de baixo), aberta
    g.fillStyle = LILAS; g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath(); g.moveTo(-40, 1700); g.lineTo(260, 1400); g.lineTo(380, 1520); g.lineTo(80, 1900); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = PELE; g.beginPath(); g.ellipse(390, 1330, 120, 100, -0.7, 0, 7); g.fill(); g.stroke();
    // a agulha passando da mão dele para a dela
    const ax = 640 + (420 - 640) * e, ay = 700 + (1250 - 700) * e;
    g.strokeStyle = "#e0e4f0"; g.lineWidth = 10; g.beginPath(); g.moveTo(ax - 60, ay - 70); g.lineTo(ax + 60, ay + 70); g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(ax + 40, ay + 45, 6 + 3 * Math.sin(t * 9), 0, 7); g.fill(); // brilho
  }, [t]);
  return <AbsoluteFill>{el}</AbsoluteFill>;
};
/** o caderno: páginas com nomes (riscados), vira para a última página e ela escreve "Lia" */
const NOMES = ["Bia", "Carol", "Duda", "Gabi", "Mari", "Nina", "Rafa", "Sofia", "Taís", "Bruna", "Lara", "Manu", "Clara"];
const Caderno: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = tremeLapis(t);
  const el = useCanvas((g) => {
    fundoQuarto(g, t, true);
    g.save(); g.translate(540, 960); g.rotate(-0.05 + 0.01 * k);
    g.lineJoin = "round"; g.fillStyle = "#3a2a4a"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.roundRect(-430, -620, 860, 1240, 24); g.fill(); g.stroke();
    const vira = Math.min(1, Math.max(0, (t - (ESCREVE - 1.0)) / 0.5)); // a página virando
    const ultima = t >= ESCREVE - 0.5;
    g.fillStyle = "#f8f4ea"; g.beginPath(); g.roundRect(-400, -590, 800, 1180, 14); g.fill(); g.lineWidth = 6; g.stroke();
    g.strokeStyle = "rgba(90,130,200,.35)"; g.lineWidth = 3; for (let y = -480; y < 560; y += 72) { g.beginPath(); g.moveTo(-370, y); g.lineTo(370, y); g.stroke(); }
    g.strokeStyle = "rgba(220,80,80,.45)"; g.beginPath(); g.moveTo(-300, -590); g.lineTo(-300, 590); g.stroke();
    g.font = "italic 700 62px 'Segoe Print', 'Comic Sans MS', cursive"; g.textAlign = "left";
    if (!ultima) {
      // os nomes vão aparecendo (o jogo dela), cada um riscado e com um tracinho de contagem
      const n = Math.min(NOMES.length, Math.floor(2 + t * 2.4));
      for (let i = 0; i < n; i++) { const y = -500 + i * 72 + 50; g.fillStyle = "#2a2a5a"; g.fillText(NOMES[i], -270, y); g.strokeStyle = "rgba(42,42,90,.8)"; g.lineWidth = 5; g.beginPath(); g.moveTo(-275, y - 18); g.lineTo(-275 + 40 * NOMES[i].length, y - 22); g.stroke(); }
      g.strokeStyle = "#2a2a5a"; g.lineWidth = 6; for (let i = 0; i < n; i++) { const x = 180 + (i % 5) * 26 + Math.floor(i / 5) * 160; g.beginPath(); g.moveTo(x, 420); g.lineTo(x + (i % 5 === 4 ? -110 : 0), i % 5 === 4 ? 480 : 500); g.stroke(); }
      if (vira > 0) { g.fillStyle = "#efe8da"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(400, -590); g.lineTo(400 - 800 * vira, -590 + 60 * Math.sin(vira * Math.PI)); g.lineTo(400 - 800 * vira, 590 - 60 * Math.sin(vira * Math.PI)); g.lineTo(400, 590); g.closePath(); g.fill(); g.stroke(); }
    } else {
      // a última página: "Lia" sendo escrita, letra por letra, com a caneta
      const p = Math.min(1, Math.max(0, (t - (ESCREVE + 0.3)) / (DELA - ESCREVE - 0.3)));
      g.font = "italic 700 190px 'Segoe Print', 'Comic Sans MS', cursive"; g.textAlign = "center";
      const txt = "Lia", w = g.measureText(txt).width;
      g.save(); g.beginPath(); g.rect(-w / 2 - 20, -200, (w + 40) * p, 300); g.clip(); g.fillStyle = "#7a3aa8"; g.fillText(txt, 0, 40); g.restore();
      if (t > DELA) { g.strokeStyle = "#e04a7a"; g.lineWidth = 10; g.beginPath(); g.ellipse(0, -20, w / 2 + 60, 150, -0.05, 0, Math.min(1, (t - DELA) / 0.4) * 7); g.stroke(); }
      const cx = -w / 2 + (w + 20) * p, cy = 20;
      g.strokeStyle = "#2a2a3a"; g.lineWidth = 22; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 180, cy - 300); g.stroke(); g.fillStyle = PELE; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.ellipse(cx + 150, cy - 230, 80, 70, 0.6, 0, 7); g.fill(); g.stroke();
    }
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** projeção 3D -> tela (para desenhar no chão do cenário) */
const proj = (cam: CamK, p: V3): [number, number] => {
  const c = new THREE.PerspectiveCamera(cam.fov, 1080 / 1920, 0.1, 100); c.position.set(...cam.pos); c.lookAt(...cam.look); c.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(c); return [((v.x + 1) / 2) * 1080, ((1 - v.y) / 2) * 1920];
};
/** a linha de chegada de giz no chão do corredor */
const Giz: React.FC<{ t: number; cam: CamK }> = ({ t, cam }) => {
  const z = gizZ(t), pts = [-0.8, -0.4, 0, 0.4, 0.8].map((x) => proj(cam, [x, 0.01, z]));
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x + (i % 2) * 3},${y + ((i * 7) % 3)}`).join(" ");
  return (<svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><path d={d} stroke="#fbfbf2" strokeWidth={14} fill="none" strokeLinecap="round" opacity={0.9} /><path d={d} stroke="#e8e4d0" strokeWidth={5} fill="none" strokeDasharray="30 18" /></svg>);
};
/** números de contagem saltando em volta da cabeça dela (o jogo) */
const Numeros: React.FC<{ t: number }> = ({ t }) => {
  const n = Math.min(9, Math.floor(t * 1.6) + 1);
  return (<AbsoluteFill>{Array.from({ length: n }, (_, i) => { const a = i * 2.1, r = 330 + (i % 3) * 40, x = 540 + Math.cos(a) * r, y = 760 + Math.sin(a) * r * 0.7; const s = Math.min(1, (t - i / 1.6) * 6); const o = t > CHORA ? Math.max(0, 1 - (t - CHORA) / 0.4) : 1;
    return <div key={i} style={{ position: "absolute", left: x - 60, top: y - 60, width: 120, textAlign: "center", font: "900 110px 'Segoe UI', sans-serif", color: "#ffd84a", WebkitTextStroke: "6px #1c1220", transform: `scale(${s})`, opacity: o }}>{i + 1}</div>; })}</AbsoluteFill>);
};
/** a lua enorme atrás dela no telhado (pintada; o céu do cenário continua visível em volta) */
const Lua: React.FC = () => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
    <defs><radialGradient id="halo"><stop offset="0.55" stopColor="#f4f0ff" stopOpacity={0.55} /><stop offset="1" stopColor="#8a90e0" stopOpacity={0} /></radialGradient></defs>
    <circle cx={700} cy={430} r={360} fill="url(#halo)" />
    <circle cx={700} cy={430} r={210} fill="#e8e6f4" opacity={0.85} />
    {[[640, 380, 40], [760, 470, 28], [690, 520, 18], [780, 360, 22]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#b8b4d8" opacity={0.7} />)}
  </svg>
);
/** quadro dentro do quadro: espelho oval (moldura dourada) ou batente da porta */
const Moldura: React.FC<{ tipo: "espelho" | "porta" }> = ({ tipo }) => tipo === "espelho" ? (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
    <defs><mask id="oval"><rect width={1080} height={1920} fill="white" /><ellipse cx={540} cy={960} rx={430} ry={640} fill="black" /></mask></defs>
    <rect width={1080} height={1920} fill="#1e1830" mask="url(#oval)" />
    <ellipse cx={540} cy={960} rx={430} ry={640} fill="none" stroke="#c89a4a" strokeWidth={40} /><ellipse cx={540} cy={960} rx={452} ry={662} fill="none" stroke="#1c1220" strokeWidth={8} />
    <path d="M300,560 L380,480 M330,640 L450,520" stroke="rgba(255,255,255,.35)" strokeWidth={10} strokeLinecap="round" />
  </svg>
) : (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, border: "110px solid #2a2038", borderTopWidth: 150, borderBottomWidth: 0, boxShadow: "inset 0 0 0 12px #1c1220" }} />
  </AbsoluteFill>
);

// ---------------- composição ----------------
export const TheCure: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("the-cure");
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
  let close: React.ReactNode = null;
  if (c.close === "fio" && t < 3.8) close = <Manga t={t} desfeito={0.1 + 0.08 * t} costura={0} quente={false} puxa />;
  if (c.close === "fioDesfeito" && t < 1.64) close = <Manga t={t} desfeito={0.85} costura={0} quente={false} puxa={false} />;
  if (c.close === "costura" && t < 3.4) close = <Manga t={t} desfeito={0.6} costura={Math.min(1, t / 3.0)} quente puxa={false} />;
  if (c.close === "celular" && t < 2.4) close = <Celular t={t} chamando={false} vis={t < 2.2 ? 1 : Math.max(0, 1 - (t - 2.2) / 0.2)} />;
  if (c.close === "chamando" && t > 3.38) close = <Celular t={t} chamando vis={Math.min(1, (t - 3.38) / 0.12)} />;
  if (c.close === "caderno" && t < DELA + 0.9) close = <Caderno t={t} vis={1} />;
  if (c.close === "giz" && t < 3.1) close = <Giz t={t} cam={c.cam(t)} />;
  if (c.close === "numeros") close = <Numeros t={t} />;
  if (c.close === "lua" && (t < 1.4 || t >= 2.76)) close = <Lua />;
  if (c.close === "espelho") close = <Moldura tipo="espelho" />;
  if (c.close === "fioDesfeito" && t >= 1.64) close = <Moldura tipo="porta" />;
  // as mãos (a agulha passando) no fim da cena 14
  if (i === 13 && t >= SEGUROU) close = <Maos t={t - SEGUROU} />;
  const rosa = c.rosa ? Math.min(1, Math.max(0, (t - 1.2) / 0.8)) : 0;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      {EFEITOS.tremores.reduce<React.ReactNode>((filho, tr) => <Tremor de={Math.round(tr.de * FPS)} ate={Math.round(tr.ate * FPS)} forca={tr.forca}>{filho}</Tremor>,
        <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
          <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt)} />
        </ThreeCanvas>)}
      {rosa > 0 && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,140,190,.35), rgba(255,190,160,.2))", mixBlendMode: "soft-light", opacity: rosa }} />}
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={0.45} seed={i} />
      {close}
      {EFEITOS.fundos.map((e, k) => <FundoEmocao key={"f" + k} de={Math.round(e.de * FPS)} ate={Math.round(e.ate * FPS)} simbolo={e.simbolo} cor={e.cor} buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />)}
      {EFEITOS.impactos.map((e, k) => <Impacto key={"i" + k} de={Math.round(e.s * FPS)} x={e.x} y={e.y} cor={e.cor} />)}
      {trans}
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="THE CURE" artista="Olivia Rodrigo" cor="#a890d0" />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "OLIVIA RODRIGO / THE CURE", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="the cure" subtitulo="Olivia Rodrigo" detalhe="you seem pretty sad for a girl so in love (2026)" imagem="the-cure/banner.png" cor="#a890d0" duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={CURE_FRAMES + 1} pergunta="" compartilhar={{ musica: "the cure", artista: "Olivia Rodrigo" }} cor="#a890d0" />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const TheCureAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = CURE_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.1), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 20, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("the-cure/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("the-cure/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("the-cure/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

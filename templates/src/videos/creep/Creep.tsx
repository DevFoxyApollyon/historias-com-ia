// "Creep" (Radiohead, 1992): fazia nove anos que o Theo guardava uma pena branca dentro do case do violão. Aos 8, no primeiro
// dia de aula, ele chorava na escada; a Lia deu a pena "pra dar sorte". Aos 17 ela era a garota que todo mundo notava e ele o
// esquisito do fundo da sala, de fone; não conseguia olhar nos olhos dela. No festival ela cantou no palco e ele ficou no
// escuro, lá no fundo. Refrão sozinho ("but I'm a creep") no teatro. Fato: o single vendeu 6 mil cópias e ficou em 78º; só
// virou sucesso quando um DJ de Israel tocou no rádio. Fim: no último dia ela vai embora pela porta e ele não vai atrás; em
// casa ele desenrola pela primeira vez a fitinha da pena: "pra você, que é especial. Lia". A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/creep/narracao.mp3 (73,8 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música toca sozinha
// CAUDA s. Música: musica.mp3 a partir de musicStart = 20,15 s (os estalos da guitarra e o "but I'm a creep" caem no buraco).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { amassaEstica, camCortes, fasePasso, Plano, soluco, ouvindo } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 38.25, PAUSE = 7.6, FIM_NARRACAO = 73.8, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const CR_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = CR_FRAMES / FPS;
const T = (n: number) => nt(n);
const PASTA = "creep", COR = "#e8c86a";

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
const PASSO = 0.35;
const passo = (t: number, vel: number, seed = 0) => fasePasso(t, vel / PASSO, 8, seed);
const anda = (t: number, vel: number, r = 0.5) => (t <= 0 ? 0 : t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));
// close de reação a 2,75 m, fov 38, olhando y 1,0 (cabeça inteira; regra 33)
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + 2.75], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
// criança: câmera a ≥ 2,8 m, y 0,9, olhando y 0,8, fov ≥ 40 (regra 33)
const closeKid = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 0.9, p[2] + 2.9], look: [p[0], p[1] + 0.8, p[2]], fov: 42 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42, y = 1.25): Plano => ({ pos: [p[0] + lado, p[1] + y, p[2] + dist], look: [p[0], p[1] + 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- elenco e lugares ----------------
const THEO = GAROTO, LIA = GAROTA;
const THEO_K: Outfit = { ...GAROTO, build: "kid" }, LIA_K: Outfit = { ...GAROTA, build: "kid" };
const LIA_MALA: Outfit = { ...GAROTA, mochila: "#7a5ad8" };
const AMIGA = EXTRAS.amiga, COLEGIAL = EXTRAS.colegial;
// quarto (kitcenarios.quarto): cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45
const THEO_Q: V3 = [0.15, 0, -0.4];
// sala de aula (kitvida.salaAula): carteiras em x ±1,5 (±0,42) e ±3,4; corredor do meio livre (|x| < 0,68)
const KID_A: V3 = [-0.4, 0, -1.0], LIAK_A: V3 = [0.4, 0, -1.0], MEIO_K: V3 = [0, 0, -1.0];
const THEO_S: V3 = [0, 0, 0.8]; // fundo da sala, no corredor da última fila (cadeiras em x ≥ 1,28; parede do fundo em z 4)
// corredor (kitcidade.corredorAzul): paredes em x ±1,9
const LIA_C: V3 = [0.2, 0, -3.0], AMIGA_C: V3 = [-0.7, 0, -3.3], COL_C: V3 = [1.0, 0, -3.3];
const THEO_C: V3 = [-1.1, 0, -0.8];
const LIA_U: V3 = [0.45, 0, -2.4], THEO_U: V3 = [-0.7, 0, -0.9];
// teatro (kitcenarios.teatro): palco y 0,9 (borda em z -2,5; ela na frente do cone do holofote, que vai até z -3,0); última fila termina em z 6,85; ele em pé no chão, atrás dela
const LIA_P: V3 = [0, 0.9, -2.95], THEO_P: V3 = [0, 0, 7.8];
// muro com poste e banco (kitcenarios.posteBanco): banco em z ≈ -1,45
const THEO_N: V3 = [0.8, 0, -0.3];

// momentos (relativos à cena)
const CASE_FIM = 3.4;
const PENA_0 = 1.44, PENA_FIM = 2.95;
const LIA_ANDA = 3.0; // corredor: ela vem andando até perto dele
const VAI = 0.25; // último dia: ela vai embora
const ABRE_0 = 0.94, FITA_0 = 2.3;
const DESENROLA = 0.25, ESCREVE = 64.96 - 63.42, FITA_FIM = 66.98 - 63.42;

type Close = "case" | "pena" | "abre" | "fita";
type Cena = { a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK; close?: Close; porta?: boolean; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir" };
const theo = (f: (t: number) => object) => (t: number) => ({ ...vivo(3, t), ...f(t) });
const lia = (f: (t: number) => object) => (t: number) => ({ ...vivo(5, t), ...f(t) });
const falaAte = (t: number, a: number, b: number) => (t > a && t < b ? 0.6 * Math.abs(Math.sin(t * 13)) : 0);

const CENAS: Cena[] = [
  { // 1. 9 anos: o case do violão aberto com a pena (close desenhado + cartão); ele olhando, pensativo
    a: 0, nome: "quartoAbajur", close: "case", canto: "topoDir",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "pensativo", maos: "peito" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.05 }])(t),
  },
  { // 2. aos 8: primeiro dia de aula, ele chorando sozinho
    a: 4.58, nome: "salaAula", trans: "folha", canto: "topoEsq",
    elenco: [{ o: THEO_K, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "marejado"], [2.74, "chorando"]]), maos: "rosto", blink: false, encolher: 0.2 * soluco(t, 1), headTilt: -6 }), onde: () => MEIO_K,
      escala: (t) => amassaEstica(t, [{ t: 2.74, tipo: "amassa", forca: 0.08 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe(MEIO_K, 3.6, 0.3, 46, 1.2), empurra: 0.05 }, { t0: 2.74, cam: closeKid(MEIO_K, 0.1), empurra: 0.07 }])(t),
  },
  { // 3. a menina dá a pena (close desenhado, impacto); "pra dar sorte" (fundo coração no rosto dele)
    a: 9.48, nome: "salaAula", canto: "topoDir",
    elenco: [
      { o: THEO_K, f: (t) => ({ ...vivo(3, t), facing: 1, expr: ex(t, [[0, "marejado"], [PENA_FIM, "olhosGrandes"], [3.6, "envergonhado"]]), maos: "peito", blink: t < PENA_FIM ? false : undefined }), onde: () => KID_A,
        escala: (t) => amassaEstica(t, [{ t: PENA_FIM, tipo: "estica", forca: 0.1 }]) },
      { o: LIA_K, f: (t) => ({ ...vivo(5, t), facing: -1, expr: ex(t, [[0, "smile"], [2.98, "feliz"]]), maos: t < PENA_FIM ? "segurar" : "acenar", fala: falaAte(t, 2.98, 3.6) }), onde: () => LIAK_A },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: doisDe([0, 0, -1.0], 3.6, 0.1, 44, 1.15), empurra: 0.05 },
      { t0: PENA_FIM, cam: closeKid(LIAK_A, 0.05), empurra: 0.06 },
      { t0: 3.6, cam: closeKid(KID_A, -0.05), empurra: 0.08 },
    ])(t),
  },
  { // 4. aos 17: a Lia rindo com as amigas no corredor
    a: 13.82, nome: "corredorAzul", trans: "pincel", cor: "#fff4dc", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "laugh"], [2.04, "feliz"]]), maos: "peito" })), onde: () => LIA_C },
      { o: AMIGA, f: (t) => ({ ...vivo(11, t), facing: 1, expr: "laugh", maos: "acenar" }), onde: () => AMIGA_C },
      { o: COLEGIAL, f: (t) => ({ ...vivo(21, t), facing: -1, expr: "feliz", maos: "bolso" }), onde: () => COL_C },
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.3, 1.5, 1.8], look: [0.1, 1.2, -4], fov: 50 }, empurra: 0.04 }, { t0: 2.04, cam: closeDe(LIA_C, 0.1), empurra: 0.06 }])(t),
  },
  { // 5. o esquisito do fundo da sala, de fone no ouvido
    a: 17.64, nome: "salaAula", trans: "folha", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ ...(t > 2.46 ? ouvindo(t - 2.46, 92, 3, 0.6) : {}), expr: ex(t, [[0, "linha"], [1.34, "olhaLado"], [2.46, "tedio"]]), maos: t > 2.46 ? "orelha" : "bolso" })), onde: () => THEO_S }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.5, 1.5, 3.7], look: [0, 1.1, -3], fov: 50 }, empurra: 0.04 }, { t0: 2.46, cam: closeDe(THEO_S, 0.1), empurra: 0.06 }])(t),
  },
  { // 6. ela passa e acena; ele desvia o olhar (fundo "gota")
    a: 21.5, nome: "corredorAzul", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia((t) => (t < LIA_ANDA * 0.5 ? { mode: "anda", phase: passo(t, 1.2, 5), expr: "feliz" } : { expr: "feliz", maos: "acenar", facing: -1 })),
        onde: (t) => [0.6, 0, -4.2 + Math.min(anda(t, 1.2), 1.4)] },
      { o: THEO, f: theo((t) => ({ facing: 1, expr: ex(t, [[0, "olhosGrandes"], [1.16, "olhaBaixo"], [2.1, "sweat"]]), maos: t > 1.16 ? "nuca" : "bolso", encolher: t > 1.16 ? 0.15 : 0 })), onde: () => THEO_C,
        escala: (t) => amassaEstica(t, [{ t: 1.16, tipo: "amassa", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [-0.2, 1.4, 2.6], look: [0.0, 1.1, -3.0], fov: 48 }, empurra: 0.05 }, { t0: 1.16, cam: closeDe(THEO_C, 0.15), empurra: 0.08, treme: 0.08 }])(t),
  },
  { // 7. pela janelinha da porta: ela leve, rindo (flutua); ele do lado de fora, segurando o choro
    a: 24.96, nome: "corredorAzul", porta: true, canto: "topoDir",
    elenco: [
      { o: LIA, f: lia((t) => ({ expr: "laugh", maos: "peito", pulo: 0.06 + 0.05 * Math.sin(t * 2.2), vento: 0.4 })), onde: () => LIA_C },
      { o: AMIGA, f: (t) => ({ ...vivo(11, t), facing: 1, expr: "feliz", maos: "bolso" }), onde: () => AMIGA_C },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_C, 0.1), empurra: 0.05 }])(t),
  },
  { // 7b. ele, do lado de fora
    a: 26.66, nome: "corredorAzul", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "marejado", maos: "peito", blink: false })), onde: () => THEO_C }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_C, -0.1), empurra: 0.07 }])(t),
  },
  { // 8. o festival: ela cantando no palco com o holofote; ele no escuro, lá no fundo
    a: 28.12, nome: "teatro", trans: "pincel", cor: "#300a10", canto: "topoDir",
    elenco: [
      { o: LIA, f: lia((t) => ({ expr: "smile_closed", maos: "peito", fala: 0.5 * Math.abs(Math.sin(t * 6)) })), onde: () => LIA_P },
      { o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "linha"], [3.16, "olhaBaixo"]]), maos: "bolso" })), onde: () => THEO_P },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: { pos: [0.2, 2.2, 2.4], look: [0, 1.9, -2.95], fov: 42 }, empurra: 0.05 },
      { t0: 1.8, cam: { pos: [0.35, 1.55, 10.6], look: [0, 1.3, -4], fov: 44 }, empurra: 0.04 },
      { t0: 3.16, cam: closeDe(THEO_P, 0.1), empurra: 0.06 },
    ])(t),
  },
  { // 9. no fone dele, só tocava uma música (banner desce)
    a: 33.64, nome: "teatro", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ ...(t > 0.6 ? ouvindo(t - 0.6, 92, 3, 0.7) : {}), expr: ex(t, [[0, "olhaBaixo"], [1.2, "sleepy"]]), maos: t > 0.6 ? "orelha" : "bolso", sinal: t > 1.2 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.2) * 5) })), onde: () => THEO_P }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_P, -0.1), empurra: 0.06 }])(t),
  },
  { // 10. refrão sozinho: os três estalos da guitarra (impacto); ela no holofote / ele no escuro / ela olha pro fundo e ele se encolhe
    a: SPLIT, nome: "teatro", canto: "topoDir",
    elenco: [
      { o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "smile_closed"], [4.2, "olhaLado"]]), maos: t < 4.2 ? "peito" : "bolso", fala: t < 4.2 ? 0.55 * Math.abs(Math.sin(t * 6)) : 0, vento: 0.3 })), onde: () => LIA_P },
      { o: THEO, f: theo((t) => ({ ...ouvindo(t, 92, 3, t < 5.4 ? 0.8 : 0.2), expr: ex(t, [[0, "marejado"], [5.4, "olhaBaixo"]]), maos: "orelha", encolher: t > 5.4 ? 0.25 : 0 })), onde: () => THEO_P,
        escala: (t) => amassaEstica(t, [{ t: 5.4, tipo: "amassa", forca: 0.12 }]) },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: { pos: [0.3, 2.0, 1.2], look: [0, 1.85, -2.95], fov: 38 }, empurra: 0.06, treme: 0.15 },
      { t0: 2.1, cam: closeDe(THEO_P, -0.12), empurra: 0.07 },
      { t0: 4.2, cam: closeDe(LIA_P, 0.08), empurra: 0.08 },
      { t0: 5.4, cam: closeDe(THEO_P, 0.1), empurra: 0.1, treme: 0.1 },
    ])(t),
  },
  { // 11. fato: 6 mil cópias, 78º lugar; um DJ de Israel. Ele sozinho no muro com o poste, depois do show
    a: T(38.46), nome: "posteBanco", trans: "folha", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "pensativo"], [5.0, "linha"], [9.48, "olhaBaixo"], [11.0, "smile_closed"]]), maos: t > 9.48 ? "peito" : "bolso" })), onde: () => THEO_N,
      escala: (t) => amassaEstica(t, [{ t: 9.48, tipo: "amassa", forca: 0.07 }]) }],
    cam: (t) => cortes([
      { t0: 0, cam: { pos: [0.4, 1.5, 4.0], look: [0.3, 1.3, -2], fov: 48 }, empurra: 0.04 },
      { t0: 3.0, cam: closeDe(THEO_N, 0.1), empurra: 0.05 },
      { t0: 6.2, cam: doisDe(THEO_N, 3.2, -0.4, 44), empurra: 0.04 },
      { t0: 9.48, cam: closeDe(THEO_N, -0.1), empurra: 0.07 },
    ])(t),
  },
  { // 12. último dia de aula: ela com a mochila, segurando o choro; ele de longe
    a: T(51.0), nome: "corredorAzul", trans: "pincel", cor: "#1a2040", canto: "topoDir",
    elenco: [
      { o: LIA_MALA, f: lia((t) => ({ facing: -1, expr: ex(t, [[0, "smile"], [1.56, "marejado"]]), maos: "peito", blink: t > 1.56 ? false : undefined })), onde: () => LIA_U },
      { o: THEO, f: theo(() => ({ facing: 1, expr: "linha", maos: "bolso" })), onde: () => THEO_U },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([-0.1, 0, -1.6], 3.6, 0.2, 46), empurra: 0.05 }, { t0: 1.56, cam: closeDe(LIA_U, 0.1), empurra: 0.06 }])(t),
  },
  { // 13. ela vai embora pela porta (de costas, câmera recuando); ele não vai atrás
    a: T(54.32), nome: "corredorAzul", canto: "topoEsq",
    elenco: [
      { o: LIA_MALA, f: lia((t) => (t < VAI ? { expr: "marejado", maos: "peito" } : { back: true, mode: "anda", phase: passo(t - VAI, 1.3, 5) })), onde: (t) => [LIA_U[0], 0, LIA_U[2] - anda(t - VAI, 1.3)] },
      { o: THEO, f: theo((t) => ({ facing: 1, expr: ex(t, [[0, "linha"], [1.86, "olhaBaixo"]]), maos: "bolso" })), onde: () => THEO_U },
    ],
    cam: (t) => (t < 1.86
      ? ({ pos: [0.25, 1.5, 2.4 + anda(t - VAI, 1.3) * 0.12], look: [0.45, 1.2, -8], fov: 46 } as CamK)
      : cortes([{ t0: 1.86, cam: closeDe(THEO_U, 0.1), empurra: 0.07 }])(t)),
  },
  { // 14. em casa: ele abre o case; a pena com a fitinha enrolada (closes desenhados)
    a: T(57.58), nome: "quartoAbajur", trans: "pincel", cor: "#2a1e3a", close: "abre", canto: "topoDir",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "olhaBaixo", maos: "segurar" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.05 }])(t),
  },
  { // 15. a fitinha desenrola (impacto): "pra você, que é especial. Lia." O rosto dele
    a: T(63.42), nome: "quartoAbajur", close: "fita", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhosGrandes"], [FITA_FIM + 0.6, "chorando"]]), maos: "peito", blink: false, encolher: t > FITA_FIM + 0.6 ? 0.2 * soluco(t, 1) : 0 })), onde: () => THEO_Q,
      escala: (t) => amassaEstica(t, [{ t: FITA_FIM, tipo: "estica", forca: 0.12 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.05 }, { t0: FITA_FIM, cam: closeDe(THEO_Q, -0.05), empurra: 0.1, treme: 0.1 }])(t),
  },
  { // 16. nove anos querendo ser especial pra ela; nunca soube que já era. Ele segura a pena no peito, chorando
    a: T(67.92), nome: "quartoAbajur", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "chorando"], [3.3, "smile_closed"]]), maos: t < 3.3 ? "rosto" : "peito", blink: false, encolher: 0.18 * soluco(t, t < 3.3 ? 1 : 0.4) })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe(THEO_Q, 3.0, 0.4, 44, 1.3), empurra: 0.05 }, { t0: 3.3, cam: closeDe(THEO_Q, -0.1), empurra: 0.07 }])(t),
  },
];

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const EFEITOS = {
  impactos: [
    { s: 0.15, x: 540, y: 900, cor: "#ffffff" }, { s: 9.48 + PENA_0 + 0.05, x: 540, y: 950, cor: "#fff4c8" },
    { s: SPLIT + 0.05, x: 540, y: 900, cor: COR }, { s: T(63.42) + DESENROLA, x: 540, y: 950, cor: "#ffd0d8" },
  ],
  fundos: [{ de: 9.48 + 3.7, ate: 13.8, simbolo: "coracao" as const, cor: "#f08aa8" }, { de: 21.5 + 2.1, ate: 21.5 + 3.3, simbolo: "gota" as const, cor: "#4a5a9a" }],
  tremores: [{ de: 0.15, ate: 0.4, forca: 6 }, { de: SPLIT, ate: SPLIT + 0.3, forca: 9 }, { de: SPLIT + 0.9, ate: SPLIT + 1.1, forca: 7 }, { de: SPLIT + 1.6, ate: SPLIT + 1.8, forca: 7 },
    { de: T(63.42) + DESENROLA, ate: T(63.42) + DESENROLA + 0.25, forca: 7 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
const T_MUSICA = 36.4, T_FIM = nt(FIM_NARRACAO) + 0.2;

// ---------------- closes desenhados ----------------
const INK = "#1c1220", PELE = "#f8dcc4";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const KID_FONT = "'Segoe Print', 'Ink Free', 'Comic Sans MS', cursive";
/** a pena branca (ponta para cima); `fita` = fitinha rosa enrolada no cabo */
const desenhaPena = (g: CanvasRenderingContext2D, t: number, cx: number, cy: number, s: number, rot: number, fita: boolean) => {
  const k = ferve(t);
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(s, s); g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = "#fbfaf6"; g.strokeStyle = INK; g.lineWidth = 12 + k;
  g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(-150, 120, -170, -200, 0, -380); g.bezierCurveTo(150, -220, 140, 100, 0, 300); g.closePath(); g.fill(); g.stroke();
  // fendas nas barbas
  g.strokeStyle = INK; g.lineWidth = 8;
  for (const [x0, y0, x1, y1] of [[-120, -60, -60, -40], [110, 40, 55, 50], [-95, 120, -40, 130]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.strokeStyle = "rgba(160,170,200,.55)"; g.lineWidth = 5;
  for (let i = 0; i < 9; i++) { const y = -300 + i * 62; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, y + 20); g.lineTo(sd * (70 + 30 * Math.sin(i)), y - 20); g.stroke(); } }
  g.strokeStyle = "#c8b48a"; g.lineWidth = 12; g.beginPath(); g.moveTo(0, -360); g.lineTo(0, 470); g.stroke(); // cabo
  g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 300); g.lineTo(-6, 470); g.stroke();
  if (fita) { g.fillStyle = "#f07a9a"; g.strokeStyle = INK; g.lineWidth = 8; for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(-34, 340 + i * 30, 68, 26, 8); g.fill(); g.stroke(); } }
  g.restore();
};
/** o case do violão aberto, veludo vermelho, a pena dentro */
const desenhaCase = (g: CanvasRenderingContext2D, t: number, cx: number, cy: number, s: number, pena: boolean, fita: boolean) => {
  const k = ferve(t);
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineJoin = "round"; g.strokeStyle = INK;
  const corpo = (r: number) => { g.beginPath(); g.ellipse(0, 330, 330 * r, 300 * r, 0, 0, 7); g.moveTo(240 * r, -60); g.ellipse(0, -60, 240 * r, 210 * r, 0, 0, 7); g.rect(-70 * r, -620, 140 * r, 420); };
  g.save(); g.translate(-60, -90); g.rotate(-0.06); g.fillStyle = "#2e2836"; g.lineWidth = 14 + k; corpo(1.12); g.fill(); g.stroke(); // tampa aberta atrás
  g.fillStyle = "#4a3a5a"; corpo(0.98); g.fill(); g.restore();
  g.fillStyle = "#1e1a22"; g.lineWidth = 16 + k; corpo(1.12); g.fill(); g.stroke();
  g.strokeStyle = "#c8a85a"; g.lineWidth = 6; g.setLineDash([14, 14]); corpo(1.06); g.stroke(); g.setLineDash([]); g.strokeStyle = INK; // zíper
  g.fillStyle = "#9a1e34"; g.lineWidth = 8; corpo(1.0); g.fill();
  g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.ellipse(-90, 300, 120, 200, -0.3, 0, 7); g.fill();
  g.fillStyle = "#7a1428"; g.beginPath(); g.roundRect(80, 60, 150, 110, 16); g.fill(); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); // compartimento
  for (const y of [-500, -250, 120, 520]) { g.fillStyle = "#c8a85a"; g.beginPath(); g.arc(y > 0 ? 330 : 150, y, 16, 0, 7); g.fill(); g.stroke(); }
  if (pena) desenhaPena(g, t, -30, 220, 0.72, 0.35, fita);
  g.restore();
};
const fundoQuarto = (g: CanvasRenderingContext2D) => {
  const f = g.createRadialGradient(560, 900, 80, 560, 900, 1200); f.addColorStop(0, "#6a4a5a"); f.addColorStop(1, "#1a1222"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "rgba(255,210,140,.18)"; g.beginPath(); g.arc(880, 260, 420, 0, 7); g.fill(); // abajur
};
const CaseAberto: React.FC<{ t: number; vis: number; fita?: boolean }> = ({ t, vis, fita = true }) => {
  const el = useCanvas((g) => { fundoQuarto(g); desenhaCase(g, t, 540, 1020, 1.05 + 0.02 * t, true, fita); }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** aos 8: a mãozinha da menina estende a pena; a dele, molhada de choro, vai pegar */
const PenaDada: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#fff0c8"); f.addColorStop(1, "#f0b870"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 157) % 1080, (i * 263 + t * 30) % 1920, 6 + (i % 3) * 3, 0, 7); g.fill(); }
    const u = Math.min(1, t / 0.18), x = 640 - (1 - u) * 260;
    // a mão dela (direita da tela), com a manga rosa
    g.fillStyle = "#d65a7a"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(x + 140, 1180, 420, 170, 60); g.fill(); g.stroke();
    desenhaPena(g, t, x - 10, 980, 0.95, -0.5, true);
    g.fillStyle = PELE; g.beginPath(); g.ellipse(x + 120, 1260, 110, 95, 0, 0, 7); g.fill(); g.stroke();
    // a mão dele (esquerda), vindo pegar
    const v = Math.min(1, Math.max(0, (t - 0.6) / 0.3));
    g.fillStyle = "#1a1a22"; g.beginPath(); g.roundRect(-200 + v * 60, 1430, 420, 170, 60); g.fill(); g.stroke();
    g.fillStyle = PELE; g.beginPath(); g.ellipse(250 + v * 60, 1500, 100, 85, 0, 0, 7); g.fill(); g.stroke();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** a fitinha da pena desenrolando, em estalo; a frase de criança escrita aos poucos */
const Fitinha: React.FC<{ t: number; vis: number; abre: number; escrito: number }> = ({ t, vis, abre, escrito }) => {
  const el = useCanvas((g) => {
    fundoQuarto(g);
    desenhaPena(g, t, 540, 520, 0.62, 0.15, abre <= 0);
    if (abre > 0) {
      const h = 1050 * Math.min(1, abre), k = ferve(t);
      g.save(); g.translate(540, 760); g.rotate(-0.04);
      g.fillStyle = "#f6a0b6"; g.strokeStyle = INK; g.lineWidth = 12 + k; g.beginPath(); g.moveTo(-230, 0); g.lineTo(230, 0); g.lineTo(240, h); g.lineTo(190, h - 40); g.lineTo(140, h); g.lineTo(-240, h); g.closePath(); g.fill(); g.stroke();
      const linhas = ["PRA VOCÊ,", "QUE É", "ESPECIAL."]; let resto = Math.round(escrito * linhas.join("").length);
      g.fillStyle = "#3a2a6a"; g.font = `800 74px ${KID_FONT}`; g.textAlign = "center";
      linhas.forEach((l, i) => { const n = Math.max(0, Math.min(l.length, resto)); resto -= l.length; if (n && h > 180 + i * 190) g.fillText(l.slice(0, n), 0, 200 + i * 190); });
      if (escrito >= 1 && h > 900) {
        g.fillStyle = "#c83a5a"; g.font = `800 110px ${KID_FONT}`; g.fillText("LIA", -40, 880);
        g.beginPath(); const hx = 110, hy = 845; g.moveTo(hx, hy + 30); g.bezierCurveTo(hx - 60, hy - 10, hx - 30, hy - 60, hx, hy - 25); g.bezierCurveTo(hx + 30, hy - 60, hx + 60, hy - 10, hx, hy + 30); g.fill();
      }
      g.restore();
    }
  }, [t, abre, escrito]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o fim: o case aberto, a fitinha desenrolada ao lado; uma pena caindo devagar */
const Final: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundoQuarto(g);
    desenhaCase(g, t, 470, 1150, 0.78, true, false);
    g.save(); g.translate(860, 1300); g.rotate(0.12); g.fillStyle = "#f6a0b6"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.rect(-110, -330, 220, 660); g.fill(); g.stroke();
    g.fillStyle = "#3a2a6a"; g.font = `800 52px ${KID_FONT}`; g.textAlign = "center"; ["PRA VOCÊ,", "QUE É", "ESPECIAL."].forEach((l, i) => g.fillText(l, 0, -220 + i * 110));
    g.fillStyle = "#c83a5a"; g.font = `800 64px ${KID_FONT}`; g.fillText("LIA ♥", 0, 200); g.restore();
    const y = -200 + t * 140, x = 620 + Math.sin(t * 1.6) * 120;
    if (y < 900) desenhaPena(g, t, x, y, 0.32, Math.sin(t * 1.6) * 0.6, false);
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** quadro dentro do quadro: a porta da sala com a janelinha */
const Porta: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, borderStyle: "solid", borderColor: "#4a6ab0", borderLeftWidth: 170, borderRightWidth: 170, borderTopWidth: 330, borderBottomWidth: 640, boxShadow: "inset 0 0 0 12px #1c1220" }} />
    <div style={{ position: "absolute", left: 170, right: 170, top: 330, bottom: 640, background: "linear-gradient(135deg, rgba(255,255,255,.18), rgba(255,255,255,0) 40%)" }} />
    <div style={{ position: "absolute", right: 60, top: 1500, width: 70, height: 70, borderRadius: 35, background: "#d8b040", border: "8px solid #1c1220" }} />
  </AbsoluteFill>
);

// ---------------- composição ----------------
export const Creep: React.FC = () => {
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
  if (c.close === "case" && t < CASE_FIM) close = <CaseAberto t={t} vis={sai(CASE_FIM)} />;
  if (c.close === "pena" || (c.a === 9.48 && t >= PENA_0 && t < PENA_FIM)) close = <PenaDada t={t - PENA_0} vis={sai(PENA_FIM)} />;
  if (c.close === "abre" && t >= ABRE_0 && t < FITA_0) close = <CaseAberto t={t} vis={1} />;
  if (c.close === "abre" && t >= FITA_0) close = <Fitinha t={t} vis={1} abre={0} escrito={0} />;
  if (c.close === "fita" && t < FITA_FIM) {
    const abre = t < DESENROLA ? 0 : Math.min(1, (t - DESENROLA) / 0.12);
    close = <Fitinha t={t} vis={sai(FITA_FIM)} abre={abre} escrito={Math.min(1, Math.max(0, (t - ESCREVE) / 0.9))} />;
  }
  if (c.porta) close = <Porta />;
  if (sec >= T_FIM - 0.3) close = <Final t={sec - T_FIM} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      {EFEITOS.tremores.reduce<React.ReactNode>((filho, tr) => <Tremor de={Math.round(tr.de * FPS)} ate={Math.round(tr.ate * FPS)} forca={tr.forca}>{filho}</Tremor>,
        <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
          <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt)} />
        </ThreeCanvas>)}
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={c.nome === "salaAula" ? 0.3 : 0.45} seed={i} />
      {close}
      {EFEITOS.fundos.map((e, k) => <FundoEmocao key={"f" + k} de={Math.round(e.de * FPS)} ate={Math.round(e.ate * FPS)} simbolo={e.simbolo} cor={e.cor} buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />)}
      {EFEITOS.impactos.map((e, k) => <Impacto key={"i" + k} de={Math.round(e.s * FPS)} x={e.x} y={e.y} cor={e.cor} />)}
      {trans}
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="CREEP" artista="Radiohead" cor={COR} />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "RADIOHEAD / CREEP", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Creep" subtitulo="Radiohead" detalhe="Pablo Honey (1993)" imagem={PASTA + "/banner.png"} cor={COR} duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={CR_FRAMES + 1} pergunta="" compartilhar={{ musica: "Creep", artista: "Radiohead" }} cor={COR} />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const CreepAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = CR_FRAMES, F = (s: number) => Math.round(s * FPS);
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

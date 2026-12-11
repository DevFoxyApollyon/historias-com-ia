// "idfc" (blackbear, 2014): 3 da manhã, a chave errando a fechadura. É a Lia, rindo, enrolando as palavras. O Theo abre a
// porta e diz só "tanto faz". Aos 16, numa festa, ela disse "eu te amo" pela primeira vez; no dia seguinte não lembrava; ele
// disse "tanto faz" e nunca esqueceu. Aos 20 é sempre assim: ela chega tarde, encosta no ombro dele e diz "eu te amo"; ele
// sabe que pode ser mentira e deixa. Refrão sozinho (ela dormindo em pé no ombro dele). Fato: o blackbear lançou o primeiro
// disco sozinho, no Dia dos Namorados americano, e a música virou platina tripla. Fim: de manhã ela pergunta se falou
// alguma coisa; "nada demais". No celular dele, a nota "tanto faz" com 47 datas; ele anota a 48ª. A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/idfc/narracao.mp3 (67,7 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música toca sozinha
// CAUDA s. Música: musica.mp3 a partir de musicStart = 77,0 s (o "Tell me pretty lies" cai em SPLIT).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida } from "../comum/toon";
import { EXTRAS, roupaDeClima } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { estalo, amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 41.4, PAUSE = 7.2, FIM_NARRACAO = 67.7, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const IDFC_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = IDFC_FRAMES / FPS;
const T = (n: number) => nt(n);

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
// close de reação a ≥ 2,2 m, fov 38, olhando y 1,0 (cabeça inteira; regra 33)
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + 2.75], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42): Plano => ({ pos: [p[0] + lado, 1.25, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;
const batida = (t: number, amp: number, per: number) => amp * Math.sin((Math.floor(t * 12) / 12) * Math.PI * 2 / per);
/** balanço de quem chegou "alegre" da festa (inclina devagar de um lado pro outro, em dois) */
const balanca = (t: number) => 0.06 * Math.sin((Math.floor(t * 12) / 12) * 2.1);

// ---------------- elenco e lugares ----------------
const THEO = GAROTO, LIA = roupaDeClima(GAROTA, "festa"), LIA_CASA = GAROTA;
const AMIGOS = [EXTRAS.colegial, EXTRAS.moletomVerde, EXTRAS.amiga, EXTRAS.amigo];
// sala (kitvida.salaChuva = salaCasa): sofá x -3,55..-0,75 / z -4,6..-3,5; mesinha x -2,4..-1,2 / z -3,0..-2,4; rack da TV
// x ≥ 3,6; estante x -4..-3,6 / z 1,4..3,0; janela x 0,6..2,6 em z -4,97. Bonecos ≥ 0,4 m das caixas (regras 31/34).
const THEO_S: V3 = [0.5, 0, -1.6], LIA_PORTA: V3 = [-2.6, 0, 1.2], THEO_PORTA: V3 = [-1.7, 0, 1.0];
const THEO_J: V3 = [1.6, 0, -3.6];
const LIA_O: V3 = [0.5, 0, -1.6], THEO_O: V3 = [1.4, 0, -1.4]; // ela encostada no ombro dele (hug), 0,9 m
// balada (kitvida.balada): corda em x = -1,9; bar x ≥ 3,0; pista no meio
const LIA_F: V3 = [-0.15, 0, -1.2], THEO_F: V3 = [0.6, 0, -1.2];
const PISTA: V3[] = [[-0.9, 0, -2.4], [-0.2, 0, -2.8], [0.5, 0, -2.5], [1.3, 0, -2.2]];
// sala de aula (kitvida.salaAula): corredor livre |x| < 0,66
const LIA_A: V3 = [-0.38, 0, -0.9], THEO_A: V3 = [0.42, 0, -0.6];
// cozinha (kitcenarios.cozinha): bancada x -2,4..1,25 / z -2,2..-1,55; geladeira x 1,4..2,2 / z -2,2..-1,5
const THEO_C: V3 = [0.3, 0, -0.6], LIA_C: V3 = [1.3, 0, -0.3];

// momentos (relativos à cena)
const PORTA = 8.86 - 8.44, TANTO_FAZ = 10.38 - 8.44;
const TE_AMO_16 = 14.28 - 11.56;
const CHEGA = 23.90 - 21.82, FINGE = 25.14 - 21.82;
const TE_AMO = 28.92 - 26.68;
const SOLTA_NOTA = 2.5;
const FALEI = 50.74 - 48.98;
const NADA = 53.34 - 52.42;
const NOTA_0 = 55.58 - 54.40, NOTA_TITULO = 56.98 - 54.40, NOTA_FIM = 62.6 - 54.40;
const ANOTA = 63.84 - 63.12;

type Close = "fechadura" | "olhoMagico" | "nota" | "nota48";
type Cena = { a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK; close?: Close; janela?: boolean; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir" };
const theo = (f: (t: number) => object) => (t: number) => ({ ...vivo(3, t), ...f(t) });
const lia = (f: (t: number) => object) => (t: number) => ({ ...vivo(5, t), ...f(t) });
const pista = (): Ator[] => AMIGOS.map((o, k) => ({
  o, f: (t: number) => ({ ...vivo(11 + k * 4, t), expr: (["feliz", "smile", "laugh", "grin"] as Expr[])[k], headTilt: batida(t + k * 0.2, 7, 0.5 + k * 0.06) }),
  onde: (t: number) => [PISTA[k][0] + batida(t + k * 0.3, 0.05, 0.5 + k * 0.06), 0, PISTA[k][2]] as V3,
  escala: (t: number) => { const s = Math.max(0, batida(t + k * 0.3, 0.04, 0.25 + k * 0.03)); return [1 + s, 1 - s] as [number, number]; },
}));

const CENAS: Cena[] = [
  { // 1. 3 da manhã: a chave errando a fechadura (close desenhado); ele na sala escura, de olhos abertos
    a: 0, nome: "salaMadrugada", close: "fechadura", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "linha"], [2.4, "olhosGrandes"]]), look: -1, maos: "peito" })), onde: () => THEO_S,
      escala: (t) => amassaEstica(t, [{ t: 2.4, tipo: "estica", forca: 0.1 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_S, 0.1), empurra: 0.06 }])(t),
  },
  { // 2. pelo olho mágico: a Lia do lado de fora, rindo e balançando
    a: T(3.72), nome: "salaMadrugada", close: "olhoMagico", canto: "topoEsq",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "feliz"], [1.5, "laugh"], [3.0, "sleepy"]]), maos: t > 1.4 && t < 3.0 ? "boca" : "peito", headTilt: 9 * Math.sin(Math.floor(t * 12) / 12 * 2.1) })), onde: () => LIA_PORTA,
      inclina: balanca }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [LIA_PORTA[0], 1.1, LIA_PORTA[2] + 1.9], look: [LIA_PORTA[0], 1.0, LIA_PORTA[2]], fov: 60 }, empurra: 0.04 }])(t),
  },
  { // 3. ele abre a porta (impacto) e diz "tanto faz": o alívio vira tédio num estalo
    a: T(8.44), nome: "salaMadrugada", canto: "topoDir",
    elenco: [
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "olhosGrandes"], [0.7, "relief"], [TANTO_FAZ, "tedio"]]), maos: t > TANTO_FAZ ? "bolso" : undefined })), onde: () => THEO_PORTA,
        escala: (t) => amassaEstica(t, [{ t: TANTO_FAZ, tipo: "amassa", forca: 0.1 }]), inclina: (t) => -0.05 * estalo(t, TANTO_FAZ, 0.08, 0.04) },
      { o: LIA, f: lia(() => ({ facing: 1, expr: "feliz", maos: "acenar" })), onde: () => LIA_PORTA, inclina: balanca },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([-2.15, 0, 1.1], 3.2, 0.2, 44), empurra: 0.04 }, { t0: 0.9, cam: closeDe(THEO_PORTA, 0.1), empurra: 0.06 }, { t0: TANTO_FAZ, cam: closeDe(THEO_PORTA, -0.05), empurra: 0.1 }])(t),
  },
  { // 4. aos 16, na festa: ela grita "eu te amo" no ouvido dele por cima da música (fundo "coração"); ele congela
    a: T(11.56), nome: "balada", trans: "folha", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia((t) => ({ facing: 1, expr: ex(t, [[0, "laugh"], [TE_AMO_16, "feliz"]]), maos: t > TE_AMO_16 - 0.4 && t < TE_AMO_16 + 1.2 ? "boca" : "peito", fala: t > TE_AMO_16 - 0.3 && t < TE_AMO_16 + 0.9 ? 0.8 * Math.abs(Math.sin(t * 14)) : 0 })), onde: () => LIA_F },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "smile"], [TE_AMO_16, "olhosGrandes"], [TE_AMO_16 + 1.0, "apaixonado"]]), maos: "bolso" })), onde: () => THEO_F,
        escala: (t) => amassaEstica(t, [{ t: TE_AMO_16, tipo: "estica", forca: 0.14 }]) },
      ...pista(),
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.22, 0, -1.2], 3.2, 0.1, 44), empurra: 0.04 }, { t0: TE_AMO_16, cam: closeDe(THEO_F, 0.1), empurra: 0.1, treme: 0.15 }])(t),
  },
  { // 5. no dia seguinte, na escola: ela acena normal, como se nada; ele sem graça
    a: T(16.26), nome: "salaAula", trans: "folha", canto: "topoDir",
    elenco: [
      { o: LIA_CASA, f: lia(() => ({ facing: 1, expr: "smile", maos: "acenar" })), onde: () => LIA_A },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "olhosGrandes"], [0.8, "linha"]]), maos: "nuca" })), onde: () => THEO_A },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.02, 0, -0.75], 3.3, 0.1, 44), empurra: 0.04 }])(t),
  },
  { // 6. "tanto faz" (dá de ombros) e nunca mais esqueceu (olha pra baixo)
    a: T(18.42), nome: "salaAula", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "tedio"], [1.7, "olhaBaixo"]]), maos: t < 1.7 ? "bolso" : "peito" })), onde: () => THEO_A,
      escala: (t) => amassaEstica(t, [{ t: 0.4, tipo: "estica", forca: 0.08 }, { t: 1.7, tipo: "amassa", forca: 0.1 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_A, 0.1), empurra: 0.05 }, { t0: 1.7, cam: closeDe(THEO_A, -0.12), empurra: 0.07 }])(t),
  },
  { // 7. aos 20: ele finge que dorme, em pé na janela; abre um olho quando ela entra
    a: T(21.82), nome: "salaMadrugada", trans: "pincel", cor: "#1a1e3a", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "sleepy"], [CHEGA, "olhaLado"], [FINGE, "sleepy"]]), maos: "bolso", look: t > CHEGA && t < FINGE ? -1 : 0 })), onde: () => THEO_J,
      escala: (t) => amassaEstica(t, [{ t: CHEGA, tipo: "estica", forca: 0.06 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_J, 0.12), empurra: 0.05 }, { t0: CHEGA, cam: closeDe(THEO_J, -0.08), empurra: 0.08 }])(t),
  },
  { // 8. ela encosta no ombro dele e diz "eu te amo" (contato do casal); ele de olhos grandes
    a: T(26.68), nome: "salaMadrugada", canto: "topoEsq",
    elenco: [
      { o: LIA_CASA, f: lia((t) => ({ facing: 1, expr: ex(t, [[0, "sleepy"], [TE_AMO, "love"]]), hug: 1, headTilt: 10, sinal: t > TE_AMO ? "coracao" : undefined, sinalT: Math.min(1, (t - TE_AMO) * 5) })), onde: () => LIA_O, inclina: () => 0.05 },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "linha"], [TE_AMO, "olhosGrandes"], [TE_AMO + 0.5, "marejado"]]), maos: "bolso" })), onde: () => THEO_O,
        escala: (t) => amassaEstica(t, [{ t: TE_AMO, tipo: "estica", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.95, 0, -1.5], 3.2, 0, 44), empurra: 0.04 }, { t0: TE_AMO + 0.15, cam: closeDe(THEO_O, 0.1), empurra: 0.08 }])(t),
  },
  { // 9. ele sabe que pode ser mentira, e deixa: encosta a cabeça na dela
    a: T(29.44), nome: "salaMadrugada", canto: "topoDir",
    elenco: [
      { o: LIA_CASA, f: lia(() => ({ facing: 1, expr: "sleepy", hug: 1, headTilt: 10 })), onde: () => LIA_O, inclina: () => 0.05 },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "marejado"], [2.35, "smile_closed"]]), maos: "bolso", headTilt: t > 2.35 ? -10 : -4, blink: false })), onde: () => THEO_O },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe([0.95, 0, -1.5], 0), empurra: 0.06 }])(t),
  },
  { // 10. ele finge não ligar porque tem medo: sozinho na janela com chuva (quadro dentro do quadro)
    a: T(32.98), nome: "salaMadrugada", janela: true, canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "pensativo"], [1.5, "olhaBaixo"]]), maos: "peito" })), onde: () => THEO_J }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [THEO_J[0] + 0.1, 1.15, THEO_J[2] + 2.9], look: [THEO_J[0], 1.0, THEO_J[2]], fov: 40 }, empurra: 0.05 }])(t),
  },
  { // 11. ele põe a música no fone (banner desce)
    a: T(36.60), nome: "salaMadrugada", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhaBaixo"], [1.8, "linha"]]), maos: t > 0.9 ? "orelha" : "peito", sinal: t > 1.8 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.8) * 5) })), onde: () => THEO_J }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_J, 0.12), empurra: 0.06 }])(t),
  },
  { // 12. refrão sozinho: ela dorme em pé no ombro dele; ele olha pra ela, sorriso pequeno e marejado; a câmera se afasta
    a: SPLIT, nome: "salaMadrugada", canto: "topoEsq",
    elenco: [
      { o: LIA_CASA, f: lia(() => ({ facing: 1, expr: "sleepy", hug: 1, headTilt: 12, sinal: "zzz", sinalT: 1 })), onde: () => LIA_O, inclina: () => 0.05 },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "olhaLado"], [SOLTA_NOTA, "marejado"], [SOLTA_NOTA + 1.8, "smile_closed"]]), maos: "bolso", headTilt: -6, look: -1, blink: t > SOLTA_NOTA ? false : undefined })), onde: () => THEO_O },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: doisDe([0.95, 0, -1.5], 3.0, 0, 42), empurra: 0.04 },
      { t0: SOLTA_NOTA, cam: closeDe(THEO_O, 0.1), empurra: 0.07 },
      { t0: 4.8, cam: { pos: [2.6, 1.6, 2.4], look: [0.9, 1.0, -1.6], fov: 50 }, empurra: -0.08 },
    ])(t),
  },
  { // 13. fato: o primeiro disco, sozinho, no Dia dos Namorados americano; platina tripla. De manhã, o café
    a: T(41.62), nome: "cozinha", trans: "pincel", cor: "#f0e0c0", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "linha"], [4.46, "pensativo"]]), maos: "segurar" })), onde: () => THEO_C }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.6, 0, -0.9], 3.4, 0.2, 46), empurra: 0.04 }, { t0: 4.46, cam: closeDe(THEO_C, 0.1), empurra: 0.06 }])(t),
  },
  { // 14. ela chega com sono: "eu falei alguma coisa ontem?" (fundo "?")
    a: T(48.98), nome: "cozinha", canto: "topoEsq",
    elenco: [
      { o: LIA_CASA, f: lia((t) => ({ facing: -1, expr: ex(t, [[0, "sleepy"], [FALEI, "pensativo"]]), maos: "nuca", fala: t > FALEI && t < FALEI + 1.0 ? 0.6 * Math.abs(Math.sin(t * 13)) : 0 })), onde: () => LIA_C },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "linha"], [FALEI + 0.3, "sweat"]]), maos: "segurar" })), onde: () => THEO_C },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.8, 0, -0.45], 3.3, 0.1, 46), empurra: 0.04 }, { t0: FALEI, cam: closeDe(LIA_C, 0.1), empurra: 0.07 }])(t),
  },
  { // 15. "nada demais": o sorriso seco
    a: T(52.42), nome: "cozinha", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: 1, expr: ex(t, [[0, "linha"], [NADA, "tedio"]]), maos: "bolso" })), onde: () => THEO_C,
      escala: (t) => amassaEstica(t, [{ t: NADA, tipo: "amassa", forca: 0.08 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_C, 0.12), empurra: 0.05 }, { t0: NADA, cam: closeDe(THEO_C, 0.04), empurra: 0.09 }])(t),
  },
  { // 16. a nota "tanto faz" (close desenhado): 47 datas; depois o rosto dele
    a: T(54.40), nome: "cozinha", close: "nota", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhaBaixo"], [NOTA_FIM, "marejado"]]), prop: "phone", blink: t > NOTA_FIM ? false : undefined })), onde: () => THEO_C }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_C, 0.1), empurra: 0.06 }, { t0: NOTA_FIM, cam: closeDe(THEO_C, -0.1), empurra: 0.07 }])(t),
  },
  { // 17. ele anota mais uma: "48" (close desenhado, impacto)
    a: T(63.12), nome: "cozinha", close: "nota48", canto: "topoDir",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "marejado", prop: "phone" })), onde: () => THEO_C }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_C, 0.1), empurra: 0.06 }])(t),
  },
  { // 18. guarda o celular no bolso, sorriso pequeno; ela ao fundo tomando café
    a: T(64.48), nome: "cozinha", canto: "topoEsq",
    elenco: [
      { o: THEO, f: theo((t) => ({ facing: 1, expr: ex(t, [[0, "marejado"], [1.2, "smile_closed"]]), maos: "bolso" })), onde: () => THEO_C },
      { o: LIA_CASA, f: lia(() => ({ facing: -1, expr: "sleepy", maos: "segurar" })), onde: () => LIA_C },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_C, -0.15), empurra: 0.06 }])(t),
  },
];

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const EFEITOS = {
  impactos: [
    { s: T(8.44) + PORTA, x: 540, y: 900, cor: "#c8d8ff" }, { s: SPLIT + 0.05, x: 540, y: 900, cor: "#ff8ab0" },
    { s: T(54.40) + NOTA_TITULO, x: 540, y: 700, cor: "#ffd84a" }, { s: T(63.12) + ANOTA, x: 540, y: 1000, cor: "#ffd84a" },
  ],
  fundos: [{ de: T(11.56) + TE_AMO_16 + 0.1, ate: T(11.56) + TE_AMO_16 + 1.6, simbolo: "coracao" as const, cor: "#d86a8a" }, { de: T(48.98) + FALEI + 0.1, ate: T(52.3), simbolo: "?" as const, cor: "#e8a84a" }],
  tremores: [{ de: T(8.44) + PORTA, ate: T(8.44) + PORTA + 0.25, forca: 9 }, { de: SPLIT, ate: SPLIT + 0.3, forca: 10 },
    { de: T(11.56) + TE_AMO_16, ate: T(11.56) + TE_AMO_16 + 0.25, forca: 8 }, { de: T(63.12) + ANOTA, ate: T(63.12) + ANOTA + 0.25, forca: 9 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
const T_MUSICA = T(37.7), T_FIM = nt(FIM_NARRACAO) + 0.3;

// ---------------- closes desenhados ----------------
const INK = "#1c1220", PELE = "#f6d6bc";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
/** a porta de madeira no escuro, a fechadura e a chave errando o buraco (raspando em volta) */
const Fechadura: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = ferve(t);
  const el = useCanvas((g) => {
    const f = g.createRadialGradient(540, 1000, 60, 540, 1000, 1100); f.addColorStop(0, "#4a3a5a"); f.addColorStop(1, "#120c1c"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 6; for (let x = 120; x < 1080; x += 180) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1920); g.stroke(); } // tábuas
    g.fillStyle = "rgba(150,170,255,.18)"; g.fillRect(0, 0, 1080, 1920); // luz azul da madrugada
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#c8a050"; g.beginPath(); g.roundRect(320, 960, 440, 700, 70); g.fill(); g.stroke(); // espelho da fechadura
    g.fillStyle = "#2a1a10"; g.beginPath(); g.arc(540, 1200, 60, 0, 7); g.fill(); g.beginPath(); g.moveTo(508, 1200); g.lineTo(572, 1200); g.lineTo(598, 1390); g.lineTo(482, 1390); g.closePath(); g.fill();
    // arranhões novos em volta do buraco (as outras noites)
    g.strokeStyle = "rgba(255,240,200,.6)"; g.lineWidth = 4; for (let i = 0; i < 9; i++) { const a = i * 0.7; g.beginPath(); g.moveTo(540 + Math.cos(a) * 90, 1240 + Math.sin(a) * 110); g.lineTo(540 + Math.cos(a) * 140, 1240 + Math.sin(a) * 160); g.stroke(); }
    // a chave raspando em volta, errando
    const fase = Math.floor(t * 8), dx = [60, -70, 40, -50, 90, -30, 20, 0][fase % 8], dy = [40, 70, -50, 30, -20, 60, -40, 10][fase % 8];
    const cx = 540 + dx * Math.max(0, 1 - t / 3.4), cy = 1250 + dy * Math.max(0, 1 - t / 3.4);
    g.save(); g.translate(cx, cy); g.rotate(-0.9 + 0.06 * (fase % 3));
    g.fillStyle = "#d8d8e0"; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.rect(-14, -260, 28, 260); g.fill(); g.stroke(); // haste
    g.beginPath(); g.arc(0, -330, 90, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#4a3a5a"; g.beginPath(); g.arc(0, -330, 30, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#ff8ab0"; g.beginPath(); g.ellipse(0, -440, 40, 26, 0.4, 0, 7); g.fill(); g.stroke(); // chaveiro de coração
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** olho mágico: só um círculo de vidro com a borda escura e a distorção na beirada */
const OlhoMagico: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: -1260, top: -760, width: 3600, height: 3600, borderRadius: "50%", boxSizing: "border-box",
      border: "1300px solid #0c0a12", boxShadow: "inset 0 0 160px 90px rgba(0,0,0,.85)" }} />
    <div style={{ position: "absolute", left: 40, top: 540, width: 1000, height: 1000, borderRadius: "50%", border: "14px solid #3a3040", background: "radial-gradient(circle at 35% 30%, rgba(255,255,255,.18), rgba(255,255,255,0) 35%)" }} />
  </AbsoluteFill>
);
/** a nota do celular: "tanto faz", com as datas numeradas rolando até a 47; `escreve` = digitando a 48 */
const DATAS = ["14/05/2022 · festa da escola", "02/07/2022 · aniversário da Bia", "19/08/2022 · 01:40", "30/09/2022 · show", "11/11/2022 · 02:15", "24/12/2022 · natal",
  "31/12/2022 · virada", "18/02/2023 · carnaval", "08/04/2023 · 03:05", "20/05/2023 · 02:30"];
const linhaData = (n: number) => (n <= DATAS.length ? DATAS[n - 1] : `${String(1 + ((n * 7) % 28)).padStart(2, "0")}/${String(1 + ((n * 5) % 12)).padStart(2, "0")}/${2023 + Math.floor((n - 10) / 10)} · 0${1 + (n % 3)}:${String((n * 13) % 60).padStart(2, "0")}`);
const desenhaNota = (g: CanvasRenderingContext2D, t: number, rolagem: number, ate: number, escreve: number) => {
  const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#fff4dc"); f.addColorStop(1, "#f0c890"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = "rgba(255,250,220,.5)"; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc((i * 131) % 1080, 1900 - ((i * 173 + t * 40) % 1900), 3 + (i % 3), 0, 7); g.fill(); }
  g.save(); g.translate(540, 960); g.rotate(-0.03);
  g.strokeStyle = INK; g.lineWidth = 14; g.fillStyle = "#16161e"; g.beginPath(); g.roundRect(-300, -560, 600, 1120, 70); g.fill(); g.stroke();
  g.fillStyle = "#fbf8f0"; g.beginPath(); g.roundRect(-270, -530, 540, 1060, 50); g.fill();
  g.fillStyle = "#e8a020"; g.font = "600 30px 'Segoe UI', sans-serif"; g.textAlign = "left"; g.fillText("‹ Notas", -235, -470);
  g.fillStyle = "#1a1a1a"; g.font = "900 64px 'Segoe UI', sans-serif"; g.fillText("tanto faz", -235, -390);
  g.save(); g.beginPath(); g.rect(-270, -350, 540, 860); g.clip();
  g.font = "500 31px 'Segoe UI', sans-serif";
  const linhas = ate + (escreve > 0 ? 1 : 0);
  for (let n = 1; n <= linhas; n++) {
    const y = -300 + (n - 1) * 62 - rolagem; if (y < -380 || y > 560) continue;
    const txt = n === 48 ? `48. 10/12/2026 · 03:00`.slice(0, Math.max(1, Math.round(23 * escreve))) : `${n}. ${linhaData(n)}`;
    g.fillStyle = n === 48 ? "#d65a7a" : n === ate ? "#1a1a1a" : "#555"; if (n >= 47) g.font = "800 34px 'Segoe UI', sans-serif";
    g.fillText(txt, -235, y);
  }
  g.restore(); g.restore();
};
const Nota: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const u = Math.min(1, Math.max(0, (t - (NOTA_TITULO - NOTA_0) - 0.4) / 3.6)), e = u * u * (3 - 2 * u);
  const el = useCanvas((g) => desenhaNota(g, t, e * (47 * 62 - 760), 47, 0), [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
const Nota48: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => desenhaNota(g, t, 48 * 62 - 760, 47, Math.min(1, t / ANOTA)), [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o fim: o celular na mesa com a nota aberta, "tanto faz · 48" */
const CelularMesa: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    g.fillStyle = "#c89a6a"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(90,50,20,.25)"; g.lineWidth = 6; for (let y = 60; y < 1920; y += 150) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + 20, 700, y - 20, 1080, y + 10); g.stroke(); }
    g.fillStyle = "rgba(255,240,200,.3)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(600, 0); g.lineTo(1080, 1100); g.lineTo(1080, 1600); g.closePath(); g.fill();
    g.save(); g.translate(540, 980); g.rotate(0.12); g.scale(0.82, 0.82); g.translate(-540, -960); desenhaNota(g, t, 48 * 62 - 760, 47, 1); g.restore();
    g.strokeStyle = INK; g.lineWidth = 12; g.fillStyle = "#f4f0ea"; g.beginPath(); g.ellipse(170, 360, 130, 130, 0, 0, 7); g.fill(); g.stroke(); // a caneca
    g.fillStyle = "#5a3a2a"; g.beginPath(); g.ellipse(170, 360, 96, 96, 0, 0, 7); g.fill();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** quadro dentro do quadro: a janela da sala vista de fora, com chuva no vidro */
const Janela: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, border: "90px solid #2a2a3a", borderTopWidth: 200, borderBottomWidth: 300, boxShadow: "inset 0 0 0 10px #1c1220" }} />
    <div style={{ position: "absolute", left: 250, top: 200, width: 10, bottom: 300, background: "#2a2a3a" }} />
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 40 }, (_, i) => { const x = 100 + ((i * 97) % 880), y = 220 + ((i * 211 + t * 220 * (1 + (i % 3))) % 1380); return <ellipse key={i} cx={x} cy={y} rx={5} ry={9} fill="rgba(220,235,255,.5)" />; })}
    </svg>
  </AbsoluteFill>
);

// ---------------- composição ----------------
export const Idfc: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("idfc");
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
  if (c.close === "fechadura" && t < 2.4) close = <Fechadura t={t} vis={sai(2.4)} />;
  if (c.close === "olhoMagico") close = <OlhoMagico />;
  if (c.close === "nota" && t >= NOTA_0 && t < NOTA_FIM) close = <Nota t={t - NOTA_0} vis={sai(NOTA_FIM)} />;
  if (c.close === "nota48") close = <Nota48 t={t} vis={1} />;
  if (c.janela) close = <Janela t={t} />;
  if (sec >= T_FIM - 0.3) close = <CelularMesa t={sec - T_FIM} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      {EFEITOS.tremores.reduce<React.ReactNode>((filho, tr) => <Tremor de={Math.round(tr.de * FPS)} ate={Math.round(tr.ate * FPS)} forca={tr.forca}>{filho}</Tremor>,
        <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
          <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt)} />
        </ThreeCanvas>)}
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={0.45} seed={i} />
      {close}
      {EFEITOS.fundos.map((e, k) => <FundoEmocao key={"f" + k} de={Math.round(e.de * FPS)} ate={Math.round(e.ate * FPS)} simbolo={e.simbolo} cor={e.cor} buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />)}
      {EFEITOS.impactos.map((e, k) => <Impacto key={"i" + k} de={Math.round(e.s * FPS)} x={e.x} y={e.y} cor={e.cor} />)}
      {trans}
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="IDFC" artista="blackbear" cor="#ff8ab0" />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "BLACKBEAR / IDFC", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="idfc" subtitulo="blackbear" detalhe="Deadroses (2015)" imagem="idfc/banner.png" cor="#ff8ab0" duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={IDFC_FRAMES + 1} pergunta="" compartilhar={{ musica: "idfc", artista: "blackbear" }} cor="#ff8ab0" />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const IdfcAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = IDFC_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.1), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 20, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("idfc/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("idfc/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("idfc/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

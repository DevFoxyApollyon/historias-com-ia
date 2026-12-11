// "Best Friend" (Rex Orange County, 2017): numa festa cheia de gente, o Theo só olha o celular; no pulso, a pulseira de
// miçanga "MELHOR AMIGO" que a Lia deu aos 12. Aos 18 ela namora o cara mais legal da escola e liga pro Theo às 2 da manhã
// chorando por ele. Ele queria ser o último pensamento dela; às vezes queria que ela chorasse por ele, só uma vez. Posta
// "tô ótimo" (apagou três vezes antes) e põe a música no fone. Refrão sozinho (ele anda sozinho na rua, olha a pulseira).
// Fato: o Rex aprendeu a produzir sozinho aos 16 e aos 18 lançou Best Friend, disco de platina. Fim: na gaveta, outra
// pulseira feita no mesmo dia, "MINHA FAVORITA", que ele nunca entregou. 2 da manhã, o celular toca: é ela. Ele guarda a
// pulseira e atende, como melhor amigo. A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/best-friend/narracao.mp3 (67,1 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música toca
// sozinha CAUDA s. Música: musica.mp3 a partir de musicStart = 77,5 s (o refrão "best friend" cai em SPLIT).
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
import { fasePasso, estalo, amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 38.5, PAUSE = 8.3, FIM_NARRACAO = 67.2, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const BF_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = BF_FRAMES / FPS;
const T = (n: number) => nt(n);

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
const PASSO = 0.35;
const passo = (t: number, vel: number, seed = 0) => fasePasso(t, vel / PASSO, 8, seed);
const anda = (t: number, vel: number, r = 0.5) => (t <= 0 ? 0 : t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));
// close de reação a ≥ 2,2 m, fov 38, olhando y 1,0 (cabeça inteira; regra 33)
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + 2.75], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
// criança (regra 33): câmera a ≥ 2,8 m, y 0,9, olhando y 0,8, fov ≥ 40
const closeKid = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, 0.9, p[2] + 2.85], look: [p[0], 0.8, p[2]], fov: 40 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42): Plano => ({ pos: [p[0] + lado, 1.25, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;
const batida = (t: number, amp: number, per: number) => amp * Math.sin((Math.floor(t * 12) / 12) * Math.PI * 2 / per);

// ---------------- elenco e lugares ----------------
const THEO = GAROTO, LIA = roupaDeClima(GAROTA, "festa"), CARA = EXTRAS.rival;
const THEO12 = { ...GAROTO, build: "kid" as const }, LIA12 = { ...GAROTA, build: "kid" as const };
const AMIGOS = [EXTRAS.colegial, EXTRAS.moletomVerde, EXTRAS.amiga, EXTRAS.amigo];
// balada (kitvida.balada): sofá VIP x -4,4..-3,5 / z -4,6..-1; mesa VIP x -3,2..-2,4 / z -3,6..-2,4; corda em x = -1,9
// (z -0,6..-3,4); bar x 3,0..3,6 / z -5..-1,4; cabine do DJ z < -5,2. Bonecos ≥ 0,4 m das caixas (regras 31/34).
const THEO_B: V3 = [0.9, 0, -1.0];
const PISTA: V3[] = [[-0.9, 0, -2.3], [-0.2, 0, -2.7], [0.5, 0, -2.4], [-1.45, 0, -1.4]];
const LIA_V: V3 = [-2.45, 0, -1.5], CARA_V: V3 = [-3.05, 0, -0.95];
// sala de aula (kitvida.salaAula): carteiras em x ±1,5 (tampo ±0,42) → corredor livre |x| < 0,66; as crianças no corredor,
// 0,84 m em x (de mãos dadas, regra 35)
const LIA_A: V3 = [-0.42, 0, -0.5], THEO_A: V3 = [0.42, 0, -0.5];
// quarto (kitcenarios.quarto): cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45; parede do fundo z -2,05
const THEO_Q: V3 = [0.2, 0, -0.6], THEO_J: V3 = [0.05, 0, -1.3], THEO_M: V3 = [1.25, 0, -0.95];
// rua (kitcidade.ruaNoite): faixa do carro em x ≈ 1,4; muros em x = -3,6; ele anda pela calçada em x = -1,0
const RUA_X = -1.0, RUA_Z = 0.4;

// momentos (relativos à cena)
const AMARRA = 10.90 - 7.98, NUNCA_TIROU = 12.08 - 7.98;
const CHORANDO = 19.20 - 17.00;
const CHORASSE = 25.94 - 24.46, UMA_VEZ = 27.26 - 24.46;
const POSTA = 3.3, ROSTO_STORY = 4.2;
const PULSO_REFRAO = 2.4, VAI = 4.0;
const GAVETA = 47.86 - 46.44;
const FAVORITA = 52.86 - 48.66, FIM_PULSEIRAS = 5.0;
const TOCOU = 58.22 - 56.30, ROSTO_TOCOU = 2.4;
const ATENDE = 61.66 - 60.08;

type Close = "pulso" | "amarra" | "chamada" | "story" | "pulsoRua" | "gaveta" | "pulseiras" | "chamada2";
type Cena = { a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK; close?: Close; janela?: boolean; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir" };
const theo = (f: (t: number) => object) => (t: number) => ({ ...vivo(3, t), ...f(t) });
const lia = (f: (t: number) => object) => (t: number) => ({ ...vivo(5, t), ...f(t) });
/** os amigos da festa dançando no fundo (cada um no seu ritmo) */
const pista = (exprs: Expr[] = ["feliz", "smile", "laugh", "grin"], acena = -1): Ator[] => AMIGOS.map((o, k) => ({
  o, f: (t: number) => ({ ...vivo(11 + k * 4, t), expr: exprs[k % exprs.length], headTilt: batida(t + k * 0.2, 7, 0.5 + k * 0.06), maos: acena >= 0 && t > acena && t < acena + 1.8 && k < 2 ? "acenar" : undefined }),
  onde: (t: number) => [PISTA[k][0] + batida(t + k * 0.3, 0.05, 0.5 + k * 0.06), 0, PISTA[k][2]] as V3,
  escala: (t: number) => { const s = Math.max(0, batida(t + k * 0.3, 0.04, 0.25 + k * 0.03)); return [1 + s, 1 - s] as [number, number]; },
}));

const CENAS: Cena[] = [
  { // 1. abertura: o pulso com a pulseira "MELHOR AMIGO" e o celular (close desenhado); ele parado no meio da festa
    a: 0, nome: "balada", close: "pulso", canto: "topoDir",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "linha", prop: "phone" })), onde: () => THEO_B }, ...pista()],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_B, 0.1), empurra: 0.06 }])(t),
  },
  { // 2. os amigos acenam, ele acena de volta e o sorriso cai
    a: T(4.16), nome: "balada", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "linha"], [0.5, "feliz"], [2.0, "olhaBaixo"]]), maos: t > 0.5 && t < 2.0 ? "acenar" : "bolso" })), onde: () => THEO_B,
      escala: (t) => amassaEstica(t, [{ t: 0.5, tipo: "estica", forca: 0.08 }, { t: 2.0, tipo: "amassa", forca: 0.1 }]) }, ...pista(undefined, 0.1)],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [1.7, 1.45, 2.6], look: [-0.2, 1.0, -1.8], fov: 50 }, empurra: 0.04 }, { t0: 2.0, cam: closeDe(THEO_B, 0.12), empurra: 0.08 }])(t),
  },
  { // 3. aos 12, na sala de aula com sol: ela amarra a pulseira no pulso dele (close desenhado); ele vermelho
    a: T(7.98), nome: "salaAula", trans: "folha", close: "amarra", canto: "topoDir",
    elenco: [
      { o: LIA12, f: lia((t) => ({ facing: 1, expr: ex(t, [[0, "feliz"], [NUNCA_TIROU, "smile_closed"]]), reach: 1 })), onde: () => LIA_A },
      { o: THEO12, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "surprised"], [1.0, "blush"], [NUNCA_TIROU, "estrelas"]]), reach: -1 })), onde: () => THEO_A,
        escala: (t) => amassaEstica(t, [{ t: NUNCA_TIROU, tipo: "estica", forca: 0.12 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.1, 0.95, 2.9], look: [0, 0.75, -0.5], fov: 46 }, empurra: 0.04 }, { t0: NUNCA_TIROU, cam: closeKid(THEO_A, 0.1), empurra: 0.07 }])(t),
  },
  { // 4. aos 18, na festa: a Lia com o cara legal (que só olha o celular), vistos através da pista; o Theo de longe
    a: T(13.48), nome: "balada", trans: "folha", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia((t) => ({ facing: -1, expr: ex(t, [[0, "feliz"], [1.6, "olhaLado"]]), maos: "peito" })), onde: () => LIA_V },
      { o: CARA, f: (t) => ({ ...vivo(14, t), facing: 1, expr: "tedio", prop: "phone" }), onde: () => CARA_V },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "pensativo"], [2.6, "olhaBaixo"]]), maos: "bolso" })), onde: () => THEO_B },
      ...pista(),
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [-1.4, 1.25, 1.6], look: [-2.75, 1.0, -1.2], fov: 40 }, empurra: 0.04 }, { t0: 2.2, cam: closeDe(THEO_B, -0.1), empurra: 0.07 }])(t),
  },
  { // 5. 2 da manhã: "Lia chamando" (close desenhado); ele ouvindo no quarto, ela chorando por outro (fundo "nuvem")
    a: T(17.00), nome: "quartoNoite", trans: "pincel", cor: "#1a1e3a", close: "chamada", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "sleepy"], [1.6, "linha"], [CHORANDO, "marejado"]]), prop: "phone", blink: t > CHORANDO ? false : undefined })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.06 }, { t0: CHORANDO, cam: closeDe(THEO_Q, -0.12), empurra: 0.08 }])(t),
  },
  { // 6. ele queria ser o último pensamento dela: na janela, visto de fora pelo vidro com chuva (quadro dentro do quadro)
    a: T(21.02), nome: "quartoNoite", janela: true, canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "apaixonado"], [1.9, "linha"]]), maos: "peito", sinal: t > 0.4 && t < 1.9 ? "coracao" : undefined, sinalT: Math.min(1, (t - 0.4) * 5) })), onde: () => THEO_J }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [THEO_J[0] + 0.1, 1.15, THEO_J[2] + 2.9], look: [THEO_J[0], 1.0, THEO_J[2]], fov: 40 }, empurra: 0.05 }])(t),
  },
  { // 7. "que ela chorasse por ele, só uma vez": o rosto endurece num estalo e volta a ficar triste
    a: T(24.46), nome: "quartoNoite", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhaLado"], [CHORASSE, "emburrado"], [UMA_VEZ, "marejado"]]), maos: t > CHORASSE && t < UMA_VEZ ? "bolso" : "peito", blink: t > UMA_VEZ ? false : undefined })), onde: () => THEO_J,
      escala: (t) => amassaEstica(t, [{ t: CHORASSE, tipo: "estica", forca: 0.1 }, { t: UMA_VEZ, tipo: "amassa", forca: 0.1 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_J, 0.12), empurra: 0.05 }, { t0: CHORASSE, cam: closeDe(THEO_J, 0.05), empurra: 0.1 }, { t0: UMA_VEZ, cam: closeDe(THEO_J, -0.12), empurra: 0.06 }])(t),
  },
  { // 8. o story "tô ótimo": digita e apaga três vezes, posta (impacto); o sorriso forçado
    a: T(28.60), nome: "quartoNoite", close: "story", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "sweat", prop: "phone" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.07 }])(t),
  },
  { // 9. na rua, ele põe o fone (banner desce)
    a: T(34.04), nome: "ruaNoite", trans: "pincel", cor: "#14182e", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhaBaixo"], [2.2, "linha"]]), maos: t > 1.0 ? "orelha" : "bolso", sinal: t > 2.3 ? "nota" : undefined, sinalT: Math.min(1, (t - 2.3) * 5) })), onde: () => [RUA_X, 0, RUA_Z] }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe([RUA_X, 0, RUA_Z], 0.15), empurra: 0.06 }])(t),
  },
  { // 10. refrão sozinho: a pulseira no pulso (close desenhado, estrela cadente); o sorriso pequeno; ele vai embora de costas
    a: SPLIT, nome: "ruaNoite", close: "pulsoRua", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => (t < VAI ? { expr: ex(t, [[0, "marejado"], [PULSO_REFRAO + 0.6, "smile_closed"]]), maos: "peito", blink: false } : { back: true, mode: "anda", phase: passo(t - VAI, 0.55), jeito: "largado" })),
      onde: (t) => [RUA_X, 0, RUA_Z - anda(t - VAI, 0.55)] }],
    cam: (t) => (t < VAI ? cortes([{ t0: 0, cam: closeDe([RUA_X, 0, RUA_Z], 0.1), empurra: 0.06 }])(t)
      : (() => { const z = RUA_Z - anda(t - VAI, 0.55) * 0.6; return { pos: [RUA_X + 0.4, 1.35, z + 4.2], look: [RUA_X, 1.5, z - 6], fov: 48 }; })()),
  },
  { // 11. fato: o Rex aprendeu a produzir sozinho aos 16 e aos 18 lançou Best Friend (platina); o Theo chega no quarto
    a: T(38.80), nome: "quartoNoite", trans: "pincel", cor: "#1a1e3a", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: 1, expr: ex(t, [[0, "linha"], [3.1, "pensativo"], [5.8, "determined"]]), maos: t < 1.2 ? "orelha" : "bolso" })), onde: () => THEO_M,
      escala: (t) => amassaEstica(t, [{ t: 5.8, tipo: "estica", forca: 0.1 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.9, 0, -1.2], 3.4, 0.3, 46), empurra: 0.04 }, { t0: 3.1, cam: closeDe(THEO_M, -0.1), empurra: 0.06 }])(t),
  },
  { // 12. a gaveta abre (close desenhado, impacto)
    a: T(46.44), nome: "quartoNoite", close: "gaveta", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo(() => ({ facing: 1, expr: "olhaBaixo", maos: "segurar" })), onde: () => THEO_M }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_M, 0.1), empurra: 0.06 }])(t),
  },
  { // 13. a outra pulseira: "MINHA FAVORITA" (close desenhado); choro (fundo "coração")
    a: T(48.66), nome: "quartoNoite", close: "pulseiras", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "marejado"], [FIM_PULSEIRAS + 0.3, "chorando"]]), maos: "segurar", blink: false, encolher: t > FIM_PULSEIRAS ? 0.3 + 0.3 * soluco(t, 1) : 0 })), onde: () => THEO_M,
      escala: (t) => { const s = t > FIM_PULSEIRAS ? soluco(t, 0.05) : 0; return [1 + s, 1 - s]; } }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_M, 0.1), empurra: 0.06 }, { t0: FIM_PULSEIRAS, cam: closeDe(THEO_M, -0.12), empurra: 0.08, treme: 0.1 }])(t),
  },
  { // 14. 2 da manhã de novo: "Lia chamando" (impacto); ele limpa o rosto
    a: T(56.30), nome: "quartoNoite", close: "chamada2", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "chorando"], [ROSTO_TOCOU, "olhosGrandes"], [ROSTO_TOCOU + 0.9, "marejado"]]), maos: "rosto", blink: false })), onde: () => THEO_M,
      escala: (t) => amassaEstica(t, [{ t: ROSTO_TOCOU, tipo: "estica", forca: 0.12 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_M, 0.1), empurra: 0.08 }])(t),
  },
  { // 15. guarda a pulseira e atende, como melhor amigo
    a: T(60.08), nome: "quartoNoite", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ facing: t < ATENDE ? 1 : 0, expr: ex(t, [[0, "marejado"], [ATENDE, "smile_closed"]]), maos: t < ATENDE ? "segurar" : undefined, prop: t >= ATENDE ? "phone" : undefined })), onde: () => THEO_M,
      escala: (t) => amassaEstica(t, [{ t: ATENDE, tipo: "pousa", forca: 0.08 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([1.1, 0, -1.1], 3.2, 0.2, 44), empurra: 0.04 }, { t0: ATENDE, cam: closeDe(THEO_M, 0.1), empurra: 0.06 }])(t),
  },
  { // 16. visto de fora pela janela com chuva: ele falando no celular, a luz da tela no rosto
    a: T(63.78), nome: "quartoNoite", janela: true, canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: "smile_closed", prop: "phone", fala: 0.5 * Math.abs(Math.sin(t * 9)) * (Math.floor(t * 1.3) % 2) })), onde: () => THEO_J }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [THEO_J[0] + 0.1, 1.15, THEO_J[2] + 3.1], look: [THEO_J[0], 1.0, THEO_J[2]], fov: 40 }, empurra: 0.06 }])(t),
  },
];

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const EFEITOS = {
  impactos: [
    { s: T(28.60) + POSTA, x: 540, y: 900, cor: "#ffd84a" }, { s: SPLIT + 0.05, x: 540, y: 900, cor: "#8ab8ff" },
    { s: T(46.44) + GAVETA, x: 540, y: 1000, cor: "#ffe0a0" }, { s: T(48.66) + FAVORITA, x: 540, y: 900, cor: "#ff8ab0" },
    { s: T(56.30) + TOCOU, x: 540, y: 880, cor: "#c8d8ff" },
  ],
  fundos: [{ de: T(17.0) + CHORANDO, ate: T(20.9), simbolo: "nuvem" as const, cor: "#6a7ab0" }, { de: T(48.66) + FIM_PULSEIRAS, ate: T(48.66) + FIM_PULSEIRAS + 1.6, simbolo: "coracao" as const, cor: "#d86a8a" }],
  tremores: [{ de: T(28.60) + POSTA, ate: T(28.60) + POSTA + 0.25, forca: 8 }, { de: SPLIT, ate: SPLIT + 0.3, forca: 10 },
    { de: T(46.44) + GAVETA, ate: T(46.44) + GAVETA + 0.25, forca: 9 }, { de: T(56.30) + TOCOU, ate: T(56.30) + TOCOU + 0.3, forca: 10 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
const T_MUSICA = T(35.1), T_FIM = nt(FIM_NARRACAO) + 0.3;

// ---------------- closes desenhados ----------------
const INK = "#1c1220", PELE = "#f6d6bc", MOLETOM = "#24242c", AZUL = "#2f7de1", ROSA = "#d65a7a";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3; // traço "fervendo" a cada 3 quadros
type Fundo = "festa" | "sol" | "noite" | "rua";
const fundo = (g: CanvasRenderingContext2D, t: number, tipo: Fundo) => {
  if (tipo === "festa") { const f = g.createRadialGradient(540, 800, 80, 540, 900, 1300); f.addColorStop(0, "#6a3a9a"); f.addColorStop(1, "#140a24"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 26; i++) { const x = (i * 157 + Math.floor(t * 4) * 40) % 1080, y = (i * 263) % 1900; g.fillStyle = ["rgba(255,90,180,.5)", "rgba(90,210,255,.5)", "rgba(255,220,90,.5)"][i % 3]; g.beginPath(); g.arc(x, y, 18 + (i % 4) * 10, 0, 7); g.fill(); } }
  else if (tipo === "sol") { const f = g.createLinearGradient(0, 0, 1080, 1920); f.addColorStop(0, "#fff4d0"); f.addColorStop(1, "#f0c070"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = "rgba(255,255,240,.35)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(500, 0); g.lineTo(1080, 1300); g.lineTo(1080, 1920); g.lineTo(700, 1920); g.closePath(); g.fill();
    for (let i = 0; i < 24; i++) { const x = (i * 131) % 1080, y = 1900 - ((i * 173 + t * 40) % 1900); g.fillStyle = "rgba(255,250,220,.6)"; g.beginPath(); g.arc(x, y, 3 + (i % 3), 0, 7); g.fill(); } }
  else if (tipo === "noite") { const f = g.createRadialGradient(540, 800, 80, 540, 900, 1200); f.addColorStop(0, "#34346a"); f.addColorStop(1, "#0a0a1c"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(170,190,255,.2)"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = (i * 97 + t * 50) % 1100, y = ((i * 211) + t * 800) % 2000 - 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y + 60); g.stroke(); } }
  else { const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#0c1030"); f.addColorStop(0.6, "#243060"); f.addColorStop(1, "#3a2a50"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + (i % 3) * 0.2})`; g.fillRect((i * 173) % 1080, (i * 97) % 900, 3, 3); }
    const u = (t % 3) / 0.7; if (u < 1) { const x = 1000 - u * 700, y = 150 + u * 300; const gr = g.createLinearGradient(x, y, x + 260, y - 110); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.strokeStyle = gr; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 260, y - 110); g.stroke(); }
    g.fillStyle = "rgba(255,210,120,.18)"; g.beginPath(); g.arc(900, 700, 340, 0, 7); g.fill(); }
};
/** a pulseira de miçanga: fio, contas coloridas redondas e cubinhos brancos com as letras. `p` 0..1 = letras que já aparecem */
const desenhaPulseira = (g: CanvasRenderingContext2D, cx: number, cy: number, raioX: number, raioY: number, texto: string, s = 1, p = 1, cores = ["#ff8ab0", "#8ad8ff", "#ffd84a", "#b08aff"]) => {
  const letras = texto.split(""), n = letras.length, total = n + 8;
  g.save(); g.translate(cx, cy); g.scale(s, s);
  g.strokeStyle = "#f4f0f6"; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, raioX, raioY, 0, 0.08 * Math.PI, 0.92 * Math.PI); g.stroke();
  for (let i = 0; i < total; i++) {
    const a = Math.PI * (0.1 + 0.8 * (i / (total - 1))), x = -Math.cos(a) * raioX, y = Math.sin(a) * raioY;
    const k = i - 4; g.lineWidth = 4; g.strokeStyle = INK;
    if (k >= 0 && k < n) {
      if (letras[k] === " ") { g.fillStyle = cores[i % cores.length]; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.stroke(); continue; }
      g.fillStyle = "#fffaf4"; g.beginPath(); g.roundRect(x - 22, y - 22, 44, 44, 8); g.fill(); g.stroke();
      if (k / n <= p) { g.fillStyle = INK; g.font = "900 30px 'Segoe UI', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letras[k], x, y + 1); }
    } else { g.fillStyle = cores[i % cores.length]; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.stroke(); }
  }
  g.restore();
};
/** a pulseira vista na frente do pulso: uma fileira de cubinhos com as letras (levemente curvada), contas coloridas nas pontas */
const desenhaFaixa = (g: CanvasRenderingContext2D, cx: number, cy: number, texto: string, passo = 40, p = 1, cores = ["#ff8ab0", "#8ad8ff", "#ffd84a", "#b08aff"]) => {
  const letras = texto.split(""), n = letras.length + 4, w = (n - 1) * passo;
  g.save(); g.translate(cx, cy);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + i * passo, y = 26 * (1 - Math.pow((2 * x) / w, 2)), k = i - 2;
    g.lineWidth = 4; g.strokeStyle = INK;
    if (k >= 0 && k < letras.length && letras[k] !== " ") {
      const q = passo * 0.92; g.fillStyle = "#fffaf4"; g.beginPath(); g.roundRect(x - q / 2, y - q / 2, q, q, 7); g.fill(); g.stroke();
      if (k / letras.length <= p) { g.fillStyle = INK; g.font = `900 ${Math.round(passo * 0.66)}px 'Segoe UI', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letras[k], x, y + 1); }
    } else { g.fillStyle = cores[i % cores.length]; g.beginPath(); g.arc(x, y, passo * 0.38, 0, 7); g.fill(); g.stroke(); }
  }
  g.restore();
};
/** o pulso dele bem grande (manga preta do moletom vindo de baixo) com a pulseira "MELHOR AMIGO" na frente */
const pulsoTheo = (g: CanvasRenderingContext2D, k: number, celular = false) => {
  g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
  g.fillStyle = MOLETOM; g.beginPath(); g.moveTo(250, 1990); g.lineTo(330, 1420); g.lineTo(750, 1420); g.lineTo(830, 1990); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#3a3a46"; g.beginPath(); g.roundRect(320, 1330, 440, 120, 30); g.fill(); g.stroke(); // punho canelado
  g.lineWidth = 5; for (let x = 360; x < 740; x += 34) { g.beginPath(); g.moveTo(x, 1345); g.lineTo(x, 1435); g.stroke(); } g.lineWidth = 14 + k;
  g.fillStyle = PELE; g.beginPath(); g.moveTo(330, 1340); g.lineTo(750, 1340); g.lineTo(730, 950); g.lineTo(350, 950); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(540, 860, 210, 170, 0, 0, 7); g.fill(); g.stroke(); // a mão fechada
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(395 + i * 97, 760, 52, 62, 0, Math.PI, 0); g.stroke(); }
  desenhaFaixa(g, 540, 1120, "MELHOR AMIGO", 40);
  if (celular) { g.save(); g.translate(560, 560); g.rotate(0.08); g.fillStyle = "#16161e"; g.beginPath(); g.roundRect(-150, -280, 300, 480, 40); g.fill(); g.stroke();
    g.fillStyle = "#1e2a4a"; g.beginPath(); g.roundRect(-128, -256, 256, 430, 28); g.fill(); g.fillStyle = "#fff"; g.font = "700 64px 'Segoe UI', sans-serif"; g.textAlign = "center"; g.fillText("23:47", 0, -140);
    g.font = "500 26px 'Segoe UI', sans-serif"; g.fillStyle = "rgba(255,255,255,.7)"; g.fillText("nenhuma mensagem", 0, -85); g.restore(); }
};
const Pulso: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => { fundo(g, t, "festa"); pulsoTheo(g, ferve(t), true); }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
const PulsoRua: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => { fundo(g, t, "rua"); g.save(); g.translate(540, 1100); g.rotate(-0.05 + 0.015 * Math.sin(t)); g.translate(-540, -1100); pulsoTheo(g, ferve(t)); g.restore(); }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** aos 12: as mãos dela (manga rosa) amarrando a pulseira no pulso dele (manga preta), com sol */
const AMARRA_0 = 1.6; // antes disso, as duas crianças no plano 3D
const Amarra: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = ferve(t);
  const el = useCanvas((g) => {
    fundo(g, t, "sol"); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    // o braço dele, vindo de cima (manga preta), o pulso e a mão aberta embaixo
    g.fillStyle = MOLETOM; g.beginPath(); g.moveTo(300, -40); g.lineTo(780, -40); g.lineTo(730, 560); g.lineTo(350, 560); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#3a3a46"; g.beginPath(); g.roundRect(330, 520, 420, 100, 26); g.fill(); g.stroke();
    g.fillStyle = PELE; g.beginPath(); g.moveTo(340, 600); g.lineTo(740, 600); g.lineTo(720, 1000); g.lineTo(360, 1000); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(540, 1080, 190, 150, 0, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(390 + i * 78, 1150, 66, 150, 30); g.fill(); g.stroke(); }
    const u = Math.min(1, Math.max(0, (t - AMARRA_0) / (AMARRA - AMARRA_0 + 0.3)));
    desenhaFaixa(g, 540, 780, "MELHOR AMIGO", 40, u);
    // as mãos dela (mangas rosa) vindo de baixo, puxando as pontas do nó
    const puxa = 14 * Math.abs(Math.sin(Math.floor(t * 6) * 0.9));
    g.fillStyle = ROSA; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(540 + sd * 640, 1990); g.lineTo(540 + sd * 370, 900); g.lineTo(540 + sd * 250, 960); g.lineTo(540 + sd * 440, 1990); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = PELE; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(540 + sd * (330 + puxa), 830, 85, 70, sd * 0.5, 0, 7); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o celular tocando: "Lia 🌙 chamando...", 02:00 */
const Chamada: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "noite");
    const vib = Math.floor(t * 15) % 2 ? 6 : -6;
    g.save(); g.translate(540 + vib, 960); g.rotate(-0.04);
    g.strokeStyle = INK; g.lineWidth = 14; g.fillStyle = "#16161e"; g.beginPath(); g.roundRect(-270, -500, 540, 1000, 70); g.fill(); g.stroke();
    const f = g.createLinearGradient(0, -470, 0, 470); f.addColorStop(0, "#3a2a5a"); f.addColorStop(1, "#1a1a3a"); g.fillStyle = f; g.beginPath(); g.roundRect(-240, -470, 480, 940, 50); g.fill();
    g.fillStyle = "rgba(255,255,255,.75)"; g.font = "600 40px 'Segoe UI', sans-serif"; g.textAlign = "center"; g.fillText("02:00", 0, -370);
    const pulsa = 1 + 0.08 * Math.sin(t * 9); g.fillStyle = "rgba(214,90,122,.35)"; g.beginPath(); g.arc(0, -130, 150 * pulsa, 0, 7); g.fill();
    g.fillStyle = "#ffe4cc"; g.beginPath(); g.arc(0, -130, 110, 0, 7); g.fill(); g.lineWidth = 8; g.stroke();
    g.fillStyle = "#15111a"; g.beginPath(); g.ellipse(0, -175, 112, 70, 0, Math.PI, 0); g.fill(); // cabelo preto dela
    g.fillRect(-112, -175, 30, 150); g.fillRect(82, -175, 30, 150);
    g.fillStyle = "#fff"; g.font = "800 72px 'Segoe UI', sans-serif"; g.fillText("Lia 🌙", 0, 80);
    g.fillStyle = "rgba(255,255,255,.7)"; g.font = "500 38px 'Segoe UI', sans-serif"; g.fillText("chamando" + ".".repeat(1 + (Math.floor(t * 3) % 3)), 0, 140);
    for (const [x, c] of [[-120, "#e24a4a"], [120, "#3ac46a"]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(x, 340, 62, 0, 7); g.fill(); g.lineWidth = 6; g.stroke(); }
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o story: digita "tô ótimo 😎", apaga, três vezes; na quarta posta ("enviado") */
const Story: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "noite");
    g.save(); g.translate(540, 940); g.rotate(0.03);
    g.strokeStyle = INK; g.lineWidth = 14; g.fillStyle = "#16161e"; g.beginPath(); g.roundRect(-280, -520, 560, 1040, 70); g.fill(); g.stroke();
    const f = g.createLinearGradient(-250, -490, 250, 490); f.addColorStop(0, "#ff9a5a"); f.addColorStop(0.5, "#e8508a"); f.addColorStop(1, "#7a4ad8"); g.fillStyle = f; g.beginPath(); g.roundRect(-250, -490, 500, 980, 50); g.fill();
    const txt = "tô ótimo 😎", ciclo = 0.8, nCiclo = Math.floor(t / ciclo), u = (t % ciclo) / ciclo;
    let mostra = txt.length, apagadas = Math.min(3, nCiclo);
    if (t < 3 * ciclo) mostra = Math.round(txt.length * (u < 0.55 ? u / 0.55 : 1 - (u - 0.55) / 0.45));
    else mostra = Math.min(txt.length, Math.round(txt.length * Math.min(1, (t - 3 * ciclo) / 0.5)));
    g.fillStyle = "#fff"; g.font = "900 84px 'Segoe UI', sans-serif"; g.textAlign = "center"; g.fillText([...txt].slice(0, mostra).join("") + (t < POSTA && Math.floor(t * 4) % 2 ? "|" : ""), 0, 0);
    g.fillStyle = "rgba(255,255,255,.85)"; g.font = "600 34px 'Segoe UI', sans-serif"; g.fillText("apagado " + apagadas + "x", 0, -380);
    if (t >= POSTA) { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-150, 340, 300, 80, 40); g.fill(); g.fillStyle = "#e8508a"; g.font = "800 38px 'Segoe UI', sans-serif"; g.fillText("enviado ✓", 0, 393); }
    g.restore();
    g.fillStyle = PELE; g.strokeStyle = INK; g.lineWidth = 11; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(840, 900 + i * 95, 52, 40, 0, 0, 7); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** a gaveta da escrivaninha abrindo: lá dentro, uma latinha com miçangas */
const desenhaGaveta = (g: CanvasRenderingContext2D, t: number, abre: number, k: number, final = false) => {
  fundo(g, t, "noite"); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
  g.fillStyle = "#8a5a3a"; g.fillRect(-20, 500, 1120, 1500); g.strokeRect(-20, 500, 1120, 1500); // a frente da escrivaninha
  g.fillStyle = "#6a4228"; g.fillRect(140, 700, 800, 420); g.strokeRect(140, 700, 800, 420); // o vão
  const dy = 520 * abre;
  g.fillStyle = "#4a2e1c"; g.fillRect(170, 720 + dy - 380, 740, 380); // fundo da gaveta (de cima)
  g.fillStyle = "#c8c8d0"; g.beginPath(); g.ellipse(560, 720 + dy - 190, 180, 120, 0, 0, 7); g.fill(); g.stroke(); // a latinha
  if (final) desenhaPulseira(g, 560, 720 + dy - 230, 150, 70, "MINHA FAVORITA", 0.85, 1, ["#ff8ab0", "#ffd84a", "#ff8ab0", "#8ad8ff"]);
  else for (let i = 0; i < 7; i++) { g.fillStyle = ["#ff8ab0", "#ffd84a", "#8ad8ff"][i % 3]; g.beginPath(); g.arc(470 + i * 30, 720 + dy - 200 + (i % 2) * 16, 14, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); }
  g.lineWidth = 14 + k; g.fillStyle = "#a8724a"; g.fillRect(150, 720 + dy, 780, 380); g.strokeRect(150, 720 + dy, 780, 380); // a frente da gaveta
  g.fillStyle = "#d8b060"; g.beginPath(); g.roundRect(470, 880 + dy, 140, 40, 18); g.fill(); g.stroke();
  if (final) { g.fillStyle = "rgba(255,230,170,.18)"; g.beginPath(); g.moveTo(1080, 0); g.lineTo(700, 0); g.lineTo(300, 1300); g.lineTo(900, 1300); g.fill(); }
};
const Gaveta: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const u = Math.min(1, Math.max(0, (t - (GAVETA - 0.15)) / 0.2)), abre = 0.05 + 0.75 * (1 - Math.pow(1 - u, 3));
  const el = useCanvas((g) => desenhaGaveta(g, t, abre, ferve(t)), [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
const GavetaFim: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => desenhaGaveta(g, t, 0.55, ferve(t), true), [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** a outra pulseira na mão dele, "MINHA FAVORITA" (as letras aparecendo); a "MELHOR AMIGO" no pulso */
const Pulseiras: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = ferve(t), p = Math.min(1, Math.max(0, (t - (FAVORITA - 0.6)) / 0.7));
  const el = useCanvas((g) => {
    fundo(g, t, "noite"); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "rgba(255,200,230,.16)"; g.beginPath(); g.arc(540, 780, 460, 0, 7); g.fill();
    // a pulseira pendurada nos dedos
    desenhaPulseira(g, 470, 420, 300, 620, "MINHA FAVORITA", 1.15, p, ["#ff8ab0", "#ffd84a", "#ff8ab0", "#8ad8ff"]);
    // a mão segurando por cima, a manga preta com a "MELHOR AMIGO" no pulso
    g.fillStyle = MOLETOM; g.beginPath(); g.moveTo(1140, 60); g.lineTo(1140, 520); g.lineTo(880, 560); g.lineTo(860, 300); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = PELE; g.beginPath(); g.ellipse(840, 470, 120, 100, 0.3, 0, 7); g.fill(); g.stroke();
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(745 - i * 6, 430 + i * 52, 56, 26, 0.2, 0, 7); g.fill(); g.stroke(); }
    desenhaPulseira(g, 975, 560, 95, 40, "MELHOR AMIGO", 0.7, 1);
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** quadro dentro do quadro: a janela do quarto vista de fora, com chuva fina no vidro */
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
export const BestFriend: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("best-friend");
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
  if (c.close === "pulso" && t < 3.2) close = <Pulso t={t} vis={sai(3.2)} />;
  if (c.close === "amarra" && t >= AMARRA_0 && t < NUNCA_TIROU) close = <Amarra t={t} vis={sai(NUNCA_TIROU)} />;
  if (c.close === "chamada" && t < 1.6) close = <Chamada t={t} vis={sai(1.6)} />;
  if (c.close === "story" && t < ROSTO_STORY) close = <Story t={t} vis={sai(ROSTO_STORY)} />;
  if (c.close === "pulsoRua" && t < PULSO_REFRAO) close = <PulsoRua t={t} vis={sai(PULSO_REFRAO)} />;
  if (c.close === "gaveta") close = <Gaveta t={t} vis={1} />;
  if (c.close === "pulseiras" && t < FIM_PULSEIRAS) close = <Pulseiras t={t} vis={sai(FIM_PULSEIRAS)} />;
  if (c.close === "chamada2" && t < ROSTO_TOCOU) close = <Chamada t={t} vis={sai(ROSTO_TOCOU)} />;
  if (c.janela) close = <Janela t={t} />;
  // o fim: depois da última frase, a gaveta entreaberta com a "MINHA FAVORITA" (a música fecha)
  if (sec >= T_FIM - 0.3) close = <GavetaFim t={sec - T_FIM} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} />;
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
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="BEST FRIEND" artista="Rex Orange County" cor="#8ab8ff" />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "REX ORANGE COUNTY / BEST FRIEND", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Best Friend" subtitulo="Rex Orange County" detalhe="Single (2017)" imagem="best-friend/banner.png" cor="#8ab8ff" duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={BF_FRAMES + 1} pergunta="" compartilhar={{ musica: "Best Friend", artista: "Rex Orange County" }} cor="#8ab8ff" />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const BestFriendAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = BF_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.1), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 20, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("best-friend/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("best-friend/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("best-friend/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

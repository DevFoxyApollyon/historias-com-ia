// "Hot Girl Bummer" (blackbear, 2019): quinta-feira, meia-noite, numa balada. O Theo guarda uma foto no bolso. Aos 16,
// ele e a Lia riam sem câmera; aos 19, ela vive de curtida comprada, os amigos dela pagam 10 mil numa mesa e odeiam ele,
// e ela pede pra ele tirar o fone e caber naquilo. Refrão sozinho ("você, e você, e você"). Fato: o blackbear quase
// morreu de tanta festa (2016) e a primeira banda dele se chamava Polaroid (os convidados presos a fios, como no clipe).
// Fim: ela não estava sozinha; ele deixa a foto (os dois aos 16) na bolsa dela e vai dançar na rua com os amigos dele;
// a Lia acha a foto e não posta nada. A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/hot-girl-bummer/narracao.mp3 (77,4 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música
// toca sozinha CAUDA s. Música: musica.m4a a partir de musicStart = 24,7 s (o refrão cai em SPLIT).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida } from "../comum/toon";
import { EXTRAS, roupaDeClima } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { fasePasso, estalo, amassaEstica, camCortes, Plano } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 35.3, PAUSE = 8.5, FIM_NARRACAO = 77.4, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const HGB_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = HGB_FRAMES / FPS;
const T = (n: number) => nt(n);

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
const PASSO = 0.35;
const passo = (t: number, vel: number, seed = 0) => fasePasso(t, vel / PASSO, 8, seed);
const anda = (t: number, vel: number, r = 0.5) => (t <= 0 ? 0 : t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));
/** batida da dança: a pose SEGURA e ESTALA para o outro lado a cada `p` s (regra 37) */
const batida = (t: number, amp: number, p = 0.5, fase = 0) => {
  if (t < fase) return amp;
  const i = Math.floor((t - fase) / p), lado = (k: number) => (k % 2 === 0 ? -1 : 1) * amp;
  return lado(i - 1) + (lado(i) - lado(i - 1)) * estalo(t, fase + i * p, 0.1, 0.05);
};
const batidas = (de: number, ate: number, p = 0.5, forca = 0.06) => { const m: { t: number; tipo: "pousa"; forca: number }[] = []; for (let x = de; x < ate; x += p) m.push({ t: x, tipo: "pousa", forca }); return m; };
// planos: câmera por cortes com empurrão curto; close de reação a ≥ 2,2 m, fov 38, olhando y 1,0
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, 1.05, p[2] + 2.5], look: [p[0], 1.0, p[2]], fov: 38 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42): Plano => ({ pos: [p[0] + lado, 1.25, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- elenco ----------------
const LIA19 = roupaDeClima(GAROTA, "festa");
const AMIGA1 = EXTRAS.colegial, AMIGA2 = EXTRAS.casacoVermelho, AMIGA3 = EXTRAS.amiga, CARA = EXTRAS.rival;
const PARCEIRO1 = EXTRAS.moletomVerde, PARCEIRO2 = EXTRAS.amigo;

// balada (kitvida.balada): sofá VIP x -4,4..-3,5 / z -4,6..-1; mesa VIP x -3,2..-2,4 / z -3,6..-2,4; corda em x = -1,9
// (z -0,6..-3,4); bar x 3,0..3,6 / z -5..-1,4; cabine do DJ z < -5,2; dançarinos do fundo em z -4,6..-4,1.
// Bonecos ≥ 0,4 m das caixas e ≥ 0,55 m um do outro (regras 31/34).
const THEO: V3 = [0.9, 0, -1.0];
const LIA_P: V3 = [-0.5, 0, -1.6], A1_P: V3 = [0.15, 0, -1.75];
const LIA_V: V3 = [-2.45, 0, -1.5], A1_V: V3 = [-3.05, 0, -1.8], A2_V: V3 = [-3.1, 0, -0.9];
const THEO_B: V3 = [-0.9, 0, -0.9];
const A1: V3 = [-1.0, 0, -2.0], A2: V3 = [-0.3, 0, -2.5], A3: V3 = [-1.55, 0, -1.25];
const LIA_M: V3 = [0.2, 0, -1.15];
const CANTO: V3 = [2.2, 0, 0.6];
// dança dos "bonecos" (fios): todos no mesmo tempo, iguais
const PISTA: V3[] = [[-0.9, 0, -2.3], [-0.2, 0, -2.6], [0.5, 0, -2.3], [-0.55, 0, -1.6]];
// quartoManha: parapeito z -3..-2,75, balcão x 2,2..3,8 / z 0,5..2,6
const LIA16: V3 = [-0.25, 0, -0.7], THEO16: V3 = [0.6, 0, -0.7];
// rua (kitcidade.ruaNoite): faixa do carro em x ≈ 1,4; muros em x = -3,6
const RUA_X = -1.0;

// momentos (tempo da narração, relativos à cena)
const CLICK = 7.95 - 4.96; // a foto instantânea aos 16
const BAIXA = 12.6 - 9.12; // o celular para de gravar: o sorriso cai
const VOCE = [0.9, 1.6, 2.3]; // "you, and you, and you" no refrão (picos da música)

type Close = "bolso" | "bolsoFoto" | "polaroid" | "fios" | "vidro";
type Cena = {
  a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK;
  close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir";
};

const CENAS: Cena[] = [
  { // 1. abertura: cartão da música sobre a mão dele no bolso (close desenhado); corte para o rosto, flashes atrás
    a: 0, nome: "balada", close: "bolso", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "linha"], [3.2, "olhaLado"]]), maos: "bolso", look: t > 3.2 ? -1 : 0 }), onde: () => THEO },
      { o: AMIGA1, f: (t) => ({ ...vivo(11, t), expr: "feliz", maos: "camera", facing: 1 }), onde: () => [-0.2, 0, -2.7] },
      { o: AMIGA2, f: (t) => ({ ...vivo(13, t), expr: "grin", maos: "camera", facing: -1 }), onde: () => [0.5, 0, -3.1] },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO, 0.15), empurra: 0.06 }])(t),
  },
  { // 2. aos 16: os dois rindo no quarto de manhã; ela tira a foto instantânea (clarão)
    a: T(4.96), nome: "quartoManha", trans: "folha", canto: "topoEsq",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "feliz"], [1.2, "estrelas"], [CLICK, "piscadinha"]]), maos: t < CLICK - 0.4 ? "peito" : "camera" }), onde: () => LIA16,
        escala: (t) => amassaEstica(t, [{ t: 1.2, tipo: "estica", forca: 0.12 }, { t: CLICK, tipo: "amassa", forca: 0.08 }]) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "feliz"], [1.16, "estrelas"], [CLICK, "feliz"]]), maos: t < CLICK ? "peito" : "paz" }), onde: () => THEO16,
        escala: (t) => amassaEstica(t, [{ t: 1.16, tipo: "estica", forca: 0.12 }, { t: CLICK, tipo: "pousa", forca: 0.08 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.18, 0, -0.7], 3.0), empurra: 0.04 }, { t0: 2.18, cam: closeDe(LIA16, -0.1), empurra: 0.06 }, { t0: CLICK + 0.2, cam: closeDe(THEO16, 0.1), empurra: 0.06 }])(t),
  },
  { // 3. aos 19: a Lia e a amiga gravando story, sorriso enorme; a gravação para e o rosto cai num estalo
    a: T(9.12), nome: "balada", trans: "folha", canto: "topoDir",
    elenco: [
      { o: LIA19, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "feliz"], [1.0, "piscadinha"], [BAIXA, "tedio"]]), maos: t < BAIXA ? "camera" : "segurar" }), onde: () => LIA_P,
        escala: (t) => amassaEstica(t, [{ t: BAIXA, tipo: "amassa", forca: 0.1 }]) },
      { o: AMIGA1, f: (t) => ({ ...vivo(11, t), facing: -1, expr: ex(t, [[0, "grin"], [BAIXA + 0.05, "tedio"], [3.9, "emburrado"]]), maos: t < BAIXA ? "paz" : "peito" }), onde: () => A1_P,
        escala: (t) => amassaEstica(t, [{ t: BAIXA + 0.05, tipo: "amassa", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([-0.17, 0, -1.67], 3.0), empurra: 0.04 }, { t0: 2.44, cam: closeDe(LIA_P, -0.1), empurra: 0.06 }, { t0: 3.9, cam: closeDe(A1_P, 0.1), empurra: 0.06 }])(t),
  },
  { // 4. a mesa de 10 mil no camarote (copos: impacto); o Theo do lado de fora da corda prova a bebida aguada
    a: T(14.54), nome: "balada", canto: "topoEsq",
    elenco: [
      { o: LIA19, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "feliz"], [1.14, "estrelas"]]), maos: "camera", headTilt: batida(t, 6) }), onde: () => LIA_V },
      { o: AMIGA1, f: (t) => ({ ...vivo(11, t), facing: 1, expr: "grin", maos: t > 1.0 && t < 1.6 ? "acenar" : "segurar" }), onde: () => A1_V,
        escala: (t) => amassaEstica(t, [{ t: 1.14, tipo: "estica", forca: 0.12 }]) },
      { o: AMIGA2, f: (t) => ({ ...vivo(13, t), facing: -1, expr: "feliz", maos: t > 1.0 && t < 1.6 ? "acenar" : "paz" }), onde: () => A2_V,
        escala: (t) => amassaEstica(t, [{ t: 1.14, tipo: "estica", forca: 0.12 }]) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "linha"], [4.34, "annoyed"], [5.78, "tedio"]]), maos: "segurar",
          sinal: t > 5.78 ? "reticencias" : undefined, sinalT: Math.min(1, (t - 5.78) * 5) }), onde: () => THEO_B,
        escala: (t) => amassaEstica(t, [{ t: 4.34, tipo: "amassa", forca: 0.12 }]),
        inclina: (t) => (t > 4.34 && t < 5.78 ? -0.07 * estalo(t, 4.34, 0.1, 0.04) : 0) },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: { pos: [-2.3, 1.3, 1.7], look: [-2.75, 0.9, -1.5], fov: 46 }, empurra: 0.04 },
      { t0: 2.38, cam: { pos: [0.0, 1.25, 2.0], look: [-1.6, 0.9, -1.2], fov: 46 }, empurra: 0.03 },
      { t0: 4.34, cam: closeDe(THEO_B, 0.15), empurra: 0.07, treme: 0.1 },
    ])(t),
  },
  { // 5. os amigos dela cochichando, olhando o moletom e o fone; corte pro close dele
    a: T(22.42), nome: "balada", canto: "topoDir",
    elenco: [
      { o: AMIGA1, f: (t) => ({ ...vivo(11, t), facing: 1, expr: ex(t, [[0, "olhaLado"], [1.2, "grin"]]), maos: "peito", look: 1 }), onde: () => A1 },
      { o: AMIGA2, f: (t) => ({ ...vivo(13, t), facing: -1, expr: ex(t, [[0, "grin"], [1.0, "olhaLado"]]), maos: "rosto", look: 1 }), onde: () => A2 },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "annoyed"], [3.0, "emburrado"]]), maos: "bolso", look: -1 }), onde: () => THEO,
        escala: (t) => amassaEstica(t, [{ t: 2.38, tipo: "estica", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([-0.65, 0, -2.25], 2.9, -0.2, 40), empurra: 0.05 }, { t0: 2.38, cam: closeDe(THEO, 0.15), empurra: 0.07 }])(t),
  },
  { // 6. "muda": ela estica a mão pro fone dele (fundo de emoção "raio"); ele segura o fone de volta
    a: T(27.10), nome: "balada", canto: "topoEsq",
    elenco: [
      { o: LIA19, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "annoyed"], [1.86, "olhosGrandes"]]), reach: t > 1.0 && t < 1.86 ? 1 : undefined, maos: t > 1.86 ? "peito" : undefined }), onde: () => LIA_M,
        escala: (t) => amassaEstica(t, [{ t: 1.0, tipo: "estica", forca: 0.1 }]), inclina: (t) => (t > 1.0 && t < 1.86 ? -0.08 * estalo(t, 1.0, 0.1, 0.05) : 0) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "olhaLado"], [1.86, "determined"]]), maos: t > 1.86 ? "orelha" : "bolso", headTilt: t > 1.86 ? -6 : 0 }), onde: () => THEO,
        escala: (t) => amassaEstica(t, [{ t: 1.86, tipo: "amassa", forca: 0.12 }, { t: 1.86, tipo: "estica", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_M, -0.1), empurra: 0.06 }, { t0: 1.86, cam: closeDe(THEO, 0.15), empurra: 0.08, treme: 0.15 }, { t0: 2.66, cam: doisDe([0.55, 0, -1.07], 3.0), empurra: 0.04 }])(t),
  },
  { // 7. ele responde com uma música: põe o fone (banner desce)
    a: T(31.30), nome: "balada", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "determined"], [1.74, "smile_closed"]]), maos: "orelha", sinal: t > 1.74 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.74) * 5) }), onde: () => THEO,
        escala: (t) => amassaEstica(t, [{ t: 1.74, tipo: "estica", forca: 0.1 }]) },
      { o: LIA19, f: (t) => ({ ...vivo(5, t), facing: 1, expr: "annoyed" }), onde: () => LIA_M },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO, 0.2), empurra: 0.08 }])(t),
  },
  { // 8. refrão sozinho: "você (impacto), e você, e você" — cortes secos para cada amigo; ele dá as costas pra eles
    a: SPLIT, nome: "balada", canto: "topoEsq",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "annoyed"], [3.0, "emburrado"], [4.0, "smile_closed"]]),
          mode: t > 4.0 ? "anda" : undefined, phase: passo(t - 4.0, 0.55), maos: t < 3.0 ? "acenar" : "bolso" }),
        onde: () => [THEO[0], 0, THEO[2]], // (posição ajustada abaixo pelo `ondeTheo8`)
        escala: (t) => amassaEstica(t, [...VOCE.map((v) => ({ t: v, tipo: "pousa" as const, forca: 0.1 })), { t: 4.0, tipo: "estica", forca: 0.08 }]) },
      { o: AMIGA1, f: (t) => ({ ...vivo(11, t), facing: 1, expr: ex(t, [[0, "grin"], [VOCE[0], "olhosGrandes"], [3.0, "annoyed"]]) }), onde: () => A1,
        escala: (t) => amassaEstica(t, [{ t: VOCE[0], tipo: "amassa", forca: 0.14 }]) },
      { o: AMIGA2, f: (t) => ({ ...vivo(13, t), facing: 1, expr: ex(t, [[0, "grin"], [VOCE[1], "assustado"], [3.0, "emburrado"]]) }), onde: () => A2,
        escala: (t) => amassaEstica(t, [{ t: VOCE[1], tipo: "amassa", forca: 0.14 }]) },
      { o: AMIGA3, f: (t) => ({ ...vivo(17, t), facing: 1, expr: ex(t, [[0, "feliz"], [VOCE[2], "olhosGrandes"], [3.0, "annoyed"]]) }), onde: () => A3,
        escala: (t) => amassaEstica(t, [{ t: VOCE[2], tipo: "amassa", forca: 0.14 }]) },
      { o: LIA19, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "annoyed"], [4.2, "olhosGrandes"]]), maos: t > 4.2 ? "peito" : undefined }), onde: () => LIA_M },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: closeDe(THEO, 0.15), empurra: 0.05 },
      { t0: VOCE[0], cam: closeDe(A1, -0.1), empurra: 0.08, treme: 0.2 },
      { t0: VOCE[1], cam: closeDe(A2, 0.1), empurra: 0.08, treme: 0.2 },
      { t0: VOCE[2], cam: closeDe(A3, -0.1), empurra: 0.08, treme: 0.2 },
      { t0: 3.0, cam: doisDe([-0.3, 0, -1.6], 4.2, 0.5, 48), empurra: 0.03 },
      { t0: 4.0, cam: { pos: [0.95, 1.3, 4.2], look: [0.9, 0.95, -0.8], fov: 46 }, empurra: 0.04 },
    ])(t),
  },
  { // 9a. fato: o blackbear quase morreu de tanta festa — o Theo no canto olhando a balada de longe
    a: T(35.34), nome: "balada", trans: "pincel", cor: "#1a0e2a", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "pensativo"], [3.0, "linha"], [5.32, "olhaBaixo"]]), maos: "bolso" }), onde: () => CANTO },
      ...[LIA19, AMIGA1, AMIGA2, AMIGA3].map((o, k): Ator => ({ o, f: (t) => ({ ...vivo(5 + k * 6, t), facing: k % 2 ? -1 : 1, expr: k === 0 ? "feliz" : "grin", maos: k === 1 ? "camera" : undefined, headTilt: batida(t, 7) }), onde: (t) => [PISTA[k][0] + batida(t, 0.05), 0, PISTA[k][2]], escala: (t) => amassaEstica(t, batidas(0, 7)) })),
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [3.0, 2.7, 3.8], look: [-0.2, 0.8, -2.4], fov: 52 }, empurra: 0.04 }, { t0: 2.16, cam: closeDe(CANTO, 0.1), empurra: 0.05 }, { t0: 5.32, cam: { pos: [3.0, 2.7, 3.8], look: [-0.2, 0.8, -2.4], fov: 52 }, empurra: 0.03 }])(t),
  },
  { // 9b. "dando as costas praquele mundo": os convidados dançam iguais, presos a fios de marionete (como no clipe)
    a: T(42.18), nome: "balada", canto: "topoEsq", close: "fios",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "pensativo"], [0.96, "determined"]]), maos: "bolso" }), onde: () => CANTO },
      ...[LIA19, AMIGA1, AMIGA2, AMIGA3].map((o, k): Ator => ({ o, f: (t) => ({ ...vivo(5 + k * 6, t), expr: "tedio", headTilt: batida(t, 9, 0.45) }), onde: (t) => [PISTA[k][0] + batida(t, 0.07, 0.45), 0, PISTA[k][2]], escala: (t) => amassaEstica(t, batidas(0, 5, 0.45, 0.08)), inclina: (t) => batida(t, 0.06, 0.45) })),
    ],
    cam: (t) => cortes([{ t0: 0, cam: FIOS_CAM, empurra: 0.03 }, { t0: 0.96, cam: closeDe(CANTO, 0.1), empurra: 0.06 }, { t0: 2.96, cam: FIOS_CAM, empurra: 0.04 }])(t),
  },
  { // 9c. "a primeira banda dele: Polaroid" — a foto aparece no bolso dele (close desenhado)
    a: T(46.22), nome: "balada", close: "bolsoFoto", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: "olhaBaixo", maos: "bolso" }), onde: () => CANTO }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(CANTO, 0.1), empurra: 0.06 }])(t),
  },
  { // 10. quinta à noite: pelo vidro do camarote, a Lia rindo pra um cara qualquer; close dele (fundo "nuvem")
    a: T(50.78), nome: "balada", close: "vidro", canto: "topoEsq",
    elenco: [
      { o: LIA19, f: (t) => ({ ...vivo(5, t), facing: -1, expr: ex(t, [[0, "feliz"], [1.6, "piscadinha"]]), maos: "peito" }), onde: () => LIA_V },
      { o: CARA, f: (t) => ({ ...vivo(19, t), facing: 1, expr: "grin", maos: "segurar" }), onde: () => A1_V },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "olhosGrandes"], [3.5, "marejado"]]), maos: "peito", blink: t > 3.5 ? false : undefined }), onde: () => THEO_B,
        escala: (t) => amassaEstica(t, [{ t: 3.04, tipo: "amassa", forca: 0.12 }]), inclina: (t) => (t > 3.04 ? 0.05 * estalo(t, 3.04, 0.12, 0.05) : 0) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [-2.3, 1.2, 1.2], look: [-2.75, 0.95, -1.65], fov: 42 }, empurra: 0.05 }, { t0: 3.04, cam: closeDe(THEO_B, 0.15), empurra: 0.08, treme: 0.15 }])(t),
  },
  { // 11. a foto (close desenhado, impacto): os dois aos 16; ele deixa a foto na bolsa dela e vai embora
    a: T(54.92), nome: "balada", close: "polaroid", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: "linha", maos: "bolso", mode: t > 7.0 ? "anda" : undefined, phase: passo(t - 7.0, 0.6) }), onde: (t) => [THEO_B[0], 0, THEO_B[2] + anda(t - 7.0, 0.6)] }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [-0.9, 1.3, 3.6], look: [-0.9, 0.95, -0.9], fov: 44 }, empurra: 0.03 }])(t),
  },
  { // 12. na rua, os amigos chatos dele esperam fazendo palhaçada; ele chega, aumenta o som e eles dançam torto
    a: T(63.14), nome: "ruaNoite", trans: "pincel", cor: "#0e1430", canto: "topoEsq",
    elenco: [
      { o: PARCEIRO1, f: (t) => ({ ...vivo(7, t), facing: 1, expr: ex(t, [[0, "grin"], [3.6, "estrelas"]]), maos: t < 3.6 ? "acenar" : "pazDupla", headTilt: batida(t, 8, 0.48), pulo: t > 3.6 ? Math.max(0, Math.sin((t - 3.6) * 6.5)) * 0.12 : 0 }), onde: () => [RUA_X - 0.65, 0, -2.4] },
      { o: PARCEIRO2, f: (t) => ({ ...vivo(9, t), facing: -1, expr: ex(t, [[0, "laugh"], [3.6, "feliz"]]), maos: t < 3.6 ? "peito" : "paz", headTilt: batida(t, -8, 0.48, 0.24), pulo: t > 3.6 ? Math.max(0, Math.sin((t - 3.6) * 6.5 + 1.5)) * 0.12 : 0 }), onde: () => [RUA_X + 0.65, 0, -2.4] },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "smile_closed"], [2.0, "feliz"], [3.6, "estrelas"]]), mode: t < 2.0 ? "anda" : undefined, phase: passo(t, 0.7),
          maos: t < 2.76 ? "bolso" : "orelha", headTilt: t > 3.6 ? batida(t, 8, 0.48) : 0 }),
        onde: (t) => [RUA_X, 0, -4.0 + Math.min(1.4, anda(t, 0.7))], escala: (t) => amassaEstica(t, [{ t: 2.76, tipo: "estica", forca: 0.1 }, ...batidas(3.6, 5.5, 0.48)]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([RUA_X, 0, -2.8], 3.8, 0.2, 44), empurra: 0.04 }, { t0: 3.6, cam: closeDe([RUA_X, 0, -2.6], 0.1), empurra: 0.07, treme: 0.1 }, { t0: 4.6, cam: doisDe([RUA_X, 0, -2.6], 3.6, -0.3, 46), empurra: 0.04 }])(t),
  },
  { // 13. lá dentro, a Lia acha a foto: o celular abaixado, ela não posta nada
    a: T(68.60), nome: "balada", trans: "pincel", cor: "#2a1438", canto: "topoDir",
    elenco: [{ o: LIA19, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "olhosGrandes"], [1.2, "olhaBaixo"], [2.26, "marejado"]]), maos: "segurar", blink: t > 2.26 ? false : undefined, headTilt: t > 1.2 ? 5 : 0 }), onde: () => LIA_V,
      escala: (t) => amassaEstica(t, [{ t: 0.1, tipo: "amassa", forca: 0.1 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_V, 0.15), empurra: 0.05 }, { t0: 2.26, cam: closeDe(LIA_V, -0.1), empurra: 0.07 }])(t),
  },
  { // 14. os três indo embora pela rua, dançando de costas; a câmera recua (regra 32); a música fecha + cartão final
    a: T(73.38), nome: "ruaNoite", trans: "pincel", cor: "#0e1430", canto: "topoEsq",
    elenco: [-0.6, 0, 0.6].map((dx, k): Ator => ({ o: [PARCEIRO1, GAROTO, PARCEIRO2][k], f: (t) => ({ ...vivo([7, 3, 9][k], t), back: true, mode: "anda", phase: passo(t, 0.45, k * 0.3), headTilt: batida(t, 6, 0.5, k * 0.17) }),
      onde: (t) => [RUA_X + dx, 0, -2.4 - anda(t, 0.45)] })),
    cam: (t) => { const z = -2.4 - anda(t, 0.45) * 0.6; return { pos: [RUA_X + 0.2, 1.35, z + 4.0], look: [RUA_X, 1.0, z - 2], fov: 46 }; },
  },
];
const FIOS_CAM: Plano = { pos: [0.4, 1.5, 2.7], look: [-0.3, 1.0, -2.2], fov: 48 };

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const FOTO = nt(54.92) + 0.15;
const EFEITOS = {
  impactos: [{ s: T(4.96) + CLICK, x: 380, y: 900, cor: "#ffffff" }, { s: T(14.54) + 1.14, x: 300, y: 1000, cor: "#ffd84a" }, { s: SPLIT + VOCE[0], x: 540, y: 950, cor: "#ff8ad8" }, { s: FOTO, x: 540, y: 900, cor: "#ffe0a0" }],
  fundos: [{ de: T(28.24), ate: T(29.76), simbolo: "raio" as const, cor: "#f0c04a" }, { de: T(53.92), ate: T(54.9), simbolo: "nuvem" as const, cor: "#7a8ab0" }],
  tremores: [{ de: T(14.54) + 1.14, ate: T(14.54) + 1.4, forca: 8 }, ...VOCE.map((v) => ({ de: SPLIT + v, ate: SPLIT + v + 0.2, forca: 11 })), { de: FOTO, ate: FOTO + 0.35, forca: 12 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
/** o Theo do refrão: parado até dar as costas, depois sai andando na direção da câmera (para a saída) */
const ondeTheo8 = (t: number): V3 => [THEO[0], 0, THEO[2] + anda(t - 4.0, 0.55)];
CENAS[7].elenco[0].onde = (t) => ondeTheo8(t);
const T_MUSICA = T(31.30), T_FIM = nt(FIM_NARRACAO) + 0.3;

// ---------------- closes desenhados ----------------
const INK = "#1c1220";
/** a foto instantânea: moldura branca, os dois aos 16 rindo num quarto de manhã (desenho próprio) */
const desenhaFoto = (g: CanvasRenderingContext2D, cx: number, cy: number, w: number, rot: number) => {
  const h = w * 1.2;
  g.save(); g.translate(cx, cy); g.rotate(rot);
  g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(-w / 2 + 14, -h / 2 + 18, w, h);
  g.fillStyle = "#fbf8f0"; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = INK; g.lineWidth = w * 0.02; g.strokeRect(-w / 2, -h / 2, w, h);
  const iw = w * 0.86, ix = -iw / 2, iy = -h / 2 + w * 0.07;
  const sol = g.createLinearGradient(0, iy, 0, iy + iw); sol.addColorStop(0, "#ffd9a0"); sol.addColorStop(1, "#ff9e7a"); g.fillStyle = sol; g.fillRect(ix, iy, iw, iw);
  g.fillStyle = "rgba(255,255,230,.35)"; g.beginPath(); g.moveTo(ix + iw * 0.6, iy); g.lineTo(ix + iw, iy); g.lineTo(ix + iw * 0.7, iy + iw); g.lineTo(ix + iw * 0.3, iy + iw); g.fill();
  const u = iw / 100;
  // os dois: cabeças redondas, rindo de boca aberta (ela: franja e cabelo comprido; ele: cabelo de tufos e fone azul)
  for (const [x, ela] of [[34, true], [68, false]] as [number, boolean][]) {
    const X = ix + x * u, Y = iy + 52 * u;
    g.fillStyle = ela ? "#e8709a" : "#22222a"; g.beginPath(); g.ellipse(X, Y + 40 * u, 20 * u, 18 * u, 0, Math.PI, 0); g.fill();
    if (ela) { g.fillStyle = "#1a1418"; g.beginPath(); g.ellipse(X, Y + 4 * u, 21 * u, 30 * u, 0, 0, 7); g.fill(); }
    g.fillStyle = "#ffe4cc"; g.beginPath(); g.arc(X, Y, 16 * u, 0, 7); g.fill(); g.lineWidth = 1.6 * u; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "#1a1418";
    if (ela) { g.beginPath(); g.ellipse(X, Y - 11 * u, 17 * u, 8 * u, 0, Math.PI, 0); g.fill(); }
    else { for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(X + k * 7 * u, Y - 13 * u, 7 * u, 0, 7); g.fill(); } }
    if (!ela) { g.strokeStyle = "#3a7aff"; g.lineWidth = 3.2 * u; g.beginPath(); g.arc(X, Y + 17 * u, 13 * u, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 1.6 * u; // olhos fechados de rir (^ ^) e boca aberta
    for (const dx of [-6, 6]) { g.beginPath(); g.arc(X + dx * u, Y - 1 * u, 3 * u, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = "#c83a4a"; g.beginPath(); g.ellipse(X, Y + 6 * u, 5 * u, 4.2 * u, 0, 0, Math.PI); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,120,140,.5)"; for (const dx of [-10, 10]) { g.beginPath(); g.ellipse(X + dx * u, Y + 4 * u, 3.4 * u, 2 * u, 0, 0, 7); g.fill(); }
  }
  g.fillStyle = "#2a2a6a"; g.font = `italic 700 ${w * 0.075}px 'Segoe Print', 'Comic Sans MS', cursive`; g.textAlign = "center"; g.fillText("nós, 16 ♥", 0, h / 2 - w * 0.07);
  g.restore();
};
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
/** a mão dele dentro do bolso do moletom, apertando a foto (`sai` 0..1 = quanto a foto aparece) */
const Bolso: React.FC<{ t: number; sai: number; vis: number }> = ({ t, sai, vis }) => {
  const el = useCanvas((g) => {
    const fundo = g.createRadialGradient(540, 900, 100, 540, 900, 1100); fundo.addColorStop(0, "#3a1a5a"); fundo.addColorStop(1, "#0c0618"); g.fillStyle = fundo; g.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 7; i++) { const k = Math.floor(t * 6 + i * 3) % 9; if (k > 1) continue; const x = 120 + ((i * 377) % 860), y = 200 + ((i * 211) % 700); const gl = g.createRadialGradient(x, y, 0, x, y, 160); gl.addColorStop(0, "rgba(255,255,255,.9)"); gl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gl; g.fillRect(x - 160, y - 160, 320, 320); } // flashes de celular
    g.lineJoin = "round"; g.fillStyle = "#1e1e26"; g.strokeStyle = INK; g.lineWidth = 12;
    g.beginPath(); g.roundRect(100, 560, 880, 1500, 120); g.fill(); g.stroke(); // o moletom
    g.strokeStyle = "#34343e"; g.lineWidth = 6; for (const x of [440, 640]) { g.beginPath(); g.moveTo(x, 560); g.lineTo(x + (x - 540) * 0.1, 900); g.stroke(); } // cordões
    // a foto saindo do bolso
    desenhaFoto(g, 640 + 30 * sai, 1150 - 330 * sai, 330, -0.18 + 0.1 * sai);
    // bolso canguru por cima da foto
    g.fillStyle = "#26262e"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(230, 1180); g.lineTo(850, 1180); g.lineTo(930, 1560); g.lineTo(150, 1560); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 4; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(250, 1205); g.lineTo(830, 1205); g.stroke(); g.setLineDash([]);
    // a mão apertando (nós dos dedos à mostra, tremendo de leve)
    const tr = Math.sin(t * 40) * 3;
    g.fillStyle = "#ffe2c2"; g.strokeStyle = INK; g.lineWidth = 10;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(470 + k * 62 + tr, 1190, 34, 26, 0, Math.PI, 0); g.fill(); g.stroke(); }
  }, [t, sai]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** a foto em close grande (revelação) e depois indo para dentro da bolsa dela */
const Polaroid: React.FC<{ t: number }> = ({ t }) => {
  const NA_BOLSA = 59.78 - 54.92, FIM = 61.82 - 54.92;
  const el = useCanvas((g) => {
    const fundo = g.createRadialGradient(540, 900, 50, 540, 900, 1100); fundo.addColorStop(0, "#5a2a6a"); fundo.addColorStop(1, "#120818"); g.fillStyle = fundo; g.fillRect(0, 0, 1080, 1920);
    if (t < NA_BOLSA) {
      const pop = Math.min(1, t / 0.15), e = estalo(t, 0, 0.12, 0.05);
      desenhaFoto(g, 540, 930, 700 * (0.7 + 0.3 * e) * pop + 1, -0.06 + 0.04 * Math.sin(t * 1.3));
    } else {
      // a bolsa cara dela (rosa, matelassê, sem marca) e a foto descendo para dentro
      const u = Math.min(1, (t - NA_BOLSA) / 1.2), e = u * u * (3 - 2 * u);
      g.lineJoin = "round"; g.fillStyle = "#f08ab8"; g.strokeStyle = INK; g.lineWidth = 14;
      g.beginPath(); g.ellipse(540, 820, 210, 170, 0, Math.PI, 0); g.lineWidth = 22; g.strokeStyle = "#e0b040"; g.stroke(); // alça dourada
      desenhaFoto(g, 540, 700 + 520 * e, 380, -0.12 + 0.1 * e);
      g.strokeStyle = INK; g.lineWidth = 14; g.fillStyle = "#f08ab8"; g.beginPath(); g.roundRect(220, 1000, 640, 560, 60); g.fill(); g.stroke();
      g.strokeStyle = "rgba(160,40,100,.45)"; g.lineWidth = 5; // matelassê
      for (let k = -6; k < 10; k++) { g.beginPath(); g.moveTo(220 + k * 80, 1000); g.lineTo(220 + k * 80 + 560, 1560); g.stroke(); g.beginPath(); g.moveTo(860 - k * 80, 1000); g.lineTo(860 - k * 80 - 560, 1560); g.stroke(); }
      g.fillStyle = "#e0b040"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(490, 1060, 100, 60, 12); g.fill(); g.stroke(); // fecho
    }
  }, [t]);
  const vis = t < FIM - 0.25 ? 1 : Math.max(0, 1 - (t - (FIM - 0.25)) / 0.25);
  if (vis <= 0) return null;
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** os convidados presos a fios de marionete (projeção 3D -> tela das cabeças, com a mesma dança) + a cruzeta no topo */
const proj = (cam: CamK, p: V3): [number, number] => {
  const c = new THREE.PerspectiveCamera(cam.fov, 1080 / 1920, 0.1, 100); c.position.set(...cam.pos); c.lookAt(...cam.look); c.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(c); return [((v.x + 1) / 2) * 1080, ((1 - v.y) / 2) * 1920];
};
const Fios: React.FC<{ t: number; cam: CamK; vis: number }> = ({ t, cam, vis }) => {
  const cabecas = PISTA.map((p) => proj(cam, [p[0] + batida(t, 0.07, 0.45), 1.38, p[2]]));
  const desce = Math.min(1, t / 0.5);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: vis }}>
      {cabecas.map(([x, y], k) => { const topo = 40 + (k % 2) * 30; return (
        <g key={k}>
          <line x1={x + batida(t, 18, 0.45)} y1={topo} x2={x} y2={topo + (y - topo) * desce} stroke="#f4eee0" strokeWidth={5} opacity={0.85} />
          <rect x={x - 70 + batida(t, 18, 0.45)} y={topo - 10} width={140} height={16} rx={4} fill="#8a5a3a" stroke={INK} strokeWidth={5} />
        </g>
      ); })}
    </svg>
  );
};
/** quadro dentro do quadro: o vidro do camarote (batente escuro + reflexo) */
const Vidro: React.FC<{ vis: number }> = ({ vis }) => (
  <AbsoluteFill style={{ opacity: vis, pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, border: "70px solid #140a1e", borderTopWidth: 180, borderBottomWidth: 260, boxShadow: `inset 0 0 0 10px ${INK}` }} />
    <div style={{ position: "absolute", left: 70, top: 180, right: 70, bottom: 260, background: "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,.16) 36%, rgba(255,255,255,0) 44%, rgba(255,255,255,0) 60%, rgba(255,255,255,.1) 64%, rgba(255,255,255,0) 70%)" }} />
  </AbsoluteFill>
);

// ---------------- composição ----------------
export const HotGirlBummer: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("hot-girl-bummer");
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
  if (c.close === "bolso") close = <Bolso t={t} sai={0.08} vis={t < 1.9 ? 1 : Math.max(0, 1 - (t - 1.9) / 0.2)} />;
  if (c.close === "bolsoFoto" && t > 1.1) close = <Bolso t={t} sai={Math.min(1, (t - 1.1) / 1.2)} vis={Math.min(1, (t - 1.1) / 0.15)} />;
  if (c.close === "polaroid") close = <Polaroid t={t} />;
  if (c.close === "fios") { const no = (t < 0.96 || t >= 2.96) ? 1 : 0; if (no) close = <Fios t={t} cam={c.cam(t)} vis={1} />; }
  if (c.close === "vidro" && t < 3.04) close = <Vidro vis={1} />;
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
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="HOT GIRL BUMMER" artista="blackbear" cor="#b86aff" />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "BLACKBEAR / HOT GIRL BUMMER", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Hot Girl Bummer" subtitulo="blackbear" detalhe="Everything Means Nothing (2020)" imagem="hot-girl-bummer/banner.png" cor="#b86aff" duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={HGB_FRAMES + 1} pergunta="" compartilhar={{ musica: "Hot Girl Bummer", artista: "blackbear" }} cor="#b86aff" />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const HotGirlBummerAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = HGB_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.1), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 20, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("hot-girl-bummer/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("hot-girl-bummer/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("hot-girl-bummer/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

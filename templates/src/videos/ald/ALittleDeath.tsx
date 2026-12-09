// "A Little Death" (The Neighbourhood, 2013): a placa de vaga de um hotel velho acende; a Lia e o Theo pegam um quarto
// pra dois (cano com mofo, ninguém liga; o vizinho bate e ninguém abre). No rádio, a música; eles dançam a noite inteira
// e da rua só se veem duas sombras na janela. Refrão sozinho (narração para, música sobe). Fato: primeiro disco (2013),
// 400 milhões de plays. Fim: o olhar dela "mata" ele (a pequena morte do título) e a placa de vaga apaga; a música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha.
// Kit vivo (comum/CenaViva) como btf/BackToFriends. Narração: public/a-little-death/narracao.mp3 (52,3 s), cortada em
// SPLIT e retomada PAUSE s depois; no fim a música toca sozinha CAUDA s.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { LUZ_TODOS, TODOS_CENARIOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3, Mat, Montado } from "../comum/kitcenarios";
import { fasePasso, estalo, amassaEstica, camCortes, Plano } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 26.56, PAUSE = 7.0, FIM_NARRACAO = 52.3, CAUDA = 4.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const ALD_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = ALD_FRAMES / FPS;

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const em = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, 0, p[2] + dz];
const mira = (p: V3, dist: number, lado = 0, h = 0.95, alvoH = 0.85, fov = 40): CamK => ({ pos: [p[0] + lado, p[1] + h, p[2] + dist], look: [p[0], p[1] + alvoH, p[2]], fov });
const empurra = (c: CamK, u: number, k = 0.12): CamK => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k * u, c.pos[1] + (c.look[1] - c.pos[1]) * k * u, c.pos[2] + (c.look[2] - c.pos[2]) * k * u] });
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
/** passo sincronizado com o deslocamento (regra 14): ~0,35 m por passo */
const PASSO = 0.35;
const passo = (t: number, vel: number, seed = 0) => fasePasso(t, vel / PASSO, 8, seed);
/** sai do parado e chega à velocidade aos poucos (regra 42) */
const anda = (t: number, vel: number, r = 0.5) => (t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));
/** batida da dança: a pose SEGURA e ESTALA para o outro lado a cada `p` s (estalo, regra 37), nunca seno liso */
const batida = (t: number, amp: number, p = 0.55, fase = 0) => {
  if (t < fase) return amp;
  const i = Math.floor((t - fase) / p), lado = (k: number) => (k % 2 === 0 ? -1 : 1) * amp;
  return lado(i - 1) + (lado(i) - lado(i - 1)) * estalo(t, fase + i * p, 0.1, 0.05);
};

type Close = "fachadaAcende" | "chave" | "radio" | "janela" | "fachadaApaga";
type Cena = {
  a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number, d: number, l: Record<string, V3>) => CamK;
  close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir";
};
const T = (n: number) => nt(n);

// quarto (kitcenarios.quarto): cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45; janela no fundo (z -2,2).
// Bonecos com o centro ≥ 0,7 m das caixas (regras 31/34) e ≥ 0,8 m um do outro de mãos dadas (regra 35).
const DANCA: V3 = [0.45, 0, 0.3];
const ELA_D: V3 = [DANCA[0] - 0.43, 0, DANCA[2]], ELE_D: V3 = [DANCA[0] + 0.43, 0, DANCA[2]];
// rua (kitcidade.ruaNoite): carro na faixa x = 1,4 (até ~0,5), muros em x = -3,6; o casal vem pela esquerda da faixa.
const RUA_X = -1.0;

// planos (estilo feito à mão, regra 37): câmera por CORTES com empurrão curto; close de reação a ≥ 2,2 m, fov 38, y 1,0
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, 1.05, p[2] + 2.5], look: [p[0], 1.0, p[2]], fov: 38 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42): Plano => ({ pos: [p[0] + lado, 1.25, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;
/** batidas de impacto na dança: pousa (amassa e volta) a cada `p` s */
const batidas = (de: number, ate: number, p = 0.55, forca = 0.06) => { const m: { t: number; tipo: "pousa"; forca: number }[] = []; for (let x = de; x < ate; x += p) m.push({ t: x, tipo: "pousa", forca }); return m; };
// vizinho: três batidas na porta (ciclo curto de 3 desenhos) e o "Ninguém abriu"
const BATE = [0.25, 0.6, 0.95], NINGUEM = 12.06 - 10.32;
const VIZ: V3 = [1.15, 0, -5];
// cena 11: o olhar acerta ele
const OLHAR = 38.74 - 34.34;

const CENAS: Cena[] = [
  { // 1. a placa de vaga acende (close desenhado, impacto); a câmera desce e eles chegam pela rua, de frente
    a: 0, nome: "ruaNoite", close: "fachadaAcende", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", phase: passo(t, 0.5), expr: ex(t, [[0, "smile_closed"], [3.0, "feliz"]]), maos: "bolso" }), onde: (t) => [RUA_X - 0.43, 0, -3.4 + anda(t, 0.5)] },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), mode: "anda", phase: passo(t, 0.5, 0.5), expr: ex(t, [[0, "feliz"], [3.2, "smile_closed"]]), maos: "peito" }), onde: (t) => [RUA_X + 0.43, 0, -3.4 + anda(t, 0.5)] },
    ],
    cam: (t) => { const z = -3.4 + anda(t, 0.5); return { pos: [RUA_X + 0.2, 1.3, z + 3.6], look: [RUA_X, 0.9, z], fov: 44 }; },
  },
  { // 2. hotel velho: close dela com nojo do cano (reação); corte para os dois quando ela ri
    a: T(4.3), nome: "corredorAzul", trans: "pincel", cor: "#1a2240", canto: "topoEsq",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "annoyed"], [2.1, "feliz"]]), maos: t < 2.1 ? "peito" : "acenar", look: t < 2.1 ? -1 : 1, encolher: t < 2.1 ? 0.25 : 0 }), onde: () => [-0.65, 0, -2.6],
        escala: (t) => amassaEstica(t, [{ t: 2.1, tipo: "amassa", forca: 0.1 }, { t: 2.1, tipo: "estica", forca: 0.16 }]),
        inclina: (t) => (t < 2.1 ? 0.06 * estalo(t, 0.2, 0.12, 0.06) : 0.06 * (1 - estalo(t, 2.1, 0.12, 0.05))) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "smile_closed"], [2.2, "feliz"]]), maos: "segurar", look: -1 }), onde: () => [0.35, 0, -2.3] },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe([-0.65, 0, -2.6], 0.1), empurra: 0.06 }, { t0: 2.1, cam: doisDe([-0.15, 0, -2.45], 3.6, 0, 44), empurra: 0.04 }])(t),
  },
  { // 3. um quarto pra dois: a chave do 12 (close desenhado por cima do corredor)
    a: T(7.82), nome: "corredorAzul", close: "chave", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: "shy", maos: "segurar" }), onde: () => [0.2, 0, -2.3] }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.2, 0, -2.3], 3.0), empurra: 0.05 }])(t),
  },
  { // 4. o vizinho bate três vezes (estalo + tremor a cada batida); corte seco para o close dele: ninguém abriu ("?")
    a: T(10.32), nome: "corredorAzul", canto: "topoEsq",
    elenco: [{ o: EXTRAS.moletomVerde, f: (t) => {
        const bat = BATE.some((b) => t >= b - 0.08 && t < b + 0.1);
        return { ...vivo(7, t), facing: 1, expr: ex(t, [[0, "determined"], [NINGUEM, "annoyed"], [NINGUEM + 0.6, "tedio"]]), maos: t < NINGUEM ? "acenar" : "bolso", headTilt: bat ? 6 : 0,
          sinal: t > NINGUEM + 0.15 ? "reticencias" : undefined, sinalT: Math.min(1, (t - NINGUEM - 0.15) * 5) };
      }, onde: () => VIZ,
      escala: (t) => amassaEstica(t, [...BATE.map((b) => ({ t: b, tipo: "pousa" as const, forca: 0.07 })), { t: NINGUEM, tipo: "amassa", forca: 0.12 }, { t: NINGUEM, tipo: "estica", forca: 0.14 }]),
      inclina: (t) => (BATE.some((b) => t >= b - 0.08 && t < b + 0.1) ? -0.08 : 0) }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [-0.9, 1.35, -1.2], look: [1.15, 0.95, -5], fov: 42 }, empurra: 0.03 }, { t0: NINGUEM, cam: closeDe(VIZ, -0.5), empurra: 0.08, treme: 0.2 }])(t),
  },
  { // 5. no rádio, a música (close do rádio; depois os dois; corte no close dela piscando; banner)
    a: T(13.18), nome: "quarto", trans: "pincel", cor: "#2a1438", close: "radio", canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "feliz"], [2.2, "piscadinha"]]), maos: t < 2.2 ? "peito" : "paz", sinal: t > 1.7 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.7) * 4) }), onde: () => ELA_D,
        escala: (t) => amassaEstica(t, [{ t: 2.2, tipo: "estica", forca: 0.12 }]) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "smile_closed"], [2.4, "feliz"]]), maos: "orelha" }), onde: () => ELE_D },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe(DANCA, 3.3, 0.2), empurra: 0.04 }, { t0: 2.2, cam: closeDe(ELA_D, -0.1), empurra: 0.07 }])(t),
  },
  { // 6. dançaram a noite inteira: de mãos dadas, pose que segura e estala na batida; cortes dois -> close -> aberto
    a: T(16.6), nome: "quarto", canto: "topoEsq",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), reach: -1, expr: ex(t, [[0, "feliz"], [1.82, "apaixonado"], [3.0, "estrelas"]]), headTilt: batida(t, 7) }), onde: (t) => [ELA_D[0] + batida(t, 0.04), 0, ELA_D[2]],
        escala: (t) => amassaEstica(t, batidas(0, 4.2)) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), reach: 1, expr: ex(t, [[0, "apaixonado"], [2.4, "feliz"]]), headTilt: batida(t, -7, 0.55, 0.27) }), onde: (t) => [ELE_D[0] + batida(t, 0.04, 0.55, 0.27), 0, ELE_D[2]],
        escala: (t) => amassaEstica(t, batidas(0.27, 4.2)) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe(DANCA, 3.2, -0.5), empurra: 0.04 }, { t0: 1.82, cam: closeDe(ELA_D, -0.2), empurra: 0.06 }, { t0: 3.0, cam: doisDe(DANCA, 3.8, 0.6, 46), empurra: 0.03 }])(t),
  },
  { // 7. da rua, duas sombras na janela (quadro dentro do quadro, desenhado)
    a: T(20.74), nome: "ruaNoite", trans: "pincel", cor: "#0e1430", close: "janela", canto: "topoDir",
    elenco: [], cam: (_t, _d, l) => ({ pos: [0.4, 1.3, 7], look: [l.meio?.[0] ?? 0, 2.4, -14], fov: 50 }),
  },
  { // 8a. vivos: close dela rindo (reação)
    a: T(23.9), nome: "quarto", trans: "pincel", cor: "#2a1438", canto: "topoEsq",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "smile_closed"], [0.6, "feliz"]]), maos: t < 0.6 ? "peito" : "boca" }), onde: () => ELA_D,
        escala: (t) => amassaEstica(t, [{ t: 0.6, tipo: "estica", forca: 0.12 }]) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: "love" }), onde: () => ELE_D },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(ELA_D, -0.15), empurra: 0.06 }])(t),
  },
  { // 8b. ele olhando pra ela (coração)
    a: T(25.0), nome: "quarto", canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: 1, expr: "feliz" }), onde: () => ELA_D },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: "love", maos: "peito", sinal: "coracao", sinalT: Math.min(1, t * 6) }), onde: () => ELE_D,
        escala: (t) => amassaEstica(t, [{ t: 0.05, tipo: "estica", forca: 0.12 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(ELE_D, 0.15), empurra: 0.06 }])(t),
  },
  { // 9. refrão sozinho (sem narração, música sobe; impacto na entrada): corta no tempo da música, ele gira ela e abraça
    a: SPLIT, nome: "quarto", canto: "topoEsq",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), reach: t < 2.6 ? 1 : undefined, hug: t >= 2.6 ? 1 : undefined, expr: ex(t, [[0, "feliz"], [2.6, "apaixonado"]]), sinal: t > 3.2 ? "nota" : undefined, sinalT: Math.min(1, (t - 3.2) * 4), headTilt: t < 2.6 ? batida(t, -6) : 0 }),
        onde: (t) => [ELE_D[0] - 0.31 * estalo(t, 2.5, 0.12, 0.08), 0, ELE_D[2] - 0.12 * estalo(t, 2.5, 0.12, 0.08)],
        escala: (t) => amassaEstica(t, [...batidas(0, 2.5), { t: 2.5, tipo: "amassa", forca: 0.1 }, { t: 2.6, tipo: "pousa", forca: 0.1 }]) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), reach: t < 2.6 ? -1 : undefined, expr: ex(t, [[0, "feliz"], [1.4, "estrelas"], [2.6, "apaixonado"]]), sinal: t > 2.7 ? "coracao" : undefined, sinalT: Math.min(1, (t - 2.7) * 6), headTilt: batida(t, 7, 0.55, 0.27) }),
        onde: (t) => [ELA_D[0] + (t < 2.6 ? batida(t, 0.04, 0.55, 0.27) : 0), 0, ELA_D[2]],
        escala: (t) => amassaEstica(t, [...batidas(0.27, 2.5), { t: 2.6, tipo: "estica", forca: 0.18 }]) },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: doisDe(DANCA, 3.3, 0.4), empurra: 0.08, treme: 0.25 },
      { t0: 1.4, cam: closeDe(ELA_D, -0.2), empurra: 0.06 },
      { t0: 2.6, cam: doisDe([DANCA[0] - 0.1, 0, DANCA[2]], 3.0, -0.3), empurra: 0.08, treme: 0.15 },
      { t0: 4.0, cam: closeDe([ELE_D[0] - 0.31, 0, ELE_D[2] - 0.12], 0.2), empurra: 0.05 },
      { t0: 5.4, cam: doisDe(DANCA, 4.0, 0.7, 48), empurra: 0.03 },
    ])(t),
  },
  { // 10. fato: os dois na janela do quarto, a cidade atrás; corte para o close dele no "400 milhões"
    a: T(26.57), nome: "quarto", trans: "folha", canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "smile_closed"], [3.6, "feliz"]]), maos: "peito" }), onde: () => [0.05, 0, -0.75] },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "pensativo"], [4.23, "olhosGrandes"], [5.4, "smile_closed"]]), maos: "orelha", sinal: t > 4.23 ? "exclamacao" : "nota", sinalT: t > 4.23 ? Math.min(1, (t - 4.23) * 6) : 1 }), onde: () => [0.9, 0, -0.75],
        escala: (t) => amassaEstica(t, [{ t: 4.23, tipo: "estica", forca: 0.14 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.47, 1.2, 2.5], look: [0.47, 1.05, -1.2], fov: 42 }, empurra: 0.04 }, { t0: 4.23, cam: closeDe([0.9, 0, -0.75], 0.1), empurra: 0.08 }])(t),
  },
  { // 11. aquele olhar: os dois; close dela piscando; close dele (impacto, coração, tremor) e ele cambaleia
    a: T(34.34), nome: "quarto", canto: "topoEsq",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "smile_closed"], [2.24, "piscadinha"]]), maos: "peito" }), onde: () => [0.05, 0, -0.3],
        escala: (t) => amassaEstica(t, [{ t: 2.24, tipo: "estica", forca: 0.1 }]) },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "feliz"], [OLHAR, "olhosGrandes"], [OLHAR + 1.4, "blush"]]), maos: t > OLHAR ? "peito" : "bolso",
          sinal: t > OLHAR + 1.4 ? "coracao" : undefined, sinalT: Math.min(1, (t - OLHAR - 1.4) * 6) }),
        onde: () => [0.95, 0, 0.1],
        escala: (t) => amassaEstica(t, [{ t: OLHAR, tipo: "amassa", forca: 0.18 }, { t: OLHAR, tipo: "estica", forca: 0.22 }, { t: OLHAR + 1.4, tipo: "pousa", forca: 0.12 }]),
        inclina: (t) => (t < OLHAR ? 0 : -0.16 * estalo(t, OLHAR + 0.05, 0.1, 0.04) * (1 - estalo(t, OLHAR + 1.4, 0.15, 0.05))) },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: doisDe([0.5, 0, -0.1], 3.7, -0.2), empurra: 0.03 },
      { t0: 2.24, cam: closeDe([0.05, 0, -0.3], -0.1), empurra: 0.06 },
      { t0: OLHAR, cam: closeDe([0.95, 0, 0.1], 0.1), empurra: 0.1, treme: 0.35 },
      { t0: OLHAR + 1.6, cam: doisDe([0.5, 0, -0.1], 3.7, 0.3), empurra: 0.04 },
    ])(t),
  },
  { // 12. uma pequena morte: os dois; close dela; close dele; os dois de novo (cortes no tempo das frases)
    a: T(40.88), nome: "quarto", canto: "topoDir",
    elenco: [
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: 1, expr: ex(t, [[0, "love"], [3.2, "blush"]]), maos: t > 1.58 ? "peito" : undefined }), onde: () => ELA_D },
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "blush"], [3.18, "apaixonado"]]) }), onde: () => ELE_D,
        escala: (t) => amassaEstica(t, [{ t: 3.18, tipo: "estica", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: doisDe(DANCA, 3.7, 0, 40), empurra: 0.03 },
      { t0: 1.58, cam: closeDe(ELA_D, -0.15), empurra: 0.05 },
      { t0: 3.18, cam: closeDe(ELE_D, 0.15), empurra: 0.05 },
      { t0: 4.54, cam: doisDe(DANCA, 3.5, 0, 40), empurra: 0.04 },
    ])(t),
  },
  { // 13. lá fora a placa de vaga apaga; a câmera abre até a janela deles, ainda acesa (música fecha)
    a: T(47.5), nome: "ruaNoite", trans: "pincel", cor: "#0e1430", close: "fachadaApaga", canto: "topoEsq",
    elenco: [], cam: (_t, _d, l) => ({ pos: [0.4, 1.3, 7], look: [l.meio?.[0] ?? 0, 2.4, -14], fov: 50 }),
  },
];
/** efeitos feitos à mão (regra 37), em segundos do vídeo: 3 impactos, 2 fundos de emoção, tremores nas batidas */
const EFEITOS = {
  impactos: [{ s: 0.35, x: 763, y: 1346, cor: "#bfffd2" }, { s: SPLIT, x: 540, y: 1000, cor: "#ffffff" }, { s: nt(38.74), x: 540, y: 950, cor: "#ffd0e0" }],
  fundos: [{ de: 12.06 + 0.05, ate: 13.18, simbolo: "?" as const, cor: "#7a9af0" }, { de: nt(38.74) + 0.1, ate: nt(38.74) + 1.55, simbolo: "coracao" as const, cor: "#f07aa0" }],
  tremores: [...BATE.map((b) => ({ de: 10.32 + b - 0.03, ate: 10.32 + b + 0.12, forca: 7 })), { de: SPLIT, ate: SPLIT + 0.3, forca: 12 }, { de: nt(38.74), ate: nt(38.74) + 0.4, forca: 16 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
/** momento em que a música entra na história (banner) */
const T_MUSICA = nt(14.46);

// ---------------- closes desenhados ----------------
const INK = "#1c1220";
/** a fachada do hotel à noite: placa vertical HOTEL, caixa VAGA (acesa = vaga 0..1), a janela deles com duas sombras,
 *  chuva fina e dois pedestres de guarda-chuva na calçada. Desenho próprio. */
const Fachada: React.FC<{ sec: number; vaga: number; sombras: number; zoom: number; fx: number; fy: number; dy?: number }> = ({ sec, vaga, sombras, zoom, fx, fy, dy = 0 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); g.lineJoin = "round";
    const ceu = g.createLinearGradient(0, 0, 0, 600); ceu.addColorStop(0, "#070c26"); ceu.addColorStop(1, "#1c2a5a"); g.fillStyle = ceu; g.fillRect(0, 0, 1080, 1920);
    // prédio de tijolo
    g.fillStyle = "#4a2a34"; g.fillRect(60, 360, 960, 1280);
    g.strokeStyle = "rgba(20,8,14,.35)"; g.lineWidth = 3;
    for (let y = 380; y < 1640; y += 34) { g.beginPath(); g.moveTo(60, y); g.lineTo(1020, y); g.stroke(); for (let x = 60 + ((y / 34) % 2) * 40; x < 1020; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 34); g.stroke(); } }
    g.fillStyle = "#2e1820"; g.fillRect(40, 330, 1000, 40);
    g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(60, 360, 960, 1280);
    // janelas
    const jan = (x: number, y: number, acesa: number) => {
      const w = 220, h = 250;
      const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2);
      if (acesa > 0) { gr.addColorStop(0, "#ffd99a"); gr.addColorStop(1, "#ff9a6a"); } else { gr.addColorStop(0, "#1a2244"); gr.addColorStop(1, "#28305a"); }
      g.fillStyle = gr; g.fillRect(x - w / 2, y - h / 2, w, h);
      return [w, h];
    };
    const outras: [number, number, number][] = [[230, 560, 0], [850, 560, 1], [230, 860, 0], [230, 1160, 1], [540, 1160, 0], [850, 1160, 0], [540, 560, 0]];
    for (const [x, y, a] of outras) { jan(x, y, a * 0.4); if (a) { g.fillStyle = "rgba(60,20,30,.35)"; g.fillRect(x - 110, y - 125, 220, 250); } g.strokeStyle = INK; g.lineWidth = 9; g.strokeRect(x - 110, y - 125, 220, 250); g.beginPath(); g.moveTo(x, y - 125); g.lineTo(x, y + 125); g.stroke(); }
    // a janela deles (12): luz quente, cortinas, duas sombras balançando
    const JX = 540, JY = 860;
    jan(JX, JY, 1);
    if (sombras > 0) {
      g.fillStyle = `rgba(58,24,40,${0.85 * sombras})`;
      const sw = Math.sin(sec * 2.3) * 12;
      for (const [x, r] of [[JX - 48 + sw, 44], [JX + 50 + sw * 0.8, 42]] as [number, number][]) {
        g.beginPath(); g.arc(x, JY - 20, r, 0, 7); g.fill();
        g.beginPath(); g.ellipse(x, JY + 80, r * 0.95, 62, 0, 0, 7); g.fill();
      }
      g.fillRect(JX - 20 + sw, JY + 60, 42, 14); // as mãos dadas
    }
    g.fillStyle = "#c84a6a"; g.fillRect(JX - 110, JY - 125, 46, 250); g.fillRect(JX + 64, JY - 125, 46, 250);
    g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(JX - 110, JY - 125, 220, 250);
    const halo = g.createRadialGradient(JX, JY, 40, JX, JY, 300); halo.addColorStop(0, "rgba(255,190,120,.25)"); halo.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = halo; g.fillRect(JX - 300, JY - 300, 600, 600);
    // placa vertical HOTEL (sempre acesa, rosa)
    g.fillStyle = "#1a0e18"; g.fillRect(944, 420, 90, 520); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(944, 420, 90, 520);
    g.font = "900 78px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "#ff4aa0"; g.shadowBlur = 30; g.fillStyle = "#ffb0d8";
    "HOTEL".split("").forEach((ch, i) => g.fillText(ch, 989, 470 + i * 100));
    g.shadowBlur = 0;
    // caixa VAGA (verde neon), acesa conforme `vaga`
    g.fillStyle = "#101418"; g.fillRect(720, 1300, 290, 120); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(720, 1300, 290, 120);
    g.font = "900 86px Arial Black, Arial";
    if (vaga > 0.02) { g.shadowColor = "#5aff9a"; g.shadowBlur = 40 * vaga; g.fillStyle = `rgba(190,255,210,${0.25 + 0.75 * vaga})`; }
    else { g.shadowBlur = 0; g.fillStyle = "#2a3a30"; }
    g.fillText("VAGA", 865, 1362); g.shadowBlur = 0;
    if (vaga > 0.02) { const gl = g.createRadialGradient(865, 1360, 30, 865, 1360, 260); gl.addColorStop(0, `rgba(90,255,150,${0.22 * vaga})`); gl.addColorStop(1, "rgba(90,255,150,0)"); g.fillStyle = gl; g.fillRect(600, 1100, 530, 520); }
    // porta de entrada
    g.fillStyle = "#ffcf8a"; g.fillRect(440, 1440, 200, 200); g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(440, 1440, 200, 200);
    g.fillStyle = "#8a2a3a"; g.beginPath(); g.moveTo(400, 1440); g.lineTo(680, 1440); g.lineTo(650, 1390); g.lineTo(430, 1390); g.closePath(); g.fill(); g.stroke();
    // calçada molhada
    const ch = g.createLinearGradient(0, 1640, 0, 1920); ch.addColorStop(0, "#2a2a38"); ch.addColorStop(1, "#14141e"); g.fillStyle = ch; g.fillRect(0, 1640, 1080, 280);
    g.fillStyle = "rgba(255,200,130,.18)"; g.fillRect(440, 1660, 200, 200);
    if (vaga > 0.02) { g.fillStyle = `rgba(90,255,150,${0.12 * vaga})`; g.fillRect(720, 1660, 290, 160); }
    // dois pedestres de guarda-chuva (silhuetas) atravessando a calçada
    for (let k = 0; k < 2; k++) {
      const dir = k ? -1 : 1, x = dir > 0 ? ((sec * 80 + 200) % 1400) - 160 : 1240 - ((sec * 70 + 500) % 1400), y = 1800 - k * 40;
      g.fillStyle = "#0c0c14"; g.beginPath(); g.arc(x, y - 120, 34, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y - 40, 40, 70, 0, 0, 7); g.fill();
      g.fillStyle = k ? "#c42a34" : "#2a4a8a"; g.beginPath(); g.ellipse(x, y - 175, 110, 46, 0, Math.PI, 0); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    }
    // chuva fina
    g.strokeStyle = "rgba(200,215,255,.35)"; g.lineWidth = 3;
    for (let i = 0; i < 140; i++) { const x = (i * 137.7) % 1080, y = ((i * 251.3) + sec * 1500) % 1960 - 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 40); g.stroke(); }
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `translateY(${dy}px)` }}>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: `scale(${zoom})`, transformOrigin: `${fx}px ${fy}px` }} />
    </AbsoluteFill>
  );
};

/** neon que acende piscando (0 -> 1) a partir de t0 */
const acende = (t: number, t0: number) => (t < t0 ? 0 : t < t0 + 0.1 ? 1 : t < t0 + 0.22 ? 0.15 : t < t0 + 0.3 ? 1 : t < t0 + 0.36 ? 0.3 : 1);

const FachadaAcende: React.FC<{ t: number; sec: number }> = ({ t, sec }) => {
  const sai = Math.max(0, Math.min(1, (t - 1.7) / 0.6)), e = sai * sai * (3 - 2 * sai); // a câmera "desce" da placa para a rua
  if (sai >= 1) return null;
  return <Fachada sec={sec} vaga={acende(t, 0.35)} sombras={0} zoom={1.7 - 0.3 * e} fx={1010} fy={1380} dy={-1920 * e} />;
};
const FachadaApaga: React.FC<{ t: number; sec: number }> = ({ t, sec }) => {
  const tOff = nt(48.88) - nt(47.5), v = t < tOff ? 1 : 1 - acende(t, tOff);
  const u = Math.max(0, Math.min(1, (t - tOff - 0.8) / 4.5)), e = u * u * (3 - 2 * u);
  return <Fachada sec={sec} vaga={v} sombras={1} zoom={1.7 - 0.7 * e} fx={1010} fy={1380} />;
};
const Janela: React.FC<{ t: number; sec: number }> = ({ t, sec }) => <Fachada sec={sec} vaga={1} sombras={1} zoom={1.55 + 0.08 * t} fx={540} fy={860} />;

/** a chave do quarto 12 na mão dele, balançando */
const CloseChave: React.FC<{ t: number }> = ({ t }) => {
  const pop = Math.min(1, t * 3), rot = Math.sin(t * 4) * 14 * Math.exp(-t * 0.6);
  return (
    <AbsoluteFill style={{ background: `rgba(14,18,40,${0.55 * pop})`, backdropFilter: `blur(${12 * pop}px)` }}>
      <div style={{ position: "absolute", inset: 0, opacity: pop, transform: `scale(${0.85 + 0.15 * pop})`, transformOrigin: "540px 800px" }}>
        <div style={{ position: "absolute", left: 540 - 20, top: 560, width: 40, height: 40, borderRadius: "50%", background: "#ffe2c2", border: `10px solid ${INK}`, zIndex: 2 }} />
        <div style={{ position: "absolute", left: 540 - 60, top: 600, width: 120, height: 900, transformOrigin: "60px 0", transform: `rotate(${rot}deg)` }}>
          {/* argola, chave dourada e o chaveiro losango com o 12 */}
          <div style={{ position: "absolute", left: 18, top: 0, width: 84, height: 84, borderRadius: "50%", border: `14px solid #d8b040`, outline: `6px solid ${INK}` }} />
          <div style={{ position: "absolute", left: 44, top: 78, width: 32, height: 280, background: "#e8c45a", border: `8px solid ${INK}`, borderRadius: 8 }} />
          <div style={{ position: "absolute", left: 70, top: 280, width: 50, height: 26, background: "#e8c45a", border: `8px solid ${INK}` }} />
          <div style={{ position: "absolute", left: 70, top: 320, width: 36, height: 24, background: "#e8c45a", border: `8px solid ${INK}` }} />
          <div style={{ position: "absolute", left: -90, top: 380, width: 300, height: 300, transform: "rotate(45deg)", background: "#b8323e", border: `12px solid ${INK}`, borderRadius: 26 }} />
          <div style={{ position: "absolute", left: -90, top: 430, width: 300, textAlign: "center", fontSize: 150, fontWeight: 900, color: "#fff4e0", fontFamily: "Arial Black, Arial", WebkitTextStroke: `6px ${INK}` }}>12</div>
        </div>
        {/* mão dele (manga preta do moletom) */}
        <div style={{ position: "absolute", left: 440, top: 470, width: 200, height: 150, borderRadius: "50%", background: "#ffe2c2", border: `12px solid ${INK}` }} />
        <div style={{ position: "absolute", left: 380, top: -60, width: 320, height: 560, borderRadius: "0 0 70px 70px", background: "#22222a", border: `12px solid ${INK}` }} />
      </div>
    </AbsoluteFill>
  );
};

/** o rádio velho do quarto tocando (notas saindo) */
const CloseRadio: React.FC<{ t: number }> = ({ t }) => {
  const vis = Math.min(1, t * 4) * (t < 1.5 ? 1 : Math.max(0, 1 - (t - 1.5) * 3));
  if (vis <= 0) return null;
  const pulso = 1 + 0.04 * Math.abs(Math.sin(t * 9));
  return (
    <AbsoluteFill style={{ background: `rgba(30,12,40,${0.6 * vis})`, backdropFilter: `blur(${14 * vis}px)` }}>
      <div style={{ position: "absolute", inset: 0, opacity: vis }}>
        <div style={{ position: "absolute", left: 560, top: 520, width: 14, height: 300, background: "#bbb", border: `5px solid ${INK}`, transform: "rotate(28deg)", transformOrigin: "7px 300px" }} />
        <div style={{ position: "absolute", left: 200, top: 760, width: 680, height: 440, background: "#8a4a2a", border: `14px solid ${INK}`, borderRadius: 60 }}>
          <div style={{ position: "absolute", left: 40, top: 50, width: 330, height: 330, borderRadius: "50%", background: "repeating-radial-gradient(circle, #3a2418 0 10px, #6a3a22 10px 20px)", border: `10px solid ${INK}`, transform: `scale(${pulso})` }} />
          <div style={{ position: "absolute", left: 400, top: 60, width: 220, height: 110, background: "#f2e2b0", border: `8px solid ${INK}`, borderRadius: 12 }}>
            <div style={{ position: "absolute", left: 20 + ((t * 60) % 150), top: 10, width: 8, height: 74, background: "#c42a2a" }} />
          </div>
          {[0, 1].map((k) => <div key={k} style={{ position: "absolute", left: 420 + k * 110, top: 230, width: 90, height: 90, borderRadius: "50%", background: "#e8c45a", border: `8px solid ${INK}`, transform: `rotate(${t * 40 * (k ? -1 : 1)}deg)` }} />)}
        </div>
        {[0, 1, 2, 3, 4].map((i) => { const k = (t * 0.7 + i / 5) % 1; return (
          <div key={i} style={{ position: "absolute", left: 300 + i * 120 + Math.sin(i * 2 + t * 3) * 40, top: 760 - k * 560, fontSize: 90, opacity: 1 - k, color: i % 2 ? "#ff6a9a" : "#ffd23f", WebkitTextStroke: `5px ${INK}`, fontWeight: 900 }}>{i % 2 ? "♫" : "♪"}</div>
        ); })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- composição ----------------
export const ALittleDeath: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("a-little-death");
  const sem = (getInputProps() as { semTexto?: boolean }).semTexto;
  const i = Math.max(0, CENAS.findIndex((_, k) => sec >= CENAS[k].a && sec < fimDe(k)));
  const c = CENAS[i], t = sec - c.a, d = fimDe(i) - c.a, Lz = LUZ_TODOS[c.nome];
  const TR = 16 / FPS;
  let trans: React.ReactNode = null;
  for (let k = 1; k < CENAS.length; k++) {
    const nx = CENAS[k]; if (!nx.trans) continue;
    const u = (sec - (nx.a - TR / 2)) / TR;
    if (u > 0 && u < 1) trans = nx.trans === "folha" ? <FolhaPassa u={u} seed={k} /> : <Pincelada u={u} cor={nx.cor} seed={k + 1} />;
  }
  let close: React.ReactNode = null;
  if (c.close === "fachadaAcende") close = <FachadaAcende t={t} sec={sec} />;
  if (c.close === "chave") close = <CloseChave t={t} />;
  if (c.close === "radio") close = <CloseRadio t={t} />;
  if (c.close === "janela") close = <Janela t={t} sec={sec} />;
  if (c.close === "fachadaApaga") close = <FachadaApaga t={t} sec={sec} />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      {EFEITOS.tremores.reduce<React.ReactNode>((filho, tr) => <Tremor de={Math.round(tr.de * FPS)} ate={Math.round(tr.ate * FPS)} forca={tr.forca}>{filho}</Tremor>,
        <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
          <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt, d, LUGARES_CACHE[c.nome] ?? {})} />
        </ThreeCanvas>)}
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={0.45} seed={i} />
      {close}
      {EFEITOS.fundos.map((e, k) => <FundoEmocao key={"f" + k} de={Math.round(e.de * FPS)} ate={Math.round(e.ate * FPS)} simbolo={e.simbolo} cor={e.cor} buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />)}
      {EFEITOS.impactos.map((e, k) => <Impacto key={"i" + k} de={Math.round(e.s * FPS)} x={e.x} y={e.y} cor={e.cor} />)}
      {trans}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "THE NEIGHBOURHOOD / A LITTLE DEATH", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="A Little Death" subtitulo="The Neighbourhood" detalhe="I Love You. (2013)" imagem="a-little-death/banner.png" cor="#c84a6a" duracao={120} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

/** lugares de cada cenário (montagem do kit lida uma vez só para os lugares) */
const LUGARES_CACHE: Partial<Record<NomeCenario, Record<string, V3>>> = {};
for (const nome of new Set(CENAS.map((x) => x.nome))) {
  const m: Mat = (_k, p) => new THREE.MeshBasicMaterial(p as THREE.MeshBasicMaterialParameters);
  try {
    const r = (TODOS_CENARIOS[nome] as unknown as (b: { add: () => void }, m: Mat, o: V3) => Montado)({ add: () => {} }, m, [0, 0, 0]);
    LUGARES_CACHE[nome] = r.lugares;
  } catch { LUGARES_CACHE[nome] = {}; }
}

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const ALittleDeathAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = ALD_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.3), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 15, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("a-little-death/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("a-little-death/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("a-little-death/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

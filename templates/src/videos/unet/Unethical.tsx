// "UNETHICAL" (Faouzia, 2025): todo pôr do sol, a Lia olha um pote em cima da geladeira. Aos 17, na roda-gigante, o
// Theo inventou o "pote das desculpas" (um bilhete cada vez que ele errasse). Aos 19: num segundo ele odeia ela, no outro
// é brincadeira; quando chove ele tranca a porta e sai; ela acha que a culpa é dela; se dobra pra caber no abraço e ele só
// olha. Refrão sozinho (ele solta a mão dela e vai embora na chuva). Fato: a Faouzia saiu da gravadora, lançou o disco
// sozinha, e foi sozinha que a música passou de 1 milhão de plays num dia. Fim: ela abre o pote: dezenas de bilhetes,
// todos com a letra DELA. No último ela escreve "desculpa, Lia" e vai embora no pôr do sol. A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/unethical/narracao.mp3 (69,2 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música toca
// sozinha CAUDA s. Música: musica.mp3 a partir de musicStart = 30,8 s (o refrão "...unethical?" cai em SPLIT).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida } from "../comum/toon";
import { LUZ_TODOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { fasePasso, estalo, amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 33.8, PAUSE = 7.3, FIM_NARRACAO = 69.3, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const UNET_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = UNET_FRAMES / FPS;
const T = (n: number) => nt(n);

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
const PASSO = 0.35;
const passo = (t: number, vel: number, seed = 0) => fasePasso(t, vel / PASSO, 8, seed);
const anda = (t: number, vel: number, r = 0.5) => (t <= 0 ? 0 : t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));
// close de reação a ≥ 2,2 m, fov 38, olhando y 1,0 (cabeça inteira; regra 33)
const closeDe = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, p[1] + 1.05, p[2] + 2.75], look: [p[0], p[1] + 1.0, p[2]], fov: 38 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42): Plano => ({ pos: [p[0] + lado, 1.25, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;

// ---------------- elenco e lugares ----------------
const LIA = GAROTA, THEO = GAROTO;
// cozinha (kitcenarios.cozinha em o = 0): bancada/armário x -2,4..1,25 / z -2,2..-1,55; geladeira x 1,4..2,2 / z -2,2..-1,5.
// Bonecos ≥ 0,4 m das caixas (regras 31/34).
const LIA_C: V3 = [0.3, 0, -0.6], THEO_C: V3 = [1.25, 0, -0.35];
// sala (kitvida.salaCasa): sofá x -3,55..-0,75 / z -4,6..-3,5; mesinha x -2,4..-1,2 / z -3,0..-2,4; rack da TV x ≥ 3,6
const LIA_S: V3 = [0.5, 0, -1.6], THEO_S: V3 = [1.4, 0, -1.4];
// parque (kitvida.parqueDiversoes): lugares.entrada (0,2; -1,2)
const LIA_P: V3 = [-0.25, 0, -1.2], THEO_P: V3 = [0.6, 0, -1.2];
// parque de outono no fim da tarde (caminho em x = 0; poste em x 1,6, banco em x -1,9): ela anda para longe (de costas), a câmera recua junto (regra 32)
const CAMPO_Z = (t: number) => -anda(t, 0.5);

// momentos (relativos à cena)
const GRITO = 12.82 - 11.08, BRINCADEIRA = 14.30 - 11.08;
const PORTA = 18.16 - 16.40;
const SOLTA = 2.2, UNETH = 68.49 - 64.6; // no refrão: a mão escorrega; "...unethical?"
const TAMPA = 47.34 - 46.62;
const LIA_ESCRITA = 61.84 - 58.62;

type Close = "pote" | "presente" | "retrato" | "maos" | "chat" | "tampa" | "bilhetes" | "escreve" | "janela" | "poteMesa";
type Cena = { a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK; close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir" };
const lia = (f: (t: number) => object) => (t: number) => ({ ...vivo(5, t), ...f(t) });
const theo = (f: (t: number) => object) => (t: number) => ({ ...vivo(3, t), ...f(t) });

const CENAS: Cena[] = [
  { // 1. abertura: o pote em cima da geladeira contra o pôr do sol (close desenhado); ela olhando de baixo
    a: 0, nome: "cozinhaPorDoSol", close: "pote", canto: "topoDir",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "linha"], [3.0, "olhaLado"]]), look: 1, maos: "peito", headTilt: -6 })), onde: () => LIA_C }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.1, 0.95, 2.2], look: [0.6, 1.35, -0.8], fov: 40 }, empurra: 0.06 }])(t),
  },
  { // 2. aos 17, na frente da roda-gigante: ele entrega o pote com laço (close desenhado); os dois rindo
    a: T(3.92), nome: "parqueDiversoes", trans: "folha", close: "presente", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia((t) => ({ facing: 1, expr: ex(t, [[0, "surprised"], [4.0, "feliz"], [5.4, "estrelas"]]), maos: t > 4.0 ? "segurar" : "peito" })), onde: () => LIA_P,
        escala: (t) => amassaEstica(t, [{ t: 4.0, tipo: "estica", forca: 0.12 }]) },
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "smile_closed"], [4.0, "feliz"]]), give: t < 4.0 ? 1 : undefined, gift: "ticket", maos: t >= 4.0 ? "paz" : undefined })), onde: () => THEO_P,
        escala: (t) => amassaEstica(t, [{ t: 4.0, tipo: "pousa", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.17, 0, -1.2], 3.2, 0.1, 44), empurra: 0.04 }, { t0: 5.4, cam: closeDe(LIA_P, -0.1), empurra: 0.07 }])(t),
  },
  { // 3. aos 19: ele grita (fundo "raio"), num estalo vira sorriso ("brincadeira"); ela encolhe
    a: T(11.08), nome: "cozinha", trans: "folha", canto: "topoDir",
    elenco: [
      { o: THEO, f: theo((t) => ({ facing: -1, expr: ex(t, [[0, "tedio"], [GRITO, "annoyed"], [BRINCADEIRA, "grin"]]), maos: t > GRITO && t < BRINCADEIRA ? "acenar" : "bolso", fala: t > GRITO && t < BRINCADEIRA - 0.3 ? 0.8 * Math.abs(Math.sin(t * 14)) : 0 })), onde: () => THEO_C,
        escala: (t) => amassaEstica(t, [{ t: GRITO, tipo: "estica", forca: 0.15 }, { t: BRINCADEIRA, tipo: "amassa", forca: 0.1 }]), inclina: (t) => (t > GRITO && t < BRINCADEIRA ? -0.08 * estalo(t, GRITO, 0.1, 0.04) : 0) },
      { o: LIA, f: lia((t) => ({ facing: 1, expr: ex(t, [[0, "neutral"], [GRITO + 0.1, "assustado"], [BRINCADEIRA + 0.4, "marejado"]]), maos: "peito", encolher: t > GRITO ? 0.6 * estalo(t, GRITO + 0.1, 0.1, 0.03) : 0, blink: t > BRINCADEIRA ? false : undefined })), onde: () => LIA_C },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.75, 0, -0.5], 3.2, 0, 44), empurra: 0.04 }, { t0: GRITO, cam: closeDe(THEO_C, 0.1), empurra: 0.09, treme: 0.2 }, { t0: BRINCADEIRA, cam: closeDe(THEO_C, -0.1), empurra: 0.06 }, { t0: BRINCADEIRA + 0.9, cam: closeDe(LIA_C, 0.1), empurra: 0.07 }])(t),
  },
  { // 4. chuva: ele sai e tranca a porta (impacto); ela vista de fora, pela janela com chuva (quadro dentro do quadro)
    a: T(16.40), nome: "salaChuva", trans: "pincel", cor: "#1a1e3a", close: "janela", canto: "topoEsq",
    elenco: [
      { o: THEO, f: theo((t) => ({ expr: "tedio", mode: t < PORTA ? "anda" : undefined, phase: passo(t, 1.1), maos: "bolso" })), onde: (t) => [THEO_S[0], 0, THEO_S[2] + anda(t, 1.1)] },
      { o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "olhaLado"], [PORTA, "olhosGrandes"], [PORTA + 0.9, "olhaBaixo"]]), maos: "peito", look: 1 })), onde: () => LIA_S,
        escala: (t) => amassaEstica(t, [{ t: PORTA, tipo: "amassa", forca: 0.12 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.9, 0, -1.3], 3.4, 0.2, 46), empurra: 0.04 }, { t0: PORTA, cam: closeDe(LIA_S, 0.1), empurra: 0.08, treme: 0.15 }])(t),
  },
  { // 5. a culpa era dela: o porta-retratos (ele enorme, ela pequena; close desenhado) e o rosto dela
    a: T(20.64), nome: "salaChuva", close: "retrato", canto: "topoDir",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "pensativo"], [3.0, "olhaBaixo"]]), maos: "peito" })), onde: () => LIA_S }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_S, 0.1), empurra: 0.05 }])(t),
  },
  { // 6. ela se dobra pra caber no abraço; ele parado no celular; ela encolhe
    a: T(24.78), nome: "salaChuva", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia((t) => ({ facing: 1, expr: ex(t, [[0, "shy"], [2.8, "marejado"]]), hug: t < 2.8 ? 1 : undefined, maos: t >= 2.8 ? "peito" : undefined, encolher: t > 2.8 ? 0.5 : 0, blink: t > 2.8 ? false : undefined })), onde: () => LIA_S,
        escala: (t) => amassaEstica(t, [{ t: 0.3, tipo: "amassa", forca: 0.08 }, { t: 2.8, tipo: "amassa", forca: 0.1 }]) },
      { o: THEO, f: theo(() => ({ facing: -1, expr: "tedio", prop: "phone" })), onde: () => THEO_S },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.95, 0, -1.5], 3.2, 0, 44), empurra: 0.04 }, { t0: 2.8, cam: closeDe(LIA_S, 0.1), empurra: 0.07 }])(t),
  },
  { // 7. ela põe a música no fone (banner desce)
    a: T(28.82), nome: "salaChuva", canto: "topoDir",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "chorando"], [3.0, "marejado"]]), maos: "orelha", blink: false, sinal: t > 3.3 ? "nota" : undefined, sinalT: Math.min(1, (t - 3.3) * 5) })), onde: () => LIA_S }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_S, 0.15), empurra: 0.07 }])(t),
  },
  { // 8. refrão sozinho: ela segura o braço dele; a mão escorrega (close desenhado); ele vai embora na chuva
    a: SPLIT, nome: "salaChuva", close: "maos", canto: "topoEsq",
    elenco: [
      { o: LIA, f: lia((t) => ({ facing: 1, expr: ex(t, [[0, "marejado"], [UNETH, "chorando"]]), reach: t < SOLTA ? 1 : undefined, maos: t >= SOLTA ? "peito" : undefined, blink: false, encolher: t > UNETH ? 0.3 + 0.3 * soluco(t, 1) : 0 })), onde: () => LIA_S,
        escala: (t) => amassaEstica(t, [{ t: SOLTA, tipo: "amassa", forca: 0.1 }, { t: UNETH, tipo: "amassa", forca: 0.12 }]) },
      { o: THEO, f: theo((t) => ({ expr: "tedio", reach: t < SOLTA ? -1 : undefined, maos: t >= SOLTA ? "bolso" : undefined, mode: t > SOLTA + 0.3 ? "anda" : undefined, phase: passo(t - SOLTA - 0.3, 1.0) })), onde: (t) => [THEO_S[0] + 0.1, 0, THEO_S[2] + anda(t - SOLTA - 0.3, 1.0)] },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: doisDe([0.95, 0, -1.5], 3.2, 0, 44), empurra: 0.03 },
      { t0: SOLTA + 0.3, cam: doisDe([0.9, 0, -1.2], 4.4, 0.3, 50), empurra: 0.04 },
      { t0: UNETH, cam: closeDe(LIA_S, -0.1), empurra: 0.1, treme: 0.2 },
    ])(t),
  },
  { // 9. fato: a Faouzia foi sozinha — de manhã, a Lia na cozinha olhando o pote; decide
    a: T(34.10), nome: "cozinha", trans: "pincel", cor: "#f0e0c0", canto: "topoDir",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "pensativo"], [3.3, "olhaLado"], [5.9, "determined"]]), maos: "peito", look: t > 3.3 && t < 5.9 ? 1 : 0 })), onde: () => LIA_C,
      escala: (t) => amassaEstica(t, [{ t: 5.9, tipo: "estica", forca: 0.1 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.6, 0, -0.9], 3.4, 0.2, 46), empurra: 0.04 }, { t0: 3.3, cam: closeDe(LIA_C, 0.1), empurra: 0.06 }])(t),
  },
  { // 10. ela espera o pôr do sol por um pedido de desculpa (o chat sem resposta, close desenhado); ele nunca pediu
    a: T(41.88), nome: "cozinhaPorDoSol", close: "chat", canto: "topoEsq",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "linha"], [3.6, "olhaBaixo"]]), prop: "phone" })), onde: () => LIA_C }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_C, 0.1), empurra: 0.06 }])(t),
  },
  { // 11. ela abre o pote pela primeira vez (tampa salta: impacto; bilhetes pulando)
    a: T(46.62), nome: "cozinhaPorDoSol", close: "tampa", canto: "topoDir",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "determined"], [1.6, "olhosGrandes"]]), maos: "segurar" })), onde: () => LIA_C,
      escala: (t) => amassaEstica(t, [{ t: 1.6, tipo: "estica", forca: 0.14 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_C, 0.1), empurra: 0.08 }])(t),
  },
  { // 12. os bilhetes: todos com a letra dela (close desenhado); choro (fundo "nuvem")
    a: T(49.42), nome: "cozinhaPorDoSol", close: "bilhetes", canto: "topoEsq",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "marejado"], [3.6, "chorando"]]), maos: "segurar", blink: false, encolher: t > 3.6 ? 0.3 + 0.4 * soluco(t, 1) : 0 })), onde: () => LIA_C,
      escala: (t) => { const s = t > 3.6 ? soluco(t, 0.05) : 0; return [1 + s, 1 - s]; } }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_C, 0.1), empurra: 0.06 }, { t0: 3.6, cam: closeDe(LIA_C, -0.12), empurra: 0.08, treme: 0.12 }])(t),
  },
  { // 13. quem pedia desculpa era ela: limpa o rosto, o soluço diminui
    a: T(56.0), nome: "cozinhaPorDoSol", canto: "topoDir",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "chorando"], [1.6, "marejado"]]), maos: "rosto", blink: false, headTilt: -6, encolher: 0.3 * soluco(t, Math.max(0, 1 - t / 2.4)) })), onde: () => LIA_C }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_C, 0.12), empurra: 0.06 }])(t),
  },
  { // 14. o último bilhete: "desculpa, Lia" (close desenhado, impacto no nome); ela decidida
    a: T(58.62), nome: "cozinhaPorDoSol", close: "escreve", canto: "topoEsq",
    elenco: [{ o: LIA, f: lia((t) => ({ expr: ex(t, [[0, "marejado"], [LIA_ESCRITA + 0.3, "determined"]]), maos: "peito" })), onde: () => LIA_C,
      escala: (t) => amassaEstica(t, [{ t: LIA_ESCRITA + 0.4, tipo: "estica", forca: 0.12 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(LIA_C, 0.1), empurra: 0.06 }])(t),
  },
  { // 15. no pôr do sol, ela vai embora: de costas, devagar, a câmera recuando (regra 32); a música fecha + cartão
    a: T(62.62), nome: "parqueOutono", trans: "pincel", cor: "#f0a060", canto: "topoDir",
    elenco: [{ o: LIA, f: lia((t) => ({ back: true, mode: "anda", phase: passo(t, 0.5), vento: 0.3 })), onde: (t) => [0, 0, CAMPO_Z(t)] }],
    cam: (t) => { const z = CAMPO_Z(t) * 0.55; return { pos: [0.3, 1.45, z + 4.2], look: [0, 1.5, z - 6], fov: 48 }; },
  },
];

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const EFEITOS = {
  impactos: [
    { s: T(16.40) + PORTA, x: 540, y: 900, cor: "#c8d8ff" }, { s: SPLIT + UNETH, x: 540, y: 900, cor: "#ff6a8a" },
    { s: T(46.62) + TAMPA, x: 540, y: 820, cor: "#ffe0a0" }, { s: T(58.62) + LIA_ESCRITA, x: 540, y: 1000, cor: "#ffd84a" },
  ],
  fundos: [{ de: T(11.08) + GRITO, ate: T(11.08) + BRINCADEIRA, simbolo: "raio" as const, cor: "#e86a4a" }, { de: T(53.02), ate: T(54.3), simbolo: "nuvem" as const, cor: "#7a8ab0" }],
  tremores: [{ de: T(11.08) + GRITO, ate: T(11.08) + GRITO + 0.3, forca: 10 }, { de: T(16.40) + PORTA, ate: T(16.40) + PORTA + 0.3, forca: 12 },
    { de: SPLIT + UNETH, ate: SPLIT + UNETH + 0.3, forca: 11 }, { de: T(46.62) + TAMPA, ate: T(46.62) + TAMPA + 0.25, forca: 9 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
const T_MUSICA = T(30.2), T_FIM = nt(FIM_NARRACAO) + 0.3;

// ---------------- closes desenhados ----------------
const INK = "#1c1220", PELE = "#f6d6bc", ROSA = "#d65a7a", LETRA = "#7a3aa8";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3; // traço "fervendo" a cada 3 quadros
/** fundo de pôr do sol (janela da cozinha) com poeira dourada; `noite` = roxo do parque com lâmpadas */
const fundo = (g: CanvasRenderingContext2D, t: number, tipo: "sol" | "parque" | "noite") => {
  if (tipo === "sol") { const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#4a3a7a"); f.addColorStop(0.45, "#e8784a"); f.addColorStop(0.8, "#ffc070"); f.addColorStop(1, "#ffe0a0"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 28; i++) { const x = (i * 131) % 1080, y = 1900 - ((i * 173 + t * 50) % 1900); g.fillStyle = "rgba(255,230,170,.45)"; g.beginPath(); g.arc(x, y, 3 + (i % 3), 0, 7); g.fill(); } }
  else if (tipo === "parque") { const f = g.createRadialGradient(540, 700, 60, 540, 900, 1200); f.addColorStop(0, "#5a3a7a"); f.addColorStop(1, "#140a24"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(255,200,240,.35)"; g.lineWidth = 6; g.beginPath(); g.arc(540, 420, 360, 0, 7); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + t * 0.2, on = (Math.floor(t * 4) + i) % 3 > 0; g.fillStyle = on ? "rgba(255,220,150,.9)" : "rgba(255,120,200,.6)"; g.beginPath(); g.arc(540 + Math.cos(a) * 360, 420 + Math.sin(a) * 360, 12, 0, 7); g.fill(); } }
  else { const f = g.createRadialGradient(540, 800, 80, 540, 900, 1200); f.addColorStop(0, "#3a3a6a"); f.addColorStop(1, "#0c0c1e"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(170,190,255,.25)"; g.lineWidth = 3; for (let i = 0; i < 44; i++) { const x = (i * 97 + t * 60) % 1100, y = ((i * 211) + t * 900) % 2000 - 80; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 70); g.stroke(); } }
};
/** o pote de vidro com tampa dourada e laço rosa. `cheio` 0..1 = bilhetes dentro; `tampa` 0..1 = tampa saindo */
const desenhaPote = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, cheio: number, tampa: number, k: number) => {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineJoin = "round";
  // bilhetes dobrados lá dentro (papéis claros com dobra)
  const n = Math.floor(cheio * 26);
  for (let i = 0; i < n; i++) { const x = -150 + ((i * 53) % 300), y = 260 - Math.floor(i / 6) * 60 - (i % 2) * 18; g.save(); g.translate(x, y); g.rotate(((i * 37) % 90 - 45) * Math.PI / 180);
    g.fillStyle = ["#fff8e8", "#ffe8f0", "#f0f0ff"][i % 3]; g.strokeStyle = INK; g.lineWidth = 4; g.fillRect(-34, -20, 68, 40); g.strokeRect(-34, -20, 68, 40); g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); g.stroke(); g.restore(); }
  // vidro
  g.fillStyle = "rgba(200,235,245,.35)"; g.strokeStyle = INK; g.lineWidth = 12 + k;
  g.beginPath(); g.roundRect(-200, -220, 400, 520, 60); g.fill(); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 16; g.beginPath(); g.moveTo(-150, -150); g.lineTo(-150, 180); g.stroke();
  // tampa (sai pra cima girando) e laço
  g.save(); g.translate(0, -250 - 260 * tampa); g.rotate(tampa * 0.8);
  g.fillStyle = "#d8b060"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(-215, -40, 430, 70, 20); g.fill(); g.stroke();
  g.restore();
  g.fillStyle = ROSA; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.ellipse(-70, -190, 70, 40, -0.4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(70, -190, 70, 40, 0.4, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, -190, 26, 0, 7); g.fill(); g.stroke();
  g.restore();
};
/** abertura: o pote em cima da geladeira contra a janela do pôr do sol (começa vazio por fora: os bilhetes não aparecem) */
const Pote: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "sol");
    g.fillStyle = "#f4f4f0"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.roundRect(160, 1260, 760, 800, 30); g.fill(); g.stroke(); // topo da geladeira
    g.fillStyle = "rgba(0,0,0,.15)"; g.fillRect(160, 1260, 760, 26);
    desenhaPote(g, 540, 960, 1.05 + 0.02 * t, 0, 0, ferve(t));
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** aos 17: o pote nas mãos dele, com as luzes da roda-gigante atrás */
const Presente: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "parque");
    g.fillStyle = "#24242c"; g.strokeStyle = INK; g.lineWidth = 14; // mangas pretas dele
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(540 + sd * 600, 1900); g.lineTo(540 + sd * 330, 1340); g.lineTo(540 + sd * 200, 1420); g.lineTo(540 + sd * 400, 1960); g.closePath(); g.fill(); g.stroke(); }
    desenhaPote(g, 540, 1080, 0.95 + 0.05 * estalo(t, 0.2, 0.12, 0.05), 0, 0, ferve(t));
    g.fillStyle = PELE; g.lineWidth = 12; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(540 + sd * 230, 1320, 90, 110, sd * 0.3, 0, 7); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o porta-retratos: ele enorme, ela pequenininha no canto (como ela se via) */
const Retrato: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = ferve(t);
  const el = useCanvas((g) => {
    fundo(g, t, "noite");
    g.save(); g.translate(540, 920); g.rotate(-0.04);
    g.fillStyle = "#8a5a3a"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.roundRect(-380, -480, 760, 960, 20); g.fill(); g.stroke();
    const f = g.createLinearGradient(0, -420, 0, 420); f.addColorStop(0, "#ffd8a0"); f.addColorStop(1, "#e88a6a"); g.fillStyle = f; g.fillRect(-320, -420, 640, 840);
    // ele: grande, ocupando a foto (cabeça redonda, cabelo de tufos, fone azul, moletom preto)
    g.fillStyle = "#24242c"; g.beginPath(); g.ellipse(40, 360, 280, 200, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#ffe4cc"; g.lineWidth = 8; g.beginPath(); g.arc(40, -40, 210, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#2a1e1a"; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(40 + i * 60, -220, 70, 0, 7); g.fill(); }
    g.strokeStyle = "#2f7de1"; g.lineWidth = 30; g.beginPath(); g.arc(40, 150, 150, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 10; for (const dx of [-70, 150]) { g.beginPath(); g.arc(40 + dx * 0.6, -40, 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.beginPath(); g.arc(40, 30, 40, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    // ela: pequenininha no canto de baixo
    g.save(); g.translate(-215, 250); g.scale(1.7, 1.7);
    g.fillStyle = ROSA; g.beginPath(); g.ellipse(0, 90, 50, 40, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#15111a"; g.beginPath(); g.ellipse(0, 28, 50, 64, 0, 0, 7); g.fill();
    g.fillStyle = "#ffe4cc"; g.beginPath(); g.arc(0, 18, 36, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.fillStyle = "#15111a"; g.beginPath(); g.ellipse(0, -6, 38, 18, 0, Math.PI, 0); g.fill(); // franja
    g.lineWidth = 3; for (const dx of [-12, 12]) { g.beginPath(); g.arc(dx, 20, 5, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.restore();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** refrão: a mão dela segurando a manga preta dele; a manga escorrega e sai do quadro */
const Maos: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = ferve(t), u = Math.min(1, Math.max(0, (t - 0.9) / 1.1)), e = u * u;
  const el = useCanvas((g) => {
    fundo(g, t, "noite");
    g.lineJoin = "round";
    // o braço dele (manga preta) indo para a direita
    const dx = 900 * e;
    g.fillStyle = "#24242c"; g.strokeStyle = INK; g.lineWidth = 14 + k; g.beginPath(); g.moveTo(400 + dx, 820); g.lineTo(1200 + dx, 760); g.lineTo(1200 + dx, 1100); g.lineTo(400 + dx, 1080); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = PELE; g.beginPath(); g.ellipse(360 + dx, 950, 90, 110, 0, 0, 7); g.fill(); g.stroke();
    // a mão dela (manga rosa vindo da esquerda), os dedos fechando no vazio quando ele sai
    const fecha = e;
    g.fillStyle = ROSA; g.beginPath(); g.moveTo(-60, 1400); g.lineTo(380, 1060); g.lineTo(460, 1180); g.lineTo(-60, 1560); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = PELE; g.beginPath(); g.ellipse(470, 1080, 110, 100, -0.5, 0, 7); g.fill(); g.stroke();
    for (let d = 0; d < 4; d++) { g.beginPath(); g.ellipse(540 + d * 22 - fecha * 60, 970 + d * 40 + fecha * 40, 60 - fecha * 20, 26, -0.3 + fecha * 0.9, 0, 7); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o chat no celular: só as mensagens dela, "visto", nenhuma resposta; o sol baixando lá fora */
const Chat: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "sol");
    g.save(); g.translate(540, 960); g.rotate(0.04);
    g.fillStyle = "#16161e"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.roundRect(-260, -480, 520, 960, 70); g.fill(); g.stroke();
    g.fillStyle = "#f4f0f6"; g.beginPath(); g.roundRect(-232, -450, 464, 900, 50); g.fill();
    g.fillStyle = "#24242c"; g.fillRect(-232, -450, 464, 120); g.fillStyle = "#fff"; g.font = "700 46px 'Segoe UI', sans-serif"; g.textAlign = "center"; g.fillText("Theo", 0, -372);
    const msgs = ["desculpa 🥺", "tá tudo bem?", "eu não queria chorar", "desculpa"];
    g.textAlign = "right"; g.font = "500 38px 'Segoe UI', sans-serif";
    msgs.forEach((m, i) => { const y = -250 + i * 130, w = g.measureText(m).width + 50; g.fillStyle = "#d65a7a"; g.beginPath(); g.roundRect(200 - w, y - 50, w, 80, 30); g.fill(); g.fillStyle = "#fff"; g.fillText(m, 175, y + 4); });
    g.fillStyle = "#8a8a9a"; g.font = "500 30px 'Segoe UI', sans-serif"; g.fillText("visto", 195, 300);
    g.restore();
    g.fillStyle = PELE; g.strokeStyle = INK; g.lineWidth = 11; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(790, 900 + i * 95, 52, 40, 0, 0, 7); g.fill(); g.stroke(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** a tampa salta e os bilhetes pulam para fora */
const Tampa: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "sol");
    const ab = Math.min(1, Math.max(0, (t - TAMPA) / 0.25));
    desenhaPote(g, 540, 1060, 1.1, 1, ab, ferve(t));
    for (let i = 0; i < 9; i++) { const u = Math.max(0, t - TAMPA - i * 0.06); if (u <= 0) continue; const x = 540 + (i - 4) * 70 * u * 2.4, y = 780 - 900 * u + 700 * u * u; g.save(); g.translate(x, y); g.rotate(u * (i % 2 ? 4 : -4));
      g.fillStyle = "#fff8e8"; g.strokeStyle = INK; g.lineWidth = 5; g.fillRect(-46, -28, 92, 56); g.strokeRect(-46, -28, 92, 56); g.restore(); }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** os bilhetes abertos na mão dela: todos na letra dela (roxa, redondinha) */
const FRASES = ["desculpa por chorar", "desculpa por perguntar", "desculpa por ser demais", "desculpa por ter ciúme", "desculpa, foi culpa minha", "desculpa por te cansar"];
const Bilhetes: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "sol");
    const n = Math.min(FRASES.length, 1 + Math.floor(t * 1.6));
    for (let i = 0; i < n; i++) {
      const s = Math.min(1, (t - i / 1.6) * 6), x = 540 + ((i % 2) ? 120 : -120), y = 420 + i * 200;
      g.save(); g.translate(x, y); g.rotate((i % 2 ? 1 : -1) * 0.07); g.scale(s, s);
      g.fillStyle = ["#fff8e8", "#ffe8f0", "#f0f0ff"][i % 3]; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(-330, -70, 660, 140, 10); g.fill(); g.stroke();
      g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-330, 0); g.lineTo(330, 0); g.stroke();
      g.fillStyle = LETRA; g.font = "italic 700 50px 'Segoe Print', 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText(FRASES[i], 0, 18);
      g.restore();
    }
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o último bilhete: "desculpa, Lia ♡" sendo escrito, na mesma letra */
const Escreve: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "sol");
    g.save(); g.translate(540, 940); g.rotate(-0.05);
    g.fillStyle = "#fff8e8"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(-420, -260, 840, 520, 16); g.fill(); g.stroke();
    g.strokeStyle = "rgba(90,130,200,.3)"; g.lineWidth = 4; for (let y = -160; y < 240; y += 90) { g.beginPath(); g.moveTo(-380, y); g.lineTo(380, y); g.stroke(); }
    g.fillStyle = LETRA; g.textAlign = "center";
    const p1 = Math.min(1, Math.max(0, (t - 0.3) / 1.6)), p2 = Math.min(1, Math.max(0, (t - (LIA_ESCRITA - 0.6)) / 0.6));
    g.font = "italic 700 96px 'Segoe Print', 'Comic Sans MS', cursive";
    const l1 = "desculpa,", w1 = g.measureText(l1).width; g.save(); g.beginPath(); g.rect(-w1 / 2 - 10, -170, (w1 + 20) * p1, 160); g.clip(); g.fillText(l1, 0, -50); g.restore();
    g.font = "italic 700 150px 'Segoe Print', 'Comic Sans MS', cursive";
    const l2 = "Lia ♡", w2 = g.measureText(l2).width; g.save(); g.beginPath(); g.rect(-w2 / 2 - 10, -10, (w2 + 20) * p2, 220); g.clip(); g.fillText(l2, 0, 150); g.restore();
    // a caneta
    const cx = p2 > 0 ? -w2 / 2 + (w2 + 20) * p2 : -w1 / 2 + (w1 + 20) * p1, cy = p2 > 0 ? 130 : -60;
    g.strokeStyle = "#2a2a3a"; g.lineWidth = 24; g.lineCap = "round"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 200, cy - 320); g.stroke();
    g.fillStyle = PELE; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.ellipse(cx + 165, cy - 250, 85, 72, 0.6, 0, 7); g.fill(); g.stroke();
    g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o fim: o pote cheio, aberto, na mesa vazia, com o sol entrando */
const PoteMesa: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    fundo(g, t, "sol");
    g.fillStyle = "#a8704a"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.moveTo(-40, 1300); g.lineTo(1120, 1240); g.lineTo(1120, 1960); g.lineTo(-40, 1960); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,220,150,.25)"; g.beginPath(); g.moveTo(200, 0); g.lineTo(700, 0); g.lineTo(1000, 1300); g.lineTo(300, 1300); g.fill(); // feixe de sol
    desenhaPote(g, 540, 1010, 0.95, 1, 6, ferve(t)); // tampa fora do quadro
    g.save(); g.translate(820, 1400); g.rotate(0.15); g.fillStyle = "#fff8e8"; g.strokeStyle = INK; g.lineWidth = 6; g.fillRect(-120, -60, 240, 120); g.strokeRect(-120, -60, 240, 120);
    g.fillStyle = LETRA; g.font = "italic 700 44px 'Segoe Print', 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("Lia ♡", 0, 16); g.restore();
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** quadro dentro do quadro: a janela com chuva (vista de fora, com o batente e as gotas no vidro) */
const Janela: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, border: "90px solid #2a2a3a", borderTopWidth: 200, borderBottomWidth: 300, boxShadow: "inset 0 0 0 10px #1c1220" }} />
    <div style={{ position: "absolute", left: 535, top: 200, width: 10, bottom: 300, background: "#2a2a3a" }} />
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 40 }, (_, i) => { const x = 100 + ((i * 97) % 880), y = 220 + ((i * 211 + t * 260 * (1 + (i % 3))) % 1380); return <ellipse key={i} cx={x} cy={y} rx={6} ry={10} fill="rgba(220,235,255,.55)" />; })}
    </svg>
  </AbsoluteFill>
);

// ---------------- composição ----------------
export const Unethical: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("unethical");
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
  const sai = (t0: number, t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15)) * (t >= t0 ? 1 : 0);
  let close: React.ReactNode = null;
  if (c.close === "pote" && t < 3.2) close = <Pote t={t} vis={sai(0, 3.2)} />;
  if (c.close === "presente" && t < 4.0) close = <Presente t={t} vis={sai(0, 4.0)} />;
  if (c.close === "janela" && t < PORTA) close = <Janela t={t} />;
  if (c.close === "retrato" && t < 2.6) close = <Retrato t={t} vis={sai(0, 2.6)} />;
  if (c.close === "maos" && t < SOLTA + 0.3) close = <Maos t={t} vis={sai(0, SOLTA + 0.3)} />;
  if (c.close === "chat" && t < 3.4) close = <Chat t={t} vis={sai(0, 3.4)} />;
  if (c.close === "tampa" && t < 1.6) close = <Tampa t={t} vis={sai(0, 1.6)} />;
  if (c.close === "bilhetes" && t < 3.6) close = <Bilhetes t={t} vis={sai(0, 3.6)} />;
  if (c.close === "escreve" && t < LIA_ESCRITA + 0.9) close = <Escreve t={t} vis={sai(0, LIA_ESCRITA + 0.9)} />;
  // o fim: depois da última frase, o pote cheio na mesa (a música fecha)
  if (sec >= T_FIM - 0.3) close = <PoteMesa t={sec - T_FIM} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} />;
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
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="UNETHICAL" artista="Faouzia" cor="#d65a7a" />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "FAOUZIA / UNETHICAL", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="UNETHICAL" subtitulo="Faouzia" detalhe="Film Noir (2025)" imagem="unethical/banner.png" cor="#d65a7a" duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={UNET_FRAMES + 1} pergunta="" compartilhar={{ musica: "UNETHICAL", artista: "Faouzia" }} cor="#d65a7a" />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const UnethicalAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = UNET_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.1), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 20, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("unethical/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("unethical/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("unethical/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

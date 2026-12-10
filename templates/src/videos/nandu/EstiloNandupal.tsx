// Teste do estilo "feito à mão" (referência @nandupal_anime, usuário 09/12/2026). 8 s, sala de casa à noite.
// Mostra o ritmo, não uma história: pose que SEGURA e ESTALA, squash & stretch no susto e no pulo, câmera por CORTES
// (plano médio -> close no susto -> aberto -> close do pai -> dois), quadro de impacto, fundo da emoção e tremor.
// Composição "EstiloNandupal" (240 quadros). Sem áudio.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CenaViva, Ator } from "../comum/CenaViva";
import { Acabamento } from "../comum/Acabamento";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { GAROTO, vida, FrontOpts } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { amassaEstica, camCortes, estalo, fasePasso, chaves, soluco, ouvindo } from "../comum/animacao";
import { V3 } from "../comum/kitcenarios";

export const NANDU_FRAMES = 240;
const S = 30; // quadros por segundo

// marcas de tempo (s)
const SUSTO = 2.1, PAI_ENTRA = 3.6, PAI_PARA = 4.9, PERGUNTA = 5.1, PULO = 6.6, POUSO = 7.05;

const GAROTO_EM: V3 = [0.6, 0, -1.6];
const paiX = (t: number) => -3.3 + 2.75 * chaves(t, [[0, 0], [PAI_ENTRA, 1]], PAI_PARA - PAI_ENTRA);

const garoto: Ator = {
  o: GAROTO,
  onde: (t) => [GAROTO_EM[0], Math.max(0, 0.42 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - PULO) / (POUSO - PULO))))), GAROTO_EM[2]],
  f: (t): FrontOpts => {
    const v = vida(t, GAROTO.seed);
    if (t < SUSTO - 0.1) return { ...v, expr: "linha", prop: "phone", maos: "segurar" };           // segura: lendo
    if (t < SUSTO) return { ...v, expr: "olhaBaixo", prop: "phone", encolher: 0.4 };               // antecipação
    if (t < PAI_ENTRA) return { ...v, expr: "olhosGrandes", prop: "phone", sinal: "exclamacao", sinalT: Math.min(1, (t - SUSTO) * 6), pulo: 0.15 * Math.max(0, 1 - (t - SUSTO) * 5) };
    if (t < PERGUNTA) return { ...v, expr: "assustado", look: -1, maos: "nuca" };                   // vira para o pai
    if (t < PULO - 0.12) return { ...v, expr: "sweat", look: -1, maos: "nuca", encolher: 0.3 };
    if (t < POUSO + 0.2) return { ...v, expr: "estrelas", maos: "acenar", pulo: 0 };
    return { ...v, expr: "feliz", maos: "pazDupla" };
  },
  escala: (t) => amassaEstica(t, [
    { t: SUSTO, tipo: "amassa", forca: 0.12 }, { t: SUSTO, tipo: "estica", forca: 0.2 },
    { t: PULO, tipo: "amassa", forca: 0.18 }, { t: PULO, tipo: "estica", forca: 0.22 }, { t: POUSO, tipo: "pousa", forca: 0.2 },
  ]),
  inclina: (t) => (t >= SUSTO && t < SUSTO + 0.5 ? 0.12 * (1 - estalo(t, SUSTO + 0.25, 0.12, 0.05)) : 0),
};

const pai: Ator = {
  o: EXTRAS.pai,
  onde: (t) => [paiX(t), 0, -1.75],
  f: (t): FrontOpts => {
    const v = vida(t, EXTRAS.pai.seed);
    if (t < PAI_PARA) return { ...v, mode: "anda", phase: fasePasso(t, 1.6, 8, 2), facing: 1, expr: "neutral" };
    if (t < PULO) return { ...v, expr: "pensativo", look: 1, sinal: "pergunta", sinalT: Math.min(1, (t - PERGUNTA) * 5) };
    return { ...v, expr: "feliz", look: 1, maos: "acenar" };
  },
  escala: (t) => amassaEstica(t, [{ t: PAI_PARA, tipo: "pousa", forca: 0.08 }]), // assenta ao parar
};

// planos (câmera por cortes; um close a cada virada)
const meio = { pos: [0.85, 1.2, 1.4] as V3, look: [0.6, 0.95, -1.6] as V3, fov: 40 };
const close = { pos: [0.62, 1.12, 0.75] as V3, look: [0.6, 1.02, -1.6] as V3, fov: 38 };
const aberto = { pos: [-0.2, 1.55, 4.0] as V3, look: [-0.15, 1.0, -2.2] as V3, fov: 54 };
const closePai = { pos: [-0.5, 1.12, 0.6] as V3, look: [-0.55, 1.02, -1.75] as V3, fov: 38 };
const dois = { pos: [0.05, 1.3, 3.5] as V3, look: [0.05, 1.0, -1.7] as V3, fov: 44 };
const PLANOS = [
  { t0: 0, cam: meio, empurra: 0.02 },
  { t0: SUSTO, cam: close, empurra: 0.08, treme: 0.35 },
  { t0: PAI_ENTRA, cam: aberto, empurra: 0.02 },
  { t0: PERGUNTA, cam: closePai, empurra: 0.06 },
  { t0: PULO - 0.25, cam: dois, empurra: 0.03, treme: 0.0 },
  { t0: POUSO, cam: dois, empurra: 0.05, treme: 0.25 },
];

export const EstiloNandupal: React.FC = () => {
  const f = useCurrentFrame(), t = f / S, L = LUZ_TODOS.salaCasa;
  const q = (s: number) => Math.round(s * S);
  return (
    <AbsoluteFill style={{ background: L.ceu }}>
      <Tremor de={q(SUSTO)} ate={q(SUSTO + 0.35)} forca={16}>
        <Tremor de={q(POUSO)} ate={q(POUSO + 0.2)} forca={10}>
          <ThreeCanvas width={1080} height={1920} gl={{ antialias: false }} camera={{ fov: 45 }}>
            <CenaViva nome="salaCasa" t={t} elenco={[garoto, pai]} cam={(tt) => camCortes(tt, PLANOS)} />
          </ThreeCanvas>
        </Tremor>
      </Tremor>
      <Acabamento luz={L.rim ?? L.cor} canto="topoDir" nevoa={L.chao} forca={0.45} />
      <FundoEmocao de={q(SUSTO + 0.2)} ate={q(PAI_ENTRA)} simbolo="!" cor="#f0c040" buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />
      <Impacto de={q(SUSTO)} x={540} y={900} />
      <FundoEmocao de={q(PERGUNTA + 0.15)} ate={q(PULO - 0.25)} simbolo="?" cor="#f07a7a" buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />
      <Impacto de={q(POUSO)} x={540} y={1050} dur={10} />
    </AbsoluteFill>
  );
};

// ---------------- ChoroAnime (6 s): o choro em 3 tempos, cada um com seu plano ----------------
// 0-1,6 s segurando o choro (marejado, lábio tremendo, cabeça baixando) -> estala para o close e as lágrimas descem
// (chorando: rios + gotas) -> corte para o plano médio no berreiro (cachoeira, soluço sacudindo o corpo, fundo nuvem)
// -> limpa o rosto com a mão (chorando, soluço fraco). Composição "ChoroAnime" (180 quadros).
export const CHORO_FRAMES = 180;
const DESCE = 1.6, BERRA = 3.3, LIMPA = 4.9;
const choroso: Ator = {
  o: GAROTO,
  onde: () => GAROTO_EM,
  f: (t): FrontOpts => {
    const v = vida(t, GAROTO.seed), s = soluco(t, t < DESCE ? 0.2 : t < BERRA ? 0.6 : t < LIMPA ? 1 : 0.45);
    const baixa = chaves(t, [[0, 0], [0.5, -4], [DESCE, -7], [BERRA, 2], [LIMPA, -5]], 0.3); // cabeça (graus)
    if (t < DESCE) return { ...v, blink: false, expr: "marejado", headTilt: baixa + 1.2 * Math.sin(Math.floor(t * 12) * 2.1), encolher: 0.15 + s * 0.3, maos: "peito" };
    if (t < BERRA) return { ...v, blink: false, expr: "chorando", headTilt: baixa + s * 3, encolher: 0.25 + s * 0.5, maos: "peito" };
    if (t < LIMPA) return { ...v, blink: false, expr: "berreiro", headTilt: baixa + s * 5, encolher: 0.35 + s * 0.6 };
    return { ...v, blink: false, expr: "chorando", headTilt: baixa + s * 2, encolher: 0.2 + s * 0.3, maos: "rosto" };
  },
  escala: (t) => {
    const [sx, sy] = amassaEstica(t, [{ t: DESCE, tipo: "amassa", forca: 0.08 }, { t: DESCE, tipo: "estica", forca: 0.1 }, { t: BERRA, tipo: "estica", forca: 0.16 }]);
    const k = 1 - 0.06 * soluco(t, t < DESCE ? 0.3 : t < BERRA ? 0.7 : t < LIMPA ? 1 : 0.5); // tranco do soluço
    return [sx / Math.sqrt(k), sy * k];
  },
  inclina: (t) => (t >= BERRA && t < LIMPA ? 0.05 * Math.sin(Math.floor(t * 12) * 1.3) : 0),
};
const closeChoro = { pos: [0.62, 1.12, 0.9] as V3, look: [0.6, 1.0, -1.6] as V3, fov: 36 };
const closeMais = { pos: [0.6, 1.1, 0.75] as V3, look: [0.6, 1.02, -1.6] as V3, fov: 34 };
const medioChoro = { pos: [0.75, 1.2, 1.8] as V3, look: [0.6, 0.9, -1.6] as V3, fov: 40 };
const PLANOS_CHORO = [
  { t0: 0, cam: closeChoro, empurra: 0.06 },
  { t0: DESCE, cam: closeMais, empurra: 0.07, treme: 0.2 },
  { t0: BERRA, cam: medioChoro, empurra: 0.05, treme: 0.3 },
  { t0: LIMPA, cam: closeChoro, empurra: 0.03 },
];
export const ChoroAnime: React.FC = () => {
  const f = useCurrentFrame(), t = f / S, L = LUZ_TODOS.salaCasa;
  const q = (s: number) => Math.round(s * S);
  return (
    <AbsoluteFill style={{ background: L.ceu }}>
      <Tremor de={q(BERRA)} ate={q(BERRA + 0.3)} forca={12}>
        <ThreeCanvas width={1080} height={1920} gl={{ antialias: false }} camera={{ fov: 45 }}>
          <CenaViva nome="salaCasa" t={t} elenco={[choroso]} cam={(tt) => camCortes(tt, PLANOS_CHORO)} />
        </ThreeCanvas>
      </Tremor>
      <Acabamento luz={L.rim ?? L.cor} canto="topoDir" nevoa={L.chao} forca={0.45} />
      <FundoEmocao de={q(BERRA + 0.1)} ate={q(LIMPA)} simbolo="nuvem" cor="#6a8ac8" buraco={{ x: 540, y: 1000, rx: 430, ry: 660 }} />
    </AbsoluteFill>
  );
};

// ---------------- OuvindoMusica (6 s): pôr o fone e ouvir ----------------
// 0-1,4 s fone no pescoço (close) -> leva a mão à orelha e o fone ESTALA para a cabeça (amassa/estica) ->
// corte para o plano médio: cabeça marcando a batida (ouvindo(t, 92)), nota em cima, olho fechado curtindo.
// Composição "OuvindoMusica" (180 quadros).
export const OUVINDO_FRAMES = 180;
const POE = 1.4, CURTE = 2.6;
const ouvinte: Ator = {
  o: GAROTO,
  onde: () => GAROTO_EM,
  f: (t): FrontOpts => {
    const v = vida(t, GAROTO.seed);
    if (t < POE - 0.15) return { ...v, expr: "neutral", fone: "pescoco" };
    if (t < POE) return { ...v, expr: "olhaBaixo", fone: "pescoco", maos: "orelha", encolher: 0.2 }; // antecipação
    if (t < CURTE) return { ...v, ...ouvindo(t - POE, 92, 3, 0.6), expr: "smile_closed", maos: "orelha" };
    return { ...v, ...ouvindo(t - POE, 92, 3), expr: t % 2.4 < 1.6 ? "smile_closed" : "feliz" };
  },
  escala: (t) => amassaEstica(t, [{ t: POE, tipo: "amassa", forca: 0.1 }, { t: POE, tipo: "estica", forca: 0.14 }]),
};
const PLANOS_OUVINDO = [
  { t0: 0, cam: closeChoro, empurra: 0.04 },
  { t0: POE, cam: closeMais, empurra: 0.07, treme: 0.15 },
  { t0: CURTE, cam: medioChoro, empurra: 0.05 },
];
export const OuvindoMusica: React.FC = () => {
  const f = useCurrentFrame(), t = f / S, L = LUZ_TODOS.salaCasa;
  return (
    <AbsoluteFill style={{ background: L.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false }} camera={{ fov: 45 }}>
        <CenaViva nome="salaCasa" t={t} elenco={[ouvinte]} cam={(tt) => camCortes(tt, PLANOS_OUVINDO)} />
      </ThreeCanvas>
      <Acabamento luz={L.rim ?? L.cor} canto="topoDir" nevoa={L.chao} forca={0.45} />
    </AbsoluteFill>
  );
};

// Teste do estilo sombrio (usuário, 09/12/2026): cartão de abertura "MÚSICA · nossa interpretação" (estudo @ecoemcena.bs),
// quartoEscuro -> beco (a sombra o segue, ele corre: fluidez automática com rastro) -> cemiterio -> cartão SIM/NÃO.
// Sem áudio e sem narração (teste de imagem). Composição "TesteSombrio" (15 s, 450 quadros).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CenaViva, Ator, NomeCenario } from "../comum/CenaViva";
import { Acabamento } from "../comum/Acabamento";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { Pincelada } from "../comum/TransicaoPintada";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { GAROTO, vida, FrontOpts } from "../comum/toon";
import { EXTRAS, roupaDeEpoca } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { amassaEstica, camCortes, fasePasso, soluco, Plano } from "../comum/animacao";
import { V3 } from "../comum/kitcenarios";

export const SOMBRIO_FRAMES = 450;
const S = 30;
const ELE = roupaDeEpoca(GAROTO, "sombrio");
const T_BECO = 4.6, T_CEM = 10.0, T_FIM = 13.0;
const P = (pos: V3, look: V3, fov: number): Plano => ({ pos, look, fov });
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// ---------------- 1. quarto escuro (o relógio, depois ele) ----------------
const quarto: Ator[] = [{
  o: ELE, onde: () => [0, 0, -1.6],
  f: (t): FrontOpts => {
    const v = vida(t, GAROTO.seed), s = soluco(t, t < 3.5 ? 0.3 : 0.8);
    return { ...v, blink: false, expr: t < 3.5 ? "marejado" : "chorando", maos: "peito", headTilt: -5 + s * 3, encolher: 0.2 + s * 0.4 };
  },
  escala: (t) => { const k = 1 - 0.05 * soluco(t, t < 3.5 ? 0.3 : 0.8); return [1 / Math.sqrt(k), k]; },
}];
const planosQuarto = [
  { t0: 0, cam: P([-0.55, 1.0, -2.3], [-0.95, 0.65, -3.98], 44), empurra: 0.06 }, // o relógio 03:00 (plano vazio da abertura)
  { t0: 2.4, cam: P([0.15, 1.15, 0.7], [0, 1.0, -1.6], 38), empurra: 0.07 },
];

// ---------------- 2. beco (anda, a sombra aparece, ele corre) ----------------
const ANDA = 2.2, SUSTO = 2.5, VE = 3.8, CORRE = 4.3, SAI = 4.9;
const becoX = (t: number) => t < CORRE ? -1.5 + 1.7 * Math.sin(clamp01(t / ANDA) * Math.PI / 2) : 0.2 + 3.4 * clamp01((t - CORRE) / (SAI - CORRE)) ** 1.4; // anda e freia; depois dispara
const beco: Ator[] = [
  { o: ELE, onde: (t) => [becoX(t), 0, -3.2],
    f: (t): FrontOpts => {
      const v = vida(t, GAROTO.seed);
      if (t < ANDA) return { ...v, mode: "anda", phase: fasePasso(t, 1.7, 8, 2), facing: 1, expr: "olhaBaixo", maos: "bolso" };
      if (t < SUSTO) return { ...v, expr: "olhaLado", look: -1, sinal: "reticencias", sinalT: Math.min(1, (t - ANDA) * 5) };
      if (t < CORRE) return { ...v, expr: "assustado", sinal: "exclamacao", sinalT: Math.min(1, (t - SUSTO) * 6), encolher: 0.4 };
      return { ...v, mode: "anda", phase: fasePasso(t, 3.4, 8, 2), facing: 1, expr: "assustado" };
    },
    escala: (t) => amassaEstica(t, [{ t: SUSTO, tipo: "amassa", forca: 0.14 }, { t: SUSTO, tipo: "estica", forca: 0.2 }, { t: CORRE, tipo: "amassa", forca: 0.15 }]) },
  { o: EXTRAS.sombra, onde: (t) => (t < VE ? [-0.4, 0, -9] : [-0.75, 0, -5.4]),
    f: (t): FrontOpts => ({ ...vida(t, 66), expr: "zombie", encolher: 0.1 }) },
];
const planosBeco = [
  { t0: 0, cam: P([0, 1.35, 1.8], [0, 1.1, -6], 50), empurra: 0.02 },
  { t0: SUSTO, cam: P([0.3, 1.15, -0.9], [0.2, 1.0, -3.2], 38), empurra: 0.08, treme: 0.35 },
  { t0: VE, cam: P([0, 1.35, 1.8], [0, 1.1, -6], 50), empurra: 0.04 },
];

// ---------------- 3. cemitério (a lápide com flores, ele olha para a luz) ----------------
const cem: Ator[] = [{
  o: ELE, onde: () => [1.0, 0, -4.7],
  f: (t): FrontOpts => {
    const v = vida(t, GAROTO.seed);
    if (t < 1.6) return { ...v, blink: false, expr: "marejado", maos: "peito", headTilt: -6 };
    return { ...v, expr: "linha", look: -1, headTilt: 2 };
  },
}];
const planosCem = [
  { t0: 0, cam: P([0.3, 1.25, -1.0], [1.3, 0.9, -5.6], 44), empurra: 0.03 },
  { t0: 1.6, cam: P([0.8, 1.15, -2.4], [1.0, 1.0, -4.7], 38), empurra: 0.05 },
];

const Cena: React.FC<{ nome: NomeCenario; t: number; elenco: Ator[]; planos: Parameters<typeof camCortes>[1] }> = ({ nome, t, elenco, planos }) => (
  <ThreeCanvas width={1080} height={1920} gl={{ antialias: false }} camera={{ fov: 45 }}>
    <CenaViva key={nome} nome={nome} t={t} elenco={elenco} cam={(tt) => camCortes(tt, planos)} />
  </ThreeCanvas>
);

export const TesteSombrio: React.FC = () => {
  const f = useCurrentFrame(), t = f / S, q = (s: number) => Math.round(s * S);
  const nome: NomeCenario = t < T_BECO ? "quartoEscuro" : t < T_CEM ? "beco" : "cemiterio";
  const L = LUZ_TODOS[nome];
  const troca = (t0: number) => (t > t0 - 0.35 && t < t0 + 0.35 ? (t - (t0 - 0.35)) / 0.7 : 0);
  return (
    <AbsoluteFill style={{ background: "#05050a" }}>
      <Tremor de={q(T_BECO + SUSTO)} ate={q(T_BECO + SUSTO + 0.35)} forca={16}>
        {nome === "quartoEscuro" && <Cena nome={nome} t={t} elenco={quarto} planos={planosQuarto} />}
        {nome === "beco" && <Cena nome={nome} t={t - T_BECO} elenco={beco} planos={planosBeco} />}
        {nome === "cemiterio" && <Cena nome={nome} t={t - T_CEM} elenco={cem} planos={planosCem} />}
      </Tremor>
      <Acabamento luz={L.rim ?? L.cor} canto="topoDir" nevoa={L.chao} forca={0.5} />
      <FundoEmocao de={q(T_BECO + SUSTO + 0.15)} ate={q(T_BECO + VE)} simbolo="raio" cor="#5a1a2a" buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />
      <Impacto de={q(T_BECO + SUSTO)} x={540} y={900} cor="#ff4a5a" />
      <CartaoMusica de={0} ate={q(2.4)} titulo="Sombra" artista="teste" cor="#b05aff" />
      <Pincelada u={troca(T_BECO)} cor="#141020" seed={3} />
      <Pincelada u={troca(T_CEM)} cor="#141020" seed={5} />
      <CartaoPergunta de={q(T_FIM)} ate={SOMBRIO_FRAMES + 1} pergunta="VOCÊ JÁ SENTIU QUE ALGO TE SEGUIA?" />
    </AbsoluteFill>
  );
};

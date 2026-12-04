import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "./Acabamento";
import { GAROTO, GAROTA, FrontOpts, vida, Outfit } from "./toon";
import { TODOS_CENARIOS, LUZ_TODOS } from "./kitcidade";
import { CenaViva, Ator, NomeCenario } from "./CenaViva";
import { V3 } from "./kitcenarios";

// Conferência dos cenários (composição "Cenarios", 1 cenário por quadro, na ordem de TODOS_CENARIOS; o último quadro =
// o primeiro visto por uma moldura de porta). Igual a um vídeo de verdade (CenaViva): contorno de tinta, luz do
// cenário no casal, sombra, reflexo no molhado, trânsito/gente/chuva congelados em t = 2.3 s, e Acabamento.
// Render: npx remotion still src/index.ts Cenarios ../out/cenario_0.png --frame=0
export const NOMES = Object.keys(TODOS_CENARIOS) as NomeCenario[];
const MOLD = NOMES.length;

// pose do casal em cada cenário (em pé ou andando; sem sentar); `a`/`b` = nome do lugar (senão: primeiro lugar,
// e a garota 0.62 m ao lado)
type Pose = { a: FrontOpts; b: FrontOpts | null; sentaA?: number; sentaB?: number; la?: string; lb?: string; ob?: Outfit };
const POSES: Partial<Record<NomeCenario, Pose>> = {
  quarto: { a: { expr: "smile_closed" }, b: { expr: "blush" }, la: "centro", lb: "janela" },
  quartoManha: { a: { expr: "feliz" }, b: { expr: "smile_closed", maos: "acenar" }, la: "centro", lb: "janela" },
  carro: { a: { expr: "linha" }, b: null },
  aviao: { a: { expr: "olhaLado", look: 1 }, b: null },
  parqueOutono: { a: { mode: "anda", phase: 0.15, expr: "feliz", maos: "bolso" }, b: { mode: "anda", phase: 0.65, expr: "gatinho", mascote: "ombro", pipo: "feliz" } },
  campoFlores: { a: { expr: "pensativo" }, b: { expr: "linha" } },
  bosquePorDoSol: { a: { expr: "olhosGrandes", maos: "segurar" }, b: { expr: "piscadinha", maos: "paz" } },
  telhadoEstrelas: { a: { expr: "estrelas" }, b: { expr: "apaixonado" } },
  posteBanco: { a: { expr: "olhaBaixo" }, b: { expr: "envergonhado" }, la: "banco", lb: "banco2" },
  tremNoite: { a: { expr: "tedio", maos: "orelha" }, b: { expr: "linha" }, la: "banco", lb: "banco2" },
  balancoMar: { a: { expr: "feliz", mascote: "cabeca", pipo: "pula" }, b: { expr: "feliz", maos: "camera" } },
  ponteRiacho: { a: { expr: "olhosGrandes" }, b: { expr: "gatinho", maos: "pazDupla" }, la: "margem" },
  escadaNuvem: { a: { mode: "anda", phase: 0.4, expr: "determined" }, b: { mode: "anda", phase: 0.9, expr: "feliz" } },
  pierNevoa: { a: { expr: "choro" }, b: null, la: "meio" },
  plataformaNeve: { a: { expr: "assustado", neve: true }, b: { expr: "emburrado", neve: true, maos: "cruzados" } },
  cafeChuva: { a: { expr: "emburrado", maos: "cruzados" }, b: { expr: "feliz", fala: 0.8 } },
  festa: { a: { expr: "feliz", pulo: 0.4, maos: "acenar" }, b: { expr: "estrelas", maos: "pazDupla" } },
  piscina: { a: { expr: "feliz", maos: "acenar" }, b: { expr: "smile_closed" }, la: "borda" },
  // cenários novos (kitcidade)
  cruzamento: { a: { expr: "linha", maos: "bolso" }, b: { expr: "smile_closed", maos: "segurar" }, la: "esquina", lb: "esquina2" },
  ruaNoite: { a: { expr: "estrelas", look: 1 }, b: { expr: "olhosGrandes", maos: "camera", mascote: "pe", pipo: "pula" }, la: "meio" },
  ruaChuva: { a: { expr: "smile_closed", guardaChuva: "#2a4a8a", molhado: false }, b: { expr: "envergonhado" }, la: "calcada", lb: "calcada2" },
  cerejeira: { a: { expr: "apaixonado" }, b: { expr: "envergonhado", mascote: "ombro", pipo: "dorme" }, la: "banco", lb: "banco2" },
  cabanaNeve: { a: { expr: "feliz", neve: true }, b: { expr: "smile_closed", neve: true, mascote: "cabeca", pipo: "esconde" }, la: "trilha" },
  vilaOutono: { a: { mode: "anda", phase: 0.2, expr: "feliz" }, b: { mode: "anda", phase: 0.7, expr: "olhosGrandes", maos: "segurar" }, la: "rua" },
  corredorAzul: { a: { expr: "assustado", look: 1 }, b: { expr: "pensativo" }, la: "meio" },
  portaNuvens: { a: { expr: "olhosGrandes" }, b: { expr: "feliz", maos: "acenar" }, la: "caminho" },
  quartoGamer: { a: { expr: "determined" }, b: { expr: "tedio" }, la: "cadeira", lb: "cama" },
  lojaConveniencia: { a: { expr: "assustado", maos: "segurar" }, b: null, la: "corredor", ob: undefined },
  abrigoOnibus: { a: { expr: "olhaBaixo" }, b: null, la: "banco" },
  campoPorDoSol: { a: { expr: "linha" }, b: { expr: "apaixonado" }, la: "campo" },
  trilhoNevoa: { a: { expr: "olhaBaixo", maos: "bolso" }, b: null, la: "beira" },
};

export const Cenarios: React.FC = () => {
  const i = Math.min(MOLD, useCurrentFrame()), nome = NOMES[i === MOLD ? 0 : i], L = LUZ_TODOS[nome], t = 2.3;
  const pz = POSES[nome] ?? { a: { expr: "smile_closed" }, b: { expr: "blush" } };
  // sem sentar (pedido do usuário): lugar de assento vira "em pé na frente dele", no chão
  const pe = (nomeL: string | undefined, p: V3): V3 => nomeL && /banco|cadeira|cama|sentado|motorista|passageiro|balanco|janela/.test(nomeL) && p[1] > 0.2 ? [p[0], 0, p[2] + 0.8] : p;
  const lugarA = (lg: Record<string, V3>) => pe(pz.la, (pz.la && lg[pz.la]) || Object.values(lg)[0]);
  const elenco: Ator[] = [{ o: GAROTO, f: (tt) => ({ ...vida(tt, GAROTO.seed), ...pz.a }), onde: (_, lg) => lugarA(lg), senta: pz.sentaA }];
  if (pz.b) elenco.push({ o: pz.ob ?? GAROTA, f: (tt) => ({ ...vida(tt, GAROTA.seed), ...pz.b! }), senta: pz.sentaB,
    onde: (_, lg) => { if (pz.lb && lg[pz.lb]) return pe(pz.lb, lg[pz.lb]); const a = lugarA(lg); return [a[0] + 0.62, a[1], a[2] + 0.1]; } });
  return (
    <AbsoluteFill style={{ background: L.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false }} camera={{ fov: 45 }}>
        <CenaViva key={i} nome={nome} t={t} elenco={elenco} moldura={i === MOLD} />
      </ThreeCanvas>
      <Acabamento luz={L.rim ?? L.cor} canto={i % 2 ? "topoEsq" : "topoDir"} nevoa={L.chao} forca={0.45} />
      <div style={{ position: "absolute", left: 30, top: 30, color: "#ffd84a", font: "800 44px Inter, 'Segoe UI', Arial", textShadow: "0 2px 8px #000" }}>{i === MOLD ? "moldura" : nome}</div>
    </AbsoluteFill>
  );
};

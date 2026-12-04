// Demonstração do kit VIVO (composição "Vivo", 18 s): 6 cenas de 3 s com trânsito, gente andando, chuva, pétalas,
// neve e estrela cadente; casal "em dois" (12 desenhos/s) com poses-chave, cabelo atrasado e Pipo reagindo; troca de
// cena por pincelada ou folha passando (nunca corte seco/fade).
// Render: npx remotion render src/index.ts Vivo ../out/vivo.mp4
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "./Acabamento";
import { GAROTO, GAROTA, FrontOpts, vida } from "./toon";
import { roupaDeClima } from "./musica";
import { LUZ_TODOS } from "./kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "./CenaViva";
import { V3 } from "./kitcenarios";
import { fasePasso, chaves, ventoAtrasado, tremor } from "./animacao";
import { Pincelada, FolhaPassa } from "./TransicaoPintada";

const DUR = 3; // s por cena
const mov = (c: CamK, dz: number, dy = 0, dx = 0) => (t: number): CamK => ({ ...c, pos: [c.pos[0] + dx * t, c.pos[1] + dy * t, c.pos[2] + dz * t] });
const lado = (p: V3, dx: number, dz = 0.1): V3 => [p[0] + dx, p[1], p[2] + dz];

type Cena = { nome: NomeCenario; elenco: Ator[]; cam: (t: number, cams: Record<string, CamK>) => CamK; trans?: "pincel" | "folha"; cor?: string };
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed); // ritmos diferentes

const CENAS: Cena[] = [
  { // 1. cidade: o casal vem andando pela calçada, gente e carros passando, semáforo trocando
    nome: "cruzamento", trans: "pincel", cor: "#f2e6cf",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", phase: fasePasso(t, 1.6, 8, 0), expr: "smile_closed", maos: "bolso", vento: ventoAtrasado(() => 0, t, 0.15) }), onde: (t) => [-4.75, 0.15, 1.2 + t * 0.95] },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), mode: "anda", phase: fasePasso(t, 1.6, 8, 0.4), expr: chaves(t, [[0, 0], [1.4, 1]]) > 0.5 ? "feliz" : "smile_closed", fala: t > 1.4 && t < 2.4 ? 0.5 + 0.5 * Math.sin(t * 17) : 0, mascote: "ombro", pipo: t > 1.4 ? "feliz" : "normal", vento: 0.25 }), onde: (t) => [-4.1, 0.15, 1.35 + t * 0.95] },
    ],
    cam: (t, c) => mov({ ...c.esquina, pos: [-4.3, 1.45, 9.4] }, 0.55)(t),
  },
  { // 2. chuva: um guarda-chuva só; ela olha para ele (pose-chave), Pipo escondido
    nome: "ruaChuva", trans: "pincel", cor: "#2a3048",
    elenco: [
      { o: roupaDeClima(GAROTO, "chuva"), f: (t) => ({ ...vivo(3, t), expr: "smile_closed", guardaChuva: "#2a4a8a", mascote: "cabeca", pipo: "esconde" }), onde: (_, l) => l.calcada },
      { o: roupaDeClima(GAROTA, "chuva"), f: (t) => ({ ...vivo(5, t), expr: t > 1.3 ? "envergonhado" : "olhaBaixo", look: chaves(t, [[0, -0.6], [1.3, 1]]), encolher: 0.35, headTilt: chaves(t, [[0, 0], [1.3, 5]]) }), onde: (_, l) => lado(l.calcada, 0.5) },
    ],
    cam: (t, c) => mov({ pos: [-2.2, 1.25, 4.2], look: [-3.1, 1.0, 0.6], fov: 44 }, -0.25)(t),
  },
  { // 3. rua de noite: estrela cadente (t ~1.3 s); ela reage, Pipo pula
    nome: "ruaNoite", trans: "pincel", cor: "#f4c8dc",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: t > 1.5 ? "olhosGrandes" : "linha", look: 1, headTilt: -4, sinal: t > 1.6 ? "exclamacao" : undefined, sinalT: Math.min(1, (t - 1.6) * 4) }), onde: (_, l) => l.meio },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: t > 1.5 ? "estrelas" : "smile_closed", maos: t > 1.7 ? "pazDupla" : undefined, pulo: t > 1.7 && t < 2.2 ? Math.sin((t - 1.7) * Math.PI * 2) * 0.3 : 0, mascote: "pe", pipo: t > 1.6 ? "pula" : "normal" }), onde: (_, l) => lado(l.meio, 0.6) },
    ],
    cam: (t, c) => mov({ pos: [0.6, 1.1, 4.4], look: [0.4, 2.2, -8], fov: 52 }, -0.3, 0.05)(t),
  },
  { // 4. cerejeira: em pé na frente do banco, pétalas caindo; ele fala, ela encosta a cabeça; Pipo dormindo
    nome: "cerejeira", trans: "folha",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: "smile_closed", fala: t < 1.6 ? Math.max(0, Math.sin(t * 15)) * 0.8 : 0 }), onde: (_, l) => [l.banco[0] - 0.2, 0, l.banco[2] + 0.9] },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: t > 1.6 ? "apaixonado" : "envergonhado", headTilt: chaves(t, [[0, 0], [1.6, -9]]), mascote: "ombro", pipo: "dorme" }), onde: (_, l) => [l.banco2[0] + 0.15, 0, l.banco2[2] + 0.9] },
    ],
    cam: (t, c) => mov({ ...c.frente, pos: [0.0, 1.35, 3.6] }, -0.2, 0, 0.12)(t),
  },
  { // 5. vila de outono: andando de costas para dentro da feira, no meio de gente
    nome: "vilaOutono", trans: "pincel", cor: "#ffffff",
    elenco: [
      { o: roupaDeClima(GAROTO, "frio"), f: (t) => ({ ...vivo(3, t), mode: "anda", back: true, phase: fasePasso(t, 1.6, 8, 0), vento: 0.3 }), onde: (t) => [-0.5, 0, 3.2 - t * 0.95] },
      { o: roupaDeClima(GAROTA, "frio"), f: (t) => ({ ...vivo(5, t), mode: "anda", back: true, phase: fasePasso(t, 1.6, 8, 0.45), vento: ventoAtrasado((tt) => Math.sin(tt) * 0.2, t, 0.4) }), onde: (t) => [0.1, 0, 3.3 - t * 0.95] },
    ],
    cam: (t, c) => mov({ ...c.rua, pos: [0.1, 1.5, 7.2] }, -0.85)(t),
  },
  { // 6. cabana na neve: chegaram; ela treme de frio (tremor), ele sorri; Pipo escondido no cachecol
    nome: "cabanaNeve",
    elenco: [
      { o: roupaDeClima(GAROTO, "neve"), f: (t) => ({ ...vivo(3, t), expr: "feliz", neve: true, maos: t > 1.5 ? "acenar" : undefined }), onde: (_, l) => lado(l.trilha, -0.3, -1.4) },
      { o: roupaDeClima(GAROTA, "neve"), f: (t) => ({ ...vivo(5, t), expr: "gatinho", neve: true, encolher: 0.5, headTilt: tremor(t, 5, 1.5), mascote: "cabeca", pipo: "esconde" }), onde: (_, l) => lado(l.trilha, 0.3, -1.3) },
    ],
    cam: (t, c) => mov({ ...c.trilha, pos: [0.4, 1.4, 5.2] }, -0.35)(t),
  },
];
export const VIVO_QUADROS = CENAS.length * DUR * 30;

export const Vivo: React.FC = () => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const i = Math.min(CENAS.length - 1, Math.floor(frame / (DUR * fps))), c = CENAS[i], t = frame / fps - i * DUR, L = LUZ_TODOS[c.nome];
  // transição de 16 quadros centrada na troca: a anterior cobre a saída e a entrada
  const T = 16, ate = (frame % (DUR * fps));
  const sai = CENAS[i].trans && i < CENAS.length - 1 ? (ate - (DUR * fps - T / 2)) / T : -1; // fim desta cena
  const entra = i > 0 && CENAS[i - 1].trans ? (ate + T / 2) / T : -1; // começo desta (continuação da anterior)
  const trans = i > 0 && entra < 1 ? CENAS[i - 1] : CENAS[i], u = entra >= 0 && entra < 1 ? entra : sai;
  return (
    <AbsoluteFill style={{ background: L.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false }} camera={{ fov: 45 }}>
        <CenaViva key={c.nome} nome={c.nome} t={t} elenco={c.elenco} cam={c.cam as never} />
      </ThreeCanvas>
      <Acabamento luz={L.rim ?? L.cor} canto={i % 2 ? "topoEsq" : "topoDir"} nevoa={L.chao} forca={0.45} seed={i} />
      {trans.trans === "folha" ? <FolhaPassa u={u} seed={i} /> : <Pincelada u={u} cor={trans.cor} seed={i + 1} />}
    </AbsoluteFill>
  );
};

// Molde de vídeo: o vídeo inteiro sai de uma lista curta de cenas (dados), sem copiar 300 linhas de TSX por vídeo.
// Uso (videos/<pasta>/<Nome>.tsx, ~60-100 linhas):
//   const H = fazHistoria({ pasta: "minha-musica", credito: "ARTISTA / MÚSICA", narracao: { fim: 58.5, split: 53.3, pausa: 4 },
//     banner: { t: 18.4, titulo: "Música", subtitulo: "Artista", detalhe: "Álbum (ano)" },
//     abertura: { titulo: "MÚSICA", artista: "Artista", ate: 2.4 }, pergunta: { texto: "VOCÊ ...?" },
//     cenas: [{ a: 0, nome: "quarto", elenco: [{ quem: GAROTO, lugar: "centro", expr: [[0, "olhaBaixo"], [1.4, "pensativo"]], ouvindo: 92 }],
//               cam: { mira: "centro", dist: 3 } }, ...] });
//   export const MinhaMusica = H.Video, MinhaMusicaAudio = H.Audio, MM_FRAMES = H.FRAMES;
// Tempos `a`, `banner.t`, `efeitos` = tempo da NARRAÇÃO (palavras.json); o molde converte para o tempo do vídeo (nt).
// `a: "refrao"` = a cena do buraco da narração (refrão tocando sozinho). Ator e câmera aceitam a forma curta ou a
// completa (Ator do CenaViva / função de câmera) quando a cena pede algo fora do molde. Conferir: node scripts/conferir.mjs <Nome>.
import React from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Acabamento } from "./Acabamento";
import { Banner, BannerProps } from "./Banner";
import { Pincelada, FolhaPassa } from "./TransicaoPintada";
import { CartaoMusica, CartaoPergunta } from "./Cartoes";
import { Impacto, FundoEmocao, Tremor, Simbolo } from "./Efeitos";
import { Outfit, Expr, Maos, Sinal, FrontOpts, vida } from "./toon";
import { LUZ_TODOS, TODOS_CENARIOS } from "./kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "./CenaViva";
import { Movel } from "./movimento";
import { V3, Mat, Montado } from "./kitcenarios";
import { fasePasso, ouvindo as ouvindoBatida } from "./animacao";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

const FPS = 30;
/** valor que muda no tempo: fixo ou chaves [[t, valor], ...] (vale o último t <= agora; null = nada) */
export type NoTempo<T> = T | [number, T | null][];
const pega = <T,>(v: NoTempo<T> | undefined, t: number): T | undefined => {
  if (!Array.isArray(v)) return v;
  let r: T | null | undefined = undefined;
  for (const [a, x] of v as [number, T | null][]) if (t >= a) r = x;
  return r ?? undefined;
};
/** quando o valor mudou pela última vez (para o "pop" do sinal) */
const mudouEm = <T,>(v: NoTempo<T> | undefined, t: number) => {
  if (!Array.isArray(v)) return 0;
  let r = 0;
  for (const [a] of v as [number, unknown][]) if (t >= a) r = a;
  return r;
};

/** ator na forma curta */
export type AtorSimples = {
  quem: Outfit;
  /** ritmo próprio (respira/pisca): use o seed do personagem (garoto 3, garota 5, extras 7, 9...) */
  seed?: number;
  /** lugar do cenário (lugares do kit) + deslocamento em metros; ou `pos` fixo */
  lugar?: string; dx?: number; dz?: number; pos?: V3;
  facing?: -1 | 0 | 1; look?: number;
  expr?: NoTempo<Expr>; maos?: NoTempo<Maos>; sinal?: NoTempo<Sinal>;
  /** ouvindo música: fone na orelha + cabeça marcando a batida (bpm) */
  ouvindo?: number;
  /** anda: vem = para a câmera (+z, de frente); vai = para longe (-z, de costas, regra 32); direita/esquerda = em x (3/4).
   *  vel em m/s (0,45-0,6 andando), começa com rampa de `r` s (regra 42); o passo acompanha o deslocamento (regra 14) */
  anda?: { vel: number; dir: "vem" | "vai" | "direita" | "esquerda"; r?: number; de?: number };
  /** o resto do FrontOpts no tempo t (reach, encolher, prop, pulo...) */
  mais?: (t: number) => Partial<FrontOpts>;
  escala?: Ator["escala"]; inclina?: Ator["inclina"]; senta?: number;
};
/** câmera na forma curta: mira num lugar (ou segue o ator `segue`), a `dist` m, `lado` m, altura `h`, olhando a `alvoH`;
 *  `empurra` = quanto aproxima até o fim da cena (negativo = recua; 0,12 padrão) */
export type CamSimples = { mira?: string; dx?: number; dz?: number; alvo?: V3; segue?: number; dist?: number; lado?: number; h?: number; alvoH?: number; fov?: number; empurra?: number };
export type CamFn = (t: number, d: number, l: Record<string, V3>) => CamK;
export type CenaSimples = {
  a: number | "refrao"; nome: NomeCenario; elenco: (AtorSimples | Ator)[]; cam: CamSimples | CamFn;
  /** etiqueta amarela da cena (o scripts/texto.mjs põe no texto.json; sem etiqueta = nada no topo) */
  etiqueta?: string;
  trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir"; moveis?: (m: Movel) => Movel | null;
  /** camada por cima da cena (closes desenhados, celular...): sec = tempo do vídeo, t = tempo dentro da cena */
  por_cima?: (sec: number, t: number) => React.ReactNode;
};
export type HistoriaSpec = {
  pasta: string; credito: string;
  /** fim = duração da narração; split/pausa = onde a narração para e por quanto tempo o refrão toca sozinho */
  narracao: { fim: number; split?: number; pausa?: number };
  /** segundos de música sozinha no fim (3-5 s na música; 1,8 nos games) */
  fimExtra?: number;
  banner?: Omit<BannerProps, "duracao"> & { t: number; dur?: number };
  abertura?: { titulo: string; artista: string; cor?: string; ate?: number };
  pergunta?: { texto: string; dur?: number; compartilhar?: { musica: string; artista: string }; cor?: string };
  efeitos?: { impactos?: number[]; fundos?: { de: number; ate: number; simbolo: Simbolo; cor?: string }[]; tremores?: number[] };
  /** volumes da música: sob a voz, no refrão sozinho, no fim */
  volume?: { voz?: number; refrao?: number; fim?: number };
  cenas: CenaSimples[];
};

const em = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, p[1] ?? 0, p[2] + dz];
const andaDist = (t: number, vel: number, r = 0.5) => (t <= 0 ? 0 : t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));
const PASSO = 0.35;

/** onde o ator está no tempo t (mesma conta usada no vídeo e no conferir) */
export const ondeSimples = (s: AtorSimples) => (t: number, l: Record<string, V3>): V3 => {
  const base = s.pos ?? em(l[s.lugar ?? ""] ?? [0, 0, 0], s.dx, s.dz);
  if (!s.anda) return base; // na altura do lugar (telhado, calçada, palco)
  const d = andaDist(t - (s.anda.de ?? 0), s.anda.vel, s.anda.r), y = base[1];
  const dir = s.anda.dir;
  return dir === "vem" ? [base[0], y, base[2] + d] : dir === "vai" ? [base[0], y, base[2] - d] : [base[0] + (dir === "direita" ? d : -d), y, base[2]];
};
export const ehSimples = (a: AtorSimples | Ator): a is AtorSimples => "quem" in a;
export const paraAtor = (s: AtorSimples | Ator): Ator => {
  if (!ehSimples(s)) return s;
  const seed = s.seed ?? s.quem.seed ?? 1;
  return {
    o: s.quem, escala: s.escala, inclina: s.inclina, senta: s.senta, onde: ondeSimples(s),
    f: (t) => {
      const v = vida(t * (0.92 + (seed % 5) * 0.04), seed);
      const andando = s.anda && t >= (s.anda.de ?? 0);
      const lateral = s.anda && (s.anda.dir === "direita" ? 1 : s.anda.dir === "esquerda" ? -1 : 0);
      const sinal = pega(s.sinal, t);
      return {
        ...v, facing: (lateral || s.facing) as -1 | 0 | 1 | undefined, look: s.look,
        ...(s.ouvindo ? ouvindoBatida(t, s.ouvindo, seed) : {}),
        expr: pega(s.expr, t) ?? "neutral", maos: pega(s.maos, t),
        ...(sinal ? { sinal, sinalT: Math.min(1, (t - mudouEm(s.sinal, t)) * 5) } : s.ouvindo ? {} : { sinal: undefined }),
        ...(andando ? { mode: "anda" as const, phase: fasePasso(t, s.anda!.vel / PASSO, 8, seed * 0.13), back: s.anda!.dir === "vai" } : {}),
        ...(s.mais?.(t) ?? {}),
      };
    },
  };
};
const empurrar = (c: CamK, u: number, k: number): CamK => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k * u, c.pos[1] + (c.look[1] - c.pos[1]) * k * u, c.pos[2] + (c.look[2] - c.pos[2]) * k * u] });
/** câmera da cena no tempo t (mesma conta no vídeo e no conferir) */
export const camDaCena = (c: CenaSimples, t: number, d: number, l: Record<string, V3>): CamK => {
  if (typeof c.cam === "function") return c.cam(t, d, l);
  const k = c.cam, a0 = c.elenco[k.segue ?? 0];
  const alvo: V3 = k.alvo ?? (k.segue !== undefined || !k.mira ? (a0 ? (ehSimples(a0) ? ondeSimples(a0) : a0.onde)(t, l) : [0, 0, 0]) : em(l[k.mira] ?? [0, 0, 0], k.dx, k.dz));
  const cam: CamK = { pos: [alvo[0] + (k.lado ?? 0), alvo[1] + (k.h ?? 0.95), alvo[2] + (k.dist ?? 3.2)], look: [alvo[0], alvo[1] + (k.alvoH ?? 0.85), alvo[2]], fov: k.fov ?? 40 };
  return empurrar(cam, t / d, k.empurra ?? (k.segue !== undefined ? 0 : 0.12));
};

/** lugares de um cenário (montado uma vez, sem desenhar) */
const LUGARES: Partial<Record<NomeCenario, Record<string, V3>>> = {};
export const lugaresDe = (nome: NomeCenario) => {
  if (LUGARES[nome]) return LUGARES[nome]!;
  const m: Mat = (_k, p) => new THREE.MeshBasicMaterial(p as THREE.MeshBasicMaterialParameters);
  try {
    const r = (TODOS_CENARIOS[nome] as unknown as (b: { add: () => void }, m: Mat, o: V3) => Montado)({ add: () => {} }, m, [0, 0, 0]);
    return (LUGARES[nome] = r.lugares);
  } catch { return (LUGARES[nome] = {}); }
};

/** cenário montado sem desenhar: lugares, câmeras e as caixas sólidas (para o conferir.mjs checar colisão) */
export const montaCenario = (nome: NomeCenario) => {
  const caixas: { min: V3; max: V3; tipo: string }[] = [];
  const m: Mat = (_k, p) => new THREE.MeshBasicMaterial(p as THREE.MeshBasicMaterialParameters);
  const r = (TODOS_CENARIOS[nome] as unknown as (b: { add: (g: THREE.BufferGeometry) => void }, m: Mat, o: V3) => Montado)({
    add: (g) => { if (!g || !g.type || !/Box|Cylinder/.test(g.type)) return; g.computeBoundingBox(); const b = g.boundingBox!; caixas.push({ min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z], tipo: g.type }); },
  }, m, [0, 0, 0]);
  return { lugares: r.lugares, cameras: r.cameras, caixas };
};
/** nomes de todos os cenários do kit (para os scripts) */
export const NOMES_CENARIOS = Object.keys(TODOS_CENARIOS) as NomeCenario[];
/** todas as histórias feitas com o molde (o conferir.mjs acha a spec por aqui) */
export type Feita = { spec: HistoriaSpec; inicio: number[]; nt: (t: number) => number; FRAMES: number; atores: Ator[][] };
export const HISTORIAS: Record<string, Feita> = {};

export const fazHistoria = (h: HistoriaSpec) => {
  const { split, pausa = 0, fim } = h.narracao;
  const nt = (t: number) => (split === undefined || t < split ? t : t + pausa);
  const FRAMES = Math.round((fim + pausa + (h.fimExtra ?? 4)) * FPS), TOTAL = FRAMES / FPS;
  const inicio = h.cenas.map((c) => (c.a === "refrao" ? split ?? 0 : nt(c.a)));
  const fimDe = (i: number) => (i + 1 < h.cenas.length ? inicio[i + 1] : TOTAL);
  const atores = h.cenas.map((c) => c.elenco.map(paraAtor));
  const q = (s: number) => Math.round(s * FPS);
  const tituloAudio = (s: string) => staticFile(`${h.pasta}/${s}`);

  const Video: React.FC = () => {
    const f = useCurrentFrame(), sec = f / FPS, tx = useTexto(h.pasta);
    const sem = (getInputProps() as { semTexto?: boolean }).semTexto;
    let i = 0;
    for (let k = 0; k < h.cenas.length; k++) if (sec >= inicio[k]) i = k;
    const c = h.cenas[i], t = sec - inicio[i], d = fimDe(i) - inicio[i], Lz = LUZ_TODOS[c.nome], l = lugaresDe(c.nome);
    const TR = 16 / FPS;
    let trans: React.ReactNode = null;
    for (let k = 1; k < h.cenas.length; k++) {
      const nx = h.cenas[k]; if (!nx.trans) continue;
      const u = (sec - (inicio[k] - TR / 2)) / TR;
      if (u > 0 && u < 1) trans = nx.trans === "folha" ? <FolhaPassa u={u} seed={k} /> : <Pincelada u={u} cor={nx.cor} seed={k + 1} />;
    }
    const ef = h.efeitos ?? {};
    let cena: React.ReactNode = (
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
        <CenaViva key={i} nome={c.nome} t={t} elenco={atores[i]} moveis={c.moveis} cam={(tt) => camDaCena(c, tt, d, l)} />
      </ThreeCanvas>
    );
    for (const tr of ef.tremores ?? []) cena = <Tremor de={q(nt(tr))} ate={q(nt(tr) + 0.3)} forca={12}>{cena}</Tremor>;
    return (
      <AbsoluteFill style={{ background: Lz.ceu }}>
        {cena}
        <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? (i % 2 ? "topoEsq" : "topoDir")} nevoa={Lz.chao} forca={0.45} seed={i} />
        {c.por_cima?.(sec, t)}
        {(ef.fundos ?? []).map((x, k) => <FundoEmocao key={"f" + k} de={q(nt(x.de))} ate={q(nt(x.ate))} simbolo={x.simbolo} cor={x.cor} />)}
        {(ef.impactos ?? []).map((x, k) => <Impacto key={"i" + k} de={q(nt(x))} />)}
        {trans}
        {!sem && <TextLayer data={{ ...tx, total: TOTAL, card: [0, 0], credit: h.credito, cardInfo: null, scenes: [[0, TOTAL]] }} />}
        {!sem && h.abertura && <CartaoMusica de={0} ate={q(h.abertura.ate ?? 2.4)} titulo={h.abertura.titulo} artista={h.abertura.artista} cor={h.abertura.cor} />}
        {!sem && h.pergunta && <CartaoPergunta de={FRAMES - q(h.pergunta.dur ?? 3)} ate={FRAMES + 1} pergunta={h.pergunta.texto} compartilhar={h.pergunta.compartilhar} cor={h.pergunta.cor} />}
        {!sem && h.banner && (
          <Sequence from={q(nt(h.banner.t))} durationInFrames={h.banner.dur ?? 120}>
            <Banner {...h.banner} duracao={h.banner.dur ?? 120} />
          </Sequence>
        )}
      </AbsoluteFill>
    );
  };

  /** só o áudio: narração (cortada no split, retomada `pausa` s depois) + música por baixo que sobe no buraco e no fim */
  const Audio_: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
    const v = { voz: 0.16, refrao: 0.6, fim: 0.45, ...h.volume }, F = q, last = nt(fim - 0.6), end = FRAMES;
    const pontos = split === undefined
      ? { x: [0, 15, F(last), F(last + 0.6), end - 12, end], y: [0, v.voz, v.voz, v.fim, v.fim, 0] }
      : { x: [0, 15, F(split - 0.5), F(split + 0.3), F(split + pausa - 0.5), F(split + pausa + 0.3), F(last), F(last + 0.6), end - 12, end],
          y: [0, v.voz, v.voz, v.refrao, v.refrao, v.voz, v.voz, v.fim, v.fim, 0] };
    const vol = (fr: number) => interpolate(fr, pontos.x, pontos.y, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <AbsoluteFill>
        {split === undefined ? <Audio src={tituloAudio("narracao.mp3")} /> : (
          <>
            <Sequence durationInFrames={F(split)}><Audio src={tituloAudio("narracao.mp3")} /></Sequence>
            <Sequence from={F(split + pausa)}><Audio src={tituloAudio("narracao.mp3")} startFrom={F(split)} /></Sequence>
          </>
        )}
        {musica && <Audio src={tituloAudio(musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
      </AbsoluteFill>
    );
  };

  const r = { Video, Audio: Audio_, FRAMES, nt, inicio, spec: h, atores };
  HISTORIAS[h.pasta] = r;
  return r;
};

// "Friends" (Chase Atlantic, EP Nostalgia, 2015): na frente dos amigos, a Lia e o Theo são "só amigos"; de madrugada é
// pra ele que ela liga e é o moletom dele que ela pega; no outro dia, amigos de novo. No fone, a música; fatos (trio de
// Cairns, Austrália; dois foram eliminados do X Factor na 2ª semana; Nostalgia em 2015 quase sem público; edits no Tumblr;
// os irmãos Madden; platina em 4 países). Ele quer perguntar o que eles são e não pergunta; clímax (narração para,
// música sobe): ela encosta nele; fim: os dois indo embora, perto demais pra serem só amigos.
// Feito com o kit vivo (comum/CenaViva), como letdown/LetDown. Narração: public/friends/narracao.mp3 (69,8 s), cortada
// em SPLIT e retomada PAUSE s depois. Legendas: public/friends/texto.json (fora do git).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import * as THREE from "three";
import { LUZ_TODOS, TODOS_CENARIOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3, Mat, Montado } from "../comum/kitcenarios";
import { fasePasso, chaves } from "../comum/animacao";
import { celular, chat, tocando } from "../comum/telas";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 59.6, PAUSE = 4.0, FIM_NARRACAO = 69.8;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const FR_FRAMES = Math.round((FIM_NARRACAO + PAUSE + 1.8) * FPS);
const TOTAL_S = FR_FRAMES / FPS;

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
/** no chão na frente de um lugar (lugares como "banco" vêm na altura do assento) */
const em = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, 0, p[2] + dz];
const mira = (p: V3, dist: number, lado = 0, h = 0.95, alvoH = 0.85, fov = 40): CamK => ({ pos: [p[0] + lado, p[1] + h, p[2] + dist], look: [p[0], p[1] + alvoH, p[2]], fov });
const empurra = (c: CamK, u: number, k = 0.12): CamK => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k * u, c.pos[1] + (c.look[1] - c.pos[1]) * k * u, c.pos[2] + (c.look[2] - c.pos[2]) * k * u] });
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };

type Close = "ligacao" | "vitrine" | "tocando" | "discos";
type Cena = {
  a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number, d: number, l: Record<string, V3>) => CamK;
  close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir";
};
const T = (n: number) => nt(n);

/** o grupo de amigos de dia (cenas 1 e 4): os dois extras olhando e cochichando */
const grupo = (seed: number): Ator[] => [
  { o: EXTRAS.moletomVerde, f: (t) => ({ ...vivo(seed, t), expr: ex(t, [[0, "feliz"], [1.6, "piscadinha"]]), maos: t > 1.6 && t < 3.6 ? "boca" : "bolso", sinal: t > 1.0 && t < 4.0 ? "pergunta" : undefined, sinalT: 1 }), onde: (_, l) => em(l.meio, -1.05, 0.5) },
  { o: EXTRAS.casacoVermelho, f: (t) => ({ ...vivo(seed + 2, t), expr: ex(t, [[0, "feliz"], [1.2, "estrelas"]]), maos: t > 1.0 && t < 3.0 ? "acenar" : undefined }), onde: (_, l) => em(l.meio, 1.15, 0.5) },
];

const CENAS: Cena[] = [
  { // 1. de dia, com o grupo: "só amigos"; alguém aponta, eles riem e se afastam meio passo
    a: 0, nome: "bosquePorDoSol", canto: "topoDir",
    elenco: [
      ...grupo(7),
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "feliz"], [3.4, "envergonhado"], [6.2, "smile_closed"]]), maos: t > 3.4 && t < 6.2 ? "nuca" : "bolso" }), onde: (t, l) => em(l.meio, -0.25 - 0.15 * Math.min(1, Math.max(0, t - 3.4) / 0.6), 1.2) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "feliz"], [3.4, "envergonhado"], [6.2, "smile_closed"]]), maos: t > 3.4 && t < 6.2 ? "boca" : undefined }), onde: (t, l) => em(l.meio, 0.3 + 0.15 * Math.min(1, Math.max(0, t - 3.4) / 0.6), 1.25) },
    ],
    cam: (t, d, l) => empurra({ pos: [l.meio[0] + 0.05, 1.4, l.meio[2] + 6.8], look: [l.meio[0], 0.95, l.meio[2] + 0.9], fov: 46 }, t / d, 0.1),
  },
  { // 2. duas da manhã: o celular dele chamando "Lia"
    a: T(8.46), nome: "quarto", trans: "pincel", cor: "#1a1428", close: "ligacao", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), give: 1, gift: "phone", expr: ex(t, [[0, "olhosGrandes"], [1.6, "shy"]]) }), onde: (_, l) => em(l.centro, 0, 0.5) }],
    cam: (t, d, l) => empurra(mira(em(l.centro, 0, 0.5), 3.0, 0.3, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 3. o ombro dele: ela chega com frio e triste; ele abraça pelo ombro
    a: T(11.56), nome: "posteBanco", trans: "pincel", cor: "#14182a", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhosGrandes"], [1.2, "shy"]]), hug: t > 1.2 ? 1 : undefined }), onde: (_, l) => em(l.poste, 0.9, 0.9) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), mode: t < 0.9 ? "anda" : "stand", phase: fasePasso(t, 1.4, 8, 0.4), expr: ex(t, [[0, "sad"], [1.2, "shy"]]), encolher: chaves(t, [[0, 0.4], [1.6, 0.15]]), maos: "peito" }), onde: (t, l) => em(l.poste, 1.45 + 0.6 * Math.max(0, 0.9 - t), 0.95) },
    ],
    cam: (t, d, l) => empurra(mira(em(l.poste, 1.15, 0.9), 3.0, -0.1, 0.95, 0.75, 40), t / d, 0.12),
  },
  { // 4. no outro dia, amigos de novo: ela devolve o moletom (sorriso educado); ele sem graça
    a: T(14.64), nome: "bosquePorDoSol", trans: "pincel", cor: "#ffcf8a", canto: "topoEsq",
    elenco: [
      ...grupo(11),
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "linha"], [1.6, "olhaBaixo"]]), maos: "bolso" }), onde: (_, l) => em(l.meio, -0.45, 1.2) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), maos: t < 1.6 ? "peito" : undefined, expr: ex(t, [[0, "smile_closed"], [1.6, "olhaLado"]]) }), onde: (_, l) => em(l.meio, 0.5, 1.25) },
    ],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0.02, 1.2), 5.4, 0.1, 1.15, 0.7, 44), t / d, 0.1),
  },
  { // 5. ele sozinho na rua: o fone, a música entra (banner)
    a: T(17.78), nome: "ruaNoite", trans: "pincel", cor: "#1a1a2a", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), maos: "orelha", expr: ex(t, [[0, "olhaBaixo"], [1.4, "pensativo"]]), sinal: t > 1.3 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.3) * 4) }), onde: (_, l) => em(l.meio, 0, 0) }],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0, 0), 3.0, -0.3, 0.95, 0.78, 40), t / d, 0.12),
  },
  { // 6. Cairns: ele visto pela vitrine da loja de madrugada
    a: T(21.36), nome: "lojaConveniencia", trans: "folha", close: "vitrine", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), maos: "bolso", expr: ex(t, [[0, "olhaLado"], [5.5, "olhosGrandes"], [7.5, "pensativo"]]) }), onde: (_, l) => em(l.corredor, 0, 0.6) }],
    cam: (t, d, l) => empurra(mira(em(l.corredor, 0, 0.6), 3.4, 0.2, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 7. Nostalgia (2015): o celular tocando, os plays subindo; depois ele no quarto
    a: T(31.26), nome: "quarto", trans: "folha", close: "tocando", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), give: 1, gift: "phone", expr: ex(t, [[0, "pensativo"], [7.0, "olhosGrandes"], [9.0, "feliz"]]), sinal: t > 9.0 ? "nota" : undefined, sinalT: 1 }), onde: (_, l) => em(l.centro, 0, 0.5) }],
    cam: (t, d, l) => empurra(mira(em(l.centro, 0, 0.5), 3.0, -0.3, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 8. platina em quatro países: discos dourados girando em volta dele
    a: T(43.84), nome: "quartoGamer", trans: "pincel", cor: "#e8c45a", close: "discos", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "estrelas"], [4.4, "pensativo"]]), maos: t < 4.4 ? "pazDupla" : "bolso" }), onde: (_, l) => em(l.meio, 0, 0) }],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0, 0), 3.3, 0.2, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 9. sem nome: os dois lado a lado; ele abre a boca, fecha; ela olha pra frente
    a: T(50.06), nome: "posteBanco", trans: "pincel", cor: "#14182a", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "pensativo"], [5.2, "surprised"], [6.6, "envergonhado"], [8.2, "olhaBaixo"]]), sinal: t > 5.2 ? "pergunta" : undefined, sinalT: Math.min(1, (t - 5.2) * 4), look: t > 5.2 && t < 8.2 ? 1 : 0 }), onde: (_, l) => em(l.poste, 0.9, 0.9) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "pensativo"], [4.0, "olhaBaixo"], [7.0, "linha"]]), maos: "bolso" }), onde: (_, l) => em(l.poste, 1.5, 0.95) },
    ],
    cam: (t, d, l) => empurra({ pos: [l.poste[0] + 1.4, 1.35, l.poste[2] + 4.2], look: [l.poste[0] + 1.2, 0.85, l.poste[2] + 0.9], fov: 44 }, t / d, 0.15),
  },
  { // 10. clímax (sem narração): ela encosta nele; câmera parada e longe
    a: SPLIT, nome: "posteBanco", canto: "topoEsq",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhosGrandes"], [1.4, "smile_closed"]]), hug: t > 1.4 ? 1 : undefined }), onde: (_, l) => em(l.poste, 0.9, 0.9) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "linha"], [0.8, "shy"], [2.2, "smile_closed"]]), headTilt: chaves(t, [[0.4, 0], [1.2, -14]]), sinal: t > 2.2 ? "coracao" : undefined, sinalT: Math.min(1, (t - 2.2) * 4) }), onde: (t, l) => em(l.poste, 1.5 - 0.08 * Math.min(1, t / 1.0), 0.95) },
    ],
    cam: (_t, _d, l) => ({ pos: [l.poste[0] + 1.2, 1.4, l.poste[2] + 5.0], look: [l.poste[0] + 1.2, 0.95, l.poste[2] + 0.9], fov: 44 }),
  },
  { // 11. perto demais: os dois indo embora pela calçada, as mãos quase se tocando
    a: T(59.84), nome: "ruaNoite", trans: "pincel", cor: "#1a1a2a", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", back: true, phase: fasePasso(t, 1.3, 8, 0), expr: "smile_closed" }), onde: (t, l) => em(l.meio, -0.25, 0.6 - t * 0.3) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), mode: "anda", back: true, phase: fasePasso(t, 1.3, 8, 0.5), expr: "smile_closed" }), onde: (t, l) => em(l.meio, 0.3, 0.6 - t * 0.3) },
    ],
    cam: (t, d, l) => ({ pos: [l.meio[0] + 0.1, 1.4, l.meio[2] + 4.0 - t * 0.22], look: [l.meio[0], 1.1, l.meio[2] - 3], fov: 46 }),
  },
];
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
/** momento em que a música entra na história (banner) */
const T_MUSICA = nt(19.32);

// ---------------- closes desenhados ----------------
const INK = "#241726";

/** celular: a ligação dela às 02:07 (chat com "tá acordado?") ou o player */
const CloseCelular: React.FC<{ t: number; tipo: "ligacao" | "tocando" }> = ({ t, tipo }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 360, 720);
    if (tipo === "ligacao") celular(g, chat({ nome: "Lia", status: "online", hora: "02:07", cor: "#d65a7a", msgs: [{ de: "outro", txt: "tá acordado?", hora: "02:06" }, { de: "outro", txt: "posso ir aí?", hora: "02:07" }] }, t < 0.8 ? 1 : 2));
    else celular(g, tocando({ titulo: "Friends", artista: "Chase Atlantic", progresso: 0.2 + t * 0.04, cor: "#8a5ac8" }));
  });
  const pop = Math.min(1, t * 4), s = 0.85 + 0.15 * pop, vibra = tipo === "ligacao" ? Math.sin(t * 60) * 4 * (Math.sin(t * 6) > 0 ? 1 : 0) : 0;
  const plays = Math.round(120 + Math.pow(Math.max(0, t), 2.2) * 900);
  return (
    <AbsoluteFill style={{ background: "rgba(10,8,20,0.45)", backdropFilter: "blur(14px)" }}>
      <div style={{ position: "absolute", left: 540 - 270 + vibra, top: 380, width: 540, height: 1080, transform: `scale(${s}) rotate(${(1 - pop) * -6 - 2}deg)`, opacity: pop }}>
        <canvas ref={ref} width={360} height={720} style={{ width: "100%", height: "100%" }} />
      </div>
      {tipo === "tocando" && (
        <div style={{ position: "absolute", top: 1500, width: "100%", textAlign: "center", fontFamily: "sans-serif", fontWeight: 900, fontSize: 54, color: "#fff", WebkitTextStroke: "8px #241726", paintOrder: "stroke fill" }}>▶ {plays.toLocaleString("pt-BR")}</div>
      )}
      {tipo === "tocando" && [0, 1, 2, 3, 4, 5].map((i) => { const k = ((t * 0.6 + i / 6) % 1); return (
        <div key={i} style={{ position: "absolute", left: 760 + Math.sin(i * 2 + t * 2) * 50, top: 1300 - k * 900, fontSize: 70, opacity: 1 - k, color: i % 2 ? "#ff6a8a" : "#ffd23f", WebkitTextStroke: "4px #241726", fontWeight: 900 }}>{i % 2 ? "♥" : "♪"}</div>
      ); })}
    </AbsoluteFill>
  );
};

/** vitrine da loja de conveniência vista de fora (quadro dentro do quadro): moldura, reflexo de neon, letreiro 24H */
const Vitrine: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 90, top: 330, width: 900, height: 1180, borderRadius: 18, boxShadow: "0 0 0 1400px #16121e", border: "20px solid #2c2838", overflow: "hidden" }}>
      {[0, 1, 2].map((i) => { const x = ((t * 160 + i * 520) % 1500) - 400; return (
        <div key={i} style={{ position: "absolute", left: x, top: -100, width: 160, height: 1500, transform: "rotate(16deg)", background: "linear-gradient(90deg, transparent, rgba(200,160,255,0.16), transparent)" }} />
      ); })}
    </div>
    <div style={{ position: "absolute", left: 360, top: 1545, width: 360, height: 110, borderRadius: 20, border: "8px solid #ff5a9a", display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: "sans-serif", fontWeight: 900, fontSize: 70, color: "#ffd0e4", textShadow: "0 0 18px #ff5a9a", opacity: 0.75 + 0.25 * (Math.sin(t * 9) > -0.6 ? 1 : 0) }}>24H</div>
  </AbsoluteFill>
);

/** discos de platina (desenho próprio, sem logo) girando em volta dele */
const Discos: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.clearRect(0, 0, 1080, 1920);
    const n = 4, pop = Math.min(1, t * 2);
    for (let i = 0; i < n; i++) {
      const vis = Math.min(1, Math.max(0, (t - i * 0.55) * 3)); if (vis <= 0) continue;
      const a = t * 0.5 + (i / n) * Math.PI * 2, x = 540 + Math.cos(a) * 400, y = 1250 + Math.sin(a) * 190, r = 100 * vis * pop;
      const frente = Math.sin(a) > 0; g.globalAlpha = frente ? 1 : 0.75;
      g.save(); g.translate(x, y); g.rotate(t * 2.5 + i);
      const gr = g.createRadialGradient(-30, -30, 10, 0, 0, r); gr.addColorStop(0, "#f4f6fa"); gr.addColorStop(0.6, "#c8ccd8"); gr.addColorStop(1, "#8a90a4");
      g.fillStyle = gr; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3; for (let k = r - 18; k > r * 0.4; k -= 14) { g.beginPath(); g.arc(0, 0, k, 0, 7); g.stroke(); }
      g.fillStyle = "#e8c45a"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
  });
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

// ---------------- composição ----------------
export const Friends: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("friends");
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
  if (c.close === "ligacao" && t < 2.6) close = <CloseCelular t={t} tipo="ligacao" />;
  if (c.close === "vitrine") close = <Vitrine t={t} />;
  if (c.close === "tocando" && sec < nt(37.5)) close = <CloseCelular t={t} tipo="tocando" />;
  if (c.close === "discos" && t > 0.6) close = <Discos t={t - 0.6} />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
        <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt, d, LUGARES_CACHE[c.nome] ?? {})} />
      </ThreeCanvas>
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={0.45} seed={i} />
      {close}
      {trans}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "CHASE ATLANTIC / FRIENDS", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Friends" subtitulo="Chase Atlantic" detalhe="Nostalgia (2015)" imagem="friends/banner.png" cor="#8a5ac8" duracao={120} />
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

/** só o áudio: narração cortada em SPLIT, segunda metade PAUSE s depois (a música sobe sozinha no buraco) */
export const FriendsAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = FR_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO - 0.6);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.5), F(p0 + 0.3), F(p1 - 0.5), F(p1 + 0.3), F(last), F(last + 0.6), end - 12, end],
    [0, 0.16, 0.16, 0.6, 0.6, 0.16, 0.16, 0.45, 0.45, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("friends/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("friends/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("friends/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

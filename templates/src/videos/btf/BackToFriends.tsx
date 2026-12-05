// "Back to Friends" (sombr, 2024): a Lia e o Theo terminaram e combinaram de voltar a ser amigos; ele acena de longe
// como se nunca tivesse segurado a mão dela; ela ri alto demais na festa; tudo lembra o que eles eram (a polaroid).
// No fone, a música; fatos (Shane Boose, Nova York, 2005; aprendeu a produzir com tutoriais; escreveu, produziu e tocou
// sozinho; viral no TikTok em março/2025; um ano na Billboard, top 10). Do outro lado da rua, eles se olham; clímax
// (narração para, música sobe): a polaroid cai na poça e ninguém pega; fim: cada um vai pro seu lado.
// Kit vivo (comum/CenaViva), como friends/Friends. Regras de animação do CLAUDE.md: passo = deslocamento (0,35 m por
// passo), quem vai embora fica de costas com a câmera recuando, quem vem para a câmera fica de frente, sem atravessar nada.
// Narração: public/back-to-friends/narracao.mp3 (58,5 s), cortada em SPLIT e retomada PAUSE s depois.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, GAROTA, Expr, vida } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import * as THREE from "three";
import { LUZ_TODOS, TODOS_CENARIOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { Movel } from "../comum/movimento";
import { V3, Mat, Montado } from "../comum/kitcenarios";
import { fasePasso, chaves } from "../comum/animacao";
import { celular, tocando } from "../comum/telas";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 53.3, PAUSE = 4.0, FIM_NARRACAO = 58.51;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const BTF_FRAMES = Math.round((FIM_NARRACAO + PAUSE + 1.8) * FPS);
const TOTAL_S = BTF_FRAMES / FPS;

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
/** no chão na frente de um lugar */
const em = (p: V3, dx = 0, dz = 0): V3 => [p[0] + dx, 0, p[2] + dz];
const mira = (p: V3, dist: number, lado = 0, h = 0.95, alvoH = 0.85, fov = 40): CamK => ({ pos: [p[0] + lado, p[1] + h, p[2] + dist], look: [p[0], p[1] + alvoH, p[2]], fov });
const empurra = (c: CamK, u: number, k = 0.12): CamK => ({ ...c, pos: [c.pos[0] + (c.look[0] - c.pos[0]) * k * u, c.pos[1] + (c.look[1] - c.pos[1]) * k * u, c.pos[2] + (c.look[2] - c.pos[2]) * k * u] });
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
/** passo sincronizado com o deslocamento (regra 14): ~0,35 m por passo */
const PASSO = 0.35;
const passo = (t: number, vel: number, seed = 0) => fasePasso(t, vel / PASSO, 8, seed);
/** sai do parado e chega à velocidade aos poucos (regra 42): distância percorrida com rampa de `r` s */
const anda = (t: number, vel: number, r = 0.5) => (t < r ? (vel * t * t) / (2 * r) : vel * (t - r / 2));

type Close = "foto" | "tocando" | "instrumentos" | "poca" | "fotoCai";
type Cena = {
  a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number, d: number, l: Record<string, V3>) => CamK;
  close?: Close; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir"; moveis?: (m: Movel) => Movel | null;
};
const T = (n: number) => nt(n);
/** calçadas da rua molhada: ele na esquerda, ela na direita (0,65 m da fila de pedestres do cenário em x = ±4) */
/** pedestres encostados nas fachadas (x = ±4,45): ~1,1 m de folga do casal (regra 31) */
const ENCOSTA = (m: Movel): Movel | null => (m.tipo === "pessoa" ? { ...m, de: [Math.sign(m.de[0]) * 4.45, m.de[1], m.de[2]], para: [Math.sign(m.para[0]) * 4.45, m.para[1], m.para[2]] } : m);
/** sem pedestres na calçada onde a câmera está (lado = sinal de x) */
const SEM_LADO = (lado: number) => (m: Movel): Movel | null => (m.tipo === "pessoa" && Math.sign(m.de[0]) === lado ? null : ENCOSTA(m));
/** 11a começa 3,4 m mais para dentro da calçada: o brilho da máquina de bebidas (x 3,4, z 2,2) fica atrás da câmera */
const Z_SAI = 0.9 - 3.4;
const CAL_Y = 0.12, CAL_ELE: V3 = [-3.35, CAL_Y, 0.9], CAL_ELA: V3 = [3.35, CAL_Y, 0.9];

const CENAS: Cena[] = [
  { // 1. terminaram: frente a frente no parque, um aperto de mão sem jeito, folhas caindo
    a: 0, nome: "parqueOutono", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: 1, reach: t > 2.0 && t < 3.4 ? 1 : undefined, expr: ex(t, [[0, "olhaBaixo"], [2.0, "envergonhado"], [3.4, "sad"]]), maos: t >= 3.4 ? "bolso" : undefined }), onde: (_, l) => em(l.caminho, -0.32, 0.6) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: -1, reach: t > 2.0 && t < 3.4 ? -1 : undefined, expr: ex(t, [[0, "linha"], [2.0, "olhaBaixo"], [3.4, "olhaLado"]]), maos: t >= 3.4 ? "peito" : undefined }), onde: (_, l) => em(l.caminho, 0.32, 0.6) },
    ],
    cam: (t, d, l) => empurra(mira(em(l.caminho, 0, 0.6), 3.4, 0.15, 1.0, 0.75, 42), t / d, 0.12),
  },
  { // 2. só um aceno: ele no ponto acena de longe; ela, do outro lado do abrigo, acena duro e desvia
    a: T(6.6), nome: "abrigoOnibus", trans: "pincel", cor: "#f0b070", canto: "topoEsq",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), facing: 1, maos: t > 0.4 && t < 2.6 ? "acenar" : "bolso", expr: ex(t, [[0, "smile_closed"], [2.6, "linha"]]) }), onde: (_, l) => em(l.chao, -0.6, 0.6) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), facing: -1, maos: t > 1.0 && t < 2.0 ? "acenar" : "peito", expr: ex(t, [[0, "olhosGrandes"], [1.0, "smile_closed"], [2.0, "olhaLado"], [3.0, "sad"]]), look: t > 2.0 ? 1 : 0 }), onde: (_, l) => em(l.chao, 0.75, 0.7) },
    ],
    cam: (t, d, l) => empurra({ pos: [l.chao[0] + 0.1, 1.3, l.chao[2] + 5.8], look: [l.chao[0] + 0.1, 0.9, l.chao[2] + 0.6], fov: 46 }, t / d, 0.1),
  },
  { // 3. alto demais: na festa ela ri com os amigos; ele no fundo
    a: T(10.8), nome: "festa", trans: "pincel", cor: "#3a2050", canto: "topoDir",
    elenco: [
      { o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: "linha", maos: "bolso", look: -1 }), onde: (_, l) => em(l.pista, 0.95, -2.2) },
      { o: EXTRAS.moletomVerde, f: (t) => ({ ...vivo(7, t), expr: "feliz", maos: t > 0.8 ? "boca" : undefined }), onde: (_, l) => em(l.pista, -1.1, 0.4) },
      { o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "feliz"], [1.6, "estrelas"], [2.6, "olhaLado"]]), maos: t < 2.6 ? "boca" : "peito", look: t > 2.6 ? 1 : 0 }), onde: (_, l) => em(l.pista, -0.4, 0.6) },
      { o: EXTRAS.casacoVermelho, f: (t) => ({ ...vivo(9, t), expr: "feliz", maos: t > 0.5 && t < 2.2 ? "acenar" : undefined }), onde: (_, l) => em(l.pista, 0.35, 0.45) },
    ],
    cam: (t, d, l) => empurra({ pos: [l.pista[0] - 0.1, 1.35, l.pista[2] + 4.6], look: [l.pista[0] - 0.1, 0.9, l.pista[2] - 0.2], fov: 46 }, t / d, 0.12),
  },
  { // 4. tudo lembra: a polaroid dos dois na mão dele
    a: T(14.14), nome: "festa", close: "foto", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: "sad", maos: "bolso" }), onde: (_, l) => em(l.pista, 1.3, -1.2) }],
    cam: (t, d, l) => empurra(mira(em(l.pista, 1.3, -1.2), 2.8, 0.1, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 5. sozinho no quarto: o fone, a música entra (banner)
    a: T(16.76), nome: "quarto", trans: "pincel", cor: "#1a1428", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), maos: "orelha", expr: ex(t, [[0, "olhaBaixo"], [1.4, "pensativo"]]), sinal: t > 1.3 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.3) * 4) }), onde: (_, l) => em(l.centro, 0, 0.5) }],
    cam: (t, d, l) => empurra(mira(em(l.centro, 0, 0.5), 3.0, -0.3, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 6. Nova York: ele vem andando pela rua na direção da câmera (de frente), a câmera recua junto
    a: T(20.48), nome: "ruaNoite", trans: "folha", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", phase: passo(t, 0.55), expr: ex(t, [[0, "olhaLado"], [4.4, "pensativo"]]), maos: "bolso" }), onde: (t, l) => em(l.meio, 0, -3.2 + anda(t, 0.55)) }],
    cam: (t, _d, l) => { const z = l.meio[2] - 3.2 + anda(t, 0.55); return { pos: [l.meio[0] + 0.25, 1.3, z + 3.4], look: [l.meio[0], 0.9, z], fov: 42 }; },
  },
  { // 7. sozinho: baixo, bateria, guitarra e teclado aparecendo em volta dele
    a: T(28.62), nome: "quartoGamer", trans: "pincel", cor: "#e8c45a", close: "instrumentos", canto: "topoDir",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "pensativo"], [4.1, "estrelas"]]), maos: t > 4.1 ? "pazDupla" : "bolso" }), onde: (_, l) => em(l.meio, 0, 0) }],
    cam: (t, d, l) => empurra(mira(em(l.meio, 0, 0), 3.3, 0.2, 0.95, 0.8, 40), t / d, 0.12),
  },
  { // 8. TikTok, um ano na Billboard: o celular tocando; depois ele olhando o céu
    a: T(35.56), nome: "trilhoNevoa", trans: "folha", close: "tocando", canto: "topoEsq",
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhosGrandes"], [6.0, "pensativo"]]), maos: "orelha", sinal: "nota", sinalT: 1, headTilt: chaves(t, [[4.6, 0], [5.6, -8]]) }), onde: (_, l) => em(l.beira, 0, 0.2) }],
    cam: (t, d, l) => empurra(mira(em(l.beira, 0, 0.2), 3.3, -0.4, 0.95, 0.8, 42), t / d, 0.12),
  },
  // 9-11: rua molhada. Calçadas em x = ±3,2..4,8 (altura 0,12), carros em x = ±1,6, pedestres do cenário em x = ±4.
  // Num quadro vertical os dois não cabem juntos de calçadas opostas: plano e contraplano, câmera de um lado olhando o
  // outro, com os carros passando no meio (oclusão, regra 22).
  { // 9a. ele, do outro lado da rua (visto da calçada dela); a polaroid escapa da mão dele
    a: T(44.06), nome: "ruaChuva", trans: "pincel", cor: "#1c2030", close: "fotoCai", canto: "topoDir", moveis: ENCOSTA,
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), expr: ex(t, [[0, "olhaBaixo"], [4.5, "sad"]]), maos: t < 5.6 ? "peito" : "bolso", encolher: 0.15 }), onde: () => CAL_ELE }],
    cam: (t, d) => empurra({ pos: [2.8, 1.35, 1.6], look: [CAL_ELE[0], 1.0, CAL_ELE[2]], fov: 30 }, t / d, 0.1),
  },
  { // 9b. ela olha de volta (vista da calçada dele)
    a: T(51.16), nome: "ruaChuva", canto: "topoEsq", moveis: ENCOSTA,
    elenco: [{ o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "olhosGrandes"], [0.9, "sad"]]), maos: "peito", encolher: 0.15 }), onde: () => CAL_ELA }],
    cam: (t, d) => empurra({ pos: [-2.8, 1.35, 1.6], look: [CAL_ELA[0], 1.0, CAL_ELA[2]], fov: 30 }, t / d, 0.1),
  },
  { // 10. clímax (sem narração): a polaroid na poça; depois ela, parada, do outro lado
    a: SPLIT, nome: "ruaChuva", close: "poca", canto: "topoDir", moveis: ENCOSTA,
    elenco: [{ o: GAROTA, f: (t) => ({ ...vivo(5, t), expr: ex(t, [[0, "sad"], [3.0, "olhaBaixo"]]), maos: "peito", encolher: 0.15 }), onde: () => CAL_ELA }],
    cam: (t, d) => empurra({ pos: [-2.8, 1.35, 1.6], look: [CAL_ELA[0], 1.0, CAL_ELA[2]], fov: 30 }, 1 + t / d, 0.1),
  },
  { // 11a. ela vai embora pela calçada dela (de costas, câmera recuando)
    a: T(53.54), nome: "ruaChuva", canto: "topoEsq", moveis: SEM_LADO(1),
    elenco: [{ o: GAROTA, f: (t) => ({ ...vivo(5, t), mode: "anda", back: true, phase: passo(t, 0.45, 0.5) }), onde: (t) => [CAL_ELA[0], CAL_Y, Z_SAI - anda(t, 0.45)] }],
    cam: (t, d) => empurra({ pos: [CAL_ELA[0] - 0.2, 1.4, Z_SAI + 3.6], look: [CAL_ELA[0], 1.0, Z_SAI - 2], fov: 44 }, t / d, -0.12),
  },
  { // 11b. ele vem pela calçada dele, de frente, sozinho; a câmera recua na frente dele
    a: T(55.98), nome: "ruaChuva", trans: "folha", canto: "topoDir", moveis: SEM_LADO(-1),
    elenco: [{ o: GAROTO, f: (t) => ({ ...vivo(3, t), mode: "anda", phase: passo(t, 0.5), expr: ex(t, [[0, "olhaBaixo"], [3.0, "sad"]]), maos: "bolso" }), onde: (t) => [CAL_ELE[0], CAL_Y, CAL_ELE[2] - 4 + anda(t, 0.5)] }],
    cam: (t) => { const z = CAL_ELE[2] - 4 + anda(t, 0.5); return { pos: [CAL_ELE[0] + 0.25, 1.35, z + 3.4], look: [CAL_ELE[0], 0.95, z], fov: 42 }; },
  },
];
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
/** momento em que a música entra na história (banner) */
const T_MUSICA = nt(18.38);

// ---------------- closes desenhados ----------------
const INK = "#241726";

/** a polaroid dos dois (foto = quadro do nosso vídeo "Friends", os dois juntos) */
const Polaroid: React.FC<{ x: number; y: number; w: number; rot: number; molhada?: number }> = ({ x, y, w, rot, molhada = 0 }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - w * 0.6, width: w, padding: w * 0.06, paddingBottom: w * 0.22, background: "#f6f2ea",
    border: `${Math.max(4, w * 0.012)}px solid ${INK}`, borderRadius: 8, transform: `rotate(${rot}deg)`, boxShadow: "0 18px 40px rgba(0,0,0,.45)" }}>
    <Img src={staticFile("back-to-friends/foto.jpg")} style={{ width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: "50% 40%", display: "block",
      filter: `saturate(${1 - molhada * 0.5}) blur(${molhada * 2}px)` }} />
  </div>
);

const CloseFoto: React.FC<{ t: number }> = ({ t }) => {
  const pop = Math.min(1, t * 3), treme = Math.sin(t * 23) * 1.2;
  return (
    <AbsoluteFill style={{ background: `rgba(20,10,30,${0.55 * pop})`, backdropFilter: `blur(${12 * pop}px)` }}>
      <div style={{ opacity: pop, transform: `scale(${0.85 + 0.15 * pop})`, transformOrigin: "540px 900px", position: "absolute", inset: 0 }}>
        <Polaroid x={540 + treme} y={820} w={640} rot={-4 + treme * 0.5} />
        {/* polegar dele segurando a foto */}
        <div style={{ position: "absolute", left: 300, top: 1180, width: 170, height: 130, borderRadius: "50%", background: "#ffe2c2", border: `12px solid ${INK}` }} />
        <div style={{ position: "absolute", left: 160, top: 1250, width: 330, height: 700, borderRadius: "60px 60px 0 0", background: "#24242c", border: `12px solid ${INK}`, transform: "rotate(14deg)" }} />
      </div>
    </AbsoluteFill>
  );
};

/** a polaroid escapa da mão dele e cai no chão entre os dois (cena 9, perto de "Os dois sabem") */
const FotoCai: React.FC<{ sec: number }> = ({ sec }) => {
  const t0 = nt(49.7), u = (sec - t0) / 1.3;
  if (u < 0) return null;
  const k = Math.min(1, u), x = 560 + k * 60 + Math.sin(k * 7) * 40, y = 1180 + k * 480, rot = -10 + k * 200;
  return <AbsoluteFill style={{ pointerEvents: "none" }}><Polaroid x={x} y={y} w={150} rot={rot} /></AbsoluteFill>;
};

/** poça com a polaroid no chão, chuva caindo (clímax) */
const CloseNaPoca: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.clearRect(0, 0, 1080, 1920);
    for (let i = 0; i < 14; i++) { // círculos da chuva na poça
      const k = (t * 0.9 + i * 0.137) % 1, x = 120 + ((i * 397) % 840), y = 1150 + ((i * 211) % 600), r = 20 + k * 120;
      g.strokeStyle = `rgba(210,225,255,${0.45 * (1 - k)})`; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, r, r * 0.35, 0, 0, 7); g.stroke();
    }
  });
  const vis = Math.min(1, t * 2) * (t < 2.4 ? 1 : Math.max(0, 1 - (t - 2.4) * 2));
  if (vis <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: vis }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg,#1a2034 0%,#2a3048 40%,#1c2436 100%)" }} />
      <div style={{ position: "absolute", left: 140, top: 700, width: 800, height: 900, borderRadius: "50%", background: "radial-gradient(ellipse at 50% 45%, rgba(120,140,200,.35), rgba(30,40,70,.0) 70%)" }} />
      <div style={{ position: "absolute", inset: 0, transform: "perspective(1400px) rotateX(48deg)", transformOrigin: "540px 1200px" }}>
        <Polaroid x={540} y={1150} w={520} rot={12} molhada={Math.min(1, t / 2.4)} />
      </div>
      <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};

/** baixo, bateria, guitarra e teclado (desenho próprio) aparecendo um por um ao redor dele */
const INSTR_T = [32.72, 33.4, 34.12, 34.84];
const Instrumentos: React.FC<{ sec: number }> = ({ sec }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.clearRect(0, 0, 1080, 1920); g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = INK;
    const pos: [number, number][] = [[150, 1080], [930, 1080], [150, 1560], [930, 1560]];
    INSTR_T.forEach((ti, i) => {
      const u = Math.min(1, Math.max(0, (sec - nt(ti)) * 5)); if (u <= 0) return;
      const [x, y] = pos[i], s = 0.8 * u * (1 + 0.12 * Math.sin(Math.min(1, u) * Math.PI)), bob = Math.sin(sec * 3 + i) * 8;
      g.save(); g.translate(x, y + bob); g.scale(s, s); g.rotate(Math.sin(sec * 2 + i) * 0.08); g.lineWidth = 9;
      if (i === 0 || i === 2) { // baixo (0) e guitarra (2): corpo, braço, cordas
        const cor = i === 0 ? "#3a7ac8" : "#e05a4a", L = i === 0 ? 230 : 190;
        g.fillStyle = "#3a2a20"; g.fillRect(-12, -L, 24, L); g.strokeRect(-12, -L, 24, L);
        g.fillStyle = cor; g.beginPath(); g.ellipse(0, 40, 70, 58, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -20, 52, 44, 0, 0, 7); g.fill(); g.stroke();
        g.fillStyle = INK; g.beginPath(); g.arc(0, 10, 16, 0, 7); g.fill();
        g.strokeStyle = "#f2f2f2"; g.lineWidth = 3; for (const dx of [-6, 0, 6]) { g.beginPath(); g.moveTo(dx, -L); g.lineTo(dx, 70); g.stroke(); }
      } else if (i === 1) { // bateria: bumbo e prato
        g.fillStyle = "#f2ece4"; g.beginPath(); g.arc(0, 30, 80, 0, 7); g.fill(); g.stroke();
        g.fillStyle = "#e8c45a"; g.beginPath(); g.ellipse(70, -80, 70, 16, -0.2, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(70, -70); g.lineTo(70, 40); g.stroke();
        g.fillStyle = "#c04a6a"; g.beginPath(); g.arc(0, 30, 34, 0, 7); g.fill(); g.stroke();
      } else { // teclado
        g.fillStyle = "#24242c"; g.fillRect(-110, -40, 220, 80); g.strokeRect(-110, -40, 220, 80);
        g.fillStyle = "#f6f2ea"; for (let k = 0; k < 9; k++) { g.fillRect(-100 + k * 22, -10, 20, 44); }
        g.fillStyle = INK; for (const k of [0, 1, 3, 4, 5, 7]) g.fillRect(-86 + k * 22, -10, 12, 26);
      }
      g.restore();
    });
  });
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

/** celular tocando */
const CloseCelular: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 360, 720);
    celular(g, tocando({ titulo: "Back to Friends", artista: "sombr", progresso: 0.25 + t * 0.04, cor: "#c85a5a" }));
  });
  const pop = Math.min(1, t * 4), s = 0.85 + 0.15 * pop;
  return (
    <AbsoluteFill style={{ background: "rgba(10,8,20,0.45)", backdropFilter: "blur(14px)" }}>
      <div style={{ position: "absolute", left: 540 - 270, top: 380, width: 540, height: 1080, transform: `scale(${s}) rotate(${(1 - pop) * -6 - 2}deg)`, opacity: pop }}>
        <canvas ref={ref} width={360} height={720} style={{ width: "100%", height: "100%" }} />
      </div>
      {[0, 1, 2, 3, 4, 5].map((i) => { const k = ((t * 0.6 + i / 6) % 1); return (
        <div key={i} style={{ position: "absolute", left: 760 + Math.sin(i * 2 + t * 2) * 50, top: 1300 - k * 900, fontSize: 70, opacity: 1 - k, color: i % 2 ? "#ff6a8a" : "#ffd23f", WebkitTextStroke: "4px #241726", fontWeight: 900 }}>{i % 2 ? "♥" : "♪"}</div>
      ); })}
    </AbsoluteFill>
  );
};

// ---------------- composição ----------------
export const BackToFriends: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto("back-to-friends");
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
  if (c.close === "foto") close = <CloseFoto t={t} />;
  if (c.close === "instrumentos") close = <Instrumentos sec={sec} />;
  if (c.close === "tocando" && sec < nt(41.0)) close = <CloseCelular t={t} />;
  if (c.close === "fotoCai") close = <FotoCai sec={sec} />;
  if (c.close === "poca") close = <CloseNaPoca t={t} />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
        <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} moveis={c.moveis} cam={(tt) => c.cam(tt, d, LUGARES_CACHE[c.nome] ?? {})} />
      </ThreeCanvas>
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={0.45} seed={i} />
      {close}
      {trans}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "SOMBR / BACK TO FRIENDS", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Back to Friends" subtitulo="sombr" detalhe="I Barely Know Her (2025)" imagem="back-to-friends/banner.png" cor="#c85a5a" duracao={120} />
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
export const BackToFriendsAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = BTF_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO - 0.6);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.5), F(p0 + 0.3), F(p1 - 0.5), F(p1 + 0.3), F(last), F(last + 0.6), end - 12, end],
    [0, 0.16, 0.16, 0.6, 0.6, 0.16, 0.16, 0.45, 0.45, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile("back-to-friends/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile("back-to-friends/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile("back-to-friends/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};

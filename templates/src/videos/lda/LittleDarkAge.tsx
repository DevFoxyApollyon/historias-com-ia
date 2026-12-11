// "Little Dark Age" (MGMT, 2017): fazia três semanas que o som do quarto do Theo tocava só de um lado. Desde que o avô
// morreu, ele não abria a cortina, e uma sombra (a fase escura) crescia atrás dele. Aos 8, na garagem, o avô ensinou: "quando
// quebra, a gente abre e olha; não esconde". Aos 19 ele escondia tudo; o amigo batia na porta e ele não abria. Refrão
// sozinho ("I grieve in stereo"): a sombra encosta nele. Fato: o synth-pop soviético dos anos 80 e a volta no TikTok. Fim:
// às 3 da manhã ele abre o som e acha um bilhete do avô; troca o fio, o som volta dos dois lados; de manhã abre a cortina e a
// porta; a sombra continua lá, mas é só uma sombra. A música fecha.
// Ordem do vídeo de música (CLAUDE.md): história, refrão sozinho, fato, fim, música fecha. Estilo feito à mão (regra 37).
// Narração: public/little-dark-age/narracao.mp3 (74,1 s), cortada em SPLIT e retomada PAUSE s depois; no fim a música
// toca sozinha CAUDA s. Música: musica.mp3 a partir de musicStart = 94,2 s (o "I grieve in stereo" cai em SPLIT).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, getInputProps, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Acabamento } from "../comum/Acabamento";
import { Banner } from "../comum/Banner";
import { Pincelada, FolhaPassa } from "../comum/TransicaoPintada";
import { GAROTO, Expr, vida, Outfit } from "../comum/toon";
import { EXTRAS } from "../comum/musica";
import { LUZ_TODOS } from "../comum/kitcidade";
import { CenaViva, Ator, CamK, NomeCenario } from "../comum/CenaViva";
import { V3 } from "../comum/kitcenarios";
import { estalo, amassaEstica, camCortes, Plano, soluco } from "../comum/animacao";
import { Impacto, FundoEmocao, Tremor } from "../comum/Efeitos";
import { CartaoMusica, CartaoPergunta } from "../comum/Cartoes";
import { TextLayer } from "../lovely/Lovely";
import { useTexto } from "../texto";

export const FPS = 30;
export const SPLIT = 35.0, PAUSE = 9.4, FIM_NARRACAO = 74.2, CAUDA = 5.0;
/** tempo da narração (palavras.json) -> tempo do vídeo */
export const nt = (t: number) => (t < SPLIT ? t : t + PAUSE);
export const LDA_FRAMES = Math.round((FIM_NARRACAO + PAUSE + CAUDA) * FPS);
const TOTAL_S = LDA_FRAMES / FPS;
const T = (n: number) => nt(n);
const PASTA = "little-dark-age";

// ---------------- ajudantes ----------------
const vivo = (seed: number, t: number) => vida(t * (0.92 + (seed % 5) * 0.04), seed);
const ex = (t: number, k: [number, Expr][]): Expr => { let e = k[0][1]; for (const [a, x] of k) if (t >= a) e = x; return e; };
// close de reação a 2,75 m, fov 38, olhando y 1,0 (cabeça inteira; regra 33)
const closeDe = (p: V3, lado = 0, s = 1): Plano => ({ pos: [p[0] + lado, p[1] + 1.05 * s, p[2] + 2.75 * Math.max(1, s * 0.95)], look: [p[0], p[1] + 1.0 * s, p[2]], fov: 38 });
// criança: câmera a ≥ 2,8 m, y 0,9, olhando y 0,8, fov ≥ 40 (regra 33)
const closeKid = (p: V3, lado = 0): Plano => ({ pos: [p[0] + lado, 0.9, p[2] + 2.9], look: [p[0], 0.8, p[2]], fov: 42 });
const doisDe = (p: V3, dist = 3.4, lado = 0, fov = 42, y = 1.25): Plano => ({ pos: [p[0] + lado, y, p[2] + dist], look: [p[0], 0.9, p[2]], fov });
/** plano aberto do quarto com a sombra grande inteira (topo da cabeça dela no quadro) */
const ABERTO_Q: Plano = { pos: [0.6, 1.5, 2.7], look: [0.45, 1.15, -2.1], fov: 54 };
const cortes = (pl: { t0: number; cam: Plano; empurra?: number; treme?: number }[]) => (t: number) => camCortes(t, pl) as CamK;
/** a sombra cresce em estalos (segura, recua, estala), nunca deslizando */
const cresce = (t: number, base: number, passos: [number, number][]) => passos.reduce((s, [t0, d]) => s + d * estalo(t, t0), base);

// ---------------- elenco e lugares ----------------
const THEO = GAROTO;
const THEO_CAPUZ: Outfit = { ...GAROTO, hat: "capuz" };
const KID: Outfit = { ...GAROTO, build: "kid" };
const AVO: Outfit = { ...EXTRAS.pai, hat: "tufos", hair: "#d8d8e2", barba: "#d8d8e2", glasses: undefined, jacket: "#8a5a3a", gola: "#f0ece0", seed: 21 };
const AMIGO = EXTRAS.amigo, SOMBRA = EXTRAS.sombra;
// quarto (kitsombrio.quartoSom): cama x -3,1..-1,4 / z -4,3..-1,9; criado x -1,3..-0,8 / z -4,3..-3,8; rack x 0,6..2,6 /
// z -4,3..-3,7; caixas de som z -4,28..-3,92. Bonecos ≥ 0,4 m das caixas (regras 31/34).
const THEO_Q: V3 = [0.2, 0, -1.7], SOMBRA_Q: V3 = [0.85, 0, -2.6], JAN: V3 = [-0.55, 0, -3.0];
// garagem (kitvida.garagem): bancada x -3,5..-2,7; carro x 0,7..2,3
const AVO_G: V3 = [-1.75, 0, -3.0], KID_G: V3 = [-0.85, 0, -2.8];
// corredor (kitcidade.corredorAzul): paredes em x ±1,9
const AMIGO_C: V3 = [0, 0, -1.0];
// quarto de manhã (kitcenarios.quartoManha): cama x -2,05..-0,65 / z -1,9..0,2; mesa x 0,6..1,9 / z -2,0..-1,45; parede z -2,05
const THEO_M: V3 = [0.35, 0, -0.7], SOMBRA_M: V3 = [-0.2, 0, -1.55], AMIGO_M: V3 = [1.25, 0, -0.2];

// momentos (relativos à cena)
const ESCONDE = 19.20 - 16.74;
const CAPUZ = 21.6 - 20.42;
const BILHETE_0 = 2.2, BILHETE_FIM = 7.0;
const SOM2 = 59.7 - 56.98, DOIS_LADOS = 59.96 - 56.98;
const PORTA = 63.48 - 61.28;

type Close = "som1" | "conserto" | "tampa" | "bilhete" | "som2";
type Cena = { a: number; nome: NomeCenario; elenco: Ator[]; cam: (t: number) => CamK; close?: Close; fresta?: boolean; janela?: boolean; trans?: "pincel" | "folha"; cor?: string; canto?: "topoEsq" | "topoDir" };
const theo = (f: (t: number) => object) => (t: number) => ({ ...vivo(3, t), ...f(t) });
const sombra = (esc: (t: number) => number, f: (t: number) => object = () => ({})): Ator => ({
  o: SOMBRA, f: (t) => ({ ...vivo(9, t), expr: "linha", maos: "bolso", ...f(t) }), onde: () => SOMBRA_Q,
  escala: (t) => { const s = esc(t); return [s, s]; },
});

const CENAS: Cena[] = [
  { // 1. o som de um lado só (close desenhado) e ele parado no escuro
    a: 0, nome: "quartoSom", close: "som1", canto: "topoDir",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "linha"], [3.6, "olhaBaixo"]]), maos: "peito" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.06 }])(t),
  },
  { // 2. a cortina fechada desde que o avô morreu
    a: 4.44, nome: "quartoSom", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhaBaixo"], [1.34, "marejado"]]), maos: "peito", blink: t > 1.34 ? false : undefined })), onde: () => JAN }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.5, 1.3, 0.4], look: [-0.9, 1.25, -3.6], fov: 46 }, empurra: 0.04 }, { t0: 1.34, cam: closeDe(JAN, 0.15), empurra: 0.06 }])(t),
  },
  { // 3. a sombra atrás dele, crescendo em estalos; ele nem olha
    a: 7.56, nome: "quartoSom", canto: "topoDir",
    elenco: [
      sombra((t) => cresce(t, 0.7, [[0.7, 0.25], [2.5, 0.2], [3.74, 0.15]])),
      { o: THEO, f: theo(() => ({ expr: "tedio", maos: "bolso" })), onde: () => THEO_Q },
    ],
    cam: (t) => cortes([{ t0: 0, cam: ABERTO_Q, empurra: 0.04 }, { t0: 2.5, cam: doisDe([0.5, 0, -2.1], 3.6, -0.2, 48, 1.4), empurra: 0.06, treme: 0.1 }, { t0: 3.74, cam: closeDe(THEO_Q, 0.15), empurra: 0.06 }])(t),
  },
  { // 4. aos 8, na garagem: o avô e ele com o som aberto (close das mãos)
    a: 12.30, nome: "garagem", trans: "folha", close: "conserto", canto: "topoEsq",
    elenco: [
      { o: AVO, f: (t) => ({ ...vivo(21, t), facing: 1, expr: "smile", maos: "segurar" }), onde: () => AVO_G },
      { o: KID, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "smile"], [3.0, "estrelas"]]), maos: "peito" }), onde: () => KID_G,
        escala: (t) => amassaEstica(t, [{ t: 3.0, tipo: "estica", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([-1.3, 0, -2.9], 3.6, 0.2, 46, 1.2), empurra: 0.04 }, { t0: 3.0, cam: closeKid(KID_G, 0.1), empurra: 0.06 }])(t),
  },
  { // 5. "quando quebra, a gente abre e olha. Não esconde." (impacto no "não esconde")
    a: 16.74, nome: "garagem", canto: "topoDir",
    elenco: [
      { o: AVO, f: (t) => ({ ...vivo(21, t), facing: 1, expr: ex(t, [[0, "smile"], [ESCONDE, "determined"]]), maos: t > ESCONDE - 0.2 ? "acenar" : "segurar", fala: t < ESCONDE + 0.7 ? 0.6 * Math.abs(Math.sin(t * 12)) : 0 }), onde: () => AVO_G,
        escala: (t) => amassaEstica(t, [{ t: ESCONDE, tipo: "estica", forca: 0.08 }]) },
      { o: KID, f: (t) => ({ ...vivo(3, t), facing: -1, expr: ex(t, [[0, "olhosGrandes"], [ESCONDE + 0.5, "determined"]]), maos: "peito" }), onde: () => KID_G,
        escala: (t) => amassaEstica(t, [{ t: ESCONDE + 0.6, tipo: "amassa", forca: 0.12 }, { t: ESCONDE + 0.9, tipo: "estica", forca: 0.08 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(AVO_G, 0.12), empurra: 0.05 }, { t0: ESCONDE, cam: closeDe(AVO_G, 0.02), empurra: 0.1, treme: 0.15 }, { t0: ESCONDE + 0.5, cam: closeKid(KID_G, -0.1), empurra: 0.06 }])(t),
  },
  { // 6. aos 19: a mão na nuca, a sombra maior atrás
    a: 20.42, nome: "quartoSom", trans: "folha", canto: "topoEsq",
    elenco: [sombra(() => 1.35), { o: THEO, f: theo(() => ({ expr: "olhaBaixo", maos: "nuca" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: ABERTO_Q, empurra: 0.04 }])(t),
  },
  { // 6b. ele escondia tudo: o capuz cobre a cabeça num estalo
    a: 20.42 + CAPUZ, nome: "quartoSom", canto: "topoEsq",
    elenco: [sombra(() => 1.35), { o: THEO_CAPUZ, f: theo(() => ({ expr: "linha", maos: "bolso" })), onde: () => THEO_Q,
      escala: (t) => amassaEstica(t, [{ t: 0.05, tipo: "amassa", forca: 0.12 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.12), empurra: 0.07 }])(t),
  },
  { // 7. o amigo batendo na porta, visto pela fresta (quadro dentro do quadro); bater em ciclo curto
    a: 23.08, nome: "corredorAzul", trans: "pincel", cor: "#14142a", fresta: true, canto: "topoDir",
    elenco: [{ o: AMIGO, f: (t) => ({ ...vivo(8, t), expr: ex(t, [[0, "pensativo"], [1.4, "sweat"]]), maos: Math.floor(t * 5) % 2 ? "acenar" : "peito" }), onde: () => AMIGO_C }],
    cam: (t) => cortes([{ t0: 0, cam: { pos: [0.05, 1.1, 1.9], look: [0, 1.0, -1.0], fov: 44 }, empurra: 0.05 }])(t),
  },
  { // 8. do outro lado, ele não abria
    a: 25.5, nome: "quartoSom", trans: "pincel", cor: "#14142a", canto: "topoEsq",
    elenco: [{ o: THEO_CAPUZ, f: theo(() => ({ expr: "marejado", look: -1, maos: "bolso", blink: false })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, -0.12), empurra: 0.06 }])(t),
  },
  { // 9. até a tristeza tocava de um lado só: o choro calado (soluço, fundo "nuvem")
    a: 26.42, nome: "quartoSom", canto: "topoDir",
    elenco: [{ o: THEO_CAPUZ, f: theo((t) => ({ expr: ex(t, [[0, "marejado"], [0.6, "chorando"]]), maos: t > 1.7 ? "rosto" : "peito", blink: false, headTilt: -6 - 4 * soluco(t, 1), encolher: 0.3 * soluco(t, 1) })), onde: () => THEO_Q,
      escala: (t) => { const s = soluco(t, 0.05); return [1 + s, 1 - s]; } }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.06 }, { t0: 1.7, cam: closeDe(THEO_Q, -0.1), empurra: 0.08 }])(t),
  },
  { // 10. a mão no capuz...
    a: 30.22, nome: "quartoSom", canto: "topoEsq",
    elenco: [{ o: THEO_CAPUZ, f: theo(() => ({ expr: "olhaBaixo", maos: "nuca" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.12), empurra: 0.06 }])(t),
  },
  { // 10b. ...tira o capuz e põe o fone: Little Dark Age (banner desce)
    a: 30.62, nome: "quartoSom", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhaBaixo"], [1.8, "linha"]]), maos: t > 0.6 ? "orelha" : "nuca", sinal: t > 1.8 ? "nota" : undefined, sinalT: Math.min(1, (t - 1.8) * 5) })), onde: () => THEO_Q,
      escala: (t) => amassaEstica(t, [{ t: 0.05, tipo: "estica", forca: 0.08 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.12), empurra: 0.06 }])(t),
  },
  { // 11. refrão sozinho: a sombra encosta nele por trás; ele olha para o som; decide (close do som de um lado só)
    a: SPLIT, nome: "quartoSom", close: "som1", canto: "topoDir",
    elenco: [
      { ...sombra(() => 1.25, (t) => ({ expr: t > 4.4 && t < 6.4 ? "zombie" : "linha", maos: "peito" })), onde: () => [0.62, 0, -2.25] as V3, inclina: () => 0.12 },
      { o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "marejado"], [2.4, "olhaLado"], [6.4, "determined"]]), look: t > 2.4 && t < 6.4 ? 1 : 0, maos: t > 6.4 ? "peito" : "bolso", blink: t < 2.4 ? false : undefined })), onde: () => THEO_Q,
        escala: (t) => amassaEstica(t, [{ t: 6.4, tipo: "estica", forca: 0.12 }]) },
    ],
    cam: (t) => cortes([
      { t0: 0, cam: ABERTO_Q, empurra: 0.05, treme: 0.15 },
      { t0: 2.4, cam: closeDe(THEO_Q, -0.12), empurra: 0.07 },
      { t0: 4.4, cam: { pos: [1.7, 1.35, 0.45], look: [0.62, 1.25, -2.25], fov: 40 }, empurra: 0.08 },
      { t0: 6.4, cam: closeDe(THEO_Q, 0.1), empurra: 0.1, treme: 0.1 },
    ])(t),
  },
  { // 12. fato: o synth-pop soviético e a volta no TikTok; ele com a chave de fenda do avô na mão
    a: T(35.24), nome: "quartoSom", canto: "topoEsq",
    elenco: [
      sombra(() => 1.25),
      { o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "pensativo"], [4.0, "olhaBaixo"], [8.54, "determined"]]), maos: "segurar" })), onde: () => THEO_Q,
        escala: (t) => amassaEstica(t, [{ t: 8.54, tipo: "estica", forca: 0.1 }]) },
    ],
    cam: (t) => cortes([{ t0: 0, cam: ABERTO_Q, empurra: 0.04 }, { t0: 4.0, cam: closeDe(THEO_Q, 0.12), empurra: 0.05 }, { t0: 8.54, cam: closeDe(THEO_Q, -0.1), empurra: 0.1 }])(t),
  },
  { // 13. 3 da manhã: ele abre o som (close desenhado da tampa saindo)
    a: T(46.56), nome: "quartoSom", close: "tampa", canto: "topoDir",
    elenco: [{ o: THEO, f: theo(() => ({ expr: "determined", maos: "segurar" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.05 }])(t),
  },
  { // 14. o bilhete do avô colado na caixa (fundo "!", impacto); depois o choro
    a: T(49.20), nome: "quartoSom", close: "bilhete", canto: "topoEsq",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "olhosGrandes"], [BILHETE_FIM, "chorando"]]), maos: t > BILHETE_FIM ? "rosto" : "peito", blink: false })), onde: () => THEO_Q,
      escala: (t) => amassaEstica(t, [{ t: 0.3, tipo: "estica", forca: 0.14 }]) }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.08, treme: 0.1 }, { t0: BILHETE_FIM, cam: closeDe(THEO_Q, -0.1), empurra: 0.06 }])(t),
  },
  { // 15. ele troca o fio; o som volta dos dois lados (close desenhado, impacto)
    a: T(56.98), nome: "quartoSomVivo", canto: "topoDir",
    close: "som2",
    elenco: [{ o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "determined"], [1.4, "olhosGrandes"]]), maos: "segurar" })), onde: () => THEO_Q }],
    cam: (t) => cortes([{ t0: 0, cam: closeDe(THEO_Q, 0.1), empurra: 0.06 }])(t),
  },
  { // 16. de manhã: o sol entra; o amigo chega pela direita
    a: T(61.28), nome: "quartoManha", trans: "pincel", cor: "#fff2c8", canto: "topoEsq",
    elenco: [
      { o: THEO, f: theo((t) => ({ facing: t > PORTA ? 1 : 0, expr: ex(t, [[0, "relief"], [PORTA + 0.4, "feliz"]]), maos: t > PORTA + 0.4 ? "acenar" : "peito" })), onde: () => THEO_M },
      { o: AMIGO, f: (t) => ({ ...vivo(8, t), facing: -1, expr: "feliz", mode: t > 1.6 && t < 3.0 ? "anda" : undefined, t }), onde: (t) => {
        const u = Math.min(1, Math.max(0, (t - 1.6) / 1.4)), e = u * u * (3 - 2 * u); return [2.6 + (AMIGO_M[0] - 2.6) * e, 0, AMIGO_M[2]] as V3; } },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.5, 0, -0.6], 3.6, 0.1, 50), empurra: 0.04 }])(t),
  },
  { // 17. a sombra continua lá, mas agora é só uma sombra (pequena, no canto)
    a: T(64.86), nome: "quartoManha", canto: "topoDir",
    elenco: [
      { o: SOMBRA, f: (t) => ({ ...vivo(9, t), expr: "linha", maos: "bolso" }), onde: () => SOMBRA_M, escala: () => [0.55, 0.55] },
      { o: THEO, f: theo((t) => ({ expr: ex(t, [[0, "smile"], [3.36, "smile_closed"]]), maos: "bolso" })), onde: () => THEO_M },
      { o: AMIGO, f: (t) => ({ ...vivo(8, t), facing: -1, expr: "smile", maos: "bolso" }), onde: () => AMIGO_M },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.3, 0, -1.0], 3.8, 0.2, 50), empurra: 0.04 },
      { t0: 1.94, cam: { pos: [-0.1, 1.1, 2.4], look: [0.1, 0.7, -1.2], fov: 50 }, empurra: 0.06 },
      { t0: 3.36, cam: closeDe(THEO_M, 0.1), empurra: 0.06 }])(t),
  },
  { // 18. vistos pela janela aberta: ele e o amigo ouvindo o som (quadro dentro do quadro)
    a: T(69.32), nome: "quartoManha", janela: true, canto: "topoEsq",
    elenco: [
      { o: THEO, f: theo(() => ({ facing: 1, expr: "feliz", maos: "orelha", sinal: "nota", sinalT: 1 })), onde: () => THEO_M },
      { o: AMIGO, f: (t) => ({ ...vivo(8, t), facing: -1, expr: "laugh", maos: "peito" }), onde: () => AMIGO_M },
    ],
    cam: (t) => cortes([{ t0: 0, cam: doisDe([0.6, 0, -0.55], 3.4, 0.1, 46), empurra: 0.05 }])(t),
  },
];

/** efeitos feitos à mão (regra 37), em segundos do vídeo */
const EFEITOS = {
  impactos: [
    { s: T(16.74) + ESCONDE, x: 540, y: 900, cor: "#ffd890" }, { s: SPLIT + 0.05, x: 540, y: 900, cor: "#ff8a3a" },
    { s: T(49.20) + BILHETE_0 + 0.15, x: 540, y: 1000, cor: "#ffe8a0" }, { s: T(56.98) + DOIS_LADOS, x: 540, y: 1000, cor: "#ff8a3a" },
  ],
  fundos: [{ de: T(27.1), ate: T(29.9), simbolo: "nuvem" as const, cor: "#3a4a6a" }, { de: T(49.20) + 0.3, ate: T(49.20) + BILHETE_0 - 0.1, simbolo: "!" as const, cor: "#e8a84a" }],
  tremores: [{ de: T(16.74) + ESCONDE, ate: T(16.74) + ESCONDE + 0.25, forca: 8 }, { de: SPLIT, ate: SPLIT + 0.3, forca: 10 },
    { de: T(49.20) + BILHETE_0 + 0.15, ate: T(49.20) + BILHETE_0 + 0.4, forca: 8 }, { de: T(56.98) + DOIS_LADOS, ate: T(56.98) + DOIS_LADOS + 0.3, forca: 10 }],
};
const fimDe = (i: number) => (i + 1 < CENAS.length ? CENAS[i + 1].a : TOTAL_S);
const T_MUSICA = T(31.0), T_FIM = nt(FIM_NARRACAO) + 0.3;

// ---------------- closes desenhados ----------------
const INK = "#1c1220", PELE = "#f8dcc4", LARANJA = "#ff8a3a";
const useCanvas = (draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { const c = ref.current; if (!c) return; const g = c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); }, deps);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
const ferve = (t: number) => Math.floor(t * 10) % 3;
const emDois = (t: number) => Math.floor(t * 12) / 12;
/** o som antigo de frente: duas caixas redondas; `vivos` = 1 (só a esquerda pulsando) ou 2 (as duas) */
const desenhaSom = (g: CanvasRenderingContext2D, t: number, vivos: 1 | 2, bilhete: boolean) => {
  const k = ferve(t), q = emDois(t);
  const f = g.createRadialGradient(540, 1000, 80, 540, 1000, 1200);
  f.addColorStop(0, vivos === 2 ? "#5a3a3a" : "#2a2a44"); f.addColorStop(1, vivos === 2 ? "#1e1016" : "#0c0c18"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
  g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
  g.fillStyle = "#3a3036"; g.beginPath(); g.roundRect(90, 700, 900, 560, 60); g.fill(); g.stroke(); // corpo
  g.fillStyle = "#2a2228"; g.beginPath(); g.roundRect(180, 610, 720, 100, 30); g.fill(); g.stroke(); // alça
  g.fillStyle = "#14101a"; g.beginPath(); g.roundRect(420, 760, 240, 110, 16); g.fill(); g.stroke(); // visor
  g.fillStyle = LARANJA; g.font = "800 60px 'Consolas', monospace"; g.textAlign = "center"; g.fillText(vivos === 2 ? "▶ ◀" : "▶ ·", 540, 836);
  for (const [x, lado] of [[275, 0], [805, 1]] as [number, number][]) {
    const vivo = lado < vivos, pulso = vivo ? 0.5 + 0.5 * Math.sin(q * Math.PI * 2 * 2.1 + lado) : 0;
    g.fillStyle = "#1a1418"; g.lineWidth = 12; g.beginPath(); g.arc(x, 1030, 175, 0, 7); g.fill(); g.stroke();
    g.fillStyle = vivo ? "#2a2024" : "#121014"; g.beginPath(); g.arc(x, 1030, 120 + pulso * 14, 0, 7); g.fill(); g.stroke();
    g.fillStyle = vivo ? LARANJA : "#2a2a30"; g.beginPath(); g.arc(x, 1030, 40 + pulso * 8, 0, 7); g.fill(); g.stroke();
    if (vivo) { // ondas de som saindo (em dois)
      g.strokeStyle = `rgba(255,150,70,${0.75 - 0.25 * pulso})`; g.lineWidth = 10;
      for (let r = 0; r < 3; r++) { const rr = 210 + ((q * 160 + r * 70) % 210); g.beginPath(); g.arc(x, 1030, rr, lado ? -0.7 : Math.PI - 0.7, lado ? 0.7 : Math.PI + 0.7); g.stroke(); }
      g.strokeStyle = INK;
    } else { // a caixa morta: poeira e o cone amassado
      g.strokeStyle = "rgba(200,200,220,.35)"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 60, 980); g.lineTo(x + 20, 1040); g.lineTo(x - 10, 1090); g.stroke();
      g.fillStyle = "rgba(200,200,220,.25)"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(x - 150 + ((i * 53) % 300), 1210 - ((i * 37) % 40), 4, 0, 7); g.fill(); }
      g.strokeStyle = INK;
    }
  }
  if (bilhete) desenhaPapel(g, 540, 640, 0.42, -0.08, 1);
};
/** o bilhete do avô, papel amarelado com fita; `s` = escala, `r` = giro, `mostra` 0..1 = quanto do texto aparece */
const desenhaPapel = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, r: number, mostra: number) => {
  g.save(); g.translate(cx, cy); g.rotate(r); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-370, -270, 760, 560, 14); g.fill();
  g.fillStyle = "#f4e2b0"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(-380, -290, 760, 560, 14); g.fill(); g.stroke();
  g.strokeStyle = "rgba(160,120,60,.35)"; g.lineWidth = 4; for (let y = -180; y < 250; y += 90) { g.beginPath(); g.moveTo(-330, y); g.lineTo(330, y); g.stroke(); }
  g.fillStyle = "rgba(230,230,210,.75)"; for (const x of [-300, 300]) { g.save(); g.translate(x, -290); g.rotate(x > 0 ? 0.3 : -0.3); g.fillRect(-90, -30, 180, 60); g.restore(); } // fita
  g.fillStyle = "#2a2a6a"; g.font = "700 62px 'Segoe Print', 'Ink Free', cursive"; g.textAlign = "left";
  const linhas = ["Quando escurecer,", "conserta.", "Você sabe como."]; let resto = Math.round(mostra * linhas.join("").length);
  linhas.forEach((l, i) => { const n = Math.max(0, Math.min(l.length, resto)); resto -= l.length; if (n) g.fillText(l.slice(0, n), -320, -150 + i * 120); });
  if (mostra >= 1) { g.font = "700 48px 'Segoe Print', 'Ink Free', cursive"; g.fillText("— vô", 150, 230); }
  g.restore();
};
const Som: React.FC<{ t: number; vis: number; vivos: 1 | 2; bilhete?: boolean }> = ({ t, vis, vivos, bilhete }) => {
  const el = useCanvas((g) => desenhaSom(g, t, vivos, !!bilhete), [t, vivos, bilhete]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** mão em luva redonda (sem dedos finos) saindo da manga */
const mao = (g: CanvasRenderingContext2D, x: number, y: number, ang: number, s: number, manga: string) => {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 12;
  g.fillStyle = manga; g.beginPath(); g.roundRect(-70, 60, 140, 400, 40); g.fill(); g.stroke();
  g.fillStyle = PELE; g.beginPath(); g.ellipse(0, 0, 95, 110, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(-80, -10, 38, 60, -0.5, 0, 7); g.fill(); g.stroke(); // polegar
  g.restore();
};
/** aos 8, na garagem: o som aberto na bancada, a mão do avô com a chave de fenda e a mãozinha dele apontando o fio */
const Conserto: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = ferve(t), q = emDois(t);
  const el = useCanvas((g) => {
    const f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, "#f0b870"); f.addColorStop(1, "#a86a3a"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(90,50,20,.3)"; g.lineWidth = 6; for (let y = 120; y < 1920; y += 160) { g.beginPath(); g.moveTo(0, y); g.lineTo(1080, y + 30); g.stroke(); }
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#3a3036"; g.beginPath(); g.roundRect(160, 700, 760, 600, 40); g.fill(); g.stroke(); // caixa aberta
    g.fillStyle = "#1e1a20"; g.beginPath(); g.roundRect(210, 750, 660, 500, 26); g.fill(); g.stroke();
    g.fillStyle = "#2a6a3a"; g.beginPath(); g.roundRect(260, 800, 340, 220, 10); g.fill(); g.stroke(); // placa
    for (const [c, a, b] of [["#e0364a", [300, 1180], [760, 860]], ["#3a8ac8", [330, 1200], [780, 1100]], ["#f0c040", [620, 1000], [800, 1200]]] as [string, number[], number[]][]) {
      g.strokeStyle = c; g.lineWidth = 16; g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(a[0] + 150, a[1] - 200, b[0] - 150, b[1] + 100, b[0], b[1]); g.stroke();
    }
    g.strokeStyle = INK;
    // a chave de fenda na mão do avô (vem da direita), girando em ciclo curto
    const gira = [0, 0.08, 0, -0.08][Math.floor(q * 4) % 4];
    g.save(); g.translate(700, 900); g.rotate(-0.7 + gira);
    g.fillStyle = "#c8c8d0"; g.lineWidth = 10; g.beginPath(); g.rect(-12, -10, 24, 260); g.fill(); g.stroke();
    g.fillStyle = "#e04a3a"; g.beginPath(); g.roundRect(-40, 240, 80, 170, 26); g.fill(); g.stroke();
    g.restore();
    mao(g, 930, 1180, -0.7 + gira, 1.0, "#8a5a3a"); // mão do avô (cardigã)
    mao(g, 330, 1560 - Math.min(1, t / 0.4) * 80, 0.35, 0.62, "#16161c"); // a mãozinha dele (moletom preto)
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** 3 da manhã: a tampa do som saindo; lá dentro os fios no escuro */
const Tampa: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const k = ferve(t);
  const el = useCanvas((g) => {
    const f = g.createRadialGradient(540, 1000, 60, 540, 1000, 1100); f.addColorStop(0, "#2e2a48"); f.addColorStop(1, "#0a0a14"); g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 14 + k;
    g.fillStyle = "#3a3036"; g.beginPath(); g.roundRect(160, 820, 760, 520, 40); g.fill(); g.stroke();
    g.fillStyle = "#120e14"; g.beginPath(); g.roundRect(210, 870, 660, 420, 26); g.fill(); g.stroke();
    for (const [c, a, b] of [["#7a2a34", [300, 1220], [760, 950]], ["#2a4a6a", [330, 1250], [780, 1180]]] as [string, number[], number[]][]) {
      g.strokeStyle = c; g.lineWidth = 16; g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(a[0] + 150, a[1] - 200, b[0] - 150, b[1] + 100, b[0], b[1]); g.stroke();
    }
    // o fio solto (o defeito), com uma faísca
    g.strokeStyle = "#f0c040"; g.lineWidth = 16; g.beginPath(); g.moveTo(640, 1240); g.quadraticCurveTo(700, 1100, 820, 1080); g.stroke();
    if (Math.floor(t * 6) % 3 === 0) { g.fillStyle = "#fff0a0"; g.beginPath(); g.arc(828, 1078, 16, 0, 7); g.fill(); }
    g.strokeStyle = INK;
    // a tampa subindo em estalos (em dois)
    const u = Math.min(1, emDois(t) / 1.0), sobe = u * u * (3 - 2 * u);
    g.save(); g.translate(540, 820 - sobe * 220); g.rotate(-0.18 * sobe);
    g.fillStyle = "#4a4048"; g.lineWidth = 14; g.beginPath(); g.roundRect(-400, -40, 800, 80, 20); g.fill(); g.stroke();
    g.restore();
    mao(g, 980, 760 - sobe * 200, -0.9, 0.9, "#16161c"); // a mão dele (moletom preto) levantando a tampa
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** o bilhete do avô, colado dentro da caixa; o texto aparece como se fosse escrito */
const Bilhete: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  const el = useCanvas((g) => {
    g.fillStyle = "#1e1418"; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 8; for (let x = 0; x < 1080; x += 140) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 1920); g.stroke(); }
    const luz = g.createRadialGradient(540, 960, 40, 540, 960, 760); luz.addColorStop(0, "rgba(255,200,120,.35)"); luz.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = luz; g.fillRect(0, 0, 1080, 1920);
    const p = Math.min(1, t / 0.18);
    g.fillStyle = "rgba(255,240,200,.5)"; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i * 131) % 1080, 1900 - ((i * 173 + t * 50) % 1900), 3 + (i % 3), 0, 7); g.fill(); }
    desenhaPapel(g, 540, 1000, 0.9 + 0.1 * p, -0.05, Math.min(1, Math.max(0, (t - 0.4) / 2.6)));
  }, [t]);
  return <AbsoluteFill style={{ opacity: vis }}>{el}</AbsoluteFill>;
};
/** quadro dentro do quadro: a fresta da porta (tudo escuro, só uma faixa aberta) */
const Fresta: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 300, background: "linear-gradient(90deg, #08080e 85%, rgba(8,8,14,.6))" }} />
    <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 300, background: "linear-gradient(270deg, #3a2e26 88%, #1c1410)", borderLeft: "12px solid #1c1220" }} />
    <div style={{ position: "absolute", right: 300, top: 0, bottom: 0, width: 26, background: "#5a4636", borderLeft: "8px solid #1c1220" }} />
  </AbsoluteFill>
);
/** quadro dentro do quadro: a janela aberta de manhã, vista de fora */
const Janela: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", inset: 0, border: "90px solid #e8dcc8", borderTopWidth: 220, borderBottomWidth: 320, boxShadow: "inset 0 0 0 10px #1c1220" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 200, height: 40, background: "#c8a878", borderBottom: "8px solid #1c1220" }} />
    <div style={{ position: "absolute", left: 30, top: 230, width: 120, bottom: 320, background: "linear-gradient(90deg, #d86a6a, #b84a5a)", borderRight: "8px solid #1c1220", borderRadius: "0 0 40px 0" }} />
    <div style={{ position: "absolute", right: 30, top: 230, width: 120, bottom: 320, background: "linear-gradient(270deg, #d86a6a, #b84a5a)", borderLeft: "8px solid #1c1220", borderRadius: "0 0 0 40px" }} />
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, rgba(255,240,200,.25), rgba(255,240,200,0) 45%)" }} />
  </AbsoluteFill>
);

// ---------------- composição ----------------
export const LittleDarkAge: React.FC = () => {
  const f = useCurrentFrame(), sec = f / FPS;
  const tx = useTexto(PASTA);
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
  const sai = (t1: number) => (t < t1 - 0.15 ? 1 : Math.max(0, 1 - (t - (t1 - 0.15)) / 0.15));
  let close: React.ReactNode = null;
  if (c.close === "som1" && i === 0 && t < 3.2) close = <Som t={t} vis={sai(3.2)} vivos={1} />;
  if (c.close === "som1" && i > 0 && t >= 7.8) close = <Som t={t} vis={1} vivos={1} />;
  if (c.close === "conserto" && t >= 1.0 && t < 3.0) close = <Conserto t={t - 1.0} vis={sai(3.0)} />;
  if (c.close === "tampa") close = <Tampa t={t} vis={1} />;
  if (c.close === "bilhete" && t >= BILHETE_0 && t < BILHETE_FIM) close = <Bilhete t={t - BILHETE_0} vis={sai(BILHETE_FIM)} />;
  if (c.close === "som2" && t >= SOM2) close = <Som t={t} vis={1} vivos={2} />;
  if (c.fresta) close = <Fresta />;
  if (c.janela) close = <Janela />;
  if (sec >= T_FIM - 0.3) close = <Som t={sec} vis={Math.min(1, (sec - (T_FIM - 0.3)) / 0.3)} vivos={2} bilhete />;
  return (
    <AbsoluteFill style={{ background: Lz.ceu }}>
      {EFEITOS.tremores.reduce<React.ReactNode>((filho, tr) => <Tremor de={Math.round(tr.de * FPS)} ate={Math.round(tr.ate * FPS)} forca={tr.forca}>{filho}</Tremor>,
        <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, alpha: false }} camera={{ fov: 45 }}>
          <CenaViva key={i} nome={c.nome} t={t} elenco={c.elenco} cam={(tt) => c.cam(tt)} />
        </ThreeCanvas>)}
      <Acabamento luz={Lz.rim ?? Lz.cor} canto={c.canto ?? "topoDir"} nevoa={Lz.chao} forca={c.nome === "quartoManha" ? 0.3 : 0.45} seed={i} />
      {close}
      {EFEITOS.fundos.map((e, k) => <FundoEmocao key={"f" + k} de={Math.round(e.de * FPS)} ate={Math.round(e.ate * FPS)} simbolo={e.simbolo} cor={e.cor} buraco={{ x: 540, y: 1000, rx: 420, ry: 640 }} />)}
      {EFEITOS.impactos.map((e, k) => <Impacto key={"i" + k} de={Math.round(e.s * FPS)} x={e.x} y={e.y} cor={e.cor} />)}
      {trans}
      {!sem && <CartaoMusica de={0} ate={Math.round(2.6 * FPS)} titulo="LITTLE DARK AGE" artista="MGMT" cor={LARANJA} />}
      {!sem && <TextLayer data={{ ...tx, total: TOTAL_S, card: [0, 0], credit: "MGMT / LITTLE DARK AGE", cardInfo: null, scenes: [[0, TOTAL_S]] }} />}
      {!sem && (
        <Sequence from={Math.round(T_MUSICA * FPS)} durationInFrames={120}>
          <Banner titulo="Little Dark Age" subtitulo="MGMT" detalhe="Little Dark Age (2018)" imagem={PASTA + "/banner.png"} cor={LARANJA} duracao={120} />
        </Sequence>
      )}
      {!sem && <CartaoPergunta de={Math.round(T_FIM * FPS)} ate={LDA_FRAMES + 1} pergunta="" compartilhar={{ musica: "Little Dark Age", artista: "MGMT" }} cor={LARANJA} />}
    </AbsoluteFill>
  );
};

/** só o áudio: narração cortada em SPLIT e retomada PAUSE s depois; a música sobe (~0 dB) no refrão e no fim */
export const LittleDarkAgeAudio: React.FC<{ musica: boolean; musicStart: number; musicFile: string }> = ({ musica, musicStart, musicFile }) => {
  const end = LDA_FRAMES, F = (s: number) => Math.round(s * FPS);
  const p0 = SPLIT, p1 = SPLIT + PAUSE, last = nt(FIM_NARRACAO);
  const vol = (fr: number) => interpolate(fr, [0, 15, F(p0 - 0.4), F(p0 + 0.1), F(p1 - 0.5), F(p1 + 0.2), F(last - 0.2), F(last + 0.5), end - 20, end],
    [0, 0.16, 0.16, 0.95, 0.95, 0.16, 0.16, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={F(SPLIT)}><Audio src={staticFile(PASTA + "/narracao.mp3")} /></Sequence>
      <Sequence from={F(SPLIT + PAUSE)}><Audio src={staticFile(PASTA + "/narracao.mp3")} startFrom={F(SPLIT)} /></Sequence>
      {musica && <Audio src={staticFile(PASTA + "/" + musicFile)} startFrom={Math.round(musicStart * FPS)} volume={vol} />}
    </AbsoluteFill>
  );
};
